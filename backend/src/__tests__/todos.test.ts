import test from "node:test";
import assert from "node:assert/strict";

import { createApp } from "../app";
import { createMongoTodoService } from "../server";
import type {
  CreateTodoDto,
  TodoDto,
  TodoService,
  UpdateTodoDto,
} from "../types/todoDto";

// 백엔드 테스트는 Mock 데이터를 이용해서 테스트 진행
// 데이터베이스 연결이나 서버 시작 등의 부수 효과는 테스트 외부에서 진행
// Node 에서는 Faker 라이브러리 사용

interface FakeTodoRecord {
  _id: { toString(): string };
  title: string;
  completed: boolean;
}

interface FakeTodoQuery {
  sort(input: { _id: 1 }): Promise<FakeTodoRecord[]>;
}

function createFakeTodoQuery(todos: FakeTodoRecord[]): FakeTodoQuery {
  return {
    async sort() {
      return todos;
    },
  };
}

function createTestTodoService(
  overrides: Partial<TodoService> = {},
): TodoService {
  return {
    async listTodos() {
      return [];
    },
    async createTodo(input: CreateTodoDto) {
      return {
        id: "1",
        title: input.title,
        completed: false,
      };
    },
    async updateTodo(id: string, input: UpdateTodoDto) {
      return {
        id,
        title: input.title ?? "기본 할 일",
        completed: input.completed ?? false,
      };
    },
    async deleteTodo() {
      return true;
    },
    ...overrides,
  };
}

async function withServer(
  todoService: TodoService,
  run: (baseUrl: string) => Promise<void>,
) {
  const app = createApp(todoService);
  const server = app.listen(0);

  try {
    const address = server.address();

    if (!address || typeof address === "string") {
      throw new Error("테스트 서버 주소를 확인할 수 없습니다.");
    }

    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => {
      server.close((error) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(undefined);
      });
    });
  }
}

test("createMongoTodoService maps mongo documents to the existing todo DTO contract", async () => {
  const fakeTodo: FakeTodoRecord = {
    _id: {
      toString: () => "mongo-id-1",
    },
    title: "몽고 연결",
    completed: true,
  };

  const todoService = createMongoTodoService({
    find() {
      return createFakeTodoQuery([fakeTodo]);
    },
    async create() {
      return fakeTodo;
    },
    async findByIdAndUpdate() {
      return fakeTodo;
    },
    async findByIdAndDelete() {
      return fakeTodo;
    },
  });

  await assert.doesNotReject(async () => {
    assert.deepEqual(await todoService.listTodos(), [
      {
        id: "mongo-id-1",
        title: "몽고 연결",
        completed: true,
      },
    ]);
    assert.deepEqual(await todoService.createTodo({ title: "몽고 연결" }), {
      id: "mongo-id-1",
      title: "몽고 연결",
      completed: true,
    });
    assert.deepEqual(
      await todoService.updateTodo("507f1f77bcf86cd799439011", {
        title: "수정됨",
      }),
      {
        id: "mongo-id-1",
        title: "몽고 연결",
        completed: true,
      },
    );
    assert.equal(
      await todoService.deleteTodo("507f1f77bcf86cd799439011"),
      true,
    );
  });
});

test("createMongoTodoService lists todos with an explicit oldest-first mongo sort", async () => {
  let receivedSort: { _id: 1 } | undefined;
  const firstTodo: FakeTodoRecord = {
    _id: {
      toString: () => "mongo-id-1",
    },
    title: "먼저 만든 할 일",
    completed: false,
  };
  const secondTodo: FakeTodoRecord = {
    _id: {
      toString: () => "mongo-id-2",
    },
    title: "나중에 만든 할 일",
    completed: true,
  };

  const todoService = createMongoTodoService({
    find(): FakeTodoQuery {
      return {
        async sort(input: { _id: 1 }) {
          receivedSort = input;
          return [firstTodo, secondTodo];
        },
      };
    },
    async create() {
      return firstTodo;
    },
    async findByIdAndUpdate() {
      return firstTodo;
    },
    async findByIdAndDelete() {
      return firstTodo;
    },
  });

  assert.deepEqual(await todoService.listTodos(), [
    {
      id: "mongo-id-1",
      title: "먼저 만든 할 일",
      completed: false,
    },
    {
      id: "mongo-id-2",
      title: "나중에 만든 할 일",
      completed: true,
    },
  ]);
  assert.deepEqual(receivedSort, { _id: 1 });
});

test("createMongoTodoService treats an invalid mongo id as not found instead of crashing", async () => {
  let updateCalled = false;
  let deleteCalled = false;

  const todoService = createMongoTodoService({
    find() {
      return createFakeTodoQuery([]);
    },
    async create() {
      throw new Error("create should not be called in this test");
    },
    async findByIdAndUpdate() {
      updateCalled = true;
      return null;
    },
    async findByIdAndDelete() {
      deleteCalled = true;
      return null;
    },
  });

  assert.equal(
    await todoService.updateTodo("not-a-mongo-id", { completed: true }),
    null,
  );
  assert.equal(await todoService.deleteTodo("not-a-mongo-id"), false);
  assert.equal(updateCalled, false);
  assert.equal(deleteCalled, false);
});

test("GET /api/todos returns the plain todo array contract", async () => {
  await withServer(createTestTodoService(), async (baseUrl) => {
    const response = await fetch(`${baseUrl}/api/todos`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.deepEqual(body, []);
  });
});

test("development browser requests from Vite receive the minimal CORS headers", async () => {
  await withServer(createTestTodoService(), async (baseUrl) => {
    const preflightResponse = await fetch(`${baseUrl}/api/todos`, {
      method: "OPTIONS",
      headers: {
        origin: "http://localhost:5173",
        "access-control-request-method": "POST",
      },
    });

    assert.equal(preflightResponse.status, 204);
    assert.equal(
      preflightResponse.headers.get("access-control-allow-origin"),
      "http://localhost:5173",
    );
    assert.equal(
      preflightResponse.headers.get("access-control-allow-methods"),
      "GET,POST,PUT,DELETE,OPTIONS",
    );

    const response = await fetch(`${baseUrl}/api/todos`, {
      headers: {
        origin: "http://localhost:5173",
      },
    });

    assert.equal(response.status, 200);
    assert.equal(
      response.headers.get("access-control-allow-origin"),
      "http://localhost:5173",
    );
  });
});

test("POST /api/todos returns the created todo object", async () => {
  let receivedInput: CreateTodoDto | undefined;

  await withServer(
    createTestTodoService({
      async createTodo(input: CreateTodoDto): Promise<TodoDto> {
        receivedInput = input;

        return {
          id: "1",
          title: input.title,
          completed: false,
        };
      },
    }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/todos`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          title: "워크숍 자료 정리",
        }),
      });

      const body = await response.json();

      assert.equal(response.status, 201);
      assert.deepEqual(receivedInput, {
        title: "워크숍 자료 정리",
      });
      assert.deepEqual(body, {
        id: "1",
        title: "워크숍 자료 정리",
        completed: false,
      });
    },
  );
});

test("POST /api/todos rejects an invalid title payload before the service layer", async () => {
  let createCalled = false;

  await withServer(
    createTestTodoService({
      async createTodo(input: CreateTodoDto): Promise<TodoDto> {
        createCalled = true;
        return {
          id: "1",
          title: input.title,
          completed: false,
        };
      },
    }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/todos`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          title: 123,
        }),
      });

      const body = await response.json();

      assert.equal(response.status, 400);
      assert.equal(createCalled, false);
      assert.deepEqual(body, {
        message: "Title must be a non-empty string",
      });
    },
  );
});

test("POST /api/todos returns a 400 JSON error for malformed JSON input", async () => {
  let createCalled = false;

  await withServer(
    createTestTodoService({
      async createTodo(input: CreateTodoDto): Promise<TodoDto> {
        createCalled = true;
        return {
          id: "1",
          title: input.title,
          completed: false,
        };
      },
    }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/todos`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
        },
        body: '{"title":',
      });

      const body = await response.json();

      assert.equal(response.status, 400);
      assert.equal(createCalled, false);
      assert.deepEqual(body, {
        message: "Invalid JSON payload",
      });
    },
  );
});

test("PUT /api/todos/:id returns the updated todo object", async () => {
  let receivedId: string | undefined;
  let receivedInput: UpdateTodoDto | undefined;

  await withServer(
    createTestTodoService({
      async updateTodo(
        id: string,
        input: UpdateTodoDto,
      ): Promise<TodoDto | null> {
        receivedId = id;
        receivedInput = input;

        return {
          id,
          title: input.title ?? "기본 할 일",
          completed: input.completed ?? false,
        };
      },
    }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/todos/1`, {
        method: "PUT",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          title: "테스트 보강",
          completed: true,
        }),
      });

      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(receivedId, "1");
      assert.deepEqual(receivedInput, {
        title: "테스트 보강",
        completed: true,
      });
      assert.deepEqual(body, {
        id: "1",
        title: "테스트 보강",
        completed: true,
      });
    },
  );
});

test("PUT /api/todos/:id rejects invalid title and completed payloads before the service layer", async () => {
  let updateCalled = false;

  await withServer(
    createTestTodoService({
      async updateTodo(
        id: string,
        input: UpdateTodoDto,
      ): Promise<TodoDto | null> {
        updateCalled = true;
        return {
          id,
          title: input.title ?? "기본 할 일",
          completed: input.completed ?? false,
        };
      },
    }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/todos/1`, {
        method: "PUT",
        headers: {
          "content-type": "application/json",
        },
        body: JSON.stringify({
          title: "",
          completed: "yes",
        }),
      });

      const body = await response.json();

      assert.equal(response.status, 400);
      assert.equal(updateCalled, false);
      assert.deepEqual(body, {
        message: "Title must be a non-empty string",
      });
    },
  );
});

test("DELETE /api/todos/:id returns a small confirmation payload", async () => {
  let receivedId: string | undefined;

  await withServer(
    createTestTodoService({
      async deleteTodo(id: string): Promise<boolean> {
        receivedId = id;
        return true;
      },
    }),
    async (baseUrl) => {
      const response = await fetch(`${baseUrl}/api/todos/1`, {
        method: "DELETE",
      });

      const body = await response.json();

      assert.equal(response.status, 200);
      assert.equal(receivedId, "1");
      assert.deepEqual(body, {
        message: "Todo deleted",
      });
    },
  );
});
