# 실 배포 플레이북

여러 변경을 모아 **실제 사용자에게 내보낼 때**의 점검과 절차입니다. 변경 단위의 검증은 [`../AGENTS.md`](../AGENTS.md)와 [`harness/`](./harness/)가 다룹니다.

배포 대상은 둘이고 서로 독립입니다.

| 대상 | 채널 | 산출물 | 트리거 |
| --- | --- | --- | --- |
| 웹 | Vercel | `dist/` 정적 빌드 | `main` 푸시 시 자동 |
| Android | Firebase App Distribution | APK | 수동 실행 또는 `v*` 태그 |

> ⚠️ ISTQB®/TTA 기출은 제3자 저작권물입니다. 웹은 Basic Auth로 잠그고 APK는 비공개 테스터 그룹에만 배포합니다. 이 제약은 **배포의 전제**입니다.

## 0. Go / No-Go 체크리스트

전부 통과해야 배포합니다.

```bash
npm ci                  # 락파일 고정 설치 (install 아님)
npm run lint
npm run typecheck && npm run typecheck:test
npm test
npm run verify          # 데이터 정합성
python3 scripts/verify-pdf-data.py   # 원본 PDF 대조 (pymupdf<2)
npm run build && npm run size
```

| 항목 | 기준 |
| --- | --- |
| CI | **`main`의 그 커밋에서** 전 job green. PR CI는 병합 결과가 아니라 브랜치를 검증한다. E2E는 이 결과로 갈음한다 |
| 작업 트리 | `git status`가 깨끗하고 `node_modules/`·`android/**/build/`·`local.properties`·`*.apk`·`*.aab`·`*.jks`·`*.keystore`가 커밋되지 않음 |
| 변경 범위 | `git diff --stat <직전 태그>..main`으로 영역을 보고 [`AGENTS.md`](../AGENTS.md) 검증 표의 추가 점검 확인. 의존성을 추가했다면 `dependencies`/`devDependencies` 분류 |
| 엔진·렌더링 변경 | [§7 실기기 Safari 확인](#7-실기기-safari-확인) |

## 1. 버전 올리기

`package.json`의 `version`에서 `-dev`를 떼고 커밋한 뒤 태그를 답니다(버전은 예시).

```bash
git add package.json package-lock.json
git commit -m "release: v1.0.2"
git push origin main
git tag v1.0.2 && git push origin v1.0.2
```

> **`v*` 태그를 밀면 Android 워크플로가 자동으로 돕니다.** 웹만 배포하려면 태그를 밀지 않습니다.

## 2. 웹 배포 (Vercel)

`main`에 푸시하면 자동 배포합니다. 설정은 `vercel.json`(`npm run build` → `dist`)이고, `.vercelignore`가 `android/`·`docs/` 등을 제외합니다.

`vercel.json`은 `sw.js`·`service-worker.js`·`registerSW.js`에 `Cache-Control: no-cache`를 겁니다. **지우면 사용자가 새 버전을 영영 못 받을 수 있습니다.**

### 사이트 잠금 (최초 1회)

`middleware.ts`가 페이지·문항 데이터·이미지를 전부 HTTP Basic Auth로 잠급니다. Vercel → Settings → Environment Variables에 `SITE_USER`·`SITE_PASS`를 등록하고 **재배포**합니다. 비ASCII 문자도 됩니다.

변수가 없으면 사이트가 열리지 않고 **503**이 됩니다(fail-closed). `middleware.ts`는 Vercel이 따로 번들하므로 `npm run build`가 검사하지 않습니다 — `typecheck:test`와 `middleware.test.ts`가 담당합니다.

### 사용 통계(GA4, 선택)

Vercel **Production** 환경변수 `VITE_GA_ID`(`G-XXXXXXX`)를 등록하고 재배포합니다. Preview에는 등록하지 않습니다. 변수가 없으면 통계는 꺼집니다. 무엇을 보내는지는 [`harness/app-logic.md`](./harness/app-logic.md)의 '사용 통계'.

- GA4에서 `mode`·`product`·`app_platform`으로 나눠 보려면 관리 → 맞춤 정의에 이벤트 범위 측정기준으로 등록합니다.
- APK 빌드는 `VITE_GA_ID`를 주지 않아 통계가 꺼져 있습니다.
- 확인: 게이트에 통계 안내가 보이고 GA4 실시간 보고서에 `mode_enter`가 들어오면 됩니다.

## 3. APK 배포 (Firebase App Distribution)

Actions 탭 → **"Android → Firebase App Distribution"** → Run workflow(릴리스 노트·테스터 그룹 입력). `v*` 태그를 밀어도 실행됩니다.

최초 설정, 필요한 Secrets, 서명 고정, 로컬 빌드 방법은 [`firebase-app-distribution.md`](./firebase-app-distribution.md).

## 4. 배포 후 스모크 (실기기)

자동화가 잡지 못하는 것만 손으로 봅니다.

**웹**

- [ ] 첫 응답이 503이 아니다 (503이면 `SITE_USER`/`SITE_PASS` 미반영 — 전면 장애)
- [ ] Basic Auth로 들어가지고 제품 게이트가 뜬다
- [ ] 문항의 이미지·표가 깨지지 않는다
- [ ] 답을 고르면 진행률이 오르고 채점이 된다
- [ ] 새로고침해도 진행이 남는다
- [ ] 비행기 모드에서도 계속 풀린다
- [ ] 통계 화면에 챕터 분석이 뜬다

**APK**

- [ ] 테스터에게 알림이 가고 설치된다
- [ ] 상태바·제스처바에 콘텐츠가 가리지 않는다
- [ ] 오프라인에서 동작한다

**갱신 (웹, 재배포한 경우)**

- [ ] 풀이 중인 화면에는 "새 버전이 있습니다" 배너가 뜨고, 누르면 갱신된다
- [ ] 제품 선택 게이트에서는 배너 없이 자동 갱신된다

게이트는 잃을 상태가 없어 바로 적용하고, 풀이 중에는 시험 제한시간 때문에 자동 적용하지 않습니다(판정: `sessionDerive.isAtProductGate`). 새 버전 확인은 화면 복귀·포커스·네트워크 복구·15분 주기(최소 간격 1분, `utils/swUpdateCheck.ts`)라서, 스모크할 때는 1분 뒤 앱을 백그라운드로 보냈다 돌아오는 것이 가장 빠릅니다.

## 5. 데이터를 고쳐 내보낼 때

앱은 멀쩡한데 **사용자 기록만 조용히 어긋나는** 쪽이라 스모크로는 티가 안 납니다.

- [ ] `npm run verify`와 `python3 scripts/verify-pdf-data.py` 통과
- [ ] 고친 문항의 **id가 그대로**인지 diff로 확인
- [ ] 문항 수가 바뀌었으면 계약 수치(12세트 626문항)를 쓰는 곳을 갱신 — 게이트 화면 문구는 사람이 고쳐야 한다

**id를 바꾸면** 챕터 통계의 분모가 늘고, 오답 노트·복습 진척에서 그 문항이 사라집니다(복구 불가). 부득이하면 재수록 표(`duplicateGroups`)에 옛 id와 새 id를 같은 그룹으로 넣는 것이 유일한 완화책입니다.

**정정해도 한동안 두 버전이 공존합니다.** 풀이 중인 사용자는 배너를 누르거나 앱을 다시 열기 전까지 옛 정답을 봅니다. 신버전 백업(스키마 v2)은 구버전 앱이 거부하므로, "백업을 못 가져온다"는 제보에는 먼저 앱 갱신을 안내합니다.

## 6. 롤백

- **웹** — Vercel → Deployments → 직전 정상 배포 → **Promote to Production**(즉시 전환). 코드로는 `git revert` 후 `main`에 푸시. 이미 새 버전을 받은 사용자는 한 번 더 갱신을 거칩니다.
- **APK** — "내리기"가 없습니다. 직전 정상 버전을 다시 올려 덮습니다.

## 7. 실기기 Safari 확인

자동 Safari 게이트는 없습니다. IndexedDB·Blob 다운로드·서비스워커·Date 파싱 같은 엔진 계층이나 렌더링을 크게 바꾼 릴리스는 아이폰이나 맥 Safari로 직접 풀어 봅니다. 문항마다 눈에 띄게 버벅이면 이슈 #169(WebKit 렌더 비용)가 실기기에서도 재현된 것이니 우선순위를 올립니다.

## 8. 자주 틀리는 것

| 함정 | 증상 | 대응 |
| --- | --- | --- |
| 서비스워커 잔존 | 배포했는데 옛 화면이 보임 | `vercel.json`의 `no-cache` 헤더를 지우지 않는다 |
| `SITE_USER`/`SITE_PASS` 미등록 | 사이트 전체 503 | 환경변수 등록 후 재배포 |
| `npm install`로 배포 빌드 | 로컬은 되는데 CI에서 깨짐 | `npm ci` |
| 데이터만 고치고 `verify` 생략 | 재수록 표가 낡아 챕터 분모가 부풂 | `npm run data:dupes` 후 커밋 |
| 태그를 먼저 밀기 | 검증 안 된 APK가 테스터에게 감 | 웹만 낼 때는 태그를 밀지 않는다 |
| "진행이 사라졌다" 제보 | Safari는 7일 미사용 시 저장소를 지운다 | 앱 결함이 아니다. 설정의 기록 내보내기로 백업을 안내 |

## 9. 배포 기록 남기기

- 배포한 커밋 SHA와 태그, 웹/APK 구분
- 실기기 스모크 결과(통과/**미실시** — 했는지를 반드시 적는다)
- 알면서 안고 간 이슈, 생략한 점검과 이유
