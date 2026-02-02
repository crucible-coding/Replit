import { useChallenge } from "@/hooks/use-challenges";
import { useCreateSubmission } from "@/hooks/use-submissions";
import { useRoute, useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { ChevronLeft, Trophy, Clock, Send, Loader2 } from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";

export default function ChallengeDetail() {
  const [match, params] = useRoute("/challenge/:id");
  const [, setLocation] = useLocation();
  const id = params ? parseInt(params.id) : 0;
  
  const { data: challenge, isLoading } = useChallenge(id);
  const { mutate: submit, isPending: isSubmitting } = useCreateSubmission();
  const { toast } = useToast();
  const [content, setContent] = useState("");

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
    if (!content.trim()) {
      toast({ title: "Error", description: "Submission cannot be empty", variant: "destructive" });
      return;
    }

    submit({ 
      challengeId: challenge.id, 
      content,
      userId: "" // Handled by backend from auth context
    }, {
      onSuccess: () => {
        toast({ 
          title: "Submission Received!", 
          description: "Your code has been submitted for review.",
          className: "bg-green-500/10 border-green-500/20 text-green-100"
        });
        setLocation("/profile");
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
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        <Button 
          variant="ghost" 
          onClick={() => setLocation("/dashboard")}
          className="mb-8 text-muted-foreground hover:text-primary"
        >
          <ChevronLeft className="w-4 h-4 mr-2" /> Back to Challenges
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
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
                Paste your code, GitHub gist, or solution URL below.
              </p>
              <Textarea 
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="// Paste your solution here..."
                className="font-mono text-sm min-h-[200px] bg-background/50 border-white/10 focus:border-primary/50 mb-4"
              />
              <div className="flex justify-end">
                <Button 
                  onClick={handleSubmit} 
                  disabled={isSubmitting}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground px-8 py-6 text-lg font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/40 transition-all"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-5 h-5 mr-2 animate-spin" /> Submitting...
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
              <h4 className="font-bold text-accent mb-2">Tips for Success</h4>
              <ul className="text-sm text-muted-foreground space-y-2 list-disc list-inside">
                <li>Read requirements carefully</li>
                <li>Consider edge cases</li>
                <li>Write clean, documented code</li>
              </ul>
            </div>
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
