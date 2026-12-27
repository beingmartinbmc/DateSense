import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { REPLY_TONES } from '../../models/analysis.model';
import { SAMPLE_RESULT } from '../../sample-chat';
import { ReplyList } from './reply-list';

describe('ReplyList', () => {
  it('switches between all eight tones locally, including repeated selections', () => {
    // No HTTP provider. Tone changes must work without an API service.
    const fixture = TestBed.createComponent(ReplyList);
    fixture.componentRef.setInput('suggestions', SAMPLE_RESULT.reply_suggestions);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('.tones button'));
    expect(buttons.map((button) => button.textContent?.trim())).toEqual(REPLY_TONES);
    expect(buttons[0].getAttribute('aria-pressed')).toBe('true');

    for (const button of [...buttons, buttons[0], buttons[0], buttons[3]]) {
      button.click();
      fixture.detectChanges();
      const tone = REPLY_TONES[buttons.indexOf(button)];
      expect(button.getAttribute('aria-pressed')).toBe('true');
      expect(Array.from(root.querySelectorAll('.reply p'), (p) => p.textContent)).toEqual(
        SAMPLE_RESULT.reply_suggestions![tone],
      );
    }
  });

  it('shows a single available group without offering missing tones', () => {
    const fixture = TestBed.createComponent(ReplyList);
    fixture.componentRef.setInput('suggestions', { Direct: ['Tea tomorrow?'] });
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.reply p').textContent).toBe('Tea tomorrow?');
    expect(fixture.nativeElement.querySelector('.tones')).toBeNull();
  });
});
