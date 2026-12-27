import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import {
  Observable,
  concatMap,
  from,
  map,
  retry,
  switchMap,
  throwError,
  timeout,
  timer,
  toArray,
} from 'rxjs';
import {
  parseAnalysisResponse,
  normalizeStringList,
  parseJsonPayload,
  extractContent,
} from './analysis-parser';
import { AnalysisResponse, ManualInputData, ReplyTone } from '../models/analysis.model';
import { environment } from '../../environments/environment';

type MessageContent =
  | string
  | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }>;

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  analyzeScreenshots(files: File[]): Observable<AnalysisResponse> {
    // Decode one phone screenshot at a time to bound peak canvas memory.
    // Unsubscribing stops the queue and cancels any active gateway request.
    return from(files).pipe(
      concatMap((file) => this.compressImage(file)),
      toArray(),
      switchMap((urls) =>
        this.request((prompt) => [
          { type: 'text', text: prompt.buildScreenshotPrompt() },
          ...urls.map((url) => ({ type: 'image_url' as const, image_url: { url } })),
        ]),
      ),
      map(parseAnalysisResponse),
    );
  }

  private async compressImage(file: File): Promise<string> {
    const url = URL.createObjectURL(file);
    const image = new Image();
    try {
      image.src = url;
      await image.decode();
      const scale = Math.min(1, 2000 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Canvas unavailable');
      context.fillStyle = '#fff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);

      // Use asynchronous encoding so large screenshots don't block interaction.
      const jpeg = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (blob) => (blob ? resolve(blob) : reject(new Error('Image encoding failed'))),
          'image/jpeg',
          0.85,
        ),
      );
      return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(jpeg);
      });
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  analyzeManual(data: ManualInputData): Observable<AnalysisResponse> {
    return this.request((prompt) => prompt.buildManualPrompt(data)).pipe(
      map(parseAnalysisResponse),
    );
  }

  regenerateReplies(input: {
    tone: ReplyTone;
    chatMessages?: string;
    archetype?: string;
    brutalVerdict?: string;
    count?: number;
  }): Observable<string[]> {
    return this.request((prompt) => prompt.buildReplyTonePrompt(input), 700, 0.8).pipe(
      map((res) => {
        const data = parseJsonPayload(extractContent(res));
        const replies = normalizeStringList(data?.reply_suggestions);
        if (!replies.length) throw new Error('The AI did not return any replies.');
        return replies;
      }),
    );
  }

  private request(
    content: (prompt: typeof import('../prompt')) => MessageContent,
    maxTokens = 2800,
    temperature = 0.2,
  ) {
    // A local sample report doesn't need to download the model instructions.
    return from(import('../prompt')).pipe(
      switchMap((prompt) =>
        this.http
          .post<unknown>(environment.apiUrl, {
            messages: [
              { role: 'system', content: prompt.DATESENSE_SYSTEM_CONTEXT },
              { role: 'user', content: content(prompt) },
            ],
            maxTokens,
            temperature,
            topP: 0.9,
            frequencyPenalty: 0,
            presencePenalty: 0,
          })
          .pipe(
            timeout(environment.requestTimeoutMs),
            retry({
              count: environment.maxRetries,
              delay: (error, attempt) => {
                const status = error?.status;
                if (
                  error?.name !== 'TimeoutError' &&
                  status !== 0 &&
                  status !== 429 &&
                  !(status >= 500 && status < 600)
                ) {
                  return throwError(() => error);
                }
                return timer(environment.retryBaseDelayMs * (2 ** (attempt - 1) + Math.random()));
              },
            }),
          ),
      ),
    );
  }
}
