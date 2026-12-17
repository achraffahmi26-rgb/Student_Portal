const variants = {
  primary: 'btn-primary',
  accent: 'btn-accent',
  danger: 'inline-flex w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white shadow-card transition hover:bg-red-800 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50',
};

const SubmitButton = ({ label, icon, variant = 'primary', disabled = false }) => (
  <button type="submit" disabled={disabled} className={`${variants[variant] || variants.primary} w-full`}>
    {icon}
    {label}
  </button>
);

export default SubmitButton;
