"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Play,
  Pause,
  X,
  Volume2,
  VolumeX,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Film,
  Sparkles,
  ArrowUpRight,
} from "lucide-react";
import Image from "next/image";

const bayouSamples = [
  { id: "bs1", src: "/images/bayou-savage/page-01.jpeg", caption: "Page 1" },
  { id: "bs2", src: "/images/bayou-savage/page-02.jpeg", caption: "Page 2" },
  { id: "bs3", src: "/images/bayou-savage/page-03.jpeg", caption: "Page 3" },
  { id: "bs4", src: "/images/bayou-savage/page-04.jpeg", caption: "Page 4" },
  { id: "bs5", src: "/images/bayou-savage/page-05.png", caption: "Page 5" },
];

const featuredFilm = {
  id: "vinca-short-film",
  title: "Vinca: The Very Friendly Witch",
  subtitle: "CinemaScope AI short film — end-to-end storyboarding, visual direction, motion synthesis & sound design.",
  category: "AI Short Film",
  duration: "01:36",
  specs: "2.33:1 CinemaScope · 24 fps",
  lightSrc: "/videos/vinca-short-film-light.mp4",
  darkSrc: "/videos/vinca-short-film-dark.mp4",
  tools: [
    { name: "Claude", icon: "/images/ai-claude.webp" },
    { name: "Higgsfield", icon: "/images/ai-higgsfield.png" },
  ],
};

type ReelItem = {
  id: string;
  src: string;
  category: "Social Content" | "Ad Creative" | "Product Video" | "Brand Video" | "AI SaaS Video";
};

type ActiveVideoState = {
  title?: string;
  category?: string;
  src?: string;
  lightSrc?: string;
  darkSrc?: string;
  isWidescreen?: boolean;
  reelIndex?: number;
};

function useIsLightMode() {
  const [isLight, setIsLight] = useState(true);

  useEffect(() => {
    const update = () => {
      setIsLight(document.documentElement.classList.contains("light"));
    };
    update();

    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, []);

  return isLight;
}

const reels: ReelItem[] = [
  { id: "ig1", src: "/videos/ig_dxxqi7fk_aj.mp4", category: "Social Content" },
  { id: "fb1", src: "/videos/fb_1569205884564725.mp4", category: "Ad Creative" },
  { id: "ig2", src: "/videos/ig_dxt9iz_jjq9.mp4", category: "Social Content" },
  { id: "fb2", src: "/videos/fb_1697528768037153.mp4", category: "Ad Creative" },
  { id: "ig3", src: "/videos/ig_dy2tzhmodod.mp4", category: "Social Content" },
  { id: "mindscribe", src: "/videos/mindscribe-video.mp4", category: "AI SaaS Video" },
  { id: "ig4", src: "/videos/ig_daeqwciszei.mp4", category: "Social Content" },
  { id: "fb3", src: "/videos/fb_870209396096770.mp4", category: "Ad Creative" },
  { id: "ig5", src: "/videos/ig_das9tvqzub8.mp4", category: "Social Content" },
  { id: "0907", src: "/videos/0907.mp4", category: "Product Video" },
  { id: "ig6", src: "/videos/ig_dbeedbbteir.mp4", category: "Social Content" },
  { id: "wearhouse", src: "/videos/wearhouse.mp4", category: "Brand Video" },
  { id: "ig7", src: "/videos/ig_dbwgwggy8z0.mp4", category: "Social Content" },
  { id: "final-vertical", src: "/videos/final-vertical-video.mp4", category: "Social Content" },
  { id: "ig8", src: "/videos/ig_dcmvkoizlc9.mp4", category: "Social Content" },
  { id: "cool-paws-mat", src: "/videos/cool-paws-mat.mp4", category: "Product Video" },
  { id: "cool-paws-rev", src: "/videos/cool-paws-mat-revision.mp4", category: "Product Video" },
];

const portfolioFilters = [
  { id: "all", label: "All" },
  { id: "AI Film", label: "AI Film" },
  { id: "Product Video", label: "Product Videos" },
  { id: "Ad Creative", label: "Ad Creatives" },
  { id: "Social Content", label: "Social Content" },
  { id: "Brand & SaaS", label: "Brand & SaaS" },
] as const;

type PortfolioFilterId = (typeof portfolioFilters)[number]["id"];

function formatTime(sec: number) {
  if (!Number.isFinite(sec) || sec < 0) return "0:00";
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

// Inline cinema stage player for the Featured AI Film (theme-adaptive Light/Dark)
function FeaturedFilmStage({
  src,
  onOpenTheater,
}: {
  src: string;
  onOpenTheater: (currentTime: number) => void;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const prevSrcRef = useRef<string>(src);
  const resumeTimeRef = useRef<number | null>(null);
  const userPausedRef = useRef<boolean>(false);
  const isInViewRef = useRef<boolean>(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [progress, setProgress] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(96);
  const [hasLoaded, setHasLoaded] = useState(false);

  // Auto-pause when scrolled out of view; resume when scrolled back unless manually paused
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting;
        isInViewRef.current = visible;
        const v = videoRef.current;
        if (!v) return;
        if (!visible) {
          if (!v.paused) {
            v.pause();
            setIsPlaying(false);
          }
        } else if (!userPausedRef.current) {
          v.play().then(() => setIsPlaying(true)).catch(() => {});
        }
      },
      { threshold: 0.25 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Preserve playback position seamlessly on Light/Dark theme switch
  useEffect(() => {
    if (prevSrcRef.current !== src) {
      const v = videoRef.current;
      if (v && !Number.isNaN(v.currentTime)) {
        resumeTimeRef.current = v.currentTime;
      }
      prevSrcRef.current = src;
    }
  }, [src]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) return;
    if (v.paused) {
      userPausedRef.current = false;
      v.play().catch(() => {});
      setIsPlaying(true);
    } else {
      userPausedRef.current = true;
      v.pause();
      setIsPlaying(false);
    }
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v) return;
    const nextMuted = !isMuted;
    v.muted = nextMuted;
    setIsMuted(nextMuted);
    if (!nextMuted && v.paused) {
      userPausedRef.current = false;
      v.play().catch(() => {});
      setIsPlaying(true);
    }
  };

  const handleSeek = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    const v = videoRef.current;
    if (!v || !duration) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    v.currentTime = ratio * duration;
    setProgress(ratio * 100);
    setCurrentTime(v.currentTime);
  };

  return (
    <div ref={stageRef} className="rounded-3xl border border-bd bg-card p-2.5 sm:p-3.5 shadow-2xl">
      {/* 16:9 Unobstructed Cinema Frame */}
      <div
        className="video-protected group relative aspect-video rounded-2xl overflow-hidden bg-bg2 border border-bd/60 cursor-pointer"
        onClick={() => {
          if (isMuted) {
            const v = videoRef.current;
            if (v) {
              v.muted = false;
              setIsMuted(false);
              if (v.paused) {
                v.play().catch(() => {});
                setIsPlaying(true);
              }
            }
          } else {
            togglePlay();
          }
        }}
      >
        <video
          ref={videoRef}
          src={src}
          autoPlay
          muted={isMuted}
          loop
          playsInline
          preload="metadata"
          controlsList="nodownload nofullscreen noremoteplayback"
          disablePictureInPicture
          onLoadedMetadata={(e) => {
            const v = e.currentTarget;
            if (v.duration) setDuration(v.duration);
          }}
          onLoadedData={() => {
            setHasLoaded(true);
            const v = videoRef.current;
            if (v && resumeTimeRef.current !== null) {
              try {
                v.currentTime = resumeTimeRef.current;
              } catch {}
              resumeTimeRef.current = null;
              if (isInViewRef.current && !userPausedRef.current) {
                v.play().then(() => setIsPlaying(true)).catch(() => {});
              } else {
                v.pause();
                setIsPlaying(false);
              }
            }
          }}
          onTimeUpdate={(e) => {
            const v = e.currentTarget;
            setCurrentTime(v.currentTime);
            if (v.duration) {
              setProgress((v.currentTime / v.duration) * 100);
            }
          }}
          className="w-full h-full object-cover"
        />

        {!hasLoaded && (
          <div className="absolute inset-0 bg-bg2 animate-pulse" />
        )}

        {/* Center Play/Sound Prompt (never covers header/footer bars) */}
        <div
          className={`absolute inset-0 z-[2] flex items-center justify-center transition-opacity duration-300 pointer-events-none ${
            !isPlaying || isMuted ? "opacity-100" : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-white shadow-xl group-hover:scale-105 transition-transform">
            {!isPlaying ? (
              <>
                <Play className="w-4 h-4 ml-0.5" fill="white" />
                <span className="text-xs font-display font-bold tracking-wide">Resume Film</span>
              </>
            ) : isMuted ? (
              <>
                <Volume2 className="w-4 h-4 text-[#F09070]" />
                <span className="text-xs font-display font-bold tracking-wide">Click for Sound</span>
              </>
            ) : (
              <>
                <Pause className="w-4 h-4" fill="white" />
                <span className="text-xs font-display font-bold tracking-wide">Pause</span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Dedicated Control Dock Below Video (zero overlap on video graphics) */}
      <div className="mt-3 px-1 sm:px-1.5">
        {/* Full-width Scrubber */}
        <div
          onClick={handleSeek}
          className="w-full h-1.5 rounded-full bg-bd/40 hover:h-2 transition-all cursor-pointer mb-3 overflow-hidden"
          title="Seek"
        >
          <div
            className="h-full rounded-full bg-pink transition-[width] duration-100"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Playback Controls + Film Title */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={togglePlay}
              className="w-8 h-8 rounded-full bg-bg2 border border-bd hover:border-pink/60 hover:text-pink flex items-center justify-center text-wh transition-colors cursor-pointer flex-shrink-0"
              aria-label={isPlaying ? "Pause film" : "Play film"}
            >
              {isPlaying ? (
                <Pause className="w-3.5 h-3.5" fill="currentColor" />
              ) : (
                <Play className="w-3.5 h-3.5 ml-0.5" fill="currentColor" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleMute}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-bg2 border border-bd hover:border-pink/60 hover:text-pink text-wh text-xs font-display font-bold transition-colors cursor-pointer flex-shrink-0"
              aria-label={isMuted ? "Unmute film" : "Mute film"}
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-pink" />
                  <span className="hidden sm:inline">Muted</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-pink" />
                  <span className="hidden sm:inline">Sound On</span>
                </>
              )}
            </button>

            <span className="text-[11px] font-mono text-gr tabular-nums flex-shrink-0">
              {formatTime(currentTime)} / {formatTime(duration)}
            </span>

            <span className="hidden md:inline-block h-3.5 w-px bg-bd/60 mx-0.5" />

            <span className="hidden md:inline-block text-xs font-display font-bold text-wh truncate">
              {featuredFilm.title}
            </span>
          </div>

          {/* Right: Theater Mode + CTA */}
          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              type="button"
              onClick={() => {
                const v = videoRef.current;
                const t = v ? v.currentTime : 0;
                if (v) {
                  v.pause();
                  setIsPlaying(false);
                }
                onOpenTheater(t);
              }}
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-bg2 border border-bd hover:border-pink/60 hover:text-pink text-wh text-xs font-display font-bold transition-colors cursor-pointer"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Theater</span>
            </button>

            <a
              href="#idea"
              className="inline-flex items-center gap-1 px-3.5 h-8 rounded-full bg-pink text-white text-xs font-display font-bold hover:opacity-90 transition-opacity"
            >
              Request AI Film
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}

// Lazy video: only loads when near viewport
function LazyVideoThumb({ src, onClick }: { src: string; onClick: () => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isNear, setIsNear] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const nearObserver = new IntersectionObserver(
      ([entry]) => setIsNear(entry.isIntersecting),
      { rootMargin: "200px" }
    );
    nearObserver.observe(el);
    return () => nearObserver.disconnect();
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const visObserver = new IntersectionObserver(
      ([entry]) => setIsVisible(entry.isIntersecting),
      { threshold: 0.2 }
    );
    visObserver.observe(el);
    return () => visObserver.disconnect();
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isVisible && isNear) {
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  }, [isVisible, isNear]);

  return (
    <div ref={containerRef} className="w-full h-full" onClick={onClick}>
      {isNear ? (
        <video
          ref={videoRef}
          src={src}
          muted
          loop
          playsInline
          preload="metadata"
          controlsList="nodownload nofullscreen noremoteplayback"
          disablePictureInPicture
          onLoadedData={() => setHasLoaded(true)}
          className="w-full h-full object-cover"
        />
      ) : null}
      {!hasLoaded && (
        <div className="absolute inset-0 bg-gradient-to-b from-[#1a1a2e] to-[#16213e] animate-pulse" />
      )}
    </div>
  );
}

function BayouGallery() {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  return (
    <>
      <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x snap-mandatory">
        {bayouSamples.map((page, i) => (
          <motion.div
            key={page.id}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="group cursor-pointer flex-shrink-0 snap-start"
            onClick={() => setActiveIdx(i)}
          >
            <div className="w-[150px] sm:w-[180px] md:w-[200px] aspect-[2/3] rounded-xl border-2 border-bd overflow-hidden relative bg-black hover:border-pink transition-colors duration-200 shadow-lg hover:shadow-pink/20">
              <Image
                src={page.src}
                alt={page.caption}
                fill
                className="object-cover group-hover:scale-[1.03] transition-transform duration-300"
                sizes="200px"
              />
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 to-transparent p-2 pt-6">
                <span className="text-white text-[11px] font-display font-bold">{page.caption}</span>
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Lightbox */}
      <AnimatePresence>
        {activeIdx !== null && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/95 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setActiveIdx(null)}
          >
            <motion.div
              initial={{ scale: 0.85, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: "spring", damping: 25 }}
              className="relative max-w-md w-full"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                onClick={() => setActiveIdx(null)}
                className="absolute -top-12 right-0 w-10 h-10 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors z-10 cursor-pointer"
              >
                <X className="w-5 h-5 text-white" />
              </button>

              <button
                onClick={() => setActiveIdx(Math.max(0, activeIdx - 1))}
                className="absolute left-2 sm:left-[-48px] top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 sm:bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors z-10 cursor-pointer"
                style={{ display: activeIdx === 0 ? "none" : "flex" }}
              >
                <ChevronLeft className="w-5 h-5 text-white" />
              </button>

              <button
                onClick={() => setActiveIdx(Math.min(bayouSamples.length - 1, activeIdx + 1))}
                className="absolute right-2 sm:right-[-48px] top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 sm:bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors z-10 cursor-pointer"
                style={{ display: activeIdx === bayouSamples.length - 1 ? "none" : "flex" }}
              >
                <ChevronRight className="w-5 h-5 text-white" />
              </button>

              <div className="relative aspect-[2/3] w-full rounded-2xl overflow-hidden border border-white/10">
                <Image
                  src={bayouSamples[activeIdx].src}
                  alt={bayouSamples[activeIdx].caption}
                  fill
                  className="object-contain bg-black"
                  sizes="(max-width: 640px) 90vw, 450px"
                  priority
                />
              </div>

              <p className="text-center text-white/70 text-xs font-display mt-3">
                {bayouSamples[activeIdx].caption} of 147
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

export default function VideosPage() {
  const isLight = useIsLightMode();
  const [activeVideo, setActiveVideo] = useState<ActiveVideoState | null>(null);
  const [activeFilter, setActiveFilter] = useState<PortfolioFilterId>("all");
  const [muted, setMuted] = useState(true);
  const [modalPlaying, setModalPlaying] = useState(true);
  const [modalProgress, setModalProgress] = useState(0);
  const modalVideoRef = useRef<HTMLVideoElement>(null);
  const modalResumeTimeRef = useRef<number | null>(null);

  const showFeaturedFilm = activeFilter === "all" || activeFilter === "AI Film";
  const showReelsGrid = activeFilter !== "AI Film";

  const filteredReels = reels.filter((reel) => {
    if (activeFilter === "all") return true;
    if (activeFilter === "AI Film") return false;
    if (activeFilter === "Brand & SaaS") {
      return reel.category === "Brand Video" || reel.category === "AI SaaS Video";
    }
    return reel.category === activeFilter;
  });

  const getFilterCount = (id: PortfolioFilterId) => {
    if (id === "all") return reels.length + 1;
    if (id === "AI Film") return 1;
    if (id === "Brand & SaaS") {
      return reels.filter((r) => r.category === "Brand Video" || r.category === "AI SaaS Video").length;
    }
    return reels.filter((r) => r.category === id).length;
  };

  const featuredSrc = isLight ? featuredFilm.lightSrc : featuredFilm.darkSrc;
  const activeModalSrc = activeVideo
    ? activeVideo.lightSrc && activeVideo.darkSrc
      ? isLight
        ? activeVideo.lightSrc
        : activeVideo.darkSrc
      : activeVideo.src ?? null
    : null;

  const openVideo = useCallback((video: ActiveVideoState, startTime?: number) => {
    modalResumeTimeRef.current = typeof startTime === "number" ? startTime : null;
    setActiveVideo(video);
    setMuted(false);
    setModalPlaying(true);
    setModalProgress(0);
  }, []);

  const closeVideo = useCallback(() => {
    setActiveVideo(null);
    setMuted(true);
    setModalProgress(0);
    modalResumeTimeRef.current = null;
  }, []);

  const navigateReel = useCallback(
    (dir: -1 | 1) => {
      if (activeVideo?.reelIndex === undefined) return;
      const nextIdx = activeVideo.reelIndex + dir;
      if (nextIdx < 0 || nextIdx >= filteredReels.length) return;
      const nextReel = filteredReels[nextIdx];
      openVideo({
        src: nextReel.src,
        category: nextReel.category,
        isWidescreen: false,
        reelIndex: nextIdx,
      });
    },
    [activeVideo, filteredReels, openVideo]
  );

  // Preserve modal playback position if theme toggles while watching a theme-aware video
  const prevModalSrcRef = useRef<string | null>(null);
  useEffect(() => {
    if (prevModalSrcRef.current && activeModalSrc && prevModalSrcRef.current !== activeModalSrc) {
      const video = modalVideoRef.current;
      if (video && !Number.isNaN(video.currentTime)) {
        modalResumeTimeRef.current = video.currentTime;
      }
    }
    prevModalSrcRef.current = activeModalSrc;
  }, [activeModalSrc]);

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if ((e.target as HTMLElement)?.closest(".video-protected")) {
        e.preventDefault();
      }
    };
    document.addEventListener("contextmenu", handler);
    return () => document.removeEventListener("contextmenu", handler);
  }, []);

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeVideo();
      if (e.key === "ArrowLeft") navigateReel(-1);
      if (e.key === "ArrowRight") navigateReel(1);
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [closeVideo, navigateReel]);

  return (
    <>
      <div className="min-h-screen pt-4 pb-20">
        {/* Hero Header */}
        <div className="max-w-5xl mx-auto px-5 mb-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-card border border-bd text-xs font-display font-bold uppercase tracking-widest text-pink mb-4">
              <Film className="w-3.5 h-3.5" />
              AI Video Production
            </span>

            <h1 className="font-display font-extrabold text-3xl md:text-4xl lg:text-5xl text-wh mb-3 leading-tight tracking-tight">
              Cinematic AI{" "}
              <span
                className="text-pink"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontStyle: "italic",
                  fontWeight: 600,
                }}
              >
                Video Portfolio
              </span>
            </h1>

            <p className="text-gr text-base md:text-lg max-w-2xl mx-auto mb-5">
              Studio-grade AI short films, product ads, brand commercials, and scroll-stopping reels built with frontier AI models.
            </p>

            {/* Unified Category Filter Tabs */}
            <div className="flex flex-wrap items-center justify-center gap-2">
              {portfolioFilters.map((tab) => {
                const isActive = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveFilter(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-display font-bold tracking-wide transition-all cursor-pointer ${
                      isActive
                        ? "bg-pink text-white shadow-sm"
                        : "bg-card border border-bd text-gr hover:text-wh hover:border-pink/40"
                    }`}
                  >
                    {tab.id === "AI Film" && <Sparkles className="w-3.5 h-3.5" />}
                    {tab.label} ({getFilterCount(tab.id)})
                  </button>
                );
              })}
            </div>
          </motion.div>
        </div>

        {/* Featured AI Short Film (Theme-Adaptive: Light / Dark) */}
        {showFeaturedFilm && (
          <section id="ai-films" className="max-w-4xl mx-auto px-5 mb-12 scroll-mt-24">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35 }}
            >
              <FeaturedFilmStage
                src={featuredSrc}
                onOpenTheater={(t) =>
                  openVideo(
                    {
                      title: featuredFilm.title,
                      category: featuredFilm.category,
                      lightSrc: featuredFilm.lightSrc,
                      darkSrc: featuredFilm.darkSrc,
                      isWidescreen: true,
                    },
                    t
                  )
                }
              />
            </motion.div>
          </section>
        )}

        {/* Short-Form Reels, Product Videos & Ad Creatives */}
        {showReelsGrid && (
          <section id="reels" className="max-w-7xl mx-auto px-5 scroll-mt-24">
            <motion.div
              layout
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4"
            >
              {filteredReels.map((reel, i) => (
                <motion.div
                  layout
                  key={reel.id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.03, 0.25) }}
                  className="group cursor-pointer"
                >
                  <div className="video-protected aspect-[9/16] rounded-2xl border border-bd overflow-hidden relative bg-black shadow-md group-hover:-translate-y-1 group-hover:border-pink/60 group-hover:shadow-xl transition-all duration-200">
                    <LazyVideoThumb
                      src={reel.src}
                      onClick={() =>
                        openVideo({
                          src: reel.src,
                          category: reel.category,
                          isWidescreen: false,
                          reelIndex: i,
                        })
                      }
                    />

                    <div className="absolute inset-0 z-[1] pointer-events-none" />

                    <div className="absolute inset-0 z-[2] flex items-center justify-center bg-black/20 group-hover:bg-black/10 transition-colors pointer-events-none">
                      <div className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm border border-white/20 flex items-center justify-center group-hover:bg-pink group-hover:border-pink group-hover:scale-110 transition-all shadow-lg">
                        <Play className="w-5 h-5 text-white ml-0.5" fill="white" />
                      </div>
                    </div>

                    <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent pt-8 pb-3 px-3 z-[3] pointer-events-none">
                      <span className="inline-block px-2.5 py-0.5 rounded-full text-white text-[10px] font-display font-bold uppercase tracking-wider bg-pink/95 shadow-sm">
                        {reel.category}
                      </span>
                    </div>
                  </div>
                </motion.div>
              ))}
            </motion.div>
          </section>
        )}

        {/* Section 3: Bayou Savage - AI Graphic Novel */}
        <section id="graphic-novel" className="max-w-6xl mx-auto px-5 mt-20 scroll-mt-24">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
          >
            <div className="text-center mb-6">
              <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-card border border-bd text-xs font-display font-bold uppercase tracking-widest text-pink mb-3">
                AI Graphic Novel
              </span>
              <h2 className="font-display font-extrabold text-2xl md:text-3xl text-wh mb-2">
                Bayou Savage:{" "}
                <span
                  className="text-pink"
                  style={{
                    fontFamily: "'Playfair Display', Georgia, serif",
                    fontStyle: "italic",
                    fontWeight: 600,
                  }}
                >
                  Guitar Ghost Fighter
                </span>
              </h2>
              <p className="text-gr text-sm max-w-xl mx-auto">
                147-page graphic novel — novel-to-comic adaptation delivered as print-ready PDF + Fixed-Layout EPUB for Amazon KDP publishing.
              </p>
            </div>

            <div className="rounded-2xl border border-pink/20 bg-gradient-to-br from-card to-card/80 p-5 md:p-7">
              <BayouGallery />
            </div>
          </motion.div>
        </section>

        {/* Write Your Idea */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          id="idea"
          className="max-w-2xl mx-auto px-5 mt-20 scroll-mt-24"
        >
          <div className="rounded-3xl border border-bd bg-card p-6 md:p-8 shadow-xl">
            <div className="text-center mb-6">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-pink/10 mb-3">
                <span className="text-2xl">💡</span>
              </div>
              <h3 className="font-display font-extrabold text-xl md:text-2xl text-wh mb-1.5">
                Have a Video Idea?
              </h3>
              <p className="text-gr text-sm max-w-md mx-auto">
                Share your concept — I&apos;ll craft a cinematic AI film, product ad, or reel tailored to your brand.
              </p>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const form = e.target as HTMLFormElement;
                const idea = (form.elements.namedItem("idea") as HTMLTextAreaElement).value;
                if (!idea.trim()) return;
                const msg = encodeURIComponent(`Hi Atif! I have a video idea:\n\n${idea}`);
                window.open(`https://wa.me/923196780720?text=${msg}`, "_blank");
                form.reset();
              }}
              className="max-w-lg mx-auto"
            >
              <textarea
                name="idea"
                rows={3}
                placeholder="Describe your video idea — product, AI film, mood, platform..."
                className="w-full rounded-xl border border-bd bg-bg2 text-wh px-4 py-3 text-sm font-display placeholder:text-gr/50 focus:outline-none focus:border-pink/50 focus:ring-1 focus:ring-pink/20 resize-none mb-4 transition-all"
              />
              <div className="flex items-center justify-between gap-4">
                <p className="text-[11px] text-gr font-display">Typically reply within 2 hours</p>
                <button
                  type="submit"
                  className="flex-shrink-0 px-6 py-2.5 rounded-full text-white text-sm font-display font-bold transition-all hover:scale-105 hover:shadow-lg cursor-pointer"
                  style={{ background: "#25D366" }}
                >
                  Send on WhatsApp →
                </button>
              </div>
            </form>
          </div>
        </motion.div>
      </div>

      {/* Fullscreen Cinema Modal */}
      <AnimatePresence>
        {activeModalSrc && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[9999] bg-black/92 backdrop-blur-md flex items-center justify-center p-4"
            onClick={closeVideo}
          >
            <motion.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={{ type: "spring", damping: 26 }}
              className={`relative w-full max-h-[90vh] video-protected ${
                activeVideo?.isWidescreen ? "max-w-5xl" : "max-w-[400px]"
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Top Modal Bar */}
              <div className="flex items-center justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 min-w-0">
                  {activeVideo?.category && (
                    <span className="px-2.5 py-1 rounded-full bg-pink text-white text-[10px] font-display font-bold uppercase tracking-wider flex-shrink-0">
                      {activeVideo.category}
                    </span>
                  )}
                  {activeVideo?.title && (
                    <span className="text-white/90 text-xs sm:text-sm font-display font-bold truncate">
                      {activeVideo.title}
                    </span>
                  )}
                </div>

                <button
                  onClick={closeVideo}
                  className="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors flex-shrink-0 cursor-pointer"
                  aria-label="Close video"
                >
                  <X className="w-5 h-5 text-white" />
                </button>
              </div>

              {/* Prev / Next arrows for Reels */}
              {activeVideo?.reelIndex !== undefined && activeVideo.reelIndex > 0 && (
                <button
                  type="button"
                  onClick={() => navigateReel(-1)}
                  className="absolute left-2 sm:-left-14 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 sm:bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors z-10 cursor-pointer"
                  aria-label="Previous reel"
                >
                  <ChevronLeft className="w-5 h-5 text-white" />
                </button>
              )}

              {activeVideo?.reelIndex !== undefined &&
                activeVideo.reelIndex < filteredReels.length - 1 && (
                  <button
                    type="button"
                    onClick={() => navigateReel(1)}
                    className="absolute right-2 sm:-right-14 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/60 sm:bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors z-10 cursor-pointer"
                    aria-label="Next reel"
                  >
                    <ChevronRight className="w-5 h-5 text-white" />
                  </button>
                )}

              <div className="rounded-2xl overflow-hidden bg-[#141210] border border-white/10 shadow-2xl">
                <video
                  ref={modalVideoRef}
                  src={activeModalSrc}
                  autoPlay
                  loop
                  muted={muted}
                  playsInline
                  controlsList="nodownload nofullscreen noremoteplayback"
                  disablePictureInPicture
                  onClick={() => {
                    const v = modalVideoRef.current;
                    if (!v) return;
                    if (v.paused) {
                      v.play().catch(() => {});
                      setModalPlaying(true);
                    } else {
                      v.pause();
                      setModalPlaying(false);
                    }
                  }}
                  onLoadedData={() => {
                    const video = modalVideoRef.current;
                    if (video && modalResumeTimeRef.current !== null) {
                      try {
                        video.currentTime = modalResumeTimeRef.current;
                      } catch {}
                      modalResumeTimeRef.current = null;
                      video.play().catch(() => {});
                    }
                  }}
                  onTimeUpdate={(e) => {
                    const v = e.currentTarget;
                    if (v.duration) setModalProgress((v.currentTime / v.duration) * 100);
                  }}
                  className="w-full block cursor-pointer"
                  style={{ maxHeight: "76vh" }}
                />

                {/* Modal Dedicated Control Bar Below Video */}
                <div className="px-4 py-3 bg-[#141210] border-t border-white/10">
                  <div
                    onClick={(e) => {
                      const v = modalVideoRef.current;
                      if (!v || !v.duration) return;
                      const rect = e.currentTarget.getBoundingClientRect();
                      const ratio = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
                      v.currentTime = ratio * v.duration;
                      setModalProgress(ratio * 100);
                    }}
                    className="w-full h-1.5 rounded-full bg-white/20 hover:h-2 transition-all cursor-pointer mb-2.5 overflow-hidden"
                  >
                    <div
                      className="h-full rounded-full bg-pink"
                      style={{ width: `${modalProgress}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        const v = modalVideoRef.current;
                        if (!v) return;
                        if (v.paused) {
                          v.play().catch(() => {});
                          setModalPlaying(true);
                        } else {
                          v.pause();
                          setModalPlaying(false);
                        }
                      }}
                      className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition-colors cursor-pointer"
                      aria-label={modalPlaying ? "Pause" : "Play"}
                    >
                      {modalPlaying ? (
                        <Pause className="w-3.5 h-3.5" fill="white" />
                      ) : (
                        <Play className="w-3.5 h-3.5 ml-0.5" fill="white" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setMuted(!muted)}
                      className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-display font-bold transition-colors cursor-pointer"
                      aria-label={muted ? "Unmute" : "Mute"}
                    >
                      {muted ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5" />
                          <span>Muted</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Sound On</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
