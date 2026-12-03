import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MessagesSquare } from 'lucide-react';
import { ADMIN_BTN_PRIMARY, ADMIN_BTN_SECONDARY, ADMIN_CARD } from '../../admin/components/shared/adminCard';
import StatusBadge, { type StatusBadgeTone } from '../../admin/components/shared/StatusBadge';
import LoadingState from '../../../components/common/LoadingState';
import Select from '../../../components/common/Select';
import { useAdminAuthStore } from '../../../store/useAdminAuthStore';
import { useCommunityStore } from '../../../store/useCommunityStore';
import { confirmAction, useConfirmStore } from '../../../store/useConfirmStore';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import {
  apiActOnCommunityMember, apiActOnCommunityReport, apiListCommunityMembers, apiListCommunityReports,
} from '../../../lib/communityApi';
import { MUTE_HOURS, MUTE_LABELS, REJECT_REASON_MAX, isMuted } from '../../../lib/community';
import { ApiError, UnauthorizedError } from '../../../lib/adminApi';
import { formatDateLabel } from '../../../lib/dates';
import type { CommunityMemberAction, CommunityMemberRecord, CommunityReport, MembershipStatus } from '../../../types/community';
import CommunityAvatar from './CommunityAvatar';

const STATUS: Record<MembershipStatus, { label: string; tone: StatusBadgeTone }> = {
  pending: { label: 'Menunggu', tone: 'amber' },
  approved: { label: 'Aktif', tone: 'emerald' },
  rejected: { label: 'Ditolak', tone: 'slate' },
  left: { label: 'Keluar', tone: 'slate' },
  removed: { label: 'Dikeluarkan', tone: 'slate' },
  banned: { label: 'Banned', tone: 'red' },
};

const ACTION_LABEL: Record<CommunityMemberAction, string> = {
  approve: 'Approve', reject: 'Reject', remove: 'Remove', ban: 'Ban', unban: 'Unban',
};

const CONFIRM: Partial<Record<CommunityMemberAction, string>> = {
  reject: 'User bisa mengajukan lagi setelah 7 hari.',
  remove: 'User langsung kehilangan akses dan bisa mengajukan lagi setelah 7 hari.',
  ban: 'User langsung kehilangan akses dan tidak bisa mengajukan lagi sampai dibuka admin.',
};

function actionsFor(status: MembershipStatus): CommunityMemberAction[] {
  if (status === 'pending') return ['approve', 'reject', 'ban'];
  if (status === 'approved') return ['remove', 'ban'];
  if (status === 'banned') return ['unban'];
  return ['ban'];
}

const CommunityAdminTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const expire = useAdminAuthStore((s) => s.expire);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const { info, load: loadInfo, setVisibility } = useCommunityStore();
  const [tab, setTab] = useState<'requests' | 'members' | 'reports'>('requests');
  const [reports, setReports] = useState<CommunityReport[] | null>(null);
  const [now] = useState(() => Date.now());
  const [members, setMembers] = useState<CommunityMemberRecord[] | null>(null);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fail = useCallback((err: unknown) => {
    if (err instanceof UnauthorizedError) return expire(token ?? '');
    setError(err instanceof Error ? err.message : 'Gagal memuat data.');
  }, [expire, token]);

  const load = useCallback(() => {
    if (!token) return;
    Promise.all([apiListCommunityMembers(token), apiListCommunityReports(token)])
      .then(([m, r]) => { setMembers(m.members); setReports(r.reports); setError(''); })
      .catch(fail);
  }, [token, fail]);

  useEffect(() => { load(); }, [load]);

  // Shared by every admin action: busy state, refresh, and the stale (409) case.
  const run = async (busy: string, done: string, call: (token: string) => Promise<void>) => {
    if (!token) return;
    setBusyId(busy);
    try {
      await call(token);
      showSnackbar(done, 'success');
      loadInfo();
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) load();
      if (err instanceof UnauthorizedError) expire(token);
      else showSnackbar(err instanceof Error ? err.message : 'Gagal menyimpan.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const apply = (
    userId: string,
    name: string,
    action: CommunityMemberAction | 'mute' | 'unmute',
    done: string,
    extra?: { hours?: number; deleteMessages?: boolean; reason?: string },
  ) => run(userId, `${done}: ${name}.`, async (t) => setMembers((await apiActOnCommunityMember(t, userId, action, extra)).members));

  const act = async (member: CommunityMemberRecord, action: CommunityMemberAction) => {
    if (action === 'ban') {
      return useConfirmStore.getState().open({
        mode: 'cta',
        variant: 'danger',
        icon: 'alert',
        title: `Ban ${member.name}?`,
        description: CONFIRM.ban,
        checkboxLabel: 'Hapus juga semua pesan user ini',
        confirmLabel: 'Ban',
        onConfirm: async (deleteMessages) => {
          await apply(member.userId, member.name, 'ban', 'Ban', { deleteMessages });
          load(); // hiding messages also closes their reports
        },
      });
    }
    if (action === 'reject') {
      return useConfirmStore.getState().open({
        mode: 'reason',
        variant: 'warning',
        icon: 'alert',
        title: `Reject ${member.name}?`,
        description: CONFIRM.reject,
        reasonLabel: `Alasan, akan dilihat user (maksimal ${REJECT_REASON_MAX} karakter)`,
        reasonPlaceholder: 'Contoh: ceritakan background kamu lebih jelas.',
        reasonMaxLength: REJECT_REASON_MAX,
        confirmLabel: 'Reject',
        onConfirm: (reason) => apply(member.userId, member.name, 'reject', 'Reject', { reason }),
      });
    }
    const description = CONFIRM[action];
    if (description && !(await confirmAction({ title: `${ACTION_LABEL[action]} ${member.name}?`, description, confirmLabel: ACTION_LABEL[action], icon: 'alert' }))) return;
    await apply(member.userId, member.name, action, ACTION_LABEL[action]);
  };

  const mute = (userId: string, name: string, hours: number) =>
    apply(userId, name, 'mute', `Mute ${MUTE_LABELS[hours as keyof typeof MUTE_LABELS]}`, { hours });

  const handleReport = async (report: CommunityReport, action: 'delete' | 'dismiss') => {
    if (action === 'delete' && !(await confirmAction({ title: 'Hapus pesan ini?', description: 'Pesan hilang untuk semua member.', confirmLabel: 'Hapus' }))) return;
    await run(`report-${report.id}`, action === 'delete' ? 'Pesan dihapus.' : 'Report diabaikan.', async (t) =>
      setReports((await apiActOnCommunityReport(t, report.id, action)).reports));
  };

  // An action menu rather than a field: it never keeps a value, so "Mute…" stays.
  const muteSelect = (userId: string, name: string) => (
    <Select
      aria-label={`Mute ${name}`}
      value=""
      placeholder="Mute…"
      disabled={busyId === userId}
      onChange={(hours) => mute(userId, name, Number(hours))}
      options={MUTE_HOURS.map((h) => ({ value: String(h), label: MUTE_LABELS[h] }))}
      className={`${ADMIN_BTN_SECONDARY} [&>span]:!text-ld-graphite disabled:opacity-60`}
    />
  );

  const changeVisibility = async (value: string) => {
    const next = value === 'public' ? 'public' : 'admin';
    // The custom Select also reports a re-pick of the current option.
    if (next === (info?.visible ? info.visibility : null)) return;
    const confirmed = await confirmAction(next === 'public'
      ? { title: 'Buka community untuk semua user?', description: 'Menu Community akan muncul di dashboard semua user.', confirmLabel: 'Buka', variant: 'info', icon: 'info' }
      : { title: 'Tutup community untuk user?', description: 'Menu Community langsung hilang dan semua member kehilangan akses sampai dibuka lagi.', confirmLabel: 'Tutup', variant: 'warning', icon: 'alert' });
    if (!confirmed) return;
    const result = await setVisibility(next);
    if (!result.ok) showSnackbar(result.reason, 'error');
  };

  const pending = members?.filter((m) => m.status === 'pending') ?? [];
  const rows = tab === 'requests' ? pending : members?.filter((m) => m.status !== 'pending') ?? [];
  const visibility = info?.visible ? info.visibility : null;
  const unread = info?.visible ? info.unreadCount : 0;

  return (
    <section className={`${ADMIN_CARD} ph-no-capture`}>
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 md:px-6 border-b border-ld-frost/60">
        <div className="flex gap-6" role="tablist" aria-label="Community">
          {(['requests', 'members', 'reports'] as const).map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => setTab(id)}
              className={`min-h-11 px-1 bg-transparent border-0 border-b-2 border-solid text-sm cursor-pointer ${tab === id ? 'border-ld-violet text-ld-violet font-semibold' : 'border-transparent text-ld-slate font-medium'}`}
            >
              {id === 'requests' ? `Request (${pending.length})` : id === 'members' ? 'Member' : `Report (${reports?.length ?? 0})`}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
        {/* /dashboard/community is a user-view section, so the admin lands in the chat. */}
        <Link to="/dashboard/community" className={`${ADMIN_BTN_SECONDARY} inline-flex items-center gap-2 no-underline`}>
          <MessagesSquare size={15} aria-hidden="true" />
          Buka chat
          {unread > 0 && <span className="px-1.5 py-0.5 rounded-md bg-red-600 text-white text-[11px] font-semibold leading-none">{unread > 99 ? '99+' : unread}<span className="sr-only"> pesan belum dibaca</span></span>}
        </Link>
        <div className="flex items-center gap-2 py-2 text-[13px] text-ld-graphite">
          Menu terlihat oleh
          <Select
            aria-label="Menu terlihat oleh"
            value={visibility ?? 'admin'}
            disabled={!visibility}
            onChange={changeVisibility}
            options={[{ value: 'admin', label: 'Admin saja' }, { value: 'public', label: 'Semua user' }]}
            className="min-h-9 w-36 rounded-lg border border-ld-frost bg-white px-3 text-[13px] text-ld-graphite disabled:opacity-60"
          />
        </div>
        </div>
      </div>

      {error ? (
        <div className="flex flex-col items-center gap-3 py-12">
          <p role="alert" className="m-0 text-sm text-red-600">{error}</p>
          <button type="button" onClick={load} className={ADMIN_BTN_SECONDARY}>Coba lagi</button>
        </div>
      ) : !members ? (
        <LoadingState />
      ) : tab === 'reports' ? (
        !reports?.length ? (
          <p className="m-0 px-6 py-12 text-center text-sm text-ld-slate">Tidak ada report yang perlu ditangani.</p>
        ) : (
          <ul className="m-0 p-0 list-none divide-y divide-ld-frost/60">
            {reports.map((report) => {
              const author = members.find((m) => m.userId === report.authorId);
              return (
                <li key={report.id} className="flex flex-col gap-2 px-4 md:px-6 py-4">
                  <div className="flex items-center gap-2.5">
                    <CommunityAvatar name={report.authorName} src={report.authorAvatarUrl} size={30} />
                    <p className="m-0 text-sm font-semibold text-ld-onyx">{report.authorName}</p>
                    {report.messageDeleted && <StatusBadge tone="slate">Sudah dihapus</StatusBadge>}
                    {report.editedSinceReport && <StatusBadge tone="amber">Diedit setelah dilaporkan</StatusBadge>}
                  </div>
                  <p className="m-0 px-3 py-2 rounded-lg bg-ld-cloud text-[13px] leading-relaxed text-ld-graphite whitespace-pre-wrap [overflow-wrap:anywhere]">{report.body}</p>
                  <p className="m-0 text-xs text-ld-slate">
                    Alasan: <span className="text-ld-graphite">{report.reason}</span> · dilaporkan {report.reporterName}, {formatDateLabel(new Date(report.createdAt))}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {!report.messageDeleted && (
                      <button type="button" disabled={busyId === `report-${report.id}`} onClick={() => handleReport(report, 'delete')} className={`${ADMIN_BTN_SECONDARY} !text-red-600 disabled:opacity-60`}>Hapus pesan</button>
                    )}
                    <button type="button" disabled={busyId === `report-${report.id}`} onClick={() => handleReport(report, 'dismiss')} className={`${ADMIN_BTN_SECONDARY} disabled:opacity-60`}>Abaikan</button>
                    {author?.status === 'approved' && !isMuted(author.mutedUntil, now) && muteSelect(author.userId, author.name)}
                    {/* Admins have no member row, so they can't be banned here. */}
                    {author && author.status !== 'banned' && (
                      <button type="button" disabled={busyId === author.userId} onClick={() => act(author, 'ban')} className={`${ADMIN_BTN_SECONDARY} !text-red-600 disabled:opacity-60`}>Ban pengirim</button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : rows.length === 0 ? (
        <p className="m-0 px-6 py-12 text-center text-sm text-ld-slate">
          {tab === 'requests' ? 'Tidak ada request yang menunggu.' : 'Belum ada member.'}
        </p>
      ) : (
        <ul className="m-0 p-0 list-none divide-y divide-ld-frost/60">
          {rows.map((member) => (
            <li key={member.userId} className="flex flex-col md:flex-row md:items-start gap-3 px-4 md:px-6 py-4">
              <div className="flex items-center gap-3 min-w-0 md:w-64 shrink-0">
                <CommunityAvatar name={member.name} src={member.avatarUrl} />
                <div className="min-w-0">
                  <p className="m-0 text-sm font-semibold text-ld-onyx truncate">{member.name}</p>
                  <p className="m-0 text-xs text-ld-slate truncate">{member.email}</p>
                </div>
              </div>
              <div className="flex-1 min-w-0">
                {tab === 'requests'
                  ? <p className="m-0 text-[13px] leading-relaxed text-ld-graphite break-words">{member.joinAnswer}</p>
                  : member.status === 'approved' && isMuted(member.mutedUntil, now)
                    ? <StatusBadge tone="amber">Di-mute</StatusBadge>
                    : <StatusBadge tone={STATUS[member.status].tone}>{STATUS[member.status].label}</StatusBadge>}
                <p className="m-0 mt-1 text-xs text-ld-slate">
                  {tab === 'requests' ? 'Diajukan' : 'Diperbarui'} {formatDateLabel(new Date(tab === 'requests' ? member.requestedAt : member.decidedAt ?? member.requestedAt))}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {member.status === 'approved' && (isMuted(member.mutedUntil, now)
                  ? <button type="button" disabled={busyId === member.userId} onClick={() => apply(member.userId, member.name, 'unmute', 'Unmute')} className={`${ADMIN_BTN_SECONDARY} disabled:opacity-60`}>Unmute</button>
                  : muteSelect(member.userId, member.name))}
                {actionsFor(member.status).map((action) => (
                  <button
                    key={action}
                    type="button"
                    disabled={busyId === member.userId}
                    onClick={() => act(member, action)}
                    className={action === 'approve' ? ADMIN_BTN_PRIMARY : `${ADMIN_BTN_SECONDARY} ${action === 'ban' ? '!text-red-600' : ''} disabled:opacity-60`}
                  >
                    {ACTION_LABEL[action]}
                  </button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
};

export default CommunityAdminTab;
