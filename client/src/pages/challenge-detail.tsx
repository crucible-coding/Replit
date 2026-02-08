import { useChallenge } from "@/hooks/use-challenges";
import { useCreateSubmission } from "@/hooks/use-submissions";
import { useRoute, useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, Trophy, Clock, Send, Loader2, Lock, Crown, Zap, Share2, Twitter, Copy, Check } from "lucide-react";
import { SiReddit } from "react-icons/si";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";

// Anti-cheat tracking hook
function useAntiCheat() {
  const typedCharsRef = useRef(0);
  const pastedCharsRef = useRef(0);
  const startTimeRef = useRef<number | null>(null);

  const trackKeyPress = (e: React.KeyboardEvent) => {
    if (!startTimeRef.current) startTimeRef.current = Date.now();
    // Count typed characters (ignore control keys)
    if (e.key.length === 1) {
      typedCharsRef.current++;
    }
  };

  const trackPaste = (e: React.ClipboardEvent) => {
    const pastedText = e.clipboardData.getData('text');
    pastedCharsRef.current += pastedText.length;
  };

  const getStats = () => ({
    typedCharCount: typedCharsRef.current,
    pastedCharCount: pastedCharsRef.current,
    timeSpentSeconds: startTimeRef.current 
      ? Math.floor((Date.now() - startTimeRef.current) / 1000) 
      : 0
  });

  const reset = () => {
    typedCharsRef.current = 0;
    pastedCharsRef.current = 0;
    startTimeRef.current = null;
  };

  return { trackKeyPress, trackPaste, getStats, reset };
}

export default function ChallengeDetail() {
  const [match, params] = useRoute("/challenge/:id");
  const [, setLocation] = useLocation();
  const id = params ? parseInt(params.id) : 0;
  
  const { data: challenge, isLoading, error } = useChallenge(id);
  const { data: subscription } = useQuery<{ tier: string }>({
    queryKey: ['/api/user/subscription'],
  });
  const { mutate: submit, isPending: isSubmitting } = useCreateSubmission();
  const { toast } = useToast();
  const [content, setContent] = useState("");
  const [resultDialog, setResultDialog] = useState<{ open: boolean; score: number; passed: boolean; title: string; review: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const antiCheat = useAntiCheat();

  const getShareUrl = () => {
    return `${window.location.origin}/challenge/${id}`;
  };

  const getShareText = (score: number, title: string) => {
    return `I just scored ${score}/100 on the "${title}" challenge on Crucible! Can you beat my score? Who needs college when you got Crucible?`;
  };

  const shareToTwitter = () => {
    if (!resultDialog) return;
    const text = encodeURIComponent(getShareText(resultDialog.score, resultDialog.title));
    const url = encodeURIComponent(getShareUrl());
    window.open(`https://twitter.com/intent/tweet?text=${text}&url=${url}`, '_blank');
  };

  const shareToReddit = () => {
    if (!resultDialog) return;
    const title = encodeURIComponent(`I scored ${resultDialog.score}/100 on Crucible - Can you beat me?`);
    const url = encodeURIComponent(getShareUrl());
    window.open(`https://reddit.com/submit?url=${url}&title=${title}`, '_blank');
  };

  const copyShareLink = () => {
    if (!resultDialog) return;
    navigator.clipboard.writeText(`${getShareText(resultDialog.score, resultDialog.title)} ${getShareUrl()}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isPremiumLocked = challenge?.isPremium && subscription?.tier === 'free';

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary" />
        </div>
      </Layout>
    );
  }

  if (!challenge) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12 text-center">
          <h1 className="text-2xl font-bold">Challenge not found</h1>
          <Button onClick={() => setLocation("/dashboard")} className="mt-4">
            Back to Dashboard
          </Button>
        </div>
      </Layout>
    );
  }

  const handleSubmit = () => {
    if (isSubmitting) return;

    if (isPremiumLocked) {
      setLocation("/pricing");
      return;
    }

    if (!content.trim()) {
      toast({ title: "Error", description: "Submission cannot be empty", variant: "destructive" });
      return;
    }

    const stats = antiCheat.getStats();
    
    submit({ 
      challengeId: challenge.id, 
      content,
      userId: "",
      typedCharCount: stats.typedCharCount,
      pastedCharCount: stats.pastedCharCount,
      timeSpentSeconds: stats.timeSpentSeconds
    }, {
      onSuccess: (data: any) => {
        antiCheat.reset();
        const score = data?.aiScore || 0;
        const passed = data?.status === 'approved';
        const review = data?.aiReview || '';
        setResultDialog({ 
          open: true, 
          score, 
          passed, 
          title: challenge.title,
          review
        });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to submit solution", variant: "destructive" });
      }
    });
  };

  const difficultyColor = {
    Easy: "text-green-500",
    Medium: "text-yellow-500",
    Hard: "text-red-500",
  }[challenge.difficulty] || "text-primary";

  return (
    <Layout>
      {/* Result Dialog with Share Buttons */}
      <Dialog open={resultDialog?.open || false} onOpenChange={(open) => !open && setResultDialog(null)}>
        <DialogContent className="max-w-md w-[calc(100vw-2rem)] text-center max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-2xl font-display">
              {resultDialog?.passed ? "Challenge Completed!" : "Keep Trying!"}
            </DialogTitle>
            <DialogDescription>
              {resultDialog?.passed 
                ? "Great work! Share your achievement with the world." 
                : "You're making progress. Review and try again!"}
            </DialogDescription>
          </DialogHeader>
          
          <div className="py-6">
            <div className={`text-6xl font-display font-bold mb-2 ${
              resultDialog?.passed ? 'text-green-500' : 'text-yellow-500'
            }`}>
              {resultDialog?.score}/100
            </div>
            <div className="text-muted-foreground mb-4">AI Score</div>
            {resultDialog?.review && (
              <p className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-3" data-testid="text-ai-review">
                {resultDialog.review}
              </p>
            )}
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-muted-foreground">Share your score:</p>
            <div className="flex justify-center gap-3">
              <Button onClick={shareToTwitter} data-testid="button-share-twitter">
                <Twitter className="w-4 h-4 mr-2" /> Twitter
              </Button>
              <Button onClick={shareToReddit} variant="secondary" data-testid="button-share-reddit">
                <SiReddit className="w-4 h-4 mr-2" /> Reddit
              </Button>
              <Button onClick={copyShareLink} variant="outline" data-testid="button-copy-share">
                {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
                {copied ? "Copied!" : "Copy"}
              </Button>
            </div>
          </div>

          <div className="pt-4 flex gap-3 justify-center">
            <Button variant="outline" onClick={() => setResultDialog(null)} data-testid="button-try-again">
              Try Again
            </Button>
            <Button onClick={() => setLocation("/profile")} className="bg-primary" data-testid="button-view-profile">
              View Profile
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Button 
          variant="ghost" 
          onClick={() => setLocation("/dashboard")}
          className="mb-8 text-muted-foreground hover:text-primary"
          data-testid="button-back"
        >
          <ChevronLeft className="w-4 h-4 mr-2" /> Back to Challenges
        </Button>

        {/* Premium Paywall Overlay */}
        {isPremiumLocked && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mb-8 p-8 rounded-2xl bg-gradient-to-br from-amber-500/20 to-amber-600/10 border border-amber-500/30 text-center"
          >
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-amber-500/20 mb-4">
              <Lock className="w-8 h-8 text-amber-500" />
            </div>
            <h2 className="text-2xl font-display font-bold mb-2">Premium Challenge</h2>
            <p className="text-muted-foreground mb-6 max-w-md mx-auto">
              This challenge requires a Pro or Elite subscription. Upgrade now to unlock all 13+ premium challenges and AI-powered code reviews.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link href="/pricing">
                <Button className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black font-bold px-8 py-6 text-lg" data-testid="button-upgrade-paywall">
                  <Crown className="w-5 h-5 mr-2" /> Upgrade to Pro - $19/mo
                </Button>
              </Link>
              <Button variant="outline" onClick={() => setLocation("/dashboard")} data-testid="button-browse-free">
                Browse Free Challenges
              </Button>
            </div>
          </motion.div>
        )}

        <div className={`grid grid-cols-1 lg:grid-cols-3 gap-8 ${isPremiumLocked ? 'opacity-50 pointer-events-none' : ''}`}>
          {/* Challenge Info */}
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="lg:col-span-2 space-y-8"
          >
            <div>
              <div className="flex items-center gap-4 mb-4">
                <Badge variant="outline" className="border-primary/20 bg-primary/5 text-primary">
                  {challenge.category}
                </Badge>
                <span className={`font-mono text-sm font-bold ${difficultyColor}`}>
                  {challenge.difficulty}
                </span>
                {challenge.isPremium && (
                  <Badge className="bg-gradient-to-r from-amber-500 to-amber-600 text-black font-bold">
                    <Crown className="w-3 h-3 mr-1" /> PRO
                  </Badge>
                )}
              </div>
              <h1 className="text-4xl font-display font-bold mb-6 leading-tight">
                {challenge.title}
              </h1>
              <div className="prose prose-invert prose-lg max-w-none">
                <p className="whitespace-pre-wrap text-muted-foreground">
                  {challenge.description}
                </p>
              </div>
            </div>

            {/* Submission Area */}
            <div className="bg-card border border-white/10 rounded-2xl p-6">
              <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Code2Icon className="w-5 h-5 text-accent" />
                Submit Solution
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Write your solution below. Our AI will grade it instantly and provide detailed feedback.
              </p>
              <Textarea 
                value={content}
                onChange={(e) => setContent(e.target.value)}
                onKeyDown={antiCheat.trackKeyPress}
                onPaste={antiCheat.trackPaste}
                placeholder="// Write your solution here..."
                className="font-mono text-sm min-h-[200px] bg-background/50 border-white/10 focus:border-primary/50 mb-4"
                data-testid="textarea-solution"
              />
              <div className="flex justify-end">
                <Button 
                  onClick={handleSubmit} 
                  disabled={isSubmitting}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-lg font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all"
                  data-testid="button-submit-solution"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" /> AI Grading...
                    </>
                  ) : (
                    <>
                      Submit Solution <Send className="w-5 h-5 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>

          {/* Sidebar Stats */}
          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="space-y-6"
          >
            <Card className="bg-card/50 backdrop-blur border-white/10 p-6">
              <div className="text-center mb-6">
                <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-4">
                  <Trophy className="w-8 h-8 text-primary" />
                </div>
                <div className="text-4xl font-display font-bold text-primary mb-1">
                  {challenge.points}
                </div>
                <div className="text-sm text-muted-foreground font-medium uppercase tracking-wider">
                  XP Reward
                </div>
              </div>
              <div className="space-y-4 pt-6 border-t border-white/5">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground flex items-center gap-2">
                    <Clock className="w-4 h-4" /> Est. Time
                  </span>
                  <span className="font-mono text-foreground">
                    {challenge.difficulty === "Easy" ? "30m" : challenge.difficulty === "Medium" ? "2h" : "4h+"}
                  </span>
                </div>
              </div>
            </Card>

            <div className="bg-accent/5 border border-accent/10 rounded-xl p-6">
              <h4 className="font-bold text-accent mb-2 flex items-center gap-2">
                <Zap className="w-4 h-4" /> AI-Powered Grading
              </h4>
              <p className="text-sm text-muted-foreground">
                Get instant feedback scored 0-100 on correctness, code quality, and efficiency.
              </p>
            </div>

            {!isPremiumLocked && challenge.isPremium && (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4 text-center">
                <Crown className="w-6 h-6 text-amber-500 mx-auto mb-2" />
                <p className="text-sm text-amber-200 font-medium">Premium Challenge Unlocked</p>
              </div>
            )}
          </motion.div>
        </div>
      </div>
    </Layout>
  );
}

function Code2Icon(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="16 18 22 12 16 6" />
      <polyline points="8 6 2 12 8 18" />
    </svg>
  )
}
