import React, { useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { GLASS_SURFACE } from '../../../../components/common/glass';
import { track } from '../../../../lib/analytics';
import { HOME_VIDEO, formatVideoDuration } from '../../data/homeVideo';

// "Cara belajar di Mentor.QA": the one-minute explainer video, between the
// skill tiles (what a QA needs) and the program slider (each program in
// detail). Never autoplays: preload="none" + a poster image, so nothing of the
// video is downloaded until the visitor presses play. The overlay is shown
// only before the first play; after that the native controls take over.

const MILESTONES = [25, 50, 75] as const;

const duration = formatVideoDuration(HOME_VIDEO.durationSeconds);

const HomeVideoSection: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [started, setStarted] = useState(false);
  const sent = useRef<Set<number>>(new Set());

  const start = () => {
    const video = videoRef.current;
    if (!video) return;
    setStarted(true);
    track('home_video_played', { video: 'cara_belajar' });
    // play() rejects when the browser blocks it (rare after a click) or the
    // file fails to load; the native controls are visible by then, so the
    // visitor can still press play there.
    void video.play().catch(() => {});
  };

  const onTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || !video.duration) return;
    const percent = (video.currentTime / video.duration) * 100;
    for (const m of MILESTONES) {
      if (percent >= m && !sent.current.has(m)) {
        sent.current.add(m);
        track('home_video_progress', { video: 'cara_belajar', percent: m });
      }
    }
  };

  const onEnded = () => {
    if (sent.current.has(100)) return;
    sent.current.add(100);
    track('home_video_progress', { video: 'cara_belajar', percent: 100 });
  };

  return (
    <section id="cara-belajar" aria-labelledby="cara-belajar-title" // same soft brand-blue glow from the top edge as the program slider below
      className="relative bg-white bg-[radial-gradient(ellipse_75%_45%_at_50%_0%,rgba(59,158,255,0.06),rgba(201,228,255,0.14)_45%,transparent_80%)] scroll-mt-16 font-ld-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-12 pb-4 lg:pt-24 lg:pb-8 flex flex-col items-center gap-8 lg:gap-10">
        <div className="max-w-2xl text-center">
          <h2 id="cara-belajar-title" className="m-0 font-semibold text-[28px] sm:text-[36px] lg:text-[44px] leading-[1.1] tracking-[-0.02em] text-ld-graphite">
            Belajar, praktik, buktikan.<br className="hidden sm:block" /> <span className="text-ld-violet">Lihat alurnya dalam 1 menit</span>
          </h2>
        </div>

        {/* glass frame (same surface as the step slideshow frame) around a dark 16:9 player */}
        <div className={`relative w-full rounded-[28px] p-2 sm:p-3 ${GLASS_SURFACE} shadow-[0_30px_80px_-30px_rgba(19,22,40,0.45)]`}>
          <div className="relative aspect-video overflow-hidden rounded-[20px] bg-[#0b1020]">
            <video
              ref={videoRef}
              src={HOME_VIDEO.src}
              poster={HOME_VIDEO.poster}
              preload="none"
              playsInline
              controls={started}
              controlsList="nodownload"
              onTimeUpdate={onTimeUpdate}
              onEnded={onEnded}
              aria-label={HOME_VIDEO.title}
              className="absolute inset-0 w-full h-full object-cover"
            />

            {!started && (
              <button
                type="button"
                onClick={start}
                aria-label={`Putar video: ${HOME_VIDEO.title} (${duration})`}
                className="group absolute inset-0 flex items-center justify-center cursor-pointer border-0 p-0 bg-transparent focus-visible:outline-none"
              >
                {/* the poster is the <video> poster; this layer only dims it and holds the button */}
                <img
                  src={HOME_VIDEO.poster}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  width={1600}
                  height={900}
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(11,16,32,0.15),rgba(11,16,32,0.55))] transition-opacity duration-300 group-hover:opacity-80" />
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#0b1020]/90 to-transparent" />

                <span className="relative flex items-center justify-center">
                  <span aria-hidden="true" className="absolute w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-white/30 motion-safe:animate-ping [animation-duration:2.2s]" />
                  <span className="relative w-16 h-16 sm:w-24 sm:h-24 rounded-full bg-white text-ld-violet flex items-center justify-center shadow-[0_12px_40px_rgba(37,144,255,0.45)] transition-transform duration-300 group-hover:scale-105 group-active:scale-95 group-focus-visible:ring-4 group-focus-visible:ring-white/70">
                    <Play aria-hidden="true" className="w-7 h-7 sm:w-10 sm:h-10 translate-x-[2px] fill-current" strokeWidth={0} />
                  </span>
                </span>

                <span className="absolute left-4 right-4 bottom-3 sm:left-6 sm:bottom-5 flex items-center gap-2 text-left text-white">
                  <span className="text-sm sm:text-base font-semibold truncate">{HOME_VIDEO.title}</span>
                  <span className="shrink-0 px-2 py-0.5 rounded-full bg-white/15 backdrop-blur text-xs font-medium tabular-nums">{duration}</span>
                </span>
              </button>
            )}
          </div>
        </div>

      </div>
    </section>
  );
};

export default HomeVideoSection;
