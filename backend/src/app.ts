import express from "express";

import { createTodoRouter } from "./routes/todos";
import type { TodoService } from "./types/todoDto";

const DEV_FRONTEND_ORIGIN = "http://localhost:5173";

const emptyTodoService: TodoService = {
  async listTodos() {
    return [];
  },
  async createTodo() {
    throw new Error("createTodo is not implemented.");
  },
  async updateTodo() {
    throw new Error("updateTodo is not implemented.");
  },
  async deleteTodo() {
    throw new Error("deleteTodo is not implemented.");
  },
};

function isJsonParseError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "type" in error &&
    error.type === "entity.parse.failed"
  );
}

function applyDevelopmentCors(
  request: express.Request,
  response: express.Response,
  next: express.NextFunction,
) {
  if (request.headers.origin !== DEV_FRONTEND_ORIGIN) {
    next();
    return;
  }

  // OPTIONS 은 브라우저가 실제 요청을 보내기 전에 보내는 요청

  response.setHeader("Access-Control-Allow-Origin", DEV_FRONTEND_ORIGIN);
  response.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,DELETE,OPTIONS",
  );
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
  response.setHeader("Vary", "Origin");

  if (request.method === "OPTIONS") {
    response.status(204).end();
    return;
  }

  next();
}

export function createApp(todoService: TodoService = emptyTodoService) {
  const app = express();

  app.use(applyDevelopmentCors);
  app.use(express.json());

  // API 진입점을 /api로 고정해 두면 프론트엔드에서 백엔드 경로를 읽기 쉽습니다.
  app.use("/api/todos", createTodoRouter(todoService));

  // 요청 처리 중 에러가 나면 마지막에서 한 번에 JSON 형태로 내려줍니다.
  app.use(
    (
      error: Error,
      _request: express.Request,
      response: express.Response,
      _next: express.NextFunction,
    ) => {
      // 400 대 에러 -> 잘못된 처리나 입력에 의한 클라이언트에 원인이 있는 에러
      // 500 대 에러 -> 서버 내부 오류. 책임 소재가 서버에 있는 에러

      if (isJsonParseError(error)) {
        response.status(400).json({
          message: "Invalid JSON payload",
        });
        return;
      }

      response.status(500).json({
        message: error.message || "Internal Server Error",
      });
    },
  );

  return app;
}
