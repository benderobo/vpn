import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestForm from '../RequestForm';

// Mock fetch
global.fetch = jest.fn();

describe('RequestForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the form correctly', () => {
    render(<RequestForm />);

    expect(screen.getByRole('heading', { name: /оставить заявку/i })).toBeInTheDocument();
    expect(screen.getByLabelText(/выберите шаблон/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/ваше имя \/ контакт/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/ссылки на фото\/превью/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/дополнительные детали/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /оставить заявку/i })).toBeInTheDocument();
  });

  it('submits the form successfully', async () => {
    const mockFetch = global.fetch as jest.Mock;
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: async () => ({ success: true }),
    });

    render(<RequestForm />);
    const user = userEvent.setup();

    // Fill the form
    await user.selectOptions(screen.getByLabelText(/выберите шаблон/i), 'Лавстори');
    await user.type(screen.getByLabelText(/ваше имя \/ контакт/i), 'Иван (@ivan)');
    await user.type(screen.getByLabelText(/ссылки на фото\/превью/i), 'link1, link2');
    await user.type(screen.getByLabelText(/дополнительные детали/i), 'Test details');

    // Submit the form
    const submitBtn = screen.getByRole('button', { name: /оставить заявку/i });
    await user.click(submitBtn);

    // Verify loading state


    // Verify fetch call
    await waitFor(() => {
      expect(mockFetch).toHaveBeenCalledWith('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          template: 'Лавстори',
          previews: ['link1', 'link2'],
          questionnaire: { name: 'Иван (@ivan)', details: 'Test details' },
        }),
      });
    });

    // Verify success state
    expect(screen.getByText(/ваша заявка успешно отправлена/i)).toBeInTheDocument();

    // Verify form is reset
    expect(screen.getByLabelText(/ваше имя \/ контакт/i)).toHaveValue('');
    expect(screen.getByLabelText(/ссылки на фото\/превью/i)).toHaveValue('');
    expect(screen.getByLabelText(/дополнительные детали/i)).toHaveValue('');
  });

  it('handles submission error correctly', async () => {
    const mockFetch = global.fetch as jest.Mock;
    mockFetch.mockResolvedValueOnce({
      ok: false,
    });

    render(<RequestForm />);
    const user = userEvent.setup();

    await user.type(screen.getByLabelText(/ваше имя \/ контакт/i), 'Иван (@ivan)');
    await user.click(screen.getByRole('button', { name: /оставить заявку/i }));

    await waitFor(() => {
      expect(screen.getByText(/ошибка при отправке заявки/i)).toBeInTheDocument();
    });

    // Form should not be reset on error
    expect(screen.getByLabelText(/ваше имя \/ контакт/i)).toHaveValue('Иван (@ivan)');
  });
});
