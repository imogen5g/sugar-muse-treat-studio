import { useEffect, useRef } from "react";
import { cakeVideoSegment } from "@/lib/cake-video-segment";

export function CakeVideo({ src, name, poster, active = true, className = "" }: { src: string; name: string; poster?: string | undefined; active?: boolean; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let positioned = false;
    const play = () => {
      if (positioned && visible && active && !reducedMotion.matches) void video.play().catch(() => undefined);
      else video.pause();
    };
    const position = () => {
      const segment = cakeVideoSegment(video.duration, name);
      if (!segment) return;
      positioned = true;
      video.currentTime = segment.start;
      play();
    };
    const repeat = () => {
      const segment = cakeVideoSegment(video.duration, name);
      if (!segment || !positioned || video.seeking) return;
      if (video.currentTime < segment.start || video.currentTime >= segment.end - 0.04) video.currentTime = segment.start;
      play();
    };
    video.addEventListener("loadedmetadata", position);
    video.addEventListener("timeupdate", repeat);
    video.addEventListener("ended", repeat);
    video.addEventListener("canplay", play);
    reducedMotion.addEventListener("change", play);
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible && active) {
          if (video.preload === "none") {
            video.preload = "auto";
            video.load();
          }
        }
        play();
      },
      { threshold: 0.15 },
    );
    observer.observe(video);
    if (video.readyState >= 1) position();
    return () => {
      observer.disconnect();
      video.pause();
      video.removeEventListener("loadedmetadata", position);
      video.removeEventListener("timeupdate", repeat);
      video.removeEventListener("ended", repeat);
      video.removeEventListener("canplay", play);
      reducedMotion.removeEventListener("change", play);
    };
  }, [src, active, name]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      aria-label={`${name} cake video`}
      muted
      autoPlay
      playsInline
      controls={false}
      disablePictureInPicture
      preload="none"
      className={`cake-video h-full w-full object-cover ${className}`}
    />
  );
}