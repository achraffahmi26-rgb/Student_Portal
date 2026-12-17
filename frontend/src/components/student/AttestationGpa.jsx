import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Calculator, FileBadge, FlaskConical, GraduationCap, Plus,
  RotateCcw, Send, Trash2,
} from 'lucide-react';

import apiClient, { isBackendUnavailable } from '../../services/apiClient';

const ATTESTATION_TYPES = [
  'Attestation de scolarité',
  'Attestation d’inscription',
  'Attestation de réussite',
  'Relevé de notes officiel',
  'Attestation de présence',
];

const demoRequests = [
  {
    id: 'demo-r1', type: 'Attestation de scolarité', purpose: 'Dossier de bourse (démo)',
    copies: 2, status: 'ready', createdAt: '2026-01-20T09:00:00', demo: true,
  },
  {
    id: 'demo-r2', type: 'Relevé de notes officiel', purpose: 'Candidature stage (démo)',
    copies: 1, status: 'pending', createdAt: '2026-02-02T10:30:00', demo: true,
  },
];

const STATUS = {
  pending: { label: 'En attente', classes: 'bg-accent-soft text-accent-dark' },
  processing: { label: 'En traitement', classes: 'bg-primary-50 text-primary-700' },
  ready: { label: 'Prête à retirer', classes: 'bg-primary text-cream' },
  rejected: { label: 'Refusée', classes: 'bg-red-50 text-red-700' },
};

const statusOf = (value) => {
  const key = String(value || 'pending').toLowerCase();
  if (/(ready|prete|prête|done|deliv)/.test(key)) return STATUS.ready;
  if (/(process|traitement|progress)/.test(key)) return STATUS.processing;
  if (/(reject|refus)/.test(key)) return STATUS.rejected;
  return STATUS.pending;
};

const mentionOf = (average) => {
  if (average === null) return '—';
  if (average >= 16) return 'Très bien';
  if (average >= 14) return 'Bien';
  if (average >= 12) return 'Assez bien';
  if (average >= 10) return 'Passable';
  return 'Ajourné';
};

const rowsFromGrades = (grades) =>
  grades
    .map((grade, i) => ({
      id: grade.id ?? `g-${i}`,
      name: grade.module?.name || grade.module_name || 'Module',
      mark: Number(grade.mark),
      coefficient: Number(grade.coefficient || grade.module?.coefficient || grade.credits || 2),
    }))
    .filter((row) => !Number.isNaN(row.mark));

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? String(value || '—')
    : date.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
};

/**
 * "Attestation & GPA" tab.
 * GPA: weighted average from the student's grades, fully editable as a
 * simulator (marks, coefficients, extra modules) without touching records.
 * Attestation: request form + list via /api/attestations in real
 * mode; demo fallback keeps fictional requests local and labelled.
 */
const AttestationGpa = ({ demo = false, grades = [] }) => {
  const initialRows = useMemo(() => rowsFromGrades(grades), [grades]);
  const [rows, setRows] = useState(initialRows);
  const [requests, setRequests] = useState(() => (demo ? demoRequests : []));
  const [requestsDemo, setRequestsDemo] = useState(demo);
  const [form, setForm] = useState({ type: ATTESTATION_TYPES[0], purpose: '', copies: 1 });
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  // Keep the simulator in sync when real grades arrive after mount
  // (adjusting state during render, per React docs — no effect needed).
  const [syncedRows, setSyncedRows] = useState(initialRows);
  if (syncedRows !== initialRows) {
    setSyncedRows(initialRows);
    setRows(initialRows);
  }

  const fetchRequests = useCallback(async () => {
    try {
      const res = await apiClient.get('/api/attestations');
      const list = res.data?.data ?? res.data ?? [];
      return { list: Array.isArray(list) ? list : list.requests || [], demo: false };
    } catch (err) {
      if (isBackendUnavailable(err) || [404, 501].includes(err.response?.status)) {
        return { list: demoRequests, demo: true };
      }
      return { list: [], demo: false };
    }
  }, []);

  useEffect(() => {
    if (demo) return undefined;
    let cancelled = false;
    fetchRequests().then((result) => {
      if (cancelled) return;
      setRequests(result.list);
      setRequestsDemo(result.demo);
    });
    return () => { cancelled = true; };
  }, [demo, fetchRequests]);

  const { average, gpa, totalCoef, validated } = useMemo(() => {
    const valid = rows.filter((r) => !Number.isNaN(Number(r.mark)) && Number(r.coefficient) > 0);
    const coef = valid.reduce((sum, r) => sum + Number(r.coefficient), 0);
    const avg = coef
      ? valid.reduce((sum, r) => sum + Number(r.mark) * Number(r.coefficient), 0) / coef
      : null;
    return {
      average: avg,
      gpa: avg === null ? null : (avg / 20) * 4,
      totalCoef: coef,
      validated: valid.filter((r) => Number(r.mark) >= 10).length,
    };
  }, [rows]);

  const updateRow = (id, field, value) =>
    setRows((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: value } : row)));

  const addRow = () =>
    setRows((prev) => [...prev, { id: `sim-${Date.now()}`, name: 'Nouveau module', mark: 10, coefficient: 2 }]);

  const submitRequest = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    if (!form.purpose.trim()) {
      setError('Précisez le motif de la demande (ex. : dossier de bourse, candidature…).');
      return;
    }
    setSubmitting(true);
    const payload = { type: form.type, purpose: form.purpose.trim(), copies: Number(form.copies) || 1 };
    let saved = null;
    let localOnly = demo || requestsDemo;
    if (!localOnly) {
      try {
        const res = await apiClient.post('/api/attestations', payload);
        saved = res.data?.data ?? res.data;
      } catch (err) {
        const status = err.response?.status;
        if (isBackendUnavailable(err) || status === 404 || status === 501) {
          localOnly = true;
        } else {
          setError(err.response?.data?.message || 'La demande n’a pas pu être envoyée. Réessayez plus tard.');
          setSubmitting(false);
          return;
        }
      }
    }
    setSubmitting(false);
    const entry = {
      id: saved?.id ?? `req-${Date.now()}`,
      type: saved?.type || payload.type,
      purpose: saved?.purpose || payload.purpose,
      copies: saved?.copies || payload.copies,
      status: saved?.status || 'pending',
      createdAt: saved?.createdAt || saved?.created_at || new Date().toISOString(),
      demo: localOnly,
    };
    setRequests((prev) => [entry, ...prev]);
    if (localOnly) setRequestsDemo(true);
    setForm((prev) => ({ ...prev, purpose: '' }));
    setNotice(
      localOnly
        ? 'Demande ajoutée en mode démo : elle n’a pas été transmise à l’administration.'
        : 'Demande envoyée. Vous serez prévenu quand le document sera prêt à retirer.',
    );
  };

  return (
    <div className="animate-fade-in space-y-6">
      <section className="card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h3 className="flex items-center gap-2 font-display text-xl font-bold text-primary">
              <Calculator size={20} className="text-accent" aria-hidden /> Moyenne & GPA — simulateur
            </h3>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Pré-rempli avec vos notes{demo ? ' (fictives en mode démo)' : ''}. Modifiez notes et
              coefficients pour simuler vos résultats : rien n’est enregistré.
            </p>
          </div>
          <button type="button" onClick={() => setRows(initialRows)} className="btn-ghost !px-3.5 !py-2 text-xs">
            <RotateCcw size={14} aria-hidden /> Réinitialiser
          </button>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-5">
          <div className="lg:col-span-3">
            <div className="overflow-x-auto rounded-2xl border border-primary-900/10">
              <table className="min-w-full border-collapse bg-white text-sm">
                <caption className="sr-only">Simulateur de moyenne pondérée</caption>
                <thead>
                  <tr className="bg-primary text-left text-cream">
                    <th scope="col" className="px-4 py-3 text-xs font-bold uppercase tracking-wider">Module</th>
                    <th scope="col" className="w-28 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider">Note / 20</th>
                    <th scope="col" className="w-28 px-4 py-3 text-center text-xs font-bold uppercase tracking-wider">Coefficient</th>
                    <th scope="col" className="w-12 px-2 py-3"><span className="sr-only">Retirer</span></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-primary-900/5">
                  {rows.map((row) => (
                    <tr key={row.id} className="transition hover:bg-primary-50/70">
                      <td className="px-3 py-2">
                        <input
                          className="input !border-transparent !bg-transparent !px-2 !py-1.5 font-semibold hover:!border-primary-900/15 focus:!bg-white"
                          value={row.name}
                          onChange={(e) => updateRow(row.id, 'name', e.target.value)}
                          aria-label="Nom du module"
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number" min="0" max="20" step="0.25"
                          className={`input !px-2 !py-1.5 text-center font-bold ${Number(row.mark) >= 10 ? '!text-primary-700' : '!text-red-700'}`}
                          value={row.mark}
                          onChange={(e) => updateRow(row.id, 'mark', e.target.value)}
                          aria-label={`Note de ${row.name}`}
                        />
                      </td>
                      <td className="px-3 py-2">
                        <input
                          type="number" min="0.5" max="10" step="0.5"
                          className="input !px-2 !py-1.5 text-center"
                          value={row.coefficient}
                          onChange={(e) => updateRow(row.id, 'coefficient', e.target.value)}
                          aria-label={`Coefficient de ${row.name}`}
                        />
                      </td>
                      <td className="px-2 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                          className="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-red-700"
                          aria-label={`Retirer ${row.name} de la simulation`}
                        >
                          <Trash2 size={15} aria-hidden />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {rows.length === 0 && (
                    <tr>
                      <td colSpan={4} className="px-4 py-10 text-center text-muted">
                        Aucun module dans la simulation. Ajoutez-en un ci-dessous.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <button type="button" onClick={addRow} className="btn-ghost mt-3 !px-3.5 !py-2 text-xs">
              <Plus size={14} aria-hidden /> Ajouter un module à simuler
            </button>
          </div>

          <div className="lg:col-span-2">
            <div className="rounded-3xl bg-primary px-6 py-6 text-cream">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-cream/60">
                <GraduationCap size={15} aria-hidden /> Moyenne pondérée simulée
              </p>
              <p className="mt-2 font-display text-5xl font-bold">
                {average === null ? '—' : average.toFixed(2)}
                <span className="text-xl text-cream/60"> / 20</span>
              </p>
              <div className="mt-4 h-2.5 overflow-hidden rounded-full bg-cream/15" role="progressbar"
                aria-valuemin={0} aria-valuemax={20} aria-valuenow={average === null ? 0 : Number(average.toFixed(2))}
                aria-label="Moyenne simulée sur 20">
                <div
                  className={`h-full rounded-full transition-[width] duration-300 ${average !== null && average < 10 ? 'bg-accent' : 'bg-cream'}`}
                  style={{ width: `${average === null ? 0 : Math.min(100, (average / 20) * 100)}%` }}
                />
              </div>
              <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-2xl bg-cream/10 px-2 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-cream/60">GPA / 4</dt>
                  <dd className="mt-0.5 font-display text-xl font-bold">{gpa === null ? '—' : gpa.toFixed(2)}</dd>
                </div>
                <div className="rounded-2xl bg-cream/10 px-2 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-cream/60">Mention</dt>
                  <dd className="mt-0.5 font-display text-base font-bold leading-7">{mentionOf(average)}</dd>
                </div>
                <div className="rounded-2xl bg-cream/10 px-2 py-3">
                  <dt className="text-[10px] font-bold uppercase tracking-wider text-cream/60">Validés</dt>
                  <dd className="mt-0.5 font-display text-xl font-bold">{validated}/{rows.length}</dd>
                </div>
              </dl>
              <p className="mt-4 text-xs leading-relaxed text-cream/60">
                GPA indicatif = moyenne pondérée (Σ note × coefficient / {totalCoef || 'Σ coefficients'}) convertie sur 4.
                Seule la moyenne officielle de l’administration fait foi.
              </p>
            </div>
          </div>
        </div>
      </section>

      <div className="grid gap-6 lg:grid-cols-5">
        <section className="card p-6 sm:p-8 lg:col-span-2">
          <h3 className="flex items-center gap-2 font-display text-xl font-bold text-primary">
            <FileBadge size={20} className="text-accent" aria-hidden /> Demander une attestation
          </h3>
          {requestsDemo && (
            <p className="mt-4 flex items-center gap-2 rounded-xl border border-accent/40 bg-accent-soft px-3.5 py-2.5 text-sm text-ink" role="status">
              <FlaskConical size={16} className="shrink-0 text-accent-dark" aria-hidden />
              <span><strong>Mode démo</strong> — les demandes restent locales et fictives.</span>
            </p>
          )}
          <form onSubmit={submitRequest} className="mt-5 space-y-4">
            <div>
              <label htmlFor="attestation-type" className="mb-1.5 block text-sm font-semibold text-ink">
                Type de document
              </label>
              <select
                id="attestation-type" className="input" value={form.type}
                onChange={(e) => setForm((prev) => ({ ...prev, type: e.target.value }))}
              >
                {ATTESTATION_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="attestation-purpose" className="mb-1.5 block text-sm font-semibold text-ink">
                Motif de la demande
              </label>
              <textarea
                id="attestation-purpose" className="input" rows={3} maxLength={300}
                placeholder="Ex. : dossier de bourse, candidature à un stage, démarche administrative…"
                value={form.purpose}
                onChange={(e) => setForm((prev) => ({ ...prev, purpose: e.target.value }))}
              />
            </div>
            <div>
              <label htmlFor="attestation-copies" className="mb-1.5 block text-sm font-semibold text-ink">
                Nombre d’exemplaires
              </label>
              <input
                id="attestation-copies" type="number" min="1" max="5" className="input w-28"
                value={form.copies}
                onChange={(e) => setForm((prev) => ({ ...prev, copies: e.target.value }))}
              />
            </div>
            {error && <p className="rounded-xl bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-700" role="alert">{error}</p>}
            {notice && <p className="rounded-xl bg-primary-50 px-3.5 py-2.5 text-sm font-medium text-primary-700" role="status">{notice}</p>}
            <button type="submit" disabled={submitting} className="btn-accent w-full">
              <Send size={16} aria-hidden /> {submitting ? 'Envoi…' : 'Envoyer la demande'}
            </button>
          </form>
        </section>

        <section className="card p-6 sm:p-8 lg:col-span-3">
          <h3 className="font-display text-xl font-bold text-primary">Mes demandes</h3>
          {requests.length ? (
            <ul className="mt-5 space-y-3">
              {requests.map((request) => {
                const status = statusOf(request.status);
                return (
                  <li key={request.id} className="rounded-2xl border border-primary-900/10 bg-white p-4 shadow-card">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-bold text-ink">{request.type}</p>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${status.classes}`}>
                        {status.label}{request.demo ? ' · démo' : ''}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-muted">{request.purpose || '—'}</p>
                    <p className="mt-2 text-xs text-muted">
                      Demandée le {formatDate(request.createdAt || request.created_at)}
                      {request.copies ? ` · ${request.copies} exemplaire${Number(request.copies) > 1 ? 's' : ''}` : ''}
                    </p>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="mt-4 text-sm italic text-muted">
              Aucune demande pour le moment. Votre première demande apparaîtra ici avec son statut.
            </p>
          )}
        </section>
      </div>
    </div>
  );
};

export default AttestationGpa;
