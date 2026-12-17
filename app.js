'use strict';
const $=s=>document.querySelector(s), groups=['Costas','Peito','Ombros','Pernas','Bíceps','Tríceps'], days={A:'Costas',B:'Peito e ombros',C:'Pernas',D:'Bíceps e tríceps'}, byId=Object.fromEntries(CATALOG.map(e=>[e.id,e]));
const fmt=n=>Number(n).toLocaleString('pt-BR',{maximumFractionDigits:2}), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>{let d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}, dateNum=d=>Date.parse(d+'T00:00:00Z')/86400000, dateAdd=(d,n)=>new Date((dateNum(d)+n)*86400000).toISOString().slice(0,10), monday=d=>dateAdd(d,-((new Date(d+'T00:00:00Z').getUTCDay()+6)%7)), br=d=>d.split('-').reverse().join('/'), validDate=d=>typeof d==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(dateNum(d))&&dateAdd(d,0)===d;
const fresh = () => newData(monday(today()));
let state = fresh(), db = null, queue = Promise.resolve(), tab = 'train', day = 'A', date = today(), exId = 1;
let dashWeek = 1, dashGroup = 'Costas', dashEx = 1, bodyDate = today(), timerEnd = 0, timerNotified = false;
let storageOK = true, storageBlocked = false, pendingImport = null, importBusy = false, cycleDraft = null, archivedSummary = '';

function status(message, error = false) {
  const label = $('#status');
  if (label.textContent !== message) label.textContent = message;
  label.classList.toggle('error', error);
}
function openDB(){return new Promise((resolve,reject)=>{const r=indexedDB.open('my-training-abcd',1);r.onupgradeneeded=()=>r.result.createObjectStore('data');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);r.onblocked=()=>reject(Error('Banco bloqueado'))})}
function readDB(){return new Promise((resolve,reject)=>{const r=db.transaction('data').objectStore('data').get('state');r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function writeDB(v){return new Promise((resolve,reject)=>{const t=db.transaction('data','readwrite');t.objectStore('data').put(v,'state');t.oncomplete=resolve;t.onerror=()=>reject(t.error);t.onabort=()=>reject(t.error)})}
function persist(snapshot, allowRecovery = false) {
  status('Salvando neste dispositivo…');
  const write = queue.catch(() => {}).then(async () => {
    if (storageBlocked && !allowRecovery) throw Error('Restaure um backup para liberar o armazenamento.');
    if (db) await writeDB(snapshot);
    else localStorage.setItem('my-training-abcd', JSON.stringify(snapshot));
    storageOK = true;
    storageBlocked = false;
    status('Dados salvos neste dispositivo');
  });
  queue = write.catch(() => {
    storageOK = false;
    status('Falha ao salvar. Exporte um backup antes de sair.', true);
  });
  return write;
}

function save() {
  return persist(structuredClone(state)).then(() => true, () => false);
}

function current(create = false) {
  const key = sessionKey();
  if (!state.sessions[key] && create) {
    const cycle = cycleAt(state, date);
    state.sessions[key] = {date, day, cycleId: cycle.id, week: forWeek(date, cycle.start),
      plan: cycle.plan.filter(p => p.day === day).map(p => ({...p, sets: [...p.sets]})),
      finished: false, focus: exId, swaps: {}, exercises: {}};
  }
  return state.sessions[key];
}

function slotPlan(slot, session) {
  const id = session?.swaps[slot.id] ?? slot.id;
  return {...byId[id], ...slot, id, slotId: slot.id,
    increment: state.settings.loadSteps[id] ?? (id === slot.id ? slot.increment : null)};
}

function workoutList(session = current(), dateChoice = date, dayChoice = day) {
  const slots = session?.plan ?? cycleAt(state, dateChoice).plan.filter(p => p.day === dayChoice);
  return slots.map(p => slotPlan(p, session));
}

function workoutWeek(session = current()) {
  return session?.week ?? forWeek(date, cycleAt(state, date).start);
}

function focusWorkout(s) {
  exId = s?.focus && workoutList(s).some(p => p.id === s.focus) ? s.focus : workoutList(s)[0].id;
}

function remember(s) {
  if (!s || s.finished) return;
  s.focus = exId;
  state.resume = sessionKey(s.date, s.day);
}

function openWorkout(s) {
  date = s.date;
  day = s.day;
  focusWorkout(s);
  if (!s.finished) {
    remember(s);
    save();
  }
  show('train');
}

function exercise(s, id, create = false) {
  if (!s) return null;
  if (!s.exercises[id] && create) s.exercises[id] = {sets: [blank(), blank(), blank()], rir: '', note: '', technique: false};
  return s.exercises[id];
}

function entries(filter = () => true) {
  return sessions().filter(filter).flatMap(s => Object.entries(s.exercises).map(([id, record]) => ({
    session: s, plan: workoutList(s).find(p => p.id === Number(id)) ?? {...byId[id], day: s.day},
    record, sets: record.sets.filter(completed),
  }))).filter(e => e.sets.length);
}

function recommendation(p) {
  const hist = entries(s => s.finished && s.date <= date && sessionKey(s.date, s.day) !== sessionKey())
    .filter(e => e.plan.id === p.id).slice(-2);
  const qualifyingLoad = entry => {
    const {session, sets, record, plan} = entry;
    const high = session.week <= 2 ? 4 : session.week <= 6 ? 3 : 2;
    if (plan.hi !== p.hi || !record.technique || record.rir === '' || Number(record.rir) < high - 1 || Number(record.rir) > high
        || sets.length < planned(plan, session.week) || sets.some(s => Number(s.rep) < plan.hi)) return null;
    const kg = Number(sets[0].kg);
    return sets.every(s => Number(s.kg) === kg) ? kg : null;
  };
  const last = hist.length ? qualifyingLoad(hist.at(-1)) : null;
  if (last == null) return {streak: 0};
  const ready = hist.length === 2 && qualifyingLoad(hist[0]) === last;
  const next = ready && p.increment != null ? Math.round((last + p.increment) * 1000) / 1000 : null;
  return {streak: ready ? 2 : 1, base: last, next: next <= 1500 && next > last ? next : null};
}
const week=d=>Math.max(1,Math.floor((dateNum(d)-dateNum(state.settings.start))/7)+1), phase=w=>w<=2?0:w<=6?1:2, planned=(e,w)=>e.sets[phase(w)], rir=w=>w<=2?'3–4':w<=6?'2–3':'1–2', phaseName=w=>w<=2?'Readaptação':w<=6?'Acumulação':w<=12?'Hipertrofia':'Continuidade';
const validSet=s=>s&&s.kg!==''&&s.rep!==''&&Number.isFinite(Number(s.kg))&&Number(s.kg)>=0&&Number(s.kg)<=1500&&Number.isInteger(Number(s.rep))&&Number(s.rep)>0&&Number(s.rep)<=300, completed=s=>!!s?.done&&validSet(s), blank=()=>({kg:'',rep:'',done:false});
function sessionKey(d=date,a=day){return d+'_'+a}


function count(s){return Object.values(s?.exercises||{}).flatMap(e=>e.sets).filter(completed).length}
function sessions(){return Object.values(state.sessions).sort((a,b)=>a.date.localeCompare(b.date)||a.day.localeCompare(b.day))}

const volume=es=>es.reduce((sum,e)=>sum+e.sets.reduce((n,s)=>n+Number(s.kg)*Number(s.rep),0),0), series=es=>es.reduce((n,e)=>n+e.sets.length,0), reps=es=>es.reduce((n,e)=>n+e.sets.reduce((m,s)=>m+Number(s.rep),0),0), maxLoad=es=>es.length?Math.max(...es.flatMap(e=>e.sets.map(s=>Number(s.kg)))):null;
function previous(id){return entries(s=>s.date<date).filter(e=>e.plan.id===id).at(-1)}

function setTheme() {
  const light = state.settings.theme === 'light';
  document.body.classList.toggle('light', light);
  document.documentElement.style.backgroundColor = light ? '#f3f2ec' : '#171a15';
  $('meta[name="theme-color"]').content = light ? '#f3f2ec' : '#171a15';
}
function show(t){tab=t;render();window.scrollTo({top:0,behavior:'instant'})}
function render(){setTheme();document.body.dataset.view=tab;document.querySelectorAll('[data-tab]').forEach(b=>{b.classList.toggle('active',b.dataset.tab===tab);b.setAttribute('aria-current',b.dataset.tab===tab?'page':'false')});$('#main').innerHTML=({train:trainView,history:historyView,dash:dashView,body:bodyView,settings:settingsView}[tab])();}
const cardioTarget=w=>w<=2?[40,60]:w<=6?[60,90]:[90,150];
const cardioMinutes = d => state.cardio[d]?.minutes ?? 0;
const cardioDays = w => Array.from({length: 7}, (_, i) => dateAdd(state.settings.start, (w - 1) * 7 + i));
const cardioTotal = w => cardioDays(w).reduce((n, d) => n + cardioMinutes(d), 0);

function cardioEntryView() {
  const inCycle = date >= state.settings.start;
  const w = week(date), [lo, hi] = cardioTarget(w), v = state.cardio[date];
  const rhythm = v ? pace(v.minutes, v.distance) : '';
  return `<section class="panel stack" id="cardioPanel">
    <div class="flex spread"><div><h2>Caminhada</h2><small>${br(date)} · total do dia</small></div>
      ${v ? `<span class="badge">${fmt(v.minutes)} min</span>` : ''}</div>
    <form id="cardioForm" class="stack">
      <div class="grid2">
        <label>Tempo (min)<input name="minutes" type="number" inputmode="numeric" min="0" max="1440" step="1" required value="${v?.minutes ?? ''}" placeholder="40"></label>
        <label>Distância (km) <small>opcional</small><input name="distance" inputmode="decimal" value="${v?.distance == null ? '' : fmt(v.distance)}" placeholder="3,5"></label>
      </div>
      <div class="grid2">
        <label>Caminhadas no dia<input name="walks" type="number" inputmode="numeric" min="0" max="40" step="1" value="${v ? v.walks ?? '' : 1}" placeholder="—"></label>
        <div class="metric"><small>Ritmo médio</small><b id="walkPace">${rhythm ? rhythm + ' min/km' : '—'}</b></div>
      </div>
      <p class="notice">Some as caminhadas da data em um registro. Para outro cardio, use apenas os minutos e indique zero caminhadas.</p>
      <button class="primary full" type="submit">Salvar cardio do dia</button>
    </form>
    ${v ? '<button class="quiet full small" data-action="cardioDelete">Excluir registro do dia</button>' : ''}
    ${inCycle ? `<small>Semana ${w} · ${fmt(cardioTotal(w))} min · meta ${lo}–${hi} min</small>` : ''}
  </section>`;
}

function cardioDashboard(w) {
  const ds = cardioDays(w), total = cardioTotal(w), [lo, hi] = cardioTarget(w);
  const max = Math.max(1, ...ds.map(cardioMinutes));
  const withDistance = ds.filter(d => state.cardio[d]?.distance != null);
  const walks = ds.map(d => state.cardio[d]?.walks).filter(n => n != null);
  const dates = Object.keys(state.cardio).filter(d => d >= state.settings.start);
  const last = dates.length ? Math.max(...dates.map(week)) : 0;
  const ws = Array.from({length: Math.min(last, 104)}, (_, i) => i + Math.max(1, last - 103));
  return `<section class="panel stack"><h3>Cardio semanal</h3><small>${br(ds[0])} a ${br(ds[6])}</small>
    <div class="grid2">
      ${metric('Minutos registrados', fmt(total) + ' min')}
      ${metric('Distância registrada', withDistance.length ? fmt(withDistance.reduce((sum, d) => sum + state.cardio[d].distance, 0)) + ' km' : '—')}
      ${metric('Caminhadas registradas', walks.length ? fmt(walks.reduce((sum, n) => sum + n, 0)) : '—')}
      ${metric('Meta semanal', lo + '–' + hi + ' min')}
    </div>
    <div class="progress"><i style="width:${Math.min(100, total / lo * 100)}%"></i></div>
    ${ds.map(d => `<div class="barrow"><span>${br(d).slice(0, 5)}</span><div class="bartrack"><i style="width:${cardioMinutes(d) / max * 100}%"></i></div>
      <strong>${owns(state.cardio, d) ? fmt(cardioMinutes(d)) + ' min' : '—'}</strong></div>`).join('')}
    <small>Minutos por semana</small>${chart(ws.map(i => ({x: 'S' + i, y: cardioTotal(i)})), 'min')}
  </section>`;
}
function metric(title,val,foot=''){return `<div class="metric"><small>${title}</small><b>${val}</b>${foot?`<small>${foot}</small>`:''}</div>`}
function progressPanel(p, rec) {
  const suggestion = recommendation(p);
  const editable = !finishedRecord(rec);
  const message = suggestion.streak === 2 ? (suggestion.next != null
    ? `Sugestão de carga · ${fmt(suggestion.next)} kg`
    : 'Dois treinos no topo. Informe o incremento do aparelho.')
    : suggestion.streak === 1 ? '1 de 2 treinos no topo da faixa' : 'Mantenha a carga e busque o topo da faixa';
  return `<div class="progression stack">
    <small>PROGRESSÃO DE CARGA</small><strong>${message}</strong>
    ${suggestion.next != null && editable ? `<button class="primary" data-action="applyProgress">Usar ${fmt(suggestion.next)} kg nas séries</button>` : ''}
    <details ${suggestion.streak === 2 && suggestion.next == null ? 'open' : ''}>
      <summary>Incremento do equipamento</summary>
      <form id="incrementForm" class="inline-form">
        <label>Menor aumento (kg)<input name="step" inputmode="decimal" value="${p.increment == null ? '' : fmt(p.increment)}" placeholder="2,5"></label>
        <button class="quiet" type="submit">Salvar</button>
      </form>
    </details>
  </div>`;
}

function sessionSubstitutes(p, list, s) {
  if (s?.finished || finishedRecord(exercise(s, p.id))) return [];
  const unavailable = new Set(list.flatMap(item => [item.id, item.slotId]));
  for (const [id, record] of Object.entries(s?.exercises ?? {})) {
    if (finishedRecord(record)) unavailable.add(Number(id));
  }
  const options = substitutesFor(p.slotId, unavailable);
  if (p.id !== p.slotId && !finishedRecord(exercise(s, p.slotId))) options.unshift(byId[p.slotId]);
  return options;
}

function swapPanel(p, list, s) {
  const options = sessionSubstitutes(p, list, s);
  if (!options.length) return '';
  return `<details class="swap"><summary>Substituir exercício</summary>
    <form id="swapForm" class="inline-form">
      <label>Alternativa para ${esc(byId[p.slotId].name)}
        <select name="swap" required><option value="">Selecionar</option>${options.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('')}</select>
      </label>
      <button class="quiet" type="submit">Trocar</button>
    </form>
    <small>${esc(exerciseFocus(p.slotId))}</small>
  </details>`;
}

function trainView() {
  const s = current(), list = workoutList(s), p = list.find(item => item.id === exId) ?? list[0];
  const cycle = s ? state.cycles.find(c => c.id === s.cycleId) : cycleAt(state, date);
  const w = workoutWeek(s), e = exercise(s, p.id), n = planned(p, w), last = previous(p.id);
  const total = list.reduce((sum, x) => sum + planned(x, w), 0), done = count(s);
  const sets = e?.sets ?? [blank(), blank(), blank()], index = list.indexOf(p);
  const draft = state.resume ? state.sessions[state.resume] : null;
  const showDraft = draft && !draft.finished && draft !== s;
  const numberOfSets = Math.max(n, sets.reduce((last, x, i) => x.kg !== '' || x.rep !== '' || x.done ? i + 1 : last, 0));
  return `<section class="panel hero stack">
    <div class="hero-content stack">
      <span class="badge">${esc(cycle.name)} · Semana ${w}</span>
      <h2>${days[day]}</h2>
      <div class="flex spread"><span>${phaseName(w)} · RIR ${rir(w)}</span><small>${done} / ${total} séries</small></div>
      <div class="progress" role="progressbar" aria-label="Séries concluídas" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${Math.min(done, total)}"><i style="width:${Math.min(100, done / total * 100)}%"></i></div>
    </div>
  </section>
  ${showDraft ? `<section class="panel flex spread"><div><strong>Treino em andamento</strong><p class="last">Treino ${draft.day} · ${br(draft.date)} · ${count(draft)} séries</p></div>
    <button class="primary" data-open="${state.resume}">Retomar</button></section>` : ''}
  <section class="panel stack workout-selector">
    <div class="flex spread"><label>Data da sessão<input type="date" id="trainDate" value="${date}"></label>
      <button class="quiet" data-action="goCardio">Registrar cardio</button></div>
    <div class="day-grid">${Object.keys(days).map(d => `<button class="tile ${d === day ? 'active' : ''}" data-day="${d}" aria-pressed="${d === day}">
      <strong>${d}</strong><span>${days[d]}</span></button>`).join('')}</div>
  </section>
  <section class="panel stack exercise-panel" id="exercisePanel">
    <div class="flex spread"><span class="badge">${index + 1} de ${list.length} exercícios</span><small>${p.group}</small></div>
    <h2>${esc(p.name)}</h2>
    <small>${esc(exerciseFocus(p.id))}</small>
    <p class="muted">${n} séries · ${p.lo}–${p.hi} reps · ${p.restText} de descanso</p>
    ${p.id !== p.slotId ? `<small>Substitui ${esc(byId[p.slotId].name)}</small>` : ''}
    ${swapPanel(p, list, s)}
    ${last ? `<div class="previous flex spread wrap"><p class="last">Última vez · ${last.sets.map(x => fmt(x.kg) + ' kg × ' + x.rep).join(' · ')}</p>
      <button class="quiet small" data-action="repeat">Repetir valores</button></div>` : ''}
    <div class="sets"><div class="setrow"><small>#</small><small>kg</small><small>reps</small><small>OK</small></div>
    ${sets.slice(0, numberOfSets).map((x, i) => `<div class="setrow ${completed(x) ? 'done' : ''}">
      <span class="n">${i + 1}</span>
      <input aria-label="Carga série ${i + 1}" type="number" inputmode="decimal" min="0" max="1500" step="any" data-field="kg" data-i="${i}" value="${esc(x.kg)}" placeholder="kg">
      <input aria-label="Repetições série ${i + 1}" type="number" inputmode="numeric" min="1" max="300" step="1" data-field="rep" data-i="${i}" value="${esc(x.rep)}" placeholder="reps">
      <button class="check" data-check="${i}" aria-label="${completed(x) ? 'Desmarcar' : 'Concluir'} série ${i + 1}" aria-pressed="${completed(x)}">${completed(x) ? '✓' : '○'}</button>
    </div>`).join('')}</div>
    <div class="grid2"><label>RIR da última série<select id="rir"><option value="">Não informado</option>${Array.from({length: 11}, (_, r) =>
      `<option value="${r}" ${String(e?.rir) === String(r) ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
      <div class="stack"><small>Descanso</small><button class="quiet" data-action="timer">${p.rest} s ▶</button></div></div>
    <label class="check-label"><input type="checkbox" id="technique" ${e?.technique ? 'checked' : ''}> Técnica adequada nas séries de trabalho</label>
    <label>Observações<textarea id="note" rows="2" placeholder="Opcional">${esc(e?.note)}</textarea></label>
    ${p.note ? `<small>${esc(p.note)}</small>` : ''}
    ${progressPanel(p, e)}
    <div class="flex"><button class="quiet" data-action="prev" aria-label="Exercício anterior" ${index === 0 ? 'disabled' : ''}>←</button>
      <button class="primary grow" data-action="next">${index === list.length - 1 ? 'Ver exercícios' : 'Próximo exercício →'}</button></div>
  </section>
  <section class="panel stack" id="exerciseList">
    <div class="flex spread"><h3>Treino ${day}</h3>${s?.finished ? '<span class="badge">Concluído</span>' : ''}</div>
    <div class="exlist">${list.map(x => `<button data-ex="${x.id}" class="${x.id === p.id ? 'selected' : ''}">
      <span>${esc(x.name)}</span><small>${exercise(s, x.id)?.sets.filter(completed).length ?? 0}/${planned(x, w)}</small>
    </button>`).join('')}</div>
    <button class="primary full" data-action="finish" ${!done ? 'disabled' : ''}>${s?.finished ? 'Atualizar sessão concluída' : 'Finalizar sessão'}</button>
  </section>
  ${cardioEntryView()}`;
}
function historyView(){let ss=sessions().filter(s=>count(s)||Object.keys(s.exercises).length).reverse();return `<section class="panel"><h2>Histórico</h2><p class="muted">As séries confirmadas entram nos indicadores, mesmo se a sessão estiver em andamento.</p>${ss.length?ss.map(s=>`<div class="hist"><div class="flex spread"><div><h3>${br(s.date)} · Treino ${s.day}</h3><small>${days[s.day]} · ${count(s)} séries · ${s.finished?'Concluído':'Rascunho'}</small></div><button class="quiet" data-open="${sessionKey(s.date,s.day)}">Abrir</button></div><p class="last">${fmt(volume(entries(x=>x===s)))} kg·rep</p><details><summary class="muted">Ver exercícios</summary>${entries(x=>x===s).map(e=>`<p class="last">${esc(e.plan.name)}: ${e.sets.map(x=>fmt(x.kg)+'×'+x.rep).join(' / ')}</p>`).join('')}</details><button class="quiet danger small" style="margin-top:8px" data-delete="${sessionKey(s.date,s.day)}">Excluir sessão</button></div>`).join(''):'<p class="empty">Nenhum treino registrado ainda.</p>'}</section>`}
function chart(points,unit=''){if(!points.length)return '<p class="empty">Registre dados para visualizar a evolução.</p>';let ys=points.map(p=>p.y),min=Math.min(...ys),max=Math.max(...ys),pad=(max-min)*.15||Math.max(1,Math.abs(max)*.025);min=Math.max(0,min-pad);max+=pad;let w=340,h=164,l=43,r=12,t=12,b=31,x=i=>points.length===1?(w+l-r)/2:l+i*(w-l-r)/(points.length-1),y=v=>t+(max-v)/(max-min)*(h-t-b);let ticks=[min,(min+max)/2,max];return `<svg class="chart" viewBox="0 0 ${w} ${h}" role="img" aria-label="Gráfico de evolução ${esc(unit)}">${ticks.map(v=>`<line class="axis" x1="${l}" y1="${y(v)}" x2="${w-r}" y2="${y(v)}"/><text x="${l-5}" y="${y(v)+3}" text-anchor="end">${fmt(v)}</text>`).join('')}<polyline class="trace" points="${points.map((p,i)=>x(i)+','+y(p.y)).join(' ')}"/>${points.map((p,i)=>`<circle class="dot" cx="${x(i)}" cy="${y(p.y)}" r="3"><title>${esc(p.x)}: ${fmt(p.y)} ${esc(unit)}</title></circle>`).join('')}${points.map((p,i)=>i===0||i===points.length-1||points.length<=5||i%Math.ceil(points.length/4)===0?`<text x="${x(i)}" y="${h-10}" text-anchor="${i===0&&points.length>1?'start':i===points.length-1&&points.length>1?'end':'middle'}">${esc(p.x)}</text>`:'').join('')}</svg><p class="last">${esc(points[0].x)}: ${fmt(points[0].y)} ${unit} · ${esc(points.at(-1).x)}: ${fmt(points.at(-1).y)} ${unit}</p>`}
function dashView(){let w=dashWeek,all=entries(s=>s.cycleId===activeCycle(state).id&&s.date>=state.settings.start),we=all.filter(e=>week(e.session.date)===w),lastW=Math.max(12,week(today()),...all.map(e=>week(e.session.date)),...Object.keys(state.cardio).filter(d=>d>=state.settings.start).map(week)),targets=groups.map(g=>activeCycle(state).plan.filter(p=>byId[p.id].group===g).reduce((a,p)=>a+planned(p,w),0)), actual=groups.map(g=>series(we.filter(e=>e.plan.group===g))),max=Math.max(1,...targets,...actual),total=targets.reduce((a,b)=>a+b,0),countSessions=new Set(we.map(e=>sessionKey(e.session.date,e.session.day))).size,wp=Array.from({length:lastW},(_,i)=>i+1).filter(i=>all.some(e=>week(e.session.date)===i)),ge=all.filter(e=>e.plan.group===dashGroup),ee=all.filter(e=>e.plan.id===dashEx);return `<section class="panel stack"><h2>Evolução do treino</h2><label>Semana<select id="dashWeek">${Array.from({length:lastW},(_,i)=>`<option value="${i+1}" ${i+1===w?'selected':''}>Semana ${i+1}</option>`).join('')}</select></label><div class="grid2">${metric('Sessões com séries',countSessions+' / 4')}${metric('Séries',series(we)+' / '+total)}${metric('Volume (kg·rep)',fmt(volume(we)))}${metric('Adesão ao volume',fmt(100*series(we)/total)+'%')}</div></section>${cardioDashboard(w)}<section class="panel"><h3>Séries por grupo muscular</h3><p class="notice">Barra verde: realizadas · traço azul: planejadas</p>${groups.map((g,i)=>`<div class="barrow"><span>${g}</span><div class="bartrack"><i style="width:${actual[i]/max*100}%"></i><b style="left:calc(${targets[i]/max*100}% - 2px)"></b></div><strong>${actual[i]}/${targets[i]}</strong></div>`).join('')}<p class="notice">Atribuição ao músculo principal; não conta participação secundária.</p></section><section class="panel stack"><h3>Desenvolvimento muscular</h3><label>Grupo<select id="dashGroup">${groups.map(g=>`<option ${g===dashGroup?'selected':''}>${g}</option>`).join('')}</select></label><div class="grid2">${metric('Séries na semana',series(we.filter(e=>e.plan.group===dashGroup)))}${metric('Repetições na semana',reps(we.filter(e=>e.plan.group===dashGroup)))}</div><small>Séries de trabalho por semana</small>${chart(wp.map(i=>({x:'S'+i,y:series(ge.filter(e=>week(e.session.date)===i))})),'séries')}<small>Volume por semana (kg·rep)</small>${chart(wp.map(i=>({x:'S'+i,y:volume(ge.filter(e=>week(e.session.date)===i))})),'kg·rep')}</section><section class="panel stack"><h3>Progressão por exercício</h3><label>Exercício<select id="dashEx">${CATALOG.map(p=>`<option value="${p.id}" ${p.id===dashEx?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><div class="grid2">${metric('Recorde de carga',ee.length?fmt(maxLoad(ee))+' kg':'—')}${metric('Última carga máxima',ee.length?fmt(maxLoad([ee.at(-1)]))+' kg':'—')}</div><small>Carga máxima de cada sessão</small>${chart(ee.map(e=>({x:br(e.session.date).slice(0,5),y:maxLoad([e])})),'kg')}<small>Volume de cada sessão</small>${chart(ee.map(e=>({x:br(e.session.date).slice(0,5),y:volume([e])})),'kg·rep')}<p class="notice">Use padrões de carga consistentes. O volume não mede diretamente hipertrofia.</p></section>`}
function bodyView(){let data=Object.values(state.body).sort((a,b)=>a.date.localeCompare(b.date)),m=state.body[bodyDate]||{},ws=data.filter(x=>x.weight!==''&&Number(x.weight)>0),cs=data.filter(x=>x.waist!==''&&Number(x.waist)>0),weekIds=[...new Set(ws.filter(x=>x.date>=state.settings.start).map(x=>week(x.date)))],averages=weekIds.map(i=>{let a=ws.filter(x=>x.date>=state.settings.start&&week(x.date)===i);return{x:'S'+i,y:a.reduce((n,x)=>n+Number(x.weight),0)/a.length}});return `<section class="panel stack"><h2>Registro corporal</h2><p class="muted">Referência inicial aproximada: 90 kg. A evolução começa com sua primeira pesagem real.</p><form id="bodyForm" class="stack"><label>Data<input id="bodyDate" type="date" value="${bodyDate}" required></label><div class="grid2">${[['weight','Peso (kg)'],['waist','Cintura (cm)'],['hip','Quadril (cm)'],['chest','Peitoral (cm)'],['arm','Braço (cm)']].map(([k,l])=>`<label>${l}<input type="number" inputmode="decimal" name="${k}" min="1" max="500" step="any" value="${esc(m[k])}" placeholder="—"></label>`).join('')}</div><label>Observações<textarea name="note" rows="2">${esc(m.note)}</textarea></label><button class="primary" type="submit">Salvar medidas</button></form></section><section class="panel stack"><h3>Composição corporal · indicadores indiretos</h3><div class="grid2">${metric('Peso atual',ws.length?fmt(ws.at(-1).weight)+' kg':'—')}${metric('Variação desde o início',ws.length?fmt(Number(ws.at(-1).weight)-Number(ws[0].weight))+' kg':'—')}${metric('Cintura atual',cs.length?fmt(cs.at(-1).waist)+' cm':'—')}${metric('Variação da cintura',cs.length?fmt(Number(cs.at(-1).waist)-Number(cs[0].waist))+' cm':'—')}</div><small>Peso médio semanal</small>${chart(averages,'kg')}<small>Circunferência abdominal</small>${chart(cs.map(x=>({x:br(x.date).slice(0,5),y:Number(x.waist)})),'cm')}<p class="notice">Peso estável, cintura reduzindo e desempenho aumentando podem sugerir recomposição favorável, sem confirmar alterações de massa muscular.</p></section><section class="panel"><h3>Pesagens e medidas</h3>${data.length?data.slice().reverse().map(x=>`<div class="entry flex spread"><div><strong>${br(x.date)}</strong><p class="last">${x.weight?fmt(x.weight)+' kg':''} ${x.waist?'· cintura '+fmt(x.waist)+' cm':''}</p></div><div class="flex"><button class="quiet" data-body-open="${x.date}">Editar</button><button class="quiet danger" data-body-delete="${x.date}" aria-label="Excluir medida">×</button></div></div>`).join(''):'<p class="empty">Nenhuma medida registrada.</p>'}</section>`}
function cycleSummary(cycle) {
  const all = sessions().filter(s => s.cycleId === cycle.id && s.finished && count(s));
  const first = cycle.start, end = cycle.end ?? today();
  const rows = Object.values(state.body).filter(x => x.date >= first && x.date <= end).sort((a, b) => a.date.localeCompare(b.date));
  const weights = rows.filter(x => x.weight !== '');
  const recent = weights.filter(x => x.date >= dateAdd(weights.at(-1)?.date ?? first, -6));
  const waist = rows.filter(x => x.waist !== '');
  const history = entries(s => all.includes(s));
  const exerciseIds = [...new Set(history.map(e => e.plan.id))];
  const changes = exerciseIds.map(id => {
    const observations = history.filter(e => e.plan.id === id);
    return {name: byId[id].name, n: observations.length, first: maxLoad([observations[0]]), last: maxLoad([observations.at(-1)])};
  }).filter(x => x.n > 1);
  return `<div class="grid2">
    ${metric('Sessões concluídas', all.length)}
    ${metric('Séries de trabalho', series(history))}
    ${metric('Peso médio recente', recent.length ? fmt(recent.reduce((sum, x) => sum + Number(x.weight), 0) / recent.length) + ' kg' : '—',
      recent.length ? `Últimos 7 dias com referência na última pesagem · ${recent.length} registro(s)` : '')}
    ${metric('Cintura', waist.length ? fmt(waist.at(-1).waist) + ' cm' : '—',
      waist.length > 1 ? 'Primeira medida: ' + fmt(waist[0].waist) + ' cm' : '')}
    </div>
    ${changes.length ? `<details><summary>Evolução da carga por exercício</summary>
      ${changes.map(x => `<div class="entry flex spread"><small>${esc(x.name)}</small><strong>${fmt(x.first)} → ${fmt(x.last)} kg</strong></div>`).join('')}</details>` : ''}`;
}

function cycleSubstitutes(row) {
  const assigned = new Set(cycleDraft.plan.filter(p => p.day === row.day).map(p => p.id));
  return substitutesFor(row.id, assigned);
}

function cycleAddOptions(day) {
  const assigned = new Set(cycleDraft.plan.filter(row => row.day === day).map(row => row.id));
  return CATALOG.filter(exercise => exercise.day === day && !assigned.has(exercise.id));
}

function cycleAddControl(day) {
  const options = cycleAddOptions(day);
  if (!options.length) return '';
  return `<div class="inline-form">
    <label>Incluir no treino ${day}<select id="addSlot${day}">
      <option value="">Selecionar exercício</option>
      ${options.map(item => `<option value="${item.id}">${esc(item.name)}</option>`).join('')}
    </select></label>
    <button class="quiet" type="button" data-add-slot="${day}">Adicionar</button>
  </div>`;
}

function cycleEditor() {
  if (!cycleDraft) return '';
  return `<section class="panel stack" id="cycleEditor"><h3>${cycleDraft.duplicate ? 'Novo ciclo a partir do atual' : 'Editar plano do ciclo'}</h3>
    <form id="cycleForm" class="stack">
      <div class="grid2">
        <label>Nome<input maxlength="60" name="cycleName" required value="${esc(cycleDraft.name)}"></label>
        <label>Início<input type="date" name="cycleStart" required value="${cycleDraft.start}"></label>
      </div>
      ${Object.entries(days).map(([day, title]) => `<details ${day === cycleDraft.openDay ? 'open' : ''}>
        <summary>Treino ${day} · ${title}</summary>
        ${cycleDraft.plan.map((row, index) => ({row, index})).filter(({row}) => row.day === day).map(({row, index}) => `
          <div class="plan-row stack">
            <div class="flex spread">
              <label class="grow">Exercício<select data-plan-field="id" data-plan-index="${index}">
                <option value="${row.id}" selected>${esc(byId[row.id].name)}</option>
                ${cycleSubstitutes(row).map(item => `<option value="${item.id}">${esc(item.name)}</option>`).join('')}
              </select></label>
              <button class="quiet danger" type="button" data-remove-slot="${index}" aria-label="Remover ${esc(byId[row.id].name)}">×</button>
            </div>
            <small>${esc(exerciseFocus(row.id))}</small>
            <div class="grid2">
              <label>Reps mín.<input type="number" min="1" max="300" required value="${row.lo}" data-plan-field="lo" data-plan-index="${index}"></label>
              <label>Reps máx.<input type="number" min="1" max="300" required value="${row.hi}" data-plan-field="hi" data-plan-index="${index}"></label>
            </div>
            <div class="grid3">${['Sem. 1–2', 'Sem. 3–6', 'Sem. 7–12'].map((label, i) =>
              `<label>${label}<input aria-label="Séries ${label}" type="number" min="1" max="3" required value="${row.sets[i]}" data-plan-field="sets" data-plan-index="${index}" data-phase="${i}"></label>`).join('')}</div>
          </div>`).join('')}
        ${cycleAddControl(day)}
      </details>`).join('')}
      <p class="notice">As séries e repetições salvas nas sessões anteriores continuam ligadas ao plano daquela sessão.</p>
      <div class="flex"><button class="quiet" type="button" data-action="cancelCycle">Cancelar</button>
        <button class="primary grow" type="submit">${cycleDraft.duplicate ? 'Encerrar atual e iniciar novo' : 'Salvar plano'}</button></div>
    </form>
  </section>`;
}

function cyclesView() {
  const active = activeCycle(state), archived = state.cycles.slice(0, -1), selected = archived.find(c => c.id === archivedSummary) ?? archived.at(-1);
  return `<section class="panel stack" id="cycles"><div class="flex spread">
    <h2>${esc(active.name)}</h2><span class="badge">Desde ${br(active.start)}</span></div>
    ${cycleSummary(active)}
    <div class="grid2"><button class="quiet" data-action="editCycle">Editar plano</button>
      <button class="primary" data-action="duplicateCycle">Duplicar ciclo</button></div>
    ${selected ? `<details ${archivedSummary ? 'open' : ''}><summary>Ciclos concluídos</summary>
      <label>Ciclo<select id="archivedCycle">${archived.map(c => `<option value="${c.id}" ${c.id === selected.id ? 'selected' : ''}>${esc(c.name)} · ${br(c.start)} a ${br(c.end)}</option>`).join('')}</select></label>
      ${cycleSummary(selected)}</details>` : ''}
  </section>${cycleEditor()}`;
}

function beginCycle(duplicate) {
  const active = activeCycle(state);
  const last = sessions().filter(s => s.cycleId === active.id).at(-1);
  const earliest = dateAdd(last && last.date > active.start ? last.date : active.start, 1);
  cycleDraft = {...structuredClone(active), duplicate, openDay: day};
  if (duplicate) {
    cycleDraft.name = 'Ciclo ' + String(state.cycles.length + 1).padStart(2, '0');
    cycleDraft.start = today() > earliest ? today() : earliest;
  }
  render();
  $('#cycleEditor').scrollIntoView({block: 'start'});
}

function saveCycle() {
  const active = activeCycle(state), start = cycleDraft.start;
  const plan = normalizePlan(cycleDraft.plan);
  if (Object.keys(days).some(d => !plan.some(p => p.day === d))) throw Error('Inclua ao menos um exercício em cada treino.');
  const name = cycleDraft.name.trim();
  if (!name || !validDate(start)) throw Error('Informe o nome e a data de início.');
  if (start > dateAdd(today(), 365)) throw Error('Selecione uma data de início dentro dos próximos 12 meses.');
  if (cycleDraft.duplicate) {
    if (start <= active.start || sessions().some(s => s.cycleId === active.id && s.date >= start)) {
      throw Error('Defina o início após a última sessão registrada no ciclo atual.');
    }
    active.end = dateAdd(start, -1);
    state.cycles.push({id: newId(), name, start, end: null, plan});
  } else {
    const previousCycle = state.cycles.at(-2);
    if (previousCycle && start <= previousCycle.end) throw Error('A data deve ser posterior ao fim do ciclo anterior.');
    const earliest = sessions().find(s => s.cycleId === active.id && s.date >= active.start);
    if (earliest && start > earliest.date) throw Error('A data deve incluir a primeira sessão registrada nesse ciclo.');
    if (previousCycle) previousCycle.end = dateAdd(start, -1);
    active.name = name;
    active.start = start;
    active.plan = plan;
  }
  state.settings.start = activeCycle(state).start;
  dashWeek = week(today());
  cycleDraft = null;
  save();
  render();
  $('#cycles').scrollIntoView({block: 'start'});
}

function importView() {
  if (!pendingImport) return '';
  const {data, name} = pendingImport;
  const {added, skipped} = mergeBackup(state, data);
  const counts = [
    [Object.keys(data.sessions).length, 'sessão', 'sessões'],
    [Object.keys(data.body).length, 'medida', 'medidas'],
    [Object.keys(data.cardio).length, 'dia de cardio', 'dias de cardio'],
  ].map(([count, singular, plural]) => count + ' ' + (count === 1 ? singular : plural));
  return `<div class="progression stack" id="importPreview">
    <strong>${esc(name)}</strong>
    <small>${counts.join(' · ')}</small>
    <small>A mesclagem acrescenta ${added} registros e mantém ${skipped} coincidências do aparelho.</small>
    <button class="primary" data-action="mergeImport">Adicionar ao histórico</button>
    <button class="quiet danger" data-action="replaceImport">Restaurar e substituir histórico</button>
    <button class="quiet" data-action="cancelImport">Cancelar</button>
  </div>`;
}

async function applyImport(replace) {
  if (!pendingImport || importBusy) return;
  if (storageBlocked && !replace) throw Error('Use a restauração para substituir a cópia local que não pôde ser lida.');
  if (replace && !confirm('Substituir os registros, ajustes e ciclos deste aparelho pelo backup selecionado?')) return;
  const result = replace ? {data: pendingImport.data} : mergeBackup(state, pendingImport.data);
  importBusy = true;
  try {
    await persist(result.data, replace);
    state = result.data;
    pendingImport = null;
    cycleDraft = null;
    archivedSummary = '';
    date = today();
    bodyDate = today();
    day = 'A';
    focusWorkout(current());
    dashWeek = week(today());
    stopTimer();
    render();
    status(replace ? 'Backup restaurado neste dispositivo' : `Importação concluída · ${result.added} adicionados · ${result.skipped} já existentes`);
  } finally {
    importBusy = false;
  }
}

function settingsView() {
  return `${cyclesView()}
    <section class="panel stack">
      <h2>Preferências</h2>
      <label>Iniciar cronômetro ao confirmar série
        <select id="autoTimer">
          <option value="yes" ${state.settings.autoTimer ? 'selected' : ''}>Sim</option>
          <option value="no" ${!state.settings.autoTimer ? 'selected' : ''}>Não</option>
        </select>
      </label>
      <button class="quiet" data-action="persist">Solicitar armazenamento persistente</button>
    </section>
    <section class="panel stack">
      <h3>Backup e importação</h3>
      <button class="quiet" data-action="backup">Salvar backup completo (.json)</button>
      <label class="file">Importar backup (.json)<input type="file" id="restore" accept=".json,application/json"></label>
      ${importView()}
      <p class="notice">São aceitos backups do My Training v1.0, v1.1 e v2.</p>
    </section>
    <section class="panel stack">
      <h3>Exportar para o Excel</h3>
      <div class="grid2">
        <label>Data inicial<input id="exportFrom" type="date" value="${state.settings.start}"></label>
        <label>Data final<input id="exportTo" type="date" value="${today()}"></label>
      </div>
      <button class="primary" data-action="csv">Baixar CSV de treino</button>
      <div class="grid2">
        <button class="quiet" data-action="copyAB">Copiar A:B · data e exercício</button>
        <button class="quiet" data-action="copyDK">Copiar D:K · séries, RIR e nota</button>
      </div>
      <div class="grid2">
        <button class="quiet" data-action="bodycsv">Baixar CSV corporal</button>
        <button class="quiet" data-action="copyBody">Copiar A:G · medidas</button>
      </div>
      <button class="quiet" data-action="cardiocsv">Baixar CSV de cardio</button>
      <p class="notice">Na planilha ABCD, cole os blocos nas mesmas linhas. Exercícios novos podem precisar de cadastro na aba Treinos do Excel.</p>
      <textarea id="copyFallback" rows="4" hidden readonly aria-label="Dados para copiar manualmente"></textarea>
    </section>
    <section class="panel">
      <h3>Sobre</h3><p class="notice">My Training 2.0.1 · Armazenamento local · Uso offline após o primeiro carregamento.</p>
    </section>`;
}
function startTimer(seconds){timerEnd=Date.now()+seconds*1000;timerNotified=false;$('#timer').hidden=false;document.body.classList.add('timer-active');tick()}
function stopTimer(){timerEnd=0;$('#timer').hidden=true;document.body.classList.remove('timer-active')}
function tick(){if(!timerEnd)return;let s=Math.max(0,Math.ceil((timerEnd-Date.now())/1000));$('#clock').textContent=s?String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'):'Concluído';if(!s&&!timerNotified){timerNotified=true;try{navigator.vibrate?.(250)}catch{}}}
$('#timerplus').onclick=()=>{timerEnd=Math.max(timerEnd,Date.now())+30000;timerNotified=false;tick()};$('#timerstop').onclick=stopTimer;setInterval(tick,250);document.addEventListener('visibilitychange',tick);
function updateRecord() {
  const s = current(true);
  remember(s);
  return exercise(s, exId, true);
}
const decimal=v=>v===''||v===undefined?'':String(v).replace('.',','), clean=v=>String(v??'').replace(/[\t\r\n]+/g,' ').replace(/^([=+\-@])/,'\'$1');
function range(){let a=$('#exportFrom').value,b=$('#exportTo').value;if(!validDate(a)||!validDate(b)||a>b)throw Error('Selecione um intervalo de datas válido.');return [a,b]}
function trainRows(a,b){return entries(s=>s.date>=a&&s.date<=b).map(e=>[br(e.session.date),clean(e.plan.name),e.plan.day+' • '+days[e.plan.day],...e.record.sets.flatMap(s=>completed(s)?[decimal(s.kg),s.rep]:['','']),e.record.rir,clean(e.record.note)])}
function bodyRows(a,b){return Object.values(state.body).filter(x=>x.date>=a&&x.date<=b).sort((a,b)=>a.date.localeCompare(b.date)).map(x=>[br(x.date),...['weight','waist','hip','chest','arm'].map(k=>decimal(x[k])),clean(x.note)])}
function cardioRows(a,b){return Object.keys(state.cardio).filter(d=>d>=a&&d<=b).sort().map(d=>{const row=state.cardio[d];return [br(d),row.minutes,d>=state.cycles[0].start?forWeek(d,cycleAt(state,d).start):'',decimal(row.distance??''),row.walks??'',pace(row.minutes,row.distance)];});}
function csv(rows){return '\uFEFF'+rows.map(r=>r.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(';')).join('\r\n')}
function download(name,content,type){let a=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type}));a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000)}
async function copyRows(rows){if(!rows.length){alert('Não há registros no intervalo.');return}let t=rows.map(r=>r.join('\t')).join('\n');try{await navigator.clipboard.writeText(t);alert(`${rows.length} linha(s) copiadas.`)}catch{let box=$('#copyFallback');box.hidden=false;box.value=t;box.focus();box.select();alert('Selecione e copie os dados exibidos no campo de exportação.')}}

function chooseExercise(id) {
  exId = Number(id);
  if (current() && !current().finished) {
    remember(current());
    save();
  }
  render();
  $('#exercisePanel').scrollIntoView({block: 'start'});
}

function cardioFormValues(form) {
  const values = new FormData(form);
  const rawDistance = String(values.get('distance') ?? '').trim();
  const rawWalks = values.get('walks');
  return {minutes: values.get('minutes') === '' ? NaN : Number(values.get('minutes')),
    distance: rawDistance === '' ? null : decimalInput(rawDistance),
    walks: rawWalks === '' || rawWalks == null ? null : Number(rawWalks)};
}

function decimalInput(raw) {
  const value = raw.trim();
  return /^\d+(?:[,.]\d+)?$/.test(value) ? Number(value.replace(',', '.')) : NaN;
}

async function exports(action) {
  const [a, z] = range();
  const body = ['bodycsv', 'copyBody'].includes(action);
  const cardio = action === 'cardiocsv';
  const rows = cardio ? cardioRows(a, z) : body ? bodyRows(a, z) : trainRows(a, z);
  if (!rows.length) throw Error('Não há registros no intervalo.');
  if (action === 'copyAB') return copyRows(rows.map(r => r.slice(0, 2)));
  if (action === 'copyDK') return copyRows(rows.map(r => r.slice(3, 11)));
  if (action === 'copyBody') return copyRows(rows);
  const heading = cardio ? ['Data', 'Cardio (min)', 'Semana do ciclo', 'Distância (km)', 'Caminhadas', 'Ritmo (min/km)']
    : body ? ['Data', 'Peso (kg)', 'Cintura (cm)', 'Quadril (cm)', 'Peitoral (cm)', 'Braço (cm)', 'Observações']
    : ['Data', 'Exercício', 'Treino', 'S1 kg', 'S1 reps', 'S2 kg', 'S2 reps', 'S3 kg', 'S3 reps', 'RIR última série', 'Observações'];
  download(`${cardio ? 'cardio' : body ? 'corporal' : 'treino'}-${a}-${z}.csv`, csv([heading, ...rows]), 'text/csv;charset=utf-8');
}

async function workoutAction(action) {
  const list = workoutList(), p = list.find(item => item.id === exId), i = list.indexOf(p);
  switch (action) {
    case 'goCardio':
      $('#cardioPanel').scrollIntoView({block: 'start'});
      break;
    case 'cardioDelete':
      if (confirm('Excluir o cardio registrado nesta data?')) {
        delete state.cardio[date];
        await save();
        render();
      }
      break;
    case 'repeat': {
      const last = previous(exId);
      if (!last) return;
      const record = updateRecord();
      if (finishedRecord(record) && record.sets.some(x => x.kg !== '' || x.rep !== '' || x.done)
          && !confirm('Substituir as séries preenchidas deste exercício?')) return;
      record.sets = last.record.sets.map((set, index) =>
        index < planned(p, workoutWeek()) && completed(set) ? {...set, done: false} : blank());
      record.technique = false;
      record.rir = '';
      await save();
      render();
      break;
    }
    case 'applyProgress': {
      const {next} = recommendation(p);
      if (next == null || finishedRecord(exercise(current(), exId))) return;
      const record = updateRecord();
      record.sets = record.sets.map((set, index) => index < planned(p, workoutWeek()) ? {...set, kg: String(next)} : set);
      await save();
      render();
      break;
    }
    case 'prev':
      if (i > 0) chooseExercise(list[i - 1].id);
      break;
    case 'next':
      if (i < list.length - 1) chooseExercise(list[i + 1].id);
      else $('#exerciseList').scrollIntoView({block: 'start'});
      break;
    case 'timer':
      startTimer(p.rest);
      break;
    case 'finish': {
      const session = current();
      if (!session || !count(session)) return;
      const target = list.reduce((n, item) => n + planned(item, session.week), 0);
      if (count(session) < target && !confirm('Há séries planejadas pendentes. Finalizar mesmo assim?')) return;
      session.finished = true;
      if (state.resume === sessionKey()) state.resume = null;
      const saved = await save();
      stopTimer();
      if (saved) show('history');
      else render();
      break;
    }
  }
}

function editSlot(add, value) {
  const plan = cycleDraft.plan;
  const d = add ? value : plan[Number(value)].day;
  if (add) {
    const selected = Number($(`#addSlot${d}`).value);
    const choice = cycleAddOptions(d).find(exercise => exercise.id === selected);
    if (!choice) throw Error('Selecione o exercício que tu quer incluir no treino.');
    plan.push({id: choice.id, day: d, sets: [...choice.sets], lo: choice.lo, hi: choice.hi, increment: null});
  } else {
    if (plan.filter(row => row.day === d).length === 1) throw Error('Mantenha ao menos um exercício na divisão.');
    plan.splice(Number(value), 1);
  }
  cycleDraft.openDay = d;
  render();
}

document.addEventListener('click', async event => {
  const button = event.target.closest('button');
  if (!button || button.disabled || importBusy) return;
  const data = button.dataset;
  try {
    if (data.tab) return show(data.tab);
    if (button.id === 'theme') {
      state.settings.theme = state.settings.theme === 'dark' ? 'light' : 'dark';
      setTheme();
      return save();
    }
    if (data.day) {
      day = data.day;
      focusWorkout(current());
      return chooseExercise(exId);
    }
    if (data.ex) return chooseExercise(data.ex);
    if (data.check !== undefined) {
      const i = Number(data.check), record = updateRecord(), set = record.sets[i];
      if (!set.done && !validSet(set)) throw Error('Informe uma carga válida e repetições inteiras de 1 a 300.');
      set.done = !set.done;
      save();
      if (set.done && state.settings.autoTimer) startTimer(workoutList().find(p => p.id === exId).rest);
      return render();
    }
    if (data.open && owns(state.sessions, data.open)) return openWorkout(state.sessions[data.open]);
    if (data.delete && confirm('Excluir a sessão e suas séries?')) {
      delete state.sessions[data.delete];
      if (state.resume === data.delete) state.resume = null;
      await save();
      return render();
    }
    if (data.bodyOpen) {
      bodyDate = data.bodyOpen;
      return show('body');
    }
    if (data.bodyDelete && confirm('Excluir a medida?')) {
      delete state.body[data.bodyDelete];
      await save();
      return render();
    }
    if (data.addSlot) return editSlot(true, data.addSlot);
    if (data.removeSlot !== undefined) return editSlot(false, data.removeSlot);
    const action = data.action;
    if (!action) return;
    if (['csv', 'copyAB', 'copyDK', 'bodycsv', 'copyBody', 'cardiocsv'].includes(action)) return await exports(action);
    switch (action) {
      case 'editCycle': return beginCycle(false);
      case 'duplicateCycle': return beginCycle(true);
      case 'cancelCycle': cycleDraft = null; return render();
      case 'cancelImport': pendingImport = null; return render();
      case 'mergeImport': return await applyImport(false);
      case 'replaceImport': return await applyImport(true);
      case 'backup': return download('my-training-backup-' + today() + '.json', JSON.stringify(state, null, 2), 'application/json');
      case 'persist': {
        const result = await navigator.storage?.persist?.();
        return alert(result ? 'Armazenamento persistente autorizado.' : 'O navegador não concedeu armazenamento persistente.');
      }
      default: return await workoutAction(action);
    }
  } catch (e) {
    alert(e.message || 'Não foi possível realizar a ação.');
  }
});

document.addEventListener('input', event => {
  if (importBusy) return;
  const t = event.target;
  if (t.dataset.field && tab === 'train') {
    const record = updateRecord(), set = record.sets[Number(t.dataset.i)];
    set[t.dataset.field] = t.value;
    if (set.done && !validSet(set)) {
      set.done = false;
      const row = t.closest('.setrow');
      row.classList.remove('done');
      const button = row.querySelector('.check');
      button.textContent = '○';
      button.setAttribute('aria-pressed', 'false');
    }
    save();
  } else if (t.id === 'note') {
    updateRecord().note = t.value.slice(0, 3000);
    save();
  } else if (t.form?.id === 'cardioForm') {
    const values = cardioFormValues(t.form);
    const rhythm = pace(values.minutes, values.distance);
    $('#walkPace').textContent = rhythm ? rhythm + ' min/km' : '—';
  } else if (t.form?.id === 'cycleForm') {
    if (t.name === 'cycleName') cycleDraft.name = t.value;
    else if (t.name === 'cycleStart') cycleDraft.start = t.value;
    else if (t.dataset.planField &&
      ['lo', 'hi', 'sets'].includes(t.dataset.planField)) {
      const row = cycleDraft.plan[Number(t.dataset.planIndex)], field = t.dataset.planField;
      if (field === 'sets') row.sets[Number(t.dataset.phase)] = Number(t.value);
      else row[field] = Number(t.value);
    }
  }
});

document.addEventListener('change', async event => {
  if (importBusy) return;
  const t = event.target;
  if (t.dataset.planField === 'id') {
    const row = cycleDraft.plan[Number(t.dataset.planIndex)];
    const selected = Number(t.value);
    if (!cycleSubstitutes(row).some(exercise => exercise.id === selected)) return render();
    row.id = selected;
    row.increment = null;
    cycleDraft.openDay = row.day;
    return render();
  }
  switch (t.id) {
    case 'trainDate':
      if (validDate(t.value)) {
        date = t.value;
        focusWorkout(current());
        render();
      }
      break;
    case 'rir':
      updateRecord().rir = t.value;
      save();
      break;
    case 'technique':
      updateRecord().technique = t.checked;
      save();
      break;
    case 'dashWeek': dashWeek = Number(t.value); render(); break;
    case 'dashGroup': dashGroup = t.value; render(); break;
    case 'dashEx': dashEx = Number(t.value); render(); break;
    case 'bodyDate': if (validDate(t.value)) { bodyDate = t.value; render(); } break;
    case 'autoTimer': state.settings.autoTimer = t.value === 'yes'; save(); break;
    case 'archivedCycle': archivedSummary = t.value; render(); break;
    case 'restore': {
      const file = t.files?.[0];
      if (!file) return;
      pendingImport = null;
      try {
        if (file.size > 15 * 1024 * 1024) throw Error('O arquivo excede 15 MB.');
        const raw = JSON.parse((await file.text()).replace(/^\uFEFF/, ''));
        pendingImport = {name: file.name, data: normalizeBackup(raw)};
      } catch (e) {
        alert('Falha ao ler o backup: ' + e.message);
      }
      render();
      $('#importPreview')?.scrollIntoView({block: 'nearest'});
      break;
    }
  }
});

document.addEventListener('submit', async event => {
  const form = event.target;
  event.preventDefault();
  if (importBusy) return;
  try {
    if (form.id === 'cycleForm') {
      const data = new FormData(form);
      cycleDraft.name = String(data.get('cycleName') ?? '');
      cycleDraft.start = String(data.get('cycleStart') ?? '');
      return saveCycle();
    }
    if (form.id === 'cardioForm') {
      state.cardio[date] = normalizeCardio(cardioFormValues(form), false);
      await save();
      render();
    } else if (form.id === 'incrementForm') {
      const raw = String(new FormData(form).get('step') ?? '').trim();
      if (raw) {
        const step = decimalInput(raw);
        if (!finiteBetween(step, 0.1, 100)) throw Error('Informe o incremento em kg, entre 0,1 e 100.');
        state.settings.loadSteps[exId] = step;
      } else delete state.settings.loadSteps[exId];
      await save();
      render();
    } else if (form.id === 'swapForm') {
      const list = workoutList(), p = list.find(item => item.id === exId);
      const next = Number(new FormData(form).get('swap')), s = current();
      if (!sessionSubstitutes(p, list, s).some(option => option.id === next)) {
        throw Error('Escolha uma alternativa disponível para este exercício antes de lançar as séries.');
      }
      const session = current(true);
      delete session.exercises[exId];
      if (next === p.slotId) delete session.swaps[p.slotId];
      else session.swaps[p.slotId] = next;
      chooseExercise(next);
    } else if (form.id === 'bodyForm') {
      const input = new FormData(form), row = {date: bodyDate};
      for (const key of ['weight', 'waist', 'hip', 'chest', 'arm', 'note']) row[key] = String(input.get(key) ?? '');
      if (!['weight', 'waist', 'hip', 'chest', 'arm'].some(key => row[key] !== '')) throw Error('Preencha ao menos uma medida.');
      row.note = row.note.slice(0, 3000);
      state.body[bodyDate] = row;
      await save();
      render();
    }
  } catch (e) {
    alert(e.message || 'Não foi possível salvar.');
  }
});

async function boot() {
  try {
    try { db = await openDB(); } catch { db = null; }
    const fromDB = db ? await readDB() : null;
    const legacy = !fromDB ? localStorage.getItem('my-training-abcd') : null;
    if (fromDB || legacy) {
      state = normalizeBackup(fromDB ?? JSON.parse(legacy));
      if (db && !fromDB) await writeDB(state);
    }
  } catch (e) {
    storageOK = false;
    storageBlocked = true;
  }
  const draft = state.resume ? state.sessions[state.resume] : null;
  if (draft && !draft.finished) {
    date = draft.date;
    day = draft.day;
    focusWorkout(draft);
  } else focusWorkout(current());
  dashWeek = week(today());
  status(storageOK ? 'Armazenamento local pronto' : 'A cópia local não pôde ser lida. Confira em Ajustes.', !storageOK);
  render();
  if (draft && !draft.finished) $('#exercisePanel').scrollIntoView({block: 'start'});
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('./sw.js', {updateViaCache: 'none'}).catch(() => {
      if (storageOK) status('Armazenamento local pronto · cache offline indisponível');
    });
  }
}

boot();
