import { Layout } from "@/components/layout";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Download, Video, FileVideo, Copy, Check } from "lucide-react";
import { motion } from "framer-motion";
import { useState } from "react";

export default function Downloads() {
  const [copied, setCopied] = useState(false);
  const videoUrl = window.location.origin + '/videos/chess-promo.mp4';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(videoUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      // Fallback for older browsers
      const input = document.createElement('input');
      input.value = videoUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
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
            
            {/* Copyable Link */}
            <div className="w-full bg-muted/50 rounded-lg p-3 border">
              <p className="text-xs text-muted-foreground mb-2">Copy this link and paste in Chrome/Safari:</p>
              <div className="flex gap-2 items-center">
                <code className="flex-1 text-xs bg-background p-2 rounded border overflow-x-auto whitespace-nowrap" data-testid="text-video-url">
                  {videoUrl}
                </code>
                <Button 
                  size="sm" 
                  variant="outline"
                  onClick={handleCopy}
                  data-testid="button-copy-link"
                >
                  {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            
            <p className="text-xs text-muted-foreground">
              1. Copy link above<br/>
              2. Open Chrome or Safari<br/>
              3. Paste link and go<br/>
              4. Tap and hold video → Save
            </p>
          </div>
        </Card>
      </div>
    </Layout>
  );
}
