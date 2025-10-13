import { v } from "convex/values";
import { mutation } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Sample questions data (same as in questions.ts)
const SAMPLE_FREE_QUESTIONS = [
  { optionA: "Coffee", optionB: "Tea" },
  { optionA: "Summer", optionB: "Winter" },
  { optionA: "Dogs", optionB: "Cats" },
  { optionA: "Pizza", optionB: "Burger" },
  { optionA: "Movies", optionB: "Books" },
  { optionA: "Beach", optionB: "Mountains" },
  { optionA: "City", optionB: "Countryside" },
  { optionA: "Sweet", optionB: "Savory" },
  { optionA: "Morning", optionB: "Night" },
  { optionA: "Phone calls", optionB: "Text messages" },
];

const SAMPLE_PREMIUM_QUESTIONS = [
  { optionA: "Invest in stocks", optionB: "Invest in real estate" },
  { optionA: "Work from home", optionB: "Work from office" },
  { optionA: "Buy", optionB: "Rent" },
  { optionA: "Save money", optionB: "Spend money" },
  { optionA: "Travel solo", optionB: "Travel with group" },
  { optionA: "Early bird", optionB: "Night owl" },
  { optionA: "Introvert", optionB: "Extrovert" },
  { optionA: "Plan ahead", optionB: "Spontaneous" },
  { optionA: "Risk taker", optionB: "Risk averse" },
  { optionA: "Leader", optionB: "Follower" },
  { optionA: "Team player", optionB: "Individual contributor" },
  { optionA: "Big picture", optionB: "Details" },
  { optionA: "Fast-paced", optionB: "Slow-paced" },
  { optionA: "Creative", optionB: "Analytical" },
  { optionA: "Traditional", optionB: "Modern" },
];

// This function should be called daily via cron job
export const generateDailyQuestions = mutation({
  args: {
    dayId: v.optional(v.string()), // Format: YYYY-MM-DD, defaults to today
  },
  handler: async (ctx, args) => {
    const today = args.dayId || new Date().toISOString().split('T')[0];
    
    // Check if today's questions already exist
    const existingSet = await ctx.db
      .query("dailySets")
      .withIndex("by_dayId", (q) => q.eq("dayId", today))
      .first();

    if (existingSet) {
      return { success: false, message: "Questions already exist for this day" };
    }

    // Create free questions
    const freeQuestionIds: string[] = [];
    for (const question of SAMPLE_FREE_QUESTIONS) {
      const questionId = await ctx.db.insert("questions", {
        ...question,
        type: "free",
        isActive: true,
        createdAt: Date.now(),
      });
      freeQuestionIds.push(questionId);
    }

    // Create premium questions
    const premiumQuestionIds: string[] = [];
    for (const question of SAMPLE_PREMIUM_QUESTIONS) {
      const questionId = await ctx.db.insert("questions", {
        ...question,
        type: "premium",
        isActive: true,
        createdAt: Date.now(),
      });
      premiumQuestionIds.push(questionId);
    }

    // Create daily set
    const dailySetId = await ctx.db.insert("dailySets", {
      dayId: today,
      date: new Date(today).getTime(),
      freeQuestions: freeQuestionIds as Id<"questions">[],
      premiumQuestions: premiumQuestionIds as Id<"questions">[],
      createdAt: Date.now(),
    });

    return { success: true, dailySetId };
  },
});

// Reset daily entitlements (should be called daily at midnight)
export const resetDailyEntitlements = mutation({
  args: {
    dayId: v.optional(v.string()), // Format: YYYY-MM-DD, defaults to today
  },
  handler: async (ctx, args) => {
    const today = args.dayId || new Date().toISOString().split('T')[0];
    
    // This function doesn't need to do anything since entitlements are day-specific
    // Old entitlements for previous days remain as historical records
    // New entitlements for today will be created when users pay
    
    return { success: true, message: "Entitlements reset complete" };
  },
});

// Clean up old data (optional - run weekly)
export const cleanupOldData = mutation({
  args: {
    daysToKeep: v.number(), // Number of days to keep data for
  },
  handler: async (ctx, args) => {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - args.daysToKeep);
    const cutoffTimestamp = cutoffDate.getTime();

    // Get old daily sets
    const oldDailySets = await ctx.db
      .query("dailySets")
      .filter((q) => q.lt(q.field("date"), cutoffTimestamp))
      .collect();

    // Delete old questions, answers, and entitlements
    for (const dailySet of oldDailySets) {
      // Delete questions
      for (const questionId of [...dailySet.freeQuestions, ...dailySet.premiumQuestions]) {
        await ctx.db.delete(questionId);
      }

      // Delete daily set
      await ctx.db.delete(dailySet._id);
    }

    return { success: true, deletedSets: oldDailySets.length };
  },
});