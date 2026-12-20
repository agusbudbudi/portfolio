import React, { useState } from 'react';

// Round photo of a mentor or learner, with initials when there is no photo or
// it fails to load (same fallback idea as the booking wizard's mentor avatar).

const PersonAvatar: React.FC<{ name: string; src?: string; size?: number }> = ({ name, src, size = 40 }) => {
  const [broken, setBroken] = useState(false);
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || 'M';
  if (src && !broken) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        onError={() => setBroken(true)}
        // Google profile photos (users.avatar_url) can refuse requests that carry a referrer.
        referrerPolicy="no-referrer"
        className="rounded-full object-cover shrink-0 bg-ld-cloud ring-1 ring-ld-frost"
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      className="rounded-full bg-ld-lilac text-[#1f6fbf] font-semibold flex items-center justify-center shrink-0"
      style={{ width: size, height: size, fontSize: Math.max(9, Math.round(size * 0.36)) }}
    >
      {initials}
    </span>
  );
};

export default PersonAvatar;
