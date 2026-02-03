import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { 
  Download, 
  Star, 
  ArrowLeft,
  User,
  Calendar,
  Code,
  Copy,
  Check,
  Gamepad2,
  Wrench,
  GraduationCap,
  Briefcase,
  Music,
  DollarSign,
  Users,
  Box
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

const categoryIcons: Record<string, any> = {
  games: Gamepad2,
  tools: Wrench,
  education: GraduationCap,
  productivity: Briefcase,
  entertainment: Music,
  finance: DollarSign,
  social: Users,
  other: Box,
};

export default function AppDetail() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, params] = useRoute("/app/:id");
  const appId = params?.id;
  
  const [copied, setCopied] = useState(false);
  const [userRating, setUserRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState("");

  const { data: app, isLoading } = useQuery<any>({
    queryKey: ['/api/apps', appId],
    queryFn: async () => {
      const res = await fetch(`/api/apps/${appId}`);
      return res.json();
    },
    enabled: !!appId,
  });

  const { data: ratings } = useQuery<any[]>({
    queryKey: ['/api/apps', appId, 'ratings'],
    queryFn: async () => {
      const res = await fetch(`/api/apps/${appId}/ratings`);
      return res.json();
    },
    enabled: !!appId,
  });

  const downloadMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', `/api/apps/${appId}/download`);
      return res.json() as Promise<{ code: string; title: string }>;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/apps', appId] });
      
      const blob = new Blob([data.code], { type: 'text/plain' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${data.title.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.txt`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast({
        title: "Downloaded!",
        description: "The app code has been downloaded.",
      });
    },
  });

  const rateMutation = useMutation({
    mutationFn: async () => {
      return apiRequest('POST', `/api/apps/${appId}/rate`, { rating: userRating, review });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/apps', appId] });
      queryClient.invalidateQueries({ queryKey: ['/api/apps', appId, 'ratings'] });
      toast({
        title: "Rating Submitted!",
        description: "Thank you for your feedback.",
      });
    },
  });

  const copyCode = () => {
    if (app?.code) {
      navigator.clipboard.writeText(app.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
      toast({
        title: "Copied!",
        description: "Code copied to clipboard.",
      });
    }
  };

  if (isLoading) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse space-y-4">
            <div className="h-8 bg-muted rounded w-1/3" />
            <div className="h-4 bg-muted rounded w-1/2" />
            <div className="h-64 bg-muted rounded" />
          </div>
        </div>
      </Layout>
    );
  }

  if (!app) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-8 text-center">
          <h1 className="text-2xl font-bold">App not found</h1>
          <Link href="/apps">
            <Button className="mt-4">Back to App Library</Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const CategoryIcon = categoryIcons[app.category] || Box;

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <Link href="/apps">
            <Button variant="ghost" className="mb-6" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to App Library
            </Button>
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <Card>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-4">
                      <div className="p-3 rounded-xl bg-primary/10">
                        <CategoryIcon className="w-8 h-8 text-primary" />
                      </div>
                      <div>
                        <CardTitle className="text-2xl" data-testid="text-app-title">{app.title}</CardTitle>
                        <div className="flex items-center gap-2 mt-1 text-muted-foreground">
                          <User className="w-4 h-4" />
                          <span>{app.author_first_name || app.author_username || 'Anonymous'}</span>
                        </div>
                      </div>
                    </div>
                    {app.featured && (
                      <Badge className="bg-amber-500 text-white">Featured</Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-muted-foreground mb-4">{app.description}</p>
                  
                  <div className="flex flex-wrap gap-2 mb-4">
                    <Badge variant="outline">{app.language}</Badge>
                    <Badge variant="secondary">{app.category}</Badge>
                  </div>

                  <div className="flex items-center gap-6 text-sm text-muted-foreground">
                    <div className="flex items-center gap-1">
                      <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                      <span className="font-medium">{Number(app.avg_rating || 0).toFixed(1)}</span>
                      <span>({app.rating_count || 0} reviews)</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Download className="w-4 h-4" />
                      <span>{app.downloads || 0} downloads</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <Calendar className="w-4 h-4" />
                      <span>{new Date(app.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2">
                      <Code className="w-5 h-5" /> Source Code
                    </CardTitle>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={copyCode} data-testid="button-copy-code">
                        {copied ? <Check className="w-4 h-4 mr-1" /> : <Copy className="w-4 h-4 mr-1" />}
                        {copied ? "Copied" : "Copy"}
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={() => downloadMutation.mutate()}
                        disabled={downloadMutation.isPending}
                        data-testid="button-download"
                      >
                        <Download className="w-4 h-4 mr-1" /> Download
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <pre className="bg-muted p-4 rounded-lg overflow-x-auto text-sm max-h-96">
                    <code>{app.code}</code>
                  </pre>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Reviews ({ratings?.length || 0})</CardTitle>
                </CardHeader>
                <CardContent>
                  {user && (
                    <div className="mb-6 p-4 bg-muted/50 rounded-lg">
                      <p className="text-sm font-medium mb-2">Rate this app</p>
                      <div className="flex items-center gap-1 mb-3">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <button
                            key={star}
                            onClick={() => setUserRating(star)}
                            onMouseEnter={() => setHoverRating(star)}
                            onMouseLeave={() => setHoverRating(0)}
                            className="p-1"
                            data-testid={`button-rate-${star}`}
                          >
                            <Star 
                              className={`w-6 h-6 transition-colors ${
                                star <= (hoverRating || userRating)
                                  ? "text-amber-500 fill-amber-500"
                                  : "text-muted-foreground"
                              }`}
                            />
                          </button>
                        ))}
                        {userRating > 0 && (
                          <span className="ml-2 text-sm text-muted-foreground">
                            {userRating} star{userRating !== 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <Textarea
                        placeholder="Write a review (optional)..."
                        value={review}
                        onChange={(e) => setReview(e.target.value)}
                        className="mb-3"
                        data-testid="input-review"
                      />
                      <Button 
                        onClick={() => rateMutation.mutate()}
                        disabled={userRating === 0 || rateMutation.isPending}
                        data-testid="button-submit-rating"
                      >
                        Submit Rating
                      </Button>
                    </div>
                  )}

                  {ratings && ratings.length > 0 ? (
                    <div className="space-y-4">
                      {ratings.map((rating: any) => (
                        <div key={rating.id} className="border-b pb-4 last:border-0">
                          <div className="flex items-center justify-between mb-2">
                            <div className="flex items-center gap-2">
                              <User className="w-4 h-4 text-muted-foreground" />
                              <span className="font-medium">
                                {rating.first_name || rating.username || 'Anonymous'}
                              </span>
                            </div>
                            <div className="flex items-center gap-1">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star 
                                  key={star}
                                  className={`w-4 h-4 ${
                                    star <= rating.rating
                                      ? "text-amber-500 fill-amber-500"
                                      : "text-muted-foreground"
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                          {rating.review && (
                            <p className="text-sm text-muted-foreground">{rating.review}</p>
                          )}
                          <p className="text-xs text-muted-foreground mt-1">
                            {new Date(rating.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-muted-foreground py-4">
                      No reviews yet. Be the first to review!
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            <div className="space-y-6">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <Button 
                    className="w-full" 
                    onClick={() => downloadMutation.mutate()}
                    disabled={downloadMutation.isPending}
                    data-testid="button-download-sidebar"
                  >
                    <Download className="w-4 h-4 mr-2" /> Download Code
                  </Button>
                  <Button variant="outline" className="w-full" onClick={copyCode}>
                    <Copy className="w-4 h-4 mr-2" /> Copy to Clipboard
                  </Button>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">App Stats</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Downloads</span>
                      <span className="font-medium">{app.downloads || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Rating</span>
                      <span className="font-medium flex items-center gap-1">
                        <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                        {Number(app.avg_rating || 0).toFixed(1)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Reviews</span>
                      <span className="font-medium">{app.rating_count || 0}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Language</span>
                      <Badge variant="outline">{app.language}</Badge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Category</span>
                      <Badge variant="secondary">{app.category}</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
