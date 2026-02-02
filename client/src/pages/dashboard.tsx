import { useChallenges, useCreateChallenge } from "@/hooks/use-challenges";
import { Layout } from "@/components/layout";
import { ChallengeCard } from "@/components/challenge-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Plus, Search, Loader2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertChallengeSchema } from "@shared/schema";
import type { CreateChallengeRequest } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";

export default function Dashboard() {
  const { data: challenges, isLoading } = useChallenges();
  const [search, setSearch] = useState("");

  const filteredChallenges = challenges?.filter(c => 
    c.title.toLowerCase().includes(search.toLowerCase()) || 
    c.category.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
          <div>
            <h1 className="text-3xl font-display font-bold mb-2">Available Challenges</h1>
            <p className="text-muted-foreground">Select a challenge to prove your skills.</p>
          </div>

          <div className="flex items-center gap-4 w-full md:w-auto">
            <div className="relative flex-1 md:w-80">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="Search challenges..." 
                className="pl-10 bg-card border-white/10"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            
            <CreateChallengeDialog />
          </div>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-card/30 animate-pulse border border-white/5" />
            ))}
          </div>
        ) : (
          <>
            {filteredChallenges && filteredChallenges.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredChallenges.map((challenge, i) => (
                  <motion.div
                    key={challenge.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: i * 0.05 }}
                  >
                    <ChallengeCard challenge={challenge} />
                  </motion.div>
                ))}
              </div>
            ) : (
              <div className="text-center py-24 bg-card/30 rounded-3xl border border-white/5">
                <p className="text-muted-foreground text-lg">No challenges found matching your search.</p>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
}

function CreateChallengeDialog() {
  const [open, setOpen] = useState(false);
  const { mutate, isPending } = useCreateChallenge();
  const { toast } = useToast();
  
  const form = useForm<CreateChallengeRequest>({
    resolver: zodResolver(insertChallengeSchema),
    defaultValues: {
      title: "",
      description: "",
      difficulty: "Easy",
      category: "Frontend",
      points: 100,
    }
  });

  const onSubmit = (data: CreateChallengeRequest) => {
    mutate(data, {
      onSuccess: () => {
        setOpen(false);
        form.reset();
        toast({ title: "Success", description: "Challenge created successfully!" });
      },
      onError: () => {
        toast({ title: "Error", description: "Failed to create challenge", variant: "destructive" });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="bg-primary hover:bg-primary/90 text-primary-foreground font-semibold">
          <Plus className="w-4 h-4 mr-2" /> New Challenge
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg bg-card border-white/10">
        <DialogHeader>
          <DialogTitle>Create New Challenge</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 mt-4">
          <div className="space-y-2">
            <Label>Title</Label>
            <Input {...form.register("title")} placeholder="e.g. Build a Responsive Navbar" />
            {form.formState.errors.title && <p className="text-xs text-destructive">{form.formState.errors.title.message}</p>}
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Category</Label>
              <Input {...form.register("category")} placeholder="e.g. React" />
            </div>
            <div className="space-y-2">
              <Label>Difficulty</Label>
              <Select onValueChange={(val) => form.setValue("difficulty", val)} defaultValue="Easy">
                <SelectTrigger>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Easy">Easy</SelectItem>
                  <SelectItem value="Medium">Medium</SelectItem>
                  <SelectItem value="Hard">Hard</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Points</Label>
            <Input 
              type="number" 
              {...form.register("points", { valueAsNumber: true })} 
            />
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea 
              {...form.register("description")} 
              placeholder="Describe the challenge requirements..." 
              className="min-h-[120px]"
            />
          </div>

          <div className="pt-4 flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={isPending} className="bg-primary text-primary-foreground">
              {isPending && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Create Challenge
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
