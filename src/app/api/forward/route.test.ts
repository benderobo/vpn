import { POST } from './route';
import { prisma } from '@/lib/prisma';

jest.mock('@/lib/prisma', () => ({
  prisma: {
    order: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

global.fetch = jest.fn();

describe('POST /api/forward', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('handles webhook failure and returns 500', async () => {
    const mockOrder = {
      id: 'order-123',
      template: 'test-template',
      previews: '[]',
      questionnaire: '{}'
    };

    (prisma.order.findUnique as jest.Mock).mockResolvedValue(mockOrder);

    (global.fetch as jest.Mock).mockResolvedValue({
      ok: false,
      status: 500
    });

    const req = new Request('http://localhost/api/forward', {
      method: 'POST',
      body: JSON.stringify({ orderId: 'order-123' })
    });

    const response = await POST(req);
    const data = await response.json();

    expect(response.status).toBe(500);
    expect(data).toEqual({
      success: false,
      error: 'n8n webhook failed with status: 500'
    });
  });
});
