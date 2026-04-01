import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, test, vi } from 'vitest';

import { TodoForm } from '../TodoForm';

describe('TodoForm', () => {
  test('할 일을 입력하고 제출하면 onAdd를 호출한다', async () => {
    const user = userEvent.setup();
    const onAdd = vi.fn().mockResolvedValue(true);

    render(<TodoForm onAdd={onAdd} isSubmitting={false} />);

    await user.type(screen.getByLabelText('할 일'), '우유 사기');
    await user.click(screen.getByRole('button', { name: '추가' }));

    expect(onAdd).toHaveBeenCalledWith('우유 사기');
    expect(onAdd).toHaveBeenCalledTimes(1);
  });
});
