// ============================================================
// Score IA : compare un CV à une offre et renvoie une analyse détaillée
// ============================================================
const { OpenAI } = require('openai');

// Modèles essayés dans l'ordre (surchargeable dans .env : SCORE_MODELS="modele1,modele2")
const DEFAULT_MODELS = ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'];

// Modèles refusés par Groq (404 : inexistants ou non accessibles) : on ne les réessaie plus tant que le serveur tourne
const unavailable = new Set();
const MODELS = (process.env.SCORE_MODELS || '').split(',').map((m) => m.trim()).filter(Boolean);
const MODELS_TO_TRY = MODELS.length ? MODELS : DEFAULT_MODELS;

// Pondération du score final (calculé ici, pas par l'IA, pour rester stable)
const WEIGHTS = { skills: 0.55, experience: 0.35, education: 0.1 };

const SYSTEM_PROMPT = `Tu es un recruteur expert. Tu compares un CV à une offre d'emploi.
Évalue le CV sur trois critères, chacun entre 0 et 100 :
- "skills" : compétences techniques et outils demandés par l'offre présents dans le CV
- "experience" : niveau et pertinence de l'expérience par rapport au poste
- "education" : formation et langues demandées (si l'offre n'exige rien de précis, donne 80)
Sois exigeant et réaliste : un CV sans rapport avec le poste doit avoir moins de 30 partout.
Réponds UNIQUEMENT avec un objet JSON de cette forme, sans texte autour :
{"skills":0,"experience":0,"education":0,"summary":"2 phrases maximum","strengths":["..."],"gaps":["..."]}
"strengths" : jusqu'à 3 points forts du candidat pour ce poste. "gaps" : jusqu'à 3 éléments demandés mais absents du CV.
Écris summary, strengths et gaps en français.`;

let client = null;
function getClient() {
  if (!process.env.GROQ_API_KEY) {
    throw new Error("GROQ_API_KEY est vide : renseignez-la dans backend/.env (clé gratuite sur console.groq.com)");
  }
  if (!client) {
    client = new OpenAI({ apiKey: process.env.GROQ_API_KEY, baseURL: 'https://api.groq.com/openai/v1' });
  }
  return client;
}

const clamp = (n) => Math.max(0, Math.min(100, Math.round(Number(n))));

// Extrait et valide le JSON renvoyé par le modèle (même s'il ajoute du texte autour)
function parseAnalysis(content) {
  const match = /\{[\s\S]*\}/.exec(content || '');
  if (!match) throw new Error('Réponse du modèle sans JSON');
  const raw = JSON.parse(match[0]);

  const parts = {};
  for (const key of Object.keys(WEIGHTS)) {
    const value = raw[key] === null || raw[key] === '' ? NaN : Number(raw[key]);
    if (!Number.isFinite(value)) throw new Error(`Champ "${key}" manquant ou invalide`);
    parts[key] = clamp(value);
  }
  const list = (value) => (Array.isArray(value) ? value.map(String).map((s) => s.trim()).filter(Boolean).slice(0, 3) : []);

  const score = clamp(Object.entries(WEIGHTS).reduce((sum, [key, weight]) => sum + parts[key] * weight, 0));
  return {
    score,
    ...parts,
    summary: String(raw.summary || '').trim().slice(0, 400),
    strengths: list(raw.strengths),
    gaps: list(raw.gaps),
  };
}

async function analyzeCv({ jobTitle, jobDescription, cvText }) {
  const groq = getClient();
  const userPrompt =
    `OFFRE : ${jobTitle}\n${jobDescription.substring(0, 4000)}\n\n` +
    `CV :\n${cvText.substring(0, 10000)}`;

  const request = (model, withJsonMode) =>
    groq.chat.completions.create({
      model,
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.1,
      max_tokens: 1500, // large : les modèles "reasoning" consomment des tokens pour réfléchir
      ...(withJsonMode ? { response_format: { type: 'json_object' } } : {}),
      ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
    });

  let lastError = null;
  for (const model of MODELS_TO_TRY) {
    if (unavailable.has(model)) continue;
    try {
      let completion;
      try {
        completion = await request(model, true);
      } catch (err) {
        // Mode JSON refusé par ce modèle : on réessaie sans (le JSON est de toute façon extrait du texte)
        if (err.status === 400) completion = await request(model, false);
        else throw err;
      }
      return { ...parseAnalysis(completion.choices[0]?.message?.content), model };
    } catch (err) {
      lastError = err;
      if (err.status === 404) {
        unavailable.add(model);
        console.warn(`[Score IA] Modèle "${model}" indisponible sur votre compte Groq : ignoré jusqu'au prochain redémarrage.`);
      } else {
        console.warn(`[Score IA] ${model} : ${err.status ? `HTTP ${err.status} - ` : ''}${err.message}`);
      }
      // Clé refusée : inutile d'essayer les autres modèles
      if (err.status === 401) {
        throw new Error('Clé GROQ_API_KEY refusée par Groq (401). Vérifiez-la dans backend/.env');
      }
    }
  }
  throw new Error(`Aucun modèle n'a pu analyser le CV. Dernière erreur : ${lastError?.message || 'inconnue'}`);
}

module.exports = { analyzeCv, parseAnalysis, WEIGHTS, MODELS_TO_TRY };
