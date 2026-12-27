import { Component, input } from '@angular/core';

@Component({
  selector: 'app-score-card',
  templateUrl: './score-card.html',
  styleUrl: './score-card.css',
})
export class ScoreCard {
  readonly label = input.required<string>();
  readonly score = input.required<number>();
  readonly color = input.required<'pink' | 'lilac' | 'yellow' | 'mint'>();
}
