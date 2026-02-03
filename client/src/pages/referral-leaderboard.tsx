import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useQuery } from "@tanstack/react-query";
import { Users, Crown, Medal, Trophy, Share2, ArrowRight } from "lucide-react";
import { motion } from "framer-motion";
import { Link } from "wouter";

interface ReferralLeader {
  rank: number;
  id: string;
  name: string;
  emoji: string;
  referralCount: number;
}

export default function ReferralLeaderboard() {
  const { data, isLoading } = useQuery<{ leaderboard: ReferralLeader[] }>({
    queryKey: ['/api/leaderboard/referrals'],
  });

  const getRankIcon = (rank: number) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-amber-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-300" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-amber-600" />;
    return <span className="text-muted-foreground font-mono">#{rank}</span>;
  };

  const getRankStyle = (rank: number) => {
    if (rank === 1) return "bg-gradient-to-r from-amber-500/20 to-amber-600/10 border-amber-500/30";
    if (rank === 2) return "bg-gradient-to-r from-gray-400/20 to-gray-500/10 border-gray-400/30";
    if (rank === 3) return "bg-gradient-to-r from-amber-700/20 to-amber-800/10 border-amber-700/30";
    return "bg-card border-white/10";
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-3xl">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            <Users className="w-3 h-3 mr-1" /> Ambassador Leaderboard
          </Badge>
          <h1 className="text-4xl md:text-5xl font-display font-bold mb-4">
            Top <span className="text-primary">Referrers</span>
          </h1>
          <p className="text-muted-foreground text-lg max-w-xl mx-auto">
            The developers who are spreading the word and bringing the real ones to Crucible.
          </p>
        </motion.div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <Card key={i} className="p-6 bg-card border-white/10 animate-pulse">
                <div className="h-8 bg-muted rounded w-full" />
              </Card>
            ))}
          </div>
        ) : data?.leaderboard && data.leaderboard.length > 0 ? (
          <div className="space-y-4">
            {data.leaderboard.map((leader, index) => (
              <motion.div
                key={leader.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
              >
                <Card className={`p-6 border ${getRankStyle(leader.rank)}`}>
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-full bg-background/50 flex items-center justify-center text-2xl">
                      {leader.emoji}
                    </div>
                    <div className="flex-grow">
                      <div className="flex items-center gap-2">
                        {getRankIcon(leader.rank)}
                        <span className="font-display font-bold text-lg">{leader.name}</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-display font-bold text-primary">
                        {leader.referralCount}
                      </div>
                      <div className="text-xs text-muted-foreground">referrals</div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        ) : (
          <Card className="p-12 text-center bg-card border-white/10">
            <Trophy className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-display font-bold mb-2">Be the First!</h3>
            <p className="text-muted-foreground mb-6">
              No one has made the leaderboard yet. Start referring friends to claim your spot!
            </p>
            <Link href="/referral">
              <Button className="bg-primary" data-testid="button-get-referral-empty">
                <Share2 className="w-4 h-4 mr-2" /> Get Your Referral Link
              </Button>
            </Link>
          </Card>
        )}

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="mt-12 text-center"
        >
          <Card className="p-8 bg-gradient-to-br from-primary/10 to-amber-500/5 border-primary/20">
            <h3 className="text-xl font-display font-bold mb-2">Want to climb the ranks?</h3>
            <p className="text-muted-foreground mb-6">
              Share Crucible with your friends. Earn free Pro months and become a top ambassador.
            </p>
            <Link href="/referral">
              <Button className="bg-primary" data-testid="button-start-referring">
                Start Referring <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </Card>
        </motion.div>
      </div>
    </Layout>
  );
}
