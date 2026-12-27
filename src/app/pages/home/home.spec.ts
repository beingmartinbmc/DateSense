import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Subject } from 'rxjs';
import { Home } from './home';
import { SAMPLE_RESULT } from '../../sample-chat';
import { AnalysisResponse } from '../../models/analysis.model';
import { AnalyticsService } from '../../services/analytics.service';
import { ApiService } from '../../services/api.service';
import { UsageGuardService } from '../../services/usage-guard.service';
import { ResultStore } from '../../services/result-store.service';

describe('Conversation input', () => {
  const screenshot = new File(['image'], 'test.png', { type: 'image/png' });
  const revoke = vi.fn();
  const navigate = vi.fn();
  const guard = {
    blockReason: vi.fn(),
    recordAnalysis: vi.fn(),
    getQuota: () => ({ used: 0, limit: 40 }),
  };
  const api = { analyzeScreenshots: vi.fn(), analyzeManual: vi.fn() };
  let pending: Subject<AnalysisResponse>;

  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubGlobal('URL', { createObjectURL: () => 'blob:preview', revokeObjectURL: revoke });
    pending = new Subject<AnalysisResponse>();
    api.analyzeManual.mockReturnValue(pending);
    api.analyzeScreenshots.mockReturnValue(pending);
    TestBed.configureTestingModule({
      imports: [Home],
      providers: [
        { provide: ApiService, useValue: api },
        { provide: Router, useValue: { navigate } },
        { provide: UsageGuardService, useValue: guard },
        { provide: AnalyticsService, useValue: { track: vi.fn() } },
      ],
    });
  });

  afterEach(() => {
    TestBed.inject(ResultStore).clear();
    vi.unstubAllGlobals();
  });

  it('passes only the active input, trims pasted text and blocks duplicate requests', () => {
    const fixture = TestBed.createComponent(Home);
    const home = fixture.componentInstance;
    home.onFilesSelected([screenshot]);
    home.selectMode('manual');
    home.chat.set('  You: Hi!  ');
    home.analyze();
    home.analyze();
    expect(api.analyzeManual).toHaveBeenCalledExactlyOnceWith({ chatMessages: 'You: Hi!' });
    expect(api.analyzeScreenshots).not.toHaveBeenCalled();
    pending.next(SAMPLE_RESULT);
    fixture.destroy();
    expect(revoke).toHaveBeenCalledWith('blob:preview');
    expect(TestBed.inject(ResultStore).imageUrls()).toEqual([]);
    expect(navigate).toHaveBeenCalledExactlyOnceWith(['/dashboard']);
  });

  it('keeps previews alive for the report on successful upload', () => {
    const fixture = TestBed.createComponent(Home);
    const home = fixture.componentInstance;
    home.onFilesSelected([screenshot]);
    home.analyze();
    expect(api.analyzeScreenshots).toHaveBeenCalledWith([screenshot]);
    pending.next(SAMPLE_RESULT);
    fixture.destroy();
    expect(revoke).not.toHaveBeenCalled();
    expect(TestBed.inject(ResultStore).imageUrls()).toEqual(['blob:preview']);
  });

  it('cancels work without dropping the input or navigating on a late result', () => {
    const home = TestBed.createComponent(Home).componentInstance;
    home.onFilesSelected([screenshot]);
    home.analyze();
    home.cancel();
    pending.next(SAMPLE_RESULT);
    expect(home.loading()).toBe(false);
    expect(home.previews()).toHaveLength(1);
    expect(navigate).not.toHaveBeenCalled();
  });

  it('rejects invalid paste, oversized selections, empty inputs and excess text before charging quota', () => {
    const home = TestBed.createComponent(Home).componentInstance;
    const unsupported = new File(['data'], 'test.gif', { type: 'image/gif' });
    home.onPaste({
      clipboardData: { files: [unsupported] },
      preventDefault: vi.fn(),
    } as unknown as ClipboardEvent);
    expect(home.error()).toContain('PNG');
    home.onFilesSelected(Array(11).fill(screenshot));
    expect(home.error()).toContain('10 screenshots');
    expect(home.previews()).toEqual([]);
    home.analyze();
    home.selectMode('manual');
    home.chat.set('  ');
    home.analyze();
    home.chat.set('x'.repeat(home.textLimit + 1));
    home.analyze();
    expect(guard.recordAnalysis).not.toHaveBeenCalled();
    expect(api.analyzeManual).not.toHaveBeenCalled();
    expect(api.analyzeScreenshots).not.toHaveBeenCalled();
  });
});
