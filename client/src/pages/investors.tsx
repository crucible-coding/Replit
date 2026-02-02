import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  TrendingUp, 
  Users, 
  DollarSign, 
  Target, 
  Zap, 
  GraduationCap,
  Trophy,
  Code,
  ArrowRight,
  Mail
} from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

export default function Investors() {
  const metrics = [
    { label: "Challenges", value: "30", icon: Code, description: "Curated coding challenges" },
    { label: "Difficulty Tiers", value: "3", icon: Target, description: "Easy, Medium, Hard" },
    { label: "Total XP Available", value: "3,155", icon: Trophy, description: "Points across all challenges" },
    { label: "Prize Pool", value: "$5,000", icon: DollarSign, description: "Cash prize for 1st place" },
  ];

  const highlights = [
    {
      title: "AI-Powered Grading",
      description: "Instant 0-100 scores with detailed feedback using OpenAI. No manual review needed.",
      icon: Zap,
    },
    {
      title: "Monetization Built-In",
      description: "Pro ($19/mo) and Elite ($39/mo) subscriptions with 30-day free trials via Stripe.",
      icon: DollarSign,
    },
    {
      title: "Viral Referral System",
      description: "Users earn free Pro months by inviting friends. Built-in growth engine.",
      icon: Users,
    },
    {
      title: "Grand Prize Contest",
      description: "First 3 to complete all 30 challenges with 90%+ scores join the team + $5K prize.",
      icon: Trophy,
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-16"
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            For Investors & Partners
          </Badge>
          <h1 className="text-4xl md:text-6xl font-display font-bold mb-6">
            Invest in the Future of <span className="text-primary">Developer Education</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto mb-8">
            Crucible is revolutionizing how developers prove their skills. 
            AI-powered grading, competitive challenges, and a clear path to employment.
          </p>
          <p className="text-2xl font-display font-bold text-primary">
            "Who needs college when you got Crucible?"
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-16"
        >
          {metrics.map((metric, i) => (
            <Card key={i} className="text-center p-6">
              <metric.icon className="w-8 h-8 text-primary mx-auto mb-3" />
              <div className="text-3xl font-bold mb-1">{metric.value}</div>
              <div className="text-sm font-medium">{metric.label}</div>
              <div className="text-xs text-muted-foreground mt-1">{metric.description}</div>
            </Card>
          ))}
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-display font-bold text-center mb-8">Why Crucible?</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {highlights.map((item, i) => (
              <Card key={i} className="p-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-lg bg-primary/10">
                    <item.icon className="w-6 h-6 text-primary" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold mb-2">{item.title}</h3>
                    <p className="text-muted-foreground">{item.description}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="mb-16"
        >
          <Card className="p-8 bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
            <h2 className="text-3xl font-display font-bold text-center mb-6">The Opportunity</h2>
            <div className="grid md:grid-cols-3 gap-8 text-center">
              <div>
                <TrendingUp className="w-10 h-10 text-primary mx-auto mb-3" />
                <h3 className="text-xl font-bold mb-2">$400B+ Market</h3>
                <p className="text-muted-foreground text-sm">
                  Global EdTech market growing 16% annually
                </p>
              </div>
              <div>
                <GraduationCap className="w-10 h-10 text-primary mx-auto mb-3" />
                <h3 className="text-xl font-bold mb-2">Skills &gt; Degrees</h3>
                <p className="text-muted-foreground text-sm">
                  70% of employers prioritize skills over degrees
                </p>
              </div>
              <div>
                <Users className="w-10 h-10 text-primary mx-auto mb-3" />
                <h3 className="text-xl font-bold mb-2">27M+ Developers</h3>
                <p className="text-muted-foreground text-sm">
                  Worldwide developer population growing rapidly
                </p>
              </div>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-16"
        >
          <h2 className="text-3xl font-display font-bold text-center mb-8">Revenue Model</h2>
          <div className="grid md:grid-cols-3 gap-6">
            <Card className="p-6 text-center">
              <Badge variant="outline" className="mb-4">Free Tier</Badge>
              <div className="text-3xl font-bold mb-2">$0</div>
              <p className="text-muted-foreground text-sm">7 free challenges to hook users</p>
            </Card>
            <Card className="p-6 text-center border-primary/50 bg-primary/5">
              <Badge className="mb-4 bg-primary">Pro</Badge>
              <div className="text-3xl font-bold mb-2">$19/mo</div>
              <p className="text-muted-foreground text-sm">All 30 challenges + AI reviews</p>
            </Card>
            <Card className="p-6 text-center border-amber-500/50 bg-amber-500/5">
              <Badge className="mb-4 bg-amber-500 text-black">Elite</Badge>
              <div className="text-3xl font-bold mb-2">$39/mo</div>
              <p className="text-muted-foreground text-sm">Everything + mentoring + custom challenges</p>
            </Card>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-center"
        >
          <Card className="p-8 bg-card">
            <h2 className="text-3xl font-display font-bold mb-4">Let's Talk</h2>
            <p className="text-muted-foreground mb-6 max-w-xl mx-auto">
              Interested in investing, partnering, or learning more about Crucible? 
              We'd love to hear from you.
            </p>
            <div className="flex flex-wrap justify-center gap-4">
              <a href="mailto:invest@crucible.dev">
                <Button size="lg" className="bg-primary text-primary-foreground">
                  <Mail className="w-4 h-4 mr-2" /> Contact Us
                </Button>
              </a>
              <Link href="/">
                <Button size="lg" variant="outline">
                  View Platform <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
            </div>
          </Card>
        </motion.div>

        <div className="mt-16 text-center text-sm text-muted-foreground">
          <Link href="/" className="hover:text-primary transition-colors">
            Back to Crucible
          </Link>
        </div>
      </div>
    </div>
  );
}
