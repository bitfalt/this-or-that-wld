import { MiniAppPaymentSuccessPayload } from "@worldcoin/minikit-js";
import { NextRequest, NextResponse } from "next/server";
import { getConvexClient } from "@/lib/convex";
import { api } from "@/convex/_generated/api";

interface IRequestPayload {
  payload: MiniAppPaymentSuccessPayload;
  userId: string;
  dayId: string;
}

export async function POST(req: NextRequest) {
  const { payload, userId, dayId } = (await req.json()) as IRequestPayload;

  if (!payload.reference || !userId || !dayId) {
    return NextResponse.json({ success: false, error: "Missing required fields" });
  }

  try {
    const convex = getConvexClient();

    // 1. First verify the payment reference exists in our database
    const payment = await convex.query(api.payments.getPaymentByReference, {
      reference: payload.reference,
    });

    if (!payment) {
      return NextResponse.json({ success: false, error: "Payment reference not found" });
    }

    // 2. Verify the transaction with Worldcoin API
    const response = await fetch(
      `https://developer.worldcoin.org/api/v2/minikit/transaction/${payload.transaction_id}?app_id=${process.env.APP_ID}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${process.env.DEV_PORTAL_API_KEY}`,
        },
      }
    );

    const transaction = await response.json();

    // 3. Check if transaction is valid and not failed
    if (transaction.reference === payload.reference && transaction.status !== "failed") {
      // 4. Store payment in Convex and grant premium access
      await convex.mutation(api.payments.confirmPayment, {
        userId,
        dayId,
        transactionHash: transaction.transaction_hash || payload.transaction_id,
        reference: payload.reference,
      });

      return NextResponse.json({ 
        success: true, 
        transactionHash: transaction.transaction_hash || payload.transaction_id 
      });
    } else {
      return NextResponse.json({ success: false, error: "Transaction verification failed" });
    }
  } catch (error) {
    console.error("Payment verification error:", error);
    return NextResponse.json({ success: false, error: "Payment verification failed" });
  }
}
