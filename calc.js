/* A² — contas e estimativas (sem tela). Created by A.F. de Souza. */
(function (raiz) {
'use strict';
const N = v => Number(v || 0), r2 = v => Math.round((v + Number.EPSILON) * 100) / 100;
const p2 = n => String(n).padStart(2, '0');
const utc = iso => new Date(iso + 'T00:00:00Z');
const isoDe = d => d.toISOString().slice(0, 10);
const somaDias = (iso, n) => { const d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return isoDe(d); };
const dias = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
function somaMes(ym, n) { let [y, m] = ym.split('-').map(Number); m += n; y += Math.floor((m - 1) / 12); m = ((m - 1) % 12 + 12) % 12 + 1; return y + '-' + p2(m); }
const ultDia = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
const diaNoMes = (ym, dia) => ym + '-' + p2(Math.min(dia, ultDia(ym)));
const difMes = (a, b) => { const [y, m] = a.split('-').map(Number), [z, n] = b.split('-').map(Number); return (z - y) * 12 + n - m; };
const maisMeses = (iso, n) => diaNoMes(somaMes(iso.slice(0, 7), n), +iso.slice(8, 10));

/* ---------- cartão ---------- */
// mês (de vencimento) da fatura em que a compra cai; compra no dia do fechamento já vai para a próxima
function faturaDe(cartao, data) {
  let ym = data.slice(0, 7);
  if (+data.slice(8, 10) >= Math.min(cartao.fecha, ultDia(ym))) ym = somaMes(ym, 1);
  return cartao.vence > cartao.fecha ? ym : somaMes(ym, 1);
}
const vencFatura = (cartao, fat) => diaNoMes(fat, cartao.vence);
const fechaFatura = (cartao, fat) => diaNoMes(cartao.vence > cartao.fecha ? fat : somaMes(fat, -1), cartao.fecha);
// divide o total em n parcelas sem perder centavos (a sobra vai na primeira)
function parcelar(total, n) { const c = Math.round(total * 100), b = Math.floor(c / n); return Array.from({ length: n }, (_, i) => (b + (i === 0 ? c - b * n : 0)) / 100); }

/* id fixo a partir de um texto: dois aparelhos criam o mesmo registro, sem duplicar */
function idFixo(txt) {
  const h = s => { let a = 0xdeadbeef ^ s, b = 0x41c6ce57 ^ s; for (let i = 0; i < txt.length; i++) { const c = txt.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (a >>> 0).toString(16).padStart(8, '0') + (b >>> 0).toString(16).padStart(8, '0'); };
  const x = h(1) + h(7); return `${x.slice(0, 8)}-${x.slice(8, 12)}-8${x.slice(13, 16)}-a${x.slice(17, 20)}-${x.slice(20, 32)}`;
}

/* ---------- dia útil do mês: sábado conta, domingo e feriado nacional não ---------- */
function pascoa(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, g = Math.floor((8 * b + 13) / 25), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), j = c % 4, l = (32 + 2 * e + 2 * i - h - j) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), z = h + l - 7 * m + 114; return y + '-' + p2(Math.floor(z / 31)) + '-' + p2(z % 31 + 1); }
const FERIADOS = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25'];
const feriado = iso => FERIADOS.includes(iso.slice(5)) || iso === somaDias(pascoa(+iso.slice(0, 4)), -2);
function diaUtil(ym, n) { let d = ym + '-01'; for (;; d = somaDias(d, 1)) if (utc(d).getUTCDay() && !feriado(d) && !--n) return d; }
const dataRec = (r, ref) => r.dia_util ? diaUtil(ref, r.dia_util) : diaNoMes(ref, r.dia);

/* ---------- lançamentos do mês, com os previstos ---------- */
const mesDe = l => l.cartao_id ? l.fatura : l.data.slice(0, 7);
// previsão das contas que variam: média dos últimos 3 meses lançados
function mediaRec(r, ref, lancs) {
  const l = (lancs || []).filter(x => x.recorrente_id === r.id && x.mes_ref < ref && (x.pago || x.cartao_id)).sort((a, b) => b.mes_ref.localeCompare(a.mes_ref)).slice(0, 3);
  return l.length ? r2(l.reduce((s, x) => s + N(x.valor), 0) / l.length) : N(r.valor);
}
function recorrenteNoMes(r, ref, cartoes, lancs) {
  if ((r.cada_meses || 1) > 1 && difMes(r.inicio, ref) % r.cada_meses) return null;
  if (ref < r.inicio || (r.fim && ref > r.fim) || (r.pulados || []).includes(ref)) return null;
  const data = dataRec(r, ref), c = r.cartao_id && cartoes[r.cartao_id];
  return { id: idFixo('rec:' + r.id + ':' + ref), virtual: 'rec', estimado: !!r.estimar, tipo: r.tipo, descricao: r.descricao, valor: r.estimar ? mediaRec(r, ref, lancs) : N(r.valor), data, pago: false, pago_em: null, conta_id: r.conta_id, conta_destino: null, cartao_id: r.cartao_id || null, fatura: c ? faturaDe(c, data) : null, categoria_id: r.categoria_id, quem: r.quem, forma: r.forma, recorrente_id: r.id, mes_ref: ref, obs: r.obs };
}
// d = {lancamentos, recorrentes, financiamentos, cartoesPor, corte, fora}
// corte: assinatura do cartão só aparece se a data dela for até esse dia (a previsão de saldo não usa corte)
// fora: contas que não entram nas somas da casa (vale-alimentação)
function doMes(d, ym) {
  const fora = l => !!(d.fora && l.conta_id && d.fora.has(l.conta_id)), out = d.lancamentos.filter(l => mesDe(l) === ym && l.tipo !== 'ajuste' && !fora(l));
  const tem = new Set(d.lancamentos.filter(l => l.recorrente_id).map(l => l.recorrente_id + l.mes_ref));
  d.recorrentes.forEach(r => (r.cartao_id ? [-2, -1, 0] : [0]).forEach(k => {
    const ref = somaMes(ym, k); if (tem.has(r.id + ref)) return;
    const v = recorrenteNoMes(r, ref, d.cartoesPor, d.lancamentos); if (v && mesDe(v) === ym && !fora(v) && !(d.corte && v.cartao_id && v.data > d.corte)) out.push(v);
  }));
  d.financiamentos.filter(f => f.ativo).forEach(f => {
    const k = difMes(f.primeira.slice(0, 7), ym); if (k < 0) return;
    const num = f.numero_inicial + k;
    if (d.lancamentos.some(l => l.financiamento_id === f.id && l.parcela === num)) return;
    const p = tabela(f, d.lancamentos).linhas.find(x => x.num === num); if (!p) return;
    out.push(parcelaVirtual(f, p));
  });
  return out.sort((a, b) => a.data < b.data ? 1 : a.data > b.data ? -1 : a.descricao.localeCompare(b.descricao));
}
const parcelaVirtual = (f, p) => ({ id: idFixo('fin:' + f.id + ':' + p.num), virtual: 'fin', tipo: 'despesa', descricao: f.nome, valor: p.total, data: p.data, pago: false, pago_em: null, conta_id: f.conta_id, conta_destino: null, cartao_id: null, fatura: null, categoria_id: f.categoria_id, quem: f.quem, financiamento_id: f.id, parcela: p.num, parcelas: f.numero_inicial + f.parcelas - 1 });
// receita no cartão = estorno: diminui a despesa
const sinalDesp = l => l.tipo === 'despesa' ? 1 : l.tipo === 'receita' && l.cartao_id ? -1 : 0;
function totais(ls) {
  let rec = 0, desp = 0, recPago = 0, despPago = 0;
  ls.forEach(l => { const s = sinalDesp(l); if (s) { desp += s * N(l.valor); if (l.pago) despPago += s * N(l.valor); } else if (l.tipo === 'receita') { rec += N(l.valor); if (l.pago) recPago += N(l.valor); } });
  return { rec: r2(rec), desp: r2(desp), saldo: r2(rec - desp), recPago: r2(recPago), despPago: r2(despPago) };
}
function fatura(d, cartao, ym) {
  const itens = doMes(d, ym).filter(l => l.cartao_id === cartao.id);
  const total = r2(itens.reduce((s, l) => s + sinalDesp(l) * N(l.valor), 0));
  const pagto = d.faturas_pag.filter(p => p.cartao_id === cartao.id && p.fatura === ym);
  const pago = r2(pagto.reduce((s, p) => s + N(p.valor), 0));
  return { itens, total, pagto, pago, falta: r2(Math.max(0, total - pago)), quitada: total > 0 ? pago >= total - 0.004 : itens.length > 0 || pago > 0, vence: vencFatura(cartao, ym), fecha: fechaFatura(cartao, ym) };
}
// tudo o que já foi comprado e ainda não foi pago (inclui parcelas futuras; assinatura só até a fatura aberta)
function usadoCartao(d, cartao, hoje) {
  const aberta = faturaDe(cartao, hoje), fats = new Set(d.lancamentos.filter(l => l.cartao_id === cartao.id).map(l => l.fatura));
  d.recorrentes.filter(r => r.cartao_id === cartao.id).forEach(r => { for (let m = r.inicio; m <= hoje.slice(0, 7) && fats.size < 600; m = somaMes(m, 1)) { const v = recorrenteNoMes(r, m, d.cartoesPor); if (v && v.data <= hoje) fats.add(v.fatura); } });
  let t = 0;
  fats.forEach(f => { const x = fatura(d, cartao, f); const tot = f > aberta ? x.itens.filter(l => l.virtual !== 'rec').reduce((s, l) => s + sinalDesp(l) * N(l.valor), 0) : x.total; t += Math.max(0, tot - x.pago); });
  return r2(t);
}

/* ---------- saldo das contas ---------- */
function saldoConta(d, c) {
  let s = N(c.saldo_inicial); const vale = dt => dt && dt >= c.saldo_data;
  d.lancamentos.forEach(l => {
    if (!l.pago || l.cartao_id || !vale(l.pago_em)) return;
    if (l.conta_id === c.id) s += l.tipo === 'receita' || l.tipo === 'ajuste' ? N(l.valor) : -N(l.valor);
    if (l.tipo === 'transferencia' && l.conta_destino === c.id) s += N(l.valor);
  });
  d.faturas_pag.forEach(p => { if (p.conta_id === c.id && vale(p.data)) s -= N(p.valor); });
  d.inv_mov.forEach(m => { if (m.conta_id !== c.id || !vale(m.data)) return; if (m.tipo === 'aporte') s -= N(m.valor); if (m.tipo === 'resgate' || m.tipo === 'rendimento') s += N(m.liquido ?? m.valor); });
  return r2(s);
}

/* ---------- financiamentos ---------- */
const taxaMes = f => { const t = N(f.taxa) / 100; return f.taxa_tipo === 'mes' ? t : f.taxa_tipo === 'ano_nominal' ? t / 12 : Math.pow(1 + t, 1 / 12) - 1; };
const pmt = (pv, i, n) => i ? pv * i / (1 - Math.pow(1 + i, -n)) : pv / n;
// amortizações extras e correções de saldo entram na data em que aconteceram
function tabela(f, lancs) {
  const i = f.sistema === 'fixa' ? 0 : taxaMes(f), n = f.parcelas, linhas = [];
  let bal = f.sistema === 'fixa' ? r2(N(f.parcela_valor) * n) : N(f.valor);
  const evs = (lancs || []).filter(l => l.financiamento_id === f.id && l.amort && l.pago).map(l => ({ data: l.pago_em, am: N(l.valor), modo: l.amort }))
    .concat((f.correcoes || []).map(c => ({ data: c.data, saldo: N(c.saldo) }))).sort((a, b) => a.data.localeCompare(b.data));
  let am = bal / n, pr = f.sistema === 'fixa' ? N(f.parcela_valor) : pmt(bal, i, n), e = 0;
  const aplica = (ate, rest) => {
    while (e < evs.length && evs[e].data <= ate) {
      const x = evs[e++]; bal = x.saldo != null ? x.saldo : Math.max(0, bal - x.am);
      if ((x.saldo != null || x.modo === 'parcela') && rest > 0) { am = bal / rest; pr = pmt(bal, i, rest); }
    }
  };
  for (let k = 0; k < n; k++) {
    const data = maisMeses(f.primeira, k); aplica(data, n - k); if (bal < 0.005) break;
    const juros = r2(bal * i); let a = f.sistema === 'sac' ? am : pr - juros;
    if (k === n - 1 || a > bal - 0.01) a = bal;
    a = r2(a); bal = r2(bal - a);
    linhas.push({ num: f.numero_inicial + k, data, juros, amort: a, extras: N(f.extras), total: r2(a + juros + N(f.extras)), saldo: bal });
  }
  return { linhas };
}
function resumoFin(f, lancs, hoje) {
  const { linhas } = tabela(f, lancs), pagas = new Map(lancs.filter(l => l.financiamento_id === f.id && l.parcela && l.pago).map(l => [l.parcela, l]));
  const ult = [...linhas].reverse().find(l => pagas.has(l.num)), abertas = linhas.filter(l => !pagas.has(l.num));
  let saldo;
  if (!linhas.length) saldo = 0;
  else {
    const desde = ult ? ult.data : '', corr = (f.correcoes || []).filter(c => c.data <= hoje && c.data > desde).sort((a, b) => a.data.localeCompare(b.data)).pop();
    const base = corr ? N(corr.saldo) : ult ? ult.saldo : f.sistema === 'fixa' ? N(f.parcela_valor) * f.parcelas : N(f.valor), de = corr ? corr.data : desde;
    saldo = Math.max(0, base - lancs.filter(l => l.financiamento_id === f.id && l.amort && l.pago && l.pago_em > de).reduce((s, l) => s + N(l.valor), 0));
    if (!abertas.length) saldo = 0;
  }
  return { linhas, pagas, abertas, saldo: r2(saldo), prox: abertas[0] || null, fim: linhas.length ? linhas[linhas.length - 1].data : null, jurosAbertos: r2(abertas.reduce((s, l) => s + l.juros, 0)) };
}

/* ---------- investimentos ---------- */
const IOF = [96, 93, 90, 86, 83, 80, 76, 73, 70, 66, 63, 60, 56, 53, 50, 46, 43, 40, 36, 33, 30, 26, 23, 20, 16, 13, 10, 6, 3];
const aliqIR = (regra, d) => ({ isento: 0, cinco: .05, quinze: .15, vinte: .20 })[regra] ?? (d <= 180 ? .225 : d <= 360 ? .20 : d <= 720 ? .175 : .15);
const MES5 = ['lci', 'lca', 'cri', 'cra', 'lig'];
const ISENTOS = ['poupanca', 'lcd', 'deb_inc', 'previdencia', 'cripto', 'ouro', 'exterior', 'outro', ...MES5]; // ou sem cálculo automático de imposto
const VINTE = ['fii', 'fiagro']; const QUINZE = ['acoes', 'bdr', 'etf', 'fundo_acoes'];
// LCI, LCA, CRI, CRA e LIG emitidos a partir de 1º/01/2027 pagam 5% (Lei 15.588/2026); os anteriores seguem isentos
function regraIR(tipo, data) { if (MES5.includes(tipo) && data >= '2027-01-01') return 'cinco'; if (ISENTOS.includes(tipo)) return 'isento'; if (VINTE.includes(tipo)) return 'vinte'; if (QUINZE.includes(tipo)) return 'quinze'; return 'regressiva'; }

// índices: {12: [[data, valor]...], ...}; prepara os acumulados uma vez
function prepIndices(ix) {
  const o = {};
  Object.entries(ix || {}).forEach(([s, l]) => { let a = 1; const ds = [], ac = []; l.forEach(([d, v]) => { ds.push(d); ac.push(a); if (s !== '195') a *= 1 + v / 100; }); ac.push(a); o[s] = { l, ds, ac, map: new Map(l) }; });
  return o;
}
const idx = (ds, d) => { let a = 0, b = ds.length; while (a < b) { const m = (a + b) >> 1; if (ds[m] < d) a = m + 1; else b = m; } return a; };
function uteis(P, de, ate) { // dias úteis: calendário do CDI e, depois dele, segunda a sexta
  const cdi = P[12]; let n = 0, d = de;
  if (cdi && cdi.ds.length && de >= cdi.ds[0]) { const fimS = somaDias(cdi.ds[cdi.ds.length - 1], 1), lim = ate < fimS ? ate : fimS; if (de < lim) n = idx(cdi.ds, lim) - idx(cdi.ds, de); if (d < fimS) d = fimS; }
  for (; d < ate; d = somaDias(d, 1)) { const w = utc(d).getUTCDay(); if (w && w !== 6) n++; }
  return n;
}
function fatorDiario(P, serie, pct, de, ate) {
  const s = P[serie]; if (!s || !s.ds.length) return null;
  const a = idx(s.ds, de), b = idx(s.ds, ate); let f = 1;
  if (pct === 100) f = s.ac[b] / s.ac[a]; else for (let k = a; k < b; k++) f *= 1 + s.l[k][1] / 100 * pct / 100;
  const ult = s.ds[s.ds.length - 1], dp = somaDias(ult, 1), ini = de > dp ? de : dp; // dias ainda não divulgados: repete a última taxa
  if (ate > ini) f *= Math.pow(1 + s.l[s.l.length - 1][1] / 100 * pct / 100, uteis(P, ini, ate));
  return f;
}
function fatorIPCA(P, de, ate) {
  const s = P[433]; if (!s || !s.ds.length) return null;
  let f = 1; const ult = s.l[s.l.length - 1][1];
  for (let ym = de.slice(0, 7); ym <= ate.slice(0, 7); ym = somaMes(ym, 1)) {
    const a = ym + '-01', b = somaMes(ym, 1) + '-01', i = de > a ? de : a, j = ate < b ? ate : b; if (j <= i) continue;
    f *= Math.pow(1 + (s.map.get(a) ?? ult) / 100, dias(i, j) / ultDia(ym));
  }
  return f;
}
function fatorPoup(P, base, de, ate) { // rende só no aniversário mensal do depósito
  const s = P[195]; if (!s || !s.ds.length) return null;
  let b = base, f = 1; if (+b.slice(8) > 28) b = somaMes(b.slice(0, 7), 1) + '-01';
  for (let k = 1; k < 1200; k++) { const ini = maisMeses(b, k - 1), fim = maisMeses(b, k); if (fim > ate) break; if (fim > de) f *= 1 + (s.map.get(ini) ?? s.l[Math.max(0, idx(s.ds, ini) - 1)][1]) / 100; }
  return f;
}
function fator(inv, P, base, de, ate) {
  if (ate <= de) return 1; const t = N(inv.taxa), du = () => uteis(P, de, ate) / 252;
  switch (inv.calculo) {
    case 'pre': return Math.pow(1 + t / 100, du());
    case 'cdi': return fatorDiario(P, 12, t, de, ate);
    case 'cdi_mais': { const f = fatorDiario(P, 12, 100, de, ate); return f && f * Math.pow(1 + t / 100, du()); }
    case 'selic': { const f = fatorDiario(P, 11, 100, de, ate); return f && f * Math.pow(1 + t / 100, du()); }
    case 'ipca': { const f = fatorIPCA(P, de, ate); return f && f * Math.pow(1 + t / 100, du()); }
    case 'poupanca': return fatorPoup(P, base, de, ate);
  }
  return 1;
}
// caixinha: até o limite rende a taxa turbinada; o que passa dele, e tudo depois do prazo, rende a taxa normal
function rendeCaixinha(inv, P, lotes, ate) {
  const s = P[12]; if (!lotes.length) return true; if (!s || !s.ds.length) return false;
  const de = lotes[0].em; if (ate <= de) return true;
  const lim = inv.limite == null ? Infinity : N(inv.limite), tx = N(inv.taxa) / 100, tb = N(inv.taxa_base ?? 100) / 100, ult = s.ds[s.ds.length - 1];
  const dia = (d, cdi) => { const tot = lotes.reduce((a, l) => a + l.valor, 0); if (tot <= 0) return; const turbo = !inv.turbo_ate || d <= inv.turbo_ate, x = turbo ? Math.min(tot, lim) : 0, f = 1 + cdi / 100 * (x * tx + (tot - x) * tb) / tot; lotes.forEach(l => l.valor *= f); };
  for (let k = idx(s.ds, de); k < s.ds.length && s.ds[k] < ate; k++) dia(s.ds[k], s.l[k][1]);
  for (let d = somaDias(ult, 1) > de ? somaDias(ult, 1) : de; d < ate; d = somaDias(d, 1)) { const w = utc(d).getUTCDay(); if (w && w !== 6) dia(d, s.l[s.l.length - 1][1]); }
  lotes.forEach(l => l.em = ate); return true;
}
function posCripto(inv, movs, P, hoje) {
  let q = 0, custo = 0, real = 0, resg = 0;
  movs.filter(m => m.investimento_id === inv.id && m.data <= hoje).sort((a, b) => a.data.localeCompare(b.data) || (a.tipo === 'aporte' ? -1 : 1)).forEach(m => {
    const n = N(m.qtd); if (m.tipo === 'aporte') { q += n; custo += N(m.valor); }
    else if (m.tipo === 'resgate') { const p = q > 0 ? Math.min(1, n / q) : 0; real += N(m.valor) - custo * p; resg += N(m.liquido ?? m.valor); custo *= 1 - p; q = Math.max(0, q - n); if (q < 1e-10) { q = 0; custo = 0; } }
  });
  const c = P.cot && P.cot[inv.moeda], bruto = c ? q * N(c.brl) : custo;
  return { bruto: r2(bruto), aplicado: r2(custo), ganho: r2(bruto - custo), imposto: 0, liquido: r2(bruto), recebido: 0, resgatado: r2(resg), semIndice: false, semCot: !c && q > 0, ultSaldo: null, venceu: false, qtd: q, medio: q ? custo / q : 0, preco: c ? N(c.brl) : null, var24: c && c.var24 != null ? N(c.var24) : null, realizado: r2(real) };
}
function impostoLotes(inv, ls, hoje) {
  let t = 0; ls.forEach(l => { const g = l.valor - l.principal; if (g <= 0) return; const d = dias(l.data, hoje), iof = inv.ir === 'regressiva' && inv.calculo !== 'manual' && d < 30 ? g * (IOF[Math.max(0, d - 1)] || 0) / 100 : 0; t += iof + (g - iof) * aliqIR(inv.ir, d); }); return t;
}
// quanto cai na conta se resgatar este valor (sai primeiro o que foi aplicado antes)
// de onde sai o resgate: da aplicação escolhida; sem escolha, primeiro do que está livre
const doResgate = (lotes, id) => id ? lotes.filter(l => l.id === id) : [...lotes.filter(l => !l.taxa), ...lotes.filter(l => l.taxa)];
// quanto a aplicação deve valer no vencimento, repetindo o último CDI
const noVencimento = (l, P) => { const f = l.venc && l.venc > l.em ? fatorDiario(P, 12, l.taxa, l.em, l.venc) : 1; return r2(l.valor * (f || 1)); };
function liquidoResgate(inv, movs, P, hoje, valor, lote) {
  let q = valor; const ls = []; doResgate(posicao(inv, movs, P, hoje).lotes, lote).forEach(l => { const x = Math.min(q, l.valor); if (x > 0) { ls.push({ data: l.data, valor: x, principal: l.principal * x / l.valor }); q -= x; } });
  return r2(valor - impostoLotes(inv, ls, hoje));
}
function posicao(inv, movs, P, hoje) {
  if (inv.calculo === 'cripto') return posCripto(inv, movs, P, hoje);
  const evs = movs.filter(m => m.investimento_id === inv.id && m.data <= hoje).sort((a, b) => a.data.localeCompare(b.data) || ({ aporte: 0, resgate: 1, rendimento: 1, saldo: 2 })[a.tipo] - ({ aporte: 0, resgate: 1, rendimento: 1, saldo: 2 })[b.tipo]);
  let lotes = [], semIndice = false, recebido = 0, ultSaldo = null, resgatado = 0;
  const fim = d => inv.vencimento && d > inv.vencimento ? inv.vencimento : d;
  // na caixinha, cada aplicação com vencimento rende o próprio % do CDI até a data; o resto segue a regra da caixinha
  const cx = ate => {
    lotes.filter(l => l.taxa).forEach(l => { const a = l.venc && ate > l.venc ? l.venc : ate; if (a <= l.em) return; const f = fatorDiario(P, 12, l.taxa, l.em, a); if (f == null) semIndice = true; else l.valor *= f; l.em = a; });
    if (!rendeCaixinha(inv, P, lotes.filter(l => !l.taxa), ate)) semIndice = true;
  };
  const rende = ate => inv.calculo === 'caixinha' ? cx(ate) : lotes.forEach(l => { const a = fim(ate); if (a <= l.em) return; const f = fator(inv, P, l.data, l.em, a); if (f == null) semIndice = true; else l.valor *= f; l.em = a; });
  evs.forEach(m => {
    rende(m.data); const v = N(m.valor), tot = lotes.reduce((s, l) => s + l.valor, 0);
    if (m.tipo === 'aporte') lotes.push({ id: m.id, data: m.data, em: m.data, principal: v, valor: v, taxa: m.taxa ? N(m.taxa) : null, venc: m.vencimento || null, titulo: m.titulo || null });
    else if (m.tipo === 'resgate') { resgatado += N(m.liquido ?? m.valor); let q = v; for (const l of doResgate(lotes, m.lote_id)) { const x = Math.min(q, l.valor); if (x > 0) { l.principal *= 1 - x / l.valor; l.valor -= x; q -= x; } } lotes = lotes.filter(l => l.valor > 0.005); }
    else if (m.tipo === 'saldo') { ultSaldo = m.data; const um = m.lote_id && lotes.find(l => l.id === m.lote_id); if (um) um.valor = v; else if (tot > 0) lotes.forEach(l => l.valor *= v / tot); else if (v > 0) lotes.push({ data: m.data, em: m.data, principal: v, valor: v }); }
    else if (m.tipo === 'rendimento') recebido += N(m.liquido ?? m.valor);
  });
  rende(hoje);
  let bruto = 0, aplicado = 0; lotes.forEach(l => { bruto += l.valor; aplicado += l.principal; });
  const imposto = impostoLotes(inv, lotes, hoje);
  const livre = lotes.filter(l => !l.taxa), solto = lotes.filter(l => !l.taxa || (l.venc && l.venc <= hoje));
  lotes.forEach(l => { l.imposto = r2(impostoLotes(inv, [l], hoje)); l.venceu = !!(l.taxa && l.venc && l.venc <= hoje); });
  return { livre: r2(livre.reduce((s, l) => s + l.valor, 0)), disponivel: r2(solto.reduce((s, l) => s + l.valor - l.imposto, 0)), lotes, bruto: r2(bruto), aplicado: r2(aplicado), ganho: r2(bruto - aplicado), imposto: r2(imposto), liquido: r2(bruto - imposto), recebido: r2(recebido), resgatado: r2(resgatado), semIndice, ultSaldo, venceu: !!inv.vencimento && inv.vencimento <= hoje && bruto > 0 };
}
raiz.Calc = { N, r2, somaDias, dias, somaMes, difMes, diaNoMes, maisMeses, faturaDe, vencFatura, fechaFatura, parcelar, idFixo, mesDe, recorrenteNoMes, doMes, sinalDesp, totais, fatura, usadoCartao, saldoConta, taxaMes, tabela, resumoFin, parcelaVirtual, mediaRec, liquidoResgate, noVencimento, regraIR, aliqIR, prepIndices, posicao, uteis, diaUtil, dataRec };
})(typeof window !== 'undefined' ? window : globalThis);
