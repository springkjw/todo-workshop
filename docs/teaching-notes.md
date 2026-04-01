# Teaching Notes

이 문서는 소스 코드를 직접 보여주며 설명할 때 쓸 짧은 진행 메모입니다.

## 추천 진행 순서

1. `frontend/src/App.tsx`
2. `frontend/src/api/todos.ts`
3. `backend/src/app.ts`
4. `backend/src/routes/todos.ts`
5. `backend/src/controllers/todoController.ts`
6. `backend/src/server.ts`
7. `backend/src/models/Todo.ts`
8. 테스트 파일

프론트에서 시작하면 "브라우저 이벤트가 어떤 HTTP 요청으로 바뀌는가"를 먼저 보여줄 수 있고, 이후 백엔드에서 그 요청을 어떻게 받는지 자연스럽게 이어집니다.

## 핵심 설명 포인트

### 1. 화면 상태의 기준이 브라우저 로컬 상태에서 API 응답으로 바뀜

- `App.tsx`의 `loadTodos`, `handleAdd`, `handleToggle`, `handleUpdate`, `handleDelete`를 순서대로 봅니다.
- "같은 UI라도 데이터 출처가 바뀌면 비동기 상태, 에러 상태, 로딩 상태가 필요하다"를 강조합니다.

### 2. 프론트의 API 레이어는 얇고 반복을 줄이는 역할

- `requestJson` 한 곳에서 `response.ok`와 에러 메시지를 처리합니다.
- `list/create/update/delete`는 fetch 옵션만 다르고 계약은 동일합니다.

### 3. 컨트롤러는 검증과 HTTP 응답에 집중

- `todoController.ts`에서 서비스 호출 전에 잘못된 입력을 막습니다.
- `trim()`을 컨트롤러에서 처리해 서비스가 더 단순해졌다는 점을 짚습니다.
- `404`와 `400`을 분리해 "잘못된 입력"과 "없는 자원"을 구분합니다.

### 4. 서비스는 Mongo 모델을 DTO 계약으로 감쌈

- `createMongoTodoService`가 Mongoose 문서를 `{ id, title, completed }`로 바꿉니다.
- 프론트는 Mongo 세부사항을 모르고도 계속 같은 계약을 사용합니다.

### 5. 테스트는 구현보다 계약을 설명하는 자료로도 쓸 수 있음

- `backend/src/__tests__/todos.test.ts`: 상태 코드, 오류 메시지, CORS, invalid JSON
- `frontend/src/__tests__/App.test.tsx`: 어떤 사용자 동작이 어떤 fetch 호출로 이어지는지

## 데모 시나리오

### 최소 데모

1. 백엔드 실행
2. 프론트엔드 실행
3. 페이지 첫 로딩에서 목록 조회 확인
4. 할 일 추가
5. 체크박스로 완료 토글
6. 제목 수정
7. 삭제

### 실패 데모

1. MongoDB를 끄고 백엔드 실행 시도
2. 연결 실패 메시지 확인
3. 프론트에서 로딩 실패 안내가 왜 필요한지 설명

또는:

1. 백엔드는 켠 상태로 `POST /api/todos`에 잘못된 JSON 전송
2. `Invalid JSON payload` 응답 확인
3. 입력 검증과 에러 미들웨어 역할 구분 설명

## 자주 나오는 질문

### 왜 CORS를 직접 넣었나요?

- 워크숍에서는 외부 라이브러리 없이도 브라우저 개발 서버와 API 서버가 왜 다른 origin인지 설명하기 쉽습니다.
- 프론트는 `/api` 상대 경로를 쓰고, 개발 중에는 Vite 프록시가 `http://localhost:3001`로 넘겨 줍니다.
- 백엔드는 여전히 `http://localhost:5173` CORS 허용을 유지하므로 프록시를 끄거나 별도 프론트 origin을 붙일 때도 설명 포인트가 남습니다.

### 왜 서비스 계층을 따로 뒀나요?

- 컨트롤러에서 DB 코드를 분리하면 테스트 대역을 넣기 쉽습니다.
- 실제로 백엔드 테스트에서 fake service, fake model을 넣어 계약만 검증합니다.

### 왜 목록 정렬을 `_id: 1`로 고정했나요?

- 수업 중에는 응답 순서가 예측 가능해야 화면 변화를 설명하기 쉽기 때문입니다.

## 진행 팁

- 기능 설명 전에 먼저 테스트 이름을 읽어 주면 학습자가 목표를 빨리 잡습니다.
- 코드를 한 번에 다 펼치지 말고, 요청 흐름 한 줄씩 따라가며 이동합니다.
- MongoDB가 없는 환경이면 억지로 데모하지 말고 테스트 결과와 실패 메시지를 그대로 보여주는 편이 낫습니다.
