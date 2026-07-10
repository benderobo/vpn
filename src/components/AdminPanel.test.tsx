import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import AdminPanel from './AdminPanel';

// Mock window.alert
const mockAlert = jest.spyOn(window, 'alert').mockImplementation(() => {});

// Sample initial order
const sampleOrder = {
  id: 1,
  template: 'Template 1',
  previews: JSON.stringify(['preview1.jpg']),
  questionnaire: JSON.stringify({ name: 'John Doe', details: 'Some details' }),
  status: 'pending',
  createdAt: new Date().toISOString(),
};

describe('AdminPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn();
  });

  it('renders "Заявок пока нет" when initialOrders is empty', () => {
    render(<AdminPanel initialOrders={[]} />);
    expect(screen.getByText('Заявок пока нет')).toBeInTheDocument();
  });

  it('renders orders correctly', () => {
    render(<AdminPanel initialOrders={[sampleOrder]} />);

    // Check ID
    expect(screen.getByText('1')).toBeInTheDocument();

    // Check Template
    expect(screen.getByText('Template 1')).toBeInTheDocument();

    // Check parsed questionnaire
    expect(screen.getByText(/John Doe/)).toBeInTheDocument();
    expect(screen.getByText(/Some details/)).toBeInTheDocument();

    // Check status
    expect(screen.getByText('pending')).toBeInTheDocument();

    // Check button
    expect(screen.getByText('Отправить AI')).toBeInTheDocument();
  });

  it('forwards order successfully', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: true,
      json: async () => ({}),
    });

    render(<AdminPanel initialOrders={[sampleOrder]} />);

    const button = screen.getByText('Отправить AI');
    fireEvent.click(button);

    // Initial click should change text to "Отправка..."
    expect(button).toHaveTextContent('Отправка...');
    expect(button).toBeDisabled();

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/forward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: 1 }),
      });
    });

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith('Успешно отправлено агентам!');
    });

    // Check UI updates
    expect(screen.getByText('forwarded')).toBeInTheDocument();

    const updatedButton = screen.getByText('Отправлено');
    expect(updatedButton).toBeInTheDocument();
    expect(updatedButton).toBeDisabled();
  });

  it('handles error when forwarding order', async () => {
    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
    });

    render(<AdminPanel initialOrders={[sampleOrder]} />);

    const button = screen.getByText('Отправить AI');
    fireEvent.click(button);

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith('/api/forward', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId: 1 }),
      });
    });

    await waitFor(() => {
      expect(mockAlert).toHaveBeenCalledWith('Ошибка при отправке: Failed to forward');
    });

    // Ensure status remains "pending"
    expect(screen.getByText('pending')).toBeInTheDocument();

    // Button should be active again
    const updatedButton = screen.getByText('Отправить AI');
    expect(updatedButton).toBeInTheDocument();
    expect(updatedButton).not.toBeDisabled();
  });
});
