import {
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  OnDestroy,
  signal,
} from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { finalize, Subscription } from 'rxjs';
import { Icon } from '../../components/icon';
import { UploadArea } from '../../components/upload-area/upload-area';
import { ImagePreview } from '../../components/image-preview/image-preview';
import { ApiService } from '../../services/api.service';
import { ResultStore } from '../../services/result-store.service';
import { UsageGuardService } from '../../services/usage-guard.service';
import { AnalyticsService } from '../../services/analytics.service';

type Mode = 'screenshots' | 'manual';

@Component({
  selector: 'app-home',
  imports: [Icon, UploadArea, ImagePreview],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnDestroy {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly store = inject(ResultStore);
  private readonly guard = inject(UsageGuardService);
  private readonly analytics = inject(AnalyticsService);
  private readonly destroyRef = inject(DestroyRef);
  private request?: Subscription;

  readonly mode = signal<Mode>('screenshots');
  readonly chat = signal('');
  readonly previews = signal<{ file: File; url: string }[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  private readonly quota = signal(this.guard.getQuota());
  readonly remaining = computed(() => Math.max(0, this.quota().limit - this.quota().used));
  readonly textLimit = 16000;

  constructor() {
    this.analytics.track('page_view', { page: 'home' });
  }

  selectMode(mode: Mode): void {
    this.mode.set(mode);
    this.error.set('');
  }

  @HostListener('document:paste', ['$event'])
  onPaste(event: ClipboardEvent): void {
    if (this.loading() || document.querySelector('dialog[open]')) return;
    const files = event.clipboardData?.files;
    if (!files?.length) return;
    event.preventDefault();
    this.selectMode('screenshots');
    this.onFilesSelected(Array.from(files));
  }

  onFilesSelected(files: File[]): void {
    if (this.previews().length + files.length > 10) {
      this.error.set('You can add up to 10 screenshots. Remove one to make room.');
      return;
    }
    if (
      files.some(
        (file) => !['image/png', 'image/jpeg', 'image/jpg', 'image/webp'].includes(file.type),
      )
    ) {
      this.error.set('Choose a PNG, JPG or WebP screenshot.');
      return;
    }
    if (files.some((file) => !file.size || file.size > 10 * 1024 * 1024)) {
      this.error.set('Each screenshot must be a non-empty file up to 10 MB.');
      return;
    }
    this.error.set('');
    this.previews.update((list) => [
      ...list,
      ...files.map((file) => ({ file, url: URL.createObjectURL(file) })),
    ]);
    this.analytics.track('screenshots_uploaded', { count: files.length });
  }

  removeFile(index: number): void {
    URL.revokeObjectURL(this.previews()[index].url);
    this.previews.update((list) => list.filter((_, i) => i !== index));
    this.error.set('');
  }

  analyze(): void {
    if (this.loading()) return;
    const mode = this.mode();
    const images = mode === 'screenshots';
    const files = this.previews().map((p) => p.file);
    const chatMessages = this.chat().trim();
    if (images && !files.length) {
      this.error.set('Add at least one screenshot or switch to Paste text.');
      return;
    }
    if (!images && (!chatMessages || this.chat().length > this.textLimit)) {
      this.error.set('Paste a conversation of up to 16,000 characters.');
      return;
    }
    const block = this.guard.blockReason();
    if (block) {
      this.error.set(block);
      this.analytics.track('analysis_failed', { mode, reason: 'rate_limited' });
      return;
    }

    this.guard.recordAnalysis();
    this.quota.set(this.guard.getQuota());
    this.loading.set(true);
    this.error.set('');
    this.analytics.track('analysis_started', { mode, files: images ? files.length : 0 });
    const request = images
      ? this.api.analyzeScreenshots(files)
      : this.api.analyzeManual({ chatMessages });
    this.request = request
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.loading.set(false)),
      )
      .subscribe({
        next: (result) => {
          // Transfer preview ownership to the report. No conversation data in history.state.
          this.store.set(result, images ? this.previews().map((p) => p.url) : []);
          if (images) this.previews.set([]);
          this.analytics.track('analysis_succeeded', { mode });
          this.router.navigate(['/dashboard']);
        },
        error: (error) => {
          this.analytics.track('analysis_failed', { mode, reason: 'request_error' });
          this.error.set(this.messageFor(error));
        },
      });
  }

  cancel(): void {
    this.request?.unsubscribe();
  }

  ngOnDestroy(): void {
    for (const { url } of this.previews()) URL.revokeObjectURL(url);
  }

  private messageFor(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      switch (error.status) {
        case 0:
          return 'Couldn’t reach DateSense. Check your connection and try again.';
        case 401:
        case 403:
          return 'AI analysis is unavailable on this site. You can still try the sample chat.';
        case 413:
          return 'That chat is too large. Try fewer screenshots or a shorter exchange.';
        case 429:
          return 'Too many requests. Wait a moment and try again.';
        default:
          return 'The analysis service is unavailable. Please try again later.';
      }
    }
    return 'Couldn’t read this chat. Try a clearer screenshot or paste the conversation as text.';
  }
}
