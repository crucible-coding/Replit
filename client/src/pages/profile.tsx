import { useAuth } from "@/hooks/use-auth";
import { useSubmissions } from "@/hooks/use-submissions";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { format } from "date-fns";
import { Trophy, Clock, CheckCircle2, XCircle, Loader2, Pencil } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const AVATAR_EMOJIS = [
  "🔥", "⚡", "🚀", "💻", "🎯", "🏆", "💎", "🦄",
  "🐉", "🦅", "🦁", "🐺", "🦊", "🐱", "🐶", "🐼",
  "👨‍💻", "👩‍💻", "🧙‍♂️", "🥷", "🤖", "👾", "🎮", "🕹️",
  "⭐", "🌟", "✨", "💫", "🌙", "☀️", "🌈", "🎨"
];

export default function Profile() {
  const { user, refetchUser } = useAuth();
  const { data: submissions, isLoading } = useSubmissions();
  const { toast } = useToast();
  const [emojiOpen, setEmojiOpen] = useState(false);

  const updateEmojiMutation = useMutation({
    mutationFn: async (emoji: string) => {
      await apiRequest("PATCH", "/api/user/profile", { profileEmoji: emoji });
    },
    onSuccess: () => {
      refetchUser();
      toast({ title: "Profile updated!", description: "Your avatar emoji has been changed." });
      setEmojiOpen(false);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to update profile", variant: "destructive" });
    }
  });

  if (!user) return null;

  // Calculate stats
  const approved = submissions?.filter(s => s.status === 'approved') || [];
  const pending = submissions?.filter(s => s.status === 'pending') || [];
  const totalPoints = approved.reduce((acc, curr) => acc + (curr.challenge?.points || 0), 0);
  const currentEmoji = user.profileEmoji || "🔥";

  const statusColors = {
    pending: "bg-yellow-500/10 text-yellow-500 border-yellow-500/20",
    approved: "bg-green-500/10 text-green-500 border-green-500/20",
    rejected: "bg-red-500/10 text-red-500 border-red-500/20",
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-5xl">
        {/* Profile Header */}
        <div className="flex flex-col md:flex-row items-center gap-8 mb-12">
          <Popover open={emojiOpen} onOpenChange={setEmojiOpen}>
            <PopoverTrigger asChild>
              <button 
                className="relative w-24 h-24 md:w-32 md:h-32 rounded-full bg-gradient-to-br from-primary to-orange-600 flex items-center justify-center shadow-2xl shadow-primary/20 group cursor-pointer"
                data-testid="button-change-avatar"
              >
                <span className="text-4xl md:text-5xl">{currentEmoji}</span>
                <div className="absolute inset-0 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                  <Pencil className="w-6 h-6 text-white" />
                </div>
              </button>
            </PopoverTrigger>
            <PopoverContent className="w-72 p-4" align="start">
              <h4 className="font-semibold mb-3">Choose your avatar</h4>
              <div className="grid grid-cols-8 gap-2">
                {AVATAR_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    onClick={() => updateEmojiMutation.mutate(emoji)}
                    disabled={updateEmojiMutation.isPending}
                    className={`text-2xl p-1 rounded hover:bg-primary/20 transition-colors ${
                      currentEmoji === emoji ? 'bg-primary/30 ring-2 ring-primary' : ''
                    }`}
                    data-testid={`emoji-option-${emoji}`}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </PopoverContent>
          </Popover>
          <div className="text-center md:text-left">
            <h1 className="text-3xl md:text-4xl font-display font-bold mb-2">{user.firstName} {user.lastName}</h1>
            <p className="text-muted-foreground mb-4">Joined {format(new Date(user.createdAt || new Date()), 'MMMM yyyy')}</p>
            <div className="flex items-center justify-center md:justify-start gap-4">
              <Badge variant="outline" className="px-3 py-1 bg-white/5 border-white/10">
                Member
              </Badge>
            </div>
          </div>
          
          <div className="ml-auto flex gap-4 md:gap-8">
            <div className="text-center">
              <div className="text-3xl font-display font-bold text-primary mb-1">{totalPoints}</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Total XP</div>
            </div>
            <div className="text-center">
              <div className="text-3xl font-display font-bold text-foreground mb-1">{approved.length}</div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">Completed</div>
            </div>
          </div>
        </div>

        {/* Content Tabs */}
        <Tabs defaultValue="history" className="space-y-6">
          <TabsList className="bg-card border border-white/10 p-1 w-full md:w-auto">
            <TabsTrigger value="history" className="flex-1 md:w-32">History</TabsTrigger>
            <TabsTrigger value="stats" className="flex-1 md:w-32">Stats</TabsTrigger>
          </TabsList>

          <TabsContent value="history">
            <Card className="bg-card/50 backdrop-blur border-white/10">
              <CardHeader>
                <CardTitle>Submission History</CardTitle>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <div className="py-8 text-center"><Loader2 className="w-6 h-6 animate-spin mx-auto text-primary" /></div>
                ) : submissions && submissions.length > 0 ? (
                  <div className="space-y-4">
                    {submissions.map((sub, i) => (
                      <motion.div 
                        key={sub.id}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.05 }}
                        className="flex flex-col md:flex-row md:items-center justify-between p-4 rounded-xl bg-white/5 border border-white/5 hover:border-primary/20 transition-colors gap-4"
                      >
                        <div className="flex items-start gap-4">
                          <div className={`p-2 rounded-lg mt-1 ${
                            sub.status === 'approved' ? 'bg-green-500/20 text-green-500' :
                            sub.status === 'rejected' ? 'bg-red-500/20 text-red-500' :
                            'bg-yellow-500/20 text-yellow-500'
                          }`}>
                            {sub.status === 'approved' ? <CheckCircle2 className="w-5 h-5" /> :
                             sub.status === 'rejected' ? <XCircle className="w-5 h-5" /> :
                             <Clock className="w-5 h-5" />}
                          </div>
                          <div>
                            <h4 className="font-bold text-lg mb-1">{sub.challenge?.title || "Unknown Challenge"}</h4>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span>Submitted {format(new Date(sub.createdAt || new Date()), 'MMM d, yyyy')}</span>
                              {sub.feedback && (
                                <>
                                  <span>•</span>
                                  <span className="text-foreground italic">"{sub.feedback}"</span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 self-end md:self-center">
                          <span className="font-mono font-bold text-primary">+{sub.challenge?.points || 0} XP</span>
                          <Badge variant="outline" className={`capitalize ${statusColors[sub.status as keyof typeof statusColors]}`}>
                            {sub.status}
                          </Badge>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-12 text-muted-foreground">
                    <Trophy className="w-12 h-12 mx-auto mb-4 opacity-20" />
                    <p>No submissions yet. Start a challenge!</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="stats">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-card/50 border-white/10">
                <CardHeader><CardTitle>Performance</CardTitle></CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                    <span className="text-muted-foreground">Completion Rate</span>
                    <span className="font-mono font-bold">
                      {submissions?.length ? Math.round((approved.length / submissions.length) * 100) : 0}%
                    </span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-white/5 rounded-lg">
                    <span className="text-muted-foreground">Pending Reviews</span>
                    <span className="font-mono font-bold">{pending.length}</span>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </Layout>
  );
}
