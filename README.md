# Todo Workshop

React, Express, MongoDB 흐름을 단계별로 실습하는 워크숍 저장소입니다.

## 실행 환경

- Node.js 20 이상
- npm 10 이상
- MongoDB 실행 환경 필요 (`mongod` 또는 Docker 등)

기본 MongoDB 연결 주소는 `mongodb://127.0.0.1:27017/todo-workshop` 입니다. 다른 주소를 쓰려면 `MONGODB_URI` 환경 변수를 지정하세요.

## Workspace 구성

- `frontend`: React 앱 실습 공간
- `backend`: Express API 실습 공간
- `docs/api-overview.md`: API 계약과 상태 코드 요약
- `docs/teaching-notes.md`: 수업 진행 메모

## 설치

```bash
npm install
```

## MongoDB를 Docker로 실행

MongoDB를 로컬에 직접 설치하지 않고 Docker로 실행할 수 있습니다.

```bash
docker compose up -d
```

정상 실행 확인:

```bash
docker compose ps
```

중지:

```bash
docker compose down
```

데이터까지 함께 삭제:

```bash
docker compose down -v
```

## 로컬 실행

1. MongoDB를 먼저 실행합니다.
2. MongoDB를 Docker로 띄울 경우 `docker compose up -d`를 먼저 실행합니다.
3. 터미널 1에서 백엔드를 실행합니다.
4. 터미널 2에서 프론트엔드를 실행합니다.

```bash
npm run dev:backend
npm run dev:frontend
```

- 프론트엔드: `http://localhost:3123`
- 백엔드 API: `http://localhost:3001/api/todos`

프론트엔드는 기본적으로 같은 origin의 `/api/todos`로 요청합니다. 로컬 Vite 개발 서버에서는 `frontend/vite.config.ts`가 `/api`를 `http://localhost:3001`로 프록시하므로 추가 설정 없이 실습할 수 있습니다. 다른 API 서버를 붙여야 하면 `VITE_API_ORIGIN=http://호스트:포트` 환경 변수를 지정하세요.

MongoDB가 꺼져 있으면 백엔드가 시작되지 않을 수 있습니다. 워크숍 환경 점검 때는 먼저 `npm run test:backend`와 `npm run test:frontend`로 기본 계약이 살아 있는지 확인하세요.

Docker로 MongoDB를 띄운 경우에도 백엔드는 기본 연결 주소인 `mongodb://127.0.0.1:27017/todo-workshop`를 그대로 사용하면 됩니다.

## 빠른 확인 순서

1. 브라우저에서 페이지를 열고 기존 목록이 보이는지 확인합니다.
2. 할 일을 추가하고 새 항목이 나타나는지 확인합니다.
3. 체크박스로 완료 상태를 바꿉니다.
4. 제목을 수정합니다.
5. 삭제 버튼으로 항목을 제거합니다.

## 주요 스크립트

```bash
npm run dev:frontend
npm run dev:backend
npm run test:frontend
npm run test:backend
```
