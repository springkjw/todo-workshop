import type { Request, Response, NextFunction } from "express";

import type { TodoService } from "../types/todoDto";

function isNonEmptyTitle(value: unknown) {
  return typeof value === "string" && value.trim().length > 0;
}

function validateCreatePayload(body: Request["body"]) {
  if (!isNonEmptyTitle(body.title)) {
    return "Title must be a non-empty string";
  }

  return null;
}

function validateUpdatePayload(body: Request["body"]) {
  if (typeof body.title !== "undefined" && !isNonEmptyTitle(body.title)) {
    return "Title must be a non-empty string";
  }

  if (
    typeof body.completed !== "undefined" &&
    typeof body.completed !== "boolean"
  ) {
    return "Completed must be a boolean";
  }

  return null;
}

function sendValidationError(response: Response, message: string) {
  response.status(400).json({
    message,
  });
}

function sendNotFound(response: Response) {
  response.status(404).json({
    message: "Todo not found",
  });
}

export function createTodoController(todoService: TodoService) {
  return {
    async listTodos(_request: Request, response: Response, next: NextFunction) {
      try {
        const todos = await todoService.listTodos();

        response.status(200).json(todos);
      } catch (error) {
        next(error);
      }
    },
    async createTodo(request: Request, response: Response, next: NextFunction) {
      try {
        const validationMessage = validateCreatePayload(request.body);

        if (validationMessage) {
          // 잘못된 입력은 서비스로 보내지 않고, 컨트롤러 단계에서 바로 막습니다.
          sendValidationError(response, validationMessage);
          return;
        }

        // body에서 받은 값을 서비스로 넘기고, 컨트롤러는 HTTP 응답 모양만 책임집니다.
        const todo = await todoService.createTodo({
          title: request.body.title.trim(),
        });

        // 200 OK: 기존 리소스를 수정했을 때
        // 201 Created: 새로운 리소스가 생성되었을 때
        response.status(201).json(todo);
      } catch (error) {
        next(error);
      }
    },
    async updateTodo(request: Request, response: Response, next: NextFunction) {
      try {
        const validationMessage = validateUpdatePayload(request.body);

        if (validationMessage) {
          sendValidationError(response, validationMessage);
          return;
        }

        const todo = await todoService.updateTodo(
          request.params.id as unknown as string,
          {
            title:
              typeof request.body.title === "string"
                ? request.body.title.trim()
                : undefined,
            completed: request.body.completed,
          },
        );

        if (!todo) {
          sendNotFound(response);
          return;
        }

        response.status(200).json(todo);
      } catch (error) {
        next(error);
      }
    },
    async deleteTodo(request: Request, response: Response, next: NextFunction) {
      try {
        const deleted = await todoService.deleteTodo(
          request.params.id as unknown as string,
        );

        if (!deleted) {
          sendNotFound(response);
          return;
        }

        response.status(200).json({
          message: "Todo deleted",
        });
      } catch (error) {
        next(error);
      }
    },
  };
}
