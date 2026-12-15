# APK 빌드 → Firebase App Distribution

APK에는 React 앱(`dist`)이 번들됩니다(`capacitor.config.json`의 `webDir`). 배포 실행 절차는 [`release-playbook.md`](./release-playbook.md) §3.

> ⚠️ 제3자 저작권물(ISTQB®/TTA 기출)이 포함돼 있습니다. **비공개 테스터에게만** 배포합니다.

## 1. 최초 설정

1. Firebase 프로젝트 → **Android 앱 등록**. 패키지명 `com.local.istqbfl`(= `capacitor.config.json`의 `appId`). 등록 후 **앱 ID**를 확보합니다.
2. Release & Monitor → **App Distribution** 활성화.
3. **테스터 그룹** 생성. 워크플로 기본 그룹은 `WiseStoneT`입니다(다르면 실행할 때 입력).
4. 프로젝트 설정 → 서비스 계정 → 새 비공개 키(JSON). GCP IAM에서 **Firebase App Distribution Admin** 역할을 부여합니다.
5. GitHub → Settings → Secrets and variables → Actions:

| Secret | 값 |
| --- | --- |
| `FIREBASE_ANDROID_APP_ID` | Firebase 안드로이드 앱 ID(`1:…:android:…`) |
| `FIREBASE_SERVICE_ACCOUNT_JSON` | 서비스 계정 키 JSON 전체 |
| `ANDROID_KEYSTORE_BASE64` · `KEYSTORE_PASSWORD` · `KEY_ALIAS` · `KEY_PASSWORD` | (선택) release 서명 — §2 |

## 2. APK 서명 고정

keystore Secret이 없으면 워크플로는 debug APK를 만듭니다(로그에 경고). debug 키는 러너마다 새로 생겨 **빌드마다 서명이 달라지므로**, 테스터는 매번 앱을 지우고 깔아야 하고 그때 **풀이 기록이 사라집니다.** Secret이 있으면 서명된 release APK를 만듭니다.

1. `keytool -genkeypair -v -keystore istqb-release.jks -alias istqb -keyalg RSA -keysize 2048 -validity 10950`
2. **파일을 안전한 곳에 백업합니다.** 잃으면 같은 앱을 다시 업데이트할 수 없습니다. 저장소에는 넣지 않습니다.
3. `base64 -w0 istqb-release.jks` (macOS: `base64 -i istqb-release.jks | tr -d '\n'`)
4. §1의 Secret 4개를 등록합니다.

전환하는 첫 한 번은 서명이 바뀌어 삭제 후 설치가 필요합니다. 삭제 전에 `설정 → 기록 내보내기`로 백업합니다.

## 3. 로컬에서 빌드·배포 (Android SDK 필요)

```bash
npm run build
npm run cap:sync

cd android
./gradlew assembleDebug          # Windows: gradlew.bat assembleDebug
cd ..

npm i -g firebase-tools && firebase login
firebase appdistribution:distribute \
  android/app/build/outputs/apk/debug/app-debug.apk \
  --app "<FIREBASE_ANDROID_APP_ID>" \
  --groups "WiseStoneT" \
  --release-notes "새 빌드"
```

release 서명 APK는 환경변수 `ISTQB_RELEASE_STORE_FILE`·`STORE_PASSWORD`·`KEY_ALIAS`·`KEY_PASSWORD`(모두 `ISTQB_RELEASE_` 접두)를 두고 `assembleRelease`합니다.

## 알아둘 점

- **versionCode** — CI는 `1000 + 실행 번호`, 로컬은 고정값 3입니다. 그래서 로컬 빌드는 CI 빌드 위에 덮어 설치되지 않습니다(지우고 깔거나 `ISTQB_VERSION_CODE`를 넘깁니다).
- **서비스워커** — APK에도 PWA 서비스워커가 포함됩니다. 갱신은 APK 교체로 하므로 불필요하며, 문제가 되면 APK 빌드에서 PWA 플러그인을 끄는 모드를 추가합니다.
