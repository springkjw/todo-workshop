# API Overview

워크숍 기준 백엔드 진입점은 `backend/src/app.ts`의 `/api/todos`입니다. 프론트엔드는 `frontend/src/api/todos.ts`에서 기본적으로 같은 origin의 `/api/todos`로 요청합니다. 로컬 Vite 개발 서버에서는 `frontend/vite.config.ts` 프록시가 이 경로를 `http://localhost:3001`로 전달하며, 필요하면 `VITE_API_ORIGIN`으로 다른 API origin을 지정할 수 있습니다.

## Todo 계약

```json
{
  "id": "mongo-object-id",
  "title": "워크숍 자료 정리",
  "completed": false
}
```

- `id`: MongoDB ObjectId 문자열
- `title`: 공백만 아닌 문자열
- `completed`: 완료 여부

## 엔드포인트

### `GET /api/todos`

- 설명: 할 일 목록 조회
- 성공: `200 OK`

```json
[
  {
    "id": "661f...",
    "title": "첫 번째 할 일",
    "completed": false
  }
]
```

수업 포인트:
- `backend/src/server.ts`에서 Mongo 조회 결과를 기존 DTO 모양으로 변환합니다.
- 목록은 `_id` 오름차순으로 정렬해 설명 가능한 순서를 유지합니다.

### `POST /api/todos`

- 설명: 새 할 일 생성
- 요청 본문:

```json
{
  "title": "워크숍 자료 정리"
}
```

- 성공: `201 Created`

```json
{
  "id": "661f...",
  "title": "워크숍 자료 정리",
  "completed": false
}
```

- 실패: `400 Bad Request`

```json
{
  "message": "Title must be a non-empty string"
}
```

### `PUT /api/todos/:id`

- 설명: 제목 또는 완료 상태 수정
- 요청 본문 예시:

```json
{
  "title": "테스트 보강",
  "completed": true
}
```

- 성공: `200 OK`
- 실패:
  - `400 Bad Request`: `title`, `completed` 타입이 맞지 않을 때
  - `404 Not Found`: 없는 할 일이거나 잘못된 Mongo ObjectId일 때

```json
{
  "message": "Todo not found"
}
```

### `DELETE /api/todos/:id`

- 설명: 할 일 삭제
- 성공: `200 OK`

```json
{
  "message": "Todo deleted"
}
```

- 실패: `404 Not Found`

## 공통 오류 응답

### 잘못된 JSON

`express.json()` 파싱 단계에서 실패하면 에러 미들웨어가 아래 응답을 반환합니다.

```json
{
  "message": "Invalid JSON payload"
}
```

### 서버 내부 오류

예상하지 못한 예외는 `500 Internal Server Error`와 함께 JSON 메시지로 내려갑니다.

## 수업에서 같이 볼 파일

- `backend/src/app.ts`: `/api/todos` 연결, JSON 파싱, CORS, 에러 미들웨어
- `backend/src/routes/todos.ts`: HTTP 메서드와 컨트롤러 연결
- `backend/src/controllers/todoController.ts`: 입력 검증과 HTTP 응답 책임
- `backend/src/server.ts`: Mongo 서비스 구현과 DTO 변환
- `backend/src/models/Todo.ts`: Mongoose 스키마
- `frontend/src/api/todos.ts`: 프론트엔드 fetch 래퍼
