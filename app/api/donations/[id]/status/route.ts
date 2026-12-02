import { NextResponse } from "next/server";
import { z } from "zod";
import { repositories } from "@/lib/repositories";

const donationIdSchema = z.string().uuid();

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  if (!donationIdSchema.safeParse(id).success) {
    return NextResponse.json({ error: "Tentativa inválida." }, { status: 400 });
  }

  try {
    const storedAttempt = await repositories.donations.findAttemptById(id);
    if (storedAttempt) {
      return NextResponse.json(
        {
          paymentStatus: storedAttempt.attempt.paymentStatus,
          attemptStatus: storedAttempt.attempt.attemptStatus,
        },
        { headers: { "Cache-Control": "no-store, max-age=0" } },
      );
    }

    const donation = await repositories.donations.findById(id);
    if (!donation) {
      return NextResponse.json({ error: "Tentativa não encontrada." }, { status: 404 });
    }

    return NextResponse.json(
      {
        paymentStatus: donation.paymentStatus,
        attemptStatus: donation.attemptStatus ?? "READY",
      },
      { headers: { "Cache-Control": "no-store, max-age=0" } },
    );
  } catch (caught) {
    console.error("[donations] status lookup failed", {
      attemptId: id,
      stage: "status",
      operation: "find_donation",
      errorName: caught instanceof Error ? caught.name : "UnknownError",
    });
    return NextResponse.json({ error: "Não foi possível consultar a tentativa." }, { status: 500 });
  }
}
