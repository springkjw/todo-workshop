import { useEffect, useRef, useState } from 'react';

import { createTodo, deleteTodo, listTodos, updateTodo } from './api/todos';
import { TodoForm } from './components/TodoForm';
import { TodoList } from './components/TodoList';
import { Todo, TodoId } from './types/todo';

export default function App() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [editingId, setEditingId] = useState<TodoId | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [pendingTodoIds, setPendingTodoIds] = useState<Set<TodoId>>(() => new Set());
  const todosRef = useRef(todos);
  const isCreatingRef = useRef(false);
  const pendingTodoIdsRef = useRef<Set<TodoId>>(new Set());

  todosRef.current = todos;

  async function runTodoAction(action: () => Promise<void>) {
    try {
      await action();
      setErrorMessage(null);
      return true;
    } catch {
      setErrorMessage('할 일을 저장하지 못했습니다.');
      return false;
    }
  }

  function beginCreate() {
    if (isCreatingRef.current) {
      return false;
    }

    isCreatingRef.current = true;
    setIsCreating(true);

    return true;
  }

  function finishCreate() {
    isCreatingRef.current = false;
    setIsCreating(false);
  }

  function beginTodoAction(id: TodoId) {
    if (pendingTodoIdsRef.current.has(id)) {
      return false;
    }

    // 클릭이 아주 빠르게 연달아 들어와도 ref로 먼저 막아야 중복 요청을 막을 수 있다.
    const nextPendingTodoIds = new Set(pendingTodoIdsRef.current);
    nextPendingTodoIds.add(id);
    pendingTodoIdsRef.current = nextPendingTodoIds;
    setPendingTodoIds(nextPendingTodoIds);

    return true;
  }

  function finishTodoAction(id: TodoId) {
    const nextPendingTodoIds = new Set(pendingTodoIdsRef.current);
    nextPendingTodoIds.delete(id);
    pendingTodoIdsRef.current = nextPendingTodoIds;
    setPendingTodoIds(nextPendingTodoIds);
  }

  useEffect(() => {
    let isCancelled = false;

    async function loadTodos() {
      try {
        const nextTodos = await listTodos();

        if (isCancelled) {
          return;
        }

        setTodos(nextTodos);
        setErrorMessage(null);
      } catch {
        if (isCancelled) {
          return;
        }

        setErrorMessage('할 일을 불러오지 못했습니다.');
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    // 이제부터는 브라우저 상태가 아니라 API 응답이 화면의 기준값이 된다.
    void loadTodos();

    return () => {
      isCancelled = true;
    };
  }, []);

  async function handleAdd(title: string) {
    if (!beginCreate()) {
      return false;
    }

    try {
      return await runTodoAction(async () => {
        const createdTodo = await createTodo({ title });

        setTodos((currentTodos) => [...currentTodos, createdTodo]);
      });
    } finally {
      finishCreate();
    }
  }

  async function handleToggle(id: TodoId) {
    if (!beginTodoAction(id)) {
      return;
    }

    const todoToToggle = todosRef.current.find((todo) => todo.id === id);
    if (!todoToToggle) {
      finishTodoAction(id);
      return;
    }

    try {
      await runTodoAction(async () => {
        const updatedTodo = await updateTodo(id, {
          completed: !todoToToggle.completed,
        });

        setTodos((currentTodos) =>
          currentTodos.map((todo) => (todo.id === id ? updatedTodo : todo)),
        );
      });
    } finally {
      finishTodoAction(id);
    }
  }

  async function handleDelete(id: TodoId) {
    if (!beginTodoAction(id)) {
      return;
    }

    try {
      await runTodoAction(async () => {
        await deleteTodo(id);

        setTodos((currentTodos) => currentTodos.filter((todo) => todo.id !== id));
        setEditingId((currentEditingId) => (currentEditingId === id ? null : currentEditingId));
      });
    } finally {
      finishTodoAction(id);
    }
  }

  function handleEdit(id: TodoId) {
    // 한 번에 하나만 수정하도록 두면 초반 실습에서 상태 변화를 따라가기 쉽다.
    setEditingId(id);
  }

  function handleCancelEdit(id: TodoId) {
    setEditingId((currentEditingId) => (currentEditingId === id ? null : currentEditingId));
  }

  async function handleUpdate(id: TodoId, title: string) {
    if (!beginTodoAction(id)) {
      return;
    }

    try {
      await runTodoAction(async () => {
        const updatedTodo = await updateTodo(id, { title });

        setTodos((currentTodos) =>
          currentTodos.map((todo) => (todo.id === id ? updatedTodo : todo)),
        );
        setEditingId((currentEditingId) => (currentEditingId === id ? null : currentEditingId));
      });
    } finally {
      finishTodoAction(id);
    }
  }

  return (
    <main className="app">
      <section className="todo-panel">
        <header className="todo-panel__header">
          <p className="todo-panel__eyebrow">Workshop Step 5</p>
          <h1>REST API Todo</h1>
          <p className="todo-panel__description">같은 화면 흐름을 유지하면서 데이터를 서버와 동기화합니다.</p>
        </header>

        {errorMessage ? (
          <div role="alert">
            <p>{errorMessage}</p>
            <p>잠시 후 다시 시도해주세요.</p>
          </div>
        ) : null}

        <TodoForm onAdd={handleAdd} isSubmitting={isCreating} />
        {isLoading ? (
          <p className="todo-list__empty">할 일 목록을 불러오는 중입니다.</p>
        ) : (
          <TodoList
            todos={todos}
            editingId={editingId}
            pendingTodoIds={pendingTodoIds}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onEdit={handleEdit}
            onCancelEdit={handleCancelEdit}
            onUpdate={handleUpdate}
          />
        )}
      </section>
    </main>
  );
}
