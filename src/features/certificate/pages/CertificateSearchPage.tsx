import React, { useId, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Info, Loader2, Search } from 'lucide-react';
import Seo from '../../../components/common/Seo';
import CertificateSearchIllustration from '../../../components/illustration/CertificateSearchIllustration';
import { track } from '../../../lib/analytics';
import { useSnackbarStore } from '../../../store/useSnackbarStore';
import { normalizeCertificateCode } from '../../../lib/certificate';
import { fetchPublicCertificate } from '../lib/certificateApi';

// /c: look up a Certificate of Completion by its code or credential ID. Only a
// code that exists opens the verification page (/c/:code); anything else stays
// here with an inline message, so a typo never lands on a dead end.

const CertificateSearchPage: React.FC = () => {
  const navigate = useNavigate();
  const showToast = useSnackbarStore((st) => st.show);
  const [params] = useSearchParams();
  const [value, setValue] = useState(() => params.get('kode') ?? '');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const errorId = useId();

  const fail = (message: string) => {
    setError(message);
    inputRef.current?.focus();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (checking) return;
    const code = normalizeCertificateCode(value);
    if (!value.trim()) return fail('Masukkan ID sertifikat dulu.');
    if (!code) {
      track('certificate_searched', { result: 'invalid' });
      return fail('Format ID tidak dikenali. Contoh yang benar: MQA-SIM-7K2P9X atau 7K2P9X.');
    }
    setError(null);
    setChecking(true);
    try {
      const certificate = await fetchPublicCertificate(code);
      if (!certificate) {
        track('certificate_searched', { result: 'not_found' });
        return fail(`Sertifikat dengan kode ${code} tidak ditemukan. Cek lagi ID yang tertulis di sertifikat.`);
      }
      track('certificate_searched', { result: 'found', kind: certificate.kind, code: certificate.code, revoked: certificate.revoked });
      if (certificate.revoked) showToast('Sertifikat ditemukan, tapi sudah dicabut.', 'warning');
      else showToast(`Sertifikat valid. Diterbitkan Mentor.QA untuk ${certificate.recipientName}.`, 'success');
      // Hand the result over so the verification page renders without a second fetch.
      navigate(`/c/${certificate.code}`, { state: { certificate } });
    } catch {
      fail('Gagal mengecek sertifikat. Coba lagi sebentar lagi.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="font-ld-sans max-w-xl mx-auto px-4 pt-24 md:pt-28 pb-20 min-h-[70vh]">
      <Seo
        path="/c"
        title="Verifikasi Sertifikat | Mentor.QA"
        description="Cek keaslian Certificate of Completion Mentor.QA dengan ID sertifikat."
        noindex
      />
      <CertificateSearchIllustration className="block w-48 sm:w-56 h-auto -ml-3" />
      <h1 className="m-0 mt-3 text-3xl sm:text-4xl font-semibold leading-[1.12] tracking-[-0.025em] text-ld-onyx">
        Verifikasi sertifikat
      </h1>
      <p className="m-0 mt-3 text-[15px] text-ld-slate leading-relaxed">
        Masukkan ID kredensial yang tertulis di sertifikat untuk memastikan sertifikat itu asli dan diterbitkan Mentor.QA.
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} noValidate className="mt-8">
        <label htmlFor="certificate-code" className="block text-sm font-medium text-ld-graphite mb-2">
          ID sertifikat
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1 min-w-0">
            <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ld-fog pointer-events-none" aria-hidden="true" />
            <input
              ref={inputRef}
              id="certificate-code"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              autoFocus
              value={value}
              onChange={(e) => { setValue(e.target.value); if (error) setError(null); }}
              placeholder="MQA-SIM-7K2P9X"
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? errorId : undefined}
              className={`w-full min-h-12 pl-11 pr-4 rounded-lg border bg-white text-[15px] text-ld-onyx font-ld-mono uppercase placeholder:normal-case placeholder:text-ld-fog outline-none transition-colors focus:border-ld-violet focus:ring-2 focus:ring-ld-violet/20 ${error ? 'border-red-500' : 'border-ld-ash'}`}
            />
          </div>
          <button
            type="submit"
            disabled={checking}
            aria-busy={checking}
            className="inline-flex items-center justify-center gap-2 min-h-12 px-5 rounded-lg bg-ld-violet hover:bg-[#1f87e6] text-white text-sm font-medium border-none cursor-pointer transition-colors disabled:cursor-wait disabled:opacity-80 font-ld-sans"
          >
            {checking ? <><Loader2 size={16} className="motion-safe:animate-spin" /> Mengecek…</> : 'Cek sertifikat'}
          </button>
        </div>
        {error && (
          <p id={errorId} role="alert" className="m-0 mt-2 text-[13px] text-red-600">
            {error}
          </p>
        )}
      </form>

      <p className="m-0 mt-6 flex items-start gap-2 text-[13px] text-ld-steel leading-relaxed">
        <Info size={15} className="shrink-0 mt-0.5 text-ld-fog" aria-hidden="true" />
        <span>ID ada di sertifikat, diawali MQA-SIM (QA Simulator) atau MQA-CRS (QA Course). Kode 6 karakter di belakangnya saja juga bisa.</span>
      </p>
    </div>
  );
};

export default CertificateSearchPage;
