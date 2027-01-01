import React, { lazy, Suspense, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  RefreshCw, CircleUserRound,
  Users, BookOpen, SlidersHorizontal, CalendarCheck, Menu, X,
  UserSquare2, Wrench, ClipboardCheck, LayoutDashboard, UserCog, Sparkles, Newspaper, Tag, GraduationCap, MessageSquareText, Mail, Award, HelpCircle, Megaphone, Quote,
  type LucideIcon,
  ShoppingBag, Package, ChevronDown,
} from 'lucide-react';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { useAdminConfigStore } from '../../../../store/useAdminConfigStore';
import { useAdminMentorStore } from '../../../../store/useAdminMentorStore';
import { useAdminBookingsStore } from '../../../../store/useAdminBookingsStore';
import { useAdminPortfolioStore } from '../../../../store/useAdminPortfolioStore';
import { useAdminUsersStore } from '../../../../store/useAdminUsersStore';
import { useAdminQaLibraryCategoriesStore } from '../../../../store/useAdminQaLibraryCategoriesStore';
import LoadingState from '../../../../components/common/LoadingState';
import ProfileMenu from './ProfileMenu';

// Each tab is its own chunk: the shell paints without downloading every
// admin screen, and a tab loads on first visit.
const AdminHomeTab = lazy(() => import('../superadmin/AdminHomeTab'));
const BookingRulesTab = lazy(() => import('../superadmin/BookingRulesTab'));
const TopicsTab = lazy(() => import('../superadmin/TopicsTab'));
const MentorsTab = lazy(() => import('../mentor/MentorsTab'));
const BookingsTab = lazy(() => import('../superadmin/BookingsTab'));
const PortfoliosTab = lazy(() => import('../superadmin/PortfoliosTab'));
const ToolsTab = lazy(() => import('../superadmin/ToolsTab'));
const SkillsTab = lazy(() => import('../superadmin/SkillsTab'));
const UsersTab = lazy(() => import('../superadmin/UsersTab'));
const QaLibraryTab = lazy(() => import('../superadmin/QaLibraryTab'));
const QaLibraryCategoriesTab = lazy(() => import('../superadmin/QaLibraryCategoriesTab'));
const QaCoursesTab = lazy(() => import('../superadmin/QaCoursesTab'));
const FeedbackTab = lazy(() => import('../superadmin/feedback/FeedbackTab'));
const TestimonialsTab = lazy(() => import('../superadmin/TestimonialsTab'));
const AdminOrdersTab = lazy(() => import('../superadmin/orders/AdminOrdersTab'));
const AdminProductsTab = lazy(() => import('../superadmin/orders/AdminProductsTab'));
const AdminKitsTab = lazy(() => import('../superadmin/orders/AdminKitsTab'));
const CertificatesTab = lazy(() => import('../superadmin/CertificatesTab'));
const EmailCampaignsTab = lazy(() => import('../superadmin/email/EmailCampaignsTab'));
const FaqTab = lazy(() => import('../superadmin/faq/FaqTab'));
const PortfolioReviewsTab = lazy(() => import('../superadmin/reviews/PortfolioReviewsTab'));
const AnnouncementBannerTab = lazy(() => import('../superadmin/banner/AnnouncementBannerTab'));
const ProfilePage = lazy(() => import('../../../profile/ProfilePage'));

type NavId =
  | 'home' | 'bookings' | 'mentors' | 'users' | 'topics' | 'rules' | 'portfolios' | 'tools' | 'skills'
  | 'qa-library' | 'qa-library-categories' | 'qa-courses' | 'feedback' | 'certificates' | 'email-campaigns' | 'faq' | 'portfolio-reviews' | 'profil' | 'top-banner' | 'testimonials' | 'orders' | 'products';

/** Tabs that read useAdminConfigStore (topics / booking rules) and must wait for it. */
const CONFIG_TABS: ReadonlySet<NavId> = new Set(['topics', 'rules', 'bookings', 'mentors']);

interface NavSubItem {
  /** Path segment after the item's own path ('' = the item's main page). */
  slug: string;
  label: string;
  description: string;
}

interface NavItem {
  id: NavId;
  label: string;
  description: string;
  icon: LucideIcon;
  /** Pages under this menu, listed below it in the sidebar while it is open. */
  subItems?: NavSubItem[];
}

interface NavGroup {
  id: string;
  label: string;
  items: NavItem[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    items: [
      { id: 'home', label: 'Dashboard', description: 'Ringkasan aktivitas mentoring', icon: LayoutDashboard },
    ],
  },
  {
    id: 'mentoring',
    label: 'Mentoring',
    items: [
      { id: 'bookings', label: 'Bookings', description: 'Booking sesi mentoring', icon: CalendarCheck },
      { id: 'mentors', label: 'Mentors', description: 'Kelola mentor & jadwal', icon: Users },
      {
        id: 'portfolio-reviews', label: 'Review Portfolio', description: 'Pengajuan review, konfirmasi pembayaran, tenggat mentor', icon: ClipboardCheck,
        subItems: [
          { slug: '', label: 'Antrian', description: 'Pengajuan review, konfirmasi pembayaran, tenggat mentor' },
          { slug: 'pengaturan', label: 'Pengaturan', description: 'Harga per project, metode pembayaran, mentor yang menerima review' },
          { slug: 'rekap-fee', label: 'Rekap fee mentor', description: 'Review terkirim per mentor per bulan, untuk pembayaran mentor' },
        ],
      },
    ],
  },
  {
    id: 'sales',
    label: 'Penjualan',
    items: [
      { id: 'orders', label: 'Pesanan', description: 'Semua pesanan semua produk, cek bukti transfer, refund', icon: ShoppingBag },
      {
        id: 'products', label: 'Produk', description: 'Katalog, harga dan isi halaman produk', icon: Package,
        subItems: [
          { slug: '', label: 'Katalog', description: 'Katalog, harga dan isi halaman produk' },
          { slug: 'kit', label: 'Kit', description: 'Isi berbayar yang dibuka pembeli di Kit Saya' },
        ],
      },
    ],
  },
  {
    id: 'mentee',
    label: 'Portfolio Mentee',
    items: [
      { id: 'portfolios', label: 'Portfolios', description: 'Portfolio mentee QA', icon: UserSquare2 },
    ],
  },
  {
    id: 'accounts',
    label: 'Accounts',
    items: [
      { id: 'users', label: 'Users', description: 'Semua akun terdaftar', icon: UserCog },
    ],
  },
  {
    id: 'marketing',
    label: 'Marketing',
    items: [
      { id: 'email-campaigns', label: 'Email Campaign', description: 'Kirim info dan pengingat ke user terdaftar', icon: Mail },
      { id: 'top-banner', label: 'Top Banner', description: 'Banner event di atas header semua halaman', icon: Megaphone },
      { id: 'testimonials', label: 'Testimoni', description: 'Testimoni dari halaman /testimoni, ditinjau sebelum tampil', icon: Quote },
    ],
  },
  {
    id: 'content',
    label: 'Content',
    items: [
      { id: 'qa-library', label: 'Articles', description: 'Artikel & materi QA library', icon: Newspaper },
      { id: 'qa-library-categories', label: 'Article Categories', description: 'Kategori artikel QA library', icon: Tag },
      { id: 'qa-courses', label: 'Courses', description: 'Jalur belajar: artikel + misi simulator', icon: GraduationCap },
      { id: 'feedback', label: 'Feedback', description: 'Bank pertanyaan dan flow untuk checkpoint QA Course', icon: MessageSquareText },
      { id: 'certificates', label: 'Certificates', description: 'Sertifikat yang terbit dan pencabutannya', icon: Award },
      { id: 'faq', label: 'FAQ', description: 'Halaman /faq dan FAQ di setiap landing', icon: HelpCircle },
    ],
  },
  {
    id: 'master-data',
    label: 'Master Data',
    items: [
      { id: 'topics', label: 'Topics', description: 'Topik sesi mentoring', icon: BookOpen },
      { id: 'tools', label: 'Tools', description: 'Master tools untuk project portfolio', icon: Wrench },
      { id: 'skills', label: 'Skills', description: 'Master skill untuk portfolio mentee', icon: Sparkles },
      { id: 'rules', label: 'Booking Rules', description: 'Hari aktif, aturan & batasan booking', icon: SlidersHorizontal },
    ],
  },
];

import { useSnackbarStore } from '../../../../store/useSnackbarStore';

const NAV_ITEMS: NavItem[] = NAV_GROUPS.flatMap((group) => group.items);

const AdminDashboard: React.FC = () => {
  const logout = useAdminAuthStore((s) => s.logout);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const user = useAdminAuthStore((s) => s.user);
  const { loading, loadError, load } = useAdminConfigStore();
  const loadMentors = useAdminMentorStore((s) => s.load);
  const loadBookings = useAdminBookingsStore((s) => s.load);
  const loadPortfolios = useAdminPortfolioStore((s) => s.load);
  const loadUsers = useAdminUsersStore((s) => s.load);
  const loadQaLibraryCategories = useAdminQaLibraryCategoriesStore((s) => s.load);
  const location = useLocation();
  const navigate = useNavigate();
  const activeNav: NavId = (() => {
    const seg = location.pathname.replace(/^\/dashboard\/?/, '').split('/')[0];
    const validIds: NavId[] = [
      'bookings', 'mentors', 'users', 'topics', 'rules', 'portfolios', 'tools', 'skills',
      'qa-library', 'qa-library-categories', 'qa-courses', 'feedback', 'certificates', 'email-campaigns', 'faq', 'portfolio-reviews', 'profil', 'top-banner', 'testimonials', 'orders', 'products',
    ];
    return (validIds as string[]).includes(seg) ? (seg as NavId) : 'home';
  })();
  const navPath = (id: NavId) => (id === 'home' ? '/dashboard' : `/dashboard/${id}`);
  const subSlug = location.pathname.replace(/^\/dashboard\/?/, '').split('/')[1] ?? '';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // Menus with sub pages only expand/collapse on click; the sub page is what
  // navigates. The menu holding the current page opens itself on arrival.
  const [expanded, setExpanded] = useState<ReadonlySet<NavId>>(() => new Set([activeNav]));
  const [expandedFor, setExpandedFor] = useState(activeNav);
  if (expandedFor !== activeNav) {
    setExpandedFor(activeNav);
    if (!expanded.has(activeNav)) setExpanded(new Set(expanded).add(activeNav));
  }
  const toggleExpanded = (id: NavId) => setExpanded((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  // Prefetch so tabs that don't fetch mentors themselves (BookingRulesTab,
  // BookingsTab) have them available — mentors has its own loading state
  // now (see MentorsTab), so it doesn't block the whole dashboard shell.
  // Bookings/portfolios/users are also prefetched so the home tab's stats
  // are ready regardless of which tab the admin lands on first.
  useEffect(() => {
    load();
    loadMentors();
    loadBookings();
    loadPortfolios();
    loadUsers();
    loadQaLibraryCategories();
  }, [load, loadMentors, loadBookings, loadPortfolios, loadUsers, loadQaLibraryCategories]);

  // Only the tabs that read the mentoring config (topics, booking rules) wait
  // for it; the shell and every other tab render right away.
  const needsConfig = CONFIG_TABS.has(activeNav);
  const configGate = !needsConfig ? null : loading ? (
    <LoadingState label="Memuat config…" />
  ) : loadError ? (
    <div className="flex flex-col items-center justify-center gap-4 p-8">
      <p className="text-sm text-red-500 m-0">{loadError}</p>
      <button
        onClick={load}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-ld-violet text-white text-sm font-medium cursor-pointer border-none"
      >
        <RefreshCw size={14} /> Coba lagi
      </button>
    </div>
  ) : null;

  // Profile is reached from the profile menu, not the sidebar.
  const activeItem: NavItem = activeNav === 'profil'
    ? { id: 'profil', label: 'Profil', description: 'Identitas dan pencapaian akun kamu', icon: CircleUserRound }
    : NAV_ITEMS.find((item) => item.id === activeNav) ?? NAV_ITEMS[0];
  const activeSub = activeItem.subItems?.find((sub) => sub.slug === subSlug) ?? activeItem.subItems?.[0];

  // Admin-only shell: the sidebar is brand blue (members get the white one in
  // MemberDashboard) so it's obvious at a glance you're in the admin view.
  const sidebarContent = (
    <>
      <Link to="/" aria-label="Mentor.QA, ke halaman utama" className="flex items-center gap-2.5 px-4 h-16 border-b border-white/15 no-underline transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-white focus-visible:-outline-offset-2">
        <span className="w-8 h-8 rounded-lg bg-white flex items-center justify-center shrink-0">
          <img
            src="/shared/img/mentor-logo-96.webp"
            alt="Mentor.QA"
            width={24}
            height={24}
            className="w-6 h-6 object-contain"
          />
        </span>
        <div className="min-w-0 flex-1">
          <p className="m-0 flex items-center gap-1 text-sm font-semibold text-white leading-tight">
            <span className="truncate">Mentoring Ops</span>
            <span className="shrink-0 px-1 py-0.5 rounded-md bg-white/15 border border-white/25 text-[9px] font-semibold uppercase tracking-wide text-white">Admin</span>
          </p>
          <p className="m-0 text-[11px] text-white/70 leading-tight truncate">Operational Dashboard</p>
        </div>
      </Link>

      <nav className="flex-1 p-3 space-y-4 overflow-y-auto">
        {NAV_GROUPS.map((group) => (
          <div key={group.id}>
            <p className="px-3 mb-1 text-[10px] font-semibold uppercase tracking-widest text-white/60">{group.label}</p>
            <div className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeNav === item.id;
                const hasSubs = !!item.subItems?.length;
                const open = hasSubs && expanded.has(item.id);
                const subsId = `admin-nav-${item.id}-subs`;
                const button = (
                  <button
                    type="button"
                    aria-current={active && !hasSubs ? 'page' : undefined}
                    aria-expanded={hasSubs ? open : undefined}
                    aria-controls={hasSubs ? subsId : undefined}
                    onClick={() => {
                      if (hasSubs) { toggleExpanded(item.id); return; }
                      navigate(navPath(item.id)); setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-left cursor-pointer border-none transition-colors ${active && !hasSubs
                      ? 'bg-white/20 text-white'
                      : active
                        ? 'bg-transparent text-white hover:bg-white/10'
                        : 'bg-transparent text-white/80 hover:bg-white/10 hover:text-white'
                      }`}
                  >
                    <Icon size={17} className="shrink-0" />
                    <span className={`flex-1 text-sm ${active ? 'font-semibold' : 'font-medium'}`}>{item.label}</span>
                    {hasSubs && (
                      <ChevronDown size={15} aria-hidden className={`shrink-0 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
                    )}
                  </button>
                );
                const subs = item.subItems && open ? (
                  <div id={subsId} className="mt-1 ml-[22px] pl-3 border-l border-white/25 space-y-0.5">
                    {item.subItems.map((sub) => {
                      const subActive = active && activeSub?.slug === sub.slug;
                      return (
                        <button
                          key={sub.slug || 'main'}
                          type="button"
                          aria-current={subActive ? 'page' : undefined}
                          onClick={() => { navigate(sub.slug ? `${navPath(item.id)}/${sub.slug}` : navPath(item.id)); setSidebarOpen(false); }}
                          className={`w-full px-3 py-1.5 rounded-md text-left text-[13px] cursor-pointer border-none transition-colors ${subActive ? 'bg-white/20 text-white font-semibold' : 'bg-transparent text-white/75 hover:bg-white/10 hover:text-white'}`}
                        >
                          {sub.label}
                        </button>
                      );
                    })}
                  </div>
                ) : null;
                return <React.Fragment key={item.id}>{button}{subs}</React.Fragment>;
              })}
            </div>
          </div>
        ))}
      </nav>
    </>
  );

  return (
    <div className="min-h-screen flex bg-ld-cloud">
      {/* Sidebar — desktop */}
      <aside className="hidden lg:flex w-56 shrink-0 flex-col bg-gradient-to-b from-ld-violet to-[#1f87e6] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Sidebar — mobile drawer */}
      <div className={`fixed inset-0 z-40 lg:hidden transition-opacity duration-300 ${sidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}>
        <div className="absolute inset-0 bg-ld-midnight/40" onClick={() => setSidebarOpen(false)} />
        <aside className={`absolute inset-y-0 left-0 w-64 flex flex-col bg-gradient-to-b from-ld-violet to-[#1f87e6] shadow-[rgba(39,40,53,0.1)_0px_0px_0px_1px,rgba(39,40,53,0.08)_0px_24px_24px_-12px] transition-transform duration-300 ease-in-out ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}>
          <button
            onClick={() => setSidebarOpen(false)}
            className="absolute top-4 right-3 z-10 p-1.5 rounded-lg text-white/70 hover:text-white bg-transparent border-none cursor-pointer"
            aria-label="Tutup menu"
          >
            <X size={18} />
          </button>
          {sidebarContent}
        </aside>
      </div>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 h-16 flex items-center justify-between gap-3 px-4 md:px-6 bg-white/95 backdrop-blur border-b border-ld-frost/70">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-ld-graphite hover:bg-ld-cloud bg-transparent border-none cursor-pointer"
              aria-label="Buka menu"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <h1 className="m-0 text-base font-semibold text-ld-onyx leading-tight truncate">
                {activeItem.label}{activeSub && activeSub.slug ? <span className="font-normal text-ld-slate"> / {activeSub.label}</span> : null}
              </h1>
              <p className="m-0 text-[11px] text-ld-fog leading-tight truncate">{activeSub?.description ?? activeItem.description}</p>
            </div>
          </div>

          {user && (
            <ProfileMenu
              user={user}
              roleLabel="Admin"
              showViewSwitch
              views={['admin', ...(user.roles.includes('mentor') ? ['mentor' as const] : []), 'user']}
              currentView="admin"
              onLogout={() => { logout(); showSnackbar('Kamu telah berhasil keluar.', 'info'); }}
            />
          )}
        </header>

        <main className="flex-1 p-2 md:p-6 w-full bg-white/70">
          {configGate ?? (
          <Suspense fallback={<LoadingState label="Memuat halaman…" />}>
          {activeNav === 'profil' && <ProfilePage view="admin" />}
          {activeNav === 'home' && <AdminHomeTab onNavigate={(id) => navigate(navPath(id))} />}
          {activeNav === 'bookings' && <BookingsTab />}
          {activeNav === 'mentors' && <MentorsTab />}
          {activeNav === 'users' && <UsersTab />}
          {activeNav === 'topics' && <TopicsTab />}
          {activeNav === 'rules' && <BookingRulesTab />}
          {activeNav === 'portfolios' && <PortfoliosTab />}
          {activeNav === 'tools' && <ToolsTab />}
          {activeNav === 'skills' && <SkillsTab />}
          {activeNav === 'qa-library' && <QaLibraryTab />}
          {activeNav === 'qa-library-categories' && <QaLibraryCategoriesTab />}
          {activeNav === 'qa-courses' && <QaCoursesTab />}
          {activeNav === 'feedback' && <FeedbackTab />}
          {activeNav === 'certificates' && <CertificatesTab />}
          {activeNav === 'email-campaigns' && <EmailCampaignsTab />}
          {activeNav === 'faq' && <FaqTab />}
          {activeNav === 'top-banner' && <AnnouncementBannerTab />}
          {activeNav === 'testimonials' && <TestimonialsTab />}
          {activeNav === 'orders' && <AdminOrdersTab />}
          {activeNav === 'products' && (subSlug === 'kit' ? <AdminKitsTab /> : <AdminProductsTab />)}
          {activeNav === 'portfolio-reviews' && (
            <PortfolioReviewsTab key={subSlug} view={subSlug === 'pengaturan' ? 'settings' : subSlug === 'rekap-fee' ? 'fees' : 'queue'} />
          )}
          </Suspense>
          )}
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;
