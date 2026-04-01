import type { Server } from 'node:http';

import { isValidObjectId } from 'mongoose';

import { createApp } from './app';
import { connectToDatabase } from './config/db';
import { TodoModel } from './models/Todo';
import type { CreateTodoDto, TodoDto, TodoService, UpdateTodoDto } from './types/todoDto';

interface TodoRecord {
  _id: {
    toString(): string;
  };
  title: string;
  completed: boolean;
}

interface TodoModelLike {
  find(): {
    sort(input: { _id: 1 }): Promise<TodoRecord[]>;
  };
  create(input: { title: string; completed: boolean }): Promise<TodoRecord>;
  findByIdAndUpdate(id: string, input: UpdateTodoDto, options: { new: true; runValidators: true }): Promise<TodoRecord | null>;
  findByIdAndDelete(id: string): Promise<TodoRecord | null>;
}

function toTodoDto(todo: TodoRecord): TodoDto {
  return {
    id: todo._id.toString(),
    title: todo.title,
    completed: todo.completed,
  };
}

export function createMongoTodoService(todoModel: TodoModelLike = TodoModel): TodoService {
  return {
    async listTodos() {
      // 생성 순서가 예측 가능해야 워크숍에서 결과를 설명하기 쉽습니다.
      const todos = await todoModel.find().sort({ _id: 1 });
      return todos.map(toTodoDto);
    },
    async createTodo(input: CreateTodoDto) {
      const todo = await todoModel.create({
        title: input.title,
        completed: false,
      });

      return toTodoDto(todo);
    },
    async updateTodo(id: string, input: UpdateTodoDto) {
      if (!isValidObjectId(id)) {
        return null;
      }

      const todo = await todoModel.findByIdAndUpdate(id, input, {
        new: true,
        runValidators: true,
      });

      return todo ? toTodoDto(todo) : null;
    },
    async deleteTodo(id: string) {
      if (!isValidObjectId(id)) {
        return false;
      }

      const deletedTodo = await todoModel.findByIdAndDelete(id);
      return deletedTodo !== null;
    },
  };
}

export async function createServer(todoService?: TodoService) {
  if (todoService) {
    return createApp(todoService);
  }

  await connectToDatabase();
  return createApp(createMongoTodoService());
}

export async function startServer(port = Number(process.env.PORT ?? 3001)) {
  const app = await createServer();

  return new Promise<Server>((resolve) => {
    const server = app.listen(port, () => {
      console.log(`Backend server listening on http://localhost:${port}`);
      resolve(server);
    });
  });
}

function isDirectRun() {
  if (!process.argv[1]) {
    return false;
  }

  return import.meta.url === new URL(process.argv[1], 'file:').href;
}

if (isDirectRun()) {
  startServer().catch((error: Error) => {
    console.error('Failed to start backend server:', error.message);
    process.exitCode = 1;
  });
}
