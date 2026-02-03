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

// === BASE SCHEMAS ===

export const insertChallengeSchema = createInsertSchema(challenges).omit({ id: true, createdAt: true });
export const insertSubmissionSchema = createInsertSchema(submissions).omit({ id: true, createdAt: true, status: true, feedback: true, aiScore: true, aiReview: true });
export const insertDirectMessageSchema = createInsertSchema(directMessages).omit({ id: true, createdAt: true, read: true });

// === EXPLICIT API CONTRACT TYPES ===

// Base types
export type Challenge = typeof challenges.$inferSelect;
export type InsertChallenge = z.infer<typeof insertChallengeSchema>;
export type Submission = typeof submissions.$inferSelect;
export type InsertSubmission = z.infer<typeof insertSubmissionSchema>;
export type DirectMessage = typeof directMessages.$inferSelect;
export type InsertDirectMessage = z.infer<typeof insertDirectMessageSchema>;

// Request types
export type CreateChallengeRequest = InsertChallenge;
export type CreateSubmissionRequest = InsertSubmission;
export type UpdateSubmissionStatusRequest = { status: string; feedback?: string };

// Response types
export type ChallengeResponse = Challenge;
export type SubmissionResponse = Submission & { challenge?: Challenge; user?: typeof users.$inferSelect };
export type LeaderboardEntry = { username: string; totalPoints: number; rank: number };
