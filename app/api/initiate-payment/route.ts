import { NextRequest, NextResponse } from "next/server";
import { getConvexClient } from "@/lib/convex";
import { api } from "@/convex/_generated/api";

export async function POST() {
  const uuid = crypto.randomUUID().replace(/-/g, "");

  try {
    const convex = getConvexClient();
    
    // Store the payment reference in Convex
    await convex.mutation(api.payments.initiatePayment, {
      reference: uuid,
    });

    return NextResponse.json({ id: uuid });
  } catch (error) {
    console.error("Failed to initiate payment:", error);
    return NextResponse.json({ error: "Failed to initiate payment" }, { status: 500 });
  }
}
