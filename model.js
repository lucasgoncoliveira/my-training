'use strict';

// Os IDs de 101 a 108 já aparecem em backups da v2.0.
const LYING_TRICEPS = {
  ...PLAN.find(exercise => exercise.id === 21),
  id: 106, name: 'Tríceps testa com barra W', note: '',
};
const BASE_CATALOG = [...PLAN, LYING_TRICEPS];
const SUBSTITUTION_PROFILES = [
  [1, 'Dorsais · puxada vertical', [
    [108, 'Puxada frontal com pegada neutra'],
    [109, 'Barra fixa assistida com pegada pronada'],
  ]],
  [2, 'Dorsais e região entre as escápulas · remada horizontal bilateral', [
    [101, 'Remada com apoio no peito', 'Puxe com os dois braços e mantenha os cotovelos próximos ao tronco.'],
    [110, 'Remada sentada na máquina com pegada neutra'],
  ]],
  [3, 'Dorsais e região entre as escápulas · remada unilateral', [
    [111, 'Remada unilateral na polia baixa'],
    [112, 'Remada unilateral na máquina com apoio no peito'],
  ]],
  [4, 'Dorsais · extensão do ombro com cotovelos quase fixos', [
    [113, 'Pullover na máquina'],
    [114, 'Pulldown de braços estendidos com elástico'],
  ]],
  [5, 'Deltoide posterior e região entre as escápulas', [
    [115, 'Face pull com elástico'],
    [116, 'Crucifixo inverso na máquina'],
    [117, 'Crucifixo inverso com halteres no banco inclinado'],
  ]],
  [6, 'Peitoral · supino horizontal', [
    [102, 'Supino reto com halteres'],
    [118, 'Supino reto no Smith'],
  ]],
  [7, 'Porção superior do peitoral · supino inclinado', [
    [119, 'Supino inclinado na máquina'],
    [120, 'Supino inclinado no Smith'],
  ]],
  [8, 'Peitoral · crucifixo horizontal', [
    [121, 'Crucifixo na polia à altura do peito'],
    [122, 'Crucifixo com halteres no banco reto'],
  ]],
  [9, 'Deltoide anterior · desenvolvimento acima da cabeça', [
    [123, 'Desenvolvimento sentado com halteres'],
    [124, 'Desenvolvimento sentado no Smith'],
  ]],
  [10, 'Deltoide lateral · elevação lateral', [
    [103, 'Elevação lateral na polia'],
    [125, 'Elevação lateral na máquina'],
  ]],
  [11, 'Quadríceps e glúteos · press com apoio do tronco', [
    [126, 'Leg press horizontal'],
    [127, 'Agachamento hack na máquina'],
  ]],
  [12, 'Quadríceps e glúteos · agachamento com ênfase no joelho', [
    [128, 'Agachamento frontal com dois halteres'],
    [129, 'Agachamento no Smith'],
  ]],
  [13, 'Quadríceps · extensão isolada do joelho', [
    [130, 'Extensão unilateral de joelho na polia, sentado'],
    [131, 'Extensão de joelho com elástico, sentado'],
  ]],
  [14, 'Posteriores da coxa · flexão do joelho', [
    [104, 'Cadeira flexora'],
    [132, 'Flexão unilateral de joelho na polia, em pé'],
  ]],
  [15, 'Posteriores da coxa e glúteos · extensão de quadril com joelhos semiflexionados', [
    [133, 'Levantamento romeno com barra'],
    [134, 'Levantamento romeno na polia baixa'],
  ]],
  [16, 'Panturrilha · ênfase no gastrocnêmio com joelhos quase estendidos', [
    [107, 'Panturrilha no leg press', 'Mantenha os joelhos quase estendidos durante o movimento.'],
    [135, 'Panturrilha unilateral em pé com halter'],
  ]],
  [17, 'Bíceps · rosca bilateral com pegada supinada ou semissupinada', [
    [105, 'Rosca na polia', 'Use uma barra e mantenha as palmas para cima durante a flexão.'],
    [136, 'Rosca direta com barra reta'],
  ]],
  [18, 'Bíceps · rosca unilateral com supinação', [
    [137, 'Rosca unilateral supinada na polia'],
    [138, 'Rosca concentrada com halter'],
  ]],
  [19, 'Braquial e braquiorradial · rosca com pegada neutra', [
    [139, 'Rosca martelo com corda na polia'],
    [140, 'Rosca martelo cruzada com halteres'],
  ]],
  [20, 'Tríceps · extensão bilateral com cotovelos junto ao tronco', [
    [141, 'Tríceps na polia com barra reta'],
    [142, 'Tríceps com elástico e cotovelos junto ao tronco'],
  ]],
  [21, 'Cabeça longa do tríceps · extensão acima da cabeça', [
    [143, 'Tríceps acima da cabeça com halter'],
    [144, 'Tríceps acima da cabeça com elástico'],
  ]],
  [22, 'Tríceps · extensão unilateral com o braço junto ao tronco', [
    [145, 'Tríceps unilateral com elástico e cotovelo junto ao tronco'],
    [146, 'Tríceps unilateral na polia com pegada reversa'],
  ]],
  [106, 'Tríceps · extensão deitado com o braço elevado', [
    [147, 'Tríceps testa com halteres'],
    [148, 'Tríceps testa na polia com banco reto'],
  ]],
];
const ALTERNATIVES = SUBSTITUTION_PROFILES.flatMap(([originalId, , alternatives]) => {
  const original = BASE_CATALOG.find(exercise => exercise.id === originalId);
  return alternatives.map(([id, name, note = '']) => ({...original, id, name, note}));
});
const CATALOG = [...BASE_CATALOG, ...ALTERNATIVES];
const REPLACEMENTS = new Map();
for (const [originalId, focus, alternatives] of SUBSTITUTION_PROFILES) {
  const ids = [originalId, ...alternatives.map(([id]) => id)];
  for (const id of ids) REPLACEMENTS.set(id, {focus, ids: ids.filter(other => other !== id)});
}
const exerciseFocus = id => REPLACEMENTS.get(id).focus;
function substitutesFor(id, excluded) {
  return REPLACEMENTS.get(id).ids.filter(other => !excluded.has(other)).map(other => byId[other]);
}

const recordObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const owns = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
const finiteBetween = (value, low, high) => typeof value === 'number' && Number.isFinite(value) && value >= low && value <= high;
const integerBetween = (value, low, high) => Number.isInteger(value) && finiteBetween(value, low, high);
const newId = () => globalThis.crypto?.randomUUID?.() || Date.now().toString(36) + '-' + Math.random().toString(36).slice(2);
const forWeek = (date, start) => Math.max(1, Math.floor((dateNum(date) - dateNum(start)) / 7) + 1);
const finishedRecord = record => !!record && (record.sets.some(s => s.done || s.kg !== '' || s.rep !== '') || record.rir !== '' || record.note !== '' || record.technique);
const defaultPlan = () => PLAN.map(p => ({
  id: p.id, day: p.day, sets: [...p.sets], lo: p.lo, hi: p.hi, increment: null,
}));
const firstCycle = start => ({id: 'base', name: 'Ciclo 01', start, end: null, plan: defaultPlan()});
const newData = start => ({version: 2, settings: {start, theme: 'light', autoTimer: true, loadSteps: {}}, cycles: [firstCycle(start)],
  sessions: {}, body: {}, cardio: {}, resume: null});
const activeCycle = data => data.cycles.at(-1);
const cycleAt = (data, date) => data.cycles.find(c => date >= c.start && (!c.end || date <= c.end))
  || (date < data.cycles[0].start ? data.cycles[0] : activeCycle(data));

function normalizePlan(rows) {
  if (!Array.isArray(rows) || !rows.length || rows.length > 40) throw Error('Plano de exercícios inválido.');
  const keys = new Set();
  return rows.map(row => {
    const key = row?.day + ':' + row?.id;
    if (!owns(byId, row?.id) || !owns(days, row?.day) || keys.has(key)
        || !Array.isArray(row.sets) || row.sets.length !== 3 || !row.sets.every(n => integerBetween(n, 1, 3))
        || !integerBetween(row.lo, 1, 300) || !integerBetween(row.hi, row.lo, 300)
        || (row.increment != null && !finiteBetween(row.increment, 0.1, 100))) throw Error('Parâmetros do exercício inválidos.');
    keys.add(key);
    return {id: Number(row.id), day: row.day, sets: [...row.sets], lo: row.lo, hi: row.hi, increment: row.increment ?? null};
  });
}

function normalizeCycles(value) {
  if (!Array.isArray(value) || !value.length || value.length > 300) throw Error('Ciclos inválidos.');
  const ids = new Set();
  return value.map((c, i) => {
    if (!recordObject(c) || typeof c.id !== 'string' || !/^[a-z0-9-]{1,80}$/i.test(c.id) || ids.has(c.id)
        || !validDate(c.start) || (i > 0 && (!value[i - 1].end || value[i - 1].end >= c.start))
        || (c.end != null && (!validDate(c.end) || c.end < c.start)) || (i === value.length - 1 && c.end != null)
        || typeof c.name !== 'string' || !c.name.trim()) throw Error('Datas ou dados de ciclo inválidos.');
    ids.add(c.id);
    const plan = normalizePlan(c.plan);
    if (Object.keys(days).some(day => !plan.some(row => row.day === day))) throw Error('Cada divisão precisa de um exercício.');
    return {id: c.id, name: c.name.trim().slice(0, 60), start: c.start, end: c.end ?? null, plan};
  });
}

function normalizeWorkout(s, legacy, data) {
  if (!validDate(s?.date) || !owns(days, s.day) || !recordObject(s.exercises)) throw Error('Sessão inválida.');
  const cycle = legacy ? cycleAt(data, s.date) : data.cycles.find(c => c.id === s.cycleId);
  if (!cycle) throw Error('Ciclo da sessão ausente.');
  const plan = legacy ? cycle.plan.filter(p => p.day === s.day) : normalizePlan(s.plan);
  if (plan.some(p => p.day !== s.day)) throw Error('Plano incompatível com a divisão da sessão.');
  const out = {date: s.date, day: s.day, finished: !!s.finished, cycleId: cycle.id, plan, swaps: {}, exercises: {}};
  const used = new Set(plan.map(p => p.id));
  if (!legacy && !recordObject(s.swaps)) throw Error('Substituições inválidas.');
  // A v2.0 permitia trocas pelo grupo muscular. Preserve sessões já gravadas.
  for (const [slot, id] of Object.entries(legacy ? {} : s.swaps)) {
    const base = plan.find(p => p.id === Number(slot));
    if (!base || !owns(byId, id) || used.has(Number(id)) || byId[id].group !== byId[base.id].group) throw Error('Substituição inválida.');
    used.add(Number(id));
    out.swaps[slot] = Number(id);
  }
  for (const [id, e] of Object.entries(s.exercises)) {
    if (!used.has(Number(id)) || !Array.isArray(e?.sets) || e.sets.length !== 3) throw Error('Exercício inválido.');
    const sets = e.sets.map(t => {
      if (!recordObject(t)) throw Error('Série inválida.');
      const set = {kg: String(t.kg ?? ''), rep: String(t.rep ?? ''), done: !!t.done};
      if ((set.done && !validSet(set)) || set.kg.length > 16 || set.rep.length > 16) throw Error('Série inválida.');
      return set;
    });
    const rir = String(e.rir ?? '');
    if (rir !== '' && !/^(10|[0-9])$/.test(rir)) throw Error('RIR inválido.');
    out.exercises[id] = {sets, rir, note: String(e.note ?? '').slice(0, 3000), technique: !legacy && e.technique === true};
  }
  const storedWeek = legacy ? forWeek(s.date, cycle.start) : s.week;
  if (!integerBetween(storedWeek, 1, 550000)) throw Error('Semana da sessão inválida.');
  out.week = storedWeek;
  out.focus = !legacy && plan.some(p => (out.swaps[p.id] ?? p.id) === Number(s.focus)) ? Number(s.focus) : null;
  return out;
}

function pace(minutes, km) {
  if (!(minutes > 0 && km > 0)) return '';
  const sec = Math.round(minutes * 60 / km);
  return Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
}

function normalizeCardio(value, legacy) {
  if (legacy) value = {minutes: value, distance: null, walks: null};
  if (!recordObject(value) || !integerBetween(value.minutes, 0, 1440)
      || (value.distance != null && !finiteBetween(value.distance, 0.01, 150))
      || (value.walks != null && !integerBetween(value.walks, 0, 40))
      || (value.distance != null && (!value.minutes || value.walks === 0))
      || (!value.minutes && value.walks > 0)) throw Error('Registro de cardio inválido.');
  return {minutes: value.minutes, distance: value.distance ?? null, walks: value.walks ?? null};
}

function normalizeBackup(value) {
  const legacy = value?.version === 1;
  if ((!legacy && value?.version !== 2) || !validDate(value.settings?.start)
      || !recordObject(value.sessions) || !recordObject(value.body)) throw Error('Selecione um backup JSON do My Training.');
  const out = newData(value.settings.start);
  if (!legacy) out.cycles = normalizeCycles(value.cycles);
  out.settings = {start: activeCycle(out).start, theme: value.settings.theme === 'light' ? 'light' : 'dark',
    autoTimer: value.settings.autoTimer !== false, loadSteps: {}};
  if (!legacy && value.settings.loadSteps !== undefined) {
    if (!recordObject(value.settings.loadSteps)) throw Error('Incrementos inválidos.');
    for (const [id, step] of Object.entries(value.settings.loadSteps)) {
      if (!owns(byId, id) || !finiteBetween(step, 0.1, 100)) throw Error('Incremento de carga inválido.');
      out.settings.loadSteps[id] = step;
    }
  }
  for (const row of Object.values(value.sessions)) {
    const s = normalizeWorkout(row, legacy, out);
    const key = sessionKey(s.date, s.day);
    if (owns(out.sessions, key)) throw Error('Há sessões duplicadas no arquivo.');
    out.sessions[key] = s;
  }
  for (const row of Object.values(value.body)) {
    if (!validDate(row?.date) || owns(out.body, row.date)) throw Error('Data de medida inválida ou duplicada.');
    const measure = {date: row.date, note: String(row.note ?? '').slice(0, 3000)};
    for (const key of ['weight', 'waist', 'hip', 'chest', 'arm']) {
      const val = row[key] ?? '';
      if (val !== '' && !finiteBetween(Number(val), 0.000001, 500)) throw Error('Medida corporal inválida.');
      measure[key] = String(val);
    }
    out.body[row.date] = measure;
  }
  if (value.cardio !== undefined) {
    if (!recordObject(value.cardio)) throw Error('Cardio inválido.');
    for (const [date, row] of Object.entries(value.cardio)) {
      if (!validDate(date)) throw Error('Data de cardio inválida.');
      out.cardio[date] = normalizeCardio(row, legacy);
    }
  }
  if (!legacy && typeof value.resume === 'string' && owns(out.sessions, value.resume)
      && !out.sessions[value.resume].finished) out.resume = value.resume;
  if (legacy) {
    const drafts = Object.keys(out.sessions).filter(key => !out.sessions[key].finished).sort();
    out.resume = drafts.at(-1) ?? null;
    if (out.resume) {
      const draft = out.sessions[out.resume];
      const touched = Object.keys(draft.exercises).filter(id => finishedRecord(draft.exercises[id]));
      draft.focus = touched.length ? Number(touched.at(-1)) : null;
    }
  }
  return out;
}

function mergeBackup(local, imported) {
  const isEmpty = ['sessions', 'body', 'cardio'].every(key => !Object.keys(local[key]).length)
    && local.cycles.length === 1 && JSON.stringify(local.cycles[0].plan) === JSON.stringify(defaultPlan());
  const data = structuredClone(isEmpty ? imported : local);
  let added = 0;
  let skipped = 0;
  for (const type of ['sessions', 'body', 'cardio']) {
    for (const [key, row] of Object.entries(imported[type])) {
      if (isEmpty) { added++; continue; }
      if (owns(data[type], key)) { skipped++; continue; }
      data[type][key] = type === 'sessions' ? {...row, cycleId: cycleAt(data, row.date).id} : row;
      added++;
    }
  }
  return {data, added, skipped};
}
