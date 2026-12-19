import React from 'react';
import { useParams } from 'react-router-dom';
import LoadingState from '../../../components/common/LoadingState';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import type { SimulatorProject } from '../../../types/qaSimulator';
import { useSimulatorProject } from '../hooks/useSimulatorData';
import { useSimulatorProgress } from '../hooks/useSimulatorProgress';
import { isPortfolioReady, projectCompletion } from '../lib/progress';
import CompletionView, { CompletionPending } from '../../certificate/CompletionView';

// QA Simulator "hasil" page (/qa-simulator/:projectId/selesai): the same
// CompletionView as a course's /selesai, so every finished program leads to
// one familiar page with the certificate and the portfolio.
const QaSimulatorCompletePage: React.FC = () => {
  const { projectId = '' } = useParams<{ projectId: string }>();
  const { project, loading, error } = useSimulatorProject(projectId);
  if (loading) return <LoadingState className="min-h-[60vh]" />;
  if (error || !project) return <p className="p-10 text-center text-sm text-ld-slate">{error ?? 'Project tidak ditemukan.'}</p>;
  return <Completion project={project} />;
};

const Completion: React.FC<{ project: SimulatorProject }> = ({ project }) => {
  const token = useAdminAuthStore((s) => s.token);
  const { progress, status } = useSimulatorProgress(project.id);

  if (status === 'loading') return <LoadingState className="min-h-[60vh]" />;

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
        message={`Kamu sudah mengumpulkan ${done} dari ${total} assignment di ${project.product}. Selesaikan semua phase untuk membuka sertifikat dan portfolio.`}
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
