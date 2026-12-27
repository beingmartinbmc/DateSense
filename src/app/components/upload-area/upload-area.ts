import { Component, input, output, signal } from '@angular/core';
import { Icon } from '../icon';

@Component({
  selector: 'app-upload-area',
  imports: [Icon],
  templateUrl: './upload-area.html',
  styleUrl: './upload-area.css',
})
export class UploadArea {
  readonly count = input.required<number>();
  readonly filesSelected = output<File[]>();
  readonly dragging = signal(false);
  readonly pasteShortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.dragging.set(false);
    this.select(event.dataTransfer?.files);
  }

  select(files?: FileList | null): void {
    if (files?.length) this.filesSelected.emit(Array.from(files));
  }
}
