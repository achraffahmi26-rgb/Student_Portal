const FormCard = ({ title, icon, children, maxWidth = '' }) => (
  <section className={`card p-6 ${maxWidth}`}>
    {title && (
      <h3 className="mb-5 flex items-center gap-2.5 border-b border-primary-900/10 pb-3 font-display text-lg font-bold text-primary">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-50 text-accent">
          {icon}
        </span>
        {title}
      </h3>
    )}
    {children}
  </section>
);

export default FormCard;
