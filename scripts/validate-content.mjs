import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const contentDir = join(root, 'content');
const LANGS = ['it', 'en'];
const STEPS = ['story', 'quiz'];
const WEAK_SOURCES = ['wikipedia.org', 'baritoday.it', 'discoverbari.it'];

const args = process.argv.slice(2);
const soloIdx = args.indexOf('--solo');
const solo = soloIdx >= 0 ? args[soloIdx + 1] : null;

const errors = [];
const warnings = [];
const err = (where, msg) => errors.push(`${where}: ${msg}`);
const warn = (where, msg) => warnings.push(`${where}: ${msg}`);

const isText = (v) => typeof v === 'string' && v.trim().length > 0;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

const geofences = [];
const missionIds = new Set();

function readJson(path, where) {
  try {
    return JSON.parse(readFileSync(path, 'utf8').replace(/^\uFEFF/, ''));
  } catch (e) {
    err(where, `file non leggibile o JSON non valido (${e.message})`);
    return null;
  }
}

function distanceMeters(a, b) {
  const R = 6371000;
  const rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

function validateQuiz(quiz, where) {
  if (!Array.isArray(quiz)) { err(where, 'quiz deve essere un elenco'); return; }
  if (quiz.length < 3 || quiz.length > 5) {
    err(where, `servono da 3 a 5 domande (trovate ${quiz.length})`);
  }
  const ids = new Set();
  quiz.forEach((q, i) => {
    const w = `${where}, domanda ${i + 1}`;
    if (!isText(q.id)) err(w, 'id mancante');
    else if (ids.has(q.id)) err(w, `id duplicato "${q.id}"`);
    else ids.add(q.id);
    if (!isText(q.question)) err(w, 'question mancante');
    if (!isText(q.explanation)) err(w, 'explanation mancante');
    if (!Array.isArray(q.options) || q.options.length < 2 || !q.options.every(isText)) {
      err(w, 'options deve avere almeno 2 risposte non vuote');
    } else if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex >= q.options.length) {
      err(w, `correctIndex deve essere un intero tra 0 e ${q.options.length - 1}`);
    }
  });
}

function validatePoi(poi, where, expectedId) {
  if (poi.id !== expectedId) err(where, `id "${poi.id}" diverso da quello in index.json ("${expectedId}")`);
  if (!Number.isInteger(poi.version) || poi.version < 1) err(where, 'version deve essere un intero >= 1');

  const g = poi.geofence;
  if (!g || g.type !== 'circle') {
    err(where, 'geofence.type deve essere "circle"');
  } else {
    const latOk = isNum(g.lat) && g.lat >= -90 && g.lat <= 90;
    const lngOk = isNum(g.lng) && g.lng >= -180 && g.lng <= 180;
    if (!latOk) err(where, 'geofence.lat non valida');
    if (!lngOk) err(where, 'geofence.lng non valida');
    if (!isNum(g.radiusMeters) || g.radiusMeters <= 0) err(where, 'geofence.radiusMeters deve essere > 0');
    if (latOk && lngOk) {
      if (g.lat === 0 && g.lng === 0) {
        err(where, 'coordinate ancora da inserire (lat e lng sono 0)');
      } else {
        if (g.lat < 41.0 || g.lat > 41.3 || g.lng < 16.7 || g.lng > 17.0) {
          warn(where, 'le coordinate sembrano fuori da Bari: controlla l\'ordine (prima lat, poi lng)');
        }
        if (isNum(g.radiusMeters) && g.radiusMeters > 0) {
          geofences.push({ id: poi.id, lat: g.lat, lng: g.lng, radiusMeters: g.radiusMeters });
        }
      }
    }
  }

  if (!poi.source || !isText(poi.source.name) || !/^https?:\/\//.test(poi.source.url ?? '')) {
    err(where, 'source deve avere name e url (che inizia con http:// o https://)');
  } else if (WEAK_SOURCES.some((d) => poi.source.url.includes(d))) {
    warn(where, `fonte non ufficiale (${poi.source.url}): sostituiscila`);
  }

  if (!poi.mission || !isText(poi.mission.id)) {
    err(where, 'mission.id mancante');
  } else {
    if (missionIds.has(poi.mission.id)) err(where, `mission.id duplicato "${poi.mission.id}"`);
    missionIds.add(poi.mission.id);
    if (!Array.isArray(poi.mission.steps) || poi.mission.steps.length === 0 ||
        !poi.mission.steps.every((s) => STEPS.includes(s))) {
      err(where, `mission.steps deve contenere solo: ${STEPS.join(', ')}`);
    }
  }

  for (const lang of LANGS) {
    const t = poi.i18n?.[lang];
    const w = `${where} [${lang}]`;
    if (!t) { err(w, 'lingua mancante'); continue; }
    if (!isText(t.title)) err(w, 'title mancante');
    if (!isText(t.story)) err(w, 'story mancante');
    else if (/da scrivere|to be written/i.test(t.story)) err(w, 'story contiene ancora il testo segnaposto');
    validateQuiz(t.quiz, w);
  }

  const it = poi.i18n?.it?.quiz;
  const en = poi.i18n?.en?.quiz;
  if (Array.isArray(it) && Array.isArray(en)) {
    if (it.length !== en.length) {
      err(where, `numero di domande diverso tra it (${it.length}) e en (${en.length})`);
    } else {
      it.forEach((q, i) => {
        const w = `${where}, domanda ${i + 1}`;
        if (q.id !== en[i].id) err(w, `id diverso tra it ("${q.id}") e en ("${en[i].id}")`);
        if (q.correctIndex !== en[i].correctIndex) err(w, 'correctIndex diverso tra it e en');
        if (q.options?.length !== en[i].options?.length) err(w, 'numero di opzioni diverso tra it e en');
      });
    }
  }

  if (JSON.stringify(poi).includes('DA VERIFICARE')) warn(where, 'contiene "DA VERIFICARE"');
}

function checkEntry(entry) {
  const where = `index.json (${entry?.id ?? '?'})`;
  if (!isText(entry?.id) || !isText(entry?.file)) { err(where, 'servono id e file'); return; }
  const path = join(contentDir, entry.file);
  if (!existsSync(path)) { err(where, `file mancante: content/${entry.file}`); return; }
  const poi = readJson(path, `content/${entry.file}`);
  if (poi) validatePoi(poi, `content/${entry.file}`, entry.id);
}

function validatePrivacy() {
  const w0 = 'content/legal/privacy.json';
  const path = join(contentDir, 'legal', 'privacy.json');
  if (!existsSync(path)) { err(w0, 'file mancante'); return; }
  const p = readJson(path, w0);
  if (!p) return;
  for (const lang of LANGS) {
    const t = p[lang]; const w = `${w0} [${lang}]`;
    if (!t) { err(w, 'lingua mancante'); continue; }
    if (!isText(t.title)) err(w, 'title mancante');
    if (!isText(t.consentLabel)) err(w, 'consentLabel mancante');
    if (!Array.isArray(t.paragraphs) || t.paragraphs.length === 0 || !t.paragraphs.every(isText)) err(w, 'paragraphs non valido');
  }
}

function validateChallenges() {
  const w0 = 'content/challenges.json';
  const path = join(contentDir, 'challenges.json');
  if (!existsSync(path)) { err(w0, 'file mancante'); return; }
  const c = readJson(path, w0);
  if (!c) return;
  if (!Array.isArray(c.challenges) || c.challenges.length === 0) {
    err(w0, 'challenges deve essere un elenco non vuoto');
    return;
  }
  const ids = new Set();
  c.challenges.forEach((ch, i) => {
    const w = `${w0}, sfida ${i + 1}`;
    if (!isText(ch.id)) err(w, 'id mancante');
    else if (ids.has(ch.id)) err(w, `id duplicato "${ch.id}"`);
    else ids.add(ch.id);
    if (!isText(ch.type)) err(w, 'type mancante');
    if (!Number.isInteger(ch.target) || ch.target < 1) err(w, 'target deve essere un intero >= 1');
    if (!Number.isInteger(ch.bonusPoints) || ch.bonusPoints < 1) err(w, 'bonusPoints deve essere un intero >= 1');
    for (const lang of LANGS) {
      const t = ch.i18n?.[lang];
      if (!t || !isText(t.title) || !isText(t.description)) err(w, `testi [${lang}] mancanti`);
      else if (t.description.trim() === '...') err(w, `descrizione [${lang}] ancora segnaposto`);
    }
  });
}

const index = readJson(join(contentDir, 'index.json'), 'content/index.json');
const status = [];

if (index) {
  if (!Array.isArray(index.pois) || index.pois.length === 0) {
    err('content/index.json', 'pois deve essere un elenco non vuoto');
  } else {
    const seen = new Set();
    const listed = new Set();
    let found = false;
    for (const entry of index.pois) {
      if (seen.has(entry?.id)) err(`index.json (${entry.id})`, 'id duplicato');
      seen.add(entry?.id);
      listed.add(entry?.file);
      if (solo && entry?.id !== solo) continue;
      found = true;
      const before = errors.length;
      checkEntry(entry);
      status.push({ id: entry?.id ?? '?', n: errors.length - before });
    }
    if (solo && !found) err('--solo', `luogo "${solo}" non presente in index.json`);

    if (!solo) {
      const poiDir = join(contentDir, 'poi');
      if (existsSync(poiDir)) {
        for (const f of readdirSync(poiDir)) {
          if (f.endsWith('.json') && !listed.has(`poi/${f}`)) warn(`content/poi/${f}`, 'non è elencato in index.json');
        }
      }
      for (let i = 0; i < geofences.length; i++) {
        for (let j = i + 1; j < geofences.length; j++) {
          const a = geofences[i];
          const b = geofences[j];
          const d = distanceMeters(a, b);
          if (d < a.radiusMeters + b.radiusMeters) {
            warn('geofence', `${a.id} e ${b.id} si sovrappongono (distanza ${Math.round(d)} m, raggi ${a.radiusMeters}+${b.radiusMeters} m)`);
          }
        }
      }
    }
  }
}

if (!solo) validatePrivacy();
if (!solo) validateChallenges();

warnings.forEach((w) => console.log(`AVVISO  ${w}`));
errors.forEach((e) => console.log(`ERRORE  ${e}`));
console.log('\nRiepilogo luoghi:');
status.forEach((s) => console.log(`  ${s.n === 0 ? '✔' : '✘'} ${s.id}${s.n ? ` (${s.n} errori)` : ''}`));
const ok = status.filter((s) => s.n === 0).length;
console.log(`\n${ok}/${status.length} luoghi completi · ${errors.length} errori · ${warnings.length} avvisi`);
process.exit(errors.length > 0 ? 1 : 0);