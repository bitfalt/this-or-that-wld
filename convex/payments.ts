import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const initiatePayment = mutation({
  args: {
    reference: v.string(),
  },
  handler: async (ctx, args) => {
    // Store the payment reference - we'll complete this when user confirms payment
    const paymentId = await ctx.db.insert("payments", {
      userId: "", // Will be filled in confirm-payment
      dayId: "", // Will be filled in confirm-payment
      transactionHash: "",
      amount: 1, // 1 WLD
      status: "pending",
      reference: args.reference,
      createdAt: Date.now(),
    });

    return paymentId;
  },
});

export const confirmPayment = mutation({
  args: {
    userId: v.string(),
    dayId: v.string(),
    transactionHash: v.string(),
    reference: v.string(),
  },
  handler: async (ctx, args) => {
    // Find the pending payment
    const payment = await ctx.db
      .query("payments")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .first();

    if (!payment) {
      throw new Error("Payment not found");
    }

    // Update the payment record
    await ctx.db.patch(payment._id, {
      userId: args.userId,
      dayId: args.dayId,
      transactionHash: args.transactionHash,
      status: "confirmed",
      confirmedAt: Date.now(),
    });

    // Grant premium entitlement
    const existingEntitlement = await ctx.db
      .query("entitlements")
      .withIndex("by_user_day", (q) => 
        q.eq("userId", args.userId).eq("dayId", args.dayId)
      )
      .first();

    if (existingEntitlement) {
      await ctx.db.patch(existingEntitlement._id, {
        premiumEntitled: true,
        grantedAt: Date.now(),
        transactionHash: args.transactionHash,
      });
    } else {
      await ctx.db.insert("entitlements", {
        userId: args.userId,
        dayId: args.dayId,
        premiumEntitled: true,
        grantedAt: Date.now(),
        transactionHash: args.transactionHash,
      });
    }

    return { success: true };
  },
});

export const getPaymentByReference = query({
  args: {
    reference: v.string(),
  },
  handler: async (ctx, args) => {
    const payment = await ctx.db
      .query("payments")
      .withIndex("by_reference", (q) => q.eq("reference", args.reference))
      .first();

    return payment;
  },
});