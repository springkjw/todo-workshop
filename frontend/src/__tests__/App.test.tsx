import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, test, vi } from 'vitest';

import App from '../App';

type MockJsonResponse = {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
};

function createJsonResponse(body: unknown, init?: { ok?: boolean; status?: number }): MockJsonResponse {
  return {
    ok: init?.ok ?? true,
    status: init?.status ?? 200,
    json: async () => body,
  };
}

function createDeferredResponse() {
  let resolveResponse: ((response: MockJsonResponse) => void) | null = null;
  const responsePromise = new Promise<MockJsonResponse>((resolve) => {
    resolveResponse = resolve;
  });

  return {
    responsePromise,
    resolve(response: MockJsonResponse) {
      resolveResponse?.(response);
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('App', () => {
  test('REST API 응답을 기준으로 할 일 목록을 불러오고 변경한다', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse([
          {
            id: '1',
            title: '기존 할 일',
            completed: false,
          },
        ]),
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          id: '2',
          title: '빨래하기 (서버 저장)',
          completed: false,
        }, { status: 201 }),
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          id: '1',
          title: '기존 할 일',
          completed: true,
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          id: '2',
          title: '우유 사기 (서버 수정)',
          completed: false,
        }),
      )
      .mockResolvedValueOnce(
        createJsonResponse({
          message: 'Todo deleted',
        }),
      );

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(await screen.findByText('기존 할 일')).toBeInTheDocument();

    await user.type(screen.getByLabelText('할 일'), '빨래하기');
    await user.click(screen.getByRole('button', { name: '추가' }));

    expect(await screen.findByText('빨래하기 (서버 저장)')).toBeInTheDocument();

    const checkbox = screen.getByRole('checkbox', { name: '기존 할 일' });
    expect(checkbox).not.toBeChecked();
    await user.click(checkbox);
    await waitFor(() => expect(checkbox).toBeChecked());

    const editButtons = screen.getAllByRole('button', { name: '수정' });
    await user.click(editButtons[1]);
    await user.clear(screen.getByLabelText('할 일 수정'));
    await user.type(screen.getByLabelText('할 일 수정'), '우유 사기');
    await user.click(screen.getByRole('button', { name: '저장' }));

    expect(await screen.findByText('우유 사기 (서버 수정)')).toBeInTheDocument();
    expect(screen.queryByText('빨래하기 (서버 저장)')).not.toBeInTheDocument();

    await user.click(screen.getAllByRole('button', { name: '삭제' })[0]);
    await waitFor(() => expect(screen.queryByText('기존 할 일')).not.toBeInTheDocument());

    expect(fetchMock).toHaveBeenNthCalledWith(1, '/api/todos', undefined);
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/todos', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: '빨래하기',
      }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(3, '/api/todos/1', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        completed: true,
      }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(4, '/api/todos/2', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        title: '우유 사기',
      }),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(5, '/api/todos/1', {
      method: 'DELETE',
    });
  });

  test('완료 토글을 빠르게 반복해도 같은 항목의 요청은 하나만 보낸다', async () => {
    const user = userEvent.setup();
    const deferredUpdate = createDeferredResponse();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse([
          {
            id: '1',
            title: '기존 할 일',
            completed: false,
          },
        ]),
      )
      .mockImplementationOnce(() => deferredUpdate.responsePromise);

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    const checkbox = await screen.findByRole('checkbox', { name: '기존 할 일' });
    expect(checkbox).not.toBeChecked();

    await user.dblClick(checkbox);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock).toHaveBeenNthCalledWith(2, '/api/todos/1', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        completed: true,
      }),
    });
    expect(checkbox).toBeDisabled();

    deferredUpdate.resolve(
      createJsonResponse({
        id: '1',
        title: '기존 할 일',
        completed: true,
      }),
    );

    await waitFor(() => expect(checkbox).toBeChecked());
  });

  test('API 요청이 실패하면 안내 메시지를 보여준다', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        createJsonResponse(
          {
            message: 'Server exploded',
          },
          {
            ok: false,
            status: 500,
          },
        ),
      ),
    );

    render(<App />);

    expect(await screen.findByText('할 일을 불러오지 못했습니다.')).toBeInTheDocument();
    expect(screen.getByText('잠시 후 다시 시도해주세요.')).toBeInTheDocument();
  });

  test('추가 요청이 실패하면 기존 목록을 유지하고 안내 메시지를 보여준다', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse([
          {
            id: '1',
            title: '기존 할 일',
            completed: false,
          },
        ]),
      )
      .mockResolvedValueOnce(
        createJsonResponse(
          {
            message: 'Title must be a non-empty string',
          },
          {
            ok: false,
            status: 400,
          },
        ),
      );

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(await screen.findByText('기존 할 일')).toBeInTheDocument();

    await user.type(screen.getByLabelText('할 일'), '빨래하기');
    await user.click(screen.getByRole('button', { name: '추가' }));

    expect(await screen.findByText('할 일을 저장하지 못했습니다.')).toBeInTheDocument();
    expect(screen.getByText('잠시 후 다시 시도해주세요.')).toBeInTheDocument();
    expect(screen.getByText('기존 할 일')).toBeInTheDocument();
    expect(screen.queryByText('빨래하기')).not.toBeInTheDocument();
    expect(screen.getByLabelText('할 일')).toHaveValue('빨래하기');
  });

  test('삭제 요청이 실패하면 목록을 유지하고 안내 메시지를 보여준다', async () => {
    const user = userEvent.setup();
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        createJsonResponse([
          {
            id: '1',
            title: '기존 할 일',
            completed: false,
          },
        ]),
      )
      .mockResolvedValueOnce(
        createJsonResponse(
          {
            message: 'Todo not found',
          },
          {
            ok: false,
            status: 404,
          },
        ),
      );

    vi.stubGlobal('fetch', fetchMock);

    render(<App />);

    expect(await screen.findByText('기존 할 일')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: '삭제' }));

    expect(await screen.findByText('할 일을 저장하지 못했습니다.')).toBeInTheDocument();
    expect(screen.getByText('잠시 후 다시 시도해주세요.')).toBeInTheDocument();
    expect(screen.getByText('기존 할 일')).toBeInTheDocument();
  });
});
