import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  Search, 
  Download, 
  Star, 
  Plus,
  Gamepad2,
  Wrench,
  GraduationCap,
  Briefcase,
  Music,
  DollarSign,
  Users,
  Box,
  Code,
  TrendingUp,
  Clock,
  Filter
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

export default function Apps() {
  const { user } = useAuth();
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("all");
  const [language, setLanguage] = useState("all");
  const [sort, setSort] = useState("popular");

  const { data: apps, isLoading } = useQuery<any[]>({
    queryKey: ['/api/apps', { category, language, sort, search }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (category !== 'all') params.set('category', category);
      if (language !== 'all') params.set('language', language);
      if (sort) params.set('sort', sort);
      if (search) params.set('search', search);
      const res = await fetch(`/api/apps?${params.toString()}`);
      return res.json();
    },
  });

  const { data: categories } = useQuery<any[]>({
    queryKey: ['/api/apps/meta/categories'],
  });

  const { data: languages } = useQuery<any[]>({
    queryKey: ['/api/apps/meta/languages'],
  });

  return (
    <Layout>
      <div className="min-h-screen bg-background">
        <div className="container mx-auto px-4 py-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
            <div>
              <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
                <Code className="w-8 h-8 text-primary" />
                App Library
              </h1>
              <p className="text-muted-foreground mt-1">
                Discover and download amazing apps built by the Crucible community
              </p>
            </div>
            {user && (
              <Link href="/publish-app">
                <Button className="bg-gradient-to-r from-primary to-purple-600" data-testid="button-publish-app">
                  <Plus className="w-4 h-4 mr-2" /> Publish Your App
                </Button>
              </Link>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
            <div className="lg:col-span-1">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Filter className="w-4 h-4" /> Filters
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                    <Input
                      placeholder="Search apps..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="pl-10"
                      data-testid="input-search-apps"
                    />
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Sort By</label>
                    <Select value={sort} onValueChange={setSort}>
                      <SelectTrigger data-testid="select-sort">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="popular">
                          <div className="flex items-center gap-2">
                            <TrendingUp className="w-4 h-4" /> Most Popular
                          </div>
                        </SelectItem>
                        <SelectItem value="rating">
                          <div className="flex items-center gap-2">
                            <Star className="w-4 h-4" /> Highest Rated
                          </div>
                        </SelectItem>
                        <SelectItem value="newest">
                          <div className="flex items-center gap-2">
                            <Clock className="w-4 h-4" /> Newest
                          </div>
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Category</label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger data-testid="select-category">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {categories?.map((cat) => (
                          <SelectItem key={cat.id} value={cat.id}>
                            {cat.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-sm font-medium mb-2 block">Language</label>
                    <Select value={language} onValueChange={setLanguage}>
                      <SelectTrigger data-testid="select-language">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Languages</SelectItem>
                        {languages?.map((lang) => (
                          <SelectItem key={lang.id} value={lang.id}>
                            {lang.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            </div>

            <div className="lg:col-span-3">
              {isLoading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {[1, 2, 3, 4, 5, 6].map((i) => (
                    <Card key={i} className="animate-pulse">
                      <CardHeader>
                        <div className="h-6 bg-muted rounded w-3/4" />
                      </CardHeader>
                      <CardContent>
                        <div className="h-4 bg-muted rounded w-full mb-2" />
                        <div className="h-4 bg-muted rounded w-2/3" />
                      </CardContent>
                    </Card>
                  ))}
                </div>
              ) : apps && apps.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {apps.map((app) => {
                    const CategoryIcon = categoryIcons[app.category] || Box;
                    return (
                      <Link key={app.id} href={`/app/${app.id}`}>
                        <Card className="hover-elevate cursor-pointer h-full" data-testid={`card-app-${app.id}`}>
                          <CardHeader className="pb-2">
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <div className="p-2 rounded-lg bg-primary/10">
                                  <CategoryIcon className="w-5 h-5 text-primary" />
                                </div>
                                <div>
                                  <CardTitle className="text-base line-clamp-1">{app.title}</CardTitle>
                                  <p className="text-xs text-muted-foreground">
                                    by {app.author_first_name || app.author_username || 'Anonymous'}
                                  </p>
                                </div>
                              </div>
                              {app.featured && (
                                <Badge variant="secondary" className="bg-amber-500/20 text-amber-600">
                                  Featured
                                </Badge>
                              )}
                            </div>
                          </CardHeader>
                          <CardContent className="pb-2">
                            <p className="text-sm text-muted-foreground line-clamp-2">
                              {app.description}
                            </p>
                            <div className="flex items-center gap-2 mt-3">
                              <Badge variant="outline" className="text-xs">
                                {app.language}
                              </Badge>
                            </div>
                          </CardContent>
                          <CardFooter className="pt-2 border-t">
                            <div className="flex items-center justify-between w-full text-sm text-muted-foreground">
                              <div className="flex items-center gap-1">
                                <Star className="w-4 h-4 text-amber-500 fill-amber-500" />
                                <span>{Number(app.avg_rating || 0).toFixed(1)}</span>
                                <span className="text-xs">({app.rating_count || 0})</span>
                              </div>
                              <div className="flex items-center gap-1">
                                <Download className="w-4 h-4" />
                                <span>{app.downloads || 0}</span>
                              </div>
                            </div>
                          </CardFooter>
                        </Card>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <Card className="p-12 text-center">
                  <div className="flex flex-col items-center gap-4">
                    <div className="p-4 rounded-full bg-muted">
                      <Code className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold">No Apps Found</h3>
                      <p className="text-muted-foreground mt-1">
                        {search || category !== 'all' || language !== 'all'
                          ? "Try adjusting your filters"
                          : "Be the first to publish an app!"}
                      </p>
                    </div>
                    {user && (
                      <Link href="/publish-app">
                        <Button data-testid="button-publish-first-app">
                          <Plus className="w-4 h-4 mr-2" /> Publish Your App
                        </Button>
                      </Link>
                    )}
                  </div>
                </Card>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
