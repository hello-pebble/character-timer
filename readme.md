# 🐱 캐릭터 타이머

픽셀 캐릭터와 함께하는 데스크탑 공부/업무 타이머.  
친구들과 방 코드로 세션을 공유하고 함께 집중할 수 있어요.

-----

## 📁 프로젝트 구조

```
character-timer/
├── client/
│   ├── main.js          # Electron 메인 프로세스
│   ├── index.html       # 위젯 UI
│   └── package.json
├── server/
│   ├── index.js         # Socket.io 서버
│   └── package.json
├── .gitignore
└── README.md
```

-----

## 🚀 로컬 실행 방법

### 사전 준비

- [Node.js](https://nodejs.org) 18 이상 설치

### 1. 서버 실행

```bash
cd server
npm install
npm start
```

터미널에 `🚀 서버 시작: http://localhost:3000` 이 뜨면 정상이에요.

### 2. 클라이언트 실행

```bash
cd client
npm install
npm start
```

-----

## 🌐 서버 배포 (Railway)

1. [railway.app](https://railway.app) 접속 후 GitHub 로그인
1. **New Project → Deploy from GitHub repo** 선택
1. `character-timer` 레포 선택 후 **`server/` 폴더**를 루트로 지정
1. 배포 완료 후 발급된 URL 복사 (예: `https://character-timer.railway.app`)
1. `client/index.html` 상단 서버 주소 변경

```js
// client/index.html 3번째 줄
const SERVER_URL = 'https://character-timer.railway.app'
```

-----

## 📦 실행 파일 빌드 & 공유

서버 배포 후 클라이언트를 빌드해서 공유해요.

```bash
cd client
npm install
npx electron-builder
```

빌드 완료 후 `client/dist/` 폴더에 설치 파일이 생성돼요.

|OS     |파일                         |
|-------|---------------------------|
|Windows|`character-timer Setup.exe`|
|macOS  |`character-timer.dmg`      |


> 빌드는 각 OS에서 각각 실행해야 해요.  
> (Windows에서 빌드하면 .exe, macOS에서 빌드하면 .dmg)

-----

## 🎮 사용 방법

1. 앱 실행 → 닉네임 입력
1. **방 만들기**: 상태 메시지 입력 + 최대 인원 선택 → 6자리 코드 발급
1. **코드로 입장**: 친구에게 코드 전달 → 입장
1. 캐릭터가 자동 배정되면 타이머 시작
1. 타이머 클릭으로 일시정지/재개, 캐릭터 클릭으로 종료

### 방 유지 정책

- 모든 멤버가 나가면 **30분 후 자동 삭제**
- 30분 내 재입장 시 같은 코드로 복귀 가능
- 같은 닉네임으로 재입장 시 **같은 캐릭터** 자동 배정

-----

## ⚙️ 환경 변수

서버 포트를 변경하고 싶다면 `server/` 폴더에 `.env` 파일 생성:

```
PORT=3000
```

-----

## 🐾 캐릭터 목록

고양이 · 강아지 · 토끼 · 병아리 · 곰 · 여우 · 펭귄 · 개구리 · 햄스터 · 판다 · 코알라 · 사슴