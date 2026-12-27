import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { ApiService } from './api.service';
import { REPLY_TONES } from '../models/analysis.model';
import { buildScreenshotPrompt } from '../prompt';

describe('Gateway requests', () => {
  const post = vi.fn();
  let api: ApiService;

  beforeEach(() => {
    post.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: HttpClient, useValue: { post } }] });
    api = TestBed.inject(ApiService);
  });

  it('uses the chat analysis prompt and normalizes the returned report', async () => {
    post.mockReturnValue(of({ data: { output_text: '{"attraction_score":82}' } }));
    const chatMessages = 'You: tea?\nThem: absolutely!';
    const result = await firstValueFrom(api.analyzeManual({ chatMessages }));
    expect(result.attraction_score).toBe(82);
    expect(post).toHaveBeenCalledWith(
      environment.apiUrl,
      expect.objectContaining({
        maxTokens: 4000,
        messages: [
          { role: 'system', content: expect.any(String) },
          { role: 'user', content: expect.stringContaining(chatMessages) },
        ],
      }),
    );
  });

  it('requests every reply tone with the initial report in both input modes', async () => {
    const suggestions = Object.fromEntries(REPLY_TONES.map((tone) => [tone, [`Tea? (${tone})`]]));
    post.mockReturnValue(of({ reply_suggestions: suggestions }));
    const result = await firstValueFrom(api.analyzeManual({ chatMessages: 'Them: I love tea' }));
    expect(result.reply_suggestions).toEqual(suggestions);
    expect(post).toHaveBeenCalledTimes(1);
    for (const prompt of [post.mock.calls[0][1].messages[1].content, buildScreenshotPrompt()]) {
      for (const tone of REPLY_TONES) expect(prompt).toContain(`"${tone}": [`);
      expect(prompt).not.toContain('conversation_digest');
    }
  });

  it('surfaces authentication errors without retrying', async () => {
    const unauthorized = vi.fn(() => new HttpErrorResponse({ status: 401 }));
    post.mockReturnValue(throwError(unauthorized));
    await expect(firstValueFrom(api.analyzeManual({ chatMessages: 'hi' }))).rejects.toMatchObject({
      status: 401,
    });
    expect(unauthorized).toHaveBeenCalledTimes(1);
  });
});
