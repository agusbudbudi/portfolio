import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, ChevronDown, CircleUserRound, ClipboardCheck, LogOut, ShieldCheck, UserRound, type LucideIcon } from 'lucide-react';
import { useDashboardViewStore, type DashboardView } from '../../../../store/useDashboardViewStore';

// Own account page; shared by every dashboard view (no view switch).
export const PROFILE_PATH = '/dashboard/profil';

const ROLE_BADGE_OUTLINE = 'text-ld-violet bg-ld-lilac rounded-full px-1.5 py-0 text-[10px] font-medium';

interface ProfileMenuUser {
  name: string;
  email: string;
  avatarUrl: string | null;
}

interface ProfileMenuProps {
  user: ProfileMenuUser;
  /** Omit/null to hide the role badge (e.g. plain mentee accounts). */
  roleLabel?: string | null;
  onLogout: () => void;
  /** Admins and verified mentors: show the view switcher. */
  showViewSwitch?: boolean;
  /** The views this account may switch between (default admin + user). */
  views?: DashboardView[];
  /** The view this menu sits in (the dashboard on screen). */
  currentView?: DashboardView;
}

const VIEW_OPTIONS: { id: DashboardView; label: string; hint: string; icon: LucideIcon }[] = [
  { id: 'admin', label: 'Tampilan Admin', hint: 'Kelola konten, user & mentoring', icon: ShieldCheck },
  { id: 'mentor', label: 'Tampilan Mentor', hint: 'Antrian review & sesi mentoring', icon: ClipboardCheck },
  { id: 'user', label: 'Tampilan User', hint: 'Belajar, portfolio & booking kamu', icon: UserRound },
];

// Top-right header identity control — avatar/name/role trigger + a click-open
// tray with account details and logout. Shared by AdminDashboard and
// MemberDashboard so both header areas stay visually and behaviorally
// identical; only `roleLabel` differs per dashboard.
const ProfileMenu: React.FC<ProfileMenuProps> = ({ user, roleLabel, onLogout, showViewSwitch = false, views = ['admin', 'user'], currentView = 'user' }) => {
  const [open, setOpen] = useState(false);
  const reduce = useReducedMotion();
  const view = currentView;
  const setView = useDashboardViewStore((s) => s.setView);
  const resetView = useDashboardViewStore((s) => s.reset);
  const navigate = useNavigate();
  const onProfile = useLocation().pathname.replace(/\/+$/, '') === PROFILE_PATH;

  const switchView = (next: DashboardView) => {
    setOpen(false);
    if (next === view) return;
    setView(next);
    // Section paths differ per view (and some overlap with different
    // meanings, e.g. /portfolios), so always land on the view's home.
    navigate('/dashboard');
    window.scrollTo({ top: 0 });
  };
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open]);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="flex items-center gap-2.5 min-w-0 cursor-pointer bg-transparent border-none p-0"
      >
        <div className="hidden sm:flex flex-col items-end min-w-0">
          <p className="m-0 text-sm font-semibold text-ld-onyx leading-tight truncate">{user.name}</p>
          {roleLabel && <span className={`inline-block ${ROLE_BADGE_OUTLINE}`}>{roleLabel}</span>}
        </div>
        {user.avatarUrl ? (
          <img src={user.avatarUrl} alt={user.name} width={32} height={32} className="w-8 h-8 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
        ) : (
          <div className="w-8 h-8 rounded-full bg-ld-lilac text-ld-violet flex items-center justify-center text-sm font-semibold shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
        )}
        <ChevronDown size={16} className={`text-ld-fog shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>

      <AnimatePresence>
        {open && (
        <motion.div
          key="profile-menu"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.97 }}
          animate={reduce ? { opacity: 1, transition: { duration: 0.12 } } : { opacity: 1, y: 0, scale: 1, transition: { type: 'spring', damping: 28, stiffness: 420, mass: 0.7 } }}
          exit={reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.14, ease: [0.4, 0, 1, 1] } }}
          className="origin-top-right absolute right-0 top-full mt-2 w-64 rounded-xl border border-ld-frost bg-white shadow-[rgba(39,40,53,0.1)_0px_0px_0px_1px,rgba(39,40,53,0.08)_0px_24px_24px_-12px] z-50 overflow-hidden">
          <div className="p-4 flex items-start gap-3 border-b border-ld-frost/60">
            {user.avatarUrl ? (
              <img src={user.avatarUrl} alt={user.name} width={40} height={40} className="w-10 h-10 rounded-full object-cover shrink-0" referrerPolicy="no-referrer" />
            ) : (
              <div className="w-10 h-10 rounded-full bg-ld-lilac text-ld-violet flex items-center justify-center text-base font-semibold shrink-0">
                {user.name.charAt(0).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="m-0 text-sm font-semibold text-ld-onyx leading-tight truncate">{user.name}</p>
              <p className="m-0 text-xs text-ld-fog leading-tight truncate mt-0.5">{user.email}</p>
              {roleLabel && <span className={`inline-block mt-1.5 ${ROLE_BADGE_OUTLINE}`}>{roleLabel}</span>}
            </div>
          </div>
          <div className="p-2 border-b border-ld-frost/60">
            <Link
              to={PROFILE_PATH}
              onClick={() => setOpen(false)}
              aria-current={onProfile ? 'page' : undefined}
              className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg no-underline transition-colors ${onProfile ? 'bg-ld-lilac/60' : 'hover:bg-ld-cloud'}`}
            >
              <CircleUserRound size={17} className={`shrink-0 ${onProfile ? 'text-ld-violet' : 'text-ld-slate'}`} />
              <span className="min-w-0 flex-1">
                <span className={`block text-sm leading-tight ${onProfile ? 'font-semibold text-ld-violet' : 'font-medium text-ld-slate'}`}>Lihat Profil</span>
                <span className="block text-[11px] text-ld-fog leading-tight mt-0.5 truncate">Identitas dan pencapaian kamu</span>
              </span>
            </Link>
          </div>
          {showViewSwitch && (
            <div className="p-2 border-b border-ld-frost/60">
              <p className="px-3 pt-1 pb-1.5 m-0 text-[10px] font-semibold uppercase tracking-widest text-ld-fog">Ganti tampilan</p>
              {VIEW_OPTIONS.filter((option) => views.includes(option.id)).map((option) => {
                const Icon = option.icon;
                const active = option.id === view;
                return (
                  <button
                    key={option.id}
                    onClick={() => switchView(option.id)}
                    aria-pressed={active}
                    className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left cursor-pointer border-none transition-colors ${active ? 'bg-ld-lilac/60' : 'bg-transparent hover:bg-ld-cloud'}`}
                  >
                    <Icon size={17} className={`shrink-0 ${active ? 'text-ld-violet' : 'text-ld-slate'}`} />
                    <span className="min-w-0 flex-1">
                      <span className={`block text-sm leading-tight ${active ? 'font-semibold text-ld-violet' : 'font-medium text-ld-slate'}`}>{option.label}</span>
                      <span className="block text-[11px] text-ld-fog leading-tight mt-0.5 truncate">{option.hint}</span>
                    </span>
                    {active && <Check size={16} className="shrink-0 text-ld-violet" />}
                  </button>
                );
              })}
            </div>
          )}
          <div className="p-2">
            <button
              onClick={() => { setOpen(false); resetView(); onLogout(); }}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium text-ld-slate hover:bg-red-50 hover:text-red-500 cursor-pointer bg-transparent border-none text-left transition-colors"
            >
              <LogOut size={17} className="shrink-0" /> Logout
            </button>
          </div>
        </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default ProfileMenu;
