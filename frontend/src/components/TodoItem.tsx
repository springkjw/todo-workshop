import { FormEvent, useEffect, useState } from 'react';

import { Todo, TodoId } from '../types/todo';

type TodoItemProps = {
  todo: Todo;
  isEditing: boolean;
  isPending: boolean;
  onToggle: (id: TodoId) => void;
  onDelete: (id: TodoId) => void;
  onEdit: (id: TodoId) => void;
  onCancelEdit: (id: TodoId) => void;
  onUpdate: (id: TodoId, title: string) => void;
};

export function TodoItem({ todo, isEditing, isPending, onToggle, onDelete, onEdit, onCancelEdit, onUpdate }: TodoItemProps) {
  const [draftTitle, setDraftTitle] = useState(todo.title);
  const trimmedDraftTitle = draftTitle.trim();

  useEffect(() => {
    if (isEditing) {
      // 수정 모드에 다시 들어오면 최신 제목을 입력창 기준값으로 다시 맞춘다.
      setDraftTitle(todo.title);
    }
  }, [isEditing, todo.title]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextTitle = trimmedDraftTitle;
    if (!nextTitle) {
      return;
    }

    // 수정 중인 입력값을 확정할 때만 부모 상태를 갱신한다.
    onUpdate(todo.id, nextTitle);
  }

  if (isEditing) {
    return (
      <li className="todo-item todo-item--editing">
        <form className="todo-item__edit-form" onSubmit={handleSubmit}>
          <label className="todo-item__sr-only" htmlFor={`todo-edit-${todo.id}`}>
            할 일 수정
          </label>
          <input
            id={`todo-edit-${todo.id}`}
            className="todo-item__edit-input"
            value={draftTitle}
            onChange={(event) => setDraftTitle(event.target.value)}
            disabled={isPending}
          />
          <button className="todo-item__action" type="submit" disabled={!trimmedDraftTitle || isPending}>
            저장
          </button>
          <button
            className="todo-item__action todo-item__action--secondary"
            type="button"
            onClick={() => onCancelEdit(todo.id)}
            disabled={isPending}
          >
            취소
          </button>
        </form>
      </li>
    );
  }

  return (
    <li className="todo-item">
      <label className="todo-item__checkbox-label">
        <input checked={todo.completed} type="checkbox" onChange={() => onToggle(todo.id)} disabled={isPending} />
        <span className={todo.completed ? 'todo-item__title todo-item__title--done' : 'todo-item__title'}>
          {todo.title}
        </span>
      </label>
      <div className="todo-item__actions">
        <button className="todo-item__action" type="button" onClick={() => onEdit(todo.id)} disabled={isPending}>
          수정
        </button>
        <button className="todo-item__action todo-item__action--danger" type="button" onClick={() => onDelete(todo.id)} disabled={isPending}>
          삭제
        </button>
      </div>
    </li>
  );
}
