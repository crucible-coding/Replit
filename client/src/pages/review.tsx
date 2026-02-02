import { useSubmissions, useUpdateSubmission } from "@/hooks/use-submissions";
import { Layout } from "@/components/layout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { CheckCircle, XCircle, Code, Loader2 } from "lucide-react";
import { useState } from "react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function Review() {
  const { data: submissions, isLoading } = useSubmissions();
  
  // Only show pending submissions
  const pending = submissions?.filter(s => s.status === 'pending') || [];

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-display font-bold mb-8">Review Submissions</h1>
        
        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : pending.length > 0 ? (
          <div className="grid grid-cols-1 gap-6">
            {pending.map((submission) => (
              <ReviewCard key={submission.id} submission={submission} />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 bg-card/30 rounded-2xl border border-white/5">
            <CheckCircle className="w-12 h-12 text-green-500/50 mx-auto mb-4" />
            <h3 className="text-xl font-bold mb-2">All caught up!</h3>
            <p className="text-muted-foreground">No pending submissions to review.</p>
          </div>
        )}
      </div>
    </Layout>
  );
}

function ReviewCard({ submission }: { submission: any }) {
  const { mutate: update, isPending } = useUpdateSubmission();
  const { toast } = useToast();
  const [feedback, setFeedback] = useState("");
  const [action, setAction] = useState<'approved' | 'rejected' | null>(null);

  const handleAction = (status: 'approved' | 'rejected') => {
    update({ id: submission.id, status, feedback }, {
      onSuccess: () => {
        toast({ title: `Submission ${status}`, className: status === 'approved' ? 'bg-green-500/20' : 'bg-red-500/20' });
        setAction(null);
      }
    });
  };

  return (
    <Card className="bg-card border-white/10">
      <CardHeader className="flex flex-row items-start justify-between">
        <div>
          <CardTitle className="mb-2">{submission.challenge?.title || "Unknown Challenge"}</CardTitle>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span>By User #{submission.userId.slice(0,8)}</span>
            <span>•</span>
            <span>{format(new Date(submission.createdAt), 'MMM d, h:mm a')}</span>
          </div>
        </div>
        <Badge variant="outline" className="border-yellow-500/20 text-yellow-500 bg-yellow-500/5">
          Pending
        </Badge>
      </CardHeader>
      <CardContent>
        <div className="bg-black/30 rounded-lg p-4 font-mono text-sm overflow-x-auto border border-white/5 mb-6 max-h-64">
          <pre>{submission.content}</pre>
        </div>

        <div className="flex gap-3 justify-end">
          <Dialog>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-red-500/20 text-red-500 hover:bg-red-500/10 hover:text-red-400">
                <XCircle className="w-4 h-4 mr-2" /> Reject
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-card border-white/10">
              <DialogHeader><DialogTitle>Reject Submission</DialogTitle></DialogHeader>
              <div className="space-y-4 pt-4">
                <div>
                  <Label>Feedback (Required)</Label>
                  <Textarea 
                    placeholder="Explain why this solution was rejected..." 
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                  />
                </div>
                <Button 
                  variant="destructive" 
                  className="w-full"
                  disabled={isPending || !feedback}
                  onClick={() => handleAction('rejected')}
                >
                  Confirm Rejection
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Button 
            className="bg-green-600 hover:bg-green-500 text-white"
            disabled={isPending}
            onClick={() => handleAction('approved')}
          >
            {isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle className="w-4 h-4 mr-2" />}
            Approve
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
