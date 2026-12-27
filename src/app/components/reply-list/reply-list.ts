import { Component, DestroyRef, computed, inject, input, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, of } from 'rxjs';
import { ApiService } from '../../services/api.service';
import { AnalyticsService } from '../../services/analytics.service';
import { AnalysisResponse, ReplyTone, REPLY_TONES } from '../../models/analysis.model';
import { SAMPLE_REPLIES } from '../../sample-chat';
import { Icon } from '../icon';

@Component({
  selector: 'app-reply-list',
  imports: [Icon],
  templateUrl: './reply-list.html',
  styleUrl: './reply-list.css',
})
export class ReplyList {
  readonly result = input.required<AnalysisResponse>();
  readonly sample = input(false);
  private readonly api = inject(ApiService);
  private readonly analytics = inject(AnalyticsService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly regenerated = signal<string[] | null>(null);
  private copyTimer?: ReturnType<typeof setTimeout>;

  readonly tones = REPLY_TONES;
  readonly replies = computed(() => this.regenerated() ?? this.result().reply_suggestions);
  readonly activeTone = signal<ReplyTone | null>(null);
  readonly pending = signal<ReplyTone | null>(null);
  readonly error = signal('');
  readonly copiedIndex = signal<number | null>(null);

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.copyTimer));
  }

  async copyReply(text: string, index: number): Promise<void> {
    this.error.set('');
    try {
      await navigator.clipboard.writeText(text);
      clearTimeout(this.copyTimer);
      this.copiedIndex.set(index);
      this.analytics.track('reply_copied', { index });
      this.copyTimer = setTimeout(() => this.copiedIndex.set(null), 1800);
    } catch {
      this.error.set('Clipboard unavailable. Select the reply text and copy it manually.');
    }
  }

  regenerate(tone: ReplyTone): void {
    if (this.pending()) return;
    this.error.set('');
    this.pending.set(tone);
    this.copiedIndex.set(null);
    const result = this.result();
    const request = this.sample()
      ? of(SAMPLE_REPLIES[tone])
      : this.api.regenerateReplies({
          tone,
          chatMessages: result.conversation_digest,
          archetype: result.archetype,
          brutalVerdict: result.brutal_verdict,
          count: result.reply_suggestions.length || 5,
        });

    request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.pending.set(null)),
      )
      .subscribe({
        next: (replies) => {
          this.activeTone.set(tone);
          this.regenerated.set(replies);
          this.analytics.track('replies_regenerated', { tone, sample: this.sample() });
        },
        error: () =>
          this.error.set(
            'Couldn’t rewrite these replies. Your previous suggestions are still here.',
          ),
      });
  }
}
