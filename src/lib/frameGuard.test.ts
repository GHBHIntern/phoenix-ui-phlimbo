import { describe, expect, it } from 'vitest';
import { isFramed, renderFramedNotice } from './frameGuard';

describe('isFramed', () => {
  it('is false at the top level', () => {
    const win = {} as { self: unknown; top: unknown };
    win.self = win;
    win.top = win;
    expect(isFramed(win as unknown as Window)).toBe(false);
  });

  it('is true when top is a different window', () => {
    const win = {} as { self: unknown; top: unknown };
    win.self = win;
    win.top = {};
    expect(isFramed(win as unknown as Window)).toBe(true);
  });

  it('fails closed when reading top throws', () => {
    const win = {
      get top(): Window {
        throw new Error('cross-origin');
      },
      self: {},
    };
    expect(isFramed(win as unknown as Window)).toBe(true);
  });
});

describe('renderFramedNotice', () => {
  it('replaces the root with a notice and a top-level link, never the app', () => {
    const root = document.createElement('div');
    root.innerHTML = '<span>stale</span>';
    renderFramedNotice(root, 'https://phoenixdefi.app/stake');
    expect(root.querySelector('span')).toBeNull();
    expect(root.querySelector('[role="alert"]')).not.toBeNull();
    const link = root.querySelector('a');
    expect(link?.getAttribute('href')).toBe('https://phoenixdefi.app/stake');
    expect(link?.getAttribute('target')).toBe('_blank');
    expect(link?.getAttribute('rel')).toBe('noopener noreferrer');
  });
});
