import { Component, input } from '@angular/core';

const paths = {
  play: 'M7 4.5 19 12 7 19.5Z',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  close: 'm6 6 12 12M18 6 6 18',
  image:
    'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l5-5 4 4 4-5 5 6M11 8a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  text: 'M4 5h16M4 10h11M4 15h16M4 20h9',
  spark: 'M10 4c.8 6.5 2 8 8 9-6 1-7.2 2.5-8 9-.9-6.5-2-8-8-9 6-1 7.1-2.5 8-9ZM19 2v6m-3-3h6',
  lock: 'M6 10h12q2 0 2 2v7q0 2-2 2H6q-2 0-2-2v-7q0-2 2-2ZM7.5 10V7a4.5 4.5 0 0 1 9 0v3M12 15v1',
  check: 'm4 12 5 5L20 6',
  copy: 'M9 8h10q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2V9q0-1 1-1ZM4 16q-1 0-1-2V5q0-2 2-2h9q2 0 2 1',
  link: 'm9 15 6-6m-4-2 3-3a4.95 4.95 0 0 1 7 7l-3 3m-5 3-3 3a4.95 4.95 0 0 1-7-7l3-3',
  plus: 'M4 12h16M12 4v16',
  trash: 'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15m-8 5v5m4-5v5',
};

@Component({
  selector: 'ds-icon',
  host: { 'aria-hidden': 'true' },
  styles: ':host{display:inline-flex;flex:none;width:1.25em;height:1.25em}svg{width:100%}',
  template: `<svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="2"
    stroke-linejoin="round"
    stroke-linecap="round"
  >
    <path [attr.d]="paths[name()]" />
  </svg>`,
})
export class Icon {
  readonly name = input.required<keyof typeof paths>();
  protected readonly paths = paths;
}
