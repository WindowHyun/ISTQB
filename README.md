# ISTQB / CSTS 문제 풀이 앱 — 기능 & QA 포트폴리오

![CI](https://github.com/WindowHyun/ISTQB/actions/workflows/ci.yml/badge.svg)
![License](https://img.shields.io/badge/License-MIT%20(code)-yellow)
![stack](https://img.shields.io/badge/React%2019-TypeScript-blue)

ISTQB Foundation Level v4.0 및 CSTS(SW 테스트 전문가) 한국어 기출 **12세트·626문항**을 푸는 오프라인 CBT 문제 풀이 앱입니다. 웹(PWA)과 Android APK가 같은 React 앱을 씁니다.

기획·데이터·프론트엔드·QA·CI/CD를 혼자 맡은 프로젝트이며, "무엇을 만들었는가"보다 **"품질을 어떻게 보장했는가"** 를 보여 주는 사례입니다.

> 시험 콘텐츠 저작권상 공개 라이브 데모는 없습니다. 아래 GIF·스크린샷으로 대신합니다([라이선스](#라이선스--데이터-저작권)).

**목차** — [데모](#데모) · [주요 기능](#주요-기능) · [품질 보장](#품질-보장) · [결함 사례](#결함-사례-근본원인-분석) · [아키텍처](#아키텍처) · [포함된 문제](#포함된-문제) · [로컬 실행](#로컬-실행) · [라이선스](#라이선스--데이터-저작권)

## 데모

| 기능 | GIF |
| --- | --- |
| 연습 풀이(즉시 피드백·문항 이동) | ![연습](docs/gifs/01-practice.gif) |
| 시험 채점(점수·정답 공개) | ![채점](docs/gifs/02-grade.gif) |
| 오답 노트 | ![오답노트](docs/gifs/03-wrongnote.gif) |
| 설정(글자 크기) | ![설정](docs/gifs/04-settings.gif) |
| 모드 전환·번호 팔레트·키보드 이동 | ![네비](docs/gifs/05-nav.gif) |
| 단답형 입력·정답 확인 | ![단답형](docs/gifs/06-shortanswer.gif) |

| 화면 | PC | 모바일 |
| --- | --- | --- |
| 제품 선택 | [보기](docs/screenshots/pc/01-gate.png) | [보기](docs/screenshots/mobile/01-gate.png) |
| 연습 풀이 | [보기](docs/screenshots/pc/02-practice.png) | [보기](docs/screenshots/mobile/02-practice.png) |
| 채점 결과 | [보기](docs/screenshots/pc/03-graded.png) | [보기](docs/screenshots/mobile/03-graded.png) |
| 오답 노트 | [보기](docs/screenshots/pc/04-wrongnote.png) | [보기](docs/screenshots/mobile/04-wrongnote.png) |
| 설정 | [보기](docs/screenshots/pc/05-settings.png) | [보기](docs/screenshots/mobile/05-settings.png) |
| 그림 문항 | [보기](docs/screenshots/pc/06-figure.png) | [보기](docs/screenshots/mobile/06-figure.png) |
| 단답형 | [보기](docs/screenshots/pc/07-shortanswer.png) | [보기](docs/screenshots/mobile/07-shortanswer.png) |
| 학습 통계 | [보기](docs/screenshots/pc/08-stats.png) | [보기](docs/screenshots/mobile/08-stats.png) |
| 사용법 | [보기](docs/screenshots/pc/09-guide.png) | [보기](docs/screenshots/mobile/09-guide.png) |

모바일 풀이 흐름 개편의 이전/이후 비교는 [`docs/ui-mockups/`](docs/ui-mockups/README.md)에 있습니다.

## 주요 기능

### 풀이 모드

| 모드 | 채점 시점 | 특징 |
| --- | --- | --- |
| 연습 | 답을 고르는 즉시 | 해설까지 바로 확인 |
| 시험 | 제출 후 | "시험 시작"을 눌러야 개시, 제한시간(ISTQB 60분 · CSTS 90분), 응시 중에는 세트·모드 잠금 |
| 퀵 | 한 문항씩 | 제품의 전 세트를 섞어 끝 없이 출제. 회차 기록은 남기지 않고, 오답은 24시간만 보관 |
| 오답 | 답을 고르는 즉시 | 틀린 문항만 다시 풀기. 맞힌 문항은 복습 완료 처리 |
| 챕터 미니 시험 | 제출 후 | 학습 통계에서만 진입. 약한 챕터에서 최대 10문항 |

- 퀵은 서답형이 앞에서 어디를 끊어도 30%를 넘지 않게 섞고, 여러 세트에 재수록된 같은 문항은 한 번만 냅니다.
- 합격 판정은 자격증 규정대로 계산합니다: ISTQB는 정답률 65%, CSTS는 유형별 배점(4지선다·서답형 1.5점, 진위형 1.0점) 합산 75%.

### 학습 기록

- **학습 통계** — 챕터별 정답률(약점 강조), 세트별 회차 타임라인, 직전 회차 대비 ▲/▼
- **오답 노트** — 전 회차 오답을 세트별로 모아 문제 번호·내 답·정답 표시, 지문·해설은 본문 화면에서 확인
- **이어풀기** — 새로고침·재접속 후에도 답안과 모드 복원(localStorage·IndexedDB)
- **백업** — 풀이 기록 JSON 내보내기/가져오기

### 화면

- 모바일: 진행 스트립이 있는 하단 바, 문항 목록·세트 선택 바텀 시트, 그림 핀치 확대
- 다크 모드, 글자 크기 3단계, 키보드 조작, 색각 대비 글리프
- PDF에서 옮긴 표·그림·코드 블록·목록을 구조화해 렌더링
- PWA 오프라인 동작. 새 버전은 제품 선택 화면에서는 바로 적용하고, 풀이 중에는 배너로만 알림

## 품질 보장

### 테스트 계층

| 계층 | 도구 | 보는 것 | 위치 |
| --- | --- | --- | --- |
| 데이터 검증 | Node · Python(pymupdf) | 스키마·정답·이미지 + **원본 PDF와 전수 대조**(지문·보기·정답·밑줄·해설·띄어쓰기) | `scripts/` |
| 유닛 | Vitest · fast-check | 채점·통계·저장 계층·파서, 속성 기반 테스트 | `src/**/*.test.ts` |
| 뮤테이션 | Stryker | 테스트가 결함을 실제로 잡는지. 채점·통계 break 85, 저장 계층 break 68 | `stryker*.json` |
| 기능 E2E | Playwright | 모드 전이·저장 복원·반응형·접근성(axe WCAG 2.1 AA) | `e2e/react-*` |
| 탐색 E2E | Playwright | 626문항 전수 렌더, 12세트 완주 채점, 몽키, 페어와이즈, 시드 랜덤 | `e2e/explore-*` |
| 비기능 · APK | Playwright | 성능·메모리·오프라인 / Pixel 7 + WebView UA + 안전영역 | `e2e/nonfunctional*`, `e2e/apk-*` |

고정된 테스트 케이스가 무뎌지는 것(살충제 패러독스)은 속성 기반·뮤테이션·시드 랜덤·몽키 테스트로 보완합니다. 테스트 개수·커버리지·뮤테이션 점수의 정본은 CI 로그입니다.

### CI 게이트

GitHub Actions의 모든 job이 통과해야 머지합니다.

- **품질** — lint·타입 검사, 데이터 검증, PDF 대조, 유닛(커버리지 바닥), 뮤테이션 2종, 빌드(번들 크기 예산), Android 빌드, E2E(기능·전수 스윕·비기능·APK)
- **보안** — 의존성 감사, 시크릿 스캔(gitleaks), CodeQL
- **주간 예약 실행** — 탐색 E2E 전체 등 PR에서 뺀 무거운 검사를 main에서 돌리고, 실패하면 이슈를 엽니다

job별 설명은 [`docs/ci/`](docs/ci/README.md), 어떤 동작을 어느 스펙이 보는지는 [`docs/e2e-test-scenarios.md`](docs/e2e-test-scenarios.md)에 있습니다.

## 결함 사례 (근본원인 분석)

| # | 현상 | 원인 | 조치 |
| --- | --- | --- | --- |
| 1 | 문장이 "~다."에서 끊기고 표가 깨지는 결함이 고쳐도 반복 | PDF 추출로 조각난 데이터를 **패턴 하나씩** 막았고, `"A)"` 조각이 보기 마커로 오분류됨 | 파싱 전 병합 + 어미·괄호·항목 가드로 **클래스 단위** 차단, 사례마다 회귀 테스트 |
| 2 | 다이어그램 자리에 시험 안내문이 보이거나 문제 전체가 캡처된 이미지 | PDF 크롭 오류 | Playwright와 pymupdf로 626문항 1:1 대조 후 재추출, 대조를 CI 게이트로 상시화 |
| 3 | 새 버전을 배포해도 옛 화면이 보임 | 레거시 서비스워커 잔존 | 자가 해제 tombstone |
| 4 | 저장이 막힌 환경(프라이빗 모드 등)에서 문항 진입 불가 | 진입 경로의 `setItem` 예외가 이후 상태 복원을 중단시킴 | try/catch 래퍼 `safeStorage` 도입, 회귀 테스트 |
| 5 | 퀵 오답이 새로고침 한 번에 세트 구분 없이 뭉침 | 저장 데이터 정제기가 allowlist 방식인데 새 필드가 빠짐(다른 필드 하나도 같은 방식으로 유실 중) | `Required<ExamHistory>` 왕복 동등성 테스트 — 필드를 추가하면 타입 검사부터 실패. 테스트 코드가 타입 검사를 안 받던 것도 함께 해결 |
| 6 | axe 스캔이 간헐적으로 접근성 위반 보고 | 가로 스크롤 코드 블록에 키보드 포커스 불가(WCAG 2.1.1). 기존 스캔은 1번 문항만 밟아 못 봄 | `tabindex`·`aria-label` 부여, 해당 문항을 지정한 결정적 테스트 |

## 아키텍처

```mermaid
flowchart LR
  PDF["원본 PDF<br/>(DATA/)"] -->|추출·정제| SRC["데이터 정본<br/>(www/data, www/images)"]
  SRC -->|sync-assets| DIST["React 19 + Vite<br/>dist/"]
  DIST --> WEB["웹 · PWA<br/>(Vercel)"]
  DIST -->|cap sync| APK["Android APK<br/>(Capacitor)"]
  SRC -.verify · PDF 대조.-> CI["GitHub Actions"]
  DIST -.테스트.-> CI
```

- **스택**: React 19, TypeScript, Zustand, Vite 7, `vite-plugin-pwa`, Capacitor 7, Playwright, Vitest, Stryker
- **데이터**: `www/data/index.json`(세트 목록) + 세트별 JSON. 문항은 `id`·`stem`·`options`·`explanation` 블록 구조이고, 전 문항에 챕터가 태깅돼 있습니다(`www/data/taxonomy.json` — ISTQB 6챕터, CSTS 6도메인)

## 포함된 문제

| ISTQB FL v4.0 (186문항) | 문항 | CSTS (440문항) | 문항 |
| --- | ---: | --- | ---: |
| 샘플문제 A | 40 | 2402FL (공개답안) | 70 |
| 샘플문제 B | 40 | 2403FL (공개답안) | 70 |
| 샘플문제 C | 40 | 2404FL (공개답안) | 70 |
| 샘플문제 D | 40 | 2405FL (공개답안) | 70 |
| 샘플문제 모음 | 26 | 2018년도 예제(일반등급) | 20 |
| | | 2019년도 예제(일반등급) | 70 |
| | | SW 테스트 전문가 예제(정답포함) | 70 |

## 로컬 실행

Node 24 기준입니다.

```bash
npm install
npm run dev              # 개발 서버
npm run build            # 타입 검사 + dist/ 빌드
```

검증:

```bash
npm run check:changed    # 바뀐 파일에 필요한 검사만 골라 실행
npm test                 # 유닛
npm run test:e2e         # 기능 E2E
npm run test:e2e:all     # Playwright 전체(스위트를 따로 동시에 띄우지 말 것)
npm run verify           # 데이터 정합성
```

전체 명령과 변경 영역별 검증 표는 [`AGENTS.md`](AGENTS.md), 문서 색인은 [`docs/README.md`](docs/README.md)에 있습니다.

### 배포

웹은 `main`에 푸시하면 Vercel이 배포하고, APK는 GitHub Actions가 Firebase App Distribution으로 올립니다. 절차·롤백은 [`docs/release-playbook.md`](docs/release-playbook.md).

- **접근 제한** — `middleware.ts`가 사이트 전체(문항 데이터·이미지 포함)를 HTTP Basic Auth로 잠급니다. Vercel 환경변수 `SITE_USER`·`SITE_PASS`가 없으면 503으로 차단합니다(fail-closed).
- **사용 통계(선택)** — 빌드에 `VITE_GA_ID`가 있을 때만 켜집니다. 보내는 것은 사용한 기능 이름과 모드·제품뿐이고(방문 수 집계 포함), 문항·답안·점수는 보내지 않습니다. 설정에서 끌 수 있고 Do Not Track을 따릅니다.

## 라이선스 / 데이터 저작권

- **소스 코드**: MIT — [`LICENSE`](LICENSE)
- **시험 콘텐츠**(`DATA/`, `www/data/`, `www/images/`와 그 복사본)는 **제3자 저작권물**입니다. ISTQB® 샘플문제 © ISTQB®, CSTS 기출 © 한국정보통신기술협회(TTA). 개인 학습 목적으로만 포함하며 **재배포·상업적 이용은 허용되지 않습니다.**
- 그래서 공개 라이브로 호스팅하지 않습니다. 데모는 위 스크린샷·GIF, 로컬 실행, 또는 암호로 보호한 호스팅으로 합니다.
