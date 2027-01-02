import React from 'react';

// One 16:9 media slot for every project card (home Selected work, /projects),
// so the cards line up whatever the project has to show:
//   - `thumbnail`: a composition from `npm run portfolio:thumbs` (<id>-thumb.webp, 16:10; the
//     edges are cropped, everything that matters sits in the centre safe area);
//   - `image`: an old 16:9 text banner, edge to edge;
//   - `visual`: a drawn illustration in its `compact` form (AgentsVisual, PipelineVisual).
// The parent card is the `group`: the media zooms slightly on hover.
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
      {src ? (
        <img
          src={src}
          alt={alt}
          loading="lazy"
          decoding="async"
          className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
      ) : (
        <div className="absolute inset-0 transition-transform duration-500 ease-out group-hover:scale-[1.02]">{visual}</div>
      )}
      <span className="pointer-events-none absolute inset-0 rounded-[12px] ring-1 ring-inset ring-white/[0.06]" />
    </div>
  );
};

export default ProjectMedia;
