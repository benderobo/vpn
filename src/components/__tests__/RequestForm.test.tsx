import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RequestForm from '../RequestForm';

// Mock the global fetch
global.fetch = jest.fn();

describe('RequestForm', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('displays an error message when the fetch request fails', async () => {
    const user = userEvent.setup();

    // Setup fetch to mock a failed response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
    });

    render(<RequestForm />);

    // Fill in required fields
    const nameInput = screen.getByLabelText(/ваше имя/i);
    await user.type(nameInput, 'Test User');

    // Submit the form
    const submitButton = screen.getByRole('button', { name: /оставить заявку/i });
    await user.click(submitButton);

    // Assert that the error message is shown
    await waitFor(() => {
      expect(screen.getByText('Ошибка при отправке заявки')).toBeInTheDocument();
    });

    // Assert fetch was called correctly
    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(global.fetch).toHaveBeenCalledWith('/api/submit', expect.any(Object));
  });

  it('submits successfully and shows success message', async () => {
    const user = userEvent.setup();

    // Setup fetch to mock a successful response
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
    });

    render(<RequestForm />);

    // Fill in required fields
    const nameInput = screen.getByLabelText(/ваше имя/i);
    await user.type(nameInput, 'Test User');

    // Submit the form
    const submitButton = screen.getByRole('button', { name: /оставить заявку/i });
    await user.click(submitButton);

    // Assert that the success message is shown
    await waitFor(() => {
      expect(screen.getByText(/успешно отправлена/i)).toBeInTheDocument();
    });

    // Assert form was reset
    expect(nameInput).toHaveValue('');
  });
});
