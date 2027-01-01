import React from 'react';

// One list row for the member dashboard lists (Booking Saya, Sesi Mentoring,
// Pesanan): a grey header strip (icon, code, status, meta on the right) over
// a body with the title, an optional subtitle, then a footer line (who / what
// next) with the row actions. Keep lists on this so they look the same.

interface ListItemCardProps {
  /** Small header icon (14px lucide, brand colour); leave out when `leading` already shows one. */
  icon?: React.ReactNode;
  /** Booking id or order code, shown in capitals. */
  code: string;
  /** A StatusBadge (or OrderStatusChip). */
  status: React.ReactNode;
  /** Right side of the header: session date, order date. */
  meta?: React.ReactNode;
  /** Optional picture left of the title (e.g. the product icon in Pesanan). */
  leading?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  /** Left of the actions: a ListItemPerson, or a short next-step line. */
  footer?: React.ReactNode;
  /** LIST_ACTION_* buttons or links. */
  actions?: React.ReactNode;
  /** Put the actions under the footer on phones, full width (rows with several actions). */
  stackActionsOnMobile?: boolean;
}

const ListItemCard: React.FC<ListItemCardProps> = ({
  icon, code, status, meta, leading, title, subtitle, footer, actions, stackActionsOnMobile = false,
}) => (
  <div className="rounded-xl border border-ld-frost bg-white overflow-hidden">
    <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3.5 py-2.5 bg-ld-cloud/60 border-b border-ld-frost">
      <div className="flex items-center gap-2 min-w-0">
        {icon && <span className="flex shrink-0 text-ld-violet" aria-hidden="true">{icon}</span>}
        <span className="text-xs font-medium text-ld-graphite truncate uppercase">{code}</span>
        <span className="text-xs text-ld-ash shrink-0" aria-hidden="true">|</span>
        <span className="flex shrink-0">{status}</span>
      </div>
      {meta && <span className="text-xs font-semibold text-ld-onyx shrink-0">{meta}</span>}
    </div>
    <div className="p-3.5">
      <div className={`flex items-center gap-3 ${footer || actions ? 'mb-3' : ''}`}>
        {leading}
        <div className="min-w-0">
          <p className="m-0 font-ld-display text-base font-semibold tracking-[-0.01em] text-ld-onyx">{title}</p>
          {subtitle && <p className="m-0 mt-0.5 text-xs text-ld-slate">{subtitle}</p>}
        </div>
      </div>
      {(footer || actions) && (
        <div className={stackActionsOnMobile
          ? 'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3'
          : 'flex items-center justify-between gap-3'}
        >
          <div className="min-w-0">{footer}</div>
          {actions && (
            <div className={`flex items-center gap-1.5 flex-wrap ${stackActionsOnMobile ? 'sm:shrink-0 max-sm:[&>*]:flex-1' : 'shrink-0'}`}>
              {actions}
            </div>
          )}
        </div>
      )}
    </div>
  </div>
);

/** Footer block for a person: 32px avatar (photo or initial) with a small label over the name. */
export const ListItemPerson: React.FC<{ label: string; name: string; avatarUrl?: string | null }> = ({ label, name, avatarUrl }) => (
  <div className="flex items-center gap-2.5 min-w-0">
    {avatarUrl ? (
      <img src={avatarUrl} alt={name} width={32} height={32} className="w-8 h-8 rounded-md object-cover shrink-0" />
    ) : (
      <div className="w-8 h-8 rounded-md bg-ld-lilac text-ld-violet flex items-center justify-center text-sm font-semibold shrink-0" aria-hidden="true">
        {name.charAt(0).toUpperCase()}
      </div>
    )}
    <div className="min-w-0">
      <p className="m-0 text-xs text-ld-fog leading-tight">{label}</p>
      <p className="m-0 text-sm font-medium text-ld-onyx truncate leading-tight">{name}</p>
    </div>
  </div>
);

export default ListItemCard;
