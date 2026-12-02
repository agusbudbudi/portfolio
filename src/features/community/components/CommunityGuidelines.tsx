import React from 'react';
import { Check } from 'lucide-react';
import { GUIDELINES_NOTE, GUIDELINES_RULES } from '../../../lib/community';

const CommunityGuidelines: React.FC = () => (
  <>
    <p className="m-0 text-[13px] font-semibold text-ld-onyx">Dengan bergabung, kamu setuju untuk:</p>
    <ul className="m-0 p-0 list-none space-y-2">
      {GUIDELINES_RULES.map((rule) => (
        <li key={rule} className="flex items-start gap-2.5 text-sm leading-relaxed text-ld-graphite">
          <Check size={16} className="mt-0.5 shrink-0 text-ld-violet" aria-hidden="true" />
          <span>{rule}</span>
        </li>
      ))}
    </ul>
    <p className="m-0 text-[13px] leading-relaxed text-ld-slate">{GUIDELINES_NOTE}</p>
  </>
);

export default CommunityGuidelines;
