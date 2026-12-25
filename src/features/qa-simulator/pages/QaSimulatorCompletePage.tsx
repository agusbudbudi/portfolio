import React from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, RotateCw } from 'lucide-react';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import type { SimulatorProject } from '../../../types/qaSimulator';
import { useSimulatorIndex, useSimulatorProject } from '../hooks/useSimulatorData';
import { useSimulatorProgress } from '../hooks/useSimulatorProgress';
import { isPortfolioReady, projectCompletion } from '../lib/progress';
import CompletionView, { CompletionPending, CompletionPendingSkeleton, CompletionSkeleton } from '../../certificate/CompletionView';
import Seo from '../../../components/common/Seo';
import StatusState, { STATUS_PRIMARY, STATUS_SECONDARY } from '../../../components/common/StatusState';
import LoadErrorIllustration from '../../../components/illustration/LoadErrorIllustration';
import NotFoundSearchIllustration from '../../../components/illustration/NotFoundSearchIllustration';
import { closestSlug } from '../../../lib/closestSlug';

// QA Simulator "hasil" page (/qa-simulator/:projectId/selesai): the same
// CompletionView as a course's /selesai, so every finished program leads to
// one familiar page with the certificate and the portfolio.
// A static project JSON that isn't there comes back as 404, or as the SPA's
// HTML (JSON parse error); anything else is a real load failure.
const looksMissing = (error: string) => /404|tidak ditemukan|unexpected token|json/i.test(error);

const ProjectUnavailable: React.FC<{ projectId: string; error: string; onRetry: () => void }> = ({ projectId, error, onRetry }) => {
  const { index } = useSimulatorIndex();
  if (!looksMissing(error)) {
    return (
      <div className="max-w-2xl mx-auto px-4 pt-12 md:pt-16 pb-16">
        <StatusState
          role="alert"
          illustration={<LoadErrorIllustration className="w-full h-auto" />}
          title="Halaman hasil belum bisa dimuat"
          message="Koneksi ke server sedang bermasalah. Cek internetmu lalu coba lagi. Progress simulasimu tetap aman."
          actions={(
            <>
              <button type="button" onClick={onRetry} className={STATUS_PRIMARY}><RotateCw size={15} /> Coba lagi</button>
              <Link to="/qa-simulator" className={STATUS_SECONDARY}>Lihat semua project</Link>
            </>
          )}
        />
      </div>
    );
  }
  const available = (index?.projects ?? []).filter((p) => p.status === 'available');
  const suggestion = closestSlug(projectId, available.map((p) => ({ ...p, slug: p.id })));
  return (
    <div className="max-w-2xl mx-auto px-4 pt-12 md:pt-16 pb-16">
      <Seo path={`/qa-simulator/${projectId}/selesai`} title="Project tidak ditemukan | Mentor.QA" description="Project QA Simulator ini tidak tersedia." noindex />
      <StatusState
        illustration={<NotFoundSearchIllustration className="w-full h-auto" />}
        title="Project tidak ditemukan"
        message={suggestion
          ? <>Mungkin maksudmu <strong className="font-semibold text-ld-graphite">{suggestion.product}</strong>? Link yang kamu buka salah ketik atau sudah tidak dipakai.</>
          : 'Project simulasi ini tidak tersedia. Pilih project lain di QA Simulator.'}
        actions={(
          <>
            {suggestion && <Link to={`/qa-simulator/${suggestion.id}/selesai`} className={STATUS_PRIMARY}>Buka hasil {suggestion.product} <ArrowRight size={15} /></Link>}
            <Link to="/qa-simulator" className={suggestion ? STATUS_SECONDARY : STATUS_PRIMARY}>Lihat semua project</Link>
          </>
        )}
      />
    </div>
  );
};

const QaSimulatorCompletePage: React.FC = () => {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const { project, loading, error, retry } = useSimulatorProject(projectId);
  // Static JSON, usually instant: hold the space; the right skeleton follows
  // once the project (and the learner's local progress) is known.
  if (loading) return <div className="min-h-[60vh]" aria-busy="true" />;
  if (error || !project) return <ProjectUnavailable projectId={projectId} error={error ?? '404'} onRetry={retry} />;
  return <Completion project={project} />;
};

const Completion: React.FC<{ project: SimulatorProject }> = ({ project }) => {
  const token = useAdminAuthStore((s) => s.token);
  const { progress, status } = useSimulatorProgress(project.id);

  // While the server copy loads, the local copy says which layout is coming.
  if (status === 'loading') return isPortfolioReady(project, progress) ? <CompletionSkeleton /> : <CompletionPendingSkeleton />;

  const backTo = `/qa-simulator/${project.id}`;
  if (!token) {
    return <CompletionPending message="Login dan selesaikan semua phase untuk membuka halaman hasil." backTo={backTo} backLabel="Kembali ke simulasi" />;
  }
  // The server copy couldn't be loaded: say so instead of showing "0 of N
  // done" to someone who may well have finished.
  if (status === 'error' && !isPortfolioReady(project, progress)) {
    return (
      <CompletionPending
        title="Progress belum termuat"
        message="Kami belum bisa memuat progress simulasimu. Periksa koneksi lalu muat ulang halaman ini."
        backTo={backTo}
        backLabel="Kembali ke simulasi"
      />
    );
  }
  if (!isPortfolioReady(project, progress)) {
    const { done, total } = projectCompletion(project, progress);
    return (
      <CompletionPending
        eyebrow={`QA Simulator · ${project.product}`}
        message="Selesaikan semua phase untuk membuka sertifikat dan portfolio."
        progress={{ done, total, unit: 'assignment' }}
        backTo={backTo}
        backLabel="Lanjutkan simulasi"
      />
    );
  }

  const assignments = project.phases.reduce((sum, p) => sum + p.assignments.length, 0);
  return (
    <CompletionView
      seo={{ path: `/qa-simulator/${project.id}/selesai`, title: `Selesai: ${project.product} | QA Simulator`, description: project.summary }}
      eyebrow={`QA Simulator · ${project.product}`}
      title="Selamat, simulasi selesai!"
      description={<>Kamu menyelesaikan {project.phases.length} phase dan {assignments} assignment di {project.product}. Sekarang tunjukkan hasil kerjamu.</>}
      certificate={{ kind: 'simulator', programId: project.id, label: `QA Simulator ${project.product}` }}
      programName={project.product}
      portfolios={[{ projectId: project.id, product: project.product }]}
      reviewSource="simulator"
      links={[{ to: '/qa-simulator', label: 'Lihat simulasi lain' }, { to: '/mentoring/booking', label: 'Booking review mentor' }]}
    />
  );
};

export default QaSimulatorCompletePage;
