import React, { useState } from 'react';
import type { CommunityLinkPreview } from '../../../types/community';

// Image box has a fixed size so loading it never shifts the chat. Thumbnails
// load straight from the other site, so no referrer is sent.
const LinkPreviewCard: React.FC<{ preview: CommunityLinkPreview }> = ({ preview }) => {
  const [broken, setBroken] = useState(false);
  return (
    <a
      href={preview.url}
      target="_blank"
      rel="noopener noreferrer nofollow"
      className="flex flex-col sm:flex-row w-full max-w-[440px] overflow-hidden rounded-lg border border-ld-frost bg-white no-underline hover:border-ld-ash"
    >
      {preview.thumbnail && !broken && (
        <img
          src={preview.thumbnail}
          alt=""
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setBroken(true)}
          className="h-32 w-full sm:h-24 sm:w-32 shrink-0 object-cover bg-ld-cloud"
        />
      )}
      <span className="flex flex-col gap-1 min-w-0 px-3 py-2.5">
        <span className="text-[11px] text-ld-slate truncate">{preview.source}</span>
        <span className="text-[13px] font-semibold leading-snug text-ld-onyx line-clamp-2 [overflow-wrap:anywhere]">{preview.title}</span>
        {preview.description && <span className="text-xs text-ld-slate line-clamp-2 [overflow-wrap:anywhere]">{preview.description}</span>}
      </span>
    </a>
  );
};

export default LinkPreviewCard;
