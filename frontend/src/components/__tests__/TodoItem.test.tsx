import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { TodoItem } from '../TodoItem';

function createTodo(overrides?: Partial<{ id: string; title: string; completed: boolean }>) {
  return {
    id: overrides?.id ?? '1',
    title: overrides?.title ?? '장보기',
    completed: overrides?.completed ?? false,
  };
}

describe('TodoItem', () => {
  test('수정 모드에서 저장하면 onUpdate를 호출한다', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onDelete = vi.fn();
    const onEdit = vi.fn();
    const onCancelEdit = vi.fn();
    const onUpdate = vi.fn();
    const todo = createTodo();

    render(
      <TodoItem
        todo={todo}
        isEditing
        isPending={false}
        onToggle={onToggle}
        onDelete={onDelete}
        onEdit={onEdit}
        onCancelEdit={onCancelEdit}
        onUpdate={onUpdate}
      />,
    );

    const input = screen.getByLabelText('할 일 수정');
    await user.clear(input);
    await user.type(input, '우유 사기');
    await user.click(screen.getByRole('button', { name: '저장' }));

    expect(onUpdate).toHaveBeenCalledWith('1', '우유 사기');
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onToggle).not.toHaveBeenCalled();
    expect(onDelete).not.toHaveBeenCalled();
    expect(onEdit).not.toHaveBeenCalled();
    expect(onCancelEdit).not.toHaveBeenCalled();
  });

  test('다시 수정 모드로 들어오면 현재 제목으로 입력값을 다시 맞춘다', async () => {
    const user = userEvent.setup();
    const onCancelEdit = vi.fn();
    const { rerender } = render(
      <TodoItem
        todo={createTodo({ title: '처음 제목' })}
        isEditing
        isPending={false}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
        onCancelEdit={onCancelEdit}
        onUpdate={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('할 일 수정');
    await user.clear(input);
    await user.type(input, '임시 입력');

    rerender(
      <TodoItem
        todo={createTodo({ title: '처음 제목' })}
        isEditing={false}
        isPending={false}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
        onCancelEdit={onCancelEdit}
        onUpdate={vi.fn()}
      />,
    );

    rerender(
      <TodoItem
        todo={createTodo({ title: '바뀐 제목' })}
        isEditing
        isPending={false}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
        onCancelEdit={onCancelEdit}
        onUpdate={vi.fn()}
      />,
    );

    expect(screen.getByLabelText('할 일 수정')).toHaveValue('바뀐 제목');
  });

  test('공백만 남으면 저장 버튼이 비활성화되고 취소로 빠져나올 수 있다', async () => {
    const user = userEvent.setup();
    const onCancelEdit = vi.fn();

    render(
      <TodoItem
        todo={createTodo()}
        isEditing
        isPending={false}
        onToggle={vi.fn()}
        onDelete={vi.fn()}
        onEdit={vi.fn()}
        onCancelEdit={onCancelEdit}
        onUpdate={vi.fn()}
      />,
    );

    const input = screen.getByLabelText('할 일 수정');
    await user.clear(input);
    await user.type(input, '   ');

    expect(screen.getByRole('button', { name: '저장' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: '취소' }));

    expect(onCancelEdit).toHaveBeenCalledWith('1');
  });
});
