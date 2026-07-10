import { POST } from "./route";
import { prisma } from "@/lib/prisma";

jest.mock("@/lib/prisma", () => ({
  prisma: {
    order: {
      create: jest.fn(),
    },
  },
}));

describe("POST /api/submit", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns 201 on success", async () => {
    const mockOrder = { id: 1, template: "t1", previews: "[]", questionnaire: "{}" };
    (prisma.order.create as jest.Mock).mockResolvedValue(mockOrder);

    const req = {
      json: async () => ({ template: "t1", previews: [], questionnaire: {} })
    } as unknown as Request;

    const res = await POST(req);
    expect(res.status).toBe(201);

    const data = await res.json();
    expect(data.success).toBe(true);
    expect(data.order).toEqual(mockOrder);
  });

  it("returns 500 when prisma fails", async () => {
    (prisma.order.create as jest.Mock).mockRejectedValue(new Error("Database failure"));

    // Suppress console.error in test output to keep it clean
    jest.spyOn(console, 'error').mockImplementation(() => {});

    const req = {
      json: async () => ({ template: "t1", previews: [], questionnaire: {} })
    } as unknown as Request;

    const res = await POST(req);
    expect(res.status).toBe(500);

    const data = await res.json();
    expect(data.success).toBe(false);
    expect(data.error).toBe("Internal Server Error");

    (console.error as jest.Mock).mockRestore();
  });
});
