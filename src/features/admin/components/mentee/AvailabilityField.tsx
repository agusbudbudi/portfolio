import React from 'react';
import { Check } from 'lucide-react';
import { WORK_ARRANGEMENT_OPTIONS, type AvailabilityConfig, type EmploymentType, type WorkArrangement } from '../../../../types/portfolio';
import { EMPLOYMENT_TYPE_LABEL } from '../../../../lib/portfolioFormat';
import FormField from '../shared/FormField';
import Checkbox from '../../../../components/common/Checkbox';
import { LIST_INPUT_CLASS as inputClass } from './listEditorKit';

interface AvailabilityFieldProps {
  value: AvailabilityConfig;
  onChange: (value: AvailabilityConfig) => void;
}

const EMPLOYMENT_TYPE_OPTIONS = Object.entries(EMPLOYMENT_TYPE_LABEL) as [EmploymentType, string][];

const chipClass = (active: boolean) =>
  `inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full border text-sm font-medium cursor-pointer transition-colors ${
    active ? 'border-ld-violet bg-ld-lilac text-[#1f87e6]' : 'border-ld-frost bg-white text-ld-graphite hover:border-ld-violet'
  }`;

const Chip: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button type="button" onClick={onClick} aria-pressed={active} className={chipClass(active)}>
    {active && <Check size={14} strokeWidth={2.5} />}
    {children}
  </button>
);

// HR-facing "can I even hire them" badge row (see ProfileHeroBand.tsx). The
// preference fields only matter while "show preferences" is on, so they
// fold away when it is off (values are kept).
const AvailabilityField: React.FC<AvailabilityFieldProps> = ({ value, onChange }) => {
  const toggleEmploymentType = (type: EmploymentType) => {
    const next = value.employmentTypes.includes(type)
      ? value.employmentTypes.filter((t) => t !== type)
      : [...value.employmentTypes, type];
    onChange({ ...value, employmentTypes: next });
  };

  const toggleWorkArrangement = (arrangement: WorkArrangement) => {
    const next = value.workArrangements.includes(arrangement)
      ? value.workArrangements.filter((w) => w !== arrangement)
      : [...value.workArrangements, arrangement];
    onChange({ ...value, workArrangements: next });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3 rounded-xl border border-ld-frost p-4">
        <Checkbox checked={value.showOpenToWork} onChange={(c) => onChange({ ...value, showOpenToWork: c })} size="sm" align="center" className="select-none" labelClassName="text-sm leading-relaxed text-ld-graphite">
          Tampilkan badge <strong className="font-semibold">Open to Work</strong> di foto profil
        </Checkbox>
        <Checkbox checked={value.showPreferences} onChange={(c) => onChange({ ...value, showPreferences: c })} size="sm" align="center" className="select-none" labelClassName="text-sm leading-relaxed text-ld-graphite">
          Tampilkan preferensi kerja (tipe kerja, lokasi, kapan bisa mulai)
        </Checkbox>
      </div>

      {value.showPreferences && (
        <div className="flex flex-col gap-5">
          <div>
            <span className="block text-xs font-medium text-ld-graphite mb-2">Tipe pekerjaan yang dicari</span>
            <div className="flex flex-wrap gap-2">
              {EMPLOYMENT_TYPE_OPTIONS.map(([type, label]) => (
                <Chip key={type} active={value.employmentTypes.includes(type)} onClick={() => toggleEmploymentType(type)}>{label}</Chip>
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-medium text-ld-graphite mb-2">Sistem kerja</span>
            <div className="flex flex-wrap gap-2">
              {WORK_ARRANGEMENT_OPTIONS.map((opt) => (
                <Chip key={opt.value} active={value.workArrangements.includes(opt.value)} onClick={() => toggleWorkArrangement(opt.value)}>{opt.label}</Chip>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <FormField label="Bisa mulai" optional>
              <input
                type="text"
                value={value.noticePeriod ?? ''}
                onChange={(e) => onChange({ ...value, noticePeriod: e.target.value })}
                placeholder="Segera, 2 minggu, 1 bulan"
                className={inputClass}
              />
            </FormField>
            <FormField label="Domisili" optional>
              <input
                type="text"
                value={value.location ?? ''}
                onChange={(e) => onChange({ ...value, location: e.target.value })}
                placeholder="Jakarta, Indonesia"
                className={inputClass}
              />
            </FormField>
          </div>
        </div>
      )}
    </div>
  );
};

export default AvailabilityField;
