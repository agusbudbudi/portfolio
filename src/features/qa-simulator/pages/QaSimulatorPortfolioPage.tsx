import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Download } from 'lucide-react';
import LoadingState from '../../../components/common/LoadingState';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import type { SimulatorProject } from '../../../types/qaSimulator';
import { useSimulatorProject } from '../hooks/useSimulatorData';
import { useSimulatorProgress } from '../hooks/useSimulatorProgress';
import { isPortfolioReady } from '../lib/progress';
import LockIllustration from '../components/LockIllustration';
import PortfolioDocument from '../components/PortfolioDocument';
import { portfolioDocTitle, printPortfolio } from '../lib/printPortfolio';
import ShareBanner from '../components/ShareBanner';
import type { QaCourseWithProgress } from '../../../types/qaCourse';
import { fetchMyCoursesForProject } from '../../qa-course/lib/courseApi';
import { completedCourses } from '../../qa-course/lib/completedCourses';
import CoursePortfolioView from '../../qa-course/components/CoursePortfolioView';
import type { Certificate } from '../../../types/certificate';
import { fetchMyCertificates } from '../../certificate/lib/certificateApi';
import PortfolioCertificateCard, { ClaimCertificateCard } from '../../certificate/PortfolioCertificateCard';
import ReviewBadgeCard from '../../portfolio-review/components/ReviewBadgeCard';
import { fetchOwnReviewBadge, type OwnReviewBadge } from '../../portfolio-review/lib/portfolioReviewApi';

// Owner view of the QA case study: built from the learner's own progress,
// with the share toggle. The public, read-only copy lives at
// /qa-simulator/:projectId/portfolio/:shareId (QaSimulatorSharedPortfolioPage).
const QaSimulatorPortfolioPage: React.FC = () => {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const { project, loading, error } = useSimulatorProject(projectId);
  if (loading) return <LoadingState label="Menyusun portfolio…" className="min-h-[60vh]" />;
  if (error || !project) return <p className="p-10 text-center text-sm text-ld-slate">{error ?? 'Project tidak ditemukan.'}</p>;
  return <Portfolio project={project} />;
};

const Portfolio: React.FC<{ project: SimulatorProject }> = ({ project }) => {
  const { progress, status } = useSimulatorProgress(project.id);
  const user = useAdminAuthStore((s) => s.user);
  const token = useAdminAuthStore((s) => s.token);
  // The learner's courses on this project, for the "QA Course" tab.
  const [courseRecords, setCourseRecords] = useState<{ token: string; records: QaCourseWithProgress[] } | null>(null);
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchMyCoursesForProject(project.id, token)
      .then((records) => { if (!cancelled) setCourseRecords({ token, records }); })
      .catch(() => { /* no tab on failure: the case study still renders */ });
    return () => { cancelled = true; };
  }, [project.id, token]);
  // The learner's certificates, for the right column (same layout as the public copy).
  const [ownBadge, setOwnBadge] = useState<{ key: string; badge: OwnReviewBadge | null } | null>(null);
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    const key = `${token}:${project.id}`;
    fetchOwnReviewBadge(project.id, token)
      .then((badge) => { if (!cancelled) setOwnBadge({ key, badge }); })
      .catch(() => { if (!cancelled) setOwnBadge({ key, badge: null }); });
    return () => { cancelled = true; };
  }, [project.id, token]);

  const [myCertificates, setMyCertificates] = useState<{ token: string; items: Certificate[] } | null>(null);
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchMyCertificates(token)
      .then((items) => { if (!cancelled) setMyCertificates({ token, items }); })
      .catch(() => { if (!cancelled) setMyCertificates({ token, items: [] }); });
    return () => { cancelled = true; };
  }, [token]);

  if (status === 'loading') return <LoadingState label="Memuat hasil kerjamu…" className="min-h-[60vh]" />;

  const allDone = isPortfolioReady(project, progress);
  if (!allDone) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center gap-3 px-4 text-center font-ld-sans">
        <LockIllustration className="w-36 h-auto" />
        <h1 className="m-0 text-lg font-semibold text-ld-onyx">Portfolio belum tersedia</h1>
        <p className="m-0 text-sm text-ld-slate max-w-sm">Selesaikan semua phase di project ini dulu, lalu portfolio otomatis tersusun dari hasil kerjamu.</p>
        <Link to={`/qa-simulator/${project.id}`} className="mt-2 px-4 py-2 rounded-lg bg-ld-violet text-white text-sm font-medium no-underline">Lanjutkan simulasi</Link>
      </div>
    );
  }

  const author = user?.name ?? 'QA Engineer';
  const finished = courseRecords && courseRecords.token === token ? completedCourses(courseRecords.records, project, progress) : [];

  // Right column, following the tab like the public copy: the certificate
  // when issued (with a link to manage it), otherwise a prompt to claim it on
  // the results page, where it is issued on open.
  const certificates = myCertificates && myCertificates.token === token ? myCertificates.items.filter((c) => !c.revoked) : null;
  const simulatorResults = `/qa-simulator/${project.id}/selesai`;
  const badge = ownBadge && ownBadge.key === `${token}:${project.id}` ? ownBadge.badge : null;
  const badgeCard = badge ? <ReviewBadgeCard badge={badge} owner={{ reviewId: badge.reviewId, hidden: badge.hidden }} /> : null;
  const renderAside = (tab: 'course' | 'simulator') => {
    const content = renderCertificates(tab);
    if (!badgeCard) return content;
    return <div className="flex flex-col gap-4">{badgeCard}{content}</div>;
  };
  const renderCertificates = (tab: 'course' | 'simulator') => {
    if (!certificates) return null;
    if (tab === 'course' && finished.length > 0) {
      return (
        <div className="flex flex-col gap-4">
          {finished.map(({ record }) => {
            const cert = certificates.find((c) => c.kind === 'course' && c.programId === record.course.id);
            const results = `/courses/${record.course.slug}/selesai`;
            return cert
              ? <PortfolioCertificateCard key={record.course.id} certificate={cert} manageHref={results} />
              : <ClaimCertificateCard key={record.course.id} programLabel={`QA Course ${record.course.title}`} href={results} />;
          })}
        </div>
      );
    }
    const cert = certificates.find((c) => c.kind === 'simulator' && c.programId === project.id);
    return cert
      ? <PortfolioCertificateCard certificate={cert} manageHref={simulatorResults} />
      : <ClaimCertificateCard programLabel={`QA Simulator ${project.product}`} href={simulatorResults} />;
  };

  return (
    <PortfolioDocument
      project={project}
      progress={progress}
      author={author}
      avatarUrl={user?.avatarUrl ?? undefined}
      seoPath={`/qa-simulator/${project.id}/portfolio`}
      banner={<ShareBanner projectId={project.id} />}
      courseView={finished.length > 0 ? (showSimulator) => (
        <CoursePortfolioView courses={finished} project={project} author={author} avatarUrl={user?.avatarUrl ?? undefined} onShowSimulator={showSimulator} />
      ) : undefined}
      aside={token ? renderAside : undefined}
      toolbar={(
        <>
          <button
            type="button"
            onClick={() => printPortfolio(portfolioDocTitle(author, project))}
            title="Pilih Save as PDF, lalu matikan Headers and footers."
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium border-none cursor-pointer transition-colors"
          >
            <Download size={15} /> Download PDF
          </button>
        </>
      )}
    />
  );
};

export default QaSimulatorPortfolioPage;
