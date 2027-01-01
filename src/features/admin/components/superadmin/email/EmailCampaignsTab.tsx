import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import LoadingState from '../../../../../components/common/LoadingState';
import { ADMIN_BTN_PRIMARY, ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../../shared/adminCard';
import StatusBadge from '../../shared/StatusBadge';
import Pagination from '../../shared/Pagination';
import { usePagination } from '../../../../../hooks/usePagination';
import { useAdminAuthStore } from '../../../../../store/useAdminAuthStore';
import { apiListQaCoursesAdmin, UnauthorizedError } from '../../../../../lib/adminApi';
import { apiCreateEmailCampaign, apiGetEmailCampaign, apiListEmailCampaigns } from '../../../../../lib/emailCampaignApi';
import { campaignDraftCopy, EMAIL_SEGMENT_LABEL, type EmailCampaign, type EmailSegmentKind } from '../../../../../types/emailCampaign';
import type { QaCourseSummary } from '../../../../../types/qaCourse';
import EmailCampaignEditor from './EmailCampaignEditor';
import EmailCampaignReport from './EmailCampaignReport';
import { CAMPAIGN_STATUS, EMAIL_BASE, formatDateTime, segmentSummary } from './emailUi';
import { useEmailSending } from './useEmailSending';

/**
 * Routes under /dashboard/email-campaigns:
 *   (none)   list
 *   new      editor for a new draft (?segmen=<kind> preselects a plain segment)
 *   :id      editor while draft, delivery report once sending starts
 */
function parseRoute(pathname: string): { view: 'list' } | { view: 'new' } | { view: 'campaign'; id: string } {
  const [id] = pathname.slice(EMAIL_BASE.length).split('/').filter(Boolean);
  if (!id) return { view: 'list' };
  if (id === 'new') return { view: 'new' };
  return { view: 'campaign', id };
}

const EmailCampaignsTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const logout = useAdminAuthStore((s) => s.logout);
  const location = useLocation();
  const navigate = useNavigate();
  const route = parseRoute(location.pathname);
  const routeId = route.view === 'campaign' ? route.id : null;
  const segmentParam = new URLSearchParams(location.search).get('segmen');
  const initialSegment = segmentParam && Object.hasOwn(EMAIL_SEGMENT_LABEL, segmentParam) ? (segmentParam as EmailSegmentKind) : undefined;

  const [campaigns, setCampaigns] = useState<EmailCampaign[] | null>(null);
  const [current, setCurrent] = useState<EmailCampaign | null>(null);
  const [courses, setCourses] = useState<QaCourseSummary[]>([]);
  const [error, setError] = useState<string | null>(null);

  const fail = useCallback((err: unknown, fallback: string) => {
    if (err instanceof UnauthorizedError) return logout();
    setError(err instanceof Error ? err.message : fallback);
  }, [logout]);

  useEffect(() => {
    if (!token) return;
    apiListEmailCampaigns(token).then((r) => setCampaigns(r.campaigns)).catch((err) => fail(err, 'Gagal memuat campaign.'));
    apiListQaCoursesAdmin(token).then((r) => setCourses(r.courses)).catch(() => setCourses([]));
  }, [token, fail]);

  useEffect(() => {
    if (!routeId || !token) return;
    // A different campaign stays in `current` until this resolves; the
    // render guard (current.id !== route.id) shows loading meanwhile.
    if (current?.id === routeId) return;
    apiGetEmailCampaign(routeId, token).then(setCurrent).catch((err) => fail(err, 'Campaign tidak ditemukan.'));
  }, [routeId, token, current?.id, fail]);

  const upsert = useCallback((c: EmailCampaign) => {
    setCurrent((prev) => (prev && prev.id !== c.id ? prev : c));
    setCampaigns((list) => {
      if (!list) return list;
      return list.some((x) => x.id === c.id) ? list.map((x) => (x.id === c.id ? c : x)) : [c, ...list];
    });
  }, []);

  const sender = useEmailSending(upsert);

  // "Duplikat jadi draft": same content and segment in a new draft, opened in
  // the editor (a test send is needed again before it can go out).
  const [duplicating, setDuplicating] = useState(false);
  const [duplicateError, setDuplicateError] = useState<string | null>(null);
  const duplicate = useCallback(async (c: EmailCampaign) => {
    if (!token || duplicating) return;
    setDuplicating(true);
    setDuplicateError(null);
    try {
      const copy = await apiCreateEmailCampaign(campaignDraftCopy(c), token);
      upsert(copy);
      setCurrent(copy);
      navigate(`${EMAIL_BASE}/${copy.id}`);
    } catch (err) {
      if (err instanceof UnauthorizedError) return logout();
      setDuplicateError(err instanceof Error ? err.message : 'Gagal menduplikat campaign.');
    } finally {
      setDuplicating(false);
    }
  }, [token, duplicating, upsert, navigate, logout]);
  const courseTitles = useMemo(() => Object.fromEntries(courses.map((c) => [c.id, c.title])), [courses]);
  const toList = () => navigate(EMAIL_BASE);

  const sorted = campaigns ?? [];
  const { page, setPage, totalPages, pageItems } = usePagination(sorted);

  if (route.view === 'new') {
    return (
      <EmailCampaignEditor
        key="new"
        campaign={null}
        initialSegmentKind={initialSegment}
        courses={courses}
        onBack={toList}
        onCreated={(c) => { upsert(c); setCurrent(c); navigate(`${EMAIL_BASE}/${c.id}`, { replace: true }); }}
        onChange={upsert}
        onDeleted={toList}
        onSend={sender.run}
        sending={false}
        sendError={null}
      />
    );
  }

  if (route.view === 'campaign') {
    if (error && !current) return <p className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">{error}</p>;
    if (!current || current.id !== route.id) return <LoadingState label="Memuat campaign…" />;
    if (current.status === 'draft') {
      return (
        <EmailCampaignEditor
          key={current.id}
          campaign={current}
          courses={courses}
          onBack={toList}
          onCreated={upsert}
          onChange={upsert}
          onDeleted={() => { setCampaigns((l) => l?.filter((x) => x.id !== current.id) ?? l); setCurrent(null); toList(); }}
          onSend={sender.run}
          sending={sender.isSending(current.id)}
          sendError={sender.errorFor(current.id)}
          otherSending={sender.busy && !sender.isSending(current.id)}
        />
      );
    }
    return (
      <EmailCampaignReport
        campaign={current}
        courseTitles={courseTitles}
        onBack={toList}
        onContinue={sender.run}
        sending={sender.isSending(current.id)}
        sendError={sender.errorFor(current.id)}
        otherSending={sender.busy && !sender.isSending(current.id)}
        onDuplicate={duplicate}
        duplicating={duplicating}
        duplicateError={duplicateError}
      />
    );
  }

  return (
    <div className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} justify-between`}>
        <div>
          <h2 className="text-sm font-semibold text-ld-onyx m-0">Email Campaign</h2>
          <p className="text-xs text-ld-fog m-0 mt-1">Kirim info dan pengingat ke user terdaftar.</p>
        </div>
        <button type="button" onClick={() => navigate(`${EMAIL_BASE}/new`)} className={`${ADMIN_BTN_PRIMARY} inline-flex items-center gap-1.5`}>
          <Plus size={15} /> Buat campaign
        </button>
      </div>
      <div className={ADMIN_CARD_BODY}>
        {error && <p className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">{error}</p>}
        {campaigns === null && !error ? (
          <LoadingState label="Memuat campaign…" />
        ) : (
          <>
            <div className="overflow-x-auto border border-ld-frost rounded-xl">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-ld-cloud text-left">
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel">Campaign</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel">Status</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Terkirim</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Gagal / bounce</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Tanggal</th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((c) => {
                    const status = CAMPAIGN_STATUS[c.status];
                    const problems = c.counts.failed + c.counts.bounced + c.counts.complained;
                    return (
                      <tr
                        key={c.id}
                        onClick={() => navigate(`${EMAIL_BASE}/${c.id}`)}
                        className="border-t border-ld-frost bg-white hover:bg-ld-cloud/50 transition-colors cursor-pointer"
                      >
                        <td className="px-4 py-3 align-top min-w-[240px]">
                          <button type="button" onClick={(e) => { e.stopPropagation(); navigate(`${EMAIL_BASE}/${c.id}`); }} className="p-0 text-left text-sm font-medium text-ld-onyx bg-transparent border-none cursor-pointer hover:text-ld-violet">
                            {c.subject}
                          </button>
                          <p className="m-0 mt-0.5 text-xs text-ld-fog">{segmentSummary(c.segment, courseTitles)}</p>
                        </td>
                        <td className="px-4 py-3 align-top"><StatusBadge tone={status.tone}>{status.label}</StatusBadge></td>
                        <td className="px-4 py-3 align-top text-sm tabular-nums text-ld-graphite whitespace-nowrap">
                          {c.status === 'draft' ? '-' : `${c.counts.sent}/${c.counts.total}`}
                        </td>
                        <td className="px-4 py-3 align-top text-sm tabular-nums whitespace-nowrap">
                          {c.status === 'draft' ? <span className="text-ld-fog">-</span> : <span className={problems ? 'text-red-500' : 'text-ld-graphite'}>{problems}</span>}
                        </td>
                        <td className="px-4 py-3 align-top text-xs text-ld-slate whitespace-nowrap">
                          {c.sentAt ? `Dikirim ${formatDateTime(c.sentAt)}` : `Dibuat ${formatDateTime(c.createdAt)}`}
                        </td>
                      </tr>
                    );
                  })}
                  {sorted.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-ld-fog">Belum ada campaign. Klik “Buat campaign” untuk mulai.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={totalPages} totalItems={sorted.length} pageSize={10} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
};

export default EmailCampaignsTab;
