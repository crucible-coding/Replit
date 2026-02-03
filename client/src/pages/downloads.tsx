import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Video } from "lucide-react";
import { motion } from "framer-motion";

export default function Downloads() {
  const downloadUrl = "/api/download/video/chess-promo.mp4";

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
          <div className="flex flex-col gap-4">
            <div>
              <h3 className="font-bold text-lg mb-1">Chess vs AI Promo</h3>
              <p className="text-sm text-muted-foreground mb-2">8-second hype video for TikTok/YouTube Shorts</p>
              <Badge variant="secondary" className="text-xs">MP4 (9:16 vertical)</Badge>
            </div>
            
            <video 
              src="/videos/chess-promo.mp4" 
              controls 
              className="w-full rounded-lg bg-black"
              playsInline
              data-testid="video-player"
            />
            
            <a href={downloadUrl} className="w-full">
              <Button className="w-full" data-testid="button-download-video">
                <Download className="w-4 h-4 mr-2" /> Download Video
              </Button>
            </a>
            
            <p className="text-xs text-center text-muted-foreground">
              Tap "Download Video" - your phone will save it to Files/Downloads
            </p>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
