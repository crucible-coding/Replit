import { useLeaderboard } from "@/hooks/use-leaderboard";
import { Layout } from "@/components/layout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Crown, Trophy, Target, Clock, Flame, Award, CheckCircle, Star, TrendingUp, Users } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

type Racer = {
  rank: number;
  userId: string;
  name: string;
  profileImage: string | null;
  qualifyingChallenges: number;
  totalRequired: number;
  percentage: number;
  bestScore: number;
};

type PrizeTier = {
  current: "base" | "high";
  activeSubscribers: number;
  threshold: number;
  basePrizes: { first: number; second: number; third: number; total: number };
  highPrizes: { first: number; second: number; third: number; total: number };
  currentPrizes: { first: number; second: number; third: number; total: number };
};

type RaceData = {
  racers: Racer[];
  season: {
    name: string;
    seasonNumber: number;
    startDate: string;
    endDate: string | null;
    prizeAmount: number;
    active: boolean;
    payoutAfter: string | null;
  } | null;
  prizeTier?: PrizeTier;
};

type PastWinner = {
  place: number;
  name: string;
  score: number;
  challenges: number;
  prize: string;
  avatar: string | null;
};

type PastSeason = {
  name: string;
  seasonNumber: number;
  startDate: string;
  endDate: string;
  prizeAmount: number;
  winners: PastWinner[];
};

export default function Leaderboard() {
  const { data: leaderboard, isLoading } = useLeaderboard();
  const { data: raceData } = useQuery<RaceData>({ queryKey: ["/api/contest/race"] });
  const { data: pastWinners } = useQuery<PastSeason[]>({ queryKey: ["/api/contest/past-winners"] });
  const [view, setView] = useState<"race" | "xp" | "winners">("race");

  const season = raceData?.season;
  const racers = raceData?.racers || [];
  const prizeTier = raceData?.prizeTier;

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
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4" data-testid="text-leaderboard-title">
            {view === "race" ? "Grand Prize Race" : view === "winners" ? "Hall of Fame" : "Global Leaderboard"}
          </h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            {view === "race"
              ? "First 3 to complete all 30 challenges with 90%+ scores win cash prizes."
              : view === "winners"
              ? "Proven winners who conquered the Crucible and claimed their prizes."
              : "The elite developers who have forged their legacy in the Crucible."}
          </p>
        </div>

        <div className="flex justify-center gap-2 mb-8 flex-wrap">
          <Button
            variant={view === "race" ? "default" : "outline"}
            onClick={() => setView("race")}
            data-testid="button-view-race"
          >
            <Trophy className="w-4 h-4 mr-2" /> Contest Race
          </Button>
          <Button
            variant={view === "winners" ? "default" : "outline"}
            onClick={() => setView("winners")}
            data-testid="button-view-winners"
          >
            <Award className="w-4 h-4 mr-2" /> Past Winners
          </Button>
          <Button
            variant={view === "xp" ? "default" : "outline"}
            onClick={() => setView("xp")}
            data-testid="button-view-xp"
          >
            <Flame className="w-4 h-4 mr-2" /> XP Rankings
          </Button>
        </div>

        {view === "race" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {season && (
              <Card className="max-w-4xl mx-auto mb-8 p-5 bg-gradient-to-r from-amber-950/60 via-orange-950/40 to-amber-950/60 border-amber-500/30">
                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Crown className="w-8 h-8 text-amber-400" />
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h2 className="font-display font-bold text-lg">{season.name}</h2>
                        <Badge className="bg-amber-500 text-black">${season.prizeAmount.toLocaleString()} Prize</Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        Winners announced and paid after the season ends
                      </p>
                    </div>
                  </div>
                  {daysLeft !== null && (
                    <div className="flex items-center gap-2 shrink-0">
                      <Clock className="w-4 h-4 text-amber-400" />
                      <span className="text-sm font-bold text-amber-300" data-testid="text-days-remaining">
                        {daysLeft === 0 ? "Season ending soon!" : `${daysLeft} days remaining`}
                      </span>
                    </div>
                  )}
                </div>
              </Card>
            )}

            {prizeTier && (
              <Card className="max-w-4xl mx-auto mb-8 p-5 border-primary/20" data-testid="card-prize-tier">
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <TrendingUp className="w-6 h-6 text-primary shrink-0" />
                      <div>
                        <h3 className="font-display font-bold">Prize Pool Growth</h3>
                        <p className="text-xs text-muted-foreground">
                          More subscribers = bigger prizes for everyone
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm font-medium" data-testid="text-subscriber-count">
                        {prizeTier.activeSubscribers} / {prizeTier.threshold} subscribers
                      </span>
                    </div>
                  </div>

                  <div className="w-full h-3 rounded-full bg-muted overflow-hidden">
                    <motion.div
                      className={`h-full rounded-full ${prizeTier.current === "high" ? "bg-green-500" : "bg-primary"}`}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min((prizeTier.activeSubscribers / prizeTier.threshold) * 100, 100)}%` }}
                      transition={{ duration: 1, ease: "easeOut" }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className={`rounded-md p-3 border ${prizeTier.current === "base" ? "border-primary/30 bg-primary/5" : "border-muted"}`}>
                      <div className="text-xs text-muted-foreground mb-1">Base Tier</div>
                      <div className="font-bold text-lg" data-testid="text-base-total">${prizeTier.basePrizes.total.toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">
                        ${prizeTier.basePrizes.first.toLocaleString()} / ${prizeTier.basePrizes.second.toLocaleString()} / ${prizeTier.basePrizes.third.toLocaleString()}
                      </div>
                    </div>
                    <div className={`rounded-md p-3 border ${prizeTier.current === "high" ? "border-green-500/30 bg-green-500/5" : "border-muted"}`}>
                      <div className="flex items-center gap-1">
                        <span className="text-xs text-muted-foreground mb-1">
                          {prizeTier.current === "high" ? "Active" : `At ${prizeTier.threshold} subscribers`}
                        </span>
                        {prizeTier.current === "high" && <CheckCircle className="w-3 h-3 text-green-500 mb-1" />}
                      </div>
                      <div className="font-bold text-lg" data-testid="text-high-total">${prizeTier.highPrizes.total.toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">
                        ${prizeTier.highPrizes.first.toLocaleString()} / ${prizeTier.highPrizes.second.toLocaleString()} / ${prizeTier.highPrizes.third.toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {racers.length > 0 && (
              <div className="flex flex-col md:flex-row justify-center items-end gap-6 mb-12 px-4">
                {racers.length >= 2 && (
                  <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.2 }}
                    className="order-2 md:order-1 flex flex-col items-center w-full md:w-48"
                  >
                    <div className="w-20 h-20 rounded-full border-4 border-slate-400 bg-card mb-4 flex items-center justify-center shadow-[0_0_20px_rgba(148,163,184,0.3)]">
                      {racers[1].profileImage ? (
                        <img src={racers[1].profileImage} className="w-full h-full rounded-full object-cover" alt="" />
                      ) : (
                        <span className="text-2xl font-bold text-slate-400">2</span>
                      )}
                    </div>
                    <div className="bg-card border border-white/5 p-4 rounded-md w-full text-center">
                      <div className="font-bold truncate">{racers[1].name}</div>
                      <div className="text-sm text-muted-foreground">{racers[1].qualifyingChallenges}/30 challenges</div>
                      <div className="w-full h-2 rounded-full bg-white/10 mt-2 overflow-hidden">
                        <div className="h-full rounded-full bg-slate-400" style={{ width: `${racers[1].percentage}%` }} />
                      </div>
                    </div>
                  </motion.div>
                )}

                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="order-1 md:order-2 flex flex-col items-center w-full md:w-56 mb-8 md:mb-0"
                >
                  <Crown className="w-12 h-12 text-yellow-500 mb-4 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
                  <div className="w-24 h-24 rounded-full border-4 border-yellow-500 bg-card mb-4 flex items-center justify-center shadow-[0_0_30px_rgba(234,179,8,0.3)]">
                    {racers[0].profileImage ? (
                      <img src={racers[0].profileImage} className="w-full h-full rounded-full object-cover" alt="" />
                    ) : (
                      <span className="text-4xl font-bold text-yellow-500">1</span>
                    )}
                  </div>
                  <div className="bg-gradient-to-b from-yellow-500/20 to-card border border-yellow-500/30 p-6 rounded-md w-full text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-yellow-500/5 animate-pulse" />
                    <div className="font-bold text-lg truncate relative z-10">{racers[0].name}</div>
                    <div className="text-yellow-500 font-mono font-bold text-xl relative z-10">
                      {racers[0].qualifyingChallenges}/30
                    </div>
                    <div className="w-full h-2 rounded-full bg-white/10 mt-2 relative z-10 overflow-hidden">
                      <div className="h-full rounded-full bg-yellow-500" style={{ width: `${racers[0].percentage}%` }} />
                    </div>
                  </div>
                </motion.div>

                {racers.length >= 3 && (
                  <motion.div
                    initial={{ opacity: 0, y: 50 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.4 }}
                    className="order-3 flex flex-col items-center w-full md:w-48"
                  >
                    <div className="w-20 h-20 rounded-full border-4 border-amber-700 bg-card mb-4 flex items-center justify-center shadow-[0_0_20px_rgba(180,83,9,0.3)]">
                      {racers[2].profileImage ? (
                        <img src={racers[2].profileImage} className="w-full h-full rounded-full object-cover" alt="" />
                      ) : (
                        <span className="text-2xl font-bold text-amber-700">3</span>
                      )}
                    </div>
                    <div className="bg-card border border-white/5 p-4 rounded-md w-full text-center">
                      <div className="font-bold truncate">{racers[2].name}</div>
                      <div className="text-sm text-muted-foreground">{racers[2].qualifyingChallenges}/30 challenges</div>
                      <div className="w-full h-2 rounded-full bg-white/10 mt-2 overflow-hidden">
                        <div className="h-full rounded-full bg-amber-700" style={{ width: `${racers[2].percentage}%` }} />
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            )}

            <Card className="bg-card/50 backdrop-blur border-white/10 max-w-4xl mx-auto overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-white/5">
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead className="w-[80px] text-center">Rank</TableHead>
                      <TableHead>Challenger</TableHead>
                      <TableHead className="text-center">Progress</TableHead>
                      <TableHead className="text-right">Best Score</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {racers.length === 0 ? (
                      <TableRow className="border-white/5">
                        <TableCell colSpan={4} className="text-center py-12 text-muted-foreground">
                          <Target className="w-8 h-8 mx-auto mb-3 opacity-50" />
                          <p>No challengers in the race yet. Be the first to submit a solution with 90%+!</p>
                        </TableCell>
                      </TableRow>
                    ) : (
                      racers.map((racer) => (
                        <TableRow key={racer.userId} className="border-white/5 hover:bg-white/5" data-testid={`row-racer-${racer.rank}`}>
                          <TableCell className="text-center">
                            {racer.rank <= 3 ? (
                              <Badge className={
                                racer.rank === 1 ? "bg-yellow-500 text-black" :
                                racer.rank === 2 ? "bg-slate-400 text-black" :
                                "bg-amber-700 text-white"
                              }>
                                #{racer.rank}
                              </Badge>
                            ) : (
                              <span className="font-mono text-muted-foreground">#{racer.rank}</span>
                            )}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary overflow-hidden">
                                {racer.profileImage ? (
                                  <img src={racer.profileImage} className="w-full h-full object-cover" alt="" />
                                ) : (
                                  racer.name[0]?.toUpperCase()
                                )}
                              </div>
                              <span className="font-medium">{racer.name}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <div className="flex-1 h-2 rounded-full bg-white/10 overflow-hidden">
                                <motion.div
                                  className="h-full rounded-full"
                                  style={{
                                    background: racer.percentage >= 100
                                      ? "linear-gradient(90deg, #22c55e, #4ade80)"
                                      : racer.percentage >= 50
                                        ? "linear-gradient(90deg, #f59e0b, #fbbf24)"
                                        : "linear-gradient(90deg, #ef4444, #f87171)",
                                  }}
                                  initial={{ width: 0 }}
                                  animate={{ width: `${Math.max(racer.percentage, 3)}%` }}
                                  transition={{ duration: 0.8, delay: racer.rank * 0.05 }}
                                />
                              </div>
                              <span className="text-xs font-mono font-bold w-16 text-right">
                                {racer.qualifyingChallenges}/{racer.totalRequired}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-primary">
                            {racer.bestScore}%
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>

            {season && (
              <div className="max-w-4xl mx-auto mt-6 text-center">
                <p className="text-xs text-muted-foreground">
                  Winners are announced and prizes are paid out after the season ends
                  {season.endDate ? ` on ${new Date(season.endDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}` : ""}.
                  No early payouts. Keep grinding!
                </p>
              </div>
            )}
          </motion.div>
        )}

        {view === "winners" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <div className="max-w-4xl mx-auto mb-8 text-center">
              <div className="flex items-center justify-center gap-2 mb-2">
                <CheckCircle className="w-5 h-5 text-green-500" />
                <span className="text-sm font-medium text-green-500">
                  ${pastWinners?.reduce((sum, s) => sum + s.prizeAmount, 0)?.toLocaleString() || "30,000"}+ in prizes paid out
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                Every season, the top 3 challengers who complete all 30 challenges with 90%+ scores win cash prizes.
              </p>
            </div>

            <div className="max-w-4xl mx-auto space-y-8">
              {pastWinners?.map((season) => (
                <motion.div
                  key={season.seasonNumber}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: season.seasonNumber * 0.1 }}
                >
                  <Card className="overflow-hidden">
                    <div className="bg-gradient-to-r from-amber-950/60 via-orange-950/40 to-amber-950/60 p-4 border-b border-amber-500/20">
                      <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Trophy className="w-6 h-6 text-amber-400" />
                          <div>
                            <h3 className="font-display font-bold">{season.name}</h3>
                            <p className="text-xs text-muted-foreground">
                              {new Date(season.startDate).toLocaleDateString("en-US", { month: "short", year: "numeric" })} - {new Date(season.endDate).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <Badge className="bg-green-600 text-white">
                            <CheckCircle className="w-3 h-3 mr-1" /> Paid Out
                          </Badge>
                          <Badge className="bg-amber-500 text-black">${season.prizeAmount.toLocaleString()} Prize Pool</Badge>
                        </div>
                      </div>
                    </div>
                    <CardContent className="p-0">
                      <div className="divide-y divide-border">
                        {season.winners.map((winner) => (
                          <div
                            key={winner.place}
                            className="flex items-center gap-4 p-4"
                            data-testid={`past-winner-s${season.seasonNumber}-p${winner.place}`}
                          >
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center shrink-0 ${
                              winner.place === 1 ? "bg-yellow-500/20 border-2 border-yellow-500 shadow-[0_0_15px_rgba(234,179,8,0.3)]" :
                              winner.place === 2 ? "bg-slate-400/20 border-2 border-slate-400" :
                              "bg-amber-700/20 border-2 border-amber-700"
                            }`}>
                              {winner.place === 1 ? (
                                <Crown className="w-6 h-6 text-yellow-500" />
                              ) : (
                                <Star className="w-5 h-5 text-muted-foreground" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-bold">{winner.name}</span>
                              </div>
                              <p className="text-xs text-muted-foreground mt-0.5">
                                {winner.challenges}/30 challenges completed with {winner.score}% avg score
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="text-sm font-bold text-green-500">{winner.prize}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))}
            </div>

            <div className="max-w-4xl mx-auto mt-8 text-center">
              <Card className="p-6 bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 border-primary/20">
                <h3 className="font-display font-bold text-lg mb-2">Your Name Could Be Next</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  The current season is live. Complete all 30 challenges with 90%+ scores to claim your spot.
                </p>
                <Button onClick={() => setView("race")} data-testid="button-join-race">
                  <Trophy className="w-4 h-4 mr-2" /> View Current Race
                </Button>
              </Card>
            </div>
          </motion.div>
        )}

        {view === "xp" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {!isLoading && leaderboard && leaderboard.length >= 3 && (
              <div className="flex flex-col md:flex-row justify-center items-end gap-6 mb-16 px-4">
                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="order-2 md:order-1 flex flex-col items-center w-full md:w-48"
                >
                  <div className="w-20 h-20 rounded-full border-4 border-slate-400 bg-card mb-4 flex items-center justify-center shadow-[0_0_20px_rgba(148,163,184,0.3)]">
                    <span className="text-2xl font-bold text-slate-400">2</span>
                  </div>
                  <div className="bg-card border border-white/5 p-4 rounded-md w-full text-center">
                    <div className="font-bold truncate">{leaderboard[1].username}</div>
                    <div className="text-primary font-mono font-bold">{leaderboard[1].totalPoints} XP</div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="order-1 md:order-2 flex flex-col items-center w-full md:w-56 mb-8 md:mb-0"
                >
                  <Crown className="w-12 h-12 text-yellow-500 mb-4 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
                  <div className="w-24 h-24 rounded-full border-4 border-yellow-500 bg-card mb-4 flex items-center justify-center shadow-[0_0_30px_rgba(234,179,8,0.3)]">
                    <span className="text-4xl font-bold text-yellow-500">1</span>
                  </div>
                  <div className="bg-gradient-to-b from-yellow-500/20 to-card border border-yellow-500/30 p-6 rounded-md w-full text-center relative overflow-hidden">
                    <div className="absolute inset-0 bg-yellow-500/5 animate-pulse" />
                    <div className="font-bold text-lg truncate relative z-10">{leaderboard[0].username}</div>
                    <div className="text-yellow-500 font-mono font-bold text-xl relative z-10">{leaderboard[0].totalPoints} XP</div>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 50 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="order-3 flex flex-col items-center w-full md:w-48"
                >
                  <div className="w-20 h-20 rounded-full border-4 border-amber-700 bg-card mb-4 flex items-center justify-center shadow-[0_0_20px_rgba(180,83,9,0.3)]">
                    <span className="text-2xl font-bold text-amber-700">3</span>
                  </div>
                  <div className="bg-card border border-white/5 p-4 rounded-md w-full text-center">
                    <div className="font-bold truncate">{leaderboard[2].username}</div>
                    <div className="text-primary font-mono font-bold">{leaderboard[2].totalPoints} XP</div>
                  </div>
                </motion.div>
              </div>
            )}

            <Card className="bg-card/50 backdrop-blur border-white/10 max-w-4xl mx-auto overflow-hidden">
              <CardContent className="p-0">
                <Table>
                  <TableHeader className="bg-white/5">
                    <TableRow className="border-white/5 hover:bg-transparent">
                      <TableHead className="w-[100px] text-center">Rank</TableHead>
                      <TableHead>Challenger</TableHead>
                      <TableHead className="text-right">Total XP</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isLoading ? (
                      [...Array(5)].map((_, i) => (
                        <TableRow key={i} className="border-white/5">
                          <TableCell><div className="h-6 w-8 bg-white/5 rounded animate-pulse mx-auto" /></TableCell>
                          <TableCell><div className="h-6 w-32 bg-white/5 rounded animate-pulse" /></TableCell>
                          <TableCell><div className="h-6 w-16 bg-white/5 rounded animate-pulse ml-auto" /></TableCell>
                        </TableRow>
                      ))
                    ) : (
                      leaderboard?.map((entry) => (
                        <TableRow key={entry.username} className="border-white/5 hover:bg-white/5">
                          <TableCell className="text-center font-mono text-muted-foreground">
                            #{entry.rank}
                          </TableCell>
                          <TableCell className="font-medium">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-xs font-bold text-primary">
                                {entry.username[0].toUpperCase()}
                              </div>
                              {entry.username}
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-mono font-bold text-primary">
                            {entry.totalPoints.toLocaleString()}
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </Layout>
  );
}
