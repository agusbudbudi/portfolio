import React from 'react';
import { ArrowRight, CheckCircle2, Clock, Send } from 'lucide-react';
import { ADMIN_CARD, ADMIN_CARD_HEADER, ADMIN_CARD_BODY } from '../../shared/adminCard';
import { Bone } from '../../shared/DashboardSkeletons';
import { formatRupiah } from '../../../../../lib/portfolioReview';
import { dateLabel, daysUntil } from './insightsDates';
import type {
  AdminActionKey, AdminActions, AdminCourseStats, AdminKitStats, AdminReviewStats, AdminSales, AdminSimulatorStats,
} from '../../../../../types/adminStats';

export type InsightsTarget = 'orders' | 'portfolio-reviews' | 'bookings' | 'mentors' | 'qa-courses' | 'products' | 'email-campaigns';

/** `subPath`: appended to the tab's path, e.g. 'new?segmen=graduated_no_order'. */
export type Go = (target: InsightsTarget, card: string, subPath?: string) => void;

const OFFER_LABEL: Record<string, string> = { kit: 'Kit', portfolio_review: 'Review', mentoring: 'Booking mentoring', bundle: 'Bundle' };

const fmt = (n: number) => n.toLocaleString('id-ID');
const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);
const hours = (h: number | null) =>
  h === null ? '-' : h < 48 ? `${h.toLocaleString('id-ID', { maximumFractionDigits: 1 })} jam` : `${Math.round(h / 24)} hari`;
const rating = (n: number | null) =>
  n === null ? '-' : n.toLocaleString('id-ID', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const Card: React.FC<{
  title: string;
  hint?: string;
  action?: { label: string; onClick: () => void };
  children: React.ReactNode;
  flush?: boolean;
}> = ({ title, hint, action, children, flush }) => (
  <section className={`${ADMIN_CARD} h-full flex flex-col`}>
    <div className={`${ADMIN_CARD_HEADER} justify-between`}>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold text-ld-onyx m-0">{title}</h2>
        {hint && <p className="m-0 mt-0.5 text-xs text-ld-slate">{hint}</p>}
      </div>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="inline-flex items-center gap-1 text-xs font-medium text-ld-violet hover:underline cursor-pointer border-none bg-transparent p-0 shrink-0"
        >
          {action.label} <ArrowRight size={12} />
        </button>
      )}
    </div>
    <div className={`flex-1 flex flex-col ${flush ? '' : ADMIN_CARD_BODY}`}>{children}</div>
  </section>
);

/** Placeholder with the card's frame, shown until its data arrives. */
export const CardSkeleton: React.FC<{ title: string; rows?: number }> = ({ title, rows = 3 }) => (
  <Card title={title}>
    <div className="space-y-3" aria-busy="true" aria-label={`Memuat ${title}`}>
      {Array.from({ length: rows }, (_, i) => <Bone key={i} className="h-5 w-full" />)}
    </div>
  </Card>
);

const Bar: React.FC<{ value: number; max: number; color: string; label: string }> = ({ value, max, color, label }) => (
  <div className="h-2 rounded-full bg-ld-cloud overflow-hidden" role="img" aria-label={label}>
    <div className="h-full rounded-full" style={{ width: `${max > 0 ? Math.min(100, (value / max) * 100) : 0}%`, background: color }} />
  </div>
);

const Empty: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="m-0 text-sm text-ld-slate">{children}</p>
);

const Metric: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="min-w-0">
    <p className="m-0 text-lg font-semibold text-ld-onyx tabular-nums">{value}</p>
    <p className="m-0 text-[11px] text-ld-slate">{label}</p>
  </div>
);

const TH = 'px-3 py-2.5 text-[11px] font-semibold text-ld-slate';
const TD = 'px-3 py-3 tabular-nums';

// ── Perlu tindakan ──────────────────────────────────────────────────────────

const ACTIONS: { key: AdminActionKey; text: string; target: InsightsTarget }[] = [
  { key: 'orderProofs', text: 'bukti transfer pesanan menunggu dicek', target: 'orders' },
  { key: 'reviewProofs', text: 'bukti transfer review menunggu dicek', target: 'portfolio-reviews' },
  { key: 'reviewsOverdue', text: 'review lewat batas waktu mentor', target: 'portfolio-reviews' },
  { key: 'refunds', text: 'pembayaran online perlu di-refund', target: 'portfolio-reviews' },
  { key: 'ordersToDeliver', text: 'pesanan digital siap dikirim', target: 'orders' },
  { key: 'staleBookings', text: 'booking belum dikonfirmasi lebih dari 24 jam', target: 'bookings' },
  { key: 'pendingMentors', text: 'aplikasi mentor menunggu review', target: 'mentors' },
];

export const ActionsBar: React.FC<{ actions: AdminActions | null; go: Go }> = ({ actions, go }) => {
  if (!actions) {
    return <Bone className="h-[52px] w-full rounded-xl" />;
  }
  const items = ACTIONS.filter((a) => actions.counts[a.key] > 0);
  const today = actions.todaySessions > 0 && (
    <button
      type="button"
      onClick={() => go('bookings', 'actions')}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-ld-frost text-[13px] text-ld-graphite cursor-pointer hover:border-ld-ash"
    >
      <strong className="text-ld-onyx tabular-nums">{actions.todaySessions}</strong> sesi mentoring hari ini
    </button>
  );
  if (items.length === 0) {
    return (
      <section aria-label="Perlu tindakan" className="flex flex-wrap items-center gap-2.5 px-4 py-3 rounded-xl bg-emerald-50 border border-emerald-200">
        <p className="m-0 flex items-center gap-2 text-[13px] font-semibold text-emerald-800">
          <CheckCircle2 size={15} /> Tidak ada yang perlu ditindak
        </p>
        {today}
      </section>
    );
  }
  return (
    <section aria-label="Perlu tindakan" className="flex flex-wrap items-center gap-2.5 px-4 py-3 rounded-xl bg-amber-50 border border-amber-200">
      <p className="m-0 flex items-center gap-2 text-[13px] font-semibold text-amber-800">
        <Clock size={15} /> Perlu tindakan
      </p>
      {items.map((a) => (
        <button
          key={a.key}
          type="button"
          onClick={() => go(a.target, `actions:${a.key}`)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-amber-200 text-[13px] text-ld-graphite cursor-pointer hover:border-amber-400"
        >
          <strong className="text-ld-onyx tabular-nums">{actions.counts[a.key]}</strong> {a.text}
        </button>
      ))}
      {today}
    </section>
  );
};

// ── Penjualan ───────────────────────────────────────────────────────────────

export const SalesCard: React.FC<{ sales: AdminSales; range: number; go: Go }> = ({ sales, range, go }) => (
  <Card title="Penjualan" hint={`${range} hari terakhir`} action={{ label: 'Lihat pesanan', onClick: () => go('orders', 'sales') }} flush>
    <div className={`${ADMIN_CARD_BODY} grid grid-cols-3 gap-4`}>
      <Metric label="Pesanan dibuat" value={fmt(sales.created)} />
      <Metric label={`Sudah dibayar (${pct(sales.createdPaid, sales.created)}%)`} value={fmt(sales.createdPaid)} />
      <Metric label="Median konfirmasi transfer" value={hours(sales.medianHoursToConfirm)} />
    </div>
    {sales.byProduct.length === 0 ? (
      <div className="px-4 md:px-6 pb-5"><Empty>Belum ada penjualan di periode ini.</Empty></div>
    ) : (
      <div className="overflow-x-auto border-t border-ld-frost/70">
        <table className="w-full border-collapse text-[13px] text-ld-graphite">
          <thead>
            <tr className="bg-ld-cloud text-left">
              <th scope="col" className={`${TH} pl-4 md:pl-6`}>Produk</th>
              <th scope="col" className={`${TH} text-right`}>Dibayar</th>
              <th scope="col" className={`${TH} text-right`}>Pendapatan</th>
              <th scope="col" className={`${TH} pr-4 md:pr-6 text-right`}>Menunggu konfirmasi</th>
            </tr>
          </thead>
          <tbody>
            {sales.byProduct.map((p) => (
              <tr key={p.productId} className="border-t border-ld-frost/70">
                <td className={`${TD} pl-4 md:pl-6`}>
                  <p className="m-0 font-medium text-ld-onyx">{p.name}</p>
                  <p className="m-0 text-[11px] text-ld-slate">{OFFER_LABEL[p.offer] ?? p.offer}</p>
                </td>
                <td className={`${TD} text-right`}>{fmt(p.paid)}</td>
                <td className={`${TD} text-right`}>{formatRupiah(p.revenue)}</td>
                <td className={`${TD} pr-4 md:pr-6 text-right ${p.waiting > 0 ? 'text-amber-700 font-semibold' : ''}`}>{fmt(p.waiting)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )}
  </Card>
);

// ── Pre-order kit ───────────────────────────────────────────────────────────

function openingLine(kit: AdminKitStats): string {
  if (!kit.deliveryDate) return 'Tanggal buka belum diatur';
  const days = daysUntil(kit.deliveryDate);
  if (days > 0) return `Dibuka ${dateLabel(kit.deliveryDate)} · ${days} hari lagi`;
  if (days === 0) return 'Dibuka hari ini';
  return `Sudah dibuka sejak ${dateLabel(kit.deliveryDate)}`;
}

export const KitCard: React.FC<{ kit: AdminKitStats; go: Go }> = ({ kit, go }) => (
  <Card title={`Pre-order: ${kit.name}`} hint={openingLine(kit)} action={{ label: 'Lihat pesanan', onClick: () => go('orders', 'kit') }}>
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
      <Metric label={`Dibayar · ${formatRupiah(kit.revenue)}`} value={fmt(kit.paid)} />
      <Metric label="Menunggu cek transfer" value={fmt(kit.waiting)} />
      <Metric label="Belum bayar" value={fmt(kit.unpaid)} />
      <Metric label="Tidak jadi (kedaluwarsa/batal)" value={fmt(kit.lost)} />
    </div>
    {kit.preorderUntil && daysUntil(kit.preorderUntil) >= 0 && (
      <p className="m-0 mt-4 text-[11px] text-ld-slate">Pre-order sampai {dateLabel(kit.preorderUntil)}. Semua waktu.</p>
    )}
  </Card>
);

// ── Calon pembeli ───────────────────────────────────────────────────────────

/** `wide`: the card has the row to itself, so number, text and button sit on one line. */
export const LeadsCard: React.FC<{ count: number; go: Go; wide?: boolean }> = ({ count, go, wide = false }) => (
  <Card title="Calon pembeli" hint="Sudah punya sertifikat, belum pernah pesan apa pun">
    <div className={wide ? 'flex flex-col md:flex-row md:items-center gap-4 md:gap-6' : 'flex flex-col'}>
      <p className="m-0 text-3xl font-semibold text-ld-onyx tabular-nums shrink-0">{fmt(count)} <span className="text-sm font-normal text-ld-slate">user</span></p>
      <p className={`m-0 text-xs text-ld-slate ${wide ? 'md:flex-1' : 'mt-1'}`}>
        Target paling hangat untuk Portfolio Review dan kit. Jumlah penerima campaign bisa lebih kecil: yang berhenti langganan tidak dikirimi.
      </p>
      <button
        type="button"
        disabled={count === 0}
        onClick={() => go('email-campaigns', 'leads', 'new?segmen=graduated_no_order')}
        className={`self-start shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-ld-violet text-white text-xs font-medium border-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${wide ? 'md:self-center' : 'mt-4'}`}
      >
        <Send size={13} /> Buat campaign untuk mereka
      </button>
    </div>
  </Card>
);

// ── Portfolio Review ────────────────────────────────────────────────────────

export const ReviewCard: React.FC<{ reviews: AdminReviewStats; range: number; go: Go }> = ({ reviews, range, go }) => (
  <Card title="Portfolio Review" hint={`Antrian sekarang · hasil ${range} hari terakhir`} action={{ label: 'Lihat antrian', onClick: () => go('portfolio-reviews', 'reviews') }}>
    <div className="grid grid-cols-3 gap-4">
      <Metric label="Menunggu cek transfer" value={fmt(reviews.open.waitingPayment)} />
      <Metric label="Sedang direview" value={fmt(reviews.open.inReview)} />
      <Metric label="Revisi menunggu mentor" value={fmt(reviews.open.revision)} />
    </div>
    <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-ld-frost/70">
      <Metric label="Review terkirim" value={fmt(reviews.sent)} />
      <Metric label="Median waktu review" value={hours(reviews.medianHoursToReview)} />
      <Metric label="Rating dari learner" value={rating(reviews.rating)} />
    </div>
  </Card>
);

// ── QA Course & QA Simulator (all time) ─────────────────────────────────────

export const CourseCard: React.FC<{ courses: AdminCourseStats[]; go: Go }> = ({ courses, go }) => (
  <Card title="QA Course" hint="Semua waktu" action={{ label: 'Lihat courses', onClick: () => go('qa-courses', 'course') }} flush>
    {courses.length === 0 ? (
      <div className={ADMIN_CARD_BODY}><Empty>Belum ada course yang dipublish.</Empty></div>
    ) : (
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13px] text-ld-graphite">
          <thead>
            <tr className="bg-ld-cloud text-left">
              <th scope="col" className={`${TH} pl-4 md:pl-6`}>Course</th>
              <th scope="col" className={`${TH} text-right`}>Peserta</th>
              <th scope="col" className={`${TH} text-right`}>Lulus</th>
              <th scope="col" className={TH}>Completion</th>
              <th scope="col" className={`${TH} pr-4 md:pr-6 text-right`}>Rating</th>
            </tr>
          </thead>
          <tbody>
            {courses.map((c) => {
              const rate = pct(c.graduates, c.learners);
              return (
                <tr key={c.id} className="border-t border-ld-frost/70">
                  <td className={`${TD} pl-4 md:pl-6 min-w-[200px]`}>
                    <p className="m-0 font-medium text-ld-onyx">{c.title}</p>
                    {c.dropOff && (
                      <p className="m-0 mt-0.5 text-[11px] text-ld-slate">
                        Paling banyak berhenti di lesson {c.dropOff.position}: {c.dropOff.title} ({c.dropOff.lost} user)
                      </p>
                    )}
                  </td>
                  <td className={`${TD} text-right`}>{fmt(c.learners)}</td>
                  <td className={`${TD} text-right`}>{fmt(c.graduates)}</td>
                  <td className={`${TD} min-w-[110px]`}>
                    <div className="flex items-center gap-2">
                      <div className="flex-1"><Bar value={rate} max={100} color="#3b9eff" label={`Completion ${rate}%`} /></div>
                      <span className="text-xs">{rate}%</span>
                    </div>
                  </td>
                  <td className={`${TD} pr-4 md:pr-6 text-right`}>{rating(c.rating)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    )}
  </Card>
);

export const SimulatorCard: React.FC<{ projects: AdminSimulatorStats[] }> = ({ projects }) => (
  <Card title="QA Simulator" hint="Semua waktu" flush>
    {projects.length === 0 ? (
      <div className={ADMIN_CARD_BODY}><Empty>Belum ada progress simulator.</Empty></div>
    ) : (
      <>
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[13px] text-ld-graphite">
            <thead>
              <tr className="bg-ld-cloud text-left">
                <th scope="col" className={`${TH} pl-4 md:pl-6`}>Project</th>
                <th scope="col" className={`${TH} text-right`}>Dimulai</th>
                <th scope="col" className={`${TH} text-right`}>Submit</th>
                <th scope="col" className={`${TH} text-right`}>Semua phase</th>
                <th scope="col" className={`${TH} pr-4 md:pr-6 text-right`}>Public</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id} className="border-t border-ld-frost/70">
                  <td className={`${TD} pl-4 md:pl-6 font-medium text-ld-onyx whitespace-nowrap`}>{p.name}</td>
                  <td className={`${TD} text-right`}>{fmt(p.started)}</td>
                  <td className={`${TD} text-right`}>{fmt(p.submitted)}</td>
                  <td className={`${TD} text-right`}>{fmt(p.finished)}</td>
                  <td className={`${TD} pr-4 md:pr-6 text-right`}>{fmt(p.public)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="m-0 px-4 md:px-6 py-3 text-[11px] text-ld-fog border-t border-ld-frost/70">
          Submit = ada assignment yang dikirim. Public = portfolio simulator dengan link share aktif.
        </p>
      </>
    )}
  </Card>
);
