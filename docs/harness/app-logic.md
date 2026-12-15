# 앱 로직 하네스

적용: `src/store/**`, `src/hooks/**`, `src/utils/**`(parser 제외) — 풀이 모드(연습·시험·퀵·오답, 통계에서만 들어가는 챕터 미니 시험 = 내부 모드 `random`), 채점, 챕터 통계, 오답 노트, 저장(localStorage·IndexedDB)·복원, 가져오기/내보내기, 제품(ISTQB↔CSTS) 스코프, 탭 간 동기화.

## 필수 점검

```bash
npm run typecheck && npm run typecheck:test
npm test
npm run test:e2e
```

- 채점·통계 순수 로직 → `npm run test:mutation`. `storage.ts`·`useQuizStore.ts` → `npm run test:mutation:storage`.
- 저장·복원·오프라인 → `npm run test:nf`.
- 회귀 가능성이 있는 동작은 유닛(가능하면 순수 모듈로 꺼내서)이나 E2E로 고정한다.

## 퀵 모드

퀵은 다른 모드의 전제를 깬다: 세트가 없어 `setId`가 센티넬(`QUICK`)이고, 회차를 이력(IndexedDB)이 아니라 UI 상태 키(localStorage)에 24시간만 둔다. "세트가 있다 / 이력에 남는다"를 가정한 코드가 조용히 어긋나므로, 퀵을 건드리면 아래 매트릭스의 퀵 행을 함께 확인한다.

## 시나리오 매트릭스

| 영역 | 확인할 것 |
| --- | --- |
| 연습 | 답 선택 즉시 피드백·해설, 다음 문항으로 새지 않음 |
| 시험 | 시작 게이트 → 응시 중 잠금 → 채점 후 결과·잠금 해제, 제한시간 |
| 챕터 미니 시험 | 통계에서만 진입, 무작위 순서에서도 정답 매핑 유지, '연습으로 전체 보기'는 연습 모드로 |
| 오답 | 명시적으로 다시 풀기 전까지 오답 기록 보존 |
| 이동 | 이전/다음 뒤에도 선택·상태 일관 |
| 저장 | 새로고침 후 세트·모드·문항·답안 복원 |
| 가져오기/내보내기 | 왕복하면 진행이 그대로 |
| 퀵 | 전 세트에서 뽑고, 회차 목록·요약·타임라인에 남지 않음 |
| 퀵 — 오답 | 출처 세트별로 오답노트에 뜨고, 세트 오답 버킷(`reviewIds`)은 오염되지 않음 |
| 퀵 — 영속 | 채점 직후 새로고침해도 회차·퀵 오답이 남고, 24시간 뒤 사라짐 |
| 챕터 통계 | 같은 문항을 다시 풀어도, 세트 간 재수록 문항이어도 분모를 한 번만 셈 |
| 제품 스코프 | ISTQB↔CSTS를 오가도 상태·저장 키가 새지 않음 |
| 오답 노트 배지 | 모바일 상태 줄의 숫자 = 노트가 나열하는 문항의 총수(퀵 오답 + 세트별 오답) |
| 탭 간 | 두 탭에서 진행해도 나중 저장이 앞선 기록을 지우지 않음 |

## 반복해서 나온 결함 클래스

이 저장소에서 실제로 났던 유형이다. 앱 로직을 고칠 때 훑는다.

| # | 결함 클래스 | 규칙 |
| ---: | --- | --- |
| 1 | 쓰는 곳 없는 키를 읽는다 — 화면이 "없습니다"라고 거짓 안내 | 키를 읽는 코드를 추가하면 쓰는 코드의 위치를 함께 적는다 |
| 2 | 영속화 트리거 누락 | `saveUiState` allowlist와 `useQuizStore.subscribe` 목록은 같이 고친다 |
| 3 | 제품 스코프 누락 — 이전 값이 상대 제품 키에 기록된다 | 새 상태 필드는 `sessionScopeDefaults()`에 넣는다 |
| 4 | 키 조립 중복 | 답안·채점 키는 `answerKey.ts`의 `gradeKeyFor`·`answerKeyPrefix`·`answerKeyFor`로만 만든다 |
| 5 | 전멸형 로드 | 부분 실패를 허용할 곳(퀵의 전 세트 로드)은 `Promise.all`이 아니라 `allSettled` |
| 6 | 같은 술어, 다른 범위 — 화면 카운터와 기록이 갈린다 | 세는 범위까지 교차 계약 검사로 고정한다(`quickStats.test.ts` '점수판 × 채점 범위'). '답함'은 `isAnsweredInMode` 하나로 |
| 7 | 동기 상태 + 비동기 목록 — 새 모드에 옛 문항이 잠깐 뜬다 | 목록 출처를 `data-list-mode\|set\|chapter`에 적고 진입은 그 값으로 기다린다(`waitForList`) |
| 8 | 미룬 저장이 키를 나중에 읽는다 | 디바운스 쓰기는 필요한 값을 전부 인자로 받는다. 키 함수에 기본값을 두지 않는다(`uiStorageKey(product)`) |
| 9 | 짝지어 지울 상태를 한 경로만 지운다 | 초기화 경로를 전부 세고 헬퍼 하나로 모은다(`dropQuickGraded`) |
| 10 | 키에 축이 하나 빠졌다 | 키 규약을 바꾸면 쓰는 곳을 전수 조사한다(`reviewKeyFor`·`isReviewKeyOf`) |
| 11 | 새 오버레이가 뒤로가기 레지스트리에 없다 — APK에서만 드러남 | 같은 커밋에 `useBackDismiss`(또는 `registerBackGuard`)를 넣는다 |
| 12 | 이름과 다른 동작 | 버튼이 약속한 일을 실제로 하는지 본다. 동작할 수 없는 컨트롤은 내린다 |
| 13 | 입구가 둘인 동작(사이드바·모바일 시트)의 가드가 한쪽에만 남는다 | 가드는 공용 함수에 둔다(`requestSetChange`·`startRetryWrong`) |
| 14 | 저장값에서 파생한 표시와 로컬 상태 표시가 갈린다 | 같은 값을 두 번 들지 말고 하나에서 파생한다(`isFeedbackConfirmed`). 저장되지 않는 사용자 결정만 로컬 상태 |
| 15 | 목록 규칙을 소비처마다 들고 있어 서로 다른 목록이 나온다 | 한 함수에서 만든다(`productSets`). 비싼 파생은 결과를 공유한다(`deriveWrongNote`) |
| 16 | 저장소는 통과하지만 렌더가 던지는 값(가져온 `createdAt: 1e20` → `RangeError`로 통계 화면 전체가 사라짐) | 렌더 포매터는 읽을 수 없는 값에 던지지 않고 비운다(`formatRoundDate`). 저장 경계의 필터는 아직 없다 — 오답 노트의 '최근 응시'는 'Invalid Date'로 찍힌다 |

## 사용 통계(GA4)

구현: `utils/analytics.ts`(전송·끄기), `utils/analyticsEvents.ts`(스토어 전이 → 이벤트), `components/common/AnalyticsNotice.tsx`(안내·스위치). 운영 설정은 [`../release-playbook.md`](../release-playbook.md) §2.

- 측정 ID(`VITE_GA_ID`)가 없으면 완전히 꺼진다(스크립트·안내·스위치 모두). 로컬·E2E·CI가 그 상태다.
- **보내는 것은 행동 이름과 `mode`·`product`뿐이다.** 문항·답안·점수·챕터·세트명은 싣지 않는다. 허용 키·값은 `sanitizeParams`가 강제한다.
- 이벤트: `mode_enter`(내부 모드 `random`은 `mini`, 세션 복원도 센다) · `exam_graded`(퀵은 보내지 않음) · `stats_open` · `wrong_note_open` · `backup_export` · `backup_import`.
- 이벤트는 스토어 전이(`deriveEvents`)에서 만든다. 예외는 전이가 없는 채점(`useQuizSession`)과 백업(`AppModals`)이다. 새 진입로를 만들면 이 구독에 걸리는지 본다.
- `backup_export`는 내보내기가 끝난 뒤에 센다(APK 브리지의 실패는 반환값이 없어 걸러지지 않는다).
- `page_view`와 GA4 자동 이벤트는 의도해서 남긴다(방문 수의 분모).
- 기본값은 켜짐(옵트아웃, `istqb-analytics-optout`)이고 Do Not Track이면 켤 수 없다. 옵트인으로 바꾸려면 `analytics.ts`의 `optedOut`을 뒤집는다.
- 끄기는 다른 탭에도 `storage` 이벤트로 전파한다. 안내·스위치는 `subscribeAnalytics`를 구독한다.

## 보고 추가 항목

- 확인한 시나리오(자동/수동)와 고려한 저장소·상태 리스크
- 사람이 탐색해 봐야 할 워크플로
