import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Video, Crown } from "lucide-react";
import { motion } from "framer-motion";

export default function Downloads() {
  const videos = [
    {
      title: "Chess vs AI Promo",
      description: "8-second hype video for TikTok/YouTube Shorts",
      url: "/videos/chess-promo.mp4",
      format: "MP4 (9:16 vertical)",
    }
  ];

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
          <p className="text-muted-foreground">
            Promo videos for your social media
          </p>
        </motion.div>

        <div className="space-y-4">
          {videos.map((video, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
            >
              <Card className="p-6 bg-card">
                <div className="flex flex-col gap-4">
                  <div>
                    <h3 className="font-bold text-lg mb-1">{video.title}</h3>
                    <p className="text-sm text-muted-foreground mb-2">{video.description}</p>
                    <Badge variant="secondary" className="text-xs">{video.format}</Badge>
                  </div>
                  
                  <video 
                    src={video.url} 
                    controls 
                    className="w-full rounded-lg bg-black"
                    playsInline
                  />
                  
                  <a href={video.url} download className="w-full">
                    <Button className="w-full" data-testid="button-download-video">
                      <Download className="w-4 h-4 mr-2" /> Download Video
                    </Button>
                  </a>
                  <p className="text-xs text-muted-foreground text-center">
                    On iPhone: Tap and hold the video above, then "Save to Photos"
                  </p>
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </Layout>
  );
}
