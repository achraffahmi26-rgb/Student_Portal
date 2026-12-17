import { Fragment, useEffect, useMemo, useState } from 'react';
import {
  CalendarDays, ChevronLeft, ChevronRight, Clock, LayoutGrid,
  List, MapPin, Printer,
} from 'lucide-react';

const DAYS = [
  { key: 'Monday', label: 'Lundi', aliases: ['monday', 'lundi'] },
  { key: 'Tuesday', label: 'Mardi', aliases: ['tuesday', 'mardi'] },
  { key: 'Wednesday', label: 'Mercredi', aliases: ['wednesday', 'mercredi'] },
  { key: 'Thursday', label: 'Jeudi', aliases: ['thursday', 'jeudi'] },
  { key: 'Friday', label: 'Vendredi', aliases: ['friday', 'vendredi'] },
];
const SLOTS = ['08:30', '10:30', '13:30', '15:30'];
const SLOT_END = { '08:30': '10:20', '10:30': '12:20', '13:30': '15:20', '15:30': '17:20' };

// Backend rows are not guaranteed to be perfectly shaped; normalise instead
// of crashing (the old code called .startsWith on possibly-undefined times).
const normaliseTime = (value) => {
  if (!value) return '';
  const match = String(value).match(/(\d{1,2})[:h](\d{2})/);
  return match ? `${match[1].padStart(2, '0')}:${match[2]}` : '';
};
const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};
const mondayOf = (date) => {
  const monday = new Date(date);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return monday;
};
const addDays = (date, days) => {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
};
const sameDay = (a, b) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const shortDate = (date) =>
  date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

/**
 * Enhanced "Calendrier" tab: week navigation (‹ ›), day/week toggle,
 * current course highlighted live, print / export PDF via window.print().
 * Sessions without a date are treated as the recurring weekly timetable;
 * dated sessions only appear in their own week.
 */
const Calendrier = ({ schedules = [] }) => {
  const [weekOffset, setWeekOffset] = useState(0);
  const [view, setView] = useState('week'); // 'week' | 'day'
  const [now, setNow] = useState(() => new Date());
  const todayIndex = (now.getDay() + 6) % 7; // Mon=0 … Sun=6
  const [dayIndex, setDayIndex] = useState(() => Math.min((new Date().getDay() + 6) % 7, 4));

  // Refresh "now" every minute so the current-course highlight stays true.
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  const monday = useMemo(() => addDays(mondayOf(now), weekOffset * 7), [now, weekOffset]);
  const weekDates = useMemo(() => DAYS.map((_, i) => addDays(monday, i)), [monday]);
  const hasDatedSessions = schedules.some((s) => s.date);

  const sessionFor = (day, slot, date) =>
    schedules.find((s) => {
      if (normaliseTime(s.start_time || s.startTime) !== slot) return false;
      if (s.date) {
        const sessionDate = new Date(s.date);
        return !Number.isNaN(sessionDate.getTime()) && sameDay(sessionDate, date);
      }
      return day.aliases.includes(String(s.day || '').trim().toLowerCase());
    });

  const isCurrent = (date, slot) => {
    if (!sameDay(date, now)) return false;
    const minutes = now.getHours() * 60 + now.getMinutes();
    return minutes >= toMinutes(slot) && minutes < toMinutes(SLOT_END[slot]);
  };

  const sessionCard = (session, current) => (
    <div
      className={`h-full rounded-2xl border p-3 transition hover:-translate-y-0.5 hover:shadow-lift ${
        current
          ? 'border-accent bg-accent-soft shadow-lift ring-2 ring-accent/50'
          : 'border-primary-900/10 bg-white shadow-card'
      }`}
    >
      <p className="text-[13px] font-bold leading-snug text-primary">
        {session.module?.name || session.module_name || 'Séance'}
      </p>
      {current && (
        <span className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" aria-hidden />
          En cours
        </span>
      )}
      {session.room && (
        <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
          <MapPin size={12} aria-hidden /> Salle {session.room}
        </p>
      )}
    </div>
  );

  const emptyCell = (
    <div className="flex h-full min-h-[64px] items-center justify-center rounded-2xl border border-dashed border-primary-900/10 text-[11px] italic text-muted/50">
      Libre
    </div>
  );

  const goToday = () => {
    setWeekOffset(0);
    setDayIndex(Math.min(todayIndex, 4));
  };

  return (
    <section className="card print-area animate-fade-in overflow-hidden">
      {/* Toolbar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center gap-3 border-b border-primary-900/10 px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (view === 'week' ? setWeekOffset((w) => w - 1) : setDayIndex((d) => Math.max(0, d - 1)))}
            disabled={view === 'day' && dayIndex === 0}
            className="btn-ghost !rounded-xl !px-2.5 !py-2 disabled:opacity-40"
            aria-label={view === 'week' ? 'Semaine précédente' : 'Jour précédent'}
          >
            <ChevronLeft size={17} aria-hidden />
          </button>
          <button type="button" onClick={goToday} className="btn-ghost !rounded-xl !px-3.5 !py-2 text-xs">
            Aujourd’hui
          </button>
          <button
            type="button"
            onClick={() => (view === 'week' ? setWeekOffset((w) => w + 1) : setDayIndex((d) => Math.min(4, d + 1)))}
            disabled={view === 'day' && dayIndex === 4}
            className="btn-ghost !rounded-xl !px-2.5 !py-2 disabled:opacity-40"
            aria-label={view === 'week' ? 'Semaine suivante' : 'Jour suivant'}
          >
            <ChevronRight size={17} aria-hidden />
          </button>
        </div>

        <p className="flex items-center gap-2 text-sm font-bold text-primary" aria-live="polite">
          <CalendarDays size={16} className="text-accent" aria-hidden />
          {view === 'week'
            ? `Semaine du ${shortDate(weekDates[0])} au ${weekDates[4].toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}`
            : `${DAYS[dayIndex].label} ${weekDates[dayIndex].toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}`}
          {weekOffset === 0 && view === 'week' && (
            <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              Cette semaine
            </span>
          )}
        </p>

        <div className="ml-auto flex items-center gap-2.5">
          <div className="flex rounded-xl border border-primary-900/15 bg-white p-1" role="group" aria-label="Affichage du calendrier">
            {[
              { id: 'day', label: 'Jour', icon: <List size={14} aria-hidden /> },
              { id: 'week', label: 'Semaine', icon: <LayoutGrid size={14} aria-hidden /> },
            ].map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={view === option.id}
                onClick={() => setView(option.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                  view === option.id ? 'bg-primary text-cream shadow-card' : 'text-muted hover:text-primary'
                }`}
              >
                {option.icon} {option.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => window.print()} className="btn-accent !rounded-xl !px-3.5 !py-2 text-xs">
            <Printer size={15} aria-hidden /> Imprimer / PDF
          </button>
        </div>
      </div>

      {/* Print-only title */}
      <div className="hidden px-6 pt-5 print:block">
        <h2 className="font-display text-xl font-bold text-primary">
          Emploi du temps — semaine du {shortDate(weekDates[0])} au {shortDate(weekDates[4])}
        </h2>
      </div>

      {view === 'week' ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <caption className="sr-only">Emploi du temps hebdomadaire</caption>
            <thead>
              <tr className="bg-primary text-cream">
                <th scope="col" className="w-28 px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider">Heure</th>
                {DAYS.map((day, i) => (
                  <th key={day.key} scope="col" className="px-4 py-3.5 text-left text-xs font-bold uppercase tracking-wider">
                    {day.label} <span className="font-medium normal-case tracking-normal text-cream/60">{shortDate(weekDates[i])}</span>
                    {sameDay(weekDates[i], now) && (
                      <span className="ml-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold normal-case tracking-normal text-white">
                        Aujourd’hui
                      </span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map((slot, slotIndex) => (
                <Fragment key={slot}>
                  {(slotIndex === 0 || slotIndex === 2) && (
                    <tr className={slotIndex === 0 ? 'bg-primary-50' : 'bg-accent-soft'}>
                      <td colSpan={6} className="px-4 py-2 text-center text-xs font-bold uppercase tracking-[0.18em] text-primary">
                        {slotIndex === 0 ? 'Matin · 08:30 – 12:20' : 'Après-midi · 13:30 – 17:20'}
                      </td>
                    </tr>
                  )}
                  <tr className="border-t border-primary-900/5 align-top">
                    <th scope="row" className="bg-cream/60 px-4 py-4 text-left">
                      <span className="flex items-center gap-1.5 font-bold text-primary">
                        <Clock size={14} className="text-accent" aria-hidden />
                        {slot}
                      </span>
                      <span className="mt-0.5 block pl-5 text-xs font-medium text-muted">→ {SLOT_END[slot]}</span>
                    </th>
                    {DAYS.map((day, i) => {
                      const session = sessionFor(day, slot, weekDates[i]);
                      const current = Boolean(session) && isCurrent(weekDates[i], slot);
                      return (
                        <td key={day.key} className={`p-2.5 ${sameDay(weekDates[i], now) ? 'bg-accent-soft/40' : ''}`}>
                          {session ? sessionCard(session, current) : emptyCell}
                        </td>
                      );
                    })}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="p-4 sm:p-6">
          <div className="no-print mb-5 flex flex-wrap gap-2" role="group" aria-label="Choisir un jour">
            {DAYS.map((day, i) => (
              <button
                key={day.key}
                type="button"
                aria-pressed={dayIndex === i}
                onClick={() => setDayIndex(i)}
                className={`rounded-xl px-3.5 py-2 text-sm font-bold transition ${
                  dayIndex === i
                    ? 'bg-primary text-cream shadow-card'
                    : 'border border-primary-900/15 bg-white text-muted hover:text-primary'
                }`}
              >
                {day.label} <span className="font-medium opacity-70">{shortDate(weekDates[i])}</span>
                {sameDay(weekDates[i], now) && <span className="ml-1.5 text-accent">•</span>}
              </button>
            ))}
          </div>
          <ol className="space-y-3">
            {SLOTS.map((slot) => {
              const session = sessionFor(DAYS[dayIndex], slot, weekDates[dayIndex]);
              const current = Boolean(session) && isCurrent(weekDates[dayIndex], slot);
              return (
                <li key={slot} className="flex gap-3 sm:gap-4">
                  <div className="w-20 shrink-0 pt-3 text-right">
                    <p className="flex items-center justify-end gap-1 font-bold text-primary">
                      <Clock size={13} className="text-accent" aria-hidden /> {slot}
                    </p>
                    <p className="text-xs text-muted">→ {SLOT_END[slot]}</p>
                  </div>
                  <div className="min-w-0 flex-1">
                    {session ? sessionCard(session, current) : emptyCell}
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      )}

      {schedules.length === 0 ? (
        <p className="px-6 py-4 text-center text-sm italic text-muted">
          Aucune séance publiée pour le moment.
        </p>
      ) : (
        !hasDatedSessions && weekOffset !== 0 && (
          <p className="no-print px-6 pb-4 text-center text-xs italic text-muted">
            Emploi du temps type : les mêmes séances se répètent chaque semaine.
          </p>
        )
      )}
    </section>
  );
};

export default Calendrier;
