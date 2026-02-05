import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { queryClient, apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import { 
  Upload, 
  Code,
  ArrowLeft,
  Sparkles,
  Rocket
} from "lucide-react";
import { Link } from "wouter";

export default function PublishApp() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [language, setLanguage] = useState("");
  const [code, setCode] = useState("");

  const { data: categories } = useQuery<any[]>({
    queryKey: ['/api/apps/meta/categories'],
  });

  const { data: languages } = useQuery<any[]>({
    queryKey: ['/api/apps/meta/languages'],
  });

  const publishMutation = useMutation({
    mutationFn: async () => {
      const response = await apiRequest('POST', '/api/apps', {
        title,
        description,
        category,
        language,
        code,
      });
      return response.json();
    },
    onSuccess: (data: any) => {
      queryClient.invalidateQueries({ queryKey: ['/api/apps'] });
      toast({
        title: "App Published!",
        description: "Your app is now live in the App Library.",
      });
      if (data?.id) {
        setLocation(`/app/${data.id}`);
      } else {
        setLocation('/apps');
      }
    },
    onError: (error: any) => {
      toast({
        title: "Error",
        description: error.message || "Failed to publish app",
        variant: "destructive",
      });
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!title || !description || !category || !language || !code) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields.",
        variant: "destructive",
      });
      return;
    }
    
    publishMutation.mutate();
  };

  if (!user) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-16 text-center">
          <h1 className="text-2xl font-bold mb-4">Login Required</h1>
          <p className="text-muted-foreground mb-6">
            You need to be logged in to publish an app.
          </p>
          <Button asChild>
            <a href="/api/login">Login to Continue</a>
          </Button>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8 max-w-3xl">
          <Link href="/apps">
            <Button variant="ghost" className="mb-6" data-testid="button-back">
              <ArrowLeft className="w-4 h-4 mr-2" /> Back to App Library
            </Button>
          </Link>

          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center p-3 rounded-full bg-primary/10 mb-4">
              <Rocket className="w-8 h-8 text-primary" />
            </div>
            <h1 className="text-3xl font-bold">Publish Your App</h1>
            <p className="text-muted-foreground mt-2">
              Share your creation with the Crucible community
            </p>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-primary" />
                App Details
              </CardTitle>
              <CardDescription>
                Fill in the details about your app. Make it descriptive to help others find it!
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="title">App Title *</Label>
                  <Input
                    id="title"
                    placeholder="My Awesome App"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={100}
                    data-testid="input-title"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="description">Description *</Label>
                  <Textarea
                    id="description"
                    placeholder="Describe what your app does and why it's useful..."
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={4}
                    maxLength={1000}
                    data-testid="input-description"
                  />
                  <p className="text-xs text-muted-foreground">
                    {description.length}/1000 characters
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Category *</Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue placeholder="Select a category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label>Programming Language *</Label>
                    <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger data-testid="select-language">
                        <SelectValue placeholder="Select a language" />
                      </SelectTrigger>
                      <SelectContent>
                        {languages?.map((lang) => (
                          <SelectItem key={lang.id} value={lang.id}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="code" className="flex items-center gap-2">
                    <Code className="w-4 h-4" /> Source Code *
                  </Label>
                  <Textarea
                    id="code"
                    placeholder="Paste your code here..."
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    rows={15}
                    className="font-mono text-sm"
                    data-testid="input-code"
                  />
                  <p className="text-xs text-muted-foreground">
                    {code.length} characters
                  </p>
                </div>

                <div className="bg-muted/50 p-4 rounded-lg">
                  <h3 className="font-medium mb-2">Before Publishing</h3>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Make sure your code is working and tested</li>
                    <li>• Include comments to help others understand</li>
                    <li>• Remove any sensitive data or API keys</li>
                    <li>• Write a clear description of what it does</li>
                  </ul>
                </div>

                <Button 
                  type="submit" 
                  className="w-full bg-gradient-to-r from-primary to-purple-600"
                  disabled={publishMutation.isPending}
                  data-testid="button-publish"
                >
                  {publishMutation.isPending ? (
                    <>Publishing...</>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 mr-2" /> Publish App
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </Layout>
  );
}
