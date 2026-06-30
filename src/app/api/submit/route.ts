import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(req: Request) {
  try {
    const body = await req.json();

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Invalid request body" },
        { status: 400 }
      );
    }

    const { template, previews, questionnaire } = body;

    if (typeof template !== "string" || template.length > 255) {
      return NextResponse.json(
        { success: false, error: "Invalid template" },
        { status: 400 }
      );
    }

    if (previews === undefined || questionnaire === undefined) {
      return NextResponse.json(
        { success: false, error: "Missing fields" },
        { status: 400 }
      );
    }

    const previewsStr = JSON.stringify(previews);
    const questionnaireStr = JSON.stringify(questionnaire);

    if (previewsStr.length > 10000 || questionnaireStr.length > 10000) {
      return NextResponse.json(
        { success: false, error: "Payload too large" },
        { status: 400 }
      );
    }

    const order = await prisma.order.create({
      data: {
        template: template,
        previews: previewsStr,
        questionnaire: questionnaireStr,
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
