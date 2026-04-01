export interface TodoDto {
  id: string;
  title: string;
  completed: boolean;
}

export interface CreateTodoDto {
  title: string;
}

export interface UpdateTodoDto {
  title?: string;
  completed?: boolean;
}

export interface TodoService {
  listTodos(): Promise<TodoDto[]>;
  createTodo(input: CreateTodoDto): Promise<TodoDto>;
  updateTodo(id: string, input: UpdateTodoDto): Promise<TodoDto | null>;
  deleteTodo(id: string): Promise<boolean>;
}
