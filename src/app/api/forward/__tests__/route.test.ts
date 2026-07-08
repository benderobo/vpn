import { POST } from '../route';


// Mock prisma and fetch since we only want to test the orderId missing case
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

  it('should return 400 when orderId is missing', async () => {
    // Create a mock NextRequest with empty body
    const req = new Request('http://localhost:3000/api/forward', {
      method: 'POST',
      body: JSON.stringify({}),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const response = await POST(req);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json).toEqual({ error: 'Order ID is required' });
  });

  it('should return 400 when orderId is an empty string', async () => {
    // Create a mock NextRequest with empty orderId
    const req = new Request('http://localhost:3000/api/forward', {
      method: 'POST',
      body: JSON.stringify({ orderId: '' }),
      headers: {
        'Content-Type': 'application/json',
      },
    });

    const response = await POST(req);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json).toEqual({ error: 'Order ID is required' });
  });
});
