const LoadingSpinner = ({ label = 'Chargement en cours…' }) => (
  <div className="py-20 text-center" role="status" aria-live="polite">
    <div className="mx-auto h-12 w-12 animate-spin rounded-full border-[3px] border-primary-100 border-t-accent" />
    <p className="mt-4 text-sm font-medium text-muted">{label}</p>
  </div>
);

export default LoadingSpinner;
