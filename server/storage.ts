import { challenges, submissions, users, type Challenge, type InsertChallenge, type Submission, type InsertSubmission, type LeaderboardEntry } from "@shared/schema";
import { db } from "./db";
import { eq, desc, and } from "drizzle-orm";

export interface IStorage {
  getChallenges(): Promise<Challenge[]>;
  getChallenge(id: number): Promise<Challenge | undefined>;
  createChallenge(challenge: InsertChallenge): Promise<Challenge>;
  getSubmissions(): Promise<Submission[]>;
  getSubmissionsByUser(userId: string): Promise<(Submission & { challenge: Challenge | null })[]>;
  getSubmissionWithChallenge(id: number): Promise<(Submission & { challenge: Challenge | null }) | undefined>;
  createSubmission(submission: InsertSubmission): Promise<Submission>;
  updateSubmission(id: number, data: Partial<Submission>): Promise<Submission | undefined>;
  getLeaderboard(): Promise<LeaderboardEntry[]>;
  getUserSubscriptionTier(userId: string): Promise<string>;
}

export class DatabaseStorage implements IStorage {
  async getChallenges(): Promise<Challenge[]> {
    return await db.select().from(challenges).orderBy(desc(challenges.createdAt));
  }

  async getChallenge(id: number): Promise<Challenge | undefined> {
    const [challenge] = await db.select().from(challenges).where(eq(challenges.id, id));
    return challenge;
  }

  async createChallenge(insertChallenge: InsertChallenge): Promise<Challenge> {
    const [challenge] = await db.insert(challenges).values(insertChallenge).returning();
    return challenge;
  }

  async getSubmissions(): Promise<Submission[]> {
    return await db.select().from(submissions).orderBy(desc(submissions.createdAt));
  }

  async getSubmissionsByUser(userId: string): Promise<(Submission & { challenge: Challenge | null })[]> {
    const userSubmissions = await db.select().from(submissions).where(eq(submissions.userId, userId)).orderBy(desc(submissions.createdAt));
    const allChallenges = await db.select().from(challenges);
    const challengeMap = new Map(allChallenges.map(c => [c.id, c]));
    return userSubmissions.map(sub => ({
      ...sub,
      challenge: challengeMap.get(sub.challengeId) || null
    }));
  }

  async getSubmissionWithChallenge(id: number): Promise<(Submission & { challenge: Challenge | null }) | undefined> {
    const [submission] = await db.select().from(submissions).where(eq(submissions.id, id));
    if (!submission) return undefined;
    const challenge = await this.getChallenge(submission.challengeId);
    return { ...submission, challenge: challenge || null };
  }

  async createSubmission(insertSubmission: InsertSubmission): Promise<Submission> {
    const [submission] = await db.insert(submissions).values(insertSubmission).returning();
    return submission;
  }

  async updateSubmission(id: number, data: Partial<Submission>): Promise<Submission | undefined> {
    const [submission] = await db.update(submissions).set(data).where(eq(submissions.id, id)).returning();
    return submission;
  }

  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    // Get all approved submissions
    const allSubmissions = await db.select().from(submissions).where(eq(submissions.status, 'approved'));
    
    // Get all challenges for points lookup
    const allChallenges = await db.select().from(challenges);
    const challengePoints = new Map(allChallenges.map(c => [c.id, c.points]));
    
    // Get all users
    const allUsers = await db.select().from(users);
    const userMap = new Map(allUsers.map(u => [u.id, u]));
    
    // Aggregate points by user
    const userPoints = new Map<string, number>();
    for (const sub of allSubmissions) {
      const points = challengePoints.get(sub.challengeId) || 0;
      userPoints.set(sub.userId, (userPoints.get(sub.userId) || 0) + points);
    }
    
    // Build leaderboard
    const leaderboard: LeaderboardEntry[] = Array.from(userPoints.entries())
      .map(([userId, totalPoints]) => {
        const user = userMap.get(userId);
        const name = user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : 'Anonymous';
        return { username: name, totalPoints, rank: 0 };
      })
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

    return leaderboard;
  }

  async getUserSubscriptionTier(userId: string): Promise<string> {
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user?.stripeSubscriptionId) return 'free';
    // Check subscription status in stripe schema
    // For now, if they have a subscription ID, they're premium
    return 'pro';
  }
}

export const storage = new DatabaseStorage();
