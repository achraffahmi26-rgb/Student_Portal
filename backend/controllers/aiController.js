const { Grade, Absence, Module, AttestationRequest, Presence } = require('../models');
const { computeAcademicSummary } = require('../utils/academic');
const { getCurrentCourse } = require('../utils/currentCourse');
const { isNonEmptyString } = require('../utils/validation');

// POST /api/ai/virtual-assistant  (student)
// Contextual assistant grounded in the student's real records: grades /
// weighted average / GPA, weak modules (< 10/20), absences, attestation
// requests, validated presences and the current course.
// - With OPENAI_API_KEY set: calls OpenAI (gpt-4o-mini by default,
//   OPENAI_MODEL overrides) and answers with mode: "openai".
// - Without it (or if OpenAI is unreachable): honest rule-based French
//   answer computed locally from the same context, mode: "local".
// The mode is always returned so the UI never presents a local answer
// as if it came from an external AI model.

async function buildContext(student) {
  const [grades, absences, attestations, validatedPresences, course] = await Promise.all([
    Grade.findAll({
      where: { student_id: student.id },
      include: [{ model: Module, as: 'module', attributes: ['id', 'name', 'code', 'coefficient'] }],
      order: [['semester', 'ASC'], ['createdAt', 'ASC']]
    }),
    Absence.findAll({
      where: { student_id: student.id },
      include: [{ model: Module, as: 'module', attributes: ['id', 'name', 'code'] }],
      order: [['date', 'DESC']]
    }),
    AttestationRequest.findAll({
      where: { student_id: student.id },
      order: [['createdAt', 'DESC']],
      limit: 5
    }),
    Presence.count({
      where: { student_id: student.id, status: 'validated', is_demo: false }
    }),
    getCurrentCourse({ query: {}, body: {} }).catch(() => null)
  ]);

  const summary = computeAcademicSummary(grades);
  const unjustified = absences.filter((a) => a.status === 'unjustified');

  return {
    studentName: student.full_name,
    weightedAverage: summary.weightedAverage,
    gpa: summary.gpa,
    gpaScale: summary.gpaScale,
    moduleAverages: summary.moduleAverages.map((m) => ({
      name: m.name, code: m.code, coefficient: m.coefficient, average: m.average
    })),
    weakModules: summary.weakModules.map((m) => ({
      name: m.name, code: m.code, coefficient: m.coefficient, average: m.average
    })),
    totalAbsences: absences.length,
    unjustifiedAbsences: unjustified.length,
    recentAbsences: absences.slice(0, 3).map((a) => ({
      date: a.date,
      module: a.module ? a.module.name : null,
      status: a.status
    })),
    attestations: attestations.map((a) => ({
      type: a.type, status: a.status, createdAt: a.createdAt
    })),
    validatedPresences,
    currentCourse: course && course.current ? {
      module: course.current.module ? course.current.module.name : null,
      room: course.current.room,
      start_time: course.current.start_time,
      end_time: course.current.end_time
    } : null,
    nextCourse: course && course.next ? {
      module: course.next.module ? course.next.module.name : null,
      day: course.next.day,
      start_time: course.next.start_time,
      room: course.next.room
    } : null
  };
}

const fmt = (value) => (value === null || value === undefined
  ? null
  : String(value).replace('.', ','));

function localAnswer(message, ctx) {
  const text = message.toLowerCase()
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const has = (...words) => words.some((word) => text.includes(word));

  const averagePart = ctx.weightedAverage === null
    ? 'Vous n\'avez pas encore de notes enregistrées, donc je ne peux pas calculer votre moyenne ni votre GPA.'
    : `Votre moyenne générale pondérée par les coefficients est de ${fmt(ctx.weightedAverage)}/20, soit un GPA de ${fmt(ctx.gpa)}/4.`;
  const weakPart = ctx.weakModules.length
    ? `Module(s) à retravailler en priorité (moyenne < 10/20) : ${ctx.weakModules.map((m) => `${m.name} (${m.code}, ${fmt(m.average)}/20, coefficient ${fmt(m.coefficient)})`).join(' ; ')}.`
    : (ctx.moduleAverages.length
      ? 'Aucun module n\'est en dessous de 10/20 : continuez sur cette lancée.'
      : '');
  const absencePart = `Vous totalisez ${ctx.totalAbsences} absence(s), dont ${ctx.unjustifiedAbsences} non justifiée(s).`
    + (ctx.unjustifiedAbsences >= 3
      ? ' Attention : les absences non justifiées peuvent avoir des conséquences disciplinaires, pensez à les justifier auprès de l\'administration.'
      : '');

  if (has('attestation', 'certificat', 'scolarite')) {
    if (!ctx.attestations.length) {
      return 'Vous n\'avez aucune demande d\'attestation en cours. Vous pouvez en déposer une depuis la rubrique attestations du portail (type : scolarité, réussite ou inscription) ; l\'administration la traitera ensuite.';
    }
    const list = ctx.attestations
      .map((a) => `attestation de ${a.type} : statut « ${a.status} »`)
      .join(' ; ');
    return `Voici l'état de vos demandes : ${list}. ${ctx.attestations.some((a) => a.status === 'pending')
      ? 'Une demande est encore en attente de traitement par l\'administration.'
      : 'Aucune demande n\'est en attente.'}`;
  }

  if (has('absence', 'absent', 'justifi')) {
    const recent = ctx.recentAbsences.length
      ? ` Dernières absences : ${ctx.recentAbsences.map((a) => `${a.date}${a.module ? ` (${a.module})` : ''} — ${a.status === 'justified' ? 'justifiée' : 'non justifiée'}`).join(' ; ')}.`
      : '';
    return absencePart + recent;
  }

  if (has('presence', 'qr', 'pointage', 'emargement')) {
    const course = ctx.currentCourse
      ? `Un cours est en cours : ${ctx.currentCourse.module || 'module'} en salle ${ctx.currentCourse.room} (${String(ctx.currentCourse.start_time).slice(0, 5)}–${String(ctx.currentCourse.end_time).slice(0, 5)}). Vous pouvez générer votre QR de présence maintenant ; il reste valable 2 minutes.`
      : `Aucun cours n'est en cours actuellement${ctx.nextCourse ? ` ; le prochain est ${ctx.nextCourse.module || 'un cours'} (${ctx.nextCourse.day} à ${String(ctx.nextCourse.start_time).slice(0, 5)}, salle ${ctx.nextCourse.room})` : ''}. La génération de présence n'est possible que pendant un cours (hors mode démo).`;
    return `${course} Présences validées jusqu'ici : ${ctx.validatedPresences}.`;
  }

  if (has('cours', 'emploi du temps', 'planning', 'horaire', 'salle')) {
    if (ctx.currentCourse) {
      return `Vous êtes actuellement en cours de ${ctx.currentCourse.module || 'module'} en salle ${ctx.currentCourse.room} jusqu'à ${String(ctx.currentCourse.end_time).slice(0, 5)}.`;
    }
    return ctx.nextCourse
      ? `Aucun cours en ce moment. Prochain cours : ${ctx.nextCourse.module || 'module'}, ${ctx.nextCourse.day} à ${String(ctx.nextCourse.start_time).slice(0, 5)} en salle ${ctx.nextCourse.room}.`
      : 'Aucun cours n\'est planifié pour le moment.';
  }

  if (has('faible', 'difficulte', 'reviser', 'revision', 'conseil', 'ameliorer', 'progresser', 'travailler')) {
    const lowest = [...ctx.moduleAverages].sort((a, b) => a.average - b.average)[0];
    const focus = ctx.weakModules.length
      ? weakPart
      : (lowest
        ? `Votre module le plus bas est ${lowest.name} (${fmt(lowest.average)}/20) : c'est là qu'un effort rapportera le plus, surtout avec un coefficient de ${fmt(lowest.coefficient)}.`
        : 'Sans notes enregistrées, commencez par les modules à fort coefficient.');
    return `${averagePart} ${focus} Conseil concret : reprenez les contrôles de ce module, refaites les exercices sans regarder la correction, puis demandez un créneau au professeur si un point reste bloquant. ${absencePart}`;
  }

  if (has('note', 'moyenne', 'gpa', 'resultat', 'semestre')) {
    const detail = ctx.moduleAverages.length
      ? ` Détail par module : ${ctx.moduleAverages.map((m) => `${m.name} ${fmt(m.average)}/20 (coef. ${fmt(m.coefficient)})`).join(' ; ')}.`
      : '';
    return `${averagePart}${detail} ${weakPart}`.trim();
  }

  if (has('bonjour', 'salut', 'bonsoir', 'hello')) {
    return `Bonjour ${ctx.studentName} ! ${averagePart} ${weakPart} ${absencePart} Posez-moi une question sur vos notes, vos absences, vos attestations ou votre présence.`.trim();
  }

  return `${averagePart} ${weakPart} ${absencePart} Je peux vous renseigner sur vos notes et votre GPA, vos modules faibles, vos absences, vos demandes d'attestation et la présence par QR code.`.trim();
}

async function openAiAnswer(message, ctx, apiKey) {
  const model = process.env.OPENAI_MODEL || 'gpt-4o-mini';
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model,
        temperature: 0.3,
        messages: [
          {
            role: 'system',
            content: 'Tu es l\'assistant virtuel du portail étudiant. Réponds en français, de façon concise et concrète, uniquement à partir du contexte JSON fourni (notes, moyenne pondérée, GPA /4, modules faibles, absences, attestations, présence, cours actuel). N\'invente aucune donnée absente du contexte ; si une information manque, dis-le.'
          },
          {
            role: 'user',
            content: `Contexte de l'étudiant (JSON) : ${JSON.stringify(ctx)}\n\nQuestion : ${message}`
          }
        ]
      }),
      signal: controller.signal
    });
    if (!response.ok) throw new Error(`OpenAI HTTP ${response.status}`);
    const data = await response.json();
    const answer = data && data.choices && data.choices[0]
      && data.choices[0].message && data.choices[0].message.content;
    if (!isNonEmptyString(answer)) throw new Error('OpenAI returned an empty answer.');
    return { answer: answer.trim(), model };
  } finally {
    clearTimeout(timeout);
  }
}

const virtualAssistant = async (req, res) => {
  try {
    const body = req.body || {};
    const message = body.message || body.question || body.prompt;
    if (!isNonEmptyString(message) || message.trim().length > 1000) {
      return res.status(400).json({
        success: false,
        message: 'message is required (non-empty string, max 1000 chars).'
      });
    }

    const ctx = await buildContext(req.user);
    const apiKey = (process.env.OPENAI_API_KEY || '').trim();

    let answer;
    let mode = 'local';
    let model = null;
    let fallbackReason = null;
    if (apiKey) {
      try {
        const result = await openAiAnswer(message.trim(), ctx, apiKey);
        answer = result.answer;
        model = result.model;
        mode = 'openai';
      } catch (error) {
        // Honest fallback: never present the local answer as OpenAI's,
        // and never leak the key or the provider error body.
        console.error('OpenAI assistant unavailable, using local mode:', error.message);
        fallbackReason = 'openai_unavailable';
        answer = localAnswer(message.trim(), ctx);
      }
    } else {
      answer = localAnswer(message.trim(), ctx);
    }

    return res.json({
      success: true,
      data: {
        answer,
        reply: answer,
        mode,
        model,
        ...(fallbackReason ? { fallbackReason } : {}),
        note: mode === 'openai'
          ? `Réponse générée par OpenAI (${model}) à partir de vos données du portail.`
          : 'Réponse générée localement (mode local, règles basées sur vos données du portail), sans appel à un modèle d\'IA externe.',
        context: {
          weightedAverage: ctx.weightedAverage,
          gpa: ctx.gpa,
          gpaScale: ctx.gpaScale,
          weakModules: ctx.weakModules,
          totalAbsences: ctx.totalAbsences,
          unjustifiedAbsences: ctx.unjustifiedAbsences,
          attestations: ctx.attestations,
          validatedPresences: ctx.validatedPresences,
          currentCourse: ctx.currentCourse
        }
      }
    });
  } catch (error) {
    console.error('Virtual assistant error:', error);
    return res.status(500).json({ success: false, message: 'Server error in virtual assistant.' });
  }
};

module.exports = { virtualAssistant, buildContext, localAnswer };
