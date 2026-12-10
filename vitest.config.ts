import { defineConfig } from "vitest/config";
import { sharedTest } from "./vitest.shared.config";

// 유닛 테스트 전용 설정. (vite.config.ts의 React/PWA 플러그인을 로드하지 않도록 별도 파일)
export default defineConfig({
  test: {
    ...sharedTest,
    // 루트(middleware.test.ts — 운영 사이트 인증 관문)와 scripts/(데이터 보정·CI 분류 계약)도
    // 돌린다. 커버리지 include 밖이라 임계값에는 영향이 없다.
    include: ["src/**/*.test.ts", "*.test.ts", "scripts/**/*.test.ts"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      // components/app은 넣지 않는다 — 뷰 계층이라 E2E가 담당한다. hooks는 순수 로직을
      // 품고 있어 넣는다(낮더라도 보이게 두어야 나빠지는 것을 안다).
      include: ["src/store/**", "src/utils/**", "src/hooks/**"],
      // "지금보다 나빠지지 않는다"는 바닥이다(실측보다 약 2%p 아래). 올리는 방법은
      // docs/harness/testing.md의 '커버리지'. 새 분기를 더하면 그 테스트를 같은 커밋에 넣는다.
      thresholds: {
        statements: 80,
        branches: 77,
        functions: 75,
        lines: 81,
      },
    },
  },
});
