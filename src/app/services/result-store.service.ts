import { Injectable, signal } from '@angular/core';
import { AnalysisResponse } from '../models/analysis.model';
import { normalizeAnalysis } from './analysis-parser';

const STORAGE_KEY = 'datesense:last-result';

/** Reports can contain reconstructed messages. Keep them in this tab only.
 * Preview URLs are owned by this store until replacement, clearing or refresh.
 */
@Injectable({ providedIn: 'root' })
export class ResultStore {
  readonly result = signal<AnalysisResponse | null>(null);
  readonly imageUrls = signal<string[]>([]);

  set(result: AnalysisResponse, imageUrls: string[] = []): void {
    this.revokeImages();
    this.result.set(result);
    this.imageUrls.set(imageUrls);
    this.persist(result);
  }

  clear(): void {
    this.revokeImages();
    this.result.set(null);
    this.imageUrls.set([]);
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      // sessionStorage may be unavailable (private mode / SSR) — ignore.
    }
  }

  /** Restore from sessionStorage after a refresh. Returns true if a result was found. */
  restore(): boolean {
    if (this.result()) return true;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      const parsed = JSON.parse(raw) as AnalysisResponse;
      if (typeof parsed?.brutal_verdict !== 'string') return false;
      this.result.set(normalizeAnalysis(parsed));
      return true;
    } catch {
      return false;
    }
  }

  private persist(result: AnalysisResponse): void {
    try {
      sessionStorage.removeItem(STORAGE_KEY);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
    } catch {
      // Storage full or unavailable — non-fatal, dashboard still works in-memory.
    }
  }

  private revokeImages(): void {
    for (const url of this.imageUrls()) {
      if (url.startsWith('blob:')) {
        URL.revokeObjectURL(url);
      }
    }
  }

  // ── Shareable link encoding ────────────────────────────────────────────────
  // We pack a trimmed result into a URL-safe base64 string placed in the hash
  // fragment so it never hits a server. This gives shareable, refresh-proof
  // links with zero backend.

  /** Explicit allowlist. Keep the only two free-text fields visible in the share preview. */
  encodeShareToken(result: AnalysisResponse): string {
    const payload = {
      a: result.attraction_score,
      g: result.ghosting_risk,
      h: result.conversation_health,
      e: result.response_effort_balance,
      m: result.meetup_readiness,
      c: result.confidence_score,
      r: result.rizz_score,
      st: result.conversation_stage,
      mo: result.momentum,
      ar: result.archetype,
      bv: result.brutal_verdict,
    };
    return this.toBase64Url(JSON.stringify(payload));
  }

  /** Reconstruct a (partial) AnalysisResponse from a share token. */
  decodeShareToken(token: string): AnalysisResponse | null {
    try {
      const p = JSON.parse(this.fromBase64Url(token));
      if (typeof p?.bv !== 'string' || !p.bv.trim()) return null;
      return {
        ...normalizeAnalysis({
          attraction_score: p.a,
          ghosting_risk: p.g,
          conversation_health: p.h,
          response_effort_balance: p.e,
          meetup_readiness: p.m,
          confidence_score: p.c,
          rizz_score: p.r,
          conversation_stage: p.st,
          momentum: p.mo,
          archetype: p.ar,
          brutal_verdict: p.bv,
        }),
        rizz_roast: '',
        fake_golddigger_reason: '',
        next_move: '',
      };
    } catch {
      return null;
    }
  }

  private toBase64Url(input: string): string {
    const b64 = btoa(String.fromCharCode(...new TextEncoder().encode(input)));
    return b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  private fromBase64Url(input: string): string {
    const b64 = input.replace(/-/g, '+').replace(/_/g, '/');
    const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
    return new TextDecoder().decode(Uint8Array.from(atob(padded), (char) => char.charCodeAt(0)));
  }
}
