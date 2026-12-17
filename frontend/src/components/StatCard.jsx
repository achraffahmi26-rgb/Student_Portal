const tones = {
  forest: 'bg-primary-50 text-primary',
  accent: 'bg-accent-soft text-accent-dark',
  amber: 'bg-amber-50 text-amber-700',
};

const StatCard = ({ title, value, icon, hint, tone = 'forest' }) => (
  <div className="card p-5 transition hover:shadow-lift">
    <div className="mb-4 flex items-center justify-between">
      <div className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tones[tone] || tones.forest}`}>
        {icon}
      </div>
      {hint && <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">{hint}</span>}
    </div>
    <p className="font-display text-3xl font-bold leading-none text-primary">{value}</p>
    <p className="mt-2 text-sm font-medium text-muted">{title}</p>
  </div>
);

export default StatCard;
