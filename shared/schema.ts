import { pgTable, text, serial, integer, boolean, timestamp, varchar } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";
import { relations } from "drizzle-orm";

// Export Auth Models
export * from "./models/auth";
export * from "./models/chat";
import { users } from "./models/auth";

// === TABLE DEFINITIONS ===

export const challenges = pgTable("challenges", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  difficulty: text("difficulty").notNull(), // Easy, Medium, Hard
  category: text("category").notNull(),
  points: integer("points").notNull(),
  isPremium: boolean("is_premium").default(false),
  starterCode: text("starter_code"),
  testCases: text("test_cases"), // JSON string of test cases
  createdAt: timestamp("created_at").defaultNow(),
});

export const submissions = pgTable("submissions", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  challengeId: integer("challenge_id").notNull().references(() => challenges.id),
  content: text("content").notNull(),
  status: text("status").notNull().default("pending"), // pending, approved, rejected
  feedback: text("feedback"),
  aiScore: integer("ai_score"), // 0-100 score from AI grading
  aiReview: text("ai_review"), // Detailed AI code review
  // Anti-cheat tracking
  typedCharCount: integer("typed_char_count").default(0), // Characters typed (not pasted)
  pastedCharCount: integer("pasted_char_count").default(0), // Characters pasted
  timeSpentSeconds: integer("time_spent_seconds").default(0), // Time spent coding
  suspiciousFlag: boolean("suspicious_flag").default(false), // Flagged for review
  suspiciousReason: text("suspicious_reason"), // Why it was flagged
  createdAt: timestamp("created_at").defaultNow(),
});

export const directMessages = pgTable("direct_messages", {
  id: serial("id").primaryKey(),
  senderId: varchar("sender_id").notNull(),
  receiverId: varchar("receiver_id").notNull(),
  content: text("content").notNull(),
  read: boolean("read").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

// App Library
export const apps = pgTable("apps", {
  id: serial("id").primaryKey(),
  authorId: varchar("author_id").notNull(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  category: text("category").notNull(), // Games, Tools, Utilities, Education, etc.
  language: text("language").notNull(), // JavaScript, Python, etc.
  code: text("code").notNull(),
  thumbnailUrl: text("thumbnail_url"),
  downloads: integer("downloads").default(0),
  featured: boolean("featured").default(false),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const appRatings = pgTable("app_ratings", {
  id: serial("id").primaryKey(),
  appId: integer("app_id").notNull().references(() => apps.id),
  userId: varchar("user_id").notNull(),
  rating: integer("rating").notNull(), // 1-5 stars
  review: text("review"),
  createdAt: timestamp("created_at").defaultNow(),
});

// Faucet - Crypto wallet preferences
export const faucetWallets = pgTable("faucet_wallets", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  coin: text("coin").notNull(), // BTC, ETH, SOL, ADA, DOGE, MATIC
  walletAddress: text("wallet_address").notNull(),
  enabled: boolean("enabled").default(true),
  createdAt: timestamp("created_at").defaultNow(),
});

// Faucet - Roll history
export const faucetRolls = pgTable("faucet_rolls", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  coin: text("coin").notNull(),
  amount: text("amount").notNull(),
  rollValue: integer("roll_value").notNull(), // 1-1000
  walletAddress: text("wallet_address").notNull(),
  status: text("status").notNull().default("pending"), // pending, credited
  createdAt: timestamp("created_at").defaultNow(),
});

// Faucet - ETH Staking (3% annual yield)
export const faucetStakes = pgTable("faucet_stakes", {
  id: serial("id").primaryKey(),
  userId: varchar("user_id").notNull(),
  amountStaked: text("amount_staked").notNull(), // ETH amount staked
  rewardsEarned: text("rewards_earned").notNull().default("0"),
  active: boolean("active").default(true),
  stakedAt: timestamp("staked_at").defaultNow(),
  lastRewardAt: timestamp("last_reward_at").defaultNow(),
  unstakedAt: timestamp("unstaked_at"),
});

// Contest Seasons - track quarterly contests
export const contestSeasons = pgTable("contest_seasons", {
  id: serial("id").primaryKey(),
  seasonNumber: integer("season_number").notNull(),
  name: text("name").notNull(),
  startDate: timestamp("start_date").notNull().defaultNow(),
  endDate: timestamp("end_date"),
  prizeAmount: integer("prize_amount").notNull().default(5000),
  active: boolean("active").notNull().default(true),
  winners: text("winners"), // JSON: [{place: 1, userId, username}]
  createdAt: timestamp("created_at").defaultNow(),
});

// Suggestions / Feedback
export const suggestions = pgTable("suggestions", {
  id: serial("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull(),
  message: text("message").notNull(),
  category: text("category").notNull().default("general"),
  createdAt: timestamp("created_at").defaultNow(),
});

// === RELATIONS ===

export const challengesRelations = relations(challenges, ({ many }) => ({
  submissions: many(submissions),
}));

export const submissionsRelations = relations(submissions, ({ one }) => ({
  challenge: one(challenges, {
    fields: [submissions.challengeId],
    references: [challenges.id],
  }),
  user: one(users, {
    fields: [submissions.userId],
    references: [users.id],
  }),
}));

export const appsRelations = relations(apps, ({ one, many }) => ({
  author: one(users, {
    fields: [apps.authorId],
    references: [users.id],
  }),
  ratings: many(appRatings),
}));

export const appRatingsRelations = relations(appRatings, ({ one }) => ({
  app: one(apps, {
    fields: [appRatings.appId],
    references: [apps.id],
  }),
  user: one(users, {
    fields: [appRatings.userId],
    references: [users.id],
  }),
}));

export const faucetWalletsRelations = relations(faucetWallets, ({ one }) => ({
  user: one(users, {
    fields: [faucetWallets.userId],
    references: [users.id],
  }),
}));

export const faucetRollsRelations = relations(faucetRolls, ({ one }) => ({
  user: one(users, {
    fields: [faucetRolls.userId],
    references: [users.id],
  }),
}));

// === BASE SCHEMAS ===

export const insertChallengeSchema = createInsertSchema(challenges).omit({ id: true, createdAt: true });
export const insertSubmissionSchema = createInsertSchema(submissions).omit({ id: true, createdAt: true, status: true, feedback: true, aiScore: true, aiReview: true });
export const insertDirectMessageSchema = createInsertSchema(directMessages).omit({ id: true, createdAt: true, read: true });
export const insertAppSchema = createInsertSchema(apps).omit({ id: true, createdAt: true, updatedAt: true, downloads: true, featured: true });
export const insertAppRatingSchema = createInsertSchema(appRatings).omit({ id: true, createdAt: true });
export const insertFaucetWalletSchema = createInsertSchema(faucetWallets).omit({ id: true, createdAt: true });
export const insertFaucetRollSchema = createInsertSchema(faucetRolls).omit({ id: true, createdAt: true, status: true });
export const insertFaucetStakeSchema = createInsertSchema(faucetStakes).omit({ id: true, stakedAt: true, lastRewardAt: true, unstakedAt: true });
export const insertContestSeasonSchema = createInsertSchema(contestSeasons).omit({ id: true, createdAt: true });
export const insertSuggestionSchema = createInsertSchema(suggestions).omit({ id: true, createdAt: true });

// === EXPLICIT API CONTRACT TYPES ===

// Base types
export type Challenge = typeof challenges.$inferSelect;
export type InsertChallenge = z.infer<typeof insertChallengeSchema>;
export type Submission = typeof submissions.$inferSelect;
export type InsertSubmission = z.infer<typeof insertSubmissionSchema>;
export type DirectMessage = typeof directMessages.$inferSelect;
export type InsertDirectMessage = z.infer<typeof insertDirectMessageSchema>;
export type App = typeof apps.$inferSelect;
export type InsertApp = z.infer<typeof insertAppSchema>;
export type AppRating = typeof appRatings.$inferSelect;
export type InsertAppRating = z.infer<typeof insertAppRatingSchema>;

export type FaucetWallet = typeof faucetWallets.$inferSelect;
export type InsertFaucetWallet = z.infer<typeof insertFaucetWalletSchema>;
export type FaucetRoll = typeof faucetRolls.$inferSelect;
export type InsertFaucetRoll = z.infer<typeof insertFaucetRollSchema>;
export type FaucetStake = typeof faucetStakes.$inferSelect;
export type InsertFaucetStake = z.infer<typeof insertFaucetStakeSchema>;
export type ContestSeason = typeof contestSeasons.$inferSelect;
export type InsertContestSeason = z.infer<typeof insertContestSeasonSchema>;
export type Suggestion = typeof suggestions.$inferSelect;
export type InsertSuggestion = z.infer<typeof insertSuggestionSchema>;

// Request types
export type CreateChallengeRequest = InsertChallenge;
export type CreateSubmissionRequest = InsertSubmission;
export type UpdateSubmissionStatusRequest = { status: string; feedback?: string };

// Response types
export type ChallengeResponse = Challenge;
export type SubmissionResponse = Submission & { challenge?: Challenge; user?: typeof users.$inferSelect };
export type LeaderboardEntry = { username: string; totalPoints: number; rank: number };
