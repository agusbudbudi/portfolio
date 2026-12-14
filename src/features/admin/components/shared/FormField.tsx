import React from 'react';

// Shared label+input+error wrapper for admin forms. Handles the required
// asterisk and inline error message consistently so new forms don't
// reinvent this each time — see PortfolioForm.tsx / ArticleListEditor.tsx
// for usage.
interface FormFieldProps {
  label: React.ReactNode;
  required?: boolean;
  /** Shows a small "Opsional" tag after the label (instead of "(opsional)" in the text). */
  optional?: boolean;
  error?: string | null;
  hint?: React.ReactNode;
  compact?: boolean; // smaller text for fields nested inside list-editor rows
  className?: string;
  children: React.ReactNode;
}

export const RequiredMark: React.FC = () => <span className="text-red-500 ml-0.5">*</span>;

const FormField: React.FC<FormFieldProps> = ({ label, required, optional, error, hint, compact, className, children }) => (
  <label className={`block ${className ?? ''}`} data-field-error={error ? 'true' : undefined}>
    <span className={`block font-medium text-ld-graphite ${compact ? 'text-[11px] mb-1' : 'text-xs mb-1.5'}`}>
      {label}
      {required && <RequiredMark />}
      {optional && <span className="ml-1.5 align-[1px] px-1.5 py-px rounded bg-ld-cloud text-[10px] font-medium text-ld-steel">Opsional</span>}
    </span>
    {children}
    {hint}
    {error && (
      <p className={`text-red-500 m-0 mt-1.5 ${compact ? 'text-[11px]' : 'text-xs'}`}>{error}</p>
    )}
  </label>
);

export default FormField;
