import type { CreateTodoInput, Todo, TodoId, UpdateTodoInput } from '../types/todo';

const apiOrigin = import.meta.env.VITE_API_ORIGIN?.trim();
const normalizedApiOrigin = apiOrigin ? apiOrigin.replace(/\/+$/, '') : '';
const TODOS_API_URL = `${normalizedApiOrigin}/api/todos`;

export class TodoApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'TodoApiError';
    this.status = status;
  }
}

async function requestJson<T>(input: RequestInfo | URL, init?: RequestInit): Promise<T> {
  const response = await fetch(input, init);
  const body = (await response.json().catch(() => null)) as { message?: string } | null;

  if (!response.ok) {
    throw new TodoApiError(body?.message ?? 'Todo API request failed', response.status);
  }

  return body as T;
}

export function listTodos() {
  return requestJson<Todo[]>(TODOS_API_URL);
}

export function createTodo(input: CreateTodoInput) {
  return requestJson<Todo>(TODOS_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
}

export function updateTodo(id: TodoId, input: UpdateTodoInput) {
  return requestJson<Todo>(`${TODOS_API_URL}/${id}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(input),
  });
}

export function deleteTodo(id: TodoId) {
  return requestJson<{ message: string }>(`${TODOS_API_URL}/${id}`, {
    method: 'DELETE',
  });
}
