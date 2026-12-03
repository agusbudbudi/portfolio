import React from 'react';

// Community avatars are rounded squares, not circles.
const CommunityAvatar: React.FC<{ name: string; src: string | null; size?: number }> = ({ name, src, size = 36 }) =>
  src ? (
    <img src={src} alt="" width={size} height={size} referrerPolicy="no-referrer" className="shrink-0 rounded-lg object-cover" style={{ width: size, height: size }} />
  ) : (
    <span aria-hidden="true" className="shrink-0 rounded-lg bg-ld-lilac text-ld-violet text-xs font-semibold flex items-center justify-center" style={{ width: size, height: size }}>
      {name.trim().charAt(0).toUpperCase() || '?'}
    </span>
  );

export default CommunityAvatar;
