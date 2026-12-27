import { Component, input, computed } from '@angular/core';

@Component({
  selector: 'app-date-ideas',
  templateUrl: './date-ideas.html',
  styleUrl: './date-ideas.css',
})
export class DateIdeas {
  readonly ideas = input.required<string[]>();
  readonly uniqueIdeas = computed(() => [...new Set(this.ideas())]);
}
