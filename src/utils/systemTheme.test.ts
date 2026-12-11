// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SYSTEM_THEME_EVENT, isSystemDark, watchSystemDark } from './systemTheme';

let mediaDark = false;

beforeEach(() => {
  mediaDark = false;
  window.matchMedia = vi.fn(() => ({
    matches: mediaDark,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  })) as unknown as typeof window.matchMedia;
});

afterEach(() => { delete window.AndroidTheme; });

describe('isSystemDark', () => {
  it('웹에서는 matchMedia를 따른다', () => {
    expect(isSystemDark()).toBe(false);
    mediaDark = true;
    expect(isSystemDark()).toBe(true);
  });

  it.each([true, false])('APK에서는 matchMedia와 어긋나도 네이티브 값(%s)을 따른다', (native) => {
    mediaDark = !native;
    window.AndroidTheme = { setSystemBars: vi.fn(), isSystemDark: () => native };
    expect(isSystemDark()).toBe(native);
  });

  it('브리지가 던지면 matchMedia로 폴백한다', () => {
    mediaDark = true;
    window.AndroidTheme = { setSystemBars: vi.fn(), isSystemDark: () => { throw new Error('x'); } };
    expect(isSystemDark()).toBe(true);
  });
});

describe('watchSystemDark', () => {
  it('네이티브 이벤트를 받고, 해제하면 더 받지 않는다', () => {
    const onChange = vi.fn();
    const stop = watchSystemDark(onChange);
    window.dispatchEvent(new Event(SYSTEM_THEME_EVENT));
    expect(onChange).toHaveBeenCalledTimes(1);
    stop();
    window.dispatchEvent(new Event(SYSTEM_THEME_EVENT));
    expect(onChange).toHaveBeenCalledTimes(1);
  });
});
