import React from 'react';

// One 16:9 media slot for every project card (home Selected work, /projects),
// so the cards line up whatever the project has to show:
//   - `thumbnail`: a product screenshot (`npm run portfolio:thumbs`, 16:9, plain);
//   - `image`: an old 16:9 text banner;
//   - `visual`: a drawn illustration in its `compact` form (AgentsVisual, PipelineVisual).
// Whichever it is sits in the same macOS window frame on a soft violet backdrop, running off the
// bottom edge (the content's bottom few percent are cut; keep what matters above it).
// The parent card is the `group`: the window lifts slightly on hover.
const ProjectMedia: React.FC<{
  alt: string;
  thumbnail?: string;
  image?: string;
  visual?: React.ReactNode;
  className?: string;
}> = ({ alt, thumbnail, image, visual, className = '' }) => {
  const src = thumbnail ?? image;
  return (
    <div className={`relative aspect-video w-full overflow-hidden rounded-[12px] bg-ld-canvas ${className}`}>
      <MacWindow>
        {src ? (
          <img src={src} alt={alt} loading="lazy" decoding="async" className="absolute inset-0 w-full h-full object-cover object-top" />
        ) : (
          visual
        )}
      </MacWindow>
      <span className="pointer-events-none absolute inset-0 rounded-[12px] ring-1 ring-inset ring-white/[0.06]" />
    </div>
  );
};

// macOS traffic lights, in Apple's window colours.
const LIGHTS = ['#ff5f57', '#febc2e', '#28c840'];

/** Dark macOS window around the media: title bar with traffic lights, no bottom edge (it bleeds off the slot). */
const MacWindow: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <>
    <span
      aria-hidden="true"
      className="absolute inset-0 bg-[radial-gradient(120%_90%_at_50%_0%,rgba(139,121,255,0.32)_0%,rgba(139,121,255,0.08)_45%,transparent_75%),linear-gradient(180deg,#17142b_0%,#0c0b16_100%)]"
    />
    <div className="absolute left-[6%] right-[6%] top-[9%] -bottom-[6%] flex flex-col overflow-hidden rounded-t-[10px] bg-[#1d1c24] ring-1 ring-white/[0.12] shadow-[0_18px_40px_-12px_rgba(0,0,0,0.7)] transition-transform duration-[550ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-[2%]">
      <span aria-hidden="true" className="flex-shrink-0 h-[22px] px-2.5 flex items-center gap-[5px] bg-[#2a2933] border-b border-black/40">
        {LIGHTS.map((c) => (
          <span key={c} className="w-[7px] h-[7px] rounded-full" style={{ backgroundColor: c }} />
        ))}
      </span>
      {/* Window is narrower than the slot, so the 16:9 content keeps its width and loses a sliver at the bottom. */}
      <div className="relative w-full aspect-video flex-shrink-0">{children}</div>
    </div>
  </>
);

export default ProjectMedia;
