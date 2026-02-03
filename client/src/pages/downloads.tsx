import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Video, FileVideo, Share } from "lucide-react";
import { motion } from "framer-motion";

export default function Downloads() {
  const videoUrl = window.location.origin + '/videos/chess-promo.mp4';

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Crucible Chess Promo',
          text: 'Check out this chess game!',
          url: videoUrl,
        });
      } catch (err) {
        window.location.href = videoUrl;
      }
    } else {
      window.location.href = videoUrl;
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-12 max-w-2xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8"
        >
          <Badge className="mb-4 bg-primary/10 text-primary border-primary/20">
            <Video className="w-3 h-3 mr-1" /> Media
          </Badge>
          <h1 className="text-4xl font-display font-bold mb-2">
            Download <span className="text-primary">Videos</span>
          </h1>
        </motion.div>

        <Card className="p-6 bg-card">
          <div className="flex flex-col gap-4 items-center text-center">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 flex items-center justify-center">
              <FileVideo className="w-12 h-12 text-white" />
            </div>
            
            <div>
              <h3 className="font-bold text-lg mb-1">Chess vs AI Promo</h3>
              <p className="text-sm text-muted-foreground mb-2">8-second hype video for TikTok/YouTube Shorts</p>
              <Badge variant="secondary" className="text-xs">MP4 (9:16 vertical) - 6.5 MB</Badge>
            </div>
            
            <Button 
              onClick={handleShare}
              size="lg"
              className="w-full bg-gradient-to-r from-primary to-orange-600 hover:from-primary/90 hover:to-orange-500" 
              data-testid="button-download-video"
            >
              <Share className="w-5 h-5 mr-2" /> Save Video
            </Button>
            
            <p className="text-xs text-muted-foreground">
              Tap above, then select "Save Video" from the share menu
            </p>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
