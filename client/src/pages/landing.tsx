import { useAuth } from "@/hooks/use-auth";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/layout";
import { ArrowRight, Code2, Cpu, Globe, Terminal, Crown, Zap, Check, Users, Swords, Mail, MessageSquare, Send, Star, TrendingUp } from "lucide-react";
import { SiGoogle, SiApple, SiGithub } from "react-icons/si";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";

export default function Landing() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  
  const { toast } = useToast();
  
  type PrizeTierData = {
    current: "base" | "high";
    activeSubscribers: number;
    threshold: number;
    currentPrizes: { first: number; second: number; third: number; total: number };
    highPrizes: { first: number; second: number; third: number; total: number };
  };
  const { data: prizeTier } = useQuery<PrizeTierData>({ queryKey: ["/api/contest/prize-tier"] });

  const [suggestionName, setSuggestionName] = useState("");
  const [suggestionEmail, setSuggestionEmail] = useState("");
  const [suggestionMessage, setSuggestionMessage] = useState("");
  const [suggestionCategory, setSuggestionCategory] = useState("general");
  const [suggestionSent, setSuggestionSent] = useState(false);

  const submitSuggestion = useMutation({
    mutationFn: async () => {
      const response = await apiRequest("POST", "/api/suggestions", {
        name: suggestionName,
        email: suggestionEmail,
        message: suggestionMessage,
        category: suggestionCategory,
      });
      return response.json();
    },
    onSuccess: () => {
      setSuggestionSent(true);
      setSuggestionName("");
      setSuggestionEmail("");
      setSuggestionMessage("");
      toast({ title: "Sent!", description: "Thanks for your feedback. We read every message." });
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to send. Please try again.", variant: "destructive" });
    },
  });

  const { data: liveStats } = useQuery<{ developers: number; submissions: number; challenges: number }>({
    queryKey: ['/api/stats/live'],
    refetchInterval: 30000,
  });

  useEffect(() => {
    if (user) {
      setLocation("/dashboard");
    }
  }, [user, setLocation]);

  if (user) {
    return null;
  }

  return (
    <Layout>
      <div className="relative overflow-hidden">
        {/* Abstract Background Elements */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-[800px] h-[600px] bg-accent/5 rounded-full blur-[100px] pointer-events-none" />

        {/* Hero Section */}
        <div className="container mx-auto px-4 py-24 md:py-32 relative z-10">
          <div className="flex flex-col items-center text-center max-w-4xl mx-auto">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.6 }}
              className="mb-6"
            >
              <img 
                src="/crucible-logo.png" 
                alt="Crucible" 
                className="w-32 h-32 md:w-40 md:h-40 object-contain drop-shadow-2xl"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-sm font-medium text-primary mb-6">
                <Terminal className="w-4 h-4" />
                <span>AI-Powered Code Training</span>
              </div>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className="text-5xl md:text-7xl font-display font-bold leading-tight mb-6"
            >
              Forge Your Skills in the <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-orange-400 to-amber-500 text-glow">
                Digital Crucible
              </span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className="text-xl text-muted-foreground mb-6 max-w-2xl"
            >
              Master coding through real challenges. Get instant AI feedback on your code. 
              Compete globally and prove your worth.
            </motion.p>

            {/* Live Stats Counter */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.25 }}
              className="flex flex-wrap justify-center gap-6 mb-10"
            >
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2">
                <Users className="w-4 h-4 text-primary" />
                <span className="font-display font-bold text-primary">{liveStats?.developers || 0}</span>
                <span className="text-muted-foreground text-sm">developers competing</span>
              </div>
              <div className="flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2">
                <Code2 className="w-4 h-4 text-accent" />
                <span className="font-display font-bold text-accent">{liveStats?.submissions || 0}</span>
                <span className="text-muted-foreground text-sm">submissions graded</span>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.3 }}
              className="flex flex-col sm:flex-row gap-4"
            >
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold px-8 h-12 text-lg rounded-full shadow-lg shadow-primary/25" asChild>
                <a href="/api/login" data-testid="button-start-training">
                  Start Free <ArrowRight className="w-5 h-5 ml-2" />
                </a>
              </Button>
              <Link href="/pricing">
                <Button size="lg" variant="outline" className="border-amber-500/50 text-amber-500 hover:bg-amber-500/10 h-12 text-lg rounded-full" data-testid="button-view-pricing">
                  <Crown className="w-5 h-5 mr-2" /> View Pro Plans
                </Button>
              </Link>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.4 }}
              className="mt-8 flex flex-col items-center gap-3"
            >
              <p className="text-sm text-muted-foreground">Sign up with</p>
              <div className="flex items-center gap-3">
                <a href="/api/login" data-testid="button-login-google">
                  <Button size="icon" variant="outline" className="rounded-full border-white/10">
                    <SiGoogle className="w-4 h-4" />
                  </Button>
                </a>
                <a href="/api/login" data-testid="button-login-apple">
                  <Button size="icon" variant="outline" className="rounded-full border-white/10">
                    <SiApple className="w-5 h-5" />
                  </Button>
                </a>
                <a href="/api/login" data-testid="button-login-github">
                  <Button size="icon" variant="outline" className="rounded-full border-white/10">
                    <SiGithub className="w-4 h-4" />
                  </Button>
                </a>
                <a href="/api/login" data-testid="button-login-email">
                  <Button size="icon" variant="outline" className="rounded-full border-white/10">
                    <Mail className="w-4 h-4" />
                  </Button>
                </a>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Chess vs AI Arcade Section */}
        <div className="container mx-auto px-4 py-16 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-amber-950/80 via-stone-900/90 to-stone-950 border border-amber-500/30 shadow-2xl shadow-amber-500/10"
          >
            {/* Animated chess pattern background */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute inset-0" style={{
                backgroundImage: `repeating-conic-gradient(from 0deg, #fbbf24 0deg 90deg, transparent 90deg 180deg)`,
                backgroundSize: '60px 60px',
              }} />
            </div>
            
            <div className="relative z-10 p-8 md:p-12 flex flex-col md:flex-row items-center gap-8">
              {/* Chess Icon */}
              <div className="relative">
                <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl bg-gradient-to-br from-amber-400 via-amber-500 to-orange-600 flex items-center justify-center shadow-2xl shadow-amber-500/50">
                  <span className="text-7xl md:text-8xl filter drop-shadow-lg">♚</span>
                </div>
                <div className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 rounded-full flex items-center justify-center text-white text-xs font-bold animate-pulse shadow-lg shadow-red-500/50">
                  NEW
                </div>
              </div>
              
              {/* Content */}
              <div className="flex-1 text-center md:text-left">
                <Badge className="mb-3 bg-amber-500/20 text-amber-400 border-amber-500/30">
                  <Swords className="w-3 h-3 mr-1" /> Arcade Mode
                </Badge>
                <h2 className="text-3xl md:text-4xl font-display font-bold mb-3 text-white">
                  Chess vs <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-orange-500">AI</span>
                </h2>
                <p className="text-amber-100/70 mb-4 max-w-lg">
                  Battle our 4-tier AI from Beginner to Impossible. Earn exclusive badges, XP, and unlock 
                  <span className="text-amber-400 font-semibold"> rainbow chat colors</span> by defeating the ultimate Chess God mode.
                </p>
                <div className="flex flex-wrap gap-2 justify-center md:justify-start mb-6">
                  {['Chess Rookie', 'Chess Warrior', 'Chess Master', 'Chess God'].map((badge, i) => (
                    <span key={badge} className={`px-3 py-1 rounded-full text-xs font-medium ${
                      i === 3 
                        ? 'bg-gradient-to-r from-purple-500 via-pink-500 to-red-500 text-white animate-pulse' 
                        : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}>
                      {badge}
                    </span>
                  ))}
                </div>
                <a href="/api/login">
                  <Button size="lg" className="bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-400 hover:to-orange-500 text-black font-bold px-8 rounded-full shadow-lg shadow-amber-500/30" data-testid="button-play-chess">
                    <Swords className="w-5 h-5 mr-2" /> Play Now - It's Free
                  </Button>
                </a>
              </div>
              
              {/* Floating chess pieces decoration */}
              <div className="hidden lg:block absolute right-8 top-1/2 -translate-y-1/2 text-6xl opacity-20 space-y-2">
                <div className="animate-bounce" style={{ animationDelay: '0s' }}>♜</div>
                <div className="animate-bounce" style={{ animationDelay: '0.2s' }}>♞</div>
                <div className="animate-bounce" style={{ animationDelay: '0.4s' }}>♝</div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Features Grid */}
        <div className="container mx-auto px-4 py-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Code2,
                title: "36 Challenges",
                desc: "From easy warmups to blockchain & AI challenges. Real interview-style questions that matter."
              },
              {
                icon: Cpu,
                title: "AI Code Review",
                desc: "Get instant 0-100 scores with detailed feedback on correctness, style, and efficiency."
              },
              {
                icon: Globe,
                title: "Global Leaderboard",
                desc: "Compete against developers worldwide. Climb the ranks and showcase your skills."
              }
            ].map((feature, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: i * 0.1 + 0.4 }}
                className="bg-card/50 backdrop-blur-sm border border-white/5 p-8 rounded-2xl hover:bg-card hover:border-primary/20 transition-all duration-300 group"
              >
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="text-xl font-display font-bold mb-3 text-foreground">{feature.title}</h3>
                <p className="text-muted-foreground leading-relaxed">{feature.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Pricing Section on Landing */}
        <div className="container mx-auto px-4 py-20 relative z-10">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <Badge className="mb-4 bg-amber-500/10 text-amber-500 border-amber-500/20">
              <Crown className="w-3 h-3 mr-1" /> Pricing
            </Badge>
            <h2 className="text-4xl font-display font-bold mb-4">
              Invest in Your <span className="text-primary">Future</span>
            </h2>
            <p className="text-muted-foreground max-w-xl mx-auto">
              Start free, upgrade when you're ready to unlock premium challenges and advanced AI feedback.
            </p>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            {/* Free */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              <Card className="h-full p-8 bg-card border-white/10">
                <h3 className="text-2xl font-display font-bold mb-2">Free</h3>
                <p className="text-muted-foreground text-sm mb-4">Get started with coding challenges</p>
                <div className="mb-4">
                  <span className="text-4xl font-bold">$0</span>
                  <span className="text-muted-foreground">/forever</span>
                </div>
                <div className="bg-muted/30 rounded-lg p-3 mb-6 text-xs text-muted-foreground">
                  Access to 7 beginner-friendly coding challenges with basic AI feedback.
                </div>
                <ul className="space-y-3 mb-8">
                  {[
                    "7 Coding Challenges (Easy difficulty)",
                    "Basic AI code scoring (0-100)",
                    "Global leaderboard access",
                    "Community forum access"
                  ].map(f => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-green-500 mt-0.5 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                <Button className="w-full" variant="outline" asChild>
                  <a href="/api/login">Start Free</a>
                </Button>
              </Card>
            </motion.div>

            {/* Pro - Featured */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <Card className="h-full p-8 bg-card border-primary ring-2 ring-primary/20 shadow-xl shadow-primary/10 relative">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-primary text-primary-foreground px-4">
                    <Zap className="w-3 h-3 mr-1" /> Most Popular
                  </Badge>
                </div>
                <h3 className="text-2xl font-display font-bold mb-2">Crucible Pro</h3>
                <p className="text-muted-foreground text-sm mb-4">Monthly subscription for serious coders</p>
                <div className="mb-4">
                  <span className="text-4xl font-bold text-primary">$19</span>
                  <span className="text-muted-foreground">/month</span>
                </div>
                <div className="bg-primary/10 rounded-lg p-3 mb-6 text-xs">
                  <strong>What you get:</strong> Full access to all 30 premium coding challenges with detailed AI-powered code reviews, priority grading, and exclusive Discord access. Billed monthly, cancel anytime.
                </div>
                <ul className="space-y-3 mb-8">
                  {[
                    "All 30 Challenges (Easy, Medium, Hard)",
                    "Detailed AI code reviews with feedback",
                    "Priority grading queue",
                    "Contest eligibility for cash prizes",
                    "Pro badge on leaderboard",
                    "Private Discord community access"
                  ].map(f => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-primary mt-0.5 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" asChild>
                  <a href="/api/login">Subscribe to Pro - $19/mo</a>
                </Button>
                <p className="text-xs text-center text-muted-foreground mt-2">30-day free trial included</p>
              </Card>
            </motion.div>

            {/* Elite */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.3 }}
            >
              <Card className="h-full p-8 bg-card border-white/10">
                <h3 className="text-2xl font-display font-bold mb-2">Crucible Elite</h3>
                <p className="text-muted-foreground text-sm mb-4">Premium mentorship subscription</p>
                <div className="mb-4">
                  <span className="text-4xl font-bold">$39</span>
                  <span className="text-muted-foreground">/month</span>
                </div>
                <div className="bg-amber-500/10 rounded-lg p-3 mb-6 text-xs">
                  <strong>What you get:</strong> Everything in Pro plus 1-on-1 mentorship sessions, mock technical interviews, career coaching, and custom challenge creation. Billed monthly, cancel anytime.
                </div>
                <ul className="space-y-3 mb-8">
                  {[
                    "Everything in Pro included",
                    "Monthly 1-on-1 mentorship call (30 min)",
                    "Mock technical interview sessions",
                    "Career coaching and resume review",
                    "Request custom challenges",
                    "Early access to new features",
                    "Elite badge on leaderboard"
                  ].map(f => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="w-4 h-4 text-amber-500 mt-0.5 shrink-0" /> {f}
                    </li>
                  ))}
                </ul>
                <Button className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold" asChild>
                  <a href="/api/login">
                    <Crown className="w-4 h-4 mr-2" /> Subscribe to Elite - $39/mo
                  </a>
                </Button>
                <p className="text-xs text-center text-muted-foreground mt-2">30-day free trial included</p>
              </Card>
            </motion.div>
          </div>
        </div>

        {/* Grand Prize Contest */}
        <div className="container mx-auto px-4 py-20">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center bg-gradient-to-br from-amber-500/20 to-orange-500/10 border border-amber-500/30 rounded-3xl p-12"
          >
            <Badge className="mb-4 bg-amber-500 text-black">
              <Crown className="w-3 h-3 mr-1" /> Grand Prize Contest
            </Badge>
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              Win Cash Prizes
            </h2>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              The first 3 people to complete ALL 30 challenges with 90%+ AI scores win cash prizes every season.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto mb-8">
              <div className="bg-black/20 rounded-xl p-6 border border-amber-500/20 relative overflow-visible">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-green-500 text-white px-3 font-bold">GRAND PRIZE</Badge>
                </div>
                <div className="text-3xl mb-2 mt-2"><Crown className="w-8 h-8 text-yellow-500 mx-auto" /></div>
                <h4 className="font-bold text-lg text-amber-400">1st Place</h4>
                <p className="text-green-400 font-bold text-sm mt-1" data-testid="text-landing-first-prize">
                  ${(prizeTier?.currentPrizes.first || 1500).toLocaleString()} Prize
                </p>
              </div>
              <div className="bg-black/20 rounded-xl p-6 border border-white/10">
                <div className="text-3xl mb-2"><Star className="w-7 h-7 text-gray-300 mx-auto" /></div>
                <h4 className="font-bold text-lg text-gray-300">2nd Place</h4>
                <p className="text-green-400 font-bold text-sm mt-1" data-testid="text-landing-second-prize">
                  ${(prizeTier?.currentPrizes.second || 750).toLocaleString()} Prize
                </p>
              </div>
              <div className="bg-black/20 rounded-xl p-6 border border-white/10">
                <div className="text-3xl mb-2"><Star className="w-7 h-7 text-amber-600 mx-auto" /></div>
                <h4 className="font-bold text-lg text-amber-600">3rd Place</h4>
                <p className="text-green-400 font-bold text-sm mt-1" data-testid="text-landing-third-prize">
                  ${(prizeTier?.currentPrizes.third || 500).toLocaleString()} Prize
                </p>
              </div>
            </div>
            {prizeTier && prizeTier.current === "base" && (
              <div className="max-w-md mx-auto mb-4">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <TrendingUp className="w-4 h-4 text-amber-400" />
                  <span className="text-sm text-amber-300 font-medium">
                    Prize pool grows to ${prizeTier.highPrizes.total.toLocaleString()} at {prizeTier.threshold} subscribers
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-amber-500 transition-all duration-1000"
                    style={{ width: `${Math.min((prizeTier.activeSubscribers / prizeTier.threshold) * 100, 100)}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {prizeTier.activeSubscribers} / {prizeTier.threshold} subscribers
                </p>
              </div>
            )}
            <p className="text-sm text-muted-foreground italic">
              "Who needs college when you got Crucible?"
            </p>
          </motion.div>
        </div>

        {/* Global Community Chat Section */}
        <div className="container mx-auto px-4 py-16">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-purple-950/80 via-indigo-900/60 to-slate-950 border border-purple-500/30 p-8 md:p-12"
          >
            <div className="absolute inset-0 opacity-20">
              <div className="absolute top-10 left-10 w-32 h-32 bg-purple-500 rounded-full blur-3xl" />
              <div className="absolute bottom-10 right-10 w-40 h-40 bg-blue-500 rounded-full blur-3xl" />
            </div>
            
            <div className="relative z-10 flex flex-col md:flex-row items-center gap-8">
              <div className="flex-1 text-center md:text-left">
                <Badge className="mb-3 bg-purple-500/20 text-purple-300 border-purple-500/30">
                  <Users className="w-3 h-3 mr-1" /> Community
                </Badge>
                <h2 className="text-3xl md:text-4xl font-display font-bold mb-3 text-white">
                  Global <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-500">Developer Chat</span>
                </h2>
                <p className="text-purple-100/70 mb-6 max-w-lg">
                  Connect with coders worldwide in real-time. Share tips, celebrate wins, and flex your 
                  <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-red-400 via-yellow-400 via-green-400 via-blue-400 to-purple-400"> rainbow text</span> when you beat the Chess God.
                </p>
                <a href="/api/login">
                  <Button size="lg" className="bg-gradient-to-r from-purple-500 to-pink-600 hover:from-purple-400 hover:to-pink-500 text-white font-bold px-8 rounded-full shadow-lg shadow-purple-500/30" data-testid="button-join-chat">
                    <Users className="w-5 h-5 mr-2" /> Join the Community
                  </Button>
                </a>
              </div>
              
              {/* Mock Chat Preview */}
              <div className="w-full md:w-80 bg-black/40 rounded-2xl p-4 border border-purple-500/20">
                <div className="space-y-3">
                  {[
                    { name: 'Alex K.', msg: 'Just hit 95% on the B-Tree challenge!', color: 'text-white' },
                    { name: 'Sarah M.', msg: 'Anyone got tips for Raft consensus?', color: 'text-white' },
                    { name: 'ChessGod99', msg: 'Beat impossible mode 🔥', color: 'bg-gradient-to-r from-red-400 via-yellow-400 via-green-400 to-purple-400 bg-clip-text text-transparent' },
                  ].map((chat, i) => (
                    <div key={i} className="flex gap-2 text-sm">
                      <span className="font-semibold text-purple-400">{chat.name}</span>
                      <span className={chat.color}>{chat.msg}</span>
                    </div>
                  ))}
                  <div className="flex gap-2 items-center">
                    <div className="flex-1 h-8 bg-white/10 rounded-lg" />
                    <div className="w-8 h-8 bg-purple-500 rounded-lg flex items-center justify-center">
                      <ArrowRight className="w-4 h-4 text-white" />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </div>

        {/* Final CTA */}
        <div className="container mx-auto px-4 py-20">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center bg-gradient-to-br from-primary/20 to-amber-500/10 border border-primary/20 rounded-3xl p-12"
          >
            <h2 className="text-3xl md:text-4xl font-display font-bold mb-4">
              Ready to Prove Yourself?
            </h2>
            <p className="text-muted-foreground mb-8 max-w-lg mx-auto">
              Join thousands of developers sharpening their skills. Start free, upgrade when you're ready.
            </p>
            <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground font-bold px-12 h-14 text-lg rounded-full shadow-lg shadow-primary/25" asChild>
              <a href="/api/login" data-testid="button-final-cta">
                Enter the Crucible <ArrowRight className="w-5 h-5 ml-2" />
              </a>
            </Button>
          </motion.div>
        </div>

        {/* Suggestions / Feedback Section */}
        <div className="container mx-auto px-4 py-16" id="suggestions">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="max-w-2xl mx-auto"
          >
            <div className="text-center mb-8">
              <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
                <MessageSquare className="w-3 h-3 mr-1" /> We Listen
              </Badge>
              <h2 className="text-3xl font-display font-bold mb-3">
                Got a Suggestion?
              </h2>
              <p className="text-muted-foreground">
                Help us build the platform you want. Every message is read by the team.
              </p>
            </div>

            {suggestionSent ? (
              <Card className="p-8 text-center">
                <Send className="w-10 h-10 text-green-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold mb-2">Message Sent!</h3>
                <p className="text-muted-foreground mb-4">Thanks for your feedback. We read every message and take suggestions seriously.</p>
                <Button variant="outline" onClick={() => setSuggestionSent(false)} data-testid="button-send-another">
                  Send Another
                </Button>
              </Card>
            ) : (
              <Card className="p-6">
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-muted-foreground">Name (optional)</label>
                      <Input
                        placeholder="Your name"
                        value={suggestionName}
                        onChange={(e) => setSuggestionName(e.target.value)}
                        data-testid="input-suggestion-name"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block text-muted-foreground">Email</label>
                      <Input
                        type="email"
                        placeholder="you@example.com"
                        value={suggestionEmail}
                        onChange={(e) => setSuggestionEmail(e.target.value)}
                        required
                        data-testid="input-suggestion-email"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-muted-foreground">Category</label>
                    <div className="flex flex-wrap gap-2">
                      {[
                        { value: "general", label: "General" },
                        { value: "feature", label: "Feature Request" },
                        { value: "bug", label: "Bug Report" },
                        { value: "affiliate", label: "Affiliate / Partnership" },
                      ].map((cat) => (
                        <Button
                          key={cat.value}
                          variant={suggestionCategory === cat.value ? "default" : "outline"}
                          size="sm"
                          onClick={() => setSuggestionCategory(cat.value)}
                          data-testid={`button-category-${cat.value}`}
                        >
                          {cat.label}
                        </Button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block text-muted-foreground">Message</label>
                    <Textarea
                      placeholder="Tell us what you think, what you'd like to see, or how we can improve..."
                      value={suggestionMessage}
                      onChange={(e) => setSuggestionMessage(e.target.value)}
                      rows={4}
                      className="resize-none"
                      data-testid="input-suggestion-message"
                    />
                  </div>
                  <Button
                    className="w-full"
                    disabled={!suggestionEmail || !suggestionMessage || submitSuggestion.isPending}
                    onClick={() => submitSuggestion.mutate()}
                    data-testid="button-submit-suggestion"
                  >
                    <Send className="w-4 h-4 mr-2" />
                    {submitSuggestion.isPending ? "Sending..." : "Send Feedback"}
                  </Button>
                </div>
              </Card>
            )}

            <p className="text-center text-xs text-muted-foreground mt-4">
              Or email us directly at <a href="mailto:support@crucible.info" className="text-primary hover:underline">support@crucible.info</a>
            </p>
          </motion.div>
        </div>

        {/* Footer with Business Info for Stripe */}
        <footer className="border-t border-white/10 mt-12">
          <div className="container mx-auto px-4 py-12">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="md:col-span-2">
                <div className="flex items-center gap-3 mb-4">
                  <img 
                    src="/crucible-logo.png" 
                    alt="Crucible" 
                    className="w-12 h-12 object-contain"
                  />
                  <span className="font-display font-bold text-xl">Crucible</span>
                </div>
                <p className="text-muted-foreground text-sm max-w-md mb-4">
                  Crucible is a competitive coding challenge platform where developers prove their skills through AI-graded challenges. Master algorithms, compete globally, and unlock your potential.
                </p>
                <p className="text-muted-foreground text-sm">
                  Secure payments powered by Stripe
                </p>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Platform</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><a href="/api/login" className="hover:text-foreground transition-colors">Challenges</a></li>
                  <li><a href="/api/login" className="hover:text-foreground transition-colors">Leaderboard</a></li>
                  <li><Link href="/pricing" className="hover:text-foreground transition-colors">Pricing</Link></li>
                </ul>
              </div>
              <div>
                <h4 className="font-semibold mb-4">Support</h4>
                <ul className="space-y-2 text-sm text-muted-foreground">
                  <li><a href="mailto:support@crucible.info" className="hover:text-foreground transition-colors">Contact Us</a></li>
                  <li><a href="#suggestions" className="hover:text-foreground transition-colors">Suggestions</a></li>
                  <li><Link href="/referral" className="hover:text-foreground transition-colors">Affiliate Program</Link></li>
                  <li><span>Terms of Service</span></li>
                  <li><span>Privacy Policy</span></li>
                </ul>
              </div>
            </div>
            <div className="border-t border-white/10 mt-8 pt-8 text-center text-sm text-muted-foreground">
              <p>© 2026 Crucible. All rights reserved.</p>
            </div>
          </div>
        </footer>
      </div>
    </Layout>
  );
}
