// vitest.config.ts와 vitest.stryker.config.ts가 함께 쓰는 실행 설정.
export const sharedTest = {
  environment: "node",
  // Node 25부터 전역 `localStorage`가 기본으로 켜져 있고(--localstorage-file이 없으면 undefined),
  // 그것이 jsdom의 localStorage를 가려 저장 계층 유닛이 전부 실패한다. CI(Node 24)와 같게 끈다.
  execArgv: ["--no-experimental-webstorage"],
};
