import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import type { EmailCampaignData } from '../../../../../types/emailCampaign';

// "Teks" view of a campaign's content: the fields exactly as the admin typed
// them (Markdown and variables untouched), each with its own copy button, so
// parts can be reused in a new draft.

interface Field {
  key: string;
  label: string;
  value: string;
  multiline?: boolean;
}

function fieldsOf(data: EmailCampaignData): Field[] {
  const fields: Field[] = [
    { key: 'subject', label: 'Subject', value: data.subject },
    { key: 'preheader', label: 'Preheader', value: data.preheader },
    { key: 'bodyMd', label: 'Isi email (Markdown)', value: data.bodyMd, multiline: true },
  ];
  if (data.ctaLabel) fields.push({ key: 'ctaLabel', label: 'Teks tombol CTA', value: data.ctaLabel });
  if (data.ctaUrl) fields.push({ key: 'ctaUrl', label: 'Link CTA', value: data.ctaUrl });
  return fields;
}

const CopyButton: React.FC<{ label: string; copied: boolean; onCopy: () => void }> = ({ label, copied, onCopy }) => (
  <button
    type="button"
    onClick={onCopy}
    aria-label={`Salin ${label}`}
    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs text-ld-slate bg-transparent border border-ld-frost cursor-pointer hover:bg-ld-cloud"
  >
    {copied ? <Check size={12} className="text-emerald-600" /> : <Copy size={12} />}
    {copied ? 'Tersalin' : 'Salin'}
  </button>
);

const EmailContentText: React.FC<{ data: EmailCampaignData }> = ({ data }) => {
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setError(false);
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 1500);
    } catch {
      setError(true);
    }
  };

  const fields = fieldsOf(data);

  return (
    <div className="space-y-3">
      {error && <p className="m-0 text-xs text-red-600">Gagal menyalin. Pilih teksnya lalu salin manual.</p>}
      {fields.map((f) => (
        <div key={f.key} className="rounded-lg border border-ld-frost bg-white">
          <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-ld-frost/60">
            <span className="text-xs font-medium text-ld-steel">{f.label}</span>
            {f.value && <CopyButton label={f.label} copied={copied === f.key} onCopy={() => copy(f.key, f.value)} />}
          </div>
          {f.value ? (
            <pre className={`m-0 px-3 py-2.5 text-sm text-ld-onyx font-mono whitespace-pre-wrap break-words ${f.multiline ? 'max-h-[440px] overflow-y-auto' : ''}`}>{f.value}</pre>
          ) : (
            <p className="m-0 px-3 py-2.5 text-sm text-ld-fog">Kosong</p>
          )}
        </div>
      ))}
    </div>
  );
};

export default EmailContentText;
