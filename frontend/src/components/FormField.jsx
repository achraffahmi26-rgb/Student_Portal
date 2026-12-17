import React from 'react';

const FormField = ({ label, type = 'text', value, onChange, placeholder, options, rows, required, step, min, max }) => {
  const baseClass = 'w-full p-2.5 bg-white border border-gray-300 rounded-lg outline-none focus:ring-2 focus:ring-[#003366] transition-all';

  const renderInput = () => {
    if (type === 'select') {
      return (
        <select required={required} className={baseClass} value={value} onChange={onChange}>
          {options?.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      );
    }

    if (type === 'textarea') {
      return (
        <textarea
          required={required}
          className={baseClass}
          rows={rows || 3}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
        />
      );
    }

    return (
      <input
        type={type}
        required={required}
        step={step}
        min={min}
        max={max}
        className={baseClass}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
      />
    );
  };

  return (
    <div>
      <label className="block text-xs font-bold text-gray-500 uppercase mb-1">{label}</label>
      {renderInput()}
    </div>
  );
};

export default FormField;
