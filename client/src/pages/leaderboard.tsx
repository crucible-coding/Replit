import { useLeaderboard } from "@/hooks/use-leaderboard";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Medal, Trophy, Crown } from "lucide-react";
import { motion } from "framer-motion";

export default function Leaderboard() {
  const { data: leaderboard, isLoading } = useLeaderboard();

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12">
        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">Global Leaderboard</h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto">
            The elite developers who have forged their legacy in the Crucible.
          </p>
        </div>

        {/* Top 3 Podium */}
        {!isLoading && leaderboard && leaderboard.length >= 3 && (
          <div className="flex flex-col md:flex-row justify-center items-end gap-6 mb-16 px-4">
            {/* 2nd Place */}
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="order-2 md:order-1 flex flex-col items-center w-full md:w-48"
            >
              <div className="w-20 h-20 rounded-full border-4 border-slate-400 bg-card mb-4 flex items-center justify-center relative shadow-[0_0_20px_rgba(148,163,184,0.3)]">
                <span className="text-2xl font-bold text-slate-400">2</span>
              </div>
              <div className="bg-card border border-white/5 p-4 rounded-xl w-full text-center">
                <div className="font-bold truncate">{leaderboard[1].username}</div>
                <div className="text-primary font-mono font-bold">{leaderboard[1].totalPoints} XP</div>
              </div>
            </motion.div>

            {/* 1st Place */}
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              className="order-1 md:order-2 flex flex-col items-center w-full md:w-56 mb-8 md:mb-0"
            >
              <Crown className="w-12 h-12 text-yellow-500 mb-4 drop-shadow-[0_0_10px_rgba(234,179,8,0.5)]" />
              <div className="w-24 h-24 rounded-full border-4 border-yellow-500 bg-card mb-4 flex items-center justify-center relative shadow-[0_0_30px_rgba(234,179,8,0.3)]">
                <span className="text-4xl font-bold text-yellow-500">1</span>
              </div>
              <div className="bg-gradient-to-b from-yellow-500/20 to-card border border-yellow-500/30 p-6 rounded-xl w-full text-center relative overflow-hidden">
                <div className="absolute inset-0 bg-yellow-500/5 animate-pulse" />
                <div className="font-bold text-lg truncate relative z-10">{leaderboard[0].username}</div>
                <div className="text-yellow-500 font-mono font-bold text-xl relative z-10">{leaderboard[0].totalPoints} XP</div>
              </div>
            </motion.div>

            {/* 3rd Place */}
            <motion.div 
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
              className="order-3 flex flex-col items-center w-full md:w-48"
            >
              <div className="w-20 h-20 rounded-full border-4 border-amber-700 bg-card mb-4 flex items-center justify-center relative shadow-[0_0_20px_rgba(180,83,9,0.3)]">
                <span className="text-2xl font-bold text-amber-700">3</span>
              </div>
              <div className="bg-card border border-white/5 p-4 rounded-xl w-full text-center">
                <div className="font-bold truncate">{leaderboard[2].username}</div>
                <div className="text-primary font-mono font-bold">{leaderboard[2].totalPoints} XP</div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Full List */}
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
      </div>
    </Layout>
  );
}
