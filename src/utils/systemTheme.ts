// "시스템이 다크인가"의 단일 원천.
//
// APK의 WebView는 시스템이 다크여도 prefers-color-scheme을 false로 돌려줄 때가 있다
// (Android 14 에뮬레이터: 첫 페인트는 다크, 그 뒤 조회는 false → 홈은 다크인데 풀이 화면은 라이트).
// 그래서 네이티브 브리지가 있으면 OS 설정을 직접 묻고, 웹에서만 matchMedia를 본다.
//
// ⚠ 계약: 같은 우선순위가 index.vite.html의 프리페인트 스크립트에 인라인으로 복제되어 있다.

/** MainActivity.onConfigurationChanged가 window에 쏘는 이벤트. */
export const SYSTEM_THEME_EVENT = 'android-uimode-change';

const DARK_QUERY = '(prefers-color-scheme: dark)';

export function isSystemDark(): boolean {
  const bridge = window.AndroidTheme;
  if (bridge?.isSystemDark) {
    try {
      return bridge.isSystemDark();
    } catch {
      /* 브리지가 반쯤 주입된 상태 — matchMedia로 폴백한다. */
    }
  }
  return window.matchMedia(DARK_QUERY).matches;
}

/** 시스템 테마 변경을 구독한다. 해제 함수를 반환한다. */
export function watchSystemDark(onChange: () => void): () => void {
  const mq = window.matchMedia(DARK_QUERY);
  mq.addEventListener('change', onChange);
  window.addEventListener(SYSTEM_THEME_EVENT, onChange);
  return () => {
    mq.removeEventListener('change', onChange);
    window.removeEventListener(SYSTEM_THEME_EVENT, onChange);
  };
}
