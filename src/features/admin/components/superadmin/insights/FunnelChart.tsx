import React from 'react';
import type { AdminFunnelRow } from '../../../../../types/adminStats';
import { FUNNEL_LABEL, biggestDrop } from '../../../../../lib/adminStats';

// Horizontal bars, each as wide as its count against the signup cohort, with
// the loss to the next step between rows. Steps are counted independently
// (reached any time), so a later step can be larger than the one before it.
const FunnelChart: React.FC<{ rows: AdminFunnelRow[] }> = ({ rows }) => {
  const base = rows[0]?.count ?? 0;
  if (base === 0) {
    return <p className="m-0 text-sm text-ld-slate">Belum ada user baru di periode ini.</p>;
  }
  const worst = biggestDrop(rows);

  return (
    <ol className="list-none m-0 p-0 flex flex-col">
      {rows.map((row, i) => {
        const next = rows[i + 1];
        const share = Math.round((row.count / base) * 100);
        const lost = next ? row.count - next.count : 0;
        const lostPct = next && row.count > 0 ? Math.round((lost / row.count) * 100) : 0;
        const isWorst = worst && worst.from === row.step;
        return (
          <li key={row.step}>
            <div className="grid grid-cols-[120px_minmax(0,1fr)_88px] sm:grid-cols-[170px_minmax(0,1fr)_110px] items-center gap-3 py-1.5">
              <p className="m-0 text-[13px] font-medium text-ld-onyx">{FUNNEL_LABEL[row.step]}</p>
              <div className="h-7 rounded-md bg-ld-cloud overflow-hidden">
                <div
                  className={`h-full rounded-md ${row.step === 'paid' ? 'bg-[#1f87e6]' : 'bg-ld-lavender'}`}
                  style={{ width: row.count === 0 ? '0%' : `${Math.max(1.5, Math.min(100, (row.count / base) * 100))}%` }}
                />
              </div>
              <p className="m-0 text-right text-[13px] text-ld-graphite tabular-nums">
                <strong className="text-ld-onyx">{row.count}</strong> · {share}%
              </p>
            </div>
            {next && row.count > 0 && (
              <p className={`m-0 pl-[132px] sm:pl-[182px] text-[11px] ${isWorst ? 'font-semibold text-red-700' : 'text-ld-slate'}`}>
                {lost > 0 ? `↓ ${lostPct}% (${lost} user) tidak lanjut` : lost < 0 ? `↑ ${-lost} user lebih banyak (dihitung terpisah)` : '↓ semua lanjut'}
              </p>
            )}
          </li>
        );
      })}
    </ol>
  );
};

export default FunnelChart;
