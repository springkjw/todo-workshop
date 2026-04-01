import { Todo, TodoId } from '../types/todo';
import { TodoItem } from './TodoItem';

type TodoListProps = {
  todos: Todo[];
  editingId: TodoId | null;
  pendingTodoIds: Set<TodoId>;
  onToggle: (id: TodoId) => void;
  onDelete: (id: TodoId) => void;
  onEdit: (id: TodoId) => void;
  onCancelEdit: (id: TodoId) => void;
  onUpdate: (id: TodoId, title: string) => void;
};

export function TodoList({ todos, editingId, pendingTodoIds, onToggle, onDelete, onEdit, onCancelEdit, onUpdate }: TodoListProps) {
  if (todos.length === 0) {
    return <p className="todo-list__empty">아직 등록된 할 일이 없습니다.</p>;
  }

  return (
    <ul className="todo-list">
      {todos.map((todo) => (
        <TodoItem
          key={todo.id}
          todo={todo}
          isEditing={editingId === todo.id}
          isPending={pendingTodoIds.has(todo.id)}
          onToggle={onToggle}
          onDelete={onDelete}
          onEdit={onEdit}
          onCancelEdit={onCancelEdit}
          onUpdate={onUpdate}
        />
      ))}
    </ul>
  );
}
