import { FlaskConical, RefreshCw } from 'lucide-react';

/**
 * Shown whenever fictional demo data is on screen, so it is never confused
 * with real records. `onRetry` re-checks the backend when provided.
 */
const DemoBanner = ({ onRetry, retrying = false }) => (
  <div
    role="status"
    className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-accent/40 bg-accent-soft px-4 py-3 text-sm text-ink"
  >
    <FlaskConical size={18} className="shrink-0 text-accent-dark" aria-hidden />
    <p className="min-w-0 flex-1">
      <strong className="font-bold">Mode démo</strong> — backend non connecté, les données affichées
      sont fictives et ne sont enregistrées nulle part.
    </p>
    {onRetry && (
      <button type="button" onClick={onRetry} disabled={retrying} className="btn-ghost !px-3 !py-1.5 text-xs">
        <RefreshCw size={14} className={retrying ? 'animate-spin' : ''} aria-hidden />
        Réessayer la connexion
      </button>
    )}
  </div>
);

export default DemoBanner;
