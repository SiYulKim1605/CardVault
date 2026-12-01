# CardVault GitHub 연동 준비

## 저장소
- Owner: SiYulKim1605
- Repository: CardVault
- Branch: main

## 관리자 도구 실행
1. 이 폴더를 PC에 압축 해제합니다.
2. Python 3가 설치되어 있는지 확인합니다.
3. `admin/start_admin.bat`을 실행합니다.
4. 브라우저에서 `http://localhost:8765`에 접속합니다.
5. GitHub Fine-grained Personal Access Token을 연결 화면에 입력합니다.

## 토큰 생성 권한
GitHub > Settings > Developer settings > Personal access tokens > Fine-grained tokens
- Resource owner: SiYulKim1605
- Repository access: Only select repositories > CardVault
- Repository permissions: Contents = Read and write
- Metadata = Read-only (기본값)

토큰은 `admin/local_config.json`에만 저장되며 `.gitignore`에 포함됩니다.
이 파일을 저장소에 올리거나 다른 사람에게 보내지 마세요.
ChatGPT 대화에 토큰을 붙여 넣지 마세요.

## Android
`android/CardVaultApi.kt`를 Android Studio 프로젝트의 `com.cardvault.app` 패키지에 추가합니다.
`AndroidManifest-permission.xml`의 INTERNET 권한을 기존 AndroidManifest.xml의 manifest 안에 추가합니다.

## 중요
- 공개 저장소이므로 `data/events.json`, `data/cards.json`, `uploads/`의 내용은 누구나 볼 수 있습니다.
- 관리자 페이지는 localhost에서만 열립니다.
- GitHub 토큰은 절대 HTML/JavaScript에 넣지 않습니다.
- 관리자 웹사이트의 토큰 권한은 CardVault 저장소 하나의 Contents Read/Write로 제한합니다.
- Android 앱은 공개 JSON만 읽으며 일반 사용자 로그인은 없습니다.
- 현재 이 파일은 관리자 데이터 관리 및 Android 다운로드 기반입니다. 실제 카드 획득/기기 내 컬렉션 로직은 기존 MainActivity 구조에 맞춰 다음 통합 단계에서 반영해야 합니다.
