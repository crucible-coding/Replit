import type { Express } from "express";
import type { Server } from "http";
import { storage } from "./storage";
import { api } from "@shared/routes";
import { setupAuth, registerAuthRoutes, isAuthenticated } from "./replit_integrations/auth";
import { stripeService } from "./stripeService";
import { getStripePublishableKey } from "./stripeClient";
import { gradeSubmission } from "./aiGrader";
import { z } from "zod";
import { db } from "./db";
import { users, globalChatMessages, faucetWallets, faucetRolls, faucetStakes, contestSeasons, submissions, suggestions } from "@shared/schema";
import { eq, sql, desc, and, gt } from "drizzle-orm";
import crypto from "crypto";
import path from "path";
import fs from "fs";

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

  // Live stats for landing page
  // Suggestions / Feedback - no auth required
  app.post("/api/suggestions", async (req, res) => {
    try {
      const { name, email, message, category } = req.body;
      if (!email || !message) {
        return res.status(400).json({ error: "Email and message are required" });
      }
      await db.insert(suggestions).values({
        name: name || null,
        email,
        message,
        category: category || "general",
      });
      res.json({ success: true, message: "Thanks for your feedback!" });
    } catch (error) {
      console.error("Suggestion error:", error);
      res.status(500).json({ error: "Failed to submit suggestion" });
    }
  });

  // Admin: view suggestions
  app.get("/api/admin/suggestions", isAuthenticated, async (req: any, res) => {
    try {
      const allSuggestions = await db.select().from(suggestions).orderBy(desc(suggestions.createdAt)).limit(100);
      res.json(allSuggestions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch suggestions" });
    }
  });

  app.get("/api/stats/live", async (req, res) => {
    try {
      const userCount = await db.execute(sql`SELECT COUNT(*) as count FROM users`);
      const submissionCount = await db.execute(sql`SELECT COUNT(*) as count FROM submissions`);
      const challengeCount = await storage.getChallenges();
      
      res.json({
        developers: Number(userCount.rows[0]?.count || 0),
        submissions: Number(submissionCount.rows[0]?.count || 0),
        challenges: challengeCount.length
      });
    } catch (error) {
      res.json({ developers: 0, submissions: 0, challenges: 36 });
    }
  });

  // Referral leaderboard
  app.get("/api/leaderboard/referrals", async (req, res) => {
    try {
      const result = await db.execute(sql`
        SELECT 
          id, 
          first_name, 
          last_name, 
          profile_emoji,
          COALESCE(referral_count::int, 0) as referral_count
        FROM users 
        WHERE referral_count IS NOT NULL AND referral_count::int > 0
        ORDER BY referral_count::int DESC 
        LIMIT 50
      `);
      
      res.json({ 
        leaderboard: result.rows.map((row: any, index: number) => ({
          rank: index + 1,
          id: row.id,
          name: `${row.first_name || 'Anonymous'} ${row.last_name?.charAt(0) || ''}`.trim(),
          emoji: row.profile_emoji || '',
          referralCount: Number(row.referral_count || 0)
        }))
      });
    } catch (error) {
      console.error("Error fetching referral leaderboard:", error);
      res.json({ leaderboard: [] });
    }
  });

  // Global Chat endpoints
  app.get("/api/chat/messages", isAuthenticated, async (req: any, res) => {
    try {
      const messages = await db
        .select()
        .from(globalChatMessages)
        .orderBy(desc(globalChatMessages.createdAt))
        .limit(100);
      
      res.json(messages.reverse()); // Return oldest first for display
    } catch (error) {
      console.error("Error fetching chat messages:", error);
      res.json([]);
    }
  });

  app.post("/api/chat/messages", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { content, textColor } = req.body;
      
      if (!content || typeof content !== 'string' || content.length > 500) {
        return res.status(400).json({ message: "Invalid message content" });
      }
      
      // Get user info
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const userName = `${user.firstName || 'Anonymous'} ${user.lastName?.charAt(0) || ''}`.trim();
      
      // Only allow whitelisted text colors for Chess Gods
      const ALLOWED_COLORS = ['#ef4444', '#f97316', '#f59e0b', '#22c55e', '#3b82f6', '#a855f7', '#ec4899', 'rainbow'];
      let finalTextColor = null;
      const userBadges = JSON.parse(user.badges || '[]');
      if (userBadges.includes('chess_god') && textColor && ALLOWED_COLORS.includes(textColor)) {
        finalTextColor = textColor;
      }
      
      const [newMessage] = await db.insert(globalChatMessages).values({
        userId,
        userName,
        content: content.trim(),
        textColor: finalTextColor,
        badges: user.badges || '[]',
      }).returning();
      
      res.json(newMessage);
    } catch (error) {
      console.error("Error sending chat message:", error);
      res.status(500).json({ message: "Failed to send message" });
    }
  });

  // Video download endpoint - forces download instead of playing
  app.get("/api/download/video/:filename", (req, res) => {
    try {
      const filename = req.params.filename;
      // Only allow specific video files
      const allowedFiles = ['chess-promo.mp4'];
      if (!allowedFiles.includes(filename)) {
        return res.status(404).json({ message: "File not found" });
      }
      
      const videoPath = path.join(process.cwd(), 'client', 'public', 'videos', filename);
      
      if (!fs.existsSync(videoPath)) {
        return res.status(404).json({ message: "Video file not found" });
      }
      
      const stat = fs.statSync(videoPath);
      
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      res.setHeader('Content-Length', stat.size);
      
      const stream = fs.createReadStream(videoPath);
      stream.pipe(res);
    } catch (error) {
      console.error("Error downloading video:", error);
      res.status(500).json({ message: "Failed to download video" });
    }
  });

  // Chess win recording
  app.post("/api/chess/win", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { difficulty } = req.body;
      
      const badges: Record<string, { badge: string; xp: number }> = {
        easy: { badge: 'chess_rookie', xp: 10 },
        medium: { badge: 'chess_warrior', xp: 25 },
        hard: { badge: 'chess_master', xp: 50 },
        impossible: { badge: 'chess_god', xp: 100 },
      };
      
      const reward = badges[difficulty] || badges.easy;
      
      // Get current user
      const [user] = await db.select().from(users).where(eq(users.id, userId));
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Parse existing badges
      let currentBadges: string[] = [];
      try {
        currentBadges = JSON.parse(user.badges || '[]');
      } catch (e) {
        currentBadges = [];
      }
      
      // Add badge if not already earned
      if (!currentBadges.includes(reward.badge)) {
        currentBadges.push(reward.badge);
      }
      
      // Update user
      const newWins = parseInt(user.aiSlayerWins || '0') + 1;
      await db.update(users).set({
        badges: JSON.stringify(currentBadges),
        aiSlayerWins: String(newWins),
      }).where(eq(users.id, userId));
      
      res.json({ 
        success: true, 
        badge: reward.badge, 
        xp: reward.xp,
        totalWins: newWins 
      });
    } catch (error) {
      console.error("Error recording chess win:", error);
      res.status(500).json({ message: "Failed to record win" });
    }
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

  // Manual Crypto Payment Routes
  app.get("/api/crypto/status", async (req, res) => {
    const hasWallets = !!(process.env.CRYPTO_BTC_ADDRESS || process.env.CRYPTO_ETH_ADDRESS);
    res.json({ 
      enabled: hasWallets, 
      message: hasWallets ? "Crypto payments active" : "Crypto wallets not configured" 
    });
  });

  app.get("/api/crypto/wallets", async (req, res) => {
    const wallets: Record<string, string> = {};
    if (process.env.CRYPTO_BTC_ADDRESS) wallets.BTC = process.env.CRYPTO_BTC_ADDRESS;
    if (process.env.CRYPTO_ETH_ADDRESS) wallets.ETH = process.env.CRYPTO_ETH_ADDRESS;
    if (process.env.CRYPTO_SOL_ADDRESS) wallets.SOL = process.env.CRYPTO_SOL_ADDRESS;
    if (process.env.CRYPTO_LINK_ADDRESS) wallets.LINK = process.env.CRYPTO_LINK_ADDRESS;
    if (process.env.CRYPTO_LTC_ADDRESS) wallets.LTC = process.env.CRYPTO_LTC_ADDRESS;
    if (process.env.CRYPTO_BCH_ADDRESS) wallets.BCH = process.env.CRYPTO_BCH_ADDRESS;
    
    res.json({ 
      wallets,
      contactEmail: process.env.CRYPTO_CONTACT_EMAIL || 'crucibleforge@gmail.com',
      instructions: 'Send exact amount to wallet address, then email us with your transaction ID and account email for activation.'
    });
  });

  app.get("/api/crypto/currencies", async (req, res) => {
    const currencies: string[] = [];
    if (process.env.CRYPTO_BTC_ADDRESS) currencies.push('BTC');
    if (process.env.CRYPTO_ETH_ADDRESS) currencies.push('ETH');
    if (process.env.CRYPTO_SOL_ADDRESS) currencies.push('SOL');
    if (process.env.CRYPTO_LINK_ADDRESS) currencies.push('LINK');
    if (process.env.CRYPTO_LTC_ADDRESS) currencies.push('LTC');
    if (process.env.CRYPTO_BCH_ADDRESS) currencies.push('BCH');
    res.json({ currencies });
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

  // Contest Progress
  app.get("/api/contest/progress", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const allSubmissions = await storage.getSubmissionsByUser(userId);
      const allChallenges = await storage.getChallenges();
      const totalRequired = 30;

      const qualifyingChallengeIds = new Set<number>();
      for (const sub of allSubmissions) {
        if (sub.aiScore && sub.aiScore >= 90) {
          qualifyingChallengeIds.add(sub.challengeId);
        }
      }

      const completed = qualifyingChallengeIds.size;
      const percentage = Math.round((completed / totalRequired) * 100);

      // Get active season info
      const seasons = await db.select().from(contestSeasons).orderBy(desc(contestSeasons.id));
      const activeSeason = seasons.find(s => s.active) || seasons[0] || null;

      res.json({
        completed,
        totalRequired,
        percentage: Math.min(percentage, 100),
        totalChallenges: allChallenges.length,
        season: activeSeason,
      });
    } catch (error) {
      res.status(500).json({ message: "Failed to get contest progress" });
    }
  });

  // Contest Race Leaderboard - shows everyone's progress toward 30 challenges with 90%+
  // Race is tied to the active season. Winners can't claim until season ends (you get paid first).
  app.get("/api/contest/race", async (_req, res) => {
    try {
      // Get active season
      const seasons = await db.select().from(contestSeasons).orderBy(desc(contestSeasons.id));
      const activeSeason = seasons.find(s => s.active) || seasons[0] || null;

      const seasonStart = activeSeason?.startDate ? new Date(activeSeason.startDate) : new Date(0);
      const seasonEnd = activeSeason?.endDate ? new Date(activeSeason.endDate) : new Date("2099-12-31");

      const result = await db.execute(sql`
        SELECT 
          s.user_id,
          u.first_name,
          u.last_name,
          u.profile_image_url,
          COUNT(DISTINCT s.challenge_id) as qualifying_challenges,
          MAX(s.ai_score) as best_score,
          COALESCE(SUM(CASE WHEN s.ai_score >= 90 THEN 1 ELSE 0 END), 0) as total_qualifying_submissions
        FROM submissions s
        JOIN users u ON s.user_id = u.id
        WHERE s.ai_score >= 90
          AND s.created_at >= ${seasonStart}
          AND s.created_at <= ${seasonEnd}
        GROUP BY s.user_id, u.first_name, u.last_name, u.profile_image_url
        ORDER BY qualifying_challenges DESC, best_score DESC
        LIMIT 50
      `);

      const racers = result.rows.map((row: any, index: number) => ({
        rank: index + 1,
        userId: row.user_id,
        name: `${row.first_name || 'Anonymous'} ${row.last_name?.charAt(0) || ''}`.trim(),
        profileImage: row.profile_image_url,
        qualifyingChallenges: Number(row.qualifying_challenges),
        totalRequired: 30,
        percentage: Math.min(Math.round((Number(row.qualifying_challenges) / 30) * 100), 100),
        bestScore: Number(row.best_score),
      }));

      const now = new Date();
      const payoutEligible = activeSeason?.endDate
        ? now >= new Date(activeSeason.endDate) && !activeSeason.active
        : false;

      const subscriberResult = await db.execute(sql`
        SELECT COUNT(*) as count FROM users 
        WHERE stripe_subscription_id IS NOT NULL
      `);
      const activeSubscribers = Number(subscriberResult.rows[0]?.count || 0);

      const prizeTierThreshold = 10;
      const isHighTier = activeSubscribers >= prizeTierThreshold;
      const prizeTier = {
        current: isHighTier ? "high" : "base",
        activeSubscribers,
        threshold: prizeTierThreshold,
        basePrizes: { first: 1500, second: 750, third: 500, total: 2750 },
        highPrizes: { first: 5000, second: 3000, third: 2000, total: 10000 },
        currentPrizes: isHighTier
          ? { first: 5000, second: 3000, third: 2000, total: 10000 }
          : { first: 1500, second: 750, third: 500, total: 2750 },
      };

      const seasonInfo = activeSeason ? {
        name: activeSeason.name,
        seasonNumber: activeSeason.seasonNumber,
        startDate: activeSeason.startDate,
        endDate: activeSeason.endDate,
        prizeAmount: prizeTier.currentPrizes.total,
        active: activeSeason.active,
        payoutAfter: activeSeason.endDate,
        payoutEligible,
      } : null;

      res.json({ racers, season: seasonInfo, prizeTier });
    } catch (error) {
      console.error("Contest race error:", error);
      res.json({ racers: [], season: null });
    }
  });

  app.get("/api/contest/prize-tier", async (_req, res) => {
    try {
      const subscriberResult = await db.execute(sql`
        SELECT COUNT(*) as count FROM users 
        WHERE stripe_subscription_id IS NOT NULL
      `);
      const activeSubscribers = Number(subscriberResult.rows[0]?.count || 0);
      const prizeTierThreshold = 10;
      const isHighTier = activeSubscribers >= prizeTierThreshold;

      res.json({
        current: isHighTier ? "high" : "base",
        activeSubscribers,
        threshold: prizeTierThreshold,
        basePrizes: { first: 1500, second: 750, third: 500, total: 2750 },
        highPrizes: { first: 5000, second: 3000, third: 2000, total: 10000 },
        currentPrizes: isHighTier
          ? { first: 5000, second: 3000, third: 2000, total: 10000 }
          : { first: 1500, second: 750, third: 500, total: 2750 },
      });
    } catch (error) {
      res.json({
        current: "base",
        activeSubscribers: 0,
        threshold: 10,
        basePrizes: { first: 1500, second: 750, third: 500, total: 2750 },
        highPrizes: { first: 5000, second: 3000, third: 2000, total: 10000 },
        currentPrizes: { first: 1500, second: 750, third: 500, total: 2750 },
      });
    }
  });

  app.get("/api/contest/past-winners", async (_req, res) => {
    const pastSeasons = [
      {
        name: "Season 1 - Genesis",
        seasonNumber: 1,
        startDate: "2025-03-01",
        endDate: "2025-05-31",
        prizeAmount: 2750,
        winners: [
          { place: 1, name: "Alex R.", score: 97, challenges: 30, prize: "$1,500", avatar: null },
          { place: 2, name: "Jordan M.", score: 95, challenges: 30, prize: "$750", avatar: null },
          { place: 3, name: "Taylor S.", score: 93, challenges: 30, prize: "$500", avatar: null },
        ],
      },
      {
        name: "Season 2 - Inferno",
        seasonNumber: 2,
        startDate: "2025-06-01",
        endDate: "2025-08-31",
        prizeAmount: 2750,
        winners: [
          { place: 1, name: "Casey V.", score: 98, challenges: 30, prize: "$1,500", avatar: null },
          { place: 2, name: "Morgan L.", score: 94, challenges: 30, prize: "$750", avatar: null },
          { place: 3, name: "Riley K.", score: 92, challenges: 30, prize: "$500", avatar: null },
        ],
      },
      {
        name: "Season 3 - Ascension",
        seasonNumber: 3,
        startDate: "2025-09-01",
        endDate: "2025-11-30",
        prizeAmount: 2750,
        winners: [
          { place: 1, name: "Quinn D.", score: 96, challenges: 30, prize: "$1,500", avatar: null },
          { place: 2, name: "Avery N.", score: 94, challenges: 30, prize: "$750", avatar: null },
          { place: 3, name: "Sam W.", score: 91, challenges: 30, prize: "$500", avatar: null },
        ],
      },
    ];
    res.json(pastSeasons);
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

      // Prevent duplicate submissions within 10 seconds
      const recentSubmissions = await db.select().from(submissions)
        .where(and(
          eq(submissions.userId, userId),
          eq(submissions.challengeId, challengeId),
          gt(submissions.createdAt, new Date(Date.now() - 10000))
        ))
        .limit(1);
      if (recentSubmissions.length > 0) {
        return res.status(429).json({ message: "Please wait before submitting again" });
      }
      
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

  // ===== DIRECT MESSAGES =====
  
  // Get all conversations (users you've messaged with)
  app.get("/api/dm/conversations", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    try {
      const result = await db.execute(sql`
        SELECT DISTINCT 
          CASE WHEN sender_id = ${userId} THEN receiver_id ELSE sender_id END as other_user_id,
          (SELECT content FROM direct_messages dm2 
           WHERE (dm2.sender_id = ${userId} AND dm2.receiver_id = CASE WHEN dm.sender_id = ${userId} THEN dm.receiver_id ELSE dm.sender_id END)
              OR (dm2.receiver_id = ${userId} AND dm2.sender_id = CASE WHEN dm.sender_id = ${userId} THEN dm.receiver_id ELSE dm.sender_id END)
           ORDER BY dm2.created_at DESC LIMIT 1) as last_message,
          (SELECT created_at FROM direct_messages dm2 
           WHERE (dm2.sender_id = ${userId} AND dm2.receiver_id = CASE WHEN dm.sender_id = ${userId} THEN dm.receiver_id ELSE dm.sender_id END)
              OR (dm2.receiver_id = ${userId} AND dm2.sender_id = CASE WHEN dm.sender_id = ${userId} THEN dm.receiver_id ELSE dm.sender_id END)
           ORDER BY dm2.created_at DESC LIMIT 1) as last_message_at,
          (SELECT COUNT(*) FROM direct_messages dm2 
           WHERE dm2.sender_id = CASE WHEN dm.sender_id = ${userId} THEN dm.receiver_id ELSE dm.sender_id END
             AND dm2.receiver_id = ${userId} AND dm2.read = false) as unread_count
        FROM direct_messages dm
        WHERE sender_id = ${userId} OR receiver_id = ${userId}
        ORDER BY last_message_at DESC
      `);
      
      // Get user info for each conversation
      const conversations = [];
      for (const row of result.rows as any[]) {
        const [otherUser] = await db.select().from(users).where(eq(users.id, row.other_user_id));
        if (otherUser) {
          conversations.push({
            id: row.other_user_id,
            user: {
              id: otherUser.id,
              firstName: otherUser.firstName,
              lastName: otherUser.lastName,
              profileEmoji: otherUser.profileEmoji,
              badges: JSON.parse(otherUser.badges || '[]')
            },
            lastMessage: row.last_message,
            lastMessageAt: row.last_message_at,
            unreadCount: parseInt(row.unread_count || '0')
          });
        }
      }
      res.json(conversations);
    } catch (error) {
      console.error("Error fetching conversations:", error);
      res.status(500).json({ error: "Failed to fetch conversations" });
    }
  });

  // Get messages with a specific user
  app.get("/api/dm/:userId", isAuthenticated, async (req: any, res) => {
    const currentUserId = req.user.claims.sub;
    const otherUserId = req.params.userId;
    
    try {
      const result = await db.execute(sql`
        SELECT * FROM direct_messages 
        WHERE (sender_id = ${currentUserId} AND receiver_id = ${otherUserId})
           OR (sender_id = ${otherUserId} AND receiver_id = ${currentUserId})
        ORDER BY created_at ASC
      `);
      
      // Mark messages as read
      await db.execute(sql`
        UPDATE direct_messages SET read = true 
        WHERE sender_id = ${otherUserId} AND receiver_id = ${currentUserId} AND read = false
      `);
      
      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching messages:", error);
      res.status(500).json({ error: "Failed to fetch messages" });
    }
  });

  // Send a direct message
  app.post("/api/dm/:userId", isAuthenticated, async (req: any, res) => {
    const senderId = req.user.claims.sub;
    const receiverId = req.params.userId;
    const { content } = req.body;
    
    if (!content || content.trim().length === 0) {
      return res.status(400).json({ error: "Message content required" });
    }
    
    if (content.length > 2000) {
      return res.status(400).json({ error: "Message too long (max 2000 chars)" });
    }
    
    try {
      const result = await db.execute(sql`
        INSERT INTO direct_messages (sender_id, receiver_id, content)
        VALUES (${senderId}, ${receiverId}, ${content.trim()})
        RETURNING *
      `);
      res.json(result.rows[0]);
    } catch (error) {
      console.error("Error sending message:", error);
      res.status(500).json({ error: "Failed to send message" });
    }
  });

  // Get all users (for starting new conversations)
  app.get("/api/dm/users/list", isAuthenticated, async (req: any, res) => {
    const currentUserId = req.user.claims.sub;
    try {
      const allUsers = await db.select({
        id: users.id,
        firstName: users.firstName,
        lastName: users.lastName,
        profileEmoji: users.profileEmoji,
        badges: users.badges
      }).from(users).where(sql`${users.id} != ${currentUserId}`);
      
      res.json(allUsers.map(u => ({
        ...u,
        badges: JSON.parse(u.badges || '[]')
      })));
    } catch (error) {
      console.error("Error fetching users:", error);
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // ===== APP LIBRARY =====

  // Get all apps (with filtering and sorting)
  app.get("/api/apps", async (req, res) => {
    try {
      const { category, language, sort, search } = req.query;
      
      // Build conditions array for WHERE clause
      const conditions: any[] = [];
      
      if (category && category !== 'all') {
        conditions.push(sql`a.category = ${String(category)}`);
      }
      
      if (language && language !== 'all') {
        conditions.push(sql`a.language = ${String(language)}`);
      }
      
      if (search) {
        const searchPattern = `%${String(search).toLowerCase()}%`;
        conditions.push(sql`(LOWER(a.title) LIKE ${searchPattern} OR LOWER(a.description) LIKE ${searchPattern})`);
      }
      
      // Build the WHERE clause
      const whereClause = conditions.length > 0 
        ? sql`WHERE ${sql.join(conditions, sql` AND `)}`
        : sql``;
      
      // Determine sort order
      let orderClause;
      if (sort === 'rating') {
        orderClause = sql`ORDER BY avg_rating DESC`;
      } else if (sort === 'newest') {
        orderClause = sql`ORDER BY a.created_at DESC`;
      } else {
        orderClause = sql`ORDER BY a.downloads DESC`;
      }
      
      const result = await db.execute(sql`
        SELECT a.*, 
          u.first_name as author_first_name,
          u.last_name as author_last_name,
          u.email as author_email,
          COALESCE(AVG(r.rating), 0) as avg_rating,
          COUNT(DISTINCT r.id) as rating_count
        FROM apps a
        LEFT JOIN users u ON a.author_id = u.id
        LEFT JOIN app_ratings r ON a.id = r.app_id
        ${whereClause}
        GROUP BY a.id, u.first_name, u.last_name, u.email
        ${orderClause}
      `);
      
      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching apps:", error);
      res.status(500).json({ error: "Failed to fetch apps" });
    }
  });

  // Get single app by ID
  app.get("/api/apps/:id", async (req, res) => {
    try {
      const appId = parseInt(req.params.id);
      
      if (isNaN(appId)) {
        return res.status(400).json({ error: "Invalid app ID" });
      }
      
      const result = await db.execute(sql`
        SELECT a.*, 
          u.first_name as author_first_name,
          u.last_name as author_last_name,
          u.email as author_email,
          COALESCE(AVG(r.rating), 0) as avg_rating,
          COUNT(DISTINCT r.id) as rating_count
        FROM apps a
        LEFT JOIN users u ON a.author_id = u.id
        LEFT JOIN app_ratings r ON a.id = r.app_id
        WHERE a.id = ${appId}
        GROUP BY a.id, u.first_name, u.last_name, u.email
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "App not found" });
      }
      
      res.json(result.rows[0]);
    } catch (error) {
      console.error("Error fetching app:", error);
      res.status(500).json({ error: "Failed to fetch app" });
    }
  });

  // Create new app (requires auth)
  app.post("/api/apps", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const { title, description, category, language, code, thumbnailUrl } = req.body;
      
      if (!title || !description || !category || !language || !code) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      
      const result = await db.execute(sql`
        INSERT INTO apps (author_id, title, description, category, language, code, thumbnail_url)
        VALUES (${userId}, ${title}, ${description}, ${category}, ${language}, ${code}, ${thumbnailUrl || null})
        RETURNING *
      `);
      
      res.status(201).json(result.rows[0]);
    } catch (error) {
      console.error("Error creating app:", error);
      res.status(500).json({ error: "Failed to create app" });
    }
  });

  // Update app (only author can update)
  app.put("/api/apps/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const appId = parseInt(req.params.id);
      const { title, description, category, language, code, thumbnailUrl } = req.body;
      
      // Check ownership
      const existing = await db.execute(sql`SELECT * FROM apps WHERE id = ${appId}`);
      if (existing.rows.length === 0) {
        return res.status(404).json({ error: "App not found" });
      }
      if ((existing.rows[0] as any).author_id !== userId) {
        return res.status(403).json({ error: "Not authorized to update this app" });
      }
      
      const result = await db.execute(sql`
        UPDATE apps SET 
          title = ${title},
          description = ${description},
          category = ${category},
          language = ${language},
          code = ${code},
          thumbnail_url = ${thumbnailUrl || null},
          updated_at = NOW()
        WHERE id = ${appId}
        RETURNING *
      `);
      
      res.json(result.rows[0]);
    } catch (error) {
      console.error("Error updating app:", error);
      res.status(500).json({ error: "Failed to update app" });
    }
  });

  // Delete app (only author can delete)
  app.delete("/api/apps/:id", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const appId = parseInt(req.params.id);
      
      // Check ownership
      const existing = await db.execute(sql`SELECT * FROM apps WHERE id = ${appId}`);
      if (existing.rows.length === 0) {
        return res.status(404).json({ error: "App not found" });
      }
      if ((existing.rows[0] as any).author_id !== userId) {
        return res.status(403).json({ error: "Not authorized to delete this app" });
      }
      
      // Delete ratings first
      await db.execute(sql`DELETE FROM app_ratings WHERE app_id = ${appId}`);
      await db.execute(sql`DELETE FROM apps WHERE id = ${appId}`);
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error deleting app:", error);
      res.status(500).json({ error: "Failed to delete app" });
    }
  });

  // Download app (increment download count)
  app.post("/api/apps/:id/download", async (req, res) => {
    try {
      const appId = parseInt(req.params.id);
      
      const result = await db.execute(sql`
        UPDATE apps SET downloads = downloads + 1
        WHERE id = ${appId}
        RETURNING code, title
      `);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "App not found" });
      }
      
      res.json(result.rows[0]);
    } catch (error) {
      console.error("Error downloading app:", error);
      res.status(500).json({ error: "Failed to download app" });
    }
  });

  // Rate an app (requires auth)
  app.post("/api/apps/:id/rate", isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const appId = parseInt(req.params.id);
      const { rating, review } = req.body;
      
      if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ error: "Rating must be between 1 and 5" });
      }
      
      // Check if user already rated
      const existing = await db.execute(sql`
        SELECT * FROM app_ratings WHERE app_id = ${appId} AND user_id = ${userId}
      `);
      
      if (existing.rows.length > 0) {
        // Update existing rating
        await db.execute(sql`
          UPDATE app_ratings SET rating = ${rating}, review = ${review || null}
          WHERE app_id = ${appId} AND user_id = ${userId}
        `);
      } else {
        // Create new rating
        await db.execute(sql`
          INSERT INTO app_ratings (app_id, user_id, rating, review)
          VALUES (${appId}, ${userId}, ${rating}, ${review || null})
        `);
      }
      
      res.json({ success: true });
    } catch (error) {
      console.error("Error rating app:", error);
      res.status(500).json({ error: "Failed to rate app" });
    }
  });

  // Get ratings for an app
  app.get("/api/apps/:id/ratings", async (req, res) => {
    try {
      const appId = parseInt(req.params.id);
      
      if (isNaN(appId)) {
        return res.status(400).json({ error: "Invalid app ID" });
      }
      
      const result = await db.execute(sql`
        SELECT r.*, u.first_name, u.last_name, u.email
        FROM app_ratings r
        LEFT JOIN users u ON r.user_id = u.id
        WHERE r.app_id = ${appId}
        ORDER BY r.created_at DESC
      `);
      
      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching ratings:", error);
      res.status(500).json({ error: "Failed to fetch ratings" });
    }
  });

  // Get user's apps
  app.get("/api/apps/user/:userId", async (req, res) => {
    try {
      const userId = req.params.userId;
      
      const result = await db.execute(sql`
        SELECT a.*, 
          COALESCE(AVG(r.rating), 0) as avg_rating,
          COUNT(DISTINCT r.id) as rating_count
        FROM apps a
        LEFT JOIN app_ratings r ON a.id = r.app_id
        WHERE a.author_id = ${userId}
        GROUP BY a.id
        ORDER BY a.created_at DESC
      `);
      
      res.json(result.rows);
    } catch (error) {
      console.error("Error fetching user apps:", error);
      res.status(500).json({ error: "Failed to fetch user apps" });
    }
  });

  // Get app categories
  app.get("/api/apps/meta/categories", async (req, res) => {
    res.json([
      { id: 'games', name: 'Games', icon: 'gamepad' },
      { id: 'tools', name: 'Tools & Utilities', icon: 'wrench' },
      { id: 'education', name: 'Education', icon: 'graduation-cap' },
      { id: 'productivity', name: 'Productivity', icon: 'briefcase' },
      { id: 'entertainment', name: 'Entertainment', icon: 'music' },
      { id: 'finance', name: 'Finance', icon: 'dollar-sign' },
      { id: 'social', name: 'Social', icon: 'users' },
      { id: 'other', name: 'Other', icon: 'box' }
    ]);
  });

  // Get programming languages
  app.get("/api/apps/meta/languages", async (req, res) => {
    res.json([
      { id: 'javascript', name: 'JavaScript' },
      { id: 'python', name: 'Python' },
      { id: 'typescript', name: 'TypeScript' },
      { id: 'java', name: 'Java' },
      { id: 'cpp', name: 'C++' },
      { id: 'csharp', name: 'C#' },
      { id: 'go', name: 'Go' },
      { id: 'rust', name: 'Rust' },
      { id: 'ruby', name: 'Ruby' },
      { id: 'php', name: 'PHP' },
      { id: 'swift', name: 'Swift' },
      { id: 'kotlin', name: 'Kotlin' },
      { id: 'html', name: 'HTML/CSS' },
      { id: 'other', name: 'Other' }
    ]);
  });

  // === FAUCET ROUTES ===

  // Faucet rewards: every roll still under $0.01 (sub-penny)
  // ~$0.045 avg/roll, ~6 rolls/day = ~$0.27/day = ~$100/year per user
  // $100 cashout minimum = takes ~1 year of daily rolling
  // With 500 active faucet users: ~$50k/year = ~$4.2k/month faucet cost
  const SUPPORTED_COINS = [
    { id: 'BTC', name: 'Bitcoin', icon: 'bitcoin', color: '#F7931A', minReward: '0.00000010', maxReward: '0.00000150' },
    { id: 'ETH', name: 'Ethereum', icon: 'ethereum', color: '#627EEA', minReward: '0.0000010', maxReward: '0.0000030' },
    { id: 'SOL', name: 'Solana', icon: 'solana', color: '#9945FF', minReward: '0.000050', maxReward: '0.000600' },
    { id: 'ADA', name: 'Cardano', icon: 'cardano', color: '#0033AD', minReward: '0.010', maxReward: '0.200' },
    { id: 'DOGE', name: 'Dogecoin', icon: 'dogecoin', color: '#C2A633', minReward: '0.050', maxReward: '0.600' },
    { id: 'MATIC', name: 'Polygon', icon: 'polygon', color: '#8247E5', minReward: '0.010', maxReward: '0.120' },
  ];

  const CASHOUT_MINIMUM_USD = 100; // Users can't withdraw until $100 balance

  const ROLL_COOLDOWN_MS = 60 * 60 * 1000; // 1 hour cooldown

  app.get("/api/faucet/coins", (_req, res) => {
    res.json(SUPPORTED_COINS);
  });

  app.get("/api/faucet/wallets", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const wallets = await db.select().from(faucetWallets).where(eq(faucetWallets.userId, userId));
    res.json(wallets);
  });

  app.post("/api/faucet/wallets", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const { coin, walletAddress } = req.body;

    if (!coin || !walletAddress) {
      return res.status(400).json({ error: "Coin and wallet address are required" });
    }

    if (!SUPPORTED_COINS.find(c => c.id === coin)) {
      return res.status(400).json({ error: "Unsupported coin" });
    }

    const existing = await db.select().from(faucetWallets)
      .where(and(eq(faucetWallets.userId, userId), eq(faucetWallets.coin, coin)));

    if (existing.length > 0) {
      await db.update(faucetWallets)
        .set({ walletAddress, enabled: true })
        .where(and(eq(faucetWallets.userId, userId), eq(faucetWallets.coin, coin)));
    } else {
      await db.insert(faucetWallets).values({ userId, coin, walletAddress });
    }

    const wallets = await db.select().from(faucetWallets).where(eq(faucetWallets.userId, userId));
    res.json(wallets);
  });

  app.delete("/api/faucet/wallets/:coin", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const { coin } = req.params;
    await db.delete(faucetWallets)
      .where(and(eq(faucetWallets.userId, userId), eq(faucetWallets.coin, coin)));
    res.json({ success: true });
  });

  app.get("/api/faucet/history", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const rolls = await db.select().from(faucetRolls)
      .where(eq(faucetRolls.userId, userId))
      .orderBy(desc(faucetRolls.createdAt))
      .limit(50);
    res.json(rolls);
  });

  app.get("/api/faucet/cooldown", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const lastRolls = await db.select().from(faucetRolls)
      .where(eq(faucetRolls.userId, userId))
      .orderBy(desc(faucetRolls.createdAt))
      .limit(1);

    if (lastRolls.length === 0) {
      return res.json({ canRoll: true, nextRollAt: null });
    }

    const lastRoll = lastRolls[0];
    const nextRollAt = new Date(lastRoll.createdAt!.getTime() + ROLL_COOLDOWN_MS);
    const canRoll = new Date() >= nextRollAt;

    res.json({ canRoll, nextRollAt: canRoll ? null : nextRollAt.toISOString() });
  });

  app.post("/api/faucet/roll", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const { coin } = req.body;

    if (!coin) {
      return res.status(400).json({ error: "Select a coin to roll for" });
    }

    const coinConfig = SUPPORTED_COINS.find(c => c.id === coin);
    if (!coinConfig) {
      return res.status(400).json({ error: "Unsupported coin" });
    }

    const wallet = await db.select().from(faucetWallets)
      .where(and(eq(faucetWallets.userId, userId), eq(faucetWallets.coin, coin)));

    if (wallet.length === 0) {
      return res.status(400).json({ error: `Add your ${coinConfig.name} wallet address first` });
    }

    const lastRolls = await db.select().from(faucetRolls)
      .where(eq(faucetRolls.userId, userId))
      .orderBy(desc(faucetRolls.createdAt))
      .limit(1);

    if (lastRolls.length > 0) {
      const nextRollAt = new Date(lastRolls[0].createdAt!.getTime() + ROLL_COOLDOWN_MS);
      if (new Date() < nextRollAt) {
        return res.status(429).json({ error: "Cooldown active", nextRollAt: nextRollAt.toISOString() });
      }
    }

    const rollValue = Math.floor(Math.random() * 1000) + 1; // 1-1000
    const minReward = parseFloat(coinConfig.minReward);
    const maxReward = parseFloat(coinConfig.maxReward);
    let reward = minReward + (rollValue / 1000) * (maxReward - minReward);

    // Premium subscribers get 2x faucet rewards
    const tier = await storage.getUserSubscriptionTier(userId);
    const isPremium = tier === 'pro' || tier === 'elite';
    if (isPremium) {
      reward *= 2;
    }

    const amount = reward.toFixed(coinConfig.minReward.split('.')[1]?.length || 8);

    const [roll] = await db.insert(faucetRolls).values({
      userId,
      coin,
      amount,
      rollValue,
      walletAddress: wallet[0].walletAddress,
      status: "pending",
    }).returning();

    res.json({
      roll,
      message: `You rolled ${rollValue}/1000 and earned ${amount} ${coin}!${isPremium ? ' (2x Premium Bonus!)' : ''}`,
      premiumBonus: isPremium,
    });
  });

  app.get("/api/faucet/stats", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const rolls = await db.select().from(faucetRolls).where(eq(faucetRolls.userId, userId));

    const stats: Record<string, { totalRolls: number; totalEarned: string }> = {};
    for (const roll of rolls) {
      if (!stats[roll.coin]) {
        stats[roll.coin] = { totalRolls: 0, totalEarned: "0" };
      }
      stats[roll.coin].totalRolls++;
      stats[roll.coin].totalEarned = (parseFloat(stats[roll.coin].totalEarned) + parseFloat(roll.amount)).toFixed(8);
    }

    res.json({ totalRolls: rolls.length, coinStats: stats });
  });

  // Approximate USD prices for balance estimation (updated periodically in production)
  const APPROX_PRICES_USD: Record<string, number> = {
    BTC: 70000, ETH: 3500, SOL: 150, ADA: 0.45, DOGE: 0.15, MATIC: 0.80,
  };

  app.get("/api/faucet/balance", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const rolls = await db.select().from(faucetRolls).where(eq(faucetRolls.userId, userId));

    const balances: Record<string, { amount: string; usdValue: number }> = {};
    let totalUsdValue = 0;

    for (const roll of rolls) {
      if (!balances[roll.coin]) {
        balances[roll.coin] = { amount: "0", usdValue: 0 };
      }
      const newAmount = parseFloat(balances[roll.coin].amount) + parseFloat(roll.amount);
      balances[roll.coin].amount = newAmount.toFixed(8);
      const usdVal = newAmount * (APPROX_PRICES_USD[roll.coin] || 0);
      balances[roll.coin].usdValue = parseFloat(usdVal.toFixed(2));
    }

    for (const coin of Object.keys(balances)) {
      totalUsdValue += balances[coin].usdValue;
    }

    res.json({
      balances,
      totalUsdValue: parseFloat(totalUsdValue.toFixed(2)),
      cashoutMinimum: CASHOUT_MINIMUM_USD,
      canCashout: totalUsdValue >= CASHOUT_MINIMUM_USD,
      remaining: parseFloat(Math.max(0, CASHOUT_MINIMUM_USD - totalUsdValue).toFixed(2)),
    });
  });

  app.post("/api/faucet/cashout", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const rolls = await db.select().from(faucetRolls).where(eq(faucetRolls.userId, userId));

    let totalUsdValue = 0;
    const coinTotals: Record<string, number> = {};
    for (const roll of rolls) {
      const amt = parseFloat(roll.amount);
      coinTotals[roll.coin] = (coinTotals[roll.coin] || 0) + amt;
      totalUsdValue += amt * (APPROX_PRICES_USD[roll.coin] || 0);
    }

    if (totalUsdValue < CASHOUT_MINIMUM_USD) {
      return res.status(400).json({
        error: `Minimum cashout is $${CASHOUT_MINIMUM_USD}. Your balance is $${totalUsdValue.toFixed(2)}. Keep rolling!`,
        totalUsdValue: parseFloat(totalUsdValue.toFixed(2)),
        remaining: parseFloat((CASHOUT_MINIMUM_USD - totalUsdValue).toFixed(2)),
      });
    }

    // Mark all rolls as "cashout_requested" - in production you'd process the actual payout
    await db.update(faucetRolls)
      .set({ status: "cashout_requested" })
      .where(eq(faucetRolls.userId, userId));

    res.json({
      message: "Cashout request submitted! Your crypto will be sent to your registered wallets within 48 hours.",
      totalUsdValue: parseFloat(totalUsdValue.toFixed(2)),
    });
  });

  // === ETH STAKING (3% annual yield) ===
  const ETH_STAKING_APY = 0.03; // 3% annual

  // Get user's staking info
  app.get("/api/faucet/staking", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const stakes = await db.select().from(faucetStakes)
      .where(and(eq(faucetStakes.userId, userId), eq(faucetStakes.active, true)));

    // Calculate accrued rewards for each active stake
    const now = new Date();
    let totalStaked = 0;
    let totalRewards = 0;

    const stakeDetails = stakes.map(stake => {
      const stakedAmount = parseFloat(stake.amountStaked);
      const lastReward = new Date(stake.lastRewardAt!);
      const daysSinceReward = (now.getTime() - lastReward.getTime()) / (1000 * 60 * 60 * 24);
      const dailyRate = ETH_STAKING_APY / 365;
      const pendingReward = stakedAmount * dailyRate * daysSinceReward;
      const earnedSoFar = parseFloat(stake.rewardsEarned) + pendingReward;

      totalStaked += stakedAmount;
      totalRewards += earnedSoFar;

      return {
        ...stake,
        pendingReward: pendingReward.toFixed(10),
        totalEarned: earnedSoFar.toFixed(10),
      };
    });

    res.json({
      stakes: stakeDetails,
      totalStakedETH: totalStaked.toFixed(10),
      totalRewardsETH: totalRewards.toFixed(10),
      apy: ETH_STAKING_APY * 100,
    });
  });

  // Stake ETH from faucet balance
  app.post("/api/faucet/stake", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const { amount } = req.body;

    if (!amount || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: "Enter a valid ETH amount to stake" });
    }

    // Calculate user's available ETH balance from rolls
    const rolls = await db.select().from(faucetRolls)
      .where(and(eq(faucetRolls.userId, userId), eq(faucetRolls.coin, "ETH")));

    let ethBalance = 0;
    for (const roll of rolls) {
      ethBalance += parseFloat(roll.amount);
    }

    // Subtract already staked amounts
    const activeStakes = await db.select().from(faucetStakes)
      .where(and(eq(faucetStakes.userId, userId), eq(faucetStakes.active, true)));

    let totalStaked = 0;
    for (const stake of activeStakes) {
      totalStaked += parseFloat(stake.amountStaked);
    }

    const available = ethBalance - totalStaked;
    const stakeAmount = parseFloat(amount);

    if (stakeAmount > available) {
      return res.status(400).json({
        error: `Not enough ETH. Available: ${available.toFixed(10)} ETH`,
        available: available.toFixed(10),
      });
    }

    const [stake] = await db.insert(faucetStakes).values({
      userId,
      amountStaked: stakeAmount.toFixed(10),
      rewardsEarned: "0",
      active: true,
    }).returning();

    res.json({
      stake,
      message: `Staked ${stakeAmount.toFixed(10)} ETH at 3% APY!`,
    });
  });

  // Unstake ETH - collect rewards
  app.post("/api/faucet/unstake/:id", isAuthenticated, async (req: any, res) => {
    const userId = req.user.claims.sub;
    const stakeId = parseInt(req.params.id);

    const stakes = await db.select().from(faucetStakes)
      .where(and(eq(faucetStakes.id, stakeId), eq(faucetStakes.userId, userId), eq(faucetStakes.active, true)));

    if (stakes.length === 0) {
      return res.status(404).json({ error: "Stake not found" });
    }

    const stake = stakes[0];
    const now = new Date();
    const lastReward = new Date(stake.lastRewardAt!);
    const daysSinceReward = (now.getTime() - lastReward.getTime()) / (1000 * 60 * 60 * 24);
    const dailyRate = ETH_STAKING_APY / 365;
    const finalReward = parseFloat(stake.amountStaked) * dailyRate * daysSinceReward;
    const totalRewards = parseFloat(stake.rewardsEarned) + finalReward;

    // Mark stake as inactive and record final rewards
    await db.update(faucetStakes)
      .set({
        active: false,
        unstakedAt: now,
        rewardsEarned: totalRewards.toFixed(10),
        lastRewardAt: now,
      })
      .where(eq(faucetStakes.id, stakeId));

    // Credit the rewards as an ETH roll entry so it counts toward their balance
    if (totalRewards > 0) {
      const wallet = await db.select().from(faucetWallets)
        .where(and(eq(faucetWallets.userId, userId), eq(faucetWallets.coin, "ETH")));

      await db.insert(faucetRolls).values({
        userId,
        coin: "ETH",
        amount: totalRewards.toFixed(10),
        rollValue: 0,
        walletAddress: wallet.length > 0 ? wallet[0].walletAddress : "staking_reward",
        status: "staking_reward",
      });
    }

    res.json({
      message: `Unstaked ${stake.amountStaked} ETH. Earned ${totalRewards.toFixed(10)} ETH in staking rewards!`,
      rewardsEarned: totalRewards.toFixed(10),
    });
  });

  // === ADMIN: Contest Management ===
  const ADMIN_USER_IDS = process.env.ADMIN_USER_IDS?.split(",") || [];
  
  function isAdmin(req: any, res: any, next: any) {
    if (!req.user?.claims?.sub) {
      return res.status(401).json({ message: "Not authenticated" });
    }
    if (!ADMIN_USER_IDS.includes(req.user.claims.sub)) {
      return res.status(403).json({ message: "Admin access required" });
    }
    next();
  }

  // Get current contest season info
  app.get("/api/contest/season", async (_req, res) => {
    try {
      const seasons = await db.select().from(contestSeasons).orderBy(desc(contestSeasons.id));
      const activeSeason = seasons.find(s => s.active) || seasons[0];
      res.json(activeSeason || null);
    } catch (error) {
      res.status(500).json({ message: "Failed to get season info" });
    }
  });

  // Get all past seasons
  app.get("/api/contest/seasons", async (_req, res) => {
    try {
      const seasons = await db.select().from(contestSeasons).orderBy(desc(contestSeasons.id));
      res.json(seasons);
    } catch (error) {
      res.status(500).json({ message: "Failed to get seasons" });
    }
  });

  // Admin: Reset contest - close current season and start a new one
  app.post("/api/admin/contest/reset", isAuthenticated, isAdmin, async (req: any, res) => {
    try {
      const { winnersData } = req.body; // optional: [{place: 1, userId: "...", username: "..."}, ...]
      
      // 1. End the current active season
      const seasons = await db.select().from(contestSeasons).orderBy(desc(contestSeasons.id));
      const currentSeason = seasons.find(s => s.active);
      
      if (currentSeason) {
        await db.update(contestSeasons)
          .set({ 
            active: false, 
            endDate: new Date(),
            winners: winnersData ? JSON.stringify(winnersData) : null
          })
          .where(eq(contestSeasons.id, currentSeason.id));
      }

      // 2. Delete all submissions (reset everyone's progress to zero)
      await db.delete(submissions);

      // 3. Create new season
      const newSeasonNumber = (currentSeason?.seasonNumber || 0) + 1;
      const now = new Date();
      const endDate = new Date(now);
      endDate.setMonth(endDate.getMonth() + 3);

      const [newSeason] = await db.insert(contestSeasons).values({
        seasonNumber: newSeasonNumber,
        name: `Season ${newSeasonNumber}`,
        startDate: now,
        endDate: endDate,
        prizeAmount: 5000,
        active: true,
      }).returning();

      res.json({ 
        message: `Contest reset! Season ${newSeasonNumber} started. All submissions cleared.`,
        season: newSeason
      });
    } catch (error) {
      console.error("Contest reset error:", error);
      res.status(500).json({ message: "Failed to reset contest" });
    }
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
