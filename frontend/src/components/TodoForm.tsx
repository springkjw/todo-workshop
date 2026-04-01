import { FormEvent, useState } from 'react';

type TodoFormProps = {
  onAdd: (title: string) => Promise<boolean>;
  isSubmitting: boolean;
};

export function TodoForm({ onAdd, isSubmitting }: TodoFormProps) {
  const [title, setTitle] = useState('');

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const nextTitle = title.trim();
    if (!nextTitle) {
      return;
    }

    // 저장이 실제로 끝난 뒤에만 입력창을 비워야 실패 시 재입력이 필요 없다.
    const didSave = await onAdd(nextTitle);
    if (didSave) {
      setTitle('');
    }
  }

  return (
    <form className="todo-form" onSubmit={handleSubmit}>
      <label className="todo-form__label" htmlFor="todo-title">
        할 일
      </label>
      <input
        id="todo-title"
        className="todo-form__input"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
        placeholder="할 일을 입력하세요"
        disabled={isSubmitting}
      />
      <button className="todo-form__button" type="submit" disabled={isSubmitting}>
        추가
      </button>
    </form>
  );
}
