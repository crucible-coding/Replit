export default function VideoPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-8">
      <h1 className="text-3xl font-bold mb-6">Crucible Promo Video</h1>
      <video 
        controls 
        className="max-w-2xl w-full rounded-lg shadow-lg mb-6"
        data-testid="video-promo"
      >
        <source src="/videos/crucible-promo.mp4" type="video/mp4" />
        Your browser does not support video.
      </video>
      <a 
        href="/videos/crucible-promo.mp4" 
        download="crucible-promo.mp4"
        className="bg-primary text-primary-foreground px-6 py-3 rounded-md font-semibold hover-elevate"
        data-testid="button-download-video"
      >
        Download Video
      </a>
    </div>
  );
}
