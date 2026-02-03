import { useAuth } from "@/hooks/use-auth";
import { useLocation, Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Layout } from "@/components/layout";
import { ArrowRight, Code2, Cpu, Globe, Terminal, Crown, Zap, Check, Users, Swords } from "lucide-react";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

export default function Landing() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  
  const { data: liveStats } = useQuery<{ developers: number; submissions: number; challenges: number }>({
    queryKey: ['/api/stats/live'],
    refetchInterval: 30000, // Refresh every 30 seconds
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
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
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
          </div>
        </div>

        {/* Features Grid */}
        <div className="container mx-auto px-4 py-20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              {
                icon: Code2,
                title: "20+ Challenges",
                desc: "From easy warmups to hard algorithmic problems. Real interview-style questions."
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
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform duration-300">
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
                    "Contest eligibility for developer positions",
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
              Win a Developer Position
            </h2>
            <p className="text-muted-foreground mb-6 max-w-2xl mx-auto">
              The first 3 people to complete ALL 30 challenges with 90%+ AI scores become Crucible developers.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl mx-auto mb-8">
              <div className="bg-black/20 rounded-xl p-6 border border-amber-500/20 relative overflow-visible">
                <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                  <Badge className="bg-green-500 text-white px-3 font-bold">$5,000 CASH</Badge>
                </div>
                <div className="text-3xl mb-2 mt-2">🥇</div>
                <h4 className="font-bold text-lg text-amber-400">1st Place</h4>
                <p className="text-muted-foreground text-sm">Lead Developer</p>
                <p className="text-green-400 font-bold text-sm mt-1">+ $5,000 Prize</p>
              </div>
              <div className="bg-black/20 rounded-xl p-6 border border-white/10">
                <div className="text-3xl mb-2">🥈</div>
                <h4 className="font-bold text-lg text-gray-300">2nd Place</h4>
                <p className="text-muted-foreground text-sm">Developer</p>
              </div>
              <div className="bg-black/20 rounded-xl p-6 border border-white/10">
                <div className="text-3xl mb-2">🥉</div>
                <h4 className="font-bold text-lg text-amber-600">3rd Place</h4>
                <p className="text-muted-foreground text-sm">Developer</p>
              </div>
            </div>
            <p className="text-sm text-muted-foreground italic">
              "Who needs college when you got Crucible?"
            </p>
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

        {/* Footer with Business Info for Stripe */}
        <footer className="border-t border-white/10 mt-12">
          <div className="container mx-auto px-4 py-12">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
              <div className="md:col-span-2">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                    <Terminal className="w-5 h-5 text-primary-foreground" />
                  </div>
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
                  <li><a href="mailto:support@crucible.dev" className="hover:text-foreground transition-colors">Contact Us</a></li>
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
