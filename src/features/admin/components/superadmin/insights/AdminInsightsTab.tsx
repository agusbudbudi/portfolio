import React, { useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AlertCircle, Award, GraduationCap, RefreshCw, ShoppingBag, UserPlus, UserSquare2, Wallet } from 'lucide-react';
import TabToggle from '../../../../../components/common/TabToggle';
import StatTile from '../../shared/StatTile';
import { Bone } from '../../shared/DashboardSkeletons';
import { ADMIN_CARD, ADMIN_CARD_HEADER, ADMIN_CARD_BODY } from '../../shared/adminCard';
import { FUNNEL_LABEL, MIN_BASE_FOR_DELTA, biggestDrop, percentDelta } from '../../../../../lib/adminStats';
import { formatRupiah } from '../../../../../lib/portfolioReview';
import { track } from '../../../../../lib/analytics';
import {
  ADMIN_STATS_RANGES, DEFAULT_ADMIN_STATS_RANGE, type AdminStatsRange, type PeriodValue,
} from '../../../../../types/adminStats';
import ActivityChart from './ActivityChart';
import FunnelChart from './FunnelChart';
import {
  ActionsBar, CardSkeleton, CourseCard, KitCard, LeadsCard, ReviewCard, SalesCard, SimulatorCard, type InsightsTarget,
} from './InsightCards';
import { useInsightsData } from './useInsightsData';

function readRange(value: string | null): AdminStatsRange {
  const n = Number(value);
  return (ADMIN_STATS_RANGES as readonly number[]).includes(n) ? (n as AdminStatsRange) : DEFAULT_ADMIN_STATS_RANGE;
}

/**
 * Percent change only when the previous period is big enough to mean
 * something (see percentDelta). `base` = the count that decides that, for
 * values that are not counts themselves (revenue: paid orders).
 */
function deltaOf(value: PeriodValue, range: number, base: number = value.previous) {
  if (base < MIN_BASE_FOR_DELTA) return undefined;
  const percent = percentDelta(value.current, value.previous, 1);
  return percent === null ? undefined : { percent, caption: `vs ${range} hari sebelumnya` };
}

const previousLabel = (value: PeriodValue, format: (n: number) => string = String) => ({
  label: 'periode sebelumnya',
  value: format(value.previous),
});

function computedLabel(iso: string): string {
  const minutes = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000));
  if (minutes < 1) return 'dihitung barusan';
  if (minutes < 60) return `dihitung ${minutes} menit lalu`;
  return `dihitung ${new Date(iso).toLocaleString('id-ID', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}`;
}

interface AdminInsightsTabProps {
  onNavigate: (id: InsightsTarget, subPath?: string) => void;
}

// Superadmin home (/dashboard): what needs action, sales, learning and
// Portfolio Review health. Data: GET /api/admin-stats/actions (fresh) and
// GET /api/admin-stats?range= (server snapshot, ≤ 10 minutes old).
const AdminInsightsTab: React.FC<AdminInsightsTabProps> = ({ onNavigate }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const range = readRange(searchParams.get('range'));
  const { actions, stats, loadingStats, error, refresh } = useInsightsData(range);
  const viewedRef = useRef(false);

  useEffect(() => {
    if (viewedRef.current) return;
    viewedRef.current = true;
    track('admin_insights_viewed', { range });
  }, [range]);

  const setRange = (next: AdminStatsRange) => {
    if (next === range) return;
    track('admin_insights_range_changed', { from: range, to: next });
    setSearchParams((prev) => {
      const params = new URLSearchParams(prev);
      if (next === DEFAULT_ADMIN_STATS_RANGE) params.delete('range');
      else params.set('range', String(next));
      return params;
    }, { replace: true });
  };

  const go = (target: InsightsTarget, card: string, subPath?: string) => {
    track('admin_insights_card_clicked', { card, target });
    onNavigate(target, subPath);
  };

  const kpis = stats?.kpis;
  const worst = stats ? biggestDrop(stats.funnel) : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="m-0 text-xs text-ld-slate">
          {range} hari terakhir{stats ? ` · ${computedLabel(stats.generatedAt)}` : ''}
        </p>
        <div className="flex items-center gap-2">
          <TabToggle<string>
            label="Periode"
            value={String(range)}
            onChange={(v) => setRange(readRange(v))}
            options={ADMIN_STATS_RANGES.map((r) => ({ value: String(r), label: `${r} hari` }))}
          />
          <button
            type="button"
            onClick={() => { track('admin_insights_refreshed', { range }); refresh(); }}
            disabled={loadingStats}
            aria-label="Hitung ulang statistik"
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg border border-ld-frost bg-white text-xs font-medium text-ld-graphite cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
          >
            <RefreshCw size={13} className={loadingStats ? 'animate-spin motion-reduce:animate-none' : ''} />
            <span className="hidden sm:inline">Muat ulang</span>
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="m-0 flex items-center gap-2 px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
          <AlertCircle size={14} /> {error}{stats ? ' Angka di bawah dari pemuatan sebelumnya.' : ''}
        </p>
      )}

      <ActionsBar actions={actions} go={go} />

      <section aria-label="Ringkasan" className="grid grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-3">
        {!kpis ? (
          Array.from({ length: 6 }, (_, i) => <Bone key={i} className="h-[104px] w-full rounded-xl" />)
        ) : (
          <>
            <StatTile
              icon={Wallet}
              tone="emerald"
              label="Pendapatan"
              value={formatRupiah(kpis.revenue.current)}
              delta={deltaOf(kpis.revenue, range, kpis.paidOrders.previous)}
              breakdown={[previousLabel(kpis.revenue, formatRupiah)]}
              onViewAll={() => go('orders', 'kpi')}
            />
            <StatTile
              icon={ShoppingBag}
              tone="amber"
              label="Pesanan dibayar"
              value={kpis.paidOrders.current}
              delta={deltaOf(kpis.paidOrders, range)}
              breakdown={[previousLabel(kpis.paidOrders)]}
            />
            <StatTile
              icon={UserPlus}
              tone="violet"
              label="User baru"
              value={kpis.newUsers.current}
              delta={deltaOf(kpis.newUsers, range)}
              breakdown={[previousLabel(kpis.newUsers)]}
            />
            <StatTile
              icon={GraduationCap}
              tone="emerald"
              label="Learner aktif"
              value={kpis.activeLearners.current}
              delta={deltaOf(kpis.activeLearners, range)}
              breakdown={[previousLabel(kpis.activeLearners)]}
            />
            <StatTile
              icon={Award}
              tone="sky"
              label="Lulusan (sertifikat)"
              value={kpis.graduates.current}
              delta={deltaOf(kpis.graduates, range)}
              breakdown={[{ label: 'course', value: kpis.graduates.course }, { label: 'simulator', value: kpis.graduates.simulator }]}
            />
            <StatTile
              icon={UserSquare2}
              tone="violet"
              label="Portfolio published"
              value={kpis.portfolios.published}
              breakdown={[{ label: 'baru di periode ini', value: kpis.portfolios.newPublished }]}
            />
          </>
        )}
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {stats ? <SalesCard sales={stats.sales} range={range} go={go} /> : <CardSkeleton title="Penjualan" />}
        {stats ? <ReviewCard reviews={stats.reviews} range={range} go={go} /> : <CardSkeleton title="Portfolio Review" />}
      </div>

      {stats && (
        <div className={`grid grid-cols-1 gap-5 ${stats.kits.length > 0 ? 'xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]' : ''}`}>
          {stats.kits.map((kit) => <KitCard key={kit.productId} kit={kit} go={go} />)}
          <LeadsCard count={stats.leads.graduatedNoOrder} go={go} wide={stats.kits.length === 0} />
        </div>
      )}

      <section className={ADMIN_CARD}>
        <div className={`${ADMIN_CARD_HEADER} justify-between flex-wrap`}>
          <div>
            <h2 className="text-sm font-semibold text-ld-onyx m-0">Funnel: dari signup sampai bayar</h2>
            <p className="m-0 mt-0.5 text-xs text-ld-slate">
              {stats ? `${stats.funnel[0]?.count ?? 0} user yang signup dalam ${range} hari terakhir. ` : ''}Tiap langkah dihitung kapan pun dicapai.
            </p>
          </div>
          {worst && (
            <p className="m-0 text-xs text-ld-slate">
              Paling banyak berhenti: <strong className="text-red-700">{FUNNEL_LABEL[worst.from]} → {FUNNEL_LABEL[worst.to]} ({worst.lost} user)</strong>
            </p>
          )}
        </div>
        <div className={ADMIN_CARD_BODY}>
          {stats ? <FunnelChart rows={stats.funnel} /> : <div className="space-y-3">{Array.from({ length: 5 }, (_, i) => <Bone key={i} className="h-7 w-full" />)}</div>}
        </div>
      </section>

      <section className={ADMIN_CARD}>
        <div className={ADMIN_CARD_HEADER}>
          <h2 className="text-sm font-semibold text-ld-onyx m-0">Aktivitas harian · {range} hari</h2>
        </div>
        <div className={`${ADMIN_CARD_BODY} pt-4`}>
          {stats ? <ActivityChart data={stats.daily} /> : <Bone className="h-[260px] w-full" />}
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {stats ? <CourseCard courses={stats.courses} go={go} /> : <CardSkeleton title="QA Course" />}
        {stats ? <SimulatorCard projects={stats.simulator} /> : <CardSkeleton title="QA Simulator" />}
      </div>

      <p className="m-0 text-[11px] text-ld-fog">
        View artikel, klik penawaran dan retensi ada di PostHog. Persen perubahan disembunyikan bila periode sebelumnya kurang dari 5.
      </p>
    </div>
  );
};

export default AdminInsightsTab;
