import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  // Users table - stores user information from Worldcoin MiniKit
  users: defineTable({
    walletAddress: v.string(),
    username: v.optional(v.string()),
    profilePictureUrl: v.optional(v.string()),
    createdAt: v.number(),
    lastActive: v.number(),
  }).index("by_wallet", ["walletAddress"]),

  // Questions table - stores all possible questions
  questions: defineTable({
    optionA: v.string(),
    optionB: v.string(),
    type: v.union(v.literal("free"), v.literal("premium")),
    isActive: v.boolean(),
    createdAt: v.number(),
  }).index("by_type", ["type"]),

  // Daily sets table - groups questions for each day
  dailySets: defineTable({
    dayId: v.string(), // Format: YYYY-MM-DD
    date: v.number(), // Unix timestamp for start of day
    freeQuestions: v.array(v.id("questions")),
    premiumQuestions: v.array(v.id("questions")),
    createdAt: v.number(),
  }).index("by_dayId", ["dayId"]),

  // Answers table - stores user answers
  answers: defineTable({
    userId: v.string(),
    questionId: v.id("questions"),
    choice: v.union(v.literal("A"), v.literal("B")),
    timestamp: v.number(),
    requestId: v.string(),
    dayId: v.string(),
  }).index("by_user_day", ["userId", "dayId"])
   .index("by_question", ["questionId"])
   .index("by_day", ["dayId"]),

  // Entitlements table - tracks premium access
  entitlements: defineTable({
    userId: v.string(),
    dayId: v.string(),
    premiumEntitled: v.boolean(),
    grantedAt: v.optional(v.number()),
    transactionHash: v.optional(v.string()),
  }).index("by_user_day", ["userId", "dayId"]),

  // Payments table - tracks payment transactions
  payments: defineTable({
    userId: v.string(),
    dayId: v.string(),
    transactionHash: v.string(),
    amount: v.number(), // in WLD (should be 1)
    status: v.union(v.literal("pending"), v.literal("confirmed"), v.literal("failed")),
    reference: v.string(),
    createdAt: v.number(),
    confirmedAt: v.optional(v.number()),
  }).index("by_reference", ["reference"])
   .index("by_user_day", ["userId", "dayId"]),
});