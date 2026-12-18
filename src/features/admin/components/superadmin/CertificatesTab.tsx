import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { useAdminAuthStore } from '../../../../store/useAdminAuthStore';
import { useConfirmStore } from '../../../../store/useConfirmStore';
import { useSnackbarStore } from '../../../../store/useSnackbarStore';
import { usePagination } from '../../../../hooks/usePagination';
import LoadingState from '../../../../components/common/LoadingState';
import Pagination from '../shared/Pagination';
import StatusBadge from '../shared/StatusBadge';
import { ADMIN_CARD, ADMIN_CARD_BODY, ADMIN_CARD_HEADER } from '../shared/adminCard';
import type { AdminCertificate } from '../../../../types/certificate';
import { certificatePath, credentialId } from '../../../../lib/certificate';
import { fetchAdminCertificates, revokeCertificateAdmin } from '../../../certificate/lib/certificateApi';
import { certificateTitle } from '../../../certificate/lib/share';

// Superadmin: every Certificate of Completion, searchable, with a revoke
// action (reason required) for misuse. A revoked certificate's public page
// says it is no longer valid; its files stop rendering (cached copies expire
// within a day).

type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; items: AdminCertificate[] }
  | { status: 'error'; message: string };

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Jakarta' });

const CertificatesTab: React.FC = () => {
  const token = useAdminAuthStore((s) => s.token);
  const openConfirm = useConfirmStore((s) => s.open);
  const showSnackbar = useSnackbarStore((s) => s.show);
  const [state, setState] = useState<LoadState>({ status: 'loading' });
  const [query, setQuery] = useState('');

  const load = useCallback(() => {
    if (!token) return;
    fetchAdminCertificates(token)
      .then((items) => setState({ status: 'ready', items }))
      .catch((e: unknown) => setState({ status: 'error', message: e instanceof Error ? e.message : 'Gagal memuat sertifikat.' }));
  }, [token]);

  useEffect(() => { load(); }, [load]);

  const items = useMemo(() => (state.status === 'ready' ? state.items : []), [state]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((c) => [c.code, credentialId(c.kind, c.code), c.recipientName, c.userName, c.userEmail, c.snapshot.title]
      .some((v) => v.toLowerCase().includes(q)));
  }, [items, query]);
  const { page, setPage, totalPages, pageItems, pageSize } = usePagination(filtered);
  const activeCount = items.filter((c) => !c.revoked).length;

  const revoke = (cert: AdminCertificate) => {
    if (!token) return;
    openConfirm({
      mode: 'reason',
      title: `Cabut sertifikat ${credentialId(cert.kind, cert.code)}?`,
      description: `${cert.recipientName}, ${certificateTitle(cert)}. Halaman verifikasi akan menyatakan sertifikat ini tidak berlaku. Tindakan ini tidak bisa dibatalkan dari dashboard.`,
      confirmLabel: 'Cabut sertifikat',
      variant: 'danger',
      icon: 'alert',
      reasonLabel: 'Alasan pencabutan',
      reasonPlaceholder: 'Misalnya: nama diganti ke orang lain, atau progress palsu',
      onConfirm: async (reason) => {
        try {
          await revokeCertificateAdmin(cert.code, reason, token);
          showSnackbar(`Sertifikat ${credentialId(cert.kind, cert.code)} dicabut.`, 'success');
          load();
        } catch (e) {
          showSnackbar(e instanceof Error ? e.message : 'Gagal mencabut sertifikat.', 'error');
        }
      },
    });
  };

  return (
    <div className={ADMIN_CARD}>
      <div className={`${ADMIN_CARD_HEADER} justify-between flex-wrap gap-3`}>
        <div>
          <h2 className="text-sm font-semibold text-ld-onyx m-0">Certificates</h2>
          <p className="text-xs text-ld-fog m-0 mt-1">
            {state.status === 'ready' ? `${items.length} sertifikat terbit, ${activeCount} aktif.` : 'Certificate of Completion QA Course dan QA Simulator.'}
          </p>
        </div>
        <label className="relative flex items-center w-full sm:w-72">
          <Search size={15} className="absolute left-3 text-ld-fog pointer-events-none" aria-hidden="true" />
          <span className="sr-only">Cari sertifikat</span>
          <input
            type="search"
            value={query}
            onChange={(e) => { setQuery(e.target.value); setPage(1); }}
            placeholder="Cari kode, nama, email, program"
            className="w-full h-9 pl-9 pr-3 rounded-lg border border-ld-frost bg-white text-sm text-ld-onyx focus:outline-none focus:border-ld-violet"
          />
        </label>
      </div>

      <div className={ADMIN_CARD_BODY}>
        {state.status === 'error' && (
          <p className="mb-4 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-600">{state.message}</p>
        )}
        {state.status === 'loading' ? (
          <LoadingState label="Memuat sertifikat…" />
        ) : state.status === 'ready' && filtered.length === 0 ? (
          <p className="m-0 py-10 text-center text-sm text-ld-slate">
            {items.length === 0 ? 'Belum ada sertifikat yang terbit.' : 'Tidak ada sertifikat yang cocok dengan pencarian.'}
          </p>
        ) : state.status === 'ready' && (
          <>
            <div className="overflow-x-auto border border-ld-frost rounded-xl">
              <table className="w-full border-collapse text-sm">
                <thead>
                  <tr className="bg-ld-cloud text-left">
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">ID kredensial</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Penerima</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Program</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Terbit</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap">Status</th>
                    <th className="px-4 py-3 text-xs font-medium text-ld-steel whitespace-nowrap"><span className="sr-only">Aksi</span></th>
                  </tr>
                </thead>
                <tbody>
                  {pageItems.map((cert) => (
                    <tr key={cert.code} className="border-t border-ld-frost bg-white hover:bg-ld-cloud/50 transition-colors">
                      <td className="px-4 py-3 align-top whitespace-nowrap">
                        <a
                          href={certificatePath(cert.code)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-ld-mono text-xs text-ld-graphite hover:text-ld-violet no-underline"
                        >
                          {credentialId(cert.kind, cert.code)} <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      </td>
                      <td className="px-4 py-3 align-top min-w-[200px]">
                        <p className="m-0 font-medium text-ld-onyx">{cert.recipientName}</p>
                        <p className="m-0 mt-0.5 text-xs text-ld-fog">
                          {cert.userEmail || cert.userName}
                          {cert.nameChangesLeft < 3 && <> · nama diubah {3 - cert.nameChangesLeft}x</>}
                        </p>
                      </td>
                      <td className="px-4 py-3 align-top min-w-[180px]">
                        <StatusBadge tone={cert.kind === 'simulator' ? 'sky' : 'violet'}>{cert.kind === 'simulator' ? 'QA Simulator' : 'QA Course'}</StatusBadge>
                        <p className="m-0 mt-1 text-ld-graphite">{cert.snapshot.title}</p>
                      </td>
                      <td className="px-4 py-3 align-top whitespace-nowrap text-ld-slate">{formatDate(cert.issuedAt)}</td>
                      <td className="px-4 py-3 align-top min-w-[140px]">
                        {cert.revoked ? (
                          <>
                            <StatusBadge tone="red">Dicabut</StatusBadge>
                            {cert.revokedReason && <p className="m-0 mt-1 text-xs text-ld-slate max-w-[220px]">{cert.revokedReason}</p>}
                          </>
                        ) : (
                          <StatusBadge tone="emerald">Aktif</StatusBadge>
                        )}
                      </td>
                      <td className="px-4 py-3 align-top text-right whitespace-nowrap">
                        {!cert.revoked && (
                          <button
                            type="button"
                            onClick={() => revoke(cert)}
                            className="h-8 px-3 rounded-lg border border-red-200 bg-white text-xs font-medium text-red-600 hover:bg-red-50 cursor-pointer transition-colors"
                          >
                            Cabut
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} totalPages={totalPages} totalItems={filtered.length} pageSize={pageSize} onPageChange={setPage} />
          </>
        )}
      </div>
    </div>
  );
};

export default CertificatesTab;
