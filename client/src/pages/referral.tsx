import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Crown, Users, Trophy, Copy, Share2, Zap, GraduationCap, Rocket, DollarSign, Target, Medal, TrendingUp, Percent, Gift, Star } from "lucide-react";
import { Link } from "wouter";
import { Progress } from "@/components/ui/progress";
import { motion } from "framer-motion";
import { useState } from "react";

export default function Referral() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  type PrizeTierData = {
    current: "base" | "high";
    activeSubscribers: number;
    threshold: number;
    currentPrizes: { first: number; second: number; third: number; total: number };
  };
  const { data: prizeTier } = useQuery<PrizeTierData>({ queryKey: ["/api/contest/prize-tier"] });

  const { data: referralData } = useQuery<{ 
    referralCode: string; 
    referralCount: number; 
    referralCredits: number;
  }>({
    queryKey: ['/api/user/referral'],
  });

  const { data: revenueData } = useQuery<{
    totalRevenue: number;
    prizeGoal: number;
    progress: number;
    isContestActive: boolean;
  }>({
    queryKey: ['/api/stats/revenue'],
  });

  const generateCode = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/user/referral/generate');
      return response.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/user/referral'] });
      toast({ title: "Referral code generated!", description: "Share it with your friends." });
    },
    onError: (error: any) => {
      console.error("Failed to generate referral code:", error);
      toast({ 
        title: "Error", 
        description: "Failed to generate referral code. Please try again.",
        variant: "destructive"
      });
    }
  });

  const referralLink = referralData?.referralCode 
    ? `${window.location.origin}?ref=${referralData.referralCode}`
    : null;

  const copyLink = () => {
    if (referralLink) {
      navigator.clipboard.writeText(referralLink);
      setCopied(true);
      toast({ title: "Copied!", description: "Referral link copied to clipboard" });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const shareLink = async () => {
    if (referralLink && navigator.share) {
      try {
        await navigator.share({
          title: "Join Crucible - Code with the Elite",
          text: "Who needs college when you got Crucible? Join me and prove your coding skills with the real ones.",
          url: referralLink
        });
      } catch (e) {
        copyLink();
      }
    } else {
      copyLink();
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-4xl">
        {/* Hero */}
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Badge className="mb-4 bg-amber-500/10 text-amber-500 border-amber-500/20">
            <Users className="w-3 h-3 mr-1" /> Referral Program
          </Badge>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Bring the <span className="text-primary">Real Ones</span> In
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Who needs college when you got Crucible? Invite your friends to code with the elite and earn rewards.
          </p>
        </motion.div>

        {/* Value Props */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card className="p-6 bg-card border-white/10 text-center h-full">
              <GraduationCap className="w-10 h-10 text-primary mx-auto mb-4" />
              <h3 className="font-bold text-lg mb-2">Skip the Degree</h3>
              <p className="text-sm text-muted-foreground">
                Real skills beat paper credentials. Prove your worth in the Crucible.
              </p>
            </Card>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
          >
            <Card className="p-6 bg-card border-white/10 text-center h-full">
              <Crown className="w-10 h-10 text-amber-500 mx-auto mb-4" />
              <h3 className="font-bold text-lg mb-2">Join the Elite</h3>
              <p className="text-sm text-muted-foreground">
                Code with the billionaires. Pass these tests and prove you belong.
              </p>
            </Card>
          </motion.div>
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <Card className="p-6 bg-card border-white/10 text-center h-full">
              <Rocket className="w-10 h-10 text-accent mx-auto mb-4" />
              <h3 className="font-bold text-lg mb-2">Get Rewarded</h3>
              <p className="text-sm text-muted-foreground">
                Earn free Pro months for every friend who joins and subscribes.
              </p>
            </Card>
          </motion.div>
        </div>

        {/* Referral Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
        >
          <Card className="p-8 bg-gradient-to-br from-primary/10 to-amber-500/5 border-primary/20">
            <div className="text-center mb-8">
              <h2 className="text-2xl font-display font-bold mb-2">Your Referral Link</h2>
              <p className="text-muted-foreground">
                Share this link and earn 1 month FREE Pro for every friend who subscribes
              </p>
            </div>

            {referralData?.referralCode ? (
              <div className="space-y-6">
                <div className="flex gap-2">
                  <Input 
                    value={referralLink || ""} 
                    readOnly 
                    className="font-mono text-sm bg-background/50"
                    data-testid="input-referral-link"
                  />
                  <Button onClick={copyLink} variant="outline" data-testid="button-copy-link">
                    <Copy className="w-4 h-4" />
                  </Button>
                  <Button onClick={shareLink} className="bg-primary hover:bg-primary/90" data-testid="button-share-link">
                    <Share2 className="w-4 h-4 mr-2" /> Share
                  </Button>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-background/50 rounded-xl p-6 text-center">
                    <div className="text-4xl font-display font-bold text-primary mb-1">
                      {referralData.referralCount || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Friends Invited</div>
                  </div>
                  <div className="bg-background/50 rounded-xl p-6 text-center">
                    <div className="text-4xl font-display font-bold text-amber-500 mb-1">
                      {referralData.referralCredits || 0}
                    </div>
                    <div className="text-sm text-muted-foreground">Free Months Earned</div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="text-center">
                <Button 
                  onClick={() => generateCode.mutate()}
                  disabled={generateCode.isPending}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-lg font-bold"
                  data-testid="button-generate-code"
                >
                  <Zap className="w-5 h-5 mr-2" /> Generate My Referral Code
                </Button>
              </div>
            )}
          </Card>
        </motion.div>

        {/* View Leaderboard Link */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.45 }}
          className="mt-8 text-center"
        >
          <Link href="/referral/leaderboard">
            <Button variant="outline" data-testid="button-view-leaderboard">
              <Medal className="w-4 h-4 mr-2" /> View Ambassador Leaderboard
            </Button>
          </Link>
        </motion.div>

        {/* How it Works */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="mt-12"
        >
          <h3 className="text-xl font-bold text-center mb-8">How It Works</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { step: "1", title: "Share Your Link", desc: "Send your unique referral link to friends who want to level up their coding" },
              { step: "2", title: "They Join & Subscribe", desc: "When they sign up and get Pro or Elite, you both win" },
              { step: "3", title: "You Get Free Pro", desc: "Earn 1 month of free Pro for every friend who subscribes" }
            ].map((item, i) => (
              <div key={i} className="text-center">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary font-bold text-xl flex items-center justify-center mx-auto mb-4">
                  {item.step}
                </div>
                <h4 className="font-bold mb-2">{item.title}</h4>
                <p className="text-sm text-muted-foreground">{item.desc}</p>
              </div>
            ))}
          </div>
        </motion.div>

        {/* Affiliate Program Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.52 }}
          className="mt-12"
          id="affiliate"
        >
          <div className="text-center mb-8">
            <Badge className="mb-4 bg-green-500/10 text-green-500 border-green-500/20">
              <TrendingUp className="w-3 h-3 mr-1" /> Affiliate Program
            </Badge>
            <h2 className="text-3xl font-display font-bold mb-3">
              Earn While You <span className="text-green-500">Share</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Turn your network into income. Earn commissions for every subscriber you bring to Crucible.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <Card className="p-6 text-center border-white/10">
              <div className="w-12 h-12 rounded-full bg-green-500/10 flex items-center justify-center mx-auto mb-4">
                <Percent className="w-6 h-6 text-green-500" />
              </div>
              <h3 className="font-bold text-lg mb-1">20% Commission</h3>
              <p className="text-sm text-muted-foreground">
                Earn 20% recurring commission on every subscriber you refer. Pro referral = $3.80/mo. Elite = $7.80/mo.
              </p>
            </Card>
            <Card className="p-6 text-center border-white/10">
              <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center mx-auto mb-4">
                <Gift className="w-6 h-6 text-amber-500" />
              </div>
              <h3 className="font-bold text-lg mb-1">Free Pro Months</h3>
              <p className="text-sm text-muted-foreground">
                Get 1 month of free Pro for every friend who subscribes. Stack unlimited free months.
              </p>
            </Card>
            <Card className="p-6 text-center border-white/10">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
                <Star className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-bold text-lg mb-1">Lifetime Tracking</h3>
              <p className="text-sm text-muted-foreground">
                Your referrals are tracked forever. As long as they stay subscribed, you keep earning.
              </p>
            </Card>
          </div>

          <Card className="p-6 bg-gradient-to-br from-green-500/5 to-emerald-500/5 border-green-500/20">
            <h3 className="font-bold text-lg mb-4 text-center">Affiliate Tiers</h3>
            <div className="space-y-3">
              {[
                { tier: "Starter", referrals: "1-4", commission: "20%", perks: "Free Pro months + commission payouts" },
                { tier: "Ambassador", referrals: "5-19", commission: "25%", perks: "Higher commission + priority support + badge" },
                { tier: "Partner", referrals: "20+", commission: "30%", perks: "Top commission + custom landing page + direct contact" },
              ].map((t) => (
                <div key={t.tier} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-background/50 rounded-md p-4">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className={
                      t.tier === "Partner" ? "border-amber-500 text-amber-500" :
                      t.tier === "Ambassador" ? "border-primary text-primary" :
                      "border-green-500 text-green-500"
                    }>
                      {t.tier}
                    </Badge>
                    <span className="text-sm font-medium">{t.referrals} referrals</span>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-sm font-bold text-green-500">{t.commission} commission</span>
                    <span className="text-xs text-muted-foreground hidden sm:inline">{t.perks}</span>
                  </div>
                </div>
              ))}
            </div>
            <p className="text-xs text-muted-foreground text-center mt-4">
              Want to join the affiliate program? Use the "Affiliate / Partnership" category in our <a href="/#suggestions" className="text-primary hover:underline">suggestion form</a> or email <a href="mailto:support@crucible.info" className="text-primary hover:underline">support@crucible.info</a>.
            </p>
          </Card>
        </motion.div>

        {/* Prize Fund Tracker */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.55 }}
          className="mt-12"
        >
          <Card className="p-8 bg-gradient-to-br from-green-500/10 to-emerald-500/5 border-green-500/30">
            <div className="flex items-center justify-center gap-2 mb-4">
              <DollarSign className="w-6 h-6 text-green-500" />
              <h3 className="text-2xl font-display font-bold">Prize Fund Progress</h3>
            </div>
            <p className="text-center text-muted-foreground mb-6">
              The $5,000 cash prize will be awarded once the community reaches this goal
            </p>
            
            <div className="max-w-md mx-auto">
              <div className="flex justify-between text-sm mb-2">
                <span className="text-muted-foreground">Current Revenue</span>
                <span className="font-bold text-green-500">${revenueData?.totalRevenue?.toLocaleString() || 0}</span>
              </div>
              <Progress 
                value={revenueData?.progress || 0} 
                className="h-4 bg-background/50"
              />
              <div className="flex justify-between text-sm mt-2">
                <span className="text-muted-foreground">{revenueData?.progress || 0}% Complete</span>
                <span className="font-bold text-foreground">Goal: ${revenueData?.prizeGoal?.toLocaleString() || 5000}</span>
              </div>
            </div>

            {revenueData?.isContestActive ? (
              <div className="mt-6 text-center">
                <Badge className="bg-green-500 text-white px-4 py-2 text-lg">
                  <Target className="w-4 h-4 mr-2" /> Contest is LIVE!
                </Badge>
                <p className="text-green-400 mt-2 font-semibold">
                  The $5,000 prize is ready to be claimed!
                </p>
              </div>
            ) : (
              <div className="mt-6 text-center">
                <Badge variant="outline" className="border-amber-500/50 text-amber-500 px-4 py-2">
                  <Zap className="w-4 h-4 mr-2" /> Building the Prize Pool
                </Badge>
                <p className="text-muted-foreground mt-2 text-sm">
                  Subscribe to Pro or Elite to help unlock the $5,000 prize!
                </p>
              </div>
            )}
          </Card>
        </motion.div>

        {/* Contest Banner */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.6 }}
          className="mt-8 bg-gradient-to-br from-primary/20 via-amber-500/10 to-primary/5 border border-primary/30 rounded-2xl p-8 text-center"
        >
          <Badge className="mb-4 bg-primary text-primary-foreground">
            <Zap className="w-3 h-3 mr-1" /> Grand Prize Contest
          </Badge>
          <h3 className="text-3xl font-display font-bold mb-4">
            Complete All Challenges. <span className="text-primary">Win Big.</span>
          </h3>
          <p className="text-muted-foreground max-w-2xl mx-auto mb-6">
            The first 3 to complete ALL 30 challenges with 90%+ scores win cash prizes every season.
            1st place wins ${(prizeTier?.currentPrizes.first || 1500).toLocaleString()}. Who needs college when you got Crucible?
          </p>
          <div className="flex flex-wrap justify-center gap-4">
            <div className="bg-background/50 rounded-lg px-6 py-3">
              <div className="text-2xl font-bold text-primary">30</div>
              <div className="text-xs text-muted-foreground">Challenges</div>
            </div>
            <div className="bg-background/50 rounded-lg px-6 py-3">
              <div className="text-2xl font-bold text-amber-500">90%</div>
              <div className="text-xs text-muted-foreground">Min Score</div>
            </div>
            <div className="bg-background/50 rounded-lg px-6 py-3">
              <div className="text-2xl font-bold text-green-500">${((prizeTier?.currentPrizes.first || 1500) / 1000).toFixed(1)}K</div>
              <div className="text-xs text-muted-foreground">Cash Prize</div>
            </div>
          </div>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Badge variant="outline" className="bg-amber-500/10 text-amber-500 border-amber-500/30 px-4 py-2">
              <Crown className="w-4 h-4 mr-2" /> 1st: ${(prizeTier?.currentPrizes.first || 1500).toLocaleString()}
            </Badge>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 px-4 py-2">
              2nd: ${(prizeTier?.currentPrizes.second || 750).toLocaleString()}
            </Badge>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 px-4 py-2">
              3rd: ${(prizeTier?.currentPrizes.third || 500).toLocaleString()}
            </Badge>
          </div>
        </motion.div>

        {/* CTA */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.7 }}
          className="mt-12 text-center bg-card/50 border border-white/10 rounded-2xl p-8"
        >
          <Trophy className="w-12 h-12 text-amber-500 mx-auto mb-4" />
          <h3 className="text-2xl font-display font-bold mb-2">
            Ready to Build Your Squad?
          </h3>
          <p className="text-muted-foreground mb-6">
            The best coders don't train alone. Bring your crew into the Crucible.
          </p>
          <Button onClick={shareLink} className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold px-8">
            <Share2 className="w-4 h-4 mr-2" /> Share Now
          </Button>
        </motion.div>
      </div>
    </Layout>
  );
}
