import {
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  linkedSignal,
  signal,
} from '@angular/core';
import { AnalyticsService } from '../../services/analytics.service';
import { RepliesByTone, ReplyTone, REPLY_TONES } from '../../models/analysis.model';
import { Icon } from '../icon';

@Component({
  selector: 'app-reply-list',
  imports: [Icon],
  templateUrl: './reply-list.html',
  styleUrl: './reply-list.css',
})
export class ReplyList {
  readonly suggestions = input.required<RepliesByTone>();
  private readonly analytics = inject(AnalyticsService);
  private copyTimer?: ReturnType<typeof setTimeout>;

  readonly tones = computed(() => REPLY_TONES.filter((tone) => this.suggestions()[tone]?.length));
  readonly activeTone = linkedSignal(() => this.tones()[0]);
  readonly replies = computed(() => this.suggestions()[this.activeTone()] ?? []);
  readonly error = signal('');
  readonly copiedIndex = signal<number | null>(null);

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.copyTimer));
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

  selectTone(tone: ReplyTone): void {
    this.activeTone.set(tone);
    this.copiedIndex.set(null);
    this.error.set('');
  }
}
