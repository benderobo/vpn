import { POST } from './route';
import { prisma } from '@/lib/prisma';

jest.mock('@/lib/prisma', () => ({
  prisma: {
    order: {
      create: jest.fn(),
    },
  },
}));

describe('POST /api/submit', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should successfully create an order and return 201', async () => {
    const mockData = {
      template: 'test-template',
      previews: ['test-preview-1', 'test-preview-2'],
      questionnaire: { q1: 'a1' },
    };

    const mockOrder = {
      id: 1,
      template: mockData.template,
      previews: JSON.stringify(mockData.previews),
      questionnaire: JSON.stringify(mockData.questionnaire),
      createdAt: new Date(),
    };

    (prisma.order.create as jest.Mock).mockResolvedValue(mockOrder);

    const req = new Request('http://localhost/api/submit', {
      method: 'POST',
      body: JSON.stringify(mockData),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json).toEqual({
      success: true,
      order: {
        ...mockOrder,
        createdAt: mockOrder.createdAt.toISOString(), // Date serialization
      },
    });

    expect(prisma.order.create).toHaveBeenCalledWith({
      data: {
        template: mockData.template,
        previews: JSON.stringify(mockData.previews),
        questionnaire: JSON.stringify(mockData.questionnaire),
      },
    });
  });

  it('should return 500 when database creation fails', async () => {
    const mockData = {
      template: 'test-template',
      previews: [],
      questionnaire: {},
    };

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});

    (prisma.order.create as jest.Mock).mockRejectedValue(new Error('Database error'));

    const req = new Request('http://localhost/api/submit', {
      method: 'POST',
      body: JSON.stringify(mockData),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json).toEqual({
      success: false,
      error: 'Internal Server Error',
    });

    expect(consoleErrorSpy).toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});
