import { useState, useEffect, useRef } from "react";
import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useAuth } from "@/hooks/use-auth";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { motion, AnimatePresence } from "framer-motion";
import { MessageSquare, Send, Search, User, ArrowLeft, Crown, Target, Zap, Brain, Skull } from "lucide-react";

interface Conversation {
  id: string;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    profileEmoji: string;
    badges: string[];
  };
  lastMessage: string;
  lastMessageAt: string;
  unreadCount: number;
}

interface Message {
  id: number;
  sender_id: string;
  receiver_id: string;
  content: string;
  read: boolean;
  created_at: string;
}

interface UserListItem {
  id: string;
  firstName: string;
  lastName: string;
  profileEmoji: string;
  badges: string[];
}

const BADGE_ICONS: Record<string, typeof Crown> = {
  chess_rookie: Target,
  chess_warrior: Zap,
  chess_master: Brain,
  chess_god: Skull,
};

const BADGE_COLORS: Record<string, string> = {
  chess_rookie: 'text-green-500',
  chess_warrior: 'text-yellow-500',
  chess_master: 'text-orange-500',
  chess_god: 'text-red-500',
};

export default function Messages() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations, refetch: refetchConversations } = useQuery<Conversation[]>({
    queryKey: ['/api/dm/conversations'],
    refetchInterval: 5000,
  });

  const { data: messages, refetch: refetchMessages } = useQuery<Message[]>({
    queryKey: ['/api/dm', selectedUserId],
    enabled: !!selectedUserId,
    refetchInterval: 3000,
  });

  const { data: allUsers } = useQuery<UserListItem[]>({
    queryKey: ['/api/dm/users/list'],
    enabled: showNewChat,
  });

  const sendMessage = useMutation({
    mutationFn: async (content: string) => {
      const res = await apiRequest('POST', `/api/dm/${selectedUserId}`, { content });
      return res.json();
    },
    onSuccess: () => {
      setMessageInput("");
      refetchMessages();
      refetchConversations();
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to send message", variant: "destructive" });
    }
  });

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const selectedConversation = conversations?.find(c => c.id === selectedUserId);
  const selectedUser = selectedConversation?.user || allUsers?.find(u => u.id === selectedUserId);

  const handleSend = () => {
    if (messageInput.trim() && selectedUserId) {
      sendMessage.mutate(messageInput.trim());
    }
  };

  const filteredUsers = allUsers?.filter(u => 
    `${u.firstName} ${u.lastName}`.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const startNewChat = (userId: string) => {
    setSelectedUserId(userId);
    setShowNewChat(false);
    setSearchQuery("");
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <Badge className="mb-4 bg-purple-500/10 text-purple-500 border-purple-500/20">
            <MessageSquare className="w-3 h-3 mr-1" /> Direct Messages
          </Badge>
          <h1 className="text-4xl font-display font-bold mb-2">
            Messages
          </h1>
        </motion.div>

        <div className="grid lg:grid-cols-3 gap-6 h-[600px]">
          {/* Conversations List */}
          <Card className="p-4 bg-card overflow-hidden flex flex-col">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold">Conversations</h3>
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setShowNewChat(true)}
                data-testid="button-new-chat"
              >
                + New
              </Button>
            </div>

            {showNewChat ? (
              <div className="flex-1 flex flex-col">
                <div className="flex items-center gap-2 mb-4">
                  <Button size="sm" variant="ghost" onClick={() => setShowNewChat(false)}>
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  <Input 
                    placeholder="Search users..." 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-testid="input-search-users"
                  />
                </div>
                <ScrollArea className="flex-1">
                  {filteredUsers?.map(u => (
                    <div 
                      key={u.id}
                      onClick={() => startNewChat(u.id)}
                      className="flex items-center gap-3 p-3 rounded-lg cursor-pointer hover-elevate"
                      data-testid={`user-${u.id}`}
                    >
                      <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-lg">
                        {u.profileEmoji || <User className="w-5 h-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-medium truncate">{u.firstName} {u.lastName}</span>
                          {u.badges?.map(badge => {
                            const Icon = BADGE_ICONS[badge];
                            return Icon ? <Icon key={badge} className={`w-3 h-3 ${BADGE_COLORS[badge]}`} /> : null;
                          })}
                        </div>
                      </div>
                    </div>
                  ))}
                  {filteredUsers?.length === 0 && (
                    <p className="text-center text-muted-foreground py-8">No users found</p>
                  )}
                </ScrollArea>
              </div>
            ) : (
              <ScrollArea className="flex-1">
                {conversations?.length === 0 && (
                  <div className="text-center py-8">
                    <MessageSquare className="w-12 h-12 mx-auto text-muted-foreground mb-2" />
                    <p className="text-muted-foreground">No conversations yet</p>
                    <p className="text-sm text-muted-foreground">Start a new chat!</p>
                  </div>
                )}
                {conversations?.map(conv => (
                  <div 
                    key={conv.id}
                    onClick={() => setSelectedUserId(conv.id)}
                    className={`flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-colors ${
                      selectedUserId === conv.id ? 'bg-primary/10' : 'hover-elevate'
                    }`}
                    data-testid={`conversation-${conv.id}`}
                  >
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-lg relative">
                      {conv.user.profileEmoji || <User className="w-5 h-5" />}
                      {conv.unreadCount > 0 && (
                        <span className="absolute -top-1 -right-1 w-5 h-5 bg-primary text-primary-foreground text-xs rounded-full flex items-center justify-center">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">{conv.user.firstName} {conv.user.lastName}</span>
                        {conv.user.badges?.map(badge => {
                          const Icon = BADGE_ICONS[badge];
                          return Icon ? <Icon key={badge} className={`w-3 h-3 ${BADGE_COLORS[badge]}`} /> : null;
                        })}
                      </div>
                      <p className="text-sm text-muted-foreground truncate">{conv.lastMessage}</p>
                    </div>
                  </div>
                ))}
              </ScrollArea>
            )}
          </Card>

          {/* Chat Area */}
          <Card className="lg:col-span-2 p-4 bg-card flex flex-col">
            {selectedUserId && selectedUser ? (
              <>
                {/* Header */}
                <div className="flex items-center gap-3 pb-4 border-b mb-4">
                  <Button 
                    size="sm" 
                    variant="ghost" 
                    className="lg:hidden"
                    onClick={() => setSelectedUserId(null)}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-lg">
                    {selectedUser.profileEmoji || <User className="w-5 h-5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold">{selectedUser.firstName} {selectedUser.lastName}</span>
                      {selectedUser.badges?.map(badge => {
                        const Icon = BADGE_ICONS[badge];
                        return Icon ? <Icon key={badge} className={`w-4 h-4 ${BADGE_COLORS[badge]}`} /> : null;
                      })}
                    </div>
                  </div>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 pr-4">
                  <div className="space-y-4">
                    <AnimatePresence>
                      {messages?.map(msg => (
                        <motion.div
                          key={msg.id}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
                        >
                          <div className={`max-w-[70%] p-3 rounded-2xl ${
                            msg.sender_id === user?.id 
                              ? 'bg-primary text-primary-foreground rounded-br-md' 
                              : 'bg-muted rounded-bl-md'
                          }`}>
                            <p className="text-sm">{msg.content}</p>
                            <p className={`text-xs mt-1 ${
                              msg.sender_id === user?.id ? 'text-primary-foreground/70' : 'text-muted-foreground'
                            }`}>
                              {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </p>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    <div ref={messagesEndRef} />
                  </div>
                </ScrollArea>

                {/* Input */}
                <div className="flex gap-2 pt-4 border-t mt-4">
                  <Input 
                    placeholder="Type a message..." 
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                    data-testid="input-message"
                  />
                  <Button 
                    onClick={handleSend}
                    disabled={!messageInput.trim() || sendMessage.isPending}
                    data-testid="button-send"
                  >
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <MessageSquare className="w-16 h-16 mx-auto text-muted-foreground mb-4" />
                  <h3 className="font-bold text-lg mb-2">Select a conversation</h3>
                  <p className="text-muted-foreground">Choose someone to message or start a new chat</p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
}
