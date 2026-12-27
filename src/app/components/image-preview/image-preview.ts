import { Component, input, output } from '@angular/core';
import { Icon } from '../icon';

@Component({
  selector: 'app-image-preview',
  imports: [Icon],
  templateUrl: './image-preview.html',
  styleUrl: './image-preview.css',
})
export class ImagePreview {
  readonly imageUrl = input.required<string>();
  readonly fileName = input.required<string>();
  readonly removed = output<void>();
}
