import { useEffect, useMemo, useRef, useState } from 'react';
import { Bot, Eraser, FlaskConical, Send, Sparkles, User } from 'lucide-react';

import apiClient from '../../services/apiClient';

const SUGGESTIONS = [
  'Quelle est ma moyenne ?',
  'Combien d’absences ai-je ?',
  'Quels modules dois-je retravailler ?',
  'Quel est mon prochain cours ?',
  'Comment demander une attestation ?',
  'Comment est calculé mon GPA ?',
];

const moduleName = (row) => row?.module?.name || row?.module_name || row?.name || 'Module';
const fmt = (value) => Number(value).toFixed(2).replace(/\.?0+$/, '');

const DAY_ALIASES = [
  ['monday', 'lundi'], ['tuesday', 'mardi'], ['wednesday', 'mercredi'],
  ['thursday', 'jeudi'], ['friday', 'vendredi'],
];
const DAY_LABELS = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi'];

const nextCourse = (schedules) => {
  const now = new Date();
  const todayIndex = (now.getDay() + 6) % 7; // Mon=0
  const minutesNow = now.getHours() * 60 + now.getMinutes();
  const sessions = schedules
    .map((s) => {
      const day = DAY_ALIASES.findIndex((aliases) =>
        aliases.includes(String(s.day || '').trim().toLowerCase()));
      const match = String(s.start_time || s.startTime || '').match(/(\d{1,2})[:h](\d{2})/);
      if (day < 0 || !match) return null;
      return { ...s, day, start: Number(match[1]) * 60 + Number(match[2]), label: `${match[1].padStart(2, '0')}:${match[2]}` };
    })
    .filter(Boolean);
  for (let offset = 0; offset < 7; offset += 1) {
    const day = (todayIndex + offset) % 7;
    if (day > 4) continue;
    const candidates = sessions
      .filter((s) => s.day === day && (offset > 0 || s.start > minutesNow))
      .sort((a, b) => a.start - b.start);
    if (candidates.length) {
      const s = candidates[0];
      const when = offset === 0 ? 'aujourd’hui' : offset === 1 ? 'demain' : `le ${DAY_LABELS[day]}`;
      return `Votre prochain cours est ${moduleName(s)}, ${when} à ${s.label}${s.room ? `, salle ${s.room}` : ''}.`;
    }
  }
  return 'Je ne trouve aucune séance à venir dans votre emploi du temps.';
};

/** Local contextual answers, used only as the demo fallback. */
const localAnswer = (question, { grades, absences, schedules }) => {
  const q = question.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const marks = grades
    .map((g) => ({ name: moduleName(g), mark: Number(g.mark) }))
    .filter((g) => !Number.isNaN(g.mark));
  const average = marks.length ? marks.reduce((sum, g) => sum + g.mark, 0) / marks.length : null;

  if (/(bonjour|salut|bonsoir|hello)/.test(q)) {
    return 'Bonjour ! Je peux vous renseigner sur vos notes, vos absences, votre emploi du temps, votre GPA et les attestations. Que voulez-vous savoir ?';
  }
  if (/(moyenne|note|resultat|releve)/.test(q)) {
    if (!marks.length) return 'Aucune note n’est encore enregistrée sur votre compte.';
    const best = [...marks].sort((a, b) => b.mark - a.mark)[0];
    const validated = marks.filter((g) => g.mark >= 10).length;
    return `Votre moyenne actuelle est de ${fmt(average)} / 20, avec ${validated}/${marks.length} modules validés. Votre meilleure note est ${fmt(best.mark)} / 20 en ${best.name}. ${average >= 10 ? 'Vous êtes au-dessus du seuil de validation, continuez ainsi !' : 'Attention, vous êtes sous le seuil de 10 : concentrez-vous sur les modules les plus faibles.'}`;
  }
  if (/(absence|assiduite|justif)/.test(q)) {
    const unjustified = absences.filter((a) => a.status !== 'justified');
    if (!absences.length) return 'Vous n’avez aucune absence enregistrée. Bravo pour votre assiduité !';
    const detail = unjustified.length
      ? ` Dont ${unjustified.length} non justifiée${unjustified.length > 1 ? 's' : ''} : ${unjustified.map((a) => moduleName(a)).join(', ')}. Pensez à déposer vos justificatifs auprès de l’administration.`
      : ' Toutes sont justifiées.';
    return `Vous avez ${absences.length} absence${absences.length > 1 ? 's' : ''} au total.${detail}`;
  }
  if (/(retravailler|faible|difficile|reviser|ameliorer|conseil|etudier)/.test(q)) {
    const weak = marks.filter((g) => g.mark < 12).sort((a, b) => a.mark - b.mark);
    if (!marks.length) return 'Sans notes enregistrées, je ne peux pas encore repérer vos modules fragiles.';
    if (!weak.length) return 'Tous vos modules sont à 12 ou plus : aucun module fragile détecté. Maintenez votre rythme de révision.';
    return `Priorité à : ${weak.map((g) => `${g.name} (${fmt(g.mark)}/20)`).join(', ')}. Conseil : refaites les exercices des TD/TP de ces modules, puis testez-vous en conditions d’examen avant le prochain contrôle.`;
  }
  if (/(cours|emploi du temps|planning|horaire|seance|calendrier)/.test(q)) {
    return nextCourse(schedules);
  }
  if (/(attestation|certificat|scolarite|document)/.test(q)) {
    return 'Vous pouvez demander une attestation depuis l’onglet « Attestation & GPA » : choisissez le type de document (scolarité, réussite, inscription…), précisez le motif, puis envoyez la demande. Vous suivrez son statut dans la liste des demandes du même onglet.';
  }
  if (/(gpa)/.test(q)) {
    const gpa = average === null ? null : (average / 20) * 4;
    return `Le GPA est votre moyenne pondérée par les coefficients des modules, convertie sur 4 : GPA = moyenne / 20 × 4.${gpa === null ? '' : ` Avec votre moyenne actuelle, cela donne environ ${gpa.toFixed(2)} / 4.`} Vous pouvez simuler l’effet de vos prochaines notes dans l’onglet « Attestation & GPA ».`;
  }
  if (/(presence|qr|pointer)/.test(q)) {
    return 'Pour pointer votre présence, ouvrez l’onglet « Présence QR » pendant le cours : générez le QR (valable 2 minutes), présentez-le à l’enseignant, puis validez votre présence.';
  }
  if (/(merci)/.test(q)) return 'Avec plaisir ! N’hésitez pas si vous avez une autre question sur votre scolarité.';
  return 'Je peux répondre aux questions sur vos notes et votre moyenne, vos absences, votre prochain cours, votre GPA, les attestations et la présence QR. Essayez par exemple : « Quelle est ma moyenne ? » ou « Combien d’absences ai-je ? ».';
};

const welcomeMessage = {
  id: 'welcome',
  role: 'assistant',
  text: 'Bonjour ! Je suis l’assistant virtuel du portail EMSI. Posez-moi une question sur vos notes, vos absences, votre emploi du temps ou vos démarches.',
};

/**
 * "Assistant IA" tab. Real mode: POST /api/ai/virtual-assistant.
 * Demo mode / endpoint unavailable: local contextual answers computed
 * from the (demo) grades, absences and schedule already on screen,
 * each clearly badged as a local demo answer.
 */
const AssistantIa = ({ demo = false, grades = [], absences = [], schedules = [] }) => {
  const [messages, setMessages] = useState([welcomeMessage]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const scrollRef = useRef(null);
  const context = useMemo(() => ({ grades, absences, schedules }), [grades, absences, schedules]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, typing]);

  const ask = async (rawQuestion) => {
    const question = rawQuestion.trim();
    if (!question || typing) return;
    setInput('');
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: question }]);
    setTyping(true);

    let reply = null;
    let local = demo;
    if (!demo) {
      try {
        const res = await apiClient.post('/api/ai/virtual-assistant', { message: question, question });
        const payload = res.data?.data ?? res.data ?? {};
        reply = payload.reply || payload.answer || payload.response || payload.message || payload.text;
        if (!reply) local = true;
      } catch {
        local = true; // backend down or endpoint not deployed yet
      }
    }
    if (!reply) {
      // Small delay so the typing indicator reads naturally in demo mode.
      await new Promise((resolve) => { setTimeout(resolve, 450); });
      reply = localAnswer(question, context);
    }
    setTyping(false);
    setMessages((prev) => [...prev, { id: `a-${Date.now()}`, role: 'assistant', text: reply, local }]);
  };

  const onSubmit = (event) => {
    event.preventDefault();
    ask(input);
  };

  return (
    <section className="card flex animate-fade-in flex-col overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 border-b border-primary-900/10 bg-primary px-6 py-4 text-cream">
        <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent text-white">
          <Bot size={22} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-lg font-bold leading-tight">Assistant IA</h3>
          <p className="text-xs text-cream/70">
            {demo ? 'Mode démo : réponses locales basées sur les données fictives' : 'Posez vos questions sur votre scolarité'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setMessages([welcomeMessage])}
          className="flex items-center gap-1.5 rounded-xl border border-cream/25 px-3 py-1.5 text-xs font-semibold text-cream transition hover:bg-cream/10"
        >
          <Eraser size={14} aria-hidden /> Effacer
        </button>
      </div>

      <div ref={scrollRef} className="h-[420px] space-y-4 overflow-y-auto bg-cream/50 px-4 py-5 sm:px-6" aria-live="polite">
        {messages.map((message) => (
          <div key={message.id} className={`flex gap-2.5 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}>
            <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
              message.role === 'user' ? 'bg-accent text-white' : 'bg-primary text-cream'
            }`}>
              {message.role === 'user' ? <User size={15} aria-hidden /> : <Bot size={15} aria-hidden />}
            </span>
            <div className={`max-w-[82%] rounded-2xl px-4 py-3 text-sm leading-relaxed shadow-card sm:max-w-[72%] ${
              message.role === 'user'
                ? 'rounded-tr-md bg-primary text-cream'
                : 'rounded-tl-md border border-primary-900/10 bg-white text-ink'
            }`}>
              <p className="whitespace-pre-wrap">{message.text}</p>
              {message.local && (
                <p className="mt-2 flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-accent-dark">
                  <FlaskConical size={12} aria-hidden /> Réponse locale (démo)
                </p>
              )}
            </div>
          </div>
        ))}
        {typing && (
          <div className="flex gap-2.5" role="status" aria-label="L’assistant est en train de répondre">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary text-cream">
              <Bot size={15} aria-hidden />
            </span>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-md border border-primary-900/10 bg-white px-4 py-3.5 shadow-card">
              {[0, 1, 2].map((i) => (
                <span key={i} className="h-2 w-2 animate-bounce rounded-full bg-primary-600" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-primary-900/10 px-4 py-4 sm:px-6">
        <div className="mb-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={typing}
              onClick={() => ask(suggestion)}
              className="flex items-center gap-1.5 rounded-full border border-primary-900/15 bg-white px-3 py-1.5 text-xs font-semibold text-primary transition hover:border-accent hover:text-accent-dark disabled:opacity-50"
            >
              <Sparkles size={12} className="text-accent" aria-hidden /> {suggestion}
            </button>
          ))}
        </div>
        <form onSubmit={onSubmit} className="flex gap-2.5">
          <label htmlFor="assistant-question" className="sr-only">Votre question</label>
          <input
            id="assistant-question"
            className="input flex-1 !rounded-2xl !py-3"
            placeholder="Écrivez votre question en français…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            maxLength={500}
          />
          <button type="submit" disabled={typing || !input.trim()} className="btn-accent shrink-0 !rounded-2xl !px-5">
            <Send size={16} aria-hidden /> <span className="hidden sm:inline">Envoyer</span>
          </button>
        </form>
        <p className="mt-3 text-center text-[11px] text-muted">
          L’assistant peut faire des erreurs : vérifiez les informations importantes auprès de l’administration.
        </p>
      </div>
    </section>
  );
};

export default AssistantIa;
