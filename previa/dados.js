/* A² — dados: cópia no aparelho, fila de envio (uso sem internet) e atualização ao vivo.
   Created by A.F. de Souza. */
(function () {
'use strict';
const TABS = ['contas', 'cartoes', 'categorias', 'recorrentes', 'objetivos', 'obj_mov', 'financiamentos', 'lancamentos', 'faturas_pag', 'investimentos', 'inv_mov', 'projetos', 'proj_itens'];
const NOVAS = ['projetos', 'proj_itens']; // enquanto não existirem no banco, o resto do app funciona igual
const D = { TABS, membros: [], indices: null, cot: {}, cotEm: 0, vivo: false, on: navigator.onLine, pend: 0, ultima: null, erroSync: null, semProjetos: true };
TABS.forEach(t => D[t] = []);
let db, uid, bd, aviso = () => {}, falha = () => {}, canal, enviando = false, puxando = null;

/* ---------- armazenamento no aparelho (IndexedDB) ---------- */
function abrirBD(id) { return new Promise((ok, no) => { const r = indexedDB.open('a2-' + id, 1); r.onupgradeneeded = () => { r.result.createObjectStore('kv'); r.result.createObjectStore('fila', { autoIncrement: true }); }; r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); }); }
const tx = (st, modo, f) => new Promise((ok, no) => { const t = bd.transaction(st, modo), q = f(t.objectStore(st)); t.oncomplete = () => ok(q && q.result); t.onerror = t.onabort = () => no(t.error); });
const kvGet = k => tx('kv', 'readonly', s => s.get(k));
const kvSet = (k, v) => tx('kv', 'readwrite', s => { s.put(v, k); });
const filaLer = () => new Promise((ok, no) => { const out = [], t = bd.transaction('fila'), c = t.objectStore('fila').openCursor(); c.onsuccess = () => { const x = c.result; if (x) { out.push({ k: x.key, ...x.value }); x.continue(); } else ok(out); }; c.onerror = () => no(c.error); });
let tg; const guardar = () => { clearTimeout(tg); tg = setTimeout(guardarJa, 400); };
const guardarJa = () => bd && kvSet('dados', { membros: D.membros, ultima: D.ultima, semProjetos: D.semProjetos, ...Object.fromEntries(TABS.map(t => [t, D[t]])) }).catch(console.error);

/* ---------- aplicar uma mudança na memória ---------- */
function aplicar(op) {
  const l = D[op.t], i = l.findIndex(r => r.id === op.id);
  if (op.o === 'ins') { if (i < 0) l.push({ ...op.r }); }
  else if (op.o === 'upd') { if (i >= 0) l[i] = { ...l[i], ...op.r }; }
  else if (i >= 0) l.splice(i, 1);
  if (op.o === 'del') { // o banco faz o mesmo do lado dele
    if (op.t === 'inv_mov') D.inv_mov = D.inv_mov.filter(m => m.lote_id !== op.id);
    if (op.t === 'investimentos') D.inv_mov = D.inv_mov.filter(m => m.investimento_id !== op.id);
    if (op.t === 'objetivos') { D.obj_mov = D.obj_mov.filter(m => m.objetivo_id !== op.id); D.investimentos.forEach(v => { if (v.objetivo_id === op.id) v.objetivo_id = null; }); }
    if (op.t === 'projetos') { const its = D.proj_itens.filter(i => i.projeto_id === op.id).map(i => i.id); D.proj_itens = D.proj_itens.filter(i => i.projeto_id !== op.id); D.lancamentos.forEach(v => { if (its.includes(v.proj_item_id)) v.proj_item_id = null; }); }
    if (op.t === 'proj_itens') D.lancamentos.forEach(v => { if (v.proj_item_id === op.id) v.proj_item_id = null; });
    if (op.t === 'recorrentes') D.lancamentos.forEach(v => { if (v.recorrente_id === op.id) v.recorrente_id = null; });
    if (op.t === 'financiamentos') D.lancamentos.forEach(v => { if (v.financiamento_id === op.id) v.financiamento_id = null; });
  }
}
// ops: [{t: tabela, o: 'ins'|'upd'|'del', id, r}]; grava no aparelho primeiro e manda para o banco quando houver internet
async function gravar(ops) {
  ops = [].concat(ops); ops.forEach(o => { if (o.o === 'ins') { o.id = o.id || o.r.id || crypto.randomUUID(); o.r = { ...o.r, id: o.id }; } });
  await tx('fila', 'readwrite', s => { ops.forEach(o => s.add({ t: o.t, o: o.o, id: o.id, r: o.r })); });
  ops.forEach(aplicar); D.pend += ops.length; guardar(); aviso('local'); enviar();
}
const semRede = e => !navigator.onLine || /fetch|network|load failed|timeout|abort/i.test(e?.message || '') || (e?.status >= 500);
async function mandar(op) {
  const T = db.from('a2_' + op.t); let r;
  if (op.o === 'ins') r = await T.upsert(op.r, { onConflict: 'id', ignoreDuplicates: true });
  else if (op.o === 'upd') r = await T.update(op.r).eq('id', op.id);
  else r = await T.delete().eq('id', op.id);
  if (r.error) { r.error.status = r.status; throw r.error; }
}
async function enviar() {
  if (enviando || !bd) return; enviando = true;
  const trab = async () => {
    let perdeu = false;
    try {
      const { data } = await db.auth.getSession(); if (!data.session) return;
      for (let f = await filaLer(); f.length; f = await filaLer()) {
        const op = f[0];
        try { await mandar(op); }
        catch (e) {
          if (semRede(e) || e.status === 429) { D.on = false; return; }
          if (e.status === 401 || /jwt/i.test(e.message)) { const { error } = await db.auth.refreshSession(); if (!error) { await mandar(op); } else return; }
          else { console.error('recusado', op, e); perdeu = true; falha(e, op); }
        }
        D.on = true; await tx('fila', 'readwrite', s => { s.delete(op.k); });
      }
    } catch (e) { console.warn('fila', e); D.on = !semRede(e); }
    finally { D.pend = (await filaLer()).length; if (perdeu) await puxar(); aviso('sync'); }
  };
  try { if (navigator.locks) await navigator.locks.request('a2-fila-' + uid, trab); else await trab(); } finally { enviando = false; }
}

/* ---------- trazer do banco ---------- */
async function tudo(t) { let a = []; for (let i = 0; ; i += 1000) { const { data, error, status } = await db.from('a2_' + t).select('*').order('id').range(i, i + 999); if (error) { error.status = status; throw error; } a = a.concat(data); if (data.length < 1000) return a; } }
const semTabela = e => e?.status === 404 || /PGRST205|42P01/.test(e?.code || '');
function puxar() {
  if (puxando) return puxando;
  return puxando = (async () => {
    try {
      const [m, ...r] = await Promise.all([db.from('a2_membros').select('*').order('criado_em').then(x => { if (x.error) throw x.error; return x.data; }), ...TABS.map(t => NOVAS.includes(t) ? tudo(t).catch(e => { if (semTabela(e)) return null; throw e; }) : tudo(t))]);
      D.membros = m; D.semProjetos = NOVAS.some(t => r[TABS.indexOf(t)] === null); TABS.forEach((t, i) => D[t] = r[i] || []); if (ligado && !D.semProjetos) ouvirNovas();
      const f = await filaLer(); f.forEach(aplicar); D.pend = f.length;
      D.on = true; D.ultima = Date.now(); guardar(); aviso('dados'); return true;
    } catch (e) { if (semRede(e)) D.on = false; else console.error(e); aviso('sync'); return false; }
    finally { puxando = null; }
  })();
}
let ouvirNovas = () => {};
function ouvir() {
  if (canal) return; let t;
  const liga = (c, tabs) => tabs.forEach(tab => c.on('postgres_changes', { event: '*', schema: 'public', table: 'a2_' + tab }, async p => {
    const id = p.new?.id || p.old?.id, f = await filaLer(); if (f.some(o => o.id === id && o.t === tab)) return;
    if (p.eventType === 'DELETE') aplicarDe(tab, id); else { const l = D[tab], i = l.findIndex(r => r.id === id); if (i < 0) l.push(p.new); else l[i] = p.new; }
    guardar(); clearTimeout(t); t = setTimeout(() => aviso('dados', tab), 250);
  }));
  canal = db.channel('a2'); liga(canal, [...TABS.filter(x => !NOVAS.includes(x)), 'membros']);
  let c2; ouvirNovas = () => { if (c2) return; c2 = db.channel('a2-projetos'); liga(c2, NOVAS); c2.subscribe(); }; if (!D.semProjetos) ouvirNovas(); // canal próprio: tabela que falta não derruba o outro
  let caiu = false;
  canal.subscribe(s => { if (s === 'SUBSCRIBED') { if (caiu) puxar(); caiu = false; } else if (s !== 'CLOSED') caiu = true; });
}
const aplicarDe = (t, id) => { if (t === 'membros') D.membros = D.membros.filter(m => m.id !== id); else aplicar({ t, o: 'del', id }); };

/* ---------- índices do Banco Central ---------- */
async function indices(url) {
  const auto = D.investimentos.filter(i => !['manual', 'cripto'].includes(i.calculo)).map(i => i.id); if (!auto.length) return;
  const de = D.inv_mov.filter(m => auto.includes(m.investimento_id)).map(m => m.data).sort()[0]; if (!de) return;
  const c = await kvGet('indices'), hoje = new Date().toISOString().slice(0, 10), ini = de.slice(0, 7) + '-01';
  if (c && c.em === hoje && c.de <= ini) return;
  try {
    await fetch(url + '/functions/v1/a2-indices').catch(() => {});
    const { data, error } = await db.rpc('a2_indices_desde', { p_de: ini }); if (error) throw error;
    if (Object.keys(data).length) { D.indices = data; const u = (data[12] || []).slice(-1)[0]; await kvSet('indices', { de: ini, em: u && (Date.now() - new Date(u[0])) / 864e5 < 6 ? hoje : '', dados: data }); aviso('dados'); }
  } catch (e) { console.warn('índices', e); }
}

/* ---------- preço público das criptomoedas ---------- */
async function cotacoes() {
  if (!D.investimentos.some(i => i.calculo === 'cripto') || Date.now() - D.cotEm < 3e5 || D.vivo || !navigator.onLine) return; D.cotEm = Date.now();
  try {
    await db.functions.invoke('a2-cotacoes').catch(() => {});
    const { data, error } = await db.from('a2_cotacoes').select('*'); if (error) throw error;
    if (data.length && !D.vivo) { D.cot = Object.fromEntries(data.map(c => [c.moeda, c])); await kvSet('cot', D.cot); aviso('dados'); }
  } catch (e) { D.cotEm = 0; console.warn('cotações', e); }
}

/* ---------- cotação ao vivo ----------
   Preço público da Binance (moeda em dólar x dólar em reais), direto no navegador. Só vão os códigos das moedas; nenhuma conta é ligada.
   Se a conexão cair, volta para a cotação guardada (a2-cotacoes) e tenta de novo. */
// fechamento de cada dia (até 1 ano), em reais; fica guardado no aparelho até o dia virar
const HIST = {};
async function historico(m) {
  const dia = new Date().toISOString().slice(0, 10); if (HIST[m]?.dia === dia) return HIST[m].l;
  const g = await kvGet('hist_' + m).catch(() => null); if (g?.dia === dia) { HIST[m] = g; return g.l; }
  try {
    const vela = async s => { const r = await fetch(`https://data-api.binance.vision/api/v3/klines?symbol=${s}&interval=1d&limit=366`); if (!r.ok) throw new Error('Binance ' + r.status); return (await r.json()).map(k => [new Date(k[0]).toISOString().slice(0, 10), +k[4]]).filter(k => k[1] > 0); };
    const [c, u] = await Promise.all([vela(m + 'USDT'), vela('USDTBRL')]), dol = new Map(u), l = c.filter(k => dol.has(k[0])).map(([d, v]) => [d, v * dol.get(d)]); if (l.length < 2) throw new Error('sem histórico');
    HIST[m] = { dia, l, dol: u[u.length - 1][1] }; await kvSet('hist_' + m, HIST[m]).catch(() => {}); return l;
  } catch (e) { console.warn('histórico', e); if (g) return g.l; throw e; }
}
// dólar em reais: o de agora ou, sem conexão ao vivo, o do último fechamento guardado
const dolar = () => px.USDTBRL?.c || Object.values(HIST).map(h => h.dol).filter(Boolean).pop() || 0;
let ws, px = {}, tent = 0, tRe, tPinta, tVigia, ultMsg = 0, cotSalva = 0, assinadas = '';
const moedasDe = () => [...new Set(D.investimentos.filter(i => i.calculo === 'cripto' && i.ativo && /^[A-Z0-9]{2,8}$/.test(i.moeda || '')).map(i => i.moeda))].sort();
function monta() {
  const u = px.USDTBRL; if (!u) return; const em = new Date().toISOString(), novo = { ...D.cot };
  moedasDe().forEach(m => { const p = px[m + 'USDT']; if (p) novo[m] = { moeda: m, brl: p.c * u.c, var24: p.o && u.o ? (p.c * u.c / (p.o * u.o) - 1) * 100 : null, fonte: 'Binance', em }; });
  D.cot = novo; D.vivo = true; if (Date.now() - cotSalva > 3e4) { cotSalva = Date.now(); bd && kvSet('cot', D.cot).catch(() => {}); } aviso('vivo');
}
async function semente(ms) {
  const r = await fetch('https://data-api.binance.vision/api/v3/ticker/24hr?type=MINI&symbols=' + encodeURIComponent(JSON.stringify([...ms.map(m => m + 'USDT'), 'USDTBRL']))); if (!r.ok) throw new Error('Binance ' + r.status);
  (await r.json()).forEach(x => { if (+x.lastPrice > 0) px[x.symbol] = { c: +x.lastPrice, o: +x.openPrice }; });
}
function pararVivo() { clearTimeout(tRe); tRe = null; clearInterval(tVigia); clearTimeout(tPinta); tPinta = null; const w = ws; ws = null; assinadas = ''; if (w) { w.onclose = w.onmessage = w.onerror = null; try { w.close(); } catch (e) { } } }
function caiu() { pararVivo(); if (D.vivo) { D.vivo = false; aviso('vivo'); } tRe = setTimeout(() => { tRe = null; aoVivo(); }, Math.min(6e4, 3000 * 2 ** tent++)); cotacoes(); }
async function aoVivo() {
  const ms = moedasDe(); if (!ms.length || document.hidden || !navigator.onLine) return pararVivo();
  if (tRe || (ws && assinadas === ms.join())) return; pararVivo(); // tRe: já há nova tentativa marcada
  assinadas = ms.join();
  const w = ws = new WebSocket('wss://data-stream.binance.vision/stream?streams=' + [...ms.map(m => m.toLowerCase() + 'usdt@miniTicker'), 'usdtbrl@miniTicker'].join('/'));
  w.onmessage = e => { ultMsg = Date.now(); tent = 0; const d = JSON.parse(e.data).data; if (!d || !(+d.c > 0)) return; px[d.s] = { c: +d.c, o: +d.o }; if (!tPinta) tPinta = setTimeout(() => { tPinta = null; monta(); }, 900); };
  w.onclose = w.onerror = () => { if (ws === w) caiu(); };
  ultMsg = Date.now(); let n = 0; tVigia = setInterval(() => { if (Date.now() - ultMsg > 3e4) return caiu(); if (++n % 30 === 0) semente(ms).catch(() => {}); }, 1e4);
  try { await semente(ms); if (ws === w) monta(); } catch (e) { console.warn('cotação inicial', e); }
}

async function abrir(cliente, id, cb) {
  db = cliente; uid = id; aviso = cb.aviso; falha = cb.falha; bd = await abrirBD(id);
  navigator.storage?.persist?.().catch(() => {});
  const g = await kvGet('dados'); if (g) { TABS.forEach(t => D[t] = g[t] || []); D.membros = g.membros || []; D.ultima = g.ultima; D.semProjetos = g.semProjetos !== false; }
  const ix = await kvGet('indices'); if (ix) D.indices = ix.dados; const ct = await kvGet('cot'); if (ct) D.cot = ct;
  const f = await filaLer(); f.forEach(aplicar); D.pend = f.length; return !!g;
}
const sincronizar = async () => { await enviar(); return puxar(); };
let ligado; function ligar() {
  if (ligado) return; ligado = true; ouvir();
  addEventListener('online', () => { D.on = true; sincronizar(); tent = 0; pararVivo(); aoVivo(); }); addEventListener('offline', () => { D.on = false; pararVivo(); D.vivo = false; aviso('sync'); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { guardarJa(); pararVivo(); } else { tent = 0; pararVivo(); aoVivo(); } if (!document.hidden && Date.now() - (D.ultima || 0) > 6e4) sincronizar(); });
  setInterval(() => { if (navigator.onLine && (D.pend || !D.on)) sincronizar(); }, 2e4);
}
// sair: apaga a cópia dos dados deste aparelho
async function limpar() { clearTimeout(tg); const n = 'a2-' + uid; bd && bd.close(); bd = null; await new Promise(r => { const q = indexedDB.deleteDatabase(n); q.onsuccess = q.onerror = q.onblocked = r; }); }
window.Dados = { D, abrir, gravar, enviar, puxar, sincronizar, ligar, indices, cotacoes, aoVivo, historico, dolar, limpar };
})();
