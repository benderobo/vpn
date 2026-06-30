import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminPanel from './AdminPanel';
import { vi } from 'vitest';

describe('AdminPanel', () => {
  const mockOrders = [
    {
      id: 1,
      template: 'Template 1',
      previews: '["http://example.com/preview.png"]',
      questionnaire: '{"name": "John Doe", "details": "Some details"}',
      status: 'pending',
      createdAt: new Date().toISOString(),
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    global.alert = vi.fn();
  });

  afterAll(() => {
    vi.restoreAllMocks();
  });

  it('shows error alert when fetch fails', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: false,
    });

    render(<AdminPanel initialOrders={mockOrders} />);

    const sendButton = screen.getByText('Отправить AI');
    fireEvent.click(sendButton);

    expect(global.fetch).toHaveBeenCalledWith('/api/forward', expect.any(Object));

    await waitFor(() => {
      expect(global.alert).toHaveBeenCalledWith('Ошибка при отправке: Failed to forward');
    });
  });

  it('shows generic error alert when fetch throws an error', async () => {
    global.fetch = vi.fn().mockRejectedValue(new Error('Network error'));

    render(<AdminPanel initialOrders={mockOrders} />);

    const sendButton = screen.getByText('Отправить AI');
    fireEvent.click(sendButton);

    await waitFor(() => {
      expect(global.alert).toHaveBeenCalledWith('Ошибка при отправке: Network error');
    });
  });
});
