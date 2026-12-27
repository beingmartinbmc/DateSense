import { Component, inject, signal } from '@angular/core';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Icon } from '../../components/icon';
import { ScoreCard } from '../../components/score-card/score-card';
import { ReplyList } from '../../components/reply-list/reply-list';
import { DateIdeas } from '../../components/date-ideas/date-ideas';
import { ShareCard } from '../../components/share-card/share-card';
import { AnalysisResponse } from '../../models/analysis.model';
import { ResultStore } from '../../services/result-store.service';
import { AnalyticsService } from '../../services/analytics.service';
import { SAMPLE_CHAT, SAMPLE_RESULT } from '../../sample-chat';

@Component({
  selector: 'app-dashboard',
  imports: [Icon, ScoreCard, ReplyList, DateIdeas, ShareCard, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly store = inject(ResultStore);
  private readonly analytics = inject(AnalyticsService);
  readonly result = signal<AnalysisResponse | null>(null);
  readonly sample = this.route.snapshot.routeConfig?.path === 'sample';
  readonly shared = this.route.snapshot.paramMap.has('token');
  readonly messages = SAMPLE_CHAT.split('\n');
  readonly images = this.store.imageUrls;

  constructor() {
    if (this.shared) {
      // Visiting a shared link must never fall back to the visitor's private report.
      this.route.paramMap.pipe(takeUntilDestroyed()).subscribe((params) => {
        const decoded = this.store.decodeShareToken(params.get('token') ?? '');
        this.result.set(decoded);
        if (decoded) this.analytics.track('shared_link_opened');
      });
    } else if (this.sample) {
      this.result.set(SAMPLE_RESULT);
    } else if (this.store.restore()) {
      this.result.set(this.store.result());
    } else {
      this.router.navigate(['/'], { replaceUrl: true });
      return;
    }
    this.analytics.track('page_view', {
      page: this.shared ? 'shared' : this.sample ? 'sample' : 'dashboard',
    });
  }

  clear(): void {
    this.store.clear();
    this.router.navigate(['/'], { replaceUrl: true });
  }
}
