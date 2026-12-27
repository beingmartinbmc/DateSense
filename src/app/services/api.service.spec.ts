import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { environment } from '../../environments/environment';
import { ApiService } from './api.service';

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
        maxTokens: 2800,
        messages: [
          { role: 'system', content: expect.any(String) },
          { role: 'user', content: expect.stringContaining(chatMessages) },
        ],
      }),
    );
  });

  it('rewrites just the replies with the chosen tone and transcript', async () => {
    post.mockReturnValue(of({ reply_suggestions: ['  Tea at 4? ', ''] }));
    const replies = await firstValueFrom(
      api.regenerateReplies({
        tone: 'Playful',
        chatMessages: 'Them: I love tea',
      }),
    );
    expect(replies).toEqual(['Tea at 4?']);
    const request = post.mock.calls[0][1];
    expect(request.maxTokens).toBe(700);
    expect(request.messages[1].content).toContain('Playful');
    expect(request.messages[1].content).toContain('Them: I love tea');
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
