import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { Id } from "./_generated/dataModel";

// Sample questions data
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

export const generateTodaysQuestions = mutation({
  args: {},
  handler: async (ctx) => {
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD format
    
    // Check if today's questions already exist
    const existingSet = await ctx.db
      .query("dailySets")
      .withIndex("by_dayId", (q) => q.eq("dayId", today))
      .first();

    if (existingSet) {
      return existingSet._id;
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

    return dailySetId;
  },
});

export const getTodaySet = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const today = new Date().toISOString().split('T')[0];
    
    const dailySet = await ctx.db
      .query("dailySets")
      .withIndex("by_dayId", (q) => q.eq("dayId", today))
      .first();

    if (!dailySet) {
      return { dayId: today, free: [], premium: [] };
    }

    // Fetch question details
    const freeQuestions = await Promise.all(
      dailySet.freeQuestions.map(async (id) => {
        const question = await ctx.db.get(id);
        return question ? { ...question, id: question._id } : null;
      })
    );

    const premiumQuestions = await Promise.all(
      dailySet.premiumQuestions.map(async (id) => {
        const question = await ctx.db.get(id);
        return question ? { ...question, id: question._id } : null;
      })
    );

    return {
      dayId: dailySet.dayId,
      free: freeQuestions.filter(Boolean),
      premium: premiumQuestions.filter(Boolean),
    };
  },
});

export const ensureTodayQuestions = mutation({
  args: {},
  handler: async (ctx) => {
    const today = new Date().toISOString().split('T')[0];
    
    // Check if today's questions already exist
    const existingSet = await ctx.db
      .query("dailySets")
      .withIndex("by_dayId", (q) => q.eq("dayId", today))
      .first();

    if (existingSet) {
      return existingSet._id;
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

    return dailySetId;
  },
});

export const getProgress = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const today = new Date().toISOString().split('T')[0];
    
    const answers = await ctx.db
      .query("answers")
      .withIndex("by_user_day", (q) => 
        q.eq("userId", args.userId).eq("dayId", today)
      )
      .collect();

    const answeredIds = answers.map(a => a.questionId.toString());

    return {
      answeredIds,
      totalAnswered: answers.length,
    };
  },
});

export const getAllAggregatesToday = query({
  args: {},
  handler: async (ctx) => {
    const today = new Date().toISOString().split('T')[0];
    
    const answers = await ctx.db
      .query("answers")
      .withIndex("by_day", (q) => q.eq("dayId", today))
      .collect();

    const aggregates: Record<string, { countA: number; countB: number }> = {};
    
    answers.forEach(answer => {
      const questionId = answer.questionId.toString();
      if (!aggregates[questionId]) {
        aggregates[questionId] = { countA: 0, countB: 0 };
      }
      
      if (answer.choice === "A") {
        aggregates[questionId].countA++;
      } else {
        aggregates[questionId].countB++;
      }
    });

    return aggregates;
  },
});

export const getEntitlement = query({
  args: {
    userId: v.string(),
  },
  handler: async (ctx, args) => {
    const today = new Date().toISOString().split('T')[0];
    
    const entitlement = await ctx.db
      .query("entitlements")
      .withIndex("by_user_day", (q) => 
        q.eq("userId", args.userId).eq("dayId", today)
      )
      .first();

    return {
      premiumEntitled: entitlement?.premiumEntitled || false,
      grantedAt: entitlement?.grantedAt,
      transactionHash: entitlement?.transactionHash,
    };
  },
});

export const submitAnswer = mutation({
  args: {
    userId: v.string(),
    questionId: v.id("questions"),
    choice: v.union(v.literal("A"), v.literal("B")),
    requestId: v.string(),
  },
  handler: async (ctx, args) => {
    const today = new Date().toISOString().split('T')[0];
    
    // Check if user already answered this question
    const existingAnswer = await ctx.db
      .query("answers")
      .withIndex("by_user_day", (q) => 
        q.eq("userId", args.userId).eq("dayId", today)
      )
      .filter((q) => q.eq(q.field("questionId"), args.questionId))
      .first();

    if (existingAnswer) {
      throw new Error("Question already answered");
    }

    // Record the answer
    await ctx.db.insert("answers", {
      userId: args.userId,
      questionId: args.questionId,
      choice: args.choice,
      timestamp: Date.now(),
      requestId: args.requestId,
      dayId: today,
    });

    // Calculate new aggregates
    const answers = await ctx.db
      .query("answers")
      .withIndex("by_question", (q) => q.eq("questionId", args.questionId))
      .collect();

    const countA = answers.filter(a => a.choice === "A").length;
    const countB = answers.filter(a => a.choice === "B").length;

    return { countA, countB };
  },
});

export const claimPremium = mutation({
  args: {
    userId: v.string(),
    opTxHash: v.string(),
    dayId: v.string(),
  },
  handler: async (ctx, args) => {
    // Check if entitlement already exists
    const existingEntitlement = await ctx.db
      .query("entitlements")
      .withIndex("by_user_day", (q) => 
        q.eq("userId", args.userId).eq("dayId", args.dayId)
      )
      .first();

    if (existingEntitlement && existingEntitlement.premiumEntitled) {
      throw new Error("Premium already claimed");
    }

    // Create or update entitlement
    if (existingEntitlement) {
      await ctx.db.patch(existingEntitlement._id, {
        premiumEntitled: true,
        grantedAt: Date.now(),
        transactionHash: args.opTxHash,
      });
    } else {
      await ctx.db.insert("entitlements", {
        userId: args.userId,
        dayId: args.dayId,
        premiumEntitled: true,
        grantedAt: Date.now(),
        transactionHash: args.opTxHash,
      });
    }
  },
});

export const liveAggregates = query({
  args: {
    questionId: v.id("questions"),
  },
  handler: async (ctx, args) => {
    const answers = await ctx.db
      .query("answers")
      .withIndex("by_question", (q) => q.eq("questionId", args.questionId))
      .collect();

    const countA = answers.filter(a => a.choice === "A").length;
    const countB = answers.filter(a => a.choice === "B").length;

    return { countA, countB };
  },
});

export const getPreviousDaysQuestions = query({
  args: {
    userId: v.string(),
    days: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const today = new Date();
    const daysToFetch = args.days || 7;
    const previousDays: string[] = [];

    for (let i = 1; i <= daysToFetch; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      previousDays.push(date.toISOString().split('T')[0]);
    }

    const dailySets = await Promise.all(
      previousDays.map(async (dayId) => {
        const dailySet = await ctx.db
          .query("dailySets")
          .withIndex("by_dayId", (q) => q.eq("dayId", dayId))
          .first();

        if (!dailySet) return null;

        // Check if user completed all questions for this day
        const userAnswers = await ctx.db
          .query("answers")
          .withIndex("by_user_day", (q) => 
            q.eq("userId", args.userId).eq("dayId", dayId)
          )
          .collect();

        const totalQuestions = dailySet.freeQuestions.length + dailySet.premiumQuestions.length;
        const isCompleted = userAnswers.length >= totalQuestions;

        if (!isCompleted) return null;

        // Fetch question details with aggregates
        const freeQuestions = await Promise.all(
          dailySet.freeQuestions.map(async (id) => {
            const question = await ctx.db.get(id);
            if (!question) return null;

            const answers = await ctx.db
              .query("answers")
              .withIndex("by_question", (q) => q.eq("questionId", id))
              .collect();

            const countA = answers.filter(a => a.choice === "A").length;
            const countB = answers.filter(a => a.choice === "B").length;

            return {
              ...question,
              id: question._id,
              aggregates: { countA, countB },
            };
          })
        );

        const premiumQuestions = await Promise.all(
          dailySet.premiumQuestions.map(async (id) => {
            const question = await ctx.db.get(id);
            if (!question) return null;

            const answers = await ctx.db
              .query("answers")
              .withIndex("by_question", (q) => q.eq("questionId", id))
              .collect();

            const countA = answers.filter(a => a.choice === "A").length;
            const countB = answers.filter(a => a.choice === "B").length;

            return {
              ...question,
              id: question._id,
              aggregates: { countA, countB },
            };
          })
        );

        return {
          dayId,
          free: freeQuestions.filter(Boolean),
          premium: premiumQuestions.filter(Boolean),
        };
      })
    );

    return dailySets.filter(Boolean);
  },
});