import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import LoadingState from '../../../components/common/LoadingState';
import NotFoundState from '../../../components/common/NotFoundState';
import type { PublicSimulatorPortfolio } from '../../../types/qaSimulator';
import { useSimulatorProject } from '../hooks/useSimulatorData';
import { apiGetPublicSimulatorPortfolio } from '../lib/simulatorApi';
import { summarizePortfolio } from '../lib/portfolioSummary';
import PortfolioDocument from '../components/PortfolioDocument';
import MadeWithBanner from '../components/MadeWithBanner';
import { completedCourses } from '../../qa-course/lib/completedCourses';
import CoursePortfolioView from '../../qa-course/components/CoursePortfolioView';
import type { PublicCertificate } from '../../../types/certificate';
import { fetchCertificatesByShare } from '../../certificate/lib/certificateApi';
import PortfolioCertificateCard from '../../certificate/PortfolioCertificateCard';
import ReviewBadgeCard from '../../portfolio-review/components/ReviewBadgeCard';
import { fetchPublicReviewBadge } from '../../portfolio-review/lib/portfolioReviewApi';
import type { PublicReviewBadge } from '../../../types/portfolioReview';

type FetchState =
  | { status: 'loading' }
  | { status: 'ready'; portfolio: PublicSimulatorPortfolio }
  | { status: 'not-found' }
  | { status: 'error'; message: string };

const NotShared: React.FC = () => (
  <div className="flex items-center justify-center min-h-[60vh] px-4 font-ld-sans">
    <NotFoundState
      illustrationLabel="?"
      title="Portfolio tidak tersedia"
      description="Link ini sudah tidak aktif, atau pemiliknya belum membagikan portfolio ini."
      actionTo="/qa-simulator"
      actionLabel="Lihat QA Simulator"
    />
  </div>
);

// Public, read-only copy of a finished simulator portfolio, reachable only
// while the owner keeps its share link on. Needs no SaaS portfolio.
const QaSimulatorSharedPortfolioPage: React.FC = () => {
  const { projectId = '', shareId = '' } = useParams<{ projectId: string; shareId: string }>();
  const { project, loading, error } = useSimulatorProject(projectId);
  const [state, setState] = useState<FetchState>({ status: 'loading' });
  // The owner's certificates (simulator + related courses), shown beside the
  // case study. Optional: the page renders the same without them.
  const [certificates, setCertificates] = useState<{ shareId: string; items: PublicCertificate[] } | null>(null);

  const [reviewBadge, setReviewBadge] = useState<{ shareId: string; badge: PublicReviewBadge | null } | null>(null);
  useEffect(() => {
    let cancelled = false;
    fetchPublicReviewBadge(shareId).then((badge) => { if (!cancelled) setReviewBadge({ shareId, badge }); });
    return () => { cancelled = true; };
  }, [shareId]);

  useEffect(() => {
    let cancelled = false;
    fetchCertificatesByShare(shareId).then((items) => { if (!cancelled) setCertificates({ shareId, items }); });
    return () => { cancelled = true; };
  }, [shareId]);

  useEffect(() => {
    let cancelled = false;
    apiGetPublicSimulatorPortfolio(shareId)
      .then((portfolio) => {
        if (cancelled) return;
        setState(portfolio ? { status: 'ready', portfolio } : { status: 'not-found' });
      })
      .catch((e: unknown) => {
        if (!cancelled) setState({ status: 'error', message: e instanceof Error ? e.message : 'Gagal memuat portfolio.' });
      });
    return () => { cancelled = true; };
  }, [shareId]);

  if (loading || state.status === 'loading') return <LoadingState label="Memuat portfolio…" className="min-h-[60vh]" />;
  if (state.status === 'error') return <p className="p-10 text-center text-sm text-ld-slate">{state.message}</p>;
  if (error || !project || state.status === 'not-found') return <NotShared />;

  const { portfolio } = state;
  // The token belongs to one project: a share link pasted under another
  // project's URL must not render that project's document.
  if (portfolio.projectId !== project.id || !summarizePortfolio(project, portfolio.data).allDone) return <NotShared />;

  const author = portfolio.owner.name;
  const finished = completedCourses(portfolio.courses ?? [], project, portfolio.data);
  // Certificates for what each tab shows: this project's simulator, and the
  // finished courses listed in the QA Course tab (never stale ones from a
  // previous shareId).
  const items = certificates?.shareId === shareId ? certificates.items : [];
  const simulatorCertificate = items.find((c) => c.kind === 'simulator' && c.programId === project.id) ?? null;
  const courseCertificates = finished
    .map(({ record }) => items.find((c) => c.kind === 'course' && c.programId === record.course.id))
    .filter((c): c is PublicCertificate => Boolean(c));
  // The column follows the tab, falling back to the other kind so it never
  // appears and disappears while switching.
  const certificatesFor = (tab: 'course' | 'simulator'): PublicCertificate[] => {
    const primary = tab === 'course' ? courseCertificates : simulatorCertificate ? [simulatorCertificate] : [];
    if (primary.length > 0) return primary;
    return tab === 'course' ? (simulatorCertificate ? [simulatorCertificate] : []) : courseCertificates;
  };
  const hasCertificate = simulatorCertificate !== null || courseCertificates.length > 0;
  const badge = reviewBadge?.shareId === shareId ? reviewBadge.badge : null;

  return (
    <PortfolioDocument
      project={project}
      progress={portfolio.data}
      author={author}
      avatarUrl={portfolio.owner.avatarUrl}
      seoPath={`/qa-simulator/${project.id}/portfolio/${shareId}`}
      banner={<MadeWithBanner />}
      courseView={finished.length > 0 ? (showSimulator) => (
        <CoursePortfolioView courses={finished} project={project} author={author} avatarUrl={portfolio.owner.avatarUrl} onShowSimulator={showSimulator} />
      ) : undefined}
      aside={hasCertificate || badge ? (tab) => (
        <div className="flex flex-col gap-4">
          {badge && <ReviewBadgeCard badge={badge} />}
          {certificatesFor(tab).map((c) => <PortfolioCertificateCard key={c.code} certificate={c} />)}
        </div>
      ) : undefined}
    />
  );
};

export default QaSimulatorSharedPortfolioPage;
