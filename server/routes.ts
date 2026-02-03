import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { stripeService } from "./stripeService";
import { getStripePublishableKey } from "./stripeClient";
import { nowPaymentsService } from "./nowPaymentsService";
import { gradeSubmission } from "./aiGrader";
import { z } from "zod";
import { db } from "./db";
import { users } from "@shared/schema";
import { eq, sql } from "drizzle-orm";
import crypto from "crypto";

function generateReferralCode(): string {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

export async function registerRoutes(httpServer: Server, app: Express): Promise<Server> {
  await setupAuth(app);
  registerAuthRoutes(app);

  // Referral routes
  app.get("/api/user/referral", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    res.json({
      referralCode: user?.referralCode || null,
      referralCount: parseInt(user?.referralCount || "0"),
      referralCredits: parseInt(user?.referralCredits || "0")
    });
  });

  app.post("/api/user/referral/generate", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    
    if (user?.referralCode) {
      return res.json({ referralCode: user.referralCode });
    }

    const code = generateReferralCode();
    await db.update(users).set({ referralCode: code }).where(eq(users.id, userId));
    res.json({ referralCode: code });
  });

  app.post("/api/user/referral/apply", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const { code } = req.body;
    
    if (!code) return res.status(400).json({ error: "Referral code required" });
    
    const [referrer] = await db.select().from(users).where(eq(users.referralCode, code));
    if (!referrer) return res.status(404).json({ error: "Invalid referral code" });
    if (referrer.id === userId) return res.status(400).json({ error: "Cannot use your own code" });
    
    const [currentUser] = await db.select().from(users).where(eq(users.id, userId));
    if (currentUser?.referredBy) return res.status(400).json({ error: "Already used a referral" });
    
    await db.update(users).set({ referredBy: referrer.id }).where(eq(users.id, userId));
    await db.update(users).set({ 
      referralCount: sql`COALESCE(referral_count::int, 0) + 1`
    }).where(eq(users.id, referrer.id));
    
    res.json({ success: true, referrerName: referrer.firstName });
  });

  // Update profile emoji
  app.patch("/api/user/profile", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const { profileEmoji } = req.body;
    
    if (!profileEmoji) {
      return res.status(400).json({ error: "Profile emoji required" });
    }
    
    await db.update(users).set({ profileEmoji }).where(eq(users.id, userId));
    res.json({ success: true, profileEmoji });
  });

  // Revenue stats for prize fund tracker
  app.get("/api/stats/revenue", async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT COALESCE(SUM(amount_paid), 0) as total_revenue 
        FROM stripe.invoices 
        WHERE status = 'paid' AND livemode = true
      `);
      const totalRevenue = Number(result.rows[0]?.total_revenue || 0) / 100; // Convert from cents
      const prizeGoal = 5000;
      const progress = Math.min((totalRevenue / prizeGoal) * 100, 100);
      const isContestActive = totalRevenue >= prizeGoal;
      
      res.json({
        totalRevenue: Math.floor(totalRevenue),
        prizeGoal,
        progress: Math.floor(progress),
        isContestActive
      });
    } catch (error) {
      console.error("Error fetching revenue stats:", error);
      res.json({
        totalRevenue: 0,
        prizeGoal: 5000,
        progress: 0,
        isContestActive: false
      });
    }
  });

  // Stripe publishable key
  app.get("/api/stripe/publishable-key", async (req, res) => {
    try {
      const key = await getStripePublishableKey();
      res.json({ publishableKey: key });
    } catch (error) {
      res.status(500).json({ error: "Stripe not configured" });
    }
  });

  // Stripe products/prices
  app.get("/api/stripe/products", async (req, res) => {
    try {
      const products = await stripeService.listProductsWithPrices();
      const grouped = new Map();
      for (const row of products) {
        if (!grouped.has(row.product_id)) {
          grouped.set(row.product_id, {
            id: row.product_id,
            name: row.product_name,
            description: row.product_description,
            metadata: row.product_metadata,
            prices: []
          });
        }
        if (row.price_id) {
          grouped.get(row.product_id).prices.push({
            id: row.price_id,
            unit_amount: row.unit_amount,
            currency: row.currency,
            recurring: row.recurring
          });
        }
      }
      res.json({ products: Array.from(grouped.values()) });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch products" });
    }
  });

  // Checkout session
  app.post("/api/stripe/checkout", isAuthenticated, async (req: any, res) => {
    try {
      const { priceId } = req.body;
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      
      let customerId = user?.stripeCustomerId;
      if (!customerId) {
        const customer = await stripeService.createCustomer(user?.email || '', userId);
        await db.update(users).set({ stripeCustomerId: customer.id }).where(eq(users.id, userId));
        customerId = customer.id;
      }

      // Pro plan gets 30-day free trial
      const isProPlan = priceId === 'price_1SwCvl56wLSmsyQC8cIt7Rim' || 
                        priceId === 'price_1SwCvm56wLSmsyQCp5YgqlKk';
      const trialDays = isProPlan ? 30 : undefined;
      
      const session = await stripeService.createCheckoutSession(
        customerId,
        priceId,
        `${req.protocol}://${req.get('host')}/dashboard?success=true`,
        `${req.protocol}://${req.get('host')}/pricing?canceled=true`,
        trialDays
      );
      res.json({ url: session.url });
    } catch (error) {
      console.error("Checkout error:", error);
      res.status(500).json({ error: "Failed to create checkout" });
    }
  });

  // Customer portal
  app.post("/api/stripe/portal", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user?.stripeCustomerId) {
        return res.status(400).json({ error: "No subscription found" });
      }
      const session = await stripeService.createCustomerPortalSession(
        user.stripeCustomerId,
        `${req.protocol}://${req.get('host')}/profile`
      );
      res.json({ url: session.url });
    } catch (error) {
      res.status(500).json({ error: "Failed to create portal session" });
    }
  });

  // NOWPayments Crypto Routes
  app.get("/api/crypto/status", async (req, res) => {
    try {
      if (!nowPaymentsService.isEnabled()) {
        return res.json({ enabled: false, message: "Crypto payments not configured" });
      }
      const status = await nowPaymentsService.getStatus();
      res.json({ enabled: true, ...status });
    } catch (error) {
      res.json({ enabled: false, message: "Crypto service unavailable" });
    }
  });

  app.get("/api/crypto/currencies", async (req, res) => {
    try {
      const currencies = await nowPaymentsService.getCurrencies();
      // Return popular currencies first
      const popular = ['btc', 'eth', 'ltc', 'doge', 'usdt', 'usdc', 'sol', 'bnb', 'xrp', 'ada'];
      const sorted = [
        ...popular.filter(c => currencies.includes(c)),
        ...currencies.filter(c => !popular.includes(c))
      ];
      res.json({ currencies: sorted });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch currencies" });
    }
  });

  app.post("/api/crypto/estimate", async (req, res) => {
    try {
      const { amount, currency } = req.body;
      const estimate = await nowPaymentsService.getEstimatedPrice(amount, 'usd', currency);
      res.json({ amount, currency, cryptoAmount: estimate });
    } catch (error) {
      res.status(500).json({ error: "Failed to get estimate" });
    }
  });

  app.post("/api/crypto/checkout", isAuthenticated, async (req: any, res) => {
    try {
      const { plan, currency } = req.body;
      const userId = req.user.claims.sub;
      
      // Define plan prices
      const planPrices: Record<string, { amount: number; name: string; months: number }> = {
        'pro_monthly': { amount: 19, name: 'Pro Monthly', months: 1 },
        'pro_yearly': { amount: 190, name: 'Pro Yearly', months: 12 },
        'elite_monthly': { amount: 39, name: 'Elite Monthly', months: 1 },
        'elite_yearly': { amount: 390, name: 'Elite Yearly', months: 12 }
      };
      
      const planInfo = planPrices[plan];
      if (!planInfo) {
        return res.status(400).json({ error: "Invalid plan" });
      }
      
      const orderId = `crucible_${userId}_${Date.now()}`;
      
      // Create invoice (easier for user - shows QR code)
      const invoice = await nowPaymentsService.createInvoice({
        priceAmount: planInfo.amount,
        priceCurrency: 'usd',
        payCurrency: currency,
        orderId,
        orderDescription: `Crucible ${planInfo.name} Subscription`,
        ipnCallbackUrl: `${req.protocol}://${req.get('host')}/api/crypto/webhook`
      });
      
      res.json({ 
        invoiceUrl: invoice.invoice_url,
        invoiceId: invoice.id,
        orderId,
        plan: planInfo.name,
        amount: planInfo.amount
      });
    } catch (error) {
      console.error("Crypto checkout error:", error);
      res.status(500).json({ error: "Failed to create crypto payment" });
    }
  });

  // Crypto webhook (IPN callback)
  app.post("/api/crypto/webhook", async (req, res) => {
    try {
      const { payment_status, order_id, actually_paid } = req.body;
      
      console.log("Crypto webhook received:", { payment_status, order_id, actually_paid });
      
      if (payment_status === 'finished' || payment_status === 'confirmed') {
        // Extract userId from orderId (crucible_userId_timestamp)
        const parts = order_id?.split('_');
        if (parts && parts.length >= 2) {
          const oderId = parts[1];
          // Update user subscription tier
          // Note: In production, verify the webhook signature and amount
          console.log(`Crypto payment confirmed for order: ${order_id}`);
          
          // Track crypto revenue in database
          await db.execute(sql`
            INSERT INTO crypto_payments (order_id, payment_status, amount_paid, created_at)
            VALUES (${order_id}, ${payment_status}, ${actually_paid || 0}, NOW())
            ON CONFLICT (order_id) DO UPDATE SET payment_status = ${payment_status}
          `).catch(() => {
            // Table might not exist yet, that's ok
          });
        }
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Webhook error:", error);
      res.status(500).json({ error: "Webhook processing failed" });
    }
  });

  // Challenges
  app.get(api.challenges.list.path, async (req, res) => {
    const challenges = await storage.getChallenges();
    res.json(challenges);
  });

  app.get(api.challenges.get.path, isAuthenticated, async (req: any, res) => {
    const challenge = await storage.getChallenge(Number(req.params.id));
    if (!challenge) {
      return res.status(404).json({ message: "Challenge not found" });
    }
    
    // Always return challenge data - frontend handles premium paywall display
    res.json(challenge);
  });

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
  app.get(api.submissions.list.path, isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const submissions = await storage.getSubmissionsByUser(userId);
    res.json(submissions);
  });

  app.post(api.submissions.create.path, isAuthenticated, async (req: any, res) => {
    try {
      const { challengeId, content, typedCharCount, pastedCharCount, timeSpentSeconds } = req.body;
      const userId = req.user.claims.sub;
      
      // Validate content
      if (!content || typeof content !== 'string') {
        return res.status(400).json({ message: "Code content is required" });
      }
      if (content.length > 50000) {
        return res.status(400).json({ message: "Submission too large (max 50KB)" });
      }
      if (content.length < 10) {
        return res.status(400).json({ message: "Submission too short" });
      }
      
      // Get challenge for grading
      const challenge = await storage.getChallenge(challengeId);
      if (!challenge) {
        return res.status(404).json({ message: "Challenge not found" });
      }

      // Check premium access
      if (challenge.isPremium) {
        const tier = await storage.getUserSubscriptionTier(userId);
        if (tier === 'free') {
          return res.status(403).json({ message: "Premium challenge - upgrade to submit" });
        }
      }

      // Enhanced Anti-cheat Analysis
      let suspiciousFlag = false;
      let suspiciousReason = "";
      const reasons: string[] = [];
      let cheatScore = 0; // 0-100, higher = more suspicious
      
      const typed = typedCharCount || 0;
      const pasted = pastedCharCount || 0;
      const timeSpent = timeSpentSeconds || 0;
      const totalChars = content.length;
      const codeLines = content.split('\n').length;
      
      // === PASTE DETECTION ===
      // Flag 1: Almost entirely pasted code (>90% pasted)
      if (totalChars > 50 && pasted > 0 && (pasted / totalChars) > 0.9) {
        reasons.push("Code appears to be mostly pasted (>90%)");
        cheatScore += 30;
      } else if (totalChars > 50 && pasted > 0 && (pasted / totalChars) > 0.7) {
        reasons.push("High paste ratio detected (>70%)");
        cheatScore += 15;
      }
      
      // === TIME-BASED DETECTION ===
      // Flag 2: Suspiciously fast submission for difficulty
      const minTimeByDifficulty: Record<string, number> = {
        "Easy": 45,     // 45 seconds minimum for Easy
        "Medium": 90,   // 1.5 minutes for Medium
        "Hard": 180     // 3 minutes for Hard
      };
      const expectedTimeByDifficulty: Record<string, number> = {
        "Easy": 300,    // 5 min expected for Easy
        "Medium": 900,  // 15 min for Medium
        "Hard": 1800    // 30 min for Hard
      };
      const minTime = minTimeByDifficulty[challenge.difficulty] || 45;
      const expectedTime = expectedTimeByDifficulty[challenge.difficulty] || 300;
      
      if (timeSpent < minTime && totalChars > 100) {
        reasons.push(`Submitted in ${timeSpent}s (expected >${minTime}s for ${challenge.difficulty})`);
        cheatScore += 25;
      } else if (timeSpent < expectedTime * 0.2 && totalChars > 200) {
        reasons.push(`Unusually fast completion: ${Math.floor(timeSpent/60)}min for ${challenge.difficulty} challenge`);
        cheatScore += 10;
      }
      
      // === TYPING PATTERN DETECTION ===
      // Flag 3: No typing detected for substantial code
      if (totalChars > 200 && typed === 0) {
        reasons.push("No typing detected - entire solution was pasted");
        cheatScore += 35;
      }
      
      // Flag 4: Typing ratio too low (chars typed vs code length)
      const typingRatio = totalChars > 0 ? typed / totalChars : 0;
      if (totalChars > 300 && typingRatio < 0.3 && typed > 0) {
        reasons.push(`Low typing ratio: ${Math.round(typingRatio * 100)}% of code was typed`);
        cheatScore += 15;
      }
      
      // === AI-GENERATED CODE PATTERNS ===
      // Flag 5: Check for common AI code patterns
      const aiPatterns = [
        /\/\/ This (function|code|solution|implementation)/i,
        /\/\/ Here('s| is) (a|the|an) /i,
        /\/\/ Note: /i,
        /\/\/ Explanation:/i,
        /\* @description/,
        /\/\*\*[\s\S]*?\* This (function|method|class)/,
      ];
      const aiPatternMatches = aiPatterns.filter(p => p.test(content)).length;
      if (aiPatternMatches >= 2) {
        reasons.push(`AI-style comments detected (${aiPatternMatches} patterns)`);
        cheatScore += 20;
      }
      
      // Flag 6: Overly verbose/perfect documentation (AI signature)
      const commentLines = (content.match(/\/\/.*|\/\*[\s\S]*?\*\//g) || []).join('').length;
      const commentRatio = totalChars > 0 ? commentLines / totalChars : 0;
      if (commentRatio > 0.4 && codeLines > 20) {
        reasons.push("Unusually high comment-to-code ratio (possible AI generation)");
        cheatScore += 10;
      }
      
      // Flag 7: Code complexity vs time spent mismatch
      const complexityIndicators = (content.match(/function|const|let|var|class|async|await|=>/g) || []).length;
      const complexityPerMinute = timeSpent > 0 ? complexityIndicators / (timeSpent / 60) : 0;
      if (complexityPerMinute > 15 && totalChars > 500) {
        reasons.push(`High code complexity produced too quickly`);
        cheatScore += 15;
      }
      
      // === FINAL SCORING ===
      if (cheatScore >= 40) {
        suspiciousFlag = true;
        suspiciousReason = `[CHEAT SCORE: ${cheatScore}/100] ` + reasons.join("; ");
      } else if (reasons.length > 0) {
        suspiciousReason = `[CHEAT SCORE: ${cheatScore}/100] ` + reasons.join("; ");
      }

      // Create submission with anti-cheat data
      const submission = await storage.createSubmission({
        userId,
        challengeId,
        content,
        typedCharCount: typed,
        pastedCharCount: pasted,
        timeSpentSeconds: timeSpent,
        suspiciousFlag,
        suspiciousReason: suspiciousReason || null
      });

      // AI grade the submission
      try {
        const grade = await gradeSubmission(challenge.title, challenge.description, content);
        await storage.updateSubmission(submission.id, {
          aiScore: grade.score,
          aiReview: grade.review,
          status: grade.passed ? 'approved' : 'rejected',
          feedback: grade.review
        });
        
        const updated = await storage.getSubmissionWithChallenge(submission.id);
        res.status(201).json(updated);
      } catch (gradeError) {
        console.error("AI grading failed:", gradeError);
        res.status(201).json({ ...submission, challenge });
      }
    } catch (err) {
      if (err instanceof z.ZodError) {
        return res.status(400).json({ message: err.errors[0].message });
      }
      throw err;
    }
  });

  // Leaderboard
  app.get(api.leaderboard.list.path, async (req, res) => {
    const leaderboard = await storage.getLeaderboard();
    res.json(leaderboard);
  });

  // User subscription status
  app.get("/api/user/subscription", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const tier = await storage.getUserSubscriptionTier(userId);
    res.json({ tier });
  });

  // Seed data
  await seedDatabase();

  return httpServer;
}

async function seedDatabase() {
  const existing = await storage.getChallenges();
  if (existing.length > 0) return;

  console.log("Seeding challenges...");
  
  const challengeData = [
    // Free - Easy
    { title: "Hello World", description: "Write a function that returns the string 'Hello, World!'", difficulty: "Easy", category: "Basics", points: 10, isPremium: false },
    { title: "Sum Two Numbers", description: "Write a function that takes two numbers and returns their sum.", difficulty: "Easy", category: "Basics", points: 10, isPremium: false },
    { title: "FizzBuzz", description: "Write a function that returns 'Fizz' for multiples of 3, 'Buzz' for multiples of 5, 'FizzBuzz' for both, or the number itself.", difficulty: "Easy", category: "Algorithms", points: 15, isPremium: false },
    { title: "Reverse String", description: "Write a function that reverses a string without using built-in reverse methods.", difficulty: "Easy", category: "Strings", points: 15, isPremium: false },
    { title: "Palindrome Check", description: "Write a function that checks if a string is a palindrome (reads the same forwards and backwards).", difficulty: "Easy", category: "Strings", points: 20, isPremium: false },
    
    // Free - Medium
    { title: "Two Sum", description: "Given an array of integers and a target sum, return indices of two numbers that add up to the target. Assume exactly one solution exists.", difficulty: "Medium", category: "Arrays", points: 30, isPremium: false },
    { title: "Valid Parentheses", description: "Given a string containing just '(', ')', '{', '}', '[' and ']', determine if the input string is valid. Brackets must close in correct order.", difficulty: "Medium", category: "Stacks", points: 35, isPremium: false },
    
    // Premium - Medium
    { title: "Binary Search", description: "Implement binary search on a sorted array. Return the index of the target or -1 if not found. Must be O(log n).", difficulty: "Medium", category: "Algorithms", points: 40, isPremium: true },
    { title: "Merge Sorted Arrays", description: "Merge two sorted arrays into one sorted array without using built-in sort methods.", difficulty: "Medium", category: "Arrays", points: 40, isPremium: true },
    { title: "Linked List Cycle", description: "Detect if a linked list has a cycle. Use Floyd's cycle detection algorithm for O(1) space.", difficulty: "Medium", category: "Linked Lists", points: 45, isPremium: true },
    { title: "Valid BST", description: "Given a binary tree, determine if it is a valid binary search tree.", difficulty: "Medium", category: "Trees", points: 50, isPremium: true },
    { title: "LRU Cache", description: "Design and implement an LRU (Least Recently Used) cache with O(1) get and put operations.", difficulty: "Medium", category: "Design", points: 55, isPremium: true },
    
    // Premium - Hard
    { title: "Reverse Linked List", description: "Reverse a singly linked list iteratively and recursively. Return the new head.", difficulty: "Hard", category: "Linked Lists", points: 60, isPremium: true },
    { title: "Maximum Subarray", description: "Find the contiguous subarray with the largest sum. Implement Kadane's algorithm.", difficulty: "Hard", category: "Dynamic Programming", points: 70, isPremium: true },
    { title: "Word Break", description: "Given a string and a dictionary of words, determine if the string can be segmented into dictionary words.", difficulty: "Hard", category: "Dynamic Programming", points: 80, isPremium: true },
    { title: "Serialize Binary Tree", description: "Design an algorithm to serialize and deserialize a binary tree.", difficulty: "Hard", category: "Trees", points: 90, isPremium: true },
    { title: "Median of Two Sorted Arrays", description: "Find the median of two sorted arrays. Must run in O(log(m+n)) time.", difficulty: "Hard", category: "Arrays", points: 100, isPremium: true },
    { title: "Regular Expression Matching", description: "Implement regular expression matching with support for '.' (any single char) and '*' (zero or more of preceding).", difficulty: "Hard", category: "Dynamic Programming", points: 120, isPremium: true },
    { title: "N-Queens", description: "Place N chess queens on an N×N chessboard so no two queens threaten each other. Return all solutions.", difficulty: "Hard", category: "Backtracking", points: 100, isPremium: true },
    { title: "Trapping Rain Water", description: "Given n non-negative integers representing an elevation map, compute how much water it can trap after raining.", difficulty: "Hard", category: "Arrays", points: 90, isPremium: true },
  ];

  for (const c of challengeData) {
    await storage.createChallenge(c);
  }
  console.log(`Seeded ${challengeData.length} challenges`);
}
