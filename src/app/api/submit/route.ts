import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { template, previews, questionnaire } = body;

    if (
      typeof template !== "string" ||
      !Array.isArray(previews) ||
      !previews.every((p) => typeof p === "string") ||
      typeof questionnaire !== "object" || Array.isArray(questionnaire) ||
      questionnaire === null
    ) {
      return NextResponse.json(
        { success: false, error: "Invalid input data" },
        { status: 400 }
      );
    }

    const order = await prisma.order.create({
      data: {
        template: template,
        previews: JSON.stringify(previews),
        questionnaire: JSON.stringify(questionnaire),
      },
    });

    return NextResponse.json({ success: true, order }, { status: 201 });
  } catch (error: unknown) {
    console.error("Error creating order:", error);
    return NextResponse.json(
      { success: false, error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
