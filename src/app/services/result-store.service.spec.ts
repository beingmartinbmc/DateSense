import { describe, it, expect, vi } from 'vitest';
import { ResultStore } from './result-store.service';
import { AnalysisResponse } from '../models/analysis.model';

/**
 * Share tokens travel in a URL that anyone can read, so the privacy promise
 * printed on the share card ("your chat, names and screenshots are never
 * included") has to be enforced by code, not by convention.
 */
function makeResult(overrides: Partial<AnalysisResponse> = {}): AnalysisResponse {
  return {
    attraction_score: 71,
    ghosting_risk: 22,
    conversation_health: 64,
    response_effort_balance: 58,
    meetup_readiness: 47,
    confidence_score: 80,
    rizz_score: 66,
    conversation_stage: 'Building Rapport',
    momentum: 'Rising',
    archetype: 'Enthusiastic Overthinker',
    brutal_verdict: 'She likes you, you just keep changing the subject.',
    rizz_roast: 'Four questions in a row is an interrogation, not a conversation.',
    insights: ['They asked two follow-up questions about your trip.'],
    green_flags: ['Initiates contact'],
    red_flags: ['Replies getting shorter'],
    fake_golddigger_risk: 'None',
    fake_golddigger_reason: 'Nothing transactional in the exchange.',
    next_move: 'Suggest the trivia night directly, with a day attached.',
    reply_suggestions: {
      Balanced: ['So is that a yes to trivia on Thursday?'],
      Direct: ['Thursday at seven?'],
    },
    date_ideas: ['True-crime trivia night at the pub on 5th'],
    ...overrides,
  };
}

describe('ResultStore share tokens', () => {
  const store = new ResultStore();

  it('round-trips the scores and verdict a shared card displays', () => {
    const decoded = store.decodeShareToken(store.encodeShareToken(makeResult()));

    expect(decoded).not.toBeNull();
    expect(decoded!.attraction_score).toBe(71);
    expect(decoded!.rizz_score).toBe(66);
    expect(decoded!.archetype).toBe('Enthusiastic Overthinker');
    expect(decoded!.brutal_verdict).toBe('She likes you, you just keep changing the subject.');
    expect(decoded!.conversation_stage).toBe('Building Rapport');
  });

  it('never leaks conversation content into the token', () => {
    const result = makeResult();
    const decodedToken = atob(store.encodeShareToken(result).replace(/-/g, '+').replace(/_/g, '/'));

    expect(decodedToken).not.toContain('trivia on Thursday');
    expect(decodedToken).not.toContain('Thursday at seven');
    expect(decodedToken).not.toContain(result.next_move);
    expect(decodedToken).not.toContain(result.insights[0]);
    expect(decodedToken).not.toContain(result.green_flags[0]);
    expect(decodedToken).not.toContain(result.red_flags[0]);
    expect(decodedToken).not.toContain(result.rizz_roast);
  });

  it('drops conversation content when decoding, even if a token carries it', () => {
    const decoded = store.decodeShareToken(store.encodeShareToken(makeResult()));

    expect(decoded!.reply_suggestions).toBeNull();
    expect(decoded!.insights).toEqual([]);
    expect(decoded!.next_move).toBe('');
  });

  it('returns null for a malformed token instead of throwing', () => {
    expect(store.decodeShareToken('not-a-real-token')).toBeNull();
    expect(store.decodeShareToken('')).toBeNull();
  });
});

describe('Report lifetime', () => {
  it('restores a report without screenshot URLs and clears its private data', () => {
    const store = new ResultStore();
    const revoke = vi.fn();
    vi.stubGlobal('URL', { revokeObjectURL: revoke });
    try {
      store.set(makeResult(), ['blob:first']);
      expect(revoke).not.toHaveBeenCalled();
      store.set(makeResult({ attraction_score: 88 }), ['blob:second']);
      expect(revoke).toHaveBeenCalledWith('blob:first');

      const refreshed = new ResultStore();
      expect(refreshed.restore()).toBe(true);
      expect(refreshed.result()?.attraction_score).toBe(88);
      expect(refreshed.result()?.reply_suggestions).toEqual(makeResult().reply_suggestions);
      expect(refreshed.imageUrls()).toEqual([]);
      store.clear();
      expect(revoke).toHaveBeenCalledWith('blob:second');
      expect(new ResultStore().restore()).toBe(false);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('restores the flat reply list in older reports as the default tone', () => {
    const store = new ResultStore();
    sessionStorage.setItem(
      'datesense:last-result',
      JSON.stringify({
        ...makeResult(),
        reply_suggestions: ['Original suggestion'],
        conversation_digest: 'private',
      }),
    );
    expect(store.restore()).toBe(true);
    expect(store.result()?.reply_suggestions).toEqual({ Balanced: ['Original suggestion'] });
    expect(store.result()).not.toHaveProperty('conversation_digest');
    store.clear();
  });

  it('keeps multilingual verdicts intact and ignores private fields on legacy links', () => {
    const store = new ResultStore();
    const result = makeResult({ brutal_verdict: 'खूब बातें हुईं 💜' });
    expect(store.decodeShareToken(store.encodeShareToken(result))?.brutal_verdict).toBe(
      result.brutal_verdict,
    );
    const legacy = btoa(JSON.stringify({ bv: 'Good', a: 115, gf: ['personal'], rr: 'personal' }));
    const decoded = store.decodeShareToken(legacy);
    expect(decoded?.attraction_score).toBe(100);
    expect(decoded?.green_flags).toEqual([]);
    expect(decoded?.rizz_roast).toBe('');
    expect(store.decodeShareToken(btoa('{}'))).toBeNull();
  });
});
