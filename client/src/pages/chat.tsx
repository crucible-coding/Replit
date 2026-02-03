import { useState, useEffect, useRef } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { motion, AnimatePresence } from "framer-motion";
import { Send, MessageCircle, Crown, Zap, Brain, Skull, Target, Sparkles } from "lucide-react";

interface ChatMessage {
  id: number;
  userId: string;
  userName: string;
  content: string;
  textColor: string | null;
  badges: string;
  createdAt: string;
}

const BADGE_INFO: Record<string, { name: string; icon: typeof Crown; color: string }> = {
  chess_rookie: { name: 'Chess Rookie', icon: Target, color: 'text-green-500' },
  chess_warrior: { name: 'Chess Warrior', icon: Zap, color: 'text-yellow-500' },
  chess_master: { name: 'Chess Master', icon: Brain, color: 'text-orange-500' },
  chess_god: { name: 'Chess God', icon: Skull, color: 'text-red-500' },
};

const TEXT_COLORS = [
  { id: 'default', name: 'Default', color: '' },
  { id: 'red', name: 'Red', color: '#ef4444' },
  { id: 'orange', name: 'Orange', color: '#f97316' },
  { id: 'amber', name: 'Gold', color: '#f59e0b' },
  { id: 'green', name: 'Green', color: '#22c55e' },
  { id: 'blue', name: 'Blue', color: '#3b82f6' },
  { id: 'purple', name: 'Purple', color: '#a855f7' },
  { id: 'pink', name: 'Pink', color: '#ec4899' },
  { id: 'rainbow', name: 'Rainbow', color: 'rainbow' },
];

export default function GlobalChat() {
  const { user } = useAuth();
  const [message, setMessage] = useState("");
  const [textColor, setTextColor] = useState("default");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Parse user badges
  const userBadges: string[] = (() => {
    try {
      return JSON.parse((user as any)?.badges || '[]');
    } catch {
      return [];
    }
  })();

  const isChessGod = userBadges.includes('chess_god');
  const isChessMaster = userBadges.includes('chess_master') || isChessGod;

  const { data: messages, isLoading } = useQuery<ChatMessage[]>({
    queryKey: ['/api/chat/messages'],
    refetchInterval: 3000, // Poll every 3 seconds
  });

  const sendMessage = useMutation({
    mutationFn: async (content: string) => {
      const color = isChessGod ? TEXT_COLORS.find(c => c.id === textColor)?.color : null;
      const res = await fetch('/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content, textColor: color }),
        credentials: 'include',
      });
      return res.json();
    },
    onSuccess: () => {
      setMessage("");
      queryClient.invalidateQueries({ queryKey: ['/api/chat/messages'] });
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSend = () => {
    if (!message.trim()) return;
    sendMessage.mutate(message.trim());
  };

  const renderMessage = (msg: ChatMessage) => {
    let badges: string[] = [];
    try {
      badges = JSON.parse(msg.badges || '[]');
    } catch {
      badges = [];
    }

    const hasChessGod = badges.includes('chess_god');
    const highestBadge = badges.includes('chess_god') ? 'chess_god' 
      : badges.includes('chess_master') ? 'chess_master'
      : badges.includes('chess_warrior') ? 'chess_warrior'
      : badges.includes('chess_rookie') ? 'chess_rookie' : null;

    const badgeInfo = highestBadge ? BADGE_INFO[highestBadge] : null;
    const BadgeIcon = badgeInfo?.icon;

    // Rainbow text animation for Chess Gods
    const textStyle: React.CSSProperties = msg.textColor === 'rainbow'
      ? { 
          background: 'linear-gradient(90deg, #ef4444, #f97316, #eab308, #22c55e, #3b82f6, #a855f7, #ec4899)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundSize: '200% auto',
          animation: 'rainbow 2s linear infinite',
        }
      : msg.textColor 
        ? { color: msg.textColor }
        : {};

    return (
      <motion.div
        key={msg.id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className={`p-3 rounded-lg ${
          msg.userId === user?.id ? 'bg-primary/10 ml-8' : 'bg-muted/50 mr-8'
        }`}
      >
        <div className="flex items-center gap-2 mb-1">
          <span className={`font-bold text-sm ${hasChessGod ? 'animate-pulse' : ''}`}
                style={hasChessGod ? { color: '#ef4444' } : {}}>
            {msg.userName}
          </span>
          {badgeInfo && BadgeIcon && (
            <Badge variant="secondary" className={`text-xs py-0 ${badgeInfo.color}`}>
              <BadgeIcon className="w-3 h-3 mr-1" />
              {badgeInfo.name}
            </Badge>
          )}
          <span className="text-xs text-muted-foreground ml-auto">
            {new Date(msg.createdAt).toLocaleTimeString()}
          </span>
        </div>
        <p className="text-sm" style={textStyle}>
          {msg.content}
        </p>
      </motion.div>
    );
  };

  return (
    <Layout>
      <style>{`
        @keyframes rainbow {
          0% { background-position: 0% 50%; }
          100% { background-position: 200% 50%; }
        }
      `}</style>
      <div className="container mx-auto px-4 py-8 max-w-4xl h-[calc(100vh-120px)] flex flex-col">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-6"
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            <MessageCircle className="w-3 h-3 mr-1" /> Global Chat
          </Badge>
          <h1 className="text-3xl font-display font-bold mb-2">
            Developer <span className="text-primary">Lounge</span>
          </h1>
          <p className="text-muted-foreground text-sm">
            Chat with fellow coders. Chess Gods get custom colored messages!
          </p>
        </motion.div>

        {/* Chat Messages */}
        <Card className="flex-1 overflow-hidden flex flex-col bg-card">
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {isLoading ? (
              <div className="text-center text-muted-foreground py-8">Loading messages...</div>
            ) : messages && messages.length > 0 ? (
              <AnimatePresence>
                {messages.map(renderMessage)}
              </AnimatePresence>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-20" />
                <p>No messages yet. Start the conversation!</p>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-white/10">
            {isChessGod && (
              <div className="flex items-center gap-2 mb-3">
                <Sparkles className="w-4 h-4 text-red-500" />
                <span className="text-xs text-muted-foreground">Chess God Perk:</span>
                <Select value={textColor} onValueChange={setTextColor}>
                  <SelectTrigger className="w-32 h-8 text-xs" data-testid="select-text-color">
                    <SelectValue placeholder="Text Color" />
                  </SelectTrigger>
                  <SelectContent>
                    {TEXT_COLORS.map(c => (
                      <SelectItem key={c.id} value={c.id}>
                        <span style={c.color && c.color !== 'rainbow' ? { color: c.color } : {}}>
                          {c.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex gap-2">
              <Input
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                placeholder="Type a message..."
                className="flex-1"
                maxLength={500}
                data-testid="input-chat-message"
              />
              <Button 
                onClick={handleSend} 
                disabled={!message.trim() || sendMessage.isPending}
                data-testid="button-send-message"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
