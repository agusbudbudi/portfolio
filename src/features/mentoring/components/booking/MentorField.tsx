// MentorField – horizontal card slider using Tailwind CSS (light & dark mode support)
import React, { useRef, useState } from 'react';
import { User as UserIcon, AlertCircle, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import type { MentorConfig } from '../../../../hooks/useConfig';
import { mentorHasSlotsOnDate } from '../../../../lib/dates';

interface MentorFieldProps {
  mentors: MentorConfig[];
  selectedTopics: string[];
  selectedDate: string;
  value: string;
  onChange: (mentorId: string) => void;
  error: string | null;
}

const MentorField: React.FC<MentorFieldProps> = ({ mentors, selectedTopics, selectedDate, value, onChange, error }) => {
  const sliderRef = useRef<HTMLDivElement>(null);
  // Expertise is collapsed by default (accordion per card) to keep cards short.
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const toggleExpanded = (id: string) => setExpanded((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });

  // Mentor is picked first, so every mentor stays visible; ones covering the
  // topics already chosen (e.g. from a deep link) come first.
  const covers = (m: MentorConfig) => selectedTopics.every((t) => m.expertise.includes(t));
  const filteredMentors = [...mentors].sort((a, b) => {
    const aCov = covers(a), bCov = covers(b);
    if (aCov !== bCov) return aCov ? -1 : 1;
    if (!selectedDate) return 0;
    const aAvail = mentorHasSlotsOnDate(a, selectedDate);
    const bAvail = mentorHasSlotsOnDate(b, selectedDate);
    return aAvail === bAvail ? 0 : aAvail ? -1 : 1;
  });

  const noMatch = filteredMentors.length === 0;

  const scroll = (dir: 'left' | 'right') => {
    sliderRef.current?.scrollBy({ left: dir === 'left' ? -260 : 260, behavior: 'smooth' });
  };

  const navBtnCls = [
    'w-7 h-7 flex items-center justify-center rounded-lg border cursor-pointer transition-all duration-150',
    'bg-white border-ld-ash',
    'text-ld-slate hover:text-ld-violet hover:border-ld-violet',
  ].join(' ');

  return (
    <div className="flex flex-col gap-2">
      {/* Label Row */}
      <div className="flex items-center justify-between">
        <label className="flex items-center gap-2 text-sm font-medium text-ld-graphite">
          <UserIcon size={15} className="text-ld-violet flex-shrink-0" />
          Pilih Mentor <span className="text-red-500 ml-0.5">*</span>
        </label>
        {!noMatch && filteredMentors.length > 1 && (
          <div className="flex gap-1.5 flex-shrink-0">
            <button type="button" className={navBtnCls} onClick={() => scroll('left')} aria-label="Sebelumnya"><ChevronLeft size={15} /></button>
            <button type="button" className={navBtnCls} onClick={() => scroll('right')} aria-label="Berikutnya"><ChevronRight size={15} /></button>
          </div>
        )}
      </div>

      <p className="text-[11px] text-ld-slate">
        Pilih mentor dulu. Topik di bawah menyesuaikan keahlian mentor yang kamu pilih.
      </p>

      {noMatch ? (
        <div className="flex items-center gap-2.5 p-3.5 rounded-xl border border-dashed border-amber-300 text-amber-600 text-xs bg-amber-50/30">
          <AlertCircle size={16} className="flex-shrink-0" />
          <span>Belum ada mentor yang tersedia</span>
        </div>
      ) : (
        <div
          className="overflow-hidden -mx-1 px-1 py-1"
          role="radiogroup"
          aria-describedby={error ? 'mentor-error' : undefined}
        >
          <div
            ref={sliderRef}
            className="flex items-start gap-3 overflow-x-auto scroll-smooth"
            style={{ scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
          >
            {filteredMentors.map((mentor) => {
              const isSelected = value === mentor.id;
              const hasSlots = selectedDate ? mentorHasSlotsOnDate(mentor, selectedDate) : true;

              const open = expanded.has(mentor.id);
              const matches = mentor.expertise.filter((id) => selectedTopics.includes(id)).length;

              return (
                <div
                  key={mentor.id}
                  className={[
                    'relative overflow-hidden flex-none w-[260px] self-start flex flex-col rounded-xl border transition-all duration-150',
                    isSelected
                      ? 'border-ld-violet bg-ld-lilac/40'
                      : !hasSlots
                        ? 'border-ld-ash bg-white opacity-40'
                        : 'border-ld-ash bg-white hover:border-ld-violet',
                  ].join(' ')}
                >
                  {isSelected && (
                    <span className="absolute top-0 right-0 w-5 h-5 bg-ld-violet flex items-center justify-center rounded-bl-lg pointer-events-none">
                      <CheckCircle2 size={10} className="text-white" />
                    </span>
                  )}
                  {/* Select: avatar + name/bio */}
                  <button
                    id={`mentor-${mentor.id}`}
                    type="button"
                    onClick={() => hasSlots && onChange(mentor.id)}
                    disabled={!hasSlots}
                    role="radio"
                    aria-checked={isSelected}
                    className={`flex items-center gap-2.5 p-3.5 pb-2.5 text-left border-none bg-transparent font-ld-sans ${hasSlots ? 'cursor-pointer' : 'cursor-not-allowed'}`}
                  >
                    <img
                      src={mentor.avatar || '/admin/img/default-avatar-mentor.webp'}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="w-9 h-9 rounded-xl object-cover flex-shrink-0"
                      onError={(e) => { e.currentTarget.src = '/admin/img/default-avatar-mentor.webp'; }}
                    />
                    <span className="flex flex-col gap-0.5 min-w-0">
                      <span className="text-xs font-medium text-ld-graphite leading-snug">{mentor.name}</span>
                      <span className="text-[10px] text-ld-slate leading-snug">{mentor.bio}</span>
                    </span>
                  </button>

                  {/* Expertise accordion */}
                  <button
                    type="button"
                    onClick={() => toggleExpanded(mentor.id)}
                    aria-expanded={open}
                    aria-controls={`mentor-skills-${mentor.id}`}
                    className="mx-3.5 mb-2.5 inline-flex items-center gap-1 self-start p-0 border-none bg-transparent text-[11px] font-medium text-ld-violet cursor-pointer font-ld-sans"
                  >
                    {open ? 'Sembunyikan keahlian' : `Lihat keahlian (${mentor.expertise.length})`}
                    {!open && matches > 0 && <span className="text-ld-slate font-normal">· {matches} cocok</span>}
                    <ChevronDown size={13} className={`transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
                  </button>
                  {open && (
                    <div id={`mentor-skills-${mentor.id}`} className="px-3.5 pb-3.5 flex flex-wrap gap-1">
                      {mentor.expertise.map((expId: string) => {
                        const isMatch = selectedTopics.includes(expId);
                        return (
                          <span
                            key={expId}
                            className={`text-[9px] px-2 py-0.5 rounded-full font-medium border capitalize transition-colors ${isMatch
                              ? 'bg-ld-lilac border-ld-lavender text-ld-violet'
                              : 'bg-white border-ld-ash text-ld-slate'
                              }`}
                          >
                            {expId.replace(/-/g, ' ')}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {!hasSlots && selectedDate && (
                    <p className="m-0 px-3.5 pb-3 text-[10px] text-red-500">Tidak tersedia di tanggal yang kamu pilih</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}


      {error && <p id="mentor-error" className="text-xs text-red-500 mt-1" role="alert">{error}</p>}
    </div>
  );
};

export default MentorField;
