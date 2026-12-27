import { Component, computed, input, signal, inject } from '@angular/core';
import { Icon } from '../icon';
import { AnalysisResponse } from '../../models/analysis.model';
import { ResultStore } from '../../services/result-store.service';
import { AnalyticsService } from '../../services/analytics.service';

@Component({
  selector: 'app-share-card',
  imports: [Icon],
  templateUrl: './share-card.html',
  styleUrl: './share-card.css',
})
export class ShareCard {
  readonly result = input.required<AnalysisResponse>();
  private readonly store = inject(ResultStore);
  private readonly analytics = inject(AnalyticsService);
  readonly status = signal<'ready' | 'copied' | 'manual'>('ready');
  readonly url = computed(() => {
    const token = this.store.encodeShareToken(this.result());
    return location.origin + location.pathname + '#/r/' + token;
  });

  async copyLink(): Promise<void> {
    try {
      await navigator.clipboard.writeText(this.url());
      this.analytics.track('share_link_copied');
      this.status.set('copied');
    } catch {
      this.status.set('manual');
    }
  }
}
