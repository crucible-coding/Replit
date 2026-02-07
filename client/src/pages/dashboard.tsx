import { useChallenges, useCreateChallenge } from "@/hooks/use-challenges";
import { Layout } from "@/components/layout";
import { ChallengeCard } from "@/components/challenge-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, Search, Loader2, Crown, Trophy, ArrowRight, Target, Zap } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "wouter";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertChallengeSchema } from "@shared/schema";
import type { CreateChallengeRequest } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: challenges, isLoading } = useChallenges();
  const [search, setSearch] = useState("");

  type PrizeTierData = {
    currentPrizes: { first: number; second: number; third: number; total: number };
  };
  const { data: prizeTier } = useQuery<PrizeTierData>({ queryKey: ["/api/contest/prize-tier"] });

  const { data: contestProgress } = useQuery<{
    completed: number;
    totalRequired: number;
    percentage: number;
    totalChallenges: number;
    season: { id: number; seasonNumber: number; name: string; startDate: string; endDate: string | null; prizeAmount: number; active: boolean } | null;
  }>({ queryKey: ["/api/contest/progress"] });

  const filteredChallenges = challenges?.filter(c => 
    c.title.toLowerCase().includes(search.toLowerCase()) || 
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  const progressPct = contestProgress?.percentage ?? 0;
  const completed = contestProgress?.completed ?? 0;
  const totalRequired = contestProgress?.totalRequired ?? 30;
  const season = contestProgress?.season;

  const getDaysRemaining = () => {
    if (!season?.endDate) return null;
    const end = new Date(season.endDate);
    const now = new Date();
    const diff = end.getTime() - now.getTime();
    if (diff <= 0) return 0;
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };
  const daysLeft = getDaysRemaining();

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Card className="p-5 bg-gradient-to-r from-amber-950/60 via-orange-950/40 to-amber-950/60 border-amber-500/30 relative overflow-visible">
            <div className="flex flex-col gap-4">
              <div className="flex flex-col sm:flex-row items-center gap-4">
                <div className="flex items-center gap-3 shrink-0">
                  <div className="w-12 h-12 rounded-full bg-amber-500/20 flex items-center justify-center">
                    <Trophy className="w-6 h-6 text-amber-400" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge className="bg-amber-500 text-black">
                        <Crown className="w-3 h-3 mr-1" /> Grand Prize - Quarterly
                      </Badge>
                      <Badge variant="outline" className="border-green-500/50 text-green-400">${(prizeTier?.currentPrizes.first || 1500).toLocaleString()} Cash</Badge>
                    </div>
                    <h3 className="font-display font-bold text-lg mt-1">Win Cash Prizes</h3>
                  </div>
                </div>
                <p className="text-sm text-muted-foreground flex-1 text-center sm:text-left">
                  Complete ALL 30 challenges with 90%+ AI scores. First 3 winners take home cash prizes. 1st place wins ${(prizeTier?.currentPrizes.first || 1500).toLocaleString()}. Contest resets every 3 months.
                </p>
                <Link href="/pricing">
                  <Button variant="outline" className="border-amber-500/50 text-amber-400 shrink-0" data-testid="button-contest-details">
                    Get Pro <ArrowRight className="w-4 h-4 ml-1" />
                  </Button>
                </Link>
              </div>

              <div className="space-y-2" data-testid="contest-progress-bar">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <Target className="w-4 h-4 text-amber-400" />
                    <span className="text-sm font-medium text-amber-200">Your Progress</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-amber-300" data-testid="text-progress-count">
                      {completed} / {totalRequired}
                    </span>
                    <span className="text-xs text-muted-foreground">challenges with 90%+</span>
                  </div>
                </div>
                <div className="w-full h-3 rounded-full bg-amber-950/80 border border-amber-500/20 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      background: progressPct >= 100
                        ? "linear-gradient(90deg, #22c55e, #4ade80)"
                        : "linear-gradient(90deg, #f59e0b, #ef4444)",
                    }}
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.max(progressPct, 2)}%` }}
                    transition={{ duration: 1, ease: "easeOut", delay: 0.3 }}
                  />
                </div>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <p className="text-xs text-muted-foreground">
                    {progressPct === 0
                      ? "Start solving challenges to begin your journey"
                      : progressPct >= 100
                        ? "You've qualified! Submit your application for the Grand Prize!"
                        : `${100 - progressPct}% to go - keep grinding!`}
                  </p>
                  {progressPct > 0 && progressPct < 100 && (
                    <div className="flex items-center gap-1">
                      <Zap className="w-3 h-3 text-amber-400" />
                      <span className="text-xs text-amber-300 font-medium">
                        {totalRequired - completed} more to win
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </Card>
        </motion.div>

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-3xl font-display font-bold mb-2">Available Challenges</h1>
            <p className="text-muted-foreground">Select a challenge to prove your skills.</p>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search challenges..." 
                className="pl-10 bg-card border-white/10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            <CreateChallengeDialog />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-card/30 animate-pulse border border-white/5" />
            ))}
          </div>
        ) : (
          <>
            {filteredChallenges && filteredChallenges.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredChallenges.map((challenge, i) => (
                  <motion.div
                    key={challenge.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.05 }}
                  >
                    <ChallengeCard challenge={challenge} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-card/30 rounded-3xl border border-white/5">
                <p className="text-muted-foreground text-lg">No challenges found matching your search.</p>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}

function CreateChallengeDialog() {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useCreateChallenge();
  const { toast } = useToast();
  
  const form = useForm<CreateChallengeRequest>({
    resolver: zodResolver(insertChallengeSchema),
    defaultValues: {
      title: "",
      description: "",
      difficulty: "Easy",
      category: "Frontend",
      points: 100,
    }
  });

  const onSubmit = (data: CreateChallengeRequest) => {
    mutate(data, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
        toast({ title: "Success", description: "Challenge created successfully!" });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to create challenge", variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
          <Plus className="w-4 h-4 mr-2" /> New Challenge
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg bg-card border-white/10">
        <DialogHeader>
          <DialogTitle>Create New Challenge</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input {...form.register("title")} placeholder="e.g. Build a Responsive Navbar" />
            {form.formState.errors.title && <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>}
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Input {...form.register("category")} placeholder="e.g. React" />
            </div>
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select onValueChange={(val) => form.setValue("difficulty", val)} defaultValue="Easy">
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Easy">Easy</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Points</Label>
            <Input 
              type="number" 
              {...form.register("points", { valueAsNumber: true })} 
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea 
              {...form.register("description")} 
              placeholder="Describe the challenge requirements..." 
              className="min-h-[120px]"
            />
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isPending} className="bg-primary text-primary-foreground">
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Challenge
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
