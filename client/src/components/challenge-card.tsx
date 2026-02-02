import { Link } from "wouter";
import { type Challenge } from "@shared/schema";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ArrowRight, Trophy, Code2 } from "lucide-react";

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
    <Card className="bg-card border-border/50 hover:border-primary/50 transition-all duration-300 group hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/5">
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
      </CardContent>
      <CardFooter className="pt-2">
        <Link href={`/challenge/${challenge.id}`} className="w-full">
          <Button className="w-full bg-secondary hover:bg-secondary/80 text-secondary-foreground group-hover:bg-primary group-hover:text-primary-foreground transition-all duration-300">
            Accept Challenge <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
