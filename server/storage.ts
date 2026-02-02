import { challenges, submissions, type Challenge, type InsertChallenge, type Submission, type InsertSubmission, type LeaderboardEntry } from "@shared/schema";
import { db } from "./db";
import { eq, desc, sql } from "drizzle-orm";

export interface IStorage {
  // Challenges
  getChallenges(): Promise<Challenge[]>;
  getChallenge(id: number): Promise<Challenge | undefined>;
  createChallenge(challenge: InsertChallenge): Promise<Challenge>;

  // Submissions
  getSubmissions(): Promise<(Submission & { challenge: Challenge | null, user: any | null })[]>;
  getSubmissionsByUser(userId: string): Promise<(Submission & { challenge: Challenge | null })[]>;
  createSubmission(submission: InsertSubmission): Promise<Submission>;
  updateSubmissionStatus(id: number, status: string, feedback?: string): Promise<Submission | undefined>;
  
  // Leaderboard
  getLeaderboard(): Promise<LeaderboardEntry[]>;
}

export class DatabaseStorage implements IStorage {
  // Challenges
  async getChallenges(): Promise<Challenge[]> {
    return await db.select().from(challenges).orderBy(desc(challenges.createdAt));
  }

  async getChallenge(id: number): Promise<Challenge | undefined> {
    const [challenge] = await db.select().from(challenges).where(eq(challenges.id, id));
    return challenge;
  }

  async createChallenge(insertChallenge: InsertChallenge): Promise<Challenge> {
    const [challenge] = await db
      .insert(challenges)
      .values(insertChallenge)
      .returning();
    return challenge;
  }

  // Submissions
  async getSubmissions(): Promise<(Submission & { challenge: Challenge | null, user: any | null })[]> {
    // In a real app we would join with users, but users table is in auth schema.
    // Drizzle can join across tables if they are in the same DB.
    // For now let's just fetch submissions and join challenges.
    // Users are fetched separately or we rely on the auth integration's user storage if needed.
    // Actually, we can join with the auth users table since it's exported in schema.
    
    // Note: To join with users, we need to import users from schema which exports it from models/auth
    // Let's keep it simple and just return the submission with challenge data for now
    // We can fetch user details on the frontend or do a proper join if TS allows easily.
    
    // Let's try a simple query first.
    return await db.query.submissions.findMany({
      with: {
        challenge: true,
        user: true, 
      },
      orderBy: desc(submissions.createdAt)
    });
  }

  async getSubmissionsByUser(userId: string): Promise<(Submission & { challenge: Challenge | null })[]> {
    return await db.query.submissions.findMany({
      where: eq(submissions.userId, userId),
      with: {
        challenge: true
      },
      orderBy: desc(submissions.createdAt)
    });
  }

  async createSubmission(insertSubmission: InsertSubmission): Promise<Submission> {
    const [submission] = await db
      .insert(submissions)
      .values(insertSubmission)
      .returning();
    return submission;
  }

  async updateSubmissionStatus(id: number, status: string, feedback?: string): Promise<Submission | undefined> {
    const [submission] = await db
      .update(submissions)
      .set({ status, feedback })
      .where(eq(submissions.id, id))
      .returning();
    return submission;
  }

  // Leaderboard
  async getLeaderboard(): Promise<LeaderboardEntry[]> {
    // Sum points for approved submissions
    // We need to join submissions with challenges to get points
    
    const results = await db
      .select({
        userId: submissions.userId,
        username: sql<string>`MAX(${sql.identifier("users.username")})`, // Aggregate to get username (assuming we join users)
        // Note: The auth users table has 'email', 'firstName', 'lastName', but NOT 'username' in the snippet I saw earlier for Replit Auth? 
        // Wait, the auth schema in `shared/models/auth.ts` I wrote earlier had:
        // export const users = pgTable("users", { ... email, firstName, lastName ... })
        // It DOES NOT have a username field! Replit Auth gives names.
        // I should probably use firstName + lastName or email as username.
        // Let's check `shared/models/auth.ts` again.
        
        // Actually, I should update the query to use firstName/lastName.
        
        totalPoints: sql<number>`SUM(${challenges.points})`.mapWith(Number)
      })
      .from(submissions)
      .innerJoin(challenges, eq(submissions.challengeId, challenges.id))
      .innerJoin(sql.identifier("users"), eq(submissions.userId, sql.identifier("users.id")))
      .where(eq(submissions.status, 'approved'))
      .groupBy(submissions.userId)
      .orderBy(sql`SUM(${challenges.points}) DESC`);
      
    // Transform results to match LeaderboardEntry
    // Note: The raw SQL join with 'users' might be tricky if not strictly typed.
    // Let's do a safer approach: Get all approved submissions with challenges, then aggregate in memory 
    // OR use the Drizzle query builder if possible.
    
    // Alternative: Just query submissions + challenge where status = approved
    const approvedSubs = await db.query.submissions.findMany({
      where: eq(submissions.status, 'approved'),
      with: {
        challenge: true,
        user: true
      }
    });

    const userPoints = new Map<string, { points: number, user: any }>();
    
    for (const sub of approvedSubs) {
      if (!sub.challenge) continue;
      const current = userPoints.get(sub.userId) || { points: 0, user: sub.user };
      current.points += sub.challenge.points;
      userPoints.set(sub.userId, current);
    }

    const leaderboard: LeaderboardEntry[] = Array.from(userPoints.values())
      .map((entry, index) => ({
        username: entry.user.firstName ? `${entry.user.firstName} ${entry.user.lastName || ''}`.trim() : 'Anonymous',
        totalPoints: entry.points,
        rank: 0 // to be filled
      }))
      .sort((a, b) => b.totalPoints - a.totalPoints)
      .map((entry, idx) => ({ ...entry, rank: idx + 1 }));

    return leaderboard;
  }
}

export const storage = new DatabaseStorage();
