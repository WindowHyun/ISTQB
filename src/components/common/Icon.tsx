// 선 아이콘 — 이모지는 기기마다 모양·색이 달라 테마를 따르지 않는다. 글자색(currentColor)과
// 글자 크기(em)를 따르며, 뜻은 옆의 글자가 전하므로 보조기기에는 숨긴다.
const PATHS = {
  book: 'M12 6c-2-1.5-5-2-9-1.5v14c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5v-14c-4-.5-7 0-9 1.5zM12 6v14',
  report: 'M11 4H4v16h16v-7M17.5 3.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4z',
  chart: 'M4 20h16M7 20v-7M12 20V5M17 20v-11',
  gear: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9 7 7M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1',
  notebook: 'M6 3h13v18H6zM6 3v18M3 7h3M3 12h3M3 17h3M10 8h5',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  folder: 'M3 6h6l2 3h10v10H3z',
  target: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
  lock: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4',
  warning: 'M12 3 2 21h20zM12 10v5M12 18v.5',
  check: 'M4 12.5 9.5 18 20 6.5',
  cross: 'M6 6l12 12M18 6 6 18',
} as const;

export type IconName = keyof typeof PATHS;

export const Icon = ({ name }: { name: IconName }) => (
  <svg
    className="icon"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    <path d={PATHS[name]} />
  </svg>
);
