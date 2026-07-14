import { POST } from "./route";
import { prisma } from "@/lib/prisma";

// Mock prisma
jest.mock("@/lib/prisma", () => ({
  prisma: {
    order: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  },
}));

// Mock fetch
global.fetch = jest.fn();

describe("POST /api/forward", () => {

  beforeAll(() => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterAll(() => {
    (console.error as jest.Mock).mockRestore();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return 400 if orderId is missing", async () => {
    const req = new Request("http://localhost/api/forward", {
      method: "POST",
      body: JSON.stringify({}),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(400);
    expect(json).toEqual({ error: "Order ID is required" });
  });

  it("should return 404 if order is not found", async () => {
    (prisma.order.findUnique as jest.Mock).mockResolvedValueOnce(null);

    const req = new Request("http://localhost/api/forward", {
      method: "POST",
      body: JSON.stringify({ orderId: "123" }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json).toEqual({ error: "Order not found" });
    expect(prisma.order.findUnique).toHaveBeenCalledWith({
      where: { id: "123" },
    });
  });

  it("should return 500 if webhook fails", async () => {
    const mockOrder = {
      id: "123",
      template: "template1",
      previews: "[]",
      questionnaire: "{}",
    };
    (prisma.order.findUnique as jest.Mock).mockResolvedValueOnce(mockOrder);
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: false,
      status: 500,
    });

    const req = new Request("http://localhost/api/forward", {
      method: "POST",
      body: JSON.stringify({ orderId: "123" }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.success).toBe(false);
    expect(json.error).toContain("n8n webhook failed");
  });

  it("should forward order and update status on success", async () => {
    const mockOrder = {
      id: "123",
      template: "template1",
      previews: JSON.stringify([{ url: "http://example.com/image.png" }]),
      questionnaire: JSON.stringify({ key: "value" }),
    };
    const updatedOrder = { ...mockOrder, status: "forwarded" };

    (prisma.order.findUnique as jest.Mock).mockResolvedValueOnce(mockOrder);
    (global.fetch as jest.Mock).mockResolvedValueOnce({
      ok: true,
    });
    (prisma.order.update as jest.Mock).mockResolvedValueOnce(updatedOrder);

    const req = new Request("http://localhost/api/forward", {
      method: "POST",
      body: JSON.stringify({ orderId: "123" }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json).toEqual({ success: true, order: updatedOrder });
    expect(global.fetch).toHaveBeenCalledWith(
      expect.any(String),
      expect.objectContaining({
        method: "POST",
        body: JSON.stringify({
          orderId: mockOrder.id,
          template: mockOrder.template,
          previews: JSON.parse(mockOrder.previews),
          questionnaire: JSON.parse(mockOrder.questionnaire),
        }),
      })
    );
    expect(prisma.order.update).toHaveBeenCalledWith({
      where: { id: "123" },
      data: { status: "forwarded" },
    });
  });

  it("should return 500 if prisma throws an error", async () => {
    (prisma.order.findUnique as jest.Mock).mockRejectedValueOnce(new Error("Database error"));

    const req = new Request("http://localhost/api/forward", {
      method: "POST",
      body: JSON.stringify({ orderId: "123" }),
    });

    const res = await POST(req);
    const json = await res.json();

    expect(res.status).toBe(500);
    expect(json.success).toBe(false);
    expect(json.error).toBe("Database error");
  });
});
