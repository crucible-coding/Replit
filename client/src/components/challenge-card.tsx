import { Link } from "wouter";
import { type Challenge } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, Trophy, Lock, Crown } from "lucide-react";

interface ChallengeCardProps {
  challenge: Challenge;
}

export function ChallengeCard({ challenge }: ChallengeCardProps) {
  const difficultyColor = {
    Easy: "bg-green-500/10 text-green-500 border-green-500/20",
    Medium: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    Hard: "bg-red-500/10 text-red-500 border-red-500/20",
  }[challenge.difficulty] || "bg-primary/10 text-primary border-primary/20";

  return (
    <Card 
      data-testid={`card-challenge-${challenge.id}`}
      className={`bg-card border-border/50 hover:border-primary/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/5 relative ${challenge.isPremium ? 'border-amber-500/30' : ''}`}
    >
      {challenge.isPremium && (
        <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-500 to-amber-600 text-black text-xs font-bold px-3 py-1 rounded-bl-lg rounded-tr-lg flex items-center gap-1">
          <Crown className="w-3 h-3" /> PRO
        </div>
      )}
      <CardHeader>
        <div className="flex justify-between items-start mb-2">
          <Badge variant="outline" className={difficultyColor}>
            {challenge.difficulty}
          </Badge>
          <div className="flex items-center gap-1 text-primary text-sm font-medium">
            <Trophy className="w-4 h-4" />
            <span>{challenge.points} XP</span>
          </div>
        </div>
        <CardTitle className="font-display text-xl group-hover:text-primary transition-colors line-clamp-1">
          {challenge.title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-sm line-clamp-3">
          {challenge.description}
        </p>
        <Badge variant="secondary" className="mt-3 text-xs">
          {challenge.category}
        </Badge>
      </CardContent>
      <CardFooter className="pt-2">
        <Link href={`/challenge/${challenge.id}`} className="w-full">
          <Button 
            data-testid={`button-start-challenge-${challenge.id}`}
            className={`w-full transition-all duration-300 ${
              challenge.isPremium 
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-black'
                : 'bg-secondary hover:bg-secondary/80 text-secondary-foreground group-hover:bg-primary group-hover:text-primary-foreground'
            }`}
          >
            {challenge.isPremium ? (
              <>
                <Lock className="w-4 h-4 mr-2" /> Unlock Challenge
              </>
            ) : (
              <>
                Accept Challenge <ArrowRight className="w-4 h-4 ml-2" />
              </>
            )}
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
