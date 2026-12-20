# 🌡️ 온도 (ONDO) - 팀 최신유행

할 일과 공부 시간을 기록하고, 3D 온라인 스터디카페에서 함께 공부하는 **학습 관리 웹 서비스**입니다.

- 🌐 배포 URL: https://trend-inky-eta.vercel.app/
- 👥 팀원: 최승아, 신유겸
- 📚 원본 오픈소스: [Personal Dashboard](https://github.com/hemendra-opensource/Personal_Dashboard) (MIT License)

## ✨ 주요 기능

**원본에서 개선한 기능**
- ✅ 투두리스트: 날짜별 할 일 관리
- ⏱️ 포모도로: 시작 시각 기준 타이머, 공부 시간 기록
- 📝 빠른 메모

**새로 추가한 기능**
- 📅 캘린더: 날짜별 할 일·공부 시간·달성률, 주간 추이, 연도별 공휴일
- 🪑 3D 스터디카페: 4개 테마 방, 현원/총원 표시, 착석·휴식·퇴실, 말풍선 채팅
- 🔄 실시간 좌석 공유: 접속이 끊기면 자동 퇴실
- 🏆 방별 공부 시간 랭킹
- 🎵 방별 음악
- 🔐 닉네임 + 4자리 PIN 로그인: 처음 쓰는 닉네임은 자동 가입, 기기와 서버 기록 병합
- 📱 반응형 레이아웃 (360px ~ 데스크톱)

## 🛠️ Tech Stack

| 영역 | 기술 |
|---|---|
| Frontend | React 19, Vite 8, Tailwind CSS 3, react-calendar 6 |
| 3D | three.js, @react-three/fiber, @react-three/drei |
| Backend | Firebase Realtime Database, Vercel Functions |
| API | 공공데이터포털 한국천문연구원 특일 정보, YouTube Data API v3 |
| Deploy | Vercel |

## 📦 실행 방법

```bash
git clone https://github.com/trend04/trend.git
cd trend
npm install
npm run dev
```

프로젝트 폴더에 `.env.local` 파일을 만들고 본인의 키를 입력합니다.

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_DB_URL=
VITE_FIREBASE_PROJECT_ID=
VITE_HOLIDAY_KEY=
```

YouTube 검색(`api/room-music.js`)은 Vercel 서버리스 함수로 동작하며, `YOUTUBE_API_KEY`는 Vercel 환경변수에 등록합니다.

## 🗂️ 폴더 구조

```
api/              Vercel 서버리스 함수 (YouTube 검색)
src/
  auth/           닉네임+PIN 로그인
  calendar/       캘린더, 공휴일
  components/     공통 컴포넌트
  home/           할 일, 포모도로, 메모
  studyroom/      3D 스터디카페, 랭킹, 채팅, 음악
  Root.jsx        탭 전환, 전역 state
```

## 🚀 향후 계획

- 오늘의 할 일 순서를 드래그로 변경
- 50분 공부 / 10분 휴식 타이머
- 세션 종료 시 공부 시간 저장 보완
- 입력 검증과 인증 보안 강화
- 3D 캐릭터 모델 개선, 방 추가, 친구 기능

## 📄 License

MIT License