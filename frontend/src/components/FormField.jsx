import { useId } from 'react';

/** Labelled form control; the label is properly associated for a11y. */
const FormField = ({ label, type = 'text', value, onChange, placeholder, options, rows, required, step, min, max, autoComplete }) => {
  const id = useId();
  const common = { id, required, value, onChange, className: 'input', autoComplete };

  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-muted">
        {label}
        {required && <span className="ml-1 text-accent" aria-hidden>*</span>}
      </label>
      {type === 'select' ? (
        <select {...common}>
          {options?.map((opt) => (
            <option key={opt.value} value={opt.value} disabled={opt.disabled}>
              {opt.label}
            </option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea {...common} rows={rows || 3} placeholder={placeholder} />
      ) : (
        <input {...common} type={type} step={step} min={min} max={max} placeholder={placeholder} />
      )}
    </div>
  );
};

export default FormField;
