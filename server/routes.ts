import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Auth Setup
  await setupAuth(app);
  registerAuthRoutes(app);

  // Challenges
  app.get(api.challenges.list.path, async (req, res) => {
    const challenges = await storage.getChallenges();
    res.json(challenges);
  });

  app.get(api.challenges.get.path, async (req, res) => {
    const challenge = await storage.getChallenge(Number(req.params.id));
    if (!challenge) {
      return res.status(404).json({ message: "Challenge not found" });
    }
    res.json(challenge);
  });

  // Admin only - simplified for now (any auth user can create challenge for demo, or restrict later)
  // Let's restrict to authenticated users at least
  app.post(api.challenges.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.challenges.create.input.parse(req.body);
      const challenge = await storage.createChallenge(input);
      res.status(201).json(challenge);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // Submissions
  app.get(api.submissions.list.path, async (req, res) => {
    // If user is authenticated, we could filter by their ID if they want only theirs?
    // Or this is a general list. Let's return all for now or filter by user query param if we added it.
    // The route spec allows query params but we didn't strictly implement parsing them in storage yet.
    // Let's just return all for admin/leaderboard view purposes.
    const submissions = await storage.getSubmissions();
    res.json(submissions);
  });

  app.post(api.submissions.create.path, isAuthenticated, async (req, res) => {
    try {
      const input = api.submissions.create.input.parse(req.body);
      // Ensure the userId in the body matches the authenticated user (security)
      const user = req.user as any;
      const submission = await storage.createSubmission({
        ...input,
        userId: user.claims.sub // Force the userId from the session
      });
      res.status(201).json(submission);
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // Grading (Admin)
  app.patch(api.submissions.update.path, isAuthenticated, async (req, res) => {
    try {
      const { status, feedback } = req.body;
      const updated = await storage.updateSubmissionStatus(Number(req.params.id), status, feedback);
      if (!updated) {
        return res.status(404).json({ message: "Submission not found" });
      }
      res.json(updated);
    } catch (err) {
      res.status(500).json({ message: "Internal server error" });
    }
  });

  // Leaderboard
  app.get(api.leaderboard.list.path, async (req, res) => {
    const leaderboard = await storage.getLeaderboard();
    res.json(leaderboard);
  });

  // Seed Data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const challenges = await storage.getChallenges();
  if (challenges.length === 0) {
    console.log("Seeding challenges...");
    await storage.createChallenge({
      title: "Hello World",
      description: "Write a program that prints 'Hello, World!' to the console.",
      difficulty: "Easy",
      category: "Basics",
      points: 10
    });
    await storage.createChallenge({
      title: "FizzBuzz",
      description: "Print numbers 1 to 100. For multiples of 3, print 'Fizz'. For 5, 'Buzz'. For both, 'FizzBuzz'.",
      difficulty: "Easy",
      category: "Algorithms",
      points: 20
    });
    await storage.createChallenge({
      title: "Reverse a Linked List",
      description: "Implement a function to reverse a singly linked list.",
      difficulty: "Medium",
      category: "Data Structures",
      points: 50
    });
    await storage.createChallenge({
      title: "Build a Compiler",
      description: "Write a compiler for a small subset of C.",
      difficulty: "Hard",
      category: "Systems",
      points: 100
    });
  }
}
