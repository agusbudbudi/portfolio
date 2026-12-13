import { useCallback, useState } from 'react';

/** File name from a Content-Disposition header, if it carries one. */
export function fileNameFromDisposition(header: string | null): string | null {
  if (!header) return null;
  const star = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (star) {
    try { return decodeURIComponent(star[1].trim()); } catch { /* fall through */ }
  }
  const plain = /filename="?([^";]+)"?/i.exec(header);
  return plain ? plain[1].trim() : null;
}

/**
 * Downloads a rendered file with a visible busy state. The certificate PDF is
 * rendered on demand (about a second), so a plain <a download> would look
 * dead in the meantime; fetching it first lets the button show progress and
 * stay disabled until the file is saved.
 */
export function useFileDownload() {
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const download = useCallback(async (key: string, url: string, fallbackName: string): Promise<boolean> => {
    setBusy(key);
    setError(null);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const blob = await res.blob();
      const name = fileNameFromDisposition(res.headers.get('Content-Disposition')) ?? fallbackName;
      const href = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = href;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      // Give the browser a moment to start the save before freeing the blob.
      window.setTimeout(() => URL.revokeObjectURL(href), 10_000);
      return true;
    } catch {
      setError('Gagal mengunduh file. Coba lagi.');
      return false;
    } finally {
      setBusy(null);
    }
  }, []);

  return { busy, error, download };
}
