/**
 * @jest-environment node
 */
import { POST } from "../src/app/api/submit/route";
import { NextResponse } from "next/server";

// Mock the Next/Server module
jest.mock("next/server", () => {
  return {
    NextResponse: {
      json: jest.fn((body: unknown, init?: { status?: number }) => {
        return {
          status: init?.status || 200,
          json: async () => body,
        };
      }),
    },
  };
});

// Mock Prisma
jest.mock("@/lib/prisma", () => ({
  prisma: {
    order: {
      create: jest.fn().mockResolvedValue({ id: 1, status: "pending" }),
    },
  },
}));

describe("POST /api/submit", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  const makeRequest = async (body: unknown) => {
    const req = new Request("http://localhost:3000/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return POST(req) as Promise<NextResponse & { status: number }>;
  };

  it("should return 400 if template is not a string", async () => {
    const res = await makeRequest({
      template: 123,
      previews: ["test"],
      questionnaire: { name: "test" },
    });
    expect(res.status).toBe(400);
  });

  it("should return 400 if previews is not an array", async () => {
    const res = await makeRequest({
      template: "test",
      previews: "test",
      questionnaire: { name: "test" },
    });
    expect(res.status).toBe(400);
  });

  it("should return 400 if previews array contains non-string", async () => {
    const res = await makeRequest({
      template: "test",
      previews: ["test", 123],
      questionnaire: { name: "test" },
    });
    expect(res.status).toBe(400);
  });

  it("should return 400 if questionnaire is not an object", async () => {
    const res = await makeRequest({
      template: "test",
      previews: ["test"],
      questionnaire: "test",
    });
    expect(res.status).toBe(400);
  });

  it("should return 400 if questionnaire is null", async () => {
    const res = await makeRequest({
      template: "test",
      previews: ["test"],
      questionnaire: null,
    });
    expect(res.status).toBe(400);
  });

  it("should return 400 if questionnaire is an array", async () => {
    const res = await makeRequest({
      template: "test",
      previews: ["test"],
      questionnaire: [],
    });
    expect(res.status).toBe(400);
  });

  it("should return 201 for valid input", async () => {
    const res = await makeRequest({
      template: "test",
      previews: ["test"],
      questionnaire: { name: "test" },
    });
    expect(res.status).toBe(201);
  });
});
