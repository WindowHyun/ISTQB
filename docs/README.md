# 문서 색인

**문서를 새로 만들면 여기에 줄을 추가합니다.** 링크가 없는 문서는 없는 문서와 같습니다.

## 변경을 시작하기 전에 — 하네스

하네스는 변경이 동작한다는 것을 반복해서 증명하고, 같은 유형의 결함이 다시 들어오지 않게 막는 검사 체계입니다.

| 무엇을 고치나 | 문서 |
| --- | --- |
| 무엇이든 — 먼저 읽는 라우팅·검증 표 | [`../AGENTS.md`](../AGENTS.md) |
| 문항 데이터·정답·이미지·보정 도구 | [`harness/data.md`](./harness/data.md) |
| UI·CSS·렌더링·반응형 | [`harness/ui-render.md`](./harness/ui-render.md) |
| 풀이 모드·채점·통계·저장 | [`harness/app-logic.md`](./harness/app-logic.md) |
| Android·Capacitor·JS 브리지 | [`harness/android.md`](./harness/android.md) |
| 테스트·E2E·뮤테이션·CI | [`harness/testing.md`](./harness/testing.md) |

## 검증과 배포

| 알고 싶은 것 | 문서 |
| --- | --- |
| 어떤 동작을 어느 E2E 스펙이 보나 | [`e2e-test-scenarios.md`](./e2e-test-scenarios.md) |
| CI 워크플로 | [`ci/README.md`](./ci/README.md) |
| 릴리스 점검·배포·롤백 | [`release-playbook.md`](./release-playbook.md) |
| Firebase 최초 설정·APK 서명 | [`firebase-app-distribution.md`](./firebase-app-distribution.md) |

## 결정 기록

현행 규칙의 경위와 당시 실측입니다.

| 문서 | 내용 |
| --- | --- |
| [`decisions/mutation-gates.md`](./decisions/mutation-gates.md) | 뮤테이션 게이트를 둘로 나눈 이유, 저장 계층 래칫 실측 |
| [`decisions/e2e-test-budget.md`](./decisions/e2e-test-budget.md) | 스펙 예산과 잡 타임아웃 부등식이 생긴 사건 |
| [`decisions/webkit-render-cost.md`](./decisions/webkit-render-cost.md) | WebKit 렌더 비용 측정, Safari 게이트 제거 |

## 설계 자료

[`ui-mockups/`](./ui-mockups/README.md) — 모바일 풀이 흐름의 HTML 시안과 구현 전후 스크린샷.

## 아카이브 — [`archive/`](./archive/)

역할이 끝난 기록입니다. 당시 사실이므로 고치지 않고, **현행 규칙의 근거로 쓰지 않습니다.**

| 문서 | 시점 | 내용 |
| --- | --- | --- |
| `slimming-report-2026-09-29.md` | 2026-09-29 | 문서·E2E·CI 축소안과 적용 결과 |
| `code-audit-report.html` · `code-audit-2026-08-18.md` | 2026-08 | 코드 점검 6회차 |
| `project-history.html` | ~2026-08-20 | 진행 기록 |
| `commit-dashboard.html` | 2026-07-30 | 커밋·이슈 대시보드 |
| `report-weak-chapter-and-quick-random.md` | 2026-07-29 | 약점 분석·퀵 착수 전 설계 |
| `qa-report.html` | 2026-07-26 | 구동 점검 리포트 |

## 문서를 고칠 때

- 규칙은 한 줄, 근거는 한 줄. 경위와 실측이 필요하면 `decisions/`에 쓰고 링크한다.
- 같은 규칙을 두 문서에 쓰지 않는다. 한 곳에 쓰고 나머지는 링크한다.
- 실측값(테스트 개수·점수·소요 시간)은 적지 않는다. 설정·계약 테스트가 강제하는 값만 적는다.
- 문서로 반복해서 경고하게 되는 규칙은 검사나 스크립트로 옮길 수 있는지 먼저 본다.
