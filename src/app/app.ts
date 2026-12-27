import { Component, computed, inject, OnInit } from '@angular/core';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { Icon } from './components/icon';
import { AnalyticsService } from './services/analytics.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, Icon],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  protected readonly analytics = inject(AnalyticsService);
  private readonly router = inject(Router);
  readonly home = computed(
    () => !this.router.lastSuccessfulNavigation()?.finalUrl?.root.children['primary'],
  );

  ngOnInit(): void {
    this.analytics.init();
  }
}
