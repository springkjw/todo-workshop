import { Router } from "express";

import { createTodoController } from "../controllers/todoController";
import type { TodoService } from "../types/todoDto";

export function createTodoRouter(todoService: TodoService) {
  const router = Router();
  const todoController = createTodoController(todoService);

  router.get("/", todoController.listTodos);
  router.post("/", todoController.createTodo);
  router.put("/:id", todoController.updateTodo);
  router.delete("/:id", todoController.deleteTodo);

  return router;
}

// MVC 패턴
// Model: 데이터 관리
// View: 화면 표시 (클라이언트)
// Controller: 데이터 처리
