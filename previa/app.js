/* A² — finanças da nossa casa. Telas. Created by A.F. de Souza. */
'use strict';
const VERSAO_APP = '22/12/2026 v3.5';
const { D, gravar } = Dados, K = Calc, N = K.N;
let db, eu = null;
const INICIO = '2027-01'; // os lançamentos do casal começam em janeiro de 2027
const S = { v: 'inicio', mes: mesAtual() < INICIO ? INICIO : mesAtual(), iv: 'geral', fl: { tipo: '', quem: '', cat: '', q: '' }, cartao: null, plano: 'fixas', aj: 'categorias' };

/* ---------- utilidades ---------- */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }), R = v => nf.format(N(v)), pc = v => N(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
function hoje() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
const hojeL = () => hoje() < INICIO + '-01' ? INICIO + '-01' : hoje(); // data sugerida nos formulários
function mesAtual() { return hoje().slice(0, 7); }
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const mNome = m => MES[+m.slice(5) - 1] + ' de ' + m.slice(0, 4), mCurto = m => MES[+m.slice(5) - 1].slice(0, 3);
const dBR = d => d ? d.split('-').reverse().join('/') : '', dC = d => d ? d.slice(8) + '/' + d.slice(5, 7) : '';
const lerNum = s => { s = String(s ?? '').replace(/[%\s]/g, ''); if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); return /^\d*\.?\d+$/.test(s) ? Number(s) : NaN; }; // quantidade e taxa: ponto sozinho é decimal
function lerValor(s) { s = String(s ?? '').replace(/[R$\s]/g, ''); if (!s) return NaN; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return /^-?\d*\.?\d+$/.test(s) ? Number(s) : NaN; }
const vIn = (v, c = 2) => v == null || v === '' ? '' : N(v).toLocaleString('pt-BR', { minimumFractionDigits: c === 2 ? 2 : 0, maximumFractionDigits: c, useGrouping: false });
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const ehVale = c => c?.tipo === 'alimentacao';
// corte: as assinaturas do cartão entram na fatura 1 dia antes da data, como no app do banco
const dd = () => ({ ...D, cartoesPor: Object.fromEntries(D.cartoes.map(c => [c.id, c])), corte: K.somaDias(hoje(), 1), fora: new Set(D.contas.filter(ehVale).map(c => c.id)) });
const por = (t, id) => D[t].find(x => x.id === id), ord = (a, k = 'nome') => [...a].sort((x, y) => x[k].localeCompare(y[k], 'pt-BR'));
const lem = (k, v) => { try { if (v === undefined) return localStorage.getItem('a2-' + k); localStorage.setItem('a2-' + k, v); } catch (e) { return null; } };
function toast(m, er) { const t = $('#toast'); t.textContent = m; t.className = er ? 'err' : ''; clearTimeout(toast.h); toast.h = setTimeout(() => t.className = 'hide', er ? 5500 : 2600); }
function msgErro(e) { const m = e?.message || String(e); if (/row-level|42501|permission/i.test(m + e?.code)) return 'Seu acesso não permite fazer isso.'; if (/foreign key|23503/i.test(m + e?.code)) return 'Este item está em uso por outro lançamento.'; if (/fetch|network/i.test(m)) return 'Sem conexão com a internet.'; return m; }
const uid = () => crypto.randomUUID();
const P = { inicio: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', lanc: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', cartoes: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2 10h20M6 15h4', inv: 'M3 17l6-6 4 4 8-8M15 7h6v6', contas: 'M3 10 12 4l9 6zM5 10v8M10 10v8M14 10v8M19 10v8M3 20h18', plano: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01', ajustes: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', mais: 'M12 5v14M5 12h14', menu: 'M4 7h16M4 12h16M4 17h16', x: 'M6 6l12 12M18 6 6 18', ok: 'M5 12.5l4.5 4.5L19 7.5', sai: 'M12 5v14M5 12l7 7 7-7', ent: 'M12 19V5M5 12l7-7 7 7', tr: 'M4 8h14l-4-4M20 16H6l4 4', lua: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z', porta: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', nota: 'M5 4h14v12l-4 4H5zM15 20v-4h4M8 9h8M8 13h5', caixa: 'M3 8l9-5 9 5v9l-9 5-9-5zM3 8l9 5 9-5M12 13v9', moeda: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM9.5 8h4a2 2 0 0 1 0 4h-4zM9.5 12h4.5a2 2 0 0 1 0 4H9.5zM9.5 8v8M11.5 6.5V8M11.5 16v1.5', baixa: 'M12 3v12M7 10l5 5 5-5M4 21h16' };
const I = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;

/* ---------- listas prontas ---------- */
const BANCOS = ['Banco do Brasil', 'Caixa Econômica Federal', 'Bradesco', 'Itaú Unibanco', 'Santander', 'Nubank', 'Inter', 'C6 Bank', 'BTG Pactual', 'XP Investimentos', 'Rico', 'Clear', 'Banco Pan', 'Banco Original', 'PicPay', 'Mercado Pago', 'PagBank (PagSeguro)', 'Neon', 'Next', 'Digio', 'Will Bank', 'Safra', 'Sicoob', 'Sicredi', 'Unicred', 'Cresol', 'Ailos', 'Banrisul', 'Banco do Nordeste', 'Banco da Amazônia', 'Banestes', 'BRB', 'Banpará', 'Banese', 'BMG', 'Daycoval', 'Sofisa Direto', 'ABC Brasil', 'BV', 'Pine', 'BS2', 'Mercantil', 'Agibank', 'Votorantim', 'Banco Rendimento', 'Paraná Banco', 'Omni', 'Fibra', 'Bmg', 'Genial Investimentos', 'Ágora Investimentos', 'NuInvest', 'Toro Investimentos', 'Órama', 'Modal', 'Warren', 'Avenue', 'Ativa Investimentos', 'Guide', 'Terra Investimentos', 'Nova Futura', 'Tesouro Direto', 'Stone', 'InfinitePay', 'Cora', 'Efí', 'Wise', 'Nomad', '99Pay', 'RecargaPay', 'Porto Bank', 'Carrefour (CSF)', 'Magalu (Luizacred)', 'Mercado Bitcoin', 'Binance', 'Foxbit', 'Brasilprev', 'Bradesco Vida e Previdência', 'Caixa Vida e Previdência', 'Icatu'].filter((b, i, a) => a.findIndex(x => norm(x) === norm(b)) === i);
// [código, nome, cálculo padrão, taxa padrão]
const TIPOS = {
  'Bancos (renda fixa)': [['poupanca', 'Poupança', 'poupanca'], ['cdb', 'CDB', 'cdi', 100], ['rdb', 'RDB', 'cdi', 100], ['cofrinho', 'Conta ou cofrinho de outro banco', 'cdi', 100], ['lci', 'LCI', 'cdi', 90], ['lca', 'LCA', 'cdi', 90], ['lcd', 'LCD', 'cdi', 90], ['lig', 'LIG', 'ipca', 0], ['lc', 'Letra de câmbio (LC)', 'cdi', 100], ['lf', 'Letra financeira (LF)', 'cdi', 100], ['compromissada', 'Operação compromissada', 'cdi', 100]],
  'Tesouro Direto': [['t_selic', 'Tesouro Selic', 'selic', 0], ['t_reserva', 'Tesouro Reserva', 'selic', 0], ['t_pre', 'Tesouro Prefixado', 'pre', 0], ['t_ipca', 'Tesouro IPCA+', 'ipca', 0], ['t_renda', 'Tesouro RendA+', 'ipca', 0], ['t_educa', 'Tesouro Educa+', 'ipca', 0]],
  'Crédito privado': [['cri', 'CRI', 'ipca', 0], ['cra', 'CRA', 'ipca', 0], ['deb', 'Debênture comum', 'cdi_mais', 0], ['deb_inc', 'Debênture incentivada', 'ipca', 0]],
  'Fundos e previdência': [['fundo_rf', 'Fundo de renda fixa', 'manual'], ['fundo_multi', 'Fundo multimercado', 'manual'], ['fundo_acoes', 'Fundo de ações', 'manual'], ['fundo_camb', 'Fundo cambial', 'manual'], ['previdencia', 'Previdência privada (PGBL / VGBL)', 'manual']],
  'Bolsa e outros': [['acoes', 'Ações', 'manual'], ['fii', 'Fundo imobiliário (FII)', 'manual'], ['fiagro', 'Fiagro', 'manual'], ['etf', 'ETF', 'manual'], ['bdr', 'BDR', 'manual'], ['coe', 'COE', 'manual'], ['ouro', 'Ouro', 'manual'], ['exterior', 'Investimento no exterior / dólar', 'manual'], ['outro', 'Outro', 'manual']]
};
const TP = Object.fromEntries(Object.values(TIPOS).flat().map(t => [t[0], t]));
TP.caixinha = ['caixinha', 'Caixinha', 'caixinha', 100]; TP.cripto = ['cripto', 'Criptomoeda', 'cripto'];
const grupoDe = t => t === 'caixinha' ? 'Caixinhas' : t === 'cripto' ? 'Criptomoedas' : Object.keys(TIPOS).find(k => TIPOS[k].some(x => x[0] === t)) || 'Bolsa e outros';
const MOEDAS = { BTC: 'Bitcoin', ETH: 'Ether', USDC: 'USD Coin (dólar digital)', SOL: 'Solana', XRP: 'XRP', ADA: 'Cardano', AVAX: 'Avalanche', LINK: 'Chainlink', DOT: 'Polkadot', POL: 'Polygon', LTC: 'Litecoin', BCH: 'Bitcoin Cash', UNI: 'Uniswap', AAVE: 'Aave', XLM: 'Stellar', NEAR: 'Near', ATOM: 'Cosmos', HBAR: 'Hedera', ETC: 'Ethereum Classic', ALGO: 'Algorand', ARB: 'Arbitrum', OP: 'Optimism', TIA: 'Celestia', XTZ: 'Tezos', LDO: 'Lido DAO', IMX: 'Immutable X', QNT: 'Quant', GRT: 'The Graph' };
const CADA = [['1', 'Todo mês'], ['2', 'A cada 2 meses'], ['3', 'A cada 3 meses'], ['6', 'A cada 6 meses'], ['12', 'Uma vez por ano']], cadaTxt = n => (CADA.find(c => +c[0] === (n || 1)) || CADA[0])[1].toLowerCase();
const CALC = { cdi: '% do CDI', cdi_mais: 'CDI + % ao ano', selic: 'Selic + % ao ano', pre: 'Prefixado (% ao ano)', ipca: 'IPCA + % ao ano', poupanca: 'Regra da poupança', manual: 'Valor informado por mim' };
const taxaTxt = i => ({ cdi: pc(i.taxa) + ' do CDI', cdi_mais: 'CDI + ' + pc(i.taxa), selic: N(i.taxa) ? 'Selic + ' + pc(i.taxa) : 'Selic', pre: pc(i.taxa) + ' ao ano', ipca: 'IPCA + ' + pc(i.taxa), poupanca: 'poupança', manual: 'valor informado', cripto: i.moeda, caixinha: pc(i.taxa) + ' do CDI' + (i.limite ? ' até ' + R(i.limite) : '') })[i.calculo];
const IRT = { regressiva: 'Tabela regressiva (22,5% a 15%)', isento: 'Isento ou não calcular', cinco: '5% (LCI, LCA, CRI, CRA e LIG emitidos de 2027 em diante)', quinze: '15% sobre o ganho', vinte: '20% sobre o ganho' };
const CONTA = { corrente: 'Conta corrente', poupanca: 'Conta poupança', pagamento: 'Conta digital', salario: 'Conta salário', dinheiro: 'Dinheiro em mãos', alimentacao: 'Cartão alimentação (separado)', outra: 'Outra' };
const FORMAS = ['Pix', 'Boleto', 'Débito', 'Débito automático', 'Transferência', 'Dinheiro', 'Outra'];
const opForma = atual => [['', 'Não informar'], ...FORMAS.concat(atual && !FORMAS.includes(atual) ? [atual] : []).map(x => [x, x])];
const opDia = [['', 'Dia fixo'], ...Array.from({ length: 10 }, (_, i) => [String(i + 1), `${i + 1}º dia útil`])], diaTxt = r => r.dia_util ? r.dia_util + 'º dia útil' : 'dia ' + r.dia;

/* ---------- pessoas ---------- */
const gente = () => D.membros.filter(m => m.dono || m.liberado), pes = id => D.membros.find(m => m.id === id);
const qNome = id => id ? (pes(id)?.nome || 'Pessoa').split(' ')[0] : 'Casal';
const qm = id => { const p = pes(id); return `<span class="qm" title="${esc(qNome(id))}" style="background:${p ? esc(p.cor) : 'linear-gradient(135deg,#9fc0ff,#35d0ff)'}">${id ? esc(qNome(id).slice(0, 2)) : 'A²'}</span>`; };
const opQuem = () => [['', 'Casal (nós dois)'], ...gente().map(m => [m.id, m.nome])];
const opContas = vazio => [['', vazio || 'Não informar'], ...ord(D.contas.filter(c => c.ativo)).map(c => [c.id, c.nome])];
const opCats = (t, atual) => [['', 'Sem categoria'], ...ord(D.categorias.filter(c => c.tipo === t && (c.ativo || c.id === atual))).map(c => [c.id, c.nome])];
const cat = id => por('categorias', id), cNome = id => cat(id)?.nome || 'Sem categoria', cCor = id => cat(id)?.cor || '#6b7da3';
const minhaConta = () => { const u = lem('conta'), a = D.contas.filter(c => c.ativo && !ehVale(c)); return (a.find(c => c.id === u) || a.find(c => c.quem === eu.id) || a[0])?.id || ''; };

/* ---------- janela e formulário ---------- */
let volta = null;
function janela(tit, html, bts = [], larga) {
  volta = volta || document.activeElement; const m = $('#modal'); m.classList.remove('hide');
  m.innerHTML = `<div class="bx ${larga ? 'lg2' : ''}" role="dialog" aria-modal="true" aria-label="${esc(tit)}"><header><h2>${esc(tit)}</h2><button class="rd" data-x aria-label="Fechar">${I('x')}</button></header><form class="cp" novalidate>${html}</form>${bts.length ? `<footer>${bts.map((b, i) => `<button type="button" class="btn ${b.c || ''}" data-b="${i}">${esc(b.t)}</button>`).join('')}</footer>` : ''}</div>`;
  $('[data-x]', m).onclick = fechar; let mexeu = false; $('form', m).addEventListener('input', () => mexeu = true); m.onmousedown = e => { if (e.target === m && !mexeu) fechar(); };
  const roda = async b => { const el = $$('[data-b]', m)[bts.indexOf(b)]; if (el.disabled) return; el.disabled = true; try { await b.f(); } catch (e) { toast(msgErro(e), true); console.error(e); } finally { el.disabled = false; } };
  $$('[data-b]', m).forEach(e => e.onclick = () => roda(bts[+e.dataset.b]));
  $('form', m).onsubmit = e => { e.preventDefault(); const p = bts.find(b => (b.c || '').includes('pri')); if (p) roda(p); };
}
function fechar() { $('#modal').classList.add('hide'); $('#modal').innerHTML = ''; volta?.focus?.(); volta = null; if (S.sujo) { S.sujo = false; tela(); } }
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#menu').classList.contains('hide')) fecharMenu(); else if (!$('#modal').classList.contains('hide')) fechar(); } });
const confirma = (tit, txt, bt, f) => janela(tit, `<p>${txt}</p>`, [{ t: 'Cancelar', c: 'gh', f: fechar }, { t: bt, c: 'pri', f }]);

/* campos: {k, r: rótulo, t: tipo, op, v, se: f=>bool, w: largura toda, h: dica, ob: obrigatório} */
function formulario(tit, campos, salvar, extra = {}) {
  const cp = campos.map(c => {
    const at = `name="${c.k}" ${c.pl ? `placeholder="${esc(c.pl)}"` : ''}`; let el;
    if (c.t === 'nota') return `<div class="nt w" data-c="${c.k}">${c.v}</div>`;
    if (c.t === 'ck') return `<label class="ck ${c.w ? 'w' : ''}" data-c="${c.k}"><input type="checkbox" ${at} ${c.v ? 'checked' : ''}>${esc(c.r)}</label>`;
    if (c.t === 'sel') el = `<select ${at}>${c.gr ? Object.entries(c.gr).map(([g, l]) => `<optgroup label="${esc(g)}">${l.map(o => `<option value="${o[0]}" ${o[0] === c.v ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</optgroup>`).join('') : c.op.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(c.v ?? '') ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
    else if (c.t === 'val' || c.t === 'num') el = `<input ${at} inputmode="${c.neg ? 'text' : 'decimal'}" autocomplete="off" class="${c.g ? 'vl' : ''}" value="${vIn(c.v, c.t === 'val' ? 2 : 10)}">`;
    else if (c.t === 'area') el = `<textarea ${at} rows="2" maxlength="500">${esc(c.v)}</textarea>`;
    else el = `<input ${at} type="${({ int: 'number', data: 'date', mes: 'month', cor: 'color' })[c.t] || 'text'}" value="${esc(c.v ?? '')}" ${c.t === 'int' ? `min="${c.min ?? 1}" max="${c.max ?? 999}" inputmode="numeric"` : ''} ${c.ls ? `list="ls_${c.k}"` : ''} ${c.mx ? `maxlength="${c.mx}"` : ''} autocomplete="off">` + (c.ls ? `<datalist id="ls_${c.k}">${c.ls.map(x => `<option value="${esc(x)}">`).join('')}</datalist>` : '');
    return `<label class="f ${c.w ? 'w' : ''}" data-c="${c.k}"><span>${esc(c.r)}</span>${el}${c.h ? `<small>${esc(c.h)}</small>` : ''}</label>`;
  }).join('');
  let fm; const cru = () => Object.fromEntries(campos.filter(c => c.t !== 'nota').map(c => { const e = fm.elements[c.k]; return [c.k, c.t === 'ck' ? e.checked : e.value]; }));
  const ver = () => { const f = cru(); campos.forEach(c => c.se && $(`[data-c="${c.k}"]`, fm).classList.toggle('hide', !c.se(f))); };
  const ler = () => {
    const f = cru(), o = {};
    for (const c of campos) {
      if (c.t === 'nota') continue; let v = f[c.k]; const some = c.se && !c.se(f);
      if (c.t === 'ck') { o[c.k] = some ? false : v; continue; }
      v = v.trim(); if (some) { o[c.k] = null; continue; }
      if (c.t === 'val' || c.t === 'num') { if (v === '') v = null; else { v = c.t === 'num' ? lerNum(v) : lerValor(v); if (Number.isNaN(v)) throw erroCampo(c, 'não é um valor válido'); if (c.t === 'val') v = K.r2(v); if (v < 0 && !c.neg) throw erroCampo(c, 'não pode ser negativo'); } if (c.ob && !v && !c.zero) throw erroCampo(c, 'precisa ser preenchido'); if (c.ob && v == null) throw erroCampo(c, 'precisa ser preenchido'); }
      else if (c.t === 'int') { v = v === '' ? null : +v; if (v != null && (!Number.isInteger(v) || v < (c.min ?? 1) || v > (c.max ?? 999))) throw erroCampo(c, `deve ficar entre ${c.min ?? 1} e ${c.max ?? 999}`); if (c.ob && v == null) throw erroCampo(c, 'precisa ser preenchido'); }
      else { v = v || null; if (c.ob && !v) throw erroCampo(c, 'precisa ser preenchido'); if (v && c.t === 'mes' && !/^\d{4}-\d{2}$/.test(v)) throw erroCampo(c, 'use o formato ano-mês, como 2027-01'); }
      o[c.k] = v;
    }
    return o;
  };
  const erroCampo = (c, m) => { const e = fm.elements[c.k]; e.focus(); return new Error(`${c.r}: ${m}.`); };
  janela(tit, (extra.antes || '') + `<div class="fm">${cp}</div>` + (extra.depois || ''), [...(extra.bts || []), { t: 'Cancelar', c: 'gh', f: fechar }, { t: extra.ok || 'Salvar', c: 'pri', f: async () => { const o = ler(); if (await salvar(o) === false) return; fechar(); } }], extra.larga);
  fm = $('#modal form'); fm.oninput = fm.onchange = e => { extra.muda && extra.muda(e.target?.name, fm.elements, e.type); ver(); }; ver(); extra.pronto && extra.pronto(fm);
  if (matchMedia('(min-width:821px)').matches) (fm.querySelector('.vl') || fm.querySelector('input,select'))?.focus();
}
const G = async (ops, msg) => { await gravar(ops); if (msg) toast(D.on && navigator.onLine ? msg : msg + ' Vai para o banco quando houver internet.'); tela(); };
const ins = (t, r) => ({ t, o: 'ins', id: r.id, r }), upd = (t, id, r) => ({ t, o: 'upd', id, r }), del = (t, id) => ({ t, o: 'del', id });

/* ---------- previstos viram registro só quando são pagos ou alterados ---------- */
function firmar(l) { if (!l.virtual) return []; const { virtual, estimado, ...r } = l; return [ins('lancamentos', r)]; }

/* ---------- lançamento ---------- */
function novoLanc(tipo, pre = {}) {
  if (tipo === 'cartao' && !D.cartoes.some(c => c.ativo)) { toast('Cadastre primeiro um cartão.'); S.v = 'cartoes'; tela(); return formCartao(); }
  if (tipo === 'transferencia' && D.contas.filter(c => c.ativo).length < 2) { toast('Para transferir, cadastre pelo menos duas contas.'); S.v = 'contas'; tela(); return formConta(); }
  const car = tipo === 'cartao', tra = tipo === 'transferencia', rec = tipo === 'receita', h = hojeL(), cartoes = ord(D.cartoes.filter(c => c.ativo)), c0 = pre.cartao_id || lem('cartao');
  const antigos = {}; D.lancamentos.filter(l => !l.virtual && l.tipo === (rec ? 'receita' : 'despesa')).forEach(l => antigos[l.descricao] = l.categoria_id);
  const parc = f => f.rep === 'parc', fixo = f => f.rep === 'fixo'; let tocouPago = false;
  const cs = [
    { k: 'valor', r: 'Valor', t: 'val', g: 1, w: 1, ob: 1, pl: '0,00' },
    { k: 'descricao', r: 'Descrição', w: 1, ob: !tra, ls: Object.keys(antigos).slice(-300), pl: car ? 'Ex.: Supermercado' : rec ? 'Ex.: Salário' : tra ? 'Opcional' : 'Ex.: Conta de luz' },
    { k: 'data', r: car ? 'Data da compra' : tra ? 'Data' : rec ? 'Data do recebimento' : 'Vencimento', t: 'data', v: h, ob: 1 }
  ];
  if (car) cs.push({ k: 'cartao_id', r: 'Cartão', t: 'sel', op: cartoes.map(c => [c.id, c.nome]), v: cartoes.some(c => c.id === c0) ? c0 : cartoes[0].id });
  if (tra) cs.push({ k: 'conta_id', r: 'Sai de', t: 'sel', op: opContas('Escolha…').slice(0), v: minhaConta(), ob: 1 }, { k: 'conta_destino', r: 'Entra em', t: 'sel', op: opContas('Escolha…'), ob: 1 }, { k: 'forma', r: 'Tipo de transação', t: 'sel', op: opForma(), v: '' });
  else cs.push({ k: 'categoria_id', r: 'Categoria', t: 'sel', op: opCats(rec ? 'receita' : 'despesa') });
  cs.push({ k: 'quem', r: tra ? 'Quem fez' : 'De quem é', t: 'sel', op: opQuem(), v: eu.id });
  if (car) cs.push({ k: 'estorno', r: 'É um estorno (devolução do valor)', t: 'ck', w: 1 });
  if (!tra) cs.push({ k: 'rep', r: 'Repetição', t: 'sel', op: [['', 'Só uma vez'], ['parc', 'Parcelado'], ['fixo', car ? 'Se repete (assinatura)' : 'Se repete (conta fixa)']], se: f => !f.estorno },
    { k: 'n', r: 'Número de parcelas', t: 'int', v: 2, min: 2, max: 480, ob: 1, se: parc }, { k: 'modo', r: 'O valor digitado é', t: 'sel', op: [['total', 'o total da compra'], ['cada', 'o valor de cada parcela']], se: parc },
    { k: 'ini', r: 'Começar na parcela', t: 'int', v: 1, max: 480, ob: 1, h: 'Já está pagando? Coloque a próxima parcela.', se: parc },
    { k: 'cada', r: 'De quanto em quanto', t: 'sel', op: CADA, v: '1', se: fixo }, ...(car ? [] : [{ k: 'du', r: 'Cai em', t: 'sel', op: opDia, v: '', h: 'No dia útil, o sábado conta.', se: fixo }]), { k: 'fim', r: 'Até quando', t: 'mes', h: 'Deixe vazio se não tem fim.', se: fixo }, { k: 'est', r: 'O valor muda (prever pela média dos últimos 3)', t: 'ck', w: 1, se: fixo });
  if (car) cs.push({ k: 'ajf', r: 'Fatura', t: 'sel', op: [['0', 'Automática'], ['1', 'Uma depois'], ['-1', 'Uma antes']], v: '0', h: ' ' });
  if (!car && !tra) cs.push({ k: 'conta_id', r: rec ? 'Entra em' : 'Conta', t: 'sel', op: opContas(), v: minhaConta() }, { k: 'forma', r: 'Tipo de transação', t: 'sel', op: opForma(), v: '' },
    { k: 'pago', r: rec ? 'Já recebi' : 'Já foi pago', t: 'ck', v: 1, w: 1, se: f => !parc(f) || +f.ini === 1 || true });
  if (rec && caixinhas().length) cs.push(campoCx('', f => !fixo(f)));
  cs.push({ k: 'obs', r: 'Observação', w: 1, t: 'area', pl: car ? 'Ex.: presente da minha mãe, garantia de 2 anos' : 'Opcional' });
  const seg = `<div class="seg">${[['despesa', 'Despesa'], ['receita', 'Receita'], ['cartao', 'Cartão'], ['transferencia', 'Transferência']].map(([k, n]) => `<button type="button" data-tp="${k}" class="${k === tipo ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const dicaFat = el => { if (!car) return; const c = por('cartoes', el.cartao_id.value), s = $('[data-c="ajf"] small'); if (c && el.data.value) { const f = K.somaMes(K.faturaDe(c, el.data.value), +el.ajf.value); s.textContent = `Entra na que vence em ${dBR(K.vencFatura(c, f))}.`; } };
  formulario('Novo lançamento', cs, async o => {
    const base = { descricao: o.descricao || 'Transferência', quem: o.quem, obs: o.obs, categoria_id: o.categoria_id || null }, cx = rec && o.investimento_id ? { investimento_id: o.investimento_id } : {}, tp = car ? (o.estorno ? 'receita' : 'despesa') : tipo;
    if (tra && o.conta_id === o.conta_destino) throw new Error('Escolha duas contas diferentes.');
    if (o.conta_id) lem('conta', o.conta_id); if (car) lem('cartao', o.cartao_id);
    const c = car && por('cartoes', o.cartao_id), f0 = car && K.somaMes(K.faturaDe(c, o.data), +o.ajf);
    if (o.rep === 'fixo') {
      const ref = o.data.slice(0, 7); if (o.fim && o.fim < ref) throw new Error('O mês final é anterior ao início.');
      const r = { id: uid(), ...base, tipo: tp, valor: o.valor, dia: +o.data.slice(8), dia_util: +o.du || null, conta_id: car ? null : o.conta_id, cartao_id: car ? o.cartao_id : null, forma: o.forma || null, inicio: ref, fim: o.fim, pulados: [], cada_meses: +o.cada || 1, estimar: !!o.est }, ops = [ins('recorrentes', r)];
      if (o.pago || (car && +o.ajf)) { const v = K.recorrenteNoMes(r, ref, dd().cartoesPor); if (car) v.fatura = f0; ops.push(...firmar({ ...v, pago: !!o.pago, pago_em: o.pago ? (o.data > h ? h : o.data) : null })); }
      return G(ops, 'Conta fixa criada.');
    }
    if (o.rep === 'parc') {
      if (o.ini > o.n) throw new Error('A parcela inicial é maior que o número de parcelas.');
      const vs = o.modo === 'cada' ? Array(o.n).fill(o.valor) : K.parcelar(o.valor, o.n), g = uid(), ops = []; if (vs.some(v => v <= 0)) throw new Error('O valor é pequeno demais para esse número de parcelas.');
      for (let k = o.ini; k <= o.n; k++) { const j = k - o.ini, pg = !car && j === 0 && o.pago; ops.push(ins('lancamentos', { id: uid(), ...base, ...cx, tipo: tp, valor: vs[k - 1], data: car ? o.data : K.maisMeses(o.data, j), fatura: car ? K.somaMes(f0, j) : null, cartao_id: car ? o.cartao_id : null, conta_id: car ? null : o.conta_id, forma: o.forma || null, grupo: g, parcela: k, parcelas: o.n, pago: pg, pago_em: pg ? (o.data > h ? h : o.data) : null })); }
      const np = ops.length; ops.slice().forEach(x => ops.push(...guardarCx(x.r, true))); return G(ops, `${np} parcelas lançadas.`);
    }
    const pg = tra || !!o.pago;
    const nv = ins('lancamentos', { id: uid(), ...base, ...cx, tipo: tp, valor: o.valor, data: o.data, fatura: f0 || null, cartao_id: car ? o.cartao_id : null, conta_id: car ? null : o.conta_id, conta_destino: o.conta_destino || null, forma: o.forma || null, pago: pg, pago_em: pg ? (o.data > h && !tra ? h : o.data) : null }); return G([nv, ...guardarCx(nv.r, true)], 'Lançamento salvo.');
  }, { antes: seg, pronto: fm => { $$('[data-tp]').forEach(b => b.onclick = () => { const v = fm.elements.valor.value, ds = fm.elements.descricao.value; novoLanc(b.dataset.tp); const e = $('#modal form')?.elements; if (e?.valor) { e.valor.value = v; e.descricao.value = ds; } }); dicaFat(fm.elements); },
    muda: (n, el) => { if (n === 'pago') tocouPago = true; if (el.pago && !tocouPago) el.pago.checked = el.data.value <= hojeL() && !(el.rep?.value === 'fixo' && el.du?.value); if (n === 'descricao' && antigos[el.descricao.value] && !el.categoria_id?.value && el.categoria_id) el.categoria_id.value = antigos[el.descricao.value]; dicaFat(el); } });
}
/* ---------- receita com destino: ao ser recebida, vai para a caixinha escolhida ---------- */
const caixinhas = atual => ord(D.investimentos.filter(i => i.calculo === 'caixinha' && (i.ativo || i.id === atual))), nomeCx = id => por('investimentos', id)?.nome || '';
const campoCx = (v, se) => ({ k: 'investimento_id', r: 'Ao receber, guardar em', t: 'sel', op: [['', 'Fica na conta'], ...caixinhas(v).map(i => [i.id, 'Caixinha ' + i.nome])], v, se });
const idCx = l => K.idFixo('cx:' + l.id), vaiCx = l => l.tipo === 'receita' && !l.cartao_id && !!l.investimento_id && !!nomeCx(l.investimento_id);
// criar: guarda mesmo que o movimento ainda não exista; sem criar, só acompanha o que já foi guardado
function guardarCx(l, criar) {
  const id = idCx(l), tem = D.inv_mov.some(m => m.id === id); if (!l.pago || !vaiCx(l)) return tem ? [del('inv_mov', id)] : []; if (!tem && !criar) return [];
  const r = { investimento_id: l.investimento_id, tipo: 'aporte', data: l.pago_em, valor: l.valor, conta_id: l.conta_id || null }; return [tem ? upd('inv_mov', id, r) : ins('inv_mov', { id, ...r, obs: 'Veio de: ' + l.descricao + (l.parcela ? ` ${l.parcela}/${l.parcelas}` : '') })];
}
function pagar(l) {
  if (l.cartao_id) return; const rec = l.tipo === 'receita';
  if (l.pago) return confirma('Desfazer', `Marcar <b>${esc(l.descricao)}</b> como ${rec ? 'não recebido' : 'não pago'}?${D.inv_mov.some(m => m.id === idCx(l)) ? ' O valor também sai da caixinha.' : ''}`, 'Desfazer', async () => { await G([upd('lancamentos', l.id, { pago: false, pago_em: null }), ...guardarCx({ ...l, pago: false })], 'Voltou para pendente.'); fechar(); });
  formulario(rec ? 'Recebimento' : 'Pagamento', [
    { k: 'valor', r: rec ? 'Valor recebido' : 'Valor pago', t: 'val', v: l.valor, g: 1, w: 1, ob: 1 }, { k: 'pago_em', r: 'Data', t: 'data', v: l.data < INICIO + '-01' ? hoje() : hojeL(), ob: 1 },
    { k: 'conta_id', r: rec ? 'Entrou em' : 'Saiu de', t: 'sel', op: opContas(), v: l.conta_id || minhaConta() }, { k: 'forma', r: 'Tipo de transação', t: 'sel', op: opForma(l.forma), v: l.forma }, { k: 'obs', r: 'Observação', v: l.obs, w: 1, t: 'area' }], o => G([...firmar(l), upd('lancamentos', l.id, { valor: o.valor, pago: true, pago_em: o.pago_em, conta_id: o.conta_id, forma: o.forma, obs: o.obs }), ...guardarCx({ ...l, ...o, pago: true }, true)], rec ? (vaiCx(l) ? `Recebido e guardado em ${nomeCx(l.investimento_id)}.` : 'Recebimento registrado.') : 'Pagamento registrado.'), { antes: `<p><b>${esc(l.descricao)}</b> <span class="mu">vence em ${dBR(l.data)}</span></p>${l.estimado ? '<p class="nt">Valor previsto. Troque pelo valor da conta que chegou.</p>' : ''}${vaiCx(l) ? `<p class="nt">Este valor vai direto para a caixinha ${esc(nomeCx(l.investimento_id))}.</p>` : ''}`, ok: rec ? 'Recebi' : 'Paguei' });
}
function editarLanc(l) {
  if (l.financiamento_id && !l.amort && l.virtual) return pagar(l);
  const car = !!l.cartao_id, tra = l.tipo === 'transferencia', aj = l.tipo === 'ajuste', rec = l.tipo === 'receita' && !car, serie = l.recorrente_id && por('recorrentes', l.recorrente_id) ? 'rec' : l.grupo ? 'parc' : '';
  const cs = [{ k: 'valor', r: 'Valor', t: 'val', v: l.valor, g: 1, w: 1, ob: 1, neg: aj }, { k: 'descricao', r: 'Descrição', v: l.descricao, w: 1, ob: 1 },
    { k: 'data', r: car ? 'Data da compra' : rec || tra || aj ? 'Data' : 'Vencimento', t: 'data', v: l.data, ob: 1 }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: l.quem }];
  if (!tra && !aj) cs.push({ k: 'categoria_id', r: 'Categoria', t: 'sel', op: opCats(rec ? 'receita' : 'despesa', l.categoria_id), v: l.categoria_id });
  if (car) cs.push({ k: 'fatura', r: 'Mês da fatura', t: 'mes', v: l.fatura, ob: 1 });
  else { cs.push({ k: 'conta_id', r: tra ? 'Sai de' : 'Conta', t: 'sel', op: opContas(), v: l.conta_id, ob: tra }); if (tra) cs.push({ k: 'conta_destino', r: 'Entra em', t: 'sel', op: opContas(), v: l.conta_destino, ob: 1 }); }
  if (!car && !aj) cs.push({ k: 'forma', r: 'Tipo de transação', t: 'sel', op: opForma(l.forma), v: l.forma });
  if (l.pago && !tra && !aj) cs.push({ k: 'pago_em', r: rec ? 'Recebido em' : 'Pago em', t: 'data', v: l.pago_em, ob: 1 });
  if (rec && serie !== 'rec' && (caixinhas().length || l.investimento_id)) cs.push(campoCx(l.investimento_id));
  if (serie) cs.push({ k: 'alc', r: 'Aplicar em', t: 'sel', w: 1, op: serie === 'rec' ? [['um', 'Só neste mês'], ['px', 'Neste mês e nos próximos']] : [['um', 'Só nesta parcela'], ['px', 'Nesta e nas próximas ainda não pagas']], v: 'um' });
  cs.push({ k: 'obs', r: 'Observação', v: l.obs, w: 1, t: 'area' });
  formulario(l.parcela ? `Parcela ${l.parcela} de ${l.parcelas}` : 'Lançamento', cs, async o => {
    const { alc, ...m } = o; if (tra) { if (m.conta_id === m.conta_destino) throw new Error('Escolha duas contas diferentes.'); m.pago_em = m.data; } if (aj) m.pago_em = m.data;
    if (car && m.data !== l.data && m.fatura === l.fatura && !l.grupo) m.fatura = K.faturaDe(por('cartoes', l.cartao_id), m.data);
    if (alc === 'px' && serie === 'rec') return G(mudarSerie(l, m), 'Conta fixa atualizada.');
    const ops = [...firmar(l), upd('lancamentos', l.id, m), ...guardarCx({ ...l, ...m }, (m.investimento_id || null) !== (l.investimento_id || null))];
    if (alc === 'px') { const dm = car ? K.difMes(l.fatura, m.fatura) : 0; D.lancamentos.filter(x => x.grupo === l.grupo && x.parcela > l.parcela && !x.pago).forEach(x => ops.push(upd('lancamentos', x.id, { valor: m.valor, descricao: m.descricao, quem: m.quem, categoria_id: m.categoria_id ?? null, conta_id: car ? null : m.conta_id, ...(car ? {} : { forma: m.forma }), ...('investimento_id' in m ? { investimento_id: m.investimento_id } : {}), ...(car ? { data: m.data, fatura: K.somaMes(x.fatura, dm) } : { data: K.maisMeses(m.data, x.parcela - l.parcela) }) }))); }
    return G(ops, 'Alteração salva.');
  }, { bts: [{ t: 'Excluir', c: 'bad l', f: () => excluirLanc(l, serie) }, ...(!car && !tra && !aj ? [{ t: l.pago ? 'Desfazer pagamento' : rec ? 'Recebi' : 'Paguei', f: () => pagar(l) }] : [])] });
}
// muda a conta fixa a partir de um mês; os meses anteriores ficam como estavam
function mudarSerie(l, m) {
  const r = por('recorrentes', l.recorrente_id), ref = l.mes_ref, ops = [], novo = { tipo: r.tipo, descricao: m.descricao, valor: m.valor, dia: +m.data.slice(8), dia_util: 'dia_util' in m ? m.dia_util : m.data === l.data ? r.dia_util || null : null, categoria_id: m.categoria_id ?? null, conta_id: r.cartao_id ? null : m.conta_id, cartao_id: r.cartao_id, quem: m.quem, forma: 'forma' in m ? m.forma : r.forma, obs: m.obs, cada_meses: m.cada_meses || r.cada_meses || 1, estimar: m.estimar ?? r.estimar ?? false };
  const depois = D.lancamentos.filter(x => x.recorrente_id === r.id && x.mes_ref >= ref);
  if (ref <= r.inicio) { ops.push(upd('recorrentes', r.id, novo)); depois.filter(x => !x.pago).forEach(x => ops.push(del('lancamentos', x.id))); }
  else { const id = uid(); ops.push(ins('recorrentes', { id, ...novo, inicio: ref, fim: r.fim, pulados: (r.pulados || []).filter(x => x >= ref) }), upd('recorrentes', r.id, { fim: K.somaMes(ref, -1) })); depois.forEach(x => ops.push(x.pago ? upd('lancamentos', x.id, { recorrente_id: id }) : del('lancamentos', x.id))); }
  depois.filter(x => x.pago && x.id === l.id).forEach(x => ops.push(upd('lancamentos', x.id, { valor: m.valor, descricao: m.descricao, categoria_id: m.categoria_id ?? null, quem: m.quem })));
  return ops;
}
function encerrarSerie(r, ref) { // apaga deste mês em diante o que não foi pago
  const ls = D.lancamentos.filter(x => x.recorrente_id === r.id), ops = ls.filter(x => x.mes_ref >= ref && !x.pago).map(x => del('lancamentos', x.id));
  const restam = ls.length - ops.length; ops.push(ref <= r.inicio && !restam ? del('recorrentes', r.id) : upd('recorrentes', r.id, { fim: K.somaMes(ref, -1) })); return ops;
}
function excluirLanc(l, serie) {
  const um = async () => { const ops = l.virtual ? [] : [...guardarCx({ ...l, pago: false }), del('lancamentos', l.id)]; if (l.recorrente_id && l.mes_ref) { const r = por('recorrentes', l.recorrente_id); if (r) ops.push(upd('recorrentes', r.id, { pulados: [...new Set([...(r.pulados || []), l.mes_ref])] })); } await G(ops, 'Excluído.'); fechar(); };
  const bts = [{ t: 'Cancelar', c: 'gh', f: fechar }];
  if (serie === 'rec') bts.push({ t: 'Este mês e os próximos', f: async () => { await G(encerrarSerie(por('recorrentes', l.recorrente_id), l.mes_ref), 'Conta fixa encerrada.'); fechar(); } });
  if (serie === 'parc') bts.push({ t: 'Esta e as próximas não pagas', f: async () => { await G([...guardarCx({ ...l, pago: false }), ...D.lancamentos.filter(x => x.grupo === l.grupo && (x.id === l.id || (x.parcela > l.parcela && !x.pago))).map(x => del('lancamentos', x.id))], 'Parcelas excluídas.'); fechar(); } });
  bts.push({ t: serie === 'rec' ? 'Só este mês' : serie ? 'Só esta parcela' : 'Excluir', c: 'pri', f: um });
  janela('Excluir', `<p>Excluir <b>${esc(l.descricao)}</b>, ${R(l.valor)}? A exclusão fica registrada no Histórico.</p>`, bts);
}

/* ---------- pedaços de tela ---------- */
const MAPA = new Map(); // lançamentos desenhados na tela, por id
function itemLanc(l, op = {}) {
  MAPA.set(l.id, l); const s = K.sinalDesp(l), rec = l.tipo === 'receita', h = hoje(), atras = !l.pago && !l.cartao_id && l.data < h && s;
  const sub = [l.tipo === 'transferencia' ? `${por('contas', l.conta_id)?.nome || ''} → ${por('contas', l.conta_destino)?.nome || ''}` : l.tipo === 'ajuste' ? 'Acerto de saldo' : cNome(l.categoria_id), l.parcela ? `${l.parcela}/${l.parcelas}` : l.recorrente_id ? cadaTxt(por('recorrentes', l.recorrente_id)?.cada_meses) : '', l.cartao_id && !op.semCartao ? por('cartoes', l.cartao_id)?.nome : !l.cartao_id && l.pago && l.tipo !== 'transferencia' ? por('contas', l.conta_id)?.nome : '', l.cartao_id ? '' : l.forma, vaiCx(l) ? '→ ' + nomeCx(l.investimento_id) : '', op.data ? (l.cartao_id ? dC(l.data) : 'vence ' + dC(l.data)) : ''].filter(Boolean).join(' · ');
  const bt = l.cartao_id || l.tipo === 'transferencia' || l.tipo === 'ajuste' ? `<span style="width:28px;display:grid;place-items:center" class="mu">${I(l.cartao_id ? 'cartoes' : 'tr')}</span>` : `<button class="pg ${l.pago ? 'on' : ''}" data-pg="${l.id}" title="${l.pago ? 'Desfazer' : rec ? 'Marcar como recebido' : 'Marcar como pago'}" aria-label="${l.pago ? 'Desfazer pagamento de' : 'Marcar como pago:'} ${esc(l.descricao)}">${I('ok')}</button>`;
  return `<div class="it">${bt}<button class="tx" data-ed="${l.id}"><b>${esc(l.descricao)}</b><span><i class="dot" style="display:inline-block;width:8px;height:8px;margin-right:6px;background:${cCor(l.categoria_id)}"></i>${esc(sub)}</span>${l.obs ? `<span class="ob">${I('nota')}${esc(l.obs)}</span>` : ''}</button>${qm(l.quem)}<div class="v ${rec ? 'in' : ''}">${rec ? '+' : l.tipo === 'despesa' ? '−' : ''}${R(l.valor)}${atras ? '<small class="ou">atrasada</small>' : l.estimado ? '<small class="av">previsto</small>' : !l.pago && s && !l.cartao_id ? '<small>a pagar</small>' : rec && !l.pago && !l.cartao_id ? '<small>a receber</small>' : ''}</div></div>`;
}
function ligarItens() { $$('[data-pg]').forEach(b => b.onclick = () => pagar(MAPA.get(b.dataset.pg))); $$('[data-ed]').forEach(b => b.onclick = () => editarLanc(MAPA.get(b.dataset.ed))); }
const seletor = () => `<div class="mes"><button data-mm="-1" aria-label="Mês anterior">‹</button><b>${mNome(S.mes)}</b><button data-mm="1" aria-label="Próximo mês">›</button></div>`;
const barra = (v, max, cor) => `<div class="bar"><i style="width:${Math.min(100, max > 0 ? v / max * 100 : 0)}%;${cor ? 'background:' + cor : ''}"></i></div>`;
const vazio = (t, bt, ac) => `<div class="vz"><p>${t}</p>${bt ? `<button class="btn" data-ac="${ac}">${bt}</button>` : ''}</div>`;
const topo = (t, ex = '') => `<div class="mh"><img src="marca.png" alt="">A²<span class="sp"></span>${D.pend || !D.on || !navigator.onLine ? '<button class="sinc" data-sinc></button>' : ''}<button class="rd" data-tema aria-label="Alternar modo claro e escuro"></button></div><div class="top"><h1>${t}</h1>${ex}</div>`;
function porCategoria(ls) { const m = {}; ls.forEach(l => { const s = K.sinalDesp(l); if (s) m[l.categoria_id || ''] = (m[l.categoria_id || ''] || 0) + s * N(l.valor); }); return Object.entries(m).filter(x => x[1] > 0.004).sort((a, b) => b[1] - a[1]); }
function faturasAbertas(d) { // faturas com valor a pagar, das atrasadas até a que vence no mês que vem
  const m = mesAtual(), o = []; D.cartoes.forEach(c => { for (let k = -6; k <= 1; k++) { const f = K.fatura(d, c, K.somaMes(m, k)); if (f.falta > 0) o.push({ c, ym: K.somaMes(m, k), ...f }); } }); return o.sort((a, b) => a.vence.localeCompare(b.vence));
}
function pendentes(d, ate) { const o = []; for (let k = -12; k <= 1; k++) K.doMes(d, K.somaMes(mesAtual(), k)).forEach(l => { if (!l.cartao_id && !l.pago && l.tipo === 'despesa' && l.data <= ate) o.push(l); }); return o.sort((a, b) => a.data.localeCompare(b.data)); }
let pxI, pxR; const PX = () => { if (!pxR || pxI !== D.indices) { pxI = D.indices; pxR = K.prepIndices(D.indices); } pxR.cot = D.cot; return pxR; };
const invTot = () => { const Px = PX(), h = hoje(); return D.investimentos.map(i => ({ i, p: K.posicao(i, D.inv_mov, Px, h) })); };
const objGuard = (o, inv) => K.r2(N(o.inicial) + D.obj_mov.filter(m => m.objetivo_id === o.id).reduce((s, m) => s + N(m.valor), 0) + inv.filter(x => x.i.objetivo_id === o.id && x.i.ativo).reduce((s, x) => s + x.p.liquido, 0));

/* ---------- Início: painel de indicadores ---------- */
const tipoGasto = l => l.financiamento_id ? 'fin' : l.recorrente_id ? 'fix' : l.grupo ? 'par' : 'avu';
const GASTO = { fix: ['Contas fixas', 'var(--desp)'], fin: ['Financiamentos', 'var(--c3)'], par: ['Parcelamentos', 'var(--c4)'], avu: ['Gastos do dia a dia', 'var(--c0)'] };
const dica = t => `data-dica="${esc(t)}" tabindex="0"`;
function ligarDicas() {
  let t = $('#dica'); const some = () => t.classList.add('hide');
  $$('#main [data-dica]').forEach(e => { const m = () => { t.textContent = e.dataset.dica; t.classList.remove('hide'); const r = e.getBoundingClientRect(), w = t.offsetWidth; t.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; const y = r.top - t.offsetHeight - 8; t.style.top = (y < 8 ? Math.min(innerHeight - t.offsetHeight - 8, r.bottom + 8) : y) + 'px'; }; e.onpointerenter = m; e.onfocus = m; e.onpointerleave = e.onblur = some; }); some();
}
// saldo das contas no fim de cada mês, somando o que falta receber e pagar
function projecao(d, saldo) {
  d = { ...d, corte: null }; const h = hoje(); // a previsão conta também as assinaturas que ainda não caíram
  const base = mesAtual() < INICIO ? INICIO : mesAtual(); let s = saldo; const o = [];
  for (let k = -6; k < 0; k++) { const m = K.somaMes(base, k); K.doMes(d, m).forEach(l => { if (l.cartao_id || l.pago) return; if (l.tipo === 'despesa') s -= N(l.valor); else if (l.tipo === 'receita' && l.data >= h && !vaiCx(l)) s += N(l.valor); }); D.cartoes.forEach(c => s -= K.fatura(d, c, m).falta); }
  for (let k = 0; k < 12; k++) { const m = K.somaMes(base, k); K.doMes(d, m).forEach(l => { if (!l.cartao_id && !l.pago) s += l.tipo === 'receita' ? (vaiCx(l) ? 0 : N(l.valor)) : l.tipo === 'despesa' ? -N(l.valor) : 0; }); D.cartoes.forEach(c => s -= K.fatura(d, c, m).falta); o.push([m, K.r2(s)]); }
  return o;
}
function avisos(d, x) { // só fatos calculados, do mais urgente para o menos
  const a = [], h = hoje(), ad = (c, t, f) => a.push({ c, t, f });
  if (x.atras) ad('bad', `${x.atras} ${x.atras > 1 ? 'contas atrasadas' : 'conta atrasada'}, no total de ${R(x.vAtras)}.`);
  const neg = x.proj.find(p => p[1] < 0); if (neg && x.temDados) ad('bad', `Pela previsão, o saldo fica negativo em ${mNome(neg[0])}: ${R(neg[1])}.`);
  x.metas.forEach(({ c, g }) => { if (g > c.meta) ad('bad', `${c.nome} passou ${R(g - c.meta)} da meta.`); else if (g > c.meta * .85) ad('wr', `${c.nome} já usou ${pc(Math.round(g / c.meta * 100))} da meta.`); });
  D.cartoes.filter(c => c.ativo && c.limite).forEach(c => { const u = K.usadoCartao(d, c, h) / c.limite; if (u > .8) ad('wr', `${c.nome} está com ${pc(Math.round(u * 100))} do limite usado.`); });
  x.cats.forEach(([id, v]) => { const m = x.med[id]; if (m && v > m * 1.2 && v - m >= 50) ad('wr', `${cNome(id)} está ${pc(Math.round((v / m - 1) * 100))} acima da média dos meses anteriores.`); });
  x.inv.filter(v => v.i.ativo).forEach(({ i, p }) => { if (p.bruto > 0 && i.vencimento && K.dias(h, i.vencimento) <= 30) ad('wr', p.venceu ? `${i.nome} venceu em ${dBR(i.vencimento)}.` : `${i.nome} vence em ${dBR(i.vencimento)}.`); if (i.calculo === 'caixinha') p.lotes.filter(l => l.taxa && l.venc && K.dias(h, l.venc) <= 15).forEach(l => ad('wr', l.venceu ? `${i.nome}: ${R(l.valor)} venceu em ${dBR(l.venc)}. Registre o destino.` : `${i.nome}: ${R(l.valor)} vence em ${dBR(l.venc)}.`)); if (i.calculo === 'caixinha' && i.turbo_ate) { const n = K.dias(h, i.turbo_ate); if (n >= 0 && n <= 7) ad('wr', `O rendimento turbinado de ${i.nome} vai até ${dBR(i.turbo_ate)}.`); } });
  return a;
}
/* ---------- calendário: o que entra e sai em cada dia ---------- */
function movDias(d, ym) {
  const m = {}, dia = dt => m[dt] = m[dt] || { ls: [], fats: [], ent: 0, sai: 0, car: 0 }, x = { ...d, fora: null }, vistos = new Set();
  [-1, 0, 1].forEach(k => K.doMes(x, K.somaMes(ym, k)).forEach(l => {
    if (l.cartao_id) return; const dt = l.pago ? l.pago_em : l.data; if (dt.slice(0, 7) !== ym) return; const o = dia(dt); o.ls.push(l);
    if (d.fora.has(l.conta_id)) return; if (l.tipo === 'receita') o.ent += N(l.valor); else if (l.tipo === 'despesa') o.sai += N(l.valor);
  }));
  // compra no cartão aparece no dia em que foi feita; a parcelada, só uma vez
  [0, 1, 2].forEach(k => K.doMes(x, K.somaMes(ym, k)).forEach(l => { if (!l.cartao_id || l.data.slice(0, 7) !== ym || (l.grupo && vistos.has(l.grupo))) return; if (l.grupo) vistos.add(l.grupo); const o = dia(l.data); o.ls.push(l); o.car += K.sinalDesp(l) * N(l.valor); }));
  D.cartoes.forEach(c => { const f = K.fatura(d, c, ym); if (f.total > 0) { const o = dia(f.vence); o.fats.push({ c, ym, ...f }); o.sai += f.total; } });
  return m;
}
const resDia = o => [o.ent && 'entra ' + R(o.ent), o.sai && 'sai ' + R(o.sai), o.car && 'compras no cartão ' + R(o.car)].filter(Boolean).join(', ');
function calendario(d, ym) {
  const m = movDias(d, ym), n = +K.diaNoMes(ym, 31).slice(8), v = new Date(ym + '-01T12:00').getDay(), h = hoje();
  return `<div class="cld"><div class="cs" aria-hidden="true">${['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map(x => `<span>${x}</span>`).join('')}</div><div class="cg">${'<span></span>'.repeat(v)}${Array.from({ length: n }, (_, k) => { const dt = ym + '-' + String(k + 1).padStart(2, '0'), o = m[dt], t = o && (resDia(o) || 'há movimentações'); return o ? `<button data-dia="${dt}" class="${dt === h ? 'hj' : ''}" data-dica="${esc(dC(dt) + ': ' + t)}" aria-label="${esc('Dia ' + (k + 1) + ': ' + t)}">${k + 1}<i>${o.ent ? '<u class="e"></u>' : ''}${o.sai ? '<u class="s"></u>' : ''}${o.car ? '<u class="c"></u>' : ''}</i></button>` : `<span class="${dt === h ? 'hj' : ''}">${k + 1}</span>`; }).join('')}</div><div class="cl"><span><u class="e"></u>Entra</span><span><u class="s"></u>Sai</span><span><u class="c"></u>Compra no cartão</span></div></div>`;
}
function verDia(dt) {
  const o = movDias(dd(), dt.slice(0, 7))[dt]; if (!o) return; const x = (n, v, c) => v ? `<div><small>${n}</small><b class="${c}">${R(v)}</b></div>` : '';
  janela(`${dBR(dt)}, ${SEM[new Date(dt + 'T12:00').getDay()]}`, `<div class="dl">${x('Entra', o.ent, 'in')}${x('Sai', o.sai, '')}${x('Compras no cartão', o.car, '')}</div><div class="card">${o.fats.map(f => `<div class="it"><span class="mu ic">${I('cartoes')}</span><button type="button" class="tx" data-fd="${f.c.id}|${f.ym}"><b>Fatura ${esc(f.c.nome)}</b><span>vence neste dia</span></button><div class="v">−${R(f.total)}${f.quitada ? '<small class="in">paga</small>' : ''}</div></div>`).join('')}${o.ls.map(l => itemLanc(l)).join('')}</div>`, [{ t: 'Fechar', c: 'pri', f: fechar }]);
  ligarItens(); $$('[data-fd]').forEach(b => b.onclick = () => { [S.cartao, S.fat] = b.dataset.fd.split('|'); S.v = 'cartoes'; fechar(); scrollTo(0, 0); tela(); });
}
function tInicio() {
  const d = dd(), h = hoje(), ls = K.doMes(d, S.mes), t = K.totais(ls), ant = K.totais(K.doMes(d, K.somaMes(S.mes, -1))), contas = D.contas.filter(c => c.ativo && !ehVale(c)), saldo = K.r2(contas.reduce((s, c) => s + K.saldoConta(d, c), 0)), inv = invTot(), at = inv.filter(x => x.i.ativo);
  const ano = S.mes.slice(0, 4), meses = Array.from({ length: 12 }, (_, k) => ano + '-' + String(k + 1).padStart(2, '0')), tm = meses.map(m => K.totais(K.doMes(d, m)));
  const limDt = K.somaDias(hojeL(), 10), pend = pendentes(d, limDt), fats = faturasAbertas(d), fp = fats.filter(f => f.vence <= limDt), at1 = pend.filter(l => l.data < h), at2 = fats.filter(f => f.vence < h);
  const cats = porCategoria(ls), metas = D.categorias.filter(c => c.meta && c.ativo).map(c => ({ c, g: cats.find(x => x[0] === c.id)?.[1] || 0 })).sort((a, b) => b.g / b.c.meta - a.g / a.c.meta), objs = D.objetivos.filter(o => o.ativo);
  const inves = at.reduce((s, x) => s + x.p.liquido, 0), usado = D.cartoes.reduce((s, c) => s + K.usadoCartao(d, c, h), 0), dev = D.financiamentos.filter(f => f.ativo).reduce((s, f) => s + K.resumoFin(f, D.lancamentos, h).saldo, 0), patr = saldo + inves - usado - dev;
  const ant3 = [1, 2, 3].map(k => K.doMes(d, K.somaMes(S.mes, -k))).filter(l => l.some(K.sinalDesp)), med = {}; ant3.forEach(l => porCategoria(l).forEach(([id, v]) => med[id] = (med[id] || 0) + v / ant3.length));
  const dMed = ant3.length ? ant3.reduce((s, l) => s + K.totais(l).desp, 0) / ant3.length : t.desp, liq = saldo + at.reduce((s, x) => s + (x.i.calculo === 'caixinha' ? x.p.disponivel : x.i.liquidez === 'diaria' ? x.p.liquido : 0), 0);
  const comp = { fix: 0, fin: 0, par: 0, avu: 0 }, quem = {}; ls.forEach(l => { const s = K.sinalDesp(l) * N(l.valor); if (s) { comp[tipoGasto(l)] += s; quem[l.quem || ''] = (quem[l.quem || ''] || 0) + s; } });
  const compr = comp.fix + comp.fin + comp.par, temDados = contas.length || D.lancamentos.length || D.recorrentes.length, proj = projecao(d, saldo);
  const av = avisos(d, { atras: at1.length + at2.length, vAtras: at1.reduce((s, l) => s + N(l.valor), 0) + at2.reduce((s, f) => s + f.falta, 0), proj, metas, cats, med, inv, temDados });
  const dl = (v, a, bom) => { if (!(a > 0)) return ''; const p = Math.round((v / a - 1) * 100); return p ? `<em class="${(p > 0) === bom ? 'in' : 'ou'}">${p > 0 ? '▲' : '▼'} ${Math.abs(p)}% que em ${mCurto(K.somaMes(S.mes, -1))}</em>` : '<em>igual ao mês anterior</em>'; };
  const kp = (n, v, s, exp, c = '') => `<div class="card kpi" ${dica(exp)}><small>${n}</small><b class="${c}" data-lv="kp${n}">${v}</b><div data-lv="ks${n}">${s || '<em>&nbsp;</em>'}</div></div>`;
  const vz = (tx, bt, ac) => `<div class="vz2"><p>${tx}</p>${bt ? `<button class="btn sm" data-ac="${ac}">${bt}</button>` : ''}</div>`;
  const cartao = (cl, tit, corpo, ex = '') => `<section class="card bx1 ${cl}"><div class="ch"><h3>${tit}</h3>${ex}</div>${corpo}</section>`;
  const passos = [[contas.length, 'Contas com o saldo', 'conta'], [D.cartoes.length, 'Cartões de crédito', 'cartao'], [D.recorrentes.length, 'Contas fixas da casa', 'kit']], falta = passos.filter(p => !p[0]);
  return topo('Olá, ' + esc(qNome(eu.id)), seletor()) + `
  ${falta.length ? `<section class="card pad passos"><b>Para começar em janeiro:</b>${passos.map(p => p[0] ? `<span class="tag ok">${p[1]}: feito</span>` : `<button class="btn sm ${p === falta[0] ? 'pri' : ''}" data-ac="${p[2]}">${p[1]}</button>`).join('')}</section>` : ''}
  <div class="kpis"><section class="hero"><small>Saldo nas contas hoje</small><div class="big">${R(saldo)}</div><em data-lv="patr">Patrimônio: ${R(patr)}</em></section>
   ${kp('Receitas', R(t.rec), dl(t.rec, ant.rec, true) || `<em>${R(t.recPago)} recebido</em>`, `${R(t.recPago)} já recebido em ${mNome(S.mes)}`)}
   ${kp('Despesas', R(t.desp), dl(t.desp, ant.desp, false) || '<em>com cartão e previstas</em>', 'Tudo do mês: pagas, a pagar, previstas e a fatura que vence nele')}
   ${kp('Sobra do mês', R(t.saldo), `<em>${t.rec > 0 ? pc(Math.round(t.saldo / t.rec * 100)) + ' da renda' : 'receitas menos despesas'}</em>`, 'Receitas menos despesas do mês, com o que ainda está previsto', t.saldo < 0 ? 'ou' : 'in')}
   ${kp('Renda comprometida', t.rec > 0 ? pc(Math.round(compr / t.rec * 100)) : '–', `<em>${R(compr)}</em>`, 'Contas fixas, financiamentos e parcelamentos divididos pelas receitas do mês')}
   ${kp('Reserva', dMed > 0 ? (liq / dMed).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' meses' : '–', `<em>${R(liq)} disponível</em>`, 'Quantos meses de despesa cabem no saldo das contas e no que pode ser resgatado agora. Aplicações com vencimento futuro não entram')}
   ${kp('Investimentos', R(inves), at.length ? `<em class="${at.reduce((s, x) => s + x.p.ganho, 0) < 0 ? 'ou' : 'in'}">${R(at.reduce((s, x) => s + x.p.ganho, 0))} de rendimento</em>` : '', 'Valor de hoje já sem os impostos estimados')}</div>
  ${av.length ? `<section class="card atn" aria-label="Pontos de atenção"><ul class="avs">${av.slice(0, 6).map(x => `<li class="${x.c}"><i>${x.c === 'bad' ? '!' : 'i'}</i>${esc(x.t)}</li>`).join('')}</ul></section>` : ''}
  <div class="bi">
   ${cartao('s5', 'Receitas e despesas em ' + ano, grafico(meses, tm), '<div class="lg"><span><i style="background:var(--rec)"></i>Receitas</span><span><i style="background:var(--desp)"></i>Despesas</span></div><button class="btn sm gh" data-tab>' + (S.tab ? 'Gráfico' : 'Tabela') + '</button>')}
   ${cartao('s4', 'Previsão do saldo', temDados ? linhaProj(proj) : vz('Cadastre as contas para ver como o saldo deve ficar nos próximos 12 meses.', 'Cadastrar conta', 'conta'))}
   ${cartao('s3 cal1', 'Dia a dia de ' + MES[+S.mes.slice(5) - 1], calendario(d, S.mes))}
   ${`<section class="card bx1 s4 np apg"><div class="ch"><h3>A pagar até ${dC(limDt)}</h3><b>${R(pend.reduce((s, l) => s + N(l.valor), 0) + fp.reduce((s, f) => s + f.falta, 0))}</b></div>${pend.length ? `<p class="dcp">Toque no círculo para marcar como pago.</p>` : ''}<div class="rol">${fp.map(f => `<div class="it"><span class="mu" style="width:28px;display:grid;place-items:center">${I('cartoes')}</span><button class="tx" data-fat="${f.c.id}|${f.ym}"><b>Fatura ${esc(f.c.nome)}</b><span>vence ${dC(f.vence)}</span></button><div class="v">−${R(f.falta)}${f.vence < h ? '<small class="ou">atrasada</small>' : ''}</div></div>`).join('')}${pend.map(l => itemLanc(l, { data: 1 })).join('')}${fp.length + pend.length ? '' : vz('Nada a pagar nesses dias.')}</div></section>`}
   ${cartao('s4', 'Para onde vai o dinheiro', cats.length ? `<div class="rol">${cats.slice(0, 9).map(([id, v]) => `<div class="ct" ${dica(med[id] ? `${cNome(id)}: média de ${R(med[id])} nos meses anteriores` : cNome(id) + ': ' + R(v))}><div>${esc(cNome(id))}<span>${R(v)} <em class="mu">${pc(Math.round(v / (t.desp || 1) * 100))}</em></span></div>${barra(v, cats[0][1])}</div>`).join('')}</div>` : vz('Nenhuma despesa em ' + mNome(S.mes) + '.', 'Lançar despesa', 'despesa'))}
   ${cartao('s4', 'Composição das despesas', t.desp > 0 ? `<div class="pil">${Object.entries(comp).filter(x => x[1] > 0).map(([k, v]) => `<i style="flex:${v};background:${GASTO[k][1]}" ${dica(`${GASTO[k][0]}: ${R(v)}`)}></i>`).join('')}</div><div class="lgd">${Object.entries(comp).map(([k, v]) => `<div><i class="dot" style="background:${GASTO[k][1]}"></i>${GASTO[k][0]}<b>${R(v)}</b><em>${pc(Math.round(v / t.desp * 100))}</em></div>`).join('')}</div><h3 style="margin:14px 0 4px">Por pessoa</h3>${Object.entries(quem).sort((a, b) => b[1] - a[1]).map(([q, v]) => `<div class="pp">${qm(q || null)}<span>${esc(qNome(q || null))}</span><b>${R(v)}</b><em>${pc(Math.round(v / t.desp * 100))}</em></div>`).join('')}` : vz('Aparece quando houver despesas no mês.'))}
   ${cartao('s3', 'Cartões', D.cartoes.some(c => c.ativo) ? ord(D.cartoes.filter(c => c.ativo)).slice(0, 4).map(c => { const u = K.usadoCartao(d, c, h), f = K.fatura(d, c, S.mes); return `<button class="ct lk" data-fat="${c.id}|${S.mes}"><div>${esc(c.nome)}<span>${R(f.total)}</span></div>${c.limite ? barra(u, c.limite, u / c.limite > .8 ? 'var(--warn)' : '') : ''}<small class="mu">fatura de ${mCurto(S.mes)}${c.limite ? ` · ${pc(Math.round(u / c.limite * 100))} do limite usado` : ''}</small></button>`; }).join('') : vz('Nenhum cartão cadastrado.', 'Cadastrar cartão', 'cartao'))}
   ${cartao('s3', 'Metas do mês', metas.length ? metas.slice(0, 4).map(linhaMeta).join('') : `<div class="vz2"><p>Definam um teto de gasto por categoria.</p><button class="btn sm" data-pl="metas">Definir metas</button></div>`, metas.length ? '<button class="btn sm gh" data-pl="metas">Ajustar</button>' : '')}
   ${cartao('s3', 'Investimentos', at.length ? Object.entries(at.reduce((o, x) => { const g = grupoDe(x.i.tipo); o[g] = (o[g] || 0) + x.p.liquido; return o; }, {})).sort((a, b) => b[1] - a[1]).map(([n, v], _, a) => `<div class="ct"><div>${n}<span>${R(v)}</span></div>${barra(v, a[0][1])}</div>`).join('') : vz('Caixinhas, renda fixa, cripto e outros.', 'Cadastrar investimento', 'inv'), at.length ? '<button class="btn sm gh" data-vv="inv">Abrir</button>' : '')}
   ${cartao('s3', 'Objetivos e patrimônio', (objs.length ? objs.slice(0, 2).map(o => { const g = objGuard(o, inv); return `<div class="ct"><div>${esc(o.nome)}<span>${pc(Math.floor(g / o.alvo * 100))}</span></div>${barra(g, o.alvo, 'var(--rec)')}</div>`; }).join('') : '') + `<div class="pat">${[['Contas', saldo], ['Investimentos', inves], ['Cartões a pagar', -usado], ['Financiamentos', -dev]].map(([n, v]) => `<div><span>${n}</span><b>${R(v)}</b></div>`).join('')}<div class="tt"><b>Patrimônio</b><b data-lv="patr2">${R(patr)}</b></div></div>`, '<button class="btn sm gh" data-pl="objetivos">Objetivos</button>')}
  </div>`;
}
const linhaMeta = ({ c, g }) => { const x = g / c.meta; return `<div class="ct"><div>${esc(c.nome)}<span class="${x > 1 ? 'ou' : ''}">${R(g)} <em class="mu">de ${R(c.meta)}</em></span></div>${barra(g, c.meta, x > 1 ? 'var(--bad)' : x > .85 ? 'var(--warn)' : '')}</div>`; };
const curto = v => Math.abs(v) >= 1e6 ? (v / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi' : Math.abs(v) >= 1e3 ? (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: Math.abs(v) < 1e4 ? 1 : 0 }) + ' mil' : Math.round(v).toLocaleString('pt-BR');
const passo = m => { const p = Math.pow(10, Math.floor(Math.log10(m))), x = m / p; return (x <= 1 ? .5 : x <= 2 ? 1 : x <= 5 ? 2 : 5) * p; };
const cel = () => innerWidth <= 600; // no celular o desenho é mais estreito, para a letra não encolher
function grafico(ms, v) {
  if (S.tab) return `<div class="tb" style="max-height:230px"><table><thead><tr><th>Mês</th><th>Receitas</th><th>Despesas</th><th>Sobra</th></tr></thead><tbody>${ms.map((m, i) => `<tr><td>${mNome(m)}</td><td>${R(v[i].rec)}</td><td>${R(v[i].desp)}</td><td class="${v[i].saldo < 0 ? 'ou' : ''}">${R(v[i].saldo)}</td></tr>`).join('')}</tbody></table></div>`;
  const mx = Math.max(100, ...v.flatMap(t => [t.rec, t.desp])), W = cel() ? 350 : 600, H = 220, L = 44, b = 194, tp = 10, y = n => b - n / mx * (b - tp), lw = (W - L) / 12, ps = passo(mx), bw = Math.min(15, lw / 2 - 4);
  const br = (x, n, c) => { const hh = Math.max(0, n) / mx * (b - tp), r = Math.min(4, hh); return hh < .5 ? '' : `<path d="M${x} ${b}V${b - hh + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${b}z" fill="${c}"/>`; };
  let gr = ''; for (let n = 0; n <= mx * 1.001; n += ps) gr += `<line x1="${L}" x2="${W}" y1="${y(n)}" y2="${y(n)}" stroke="var(--line)"/><text x="${L - 6}" y="${y(n) + 4}" text-anchor="end">${curto(n)}</text>`;
  return `<svg class="gr" viewBox="0 0 ${W} ${H}" role="group" aria-label="Receitas e despesas por mês">${gr}${v.map((t, i) => { const x = L + i * lw + lw / 2; return `<g ${dica(`${mNome(ms[i])}: receitas ${R(t.rec)}, despesas ${R(t.desp)}, sobra ${R(t.saldo)}`)} data-irm="${ms[i]}" opacity="${ms[i] > mesAtual() && ms[i] !== S.mes ? .6 : 1}"><rect x="${L + i * lw + 1}" y="0" width="${lw - 2}" height="${H}" fill="${ms[i] === S.mes ? 'var(--soft)' : 'transparent'}" opacity=".55" rx="8"/>${br(x - bw - 1, t.rec, 'var(--rec)')}${br(x + 1, t.desp, 'var(--desp)')}<text x="${x}" y="${b + 17}" text-anchor="middle">${mCurto(ms[i])}</text></g>`; }).join('')}</svg>`;
}
function linhaProj(p) {
  const vs = p.map(x => x[1]), a = Math.min(0, ...vs), z = Math.max(100, ...vs), W = cel() ? 350 : 480, H = 220, L = 46, b = 194, tp = 22, y = v => b - (v - a) / (z - a) * (b - tp), dx = (W - L - 14) / 11, x = i => L + 6 + i * dx, f = p[11], mi = vs.indexOf(Math.min(...vs)), ps = passo(z - a); let gr = '';
  for (let n = Math.ceil(a / ps) * ps; n <= z * 1.001; n += ps) gr += `<line x1="${L}" x2="${W}" y1="${y(n)}" y2="${y(n)}" stroke="${Math.abs(n) < 1e-6 ? 'var(--muted)' : 'var(--line)'}"/><text x="${L - 6}" y="${y(n) + 4}" text-anchor="end">${curto(n)}</text>`;
  const pt = p.map((q, i) => x(i) + ' ' + y(q[1])).join('L');
  return `<svg class="gr" viewBox="0 0 ${W} ${H}" role="group" aria-label="Saldo previsto no fim de cada mês">${gr}<path d="M${pt}L${x(11)} ${y(0)}L${x(0)} ${y(0)}z" fill="var(--desp)" opacity=".13"/><path d="M${pt}" fill="none" stroke="var(--desp)" stroke-width="2" stroke-linejoin="round"/>${p.map((q, i) => `<g ${dica(`Fim de ${mNome(q[0])}: ${R(q[1])}`)}><rect x="${x(i) - dx / 2}" y="0" width="${dx}" height="${H}" fill="transparent"/>${i === 11 || (i === mi && q[1] < 0) ? `<circle cx="${x(i)}" cy="${y(q[1])}" r="4.5" fill="${q[1] < 0 ? 'var(--bad)' : 'var(--desp)'}" stroke="var(--card)" stroke-width="2"/>` : ''}${i % 2 ? '' : `<text x="${x(i)}" y="${b + 17}" text-anchor="middle">${mCurto(q[0])}</text>`}</g>`).join('')}<text x="${W - 4}" y="${Math.max(12, y(f[1]) - 10)}" text-anchor="end" class="ft">${R(f[1])}</text></svg>`;
}

/* ---------- Lançamentos ---------- */
function tLanc() {
  const d = dd(), fora = d.fora, f = S.fl, tudo = K.doMes({ ...d, fora: null }, S.mes).concat(D.lancamentos.filter(l => l.tipo === 'ajuste' && l.data.slice(0, 7) === S.mes)), q = norm(f.q);
  const ls = tudo.filter(l => (!f.tipo || (f.tipo === 'pend' ? !l.pago && !l.cartao_id && l.tipo !== 'transferencia' : f.tipo === 'cartao' ? l.cartao_id : f.tipo === 'despesa' ? K.sinalDesp(l) : f.tipo === l.tipo && !l.cartao_id)) && (!f.quem || (f.quem === 'casal' ? !l.quem : l.quem === f.quem)) && (!f.cat || (f.cat === '-' ? !l.categoria_id && K.sinalDesp(l) : l.categoria_id === f.cat)) && (!q || norm(l.descricao + ' ' + (l.obs || '') + ' ' + cNome(l.categoria_id)).includes(q))).sort((a, b) => b.data.localeCompare(a.data));
  const t = K.totais(ls.filter(l => !fora.has(l.conta_id))), dias = {}; ls.forEach(l => (dias[l.data] = dias[l.data] || []).push(l));
  const sel = (k, op) => `<select data-fl="${k}" aria-label="Filtro">${op.map(o => `<option value="${o[0]}" ${o[0] === f[k] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  return topo('Lançamentos', seletor() + `<button class="btn" data-ac="csv">${I('baixa')}Planilha</button>`) + `
  <div class="fl">${sel('tipo', [['', 'Todos os tipos'], ['despesa', 'Despesas'], ['receita', 'Receitas'], ['cartao', 'Compras no cartão'], ['transferencia', 'Transferências'], ['pend', 'Só pendentes']])}${sel('quem', [['', 'Todas as pessoas'], ['casal', 'Casal'], ...gente().map(m => [m.id, m.nome.split(' ')[0]])])}${sel('cat', [['', 'Categorias'], ['-', 'Sem categoria'], ...ord(D.categorias).map(c => [c.id, c.nome + (c.tipo === 'receita' ? ' (receita)' : '')])])}<input type="search" data-fl="q" placeholder="Buscar" aria-label="Buscar" value="${esc(f.q)}"></div>
  <div class="kp"><div class="card"><small>Receitas</small><b class="in">${R(t.rec)}</b></div><div class="card"><small>Despesas</small><b>${R(t.desp)}</b></div><div class="card"><small>Sobra</small><b class="${t.saldo < 0 ? 'ou' : ''}">${R(t.saldo)}</b></div></div>
  <section class="card">${Object.entries(dias).map(([dt, l]) => `<div class="dia"><span>${dBR(dt)}, ${SEM[new Date(dt + 'T12:00').getDay()]}</span></div>${l.map(x => itemLanc(x)).join('')}`).join('') || vazio(tudo.length ? 'Nada encontrado com esses filtros.' : 'Nenhum lançamento em ' + mNome(S.mes) + '.', 'Lançar agora', 'despesa')}</section>
  <p class="sml mu" style="margin-top:10px">Compras no cartão aparecem no mês em que a fatura vence. As assinaturas entram 1 dia antes da data.${fora.size ? ' O cartão alimentação aparece na lista, mas não entra nas somas.' : ''}</p>`;
}
function baixarCSV() {
  const ls = K.doMes({ ...dd(), fora: null }, S.mes), c = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v) && !/^-?[\d,]+$/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const linhas = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Valor', 'De quem', 'Conta ou cartão', 'Tipo de transação', 'Parcela', 'Situação', 'Pago em', 'Observação'], ...ls.map(l => [dBR(l.data), l.cartao_id && l.tipo === 'receita' ? 'estorno' : l.tipo, l.descricao, l.tipo === 'transferencia' ? '' : cNome(l.categoria_id), vIn(l.valor), qNome(l.quem), l.cartao_id ? por('cartoes', l.cartao_id)?.nome : por('contas', l.conta_id)?.nome, l.cartao_id ? 'Cartão de crédito' : l.forma, l.parcela ? `${l.parcela} de ${l.parcelas}` : '', l.cartao_id ? 'na fatura' : l.pago ? 'pago' : 'pendente', dBR(l.pago_em), l.obs])];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + linhas.map(l => l.map(c).join(';')).join('\r\n')], { type: 'text/csv' })); a.download = `A2 lancamentos ${S.mes}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5e3);
}

/* ---------- Cartões ---------- */
function tCartoes() {
  const d = dd(), h = hoje(), cs = ord(D.cartoes.filter(c => c.ativo)), arq = D.cartoes.filter(c => !c.ativo);
  if (!cs.length && !arq.length) return topo('Cartões') + `<section class="card">${vazio('Nenhum cartão cadastrado.', 'Cadastrar cartão', 'cartao')}</section>`;
  const c = por('cartoes', S.cartao) || cs[0] || arq[0]; S.cartao = c.id; if (!S.fat) S.fat = K.faturaDe(c, h);
  const f = K.fatura(d, c, S.fat), fechada = f.fecha <= h, prox = Array.from({ length: 6 }, (_, k) => { const m = K.somaMes(S.fat, k + 1); return [m, K.fatura(d, c, m).total]; }), mp = Math.max(1, ...prox.map(x => x[1]));
  return topo('Cartões', `<button class="btn" data-ac="cartao">${I('mais')}Cartão</button><button class="btn pri" data-ac="compra">Lançar compra</button>`) + `
  <div class="c3" style="margin-bottom:14px">${[...cs, ...arq].map(x => { const u = K.usadoCartao(d, x, h); return `<button class="cc ${x.id === c.id ? 'on' : ''}" data-car="${x.id}"><div style="display:flex;justify-content:space-between;gap:8px"><b>${esc(x.nome)}</b>${qm(x.quem)}</div><div><small>${[x.bandeira, x.final && 'final ' + x.final, !x.ativo && 'arquivado'].filter(Boolean).map(esc).join(' · ')}</small><small>Fecha dia ${x.fecha}, vence dia ${x.vence}</small></div><div>${x.limite ? `<small style="margin-bottom:6px">${R(u)} usados de ${R(x.limite)}</small>${barra(u, x.limite)}` : `<small>${R(u)} a pagar no total</small>`}</div></button>`; }).join('')}</div>
  <div class="c2"><section class="card"><div class="pad" style="padding-bottom:12px"><div class="ch"><div class="mes"><button data-ff="-1" aria-label="Fatura anterior">‹</button><b>${mNome(S.fat)}</b><button data-ff="1" aria-label="Próxima fatura">›</button></div><span class="tag ${f.quitada ? 'ok' : f.vence < h && f.falta ? 'bad' : fechada && f.falta ? 'wr' : ''}">${f.quitada && f.pago ? 'Paga' : f.vence < h && f.falta ? 'Atrasada' : fechada && f.falta ? 'Fechada' : !f.total ? 'Sem valor' : 'Aberta'}</span></div>
   <div class="dl"><div><small>Total da fatura</small><b style="font-size:22px">${R(f.total)}</b></div><div><small>${f.pago ? 'Falta pagar' : 'Vencimento'}</small><b>${f.pago ? R(f.falta) : dBR(f.vence)}</b><small>fecha em ${dBR(f.fecha)}</small></div></div>
   ${f.falta > 0 ? `<button class="btn pri" style="width:100%;margin-top:14px" data-ac="pagfat">Registrar pagamento da fatura</button>` : ''}
   ${f.pagto.map(p => `<div style="display:flex;align-items:center;gap:8px;margin-top:10px" class="sml"><span class="in">Pago ${R(p.valor)} em ${dBR(p.data)}${p.conta_id ? ', ' + esc(por('contas', p.conta_id)?.nome) : ''}</span><button class="btn sm gh bad" style="margin-left:auto" data-dpf="${p.id}">Desfazer</button></div>`).join('')}</div>
   ${(cel() && f.itens.length > 12 && S.tdf !== S.fat ? f.itens.slice(0, 8) : f.itens).map(l => itemLanc(l, { semCartao: 1, data: 1 })).join('') + (cel() && f.itens.length > 12 && S.tdf !== S.fat ? `<button class="vt" data-tdf="${S.fat}">Ver as ${f.itens.length} compras</button>` : '') || vazio('Nenhuma compra nesta fatura.')}</section>
  <div class="col"><section class="card pad"><h3 style="margin-bottom:6px">Próximas faturas</h3>${prox.map(([m, v]) => `<div class="ct"><div>${mNome(m)}<span>${R(v)}</span></div>${barra(v, mp)}</div>`).join('')}</section>
  <button class="btn" data-ac="edcartao">Editar ${esc(c.nome)}</button></div></div>`;
}
function formCartao(c) {
  formulario(c ? 'Editar cartão' : 'Novo cartão', [
    { k: 'nome', r: 'Nome do cartão', v: c?.nome, ob: 1, w: 1, pl: 'Ex.: Nubank do Alex' }, { k: 'banco', r: 'Banco', v: c?.banco, ls: BANCOS }, { k: 'bandeira', r: 'Bandeira', t: 'sel', op: [['', 'Não informar'], ...['Visa', 'Mastercard', 'Elo', 'American Express', 'Hipercard', 'Outra'].map(x => [x, x])], v: c?.bandeira },
    { k: 'fecha', r: 'Dia do fechamento', t: 'int', v: c?.fecha, max: 31, ob: 1 }, { k: 'vence', r: 'Dia do vencimento', t: 'int', v: c?.vence, max: 31, ob: 1 },
    { k: 'final', r: '4 últimos números', v: c?.final, mx: 4, h: 'Opcional. Nunca coloque o número inteiro.' }, { k: 'limite', r: 'Limite', t: 'val', v: c?.limite },
    { k: 'conta_id', r: 'Conta que paga a fatura', t: 'sel', op: opContas(), v: c?.conta_id }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: c ? c.quem : eu.id },
    { k: 'n', t: 'nota', v: 'Compra no dia do fechamento já entra na fatura seguinte. Se o seu banco fizer diferente, dá para ajustar em cada compra.' }],
  async o => { if (o.final && !/^\d{4}$/.test(o.final)) throw new Error('Os 4 últimos números precisam ter 4 dígitos.'); if (o.fecha === o.vence) throw new Error('O fechamento e o vencimento não podem ser no mesmo dia.'); const id = c?.id || uid(); if (!c) { S.cartao = id; S.fat = null; } return G(c ? upd('cartoes', id, o) : ins('cartoes', { id, ...o, ativo: true }), 'Cartão salvo.'); },
  { bts: c ? [apagarOuArquivar('cartoes', c, D.lancamentos.some(l => l.cartao_id === c.id) || D.recorrentes.some(l => l.cartao_id === c.id) || D.faturas_pag.some(l => l.cartao_id === c.id), 'cartão')] : [] });
}
function apagarOuArquivar(t, x, usado, nome) {
  if (!x.ativo) return { t: 'Reativar', c: 'l', f: async () => { await G(upd(t, x.id, { ativo: true }), 'Reativado.'); fechar(); } };
  return { t: usado ? 'Arquivar' : 'Excluir', c: 'bad l', f: () => confirma(usado ? 'Arquivar' : 'Excluir', usado ? `<b>${esc(x.nome)}</b> tem registros ligados a ele. Arquivado, sai das listas e o histórico continua.` : `Excluir ${nome} <b>${esc(x.nome)}</b>?`, usado ? 'Arquivar' : 'Excluir', async () => { await G(usado ? upd(t, x.id, { ativo: false }) : del(t, x.id), usado ? 'Arquivado.' : 'Excluído.'); fechar(); }) };
}
function pagarFatura() {
  const c = por('cartoes', S.cartao), f = K.fatura(dd(), c, S.fat);
  formulario('Pagar fatura', [{ k: 'valor', r: 'Valor pago', t: 'val', v: f.falta, g: 1, w: 1, ob: 1 }, { k: 'data', r: 'Data', t: 'data', v: hojeL(), ob: 1 }, { k: 'conta_id', r: 'Saiu de', t: 'sel', op: opContas(), v: c.conta_id || minhaConta() }, { k: 'obs', r: 'Observação', w: 1, t: 'area' }, { k: 'n', t: 'nota', v: 'Se pagar menos que o total, a diferença continua em aberto. Juros e encargos: lance como uma compra no cartão.' }],
    o => G(ins('faturas_pag', { id: uid(), cartao_id: c.id, fatura: S.fat, ...o, quem: eu.id }), 'Pagamento registrado.'), { ok: 'Paguei', antes: `<p><b>${esc(c.nome)}</b>, fatura de ${mNome(S.fat)}</p>` });
}

/* ---------- Contas ---------- */
function tContas() {
  const d = dd(), cs = ord(D.contas.filter(c => c.ativo)), arq = D.contas.filter(c => !c.ativo), cb = cs.filter(c => !ehVale(c)), tot = cb.reduce((s, c) => s + K.saldoConta(d, c), 0);
  const cx = c => { const s = K.saldoConta(d, c); return `<section class="card pad grid"><div class="ch" style="margin:0"><h3>${esc(c.nome)}</h3>${qm(c.quem)}</div><p class="mu sml">${[c.banco, CONTA[c.tipo], !c.ativo && 'arquivada'].filter(Boolean).map(esc).join(' · ')}</p><b style="font-size:23px" class="${s < 0 ? 'ou' : ''}">${R(s)}</b><div style="display:flex;gap:8px"><button class="btn sm" data-aj="${c.id}">Acertar saldo</button><button class="btn sm gh" data-ec="${c.id}">Editar</button></div></section>`; };
  return topo('Contas', `<button class="btn" data-ac="transferencia">Transferir</button><button class="btn pri" data-ac="conta">${I('mais')}Conta</button>`) + (cs.length ? `<div class="kp"><div class="card"><small>Saldo somado</small><b>${R(tot)}</b></div>${[...gente().map(m => m.id), null].map(q => { const l = cb.filter(c => (c.quem || null) === q); return l.length ? `<div class="card"><small>${esc(qNome(q))}</small><b>${R(l.reduce((s, c) => s + K.saldoConta(d, c), 0))}</b></div>` : ''; }).join('')}</div><div class="c3">${cs.map(cx).join('')}${arq.map(cx).join('')}</div>` : `<section class="card">${vazio('Nenhuma conta cadastrada. Comece pelo saldo que vocês têm hoje em cada banco e em dinheiro.', 'Cadastrar conta', 'conta')}</section>${arq.length ? `<div class="c3" style="margin-top:14px">${arq.map(cx).join('')}</div>` : ''}`);
}
function formConta(c) {
  formulario(c ? 'Editar conta' : 'Nova conta', [{ k: 'nome', r: 'Nome da conta', v: c?.nome, ob: 1, w: 1, pl: 'Ex.: Itaú da casa' }, { k: 'banco', r: 'Banco', v: c?.banco, ls: BANCOS }, { k: 'tipo', r: 'Tipo', t: 'sel', op: Object.entries(CONTA), v: c?.tipo || 'corrente' },
    { k: 'saldo_inicial', r: 'Saldo de partida', t: 'val', v: c?.saldo_inicial ?? '', ob: 1, zero: 1, neg: 1, pl: '0,00' }, { k: 'saldo_data', r: 'Na data', t: 'data', v: c?.saldo_data || hojeL(), ob: 1 }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: c ? c.quem : eu.id },
    { k: 'n', t: 'nota', v: 'O app soma e desconta tudo o que for pago dessa data em diante, inclusive no mesmo dia.' }],
  o => G(c ? upd('contas', c.id, o) : ins('contas', { id: uid(), ...o, ativo: true }), 'Conta salva.'), { bts: c ? [apagarOuArquivar('contas', c, ['lancamentos', 'cartoes', 'recorrentes', 'financiamentos', 'faturas_pag', 'inv_mov'].some(t => D[t].some(x => x.conta_id === c.id || x.conta_destino === c.id)), 'conta')] : [] });
}
function acertarSaldo(c) {
  const s = K.saldoConta(dd(), c);
  formulario('Acertar saldo', [{ k: 'novo', r: 'Saldo que aparece no banco agora', t: 'val', v: s, g: 1, w: 1, ob: 1, zero: 1, neg: 1 }], async o => { const dif = K.r2(o.novo - s); if (!dif) return toast('O saldo já está certo.'); return G(ins('lancamentos', { id: uid(), tipo: 'ajuste', descricao: 'Acerto de saldo: ' + c.nome, valor: dif, data: hojeL(), pago: true, pago_em: hojeL(), conta_id: c.id, quem: eu.id }), 'Saldo acertado.'); }, { antes: `<p><b>${esc(c.nome)}</b> <span class="mu">no app: ${R(s)}</span></p>`, depois: '<p class="nt">A diferença fica registrada como acerto e não entra nas receitas nem nas despesas.</p>' });
}

/* ---------- Investimentos ---------- */
function tInv() {
  if (S.iv === 'caixinhas') return tCaixinhas(); if (S.iv === 'cripto') return tCripto();
  const l = invTot().filter(x => S.invArq || x.i.ativo).sort((a, b) => b.p.bruto - a.p.bruto), at = l.filter(x => x.i.ativo), so = k => at.reduce((s, x) => s + x.p[k], 0), gr = {}, ins_ = {};
  if (!D.investimentos.length) return topo('Investimentos') + abasInv() + `<section class="card">${vazio('Nenhum investimento cadastrado. Caixinhas e criptomoedas têm abas próprias.', 'Cadastrar investimento', 'inv')}</section>`;
  at.forEach(x => { const g = grupoDe(x.i.tipo); gr[g] = (gr[g] || 0) + x.p.bruto; ins_[x.i.instituicao || 'Não informado'] = (ins_[x.i.instituicao || 'Não informado'] || 0) + x.p.bruto; });
  const ult = D.indices?.[12]?.slice(-1)[0]?.[0], lst = (o, c) => { const e = Object.entries(o).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); return e.map(([n, v]) => `<div class="ct"><div>${esc(n)}<span>${R(v)} <em class="mu" style="font-style:normal">${pc(Math.round(v / (so('bruto') || 1) * 1000) / 10)}</em></span></div>${barra(v, e[0][1], c)}</div>`).join('') || '<p class="mu">Sem saldo.</p>'; };
  return topo('Investimentos', `<button class="btn pri" data-ac="inv">${I('mais')}Investimento</button>`) + abasInv() + `
  <div class="kp"><div class="card"><small>Valor hoje</small><b data-lv="g1">${R(so('bruto'))}</b></div><div class="card"><small>Já sem impostos</small><b data-lv="g2">${R(so('liquido'))}</b></div><div class="card"><small>Aplicado</small><b>${R(so('aplicado'))}</b></div><div class="card"><small>Rendimento</small><b data-lv="g3" class="${so('ganho') < 0 ? 'ou' : 'in'}">${R(so('ganho'))}</b></div></div>
  ${at.some(x => x.p.semIndice) ? '<p class="nt er" style="margin-bottom:14px">Os índices do Banco Central ainda não foram carregados neste aparelho. Os valores automáticos aparecem sem rendimento até haver internet.</p>' : ''}
  <div class="c2"><section class="card">${l.map(({ i, p }) => `<div class="it cl" data-inv="${i.id}" tabindex="0" role="button"><div class="tx"><b>${esc(i.nome)}</b><span>${esc([TP[i.tipo]?.[1], i.instituicao, taxaTxt(i)].filter(Boolean).join(' · '))}</span>${i.obs ? `<span class="ob">${I('nota')}${esc(i.obs)}</span>` : ''}${p.venceu ? '<span class="av">Venceu em ' + dBR(i.vencimento) + '</span>' : ''}</div>${qm(i.quem)}<div class="v" data-lv="v${i.id}">${R(p.bruto)}<small class="${p.ganho < 0 ? 'ou' : 'in'}">${p.ganho < 0 ? '' : '+'}${R(p.ganho)}${p.aplicado ? ' (' + pc(p.ganho / p.aplicado * 100) + ')' : ''}</small></div></div>`).join('') || vazio('Nenhum investimento ativo.')}</section>
  <div class="col"><section class="card pad"><h3>Por tipo</h3>${lst(gr, 'var(--desp)')}</section><section class="card pad"><h3>Por banco ou corretora</h3>${lst(ins_, 'var(--cy)')}</section>
  <p class="nt">Os valores automáticos são estimativas${ult ? ' com índices até ' + dBR(ult) : ''} e podem diferir um pouco do banco. O Tesouro Direto é calculado como se fosse até o vencimento, sem a oscilação diária de preço. Quando quiser, informe o saldo real no investimento.</p>
  ${D.investimentos.some(i => !i.ativo) ? `<button class="btn gh" data-ac="invarq">${S.invArq ? 'Esconder' : 'Mostrar'} encerrados</button>` : ''}</div></div>`;
}
function formInv(i) {
  const tp = i?.tipo || 'cdb', c0 = i?.calculo || 'cdi', dt = i ? D.inv_mov.filter(m => m.investimento_id === i.id && m.tipo === 'aporte').map(m => m.data).sort()[0] || hoje() : hoje(); let nomeAuto = !i, irAuto = !i;
  const cs = [{ k: 'tipo', r: 'Tipo', t: 'sel', gr: TIPOS, v: tp, w: 1 }, { k: 'nome', r: 'Nome', v: i?.nome || 'CDB', ob: 1 }, { k: 'instituicao', r: 'Banco ou corretora', v: i?.instituicao, ls: BANCOS },
    { k: 'calculo', r: 'Como rende', t: 'sel', op: Object.entries(CALC), v: c0 }, { k: 'taxa', r: 'Taxa (%)', t: 'num', v: i ? i.taxa : 100, h: ' ', se: f => !['manual', 'poupanca'].includes(f.calculo) }];
  if (!i) cs.push({ k: 'valor', r: 'Valor aplicado', t: 'val', ob: 1, pl: '0,00' }, { k: 'data', r: 'Data da aplicação', t: 'data', v: dt, ob: 1 }, { k: 'atual', r: 'Valor hoje', t: 'val', h: 'Se for diferente do aplicado.', se: f => f.calculo === 'manual' }, { k: 'conta_id', r: 'Descontar de', t: 'sel', op: opContas('Não descontar de nenhuma conta'), v: '', h: 'Use se o dinheiro saiu de uma conta depois do saldo de partida dela.' });
  cs.push({ k: 'vencimento', r: 'Vencimento', t: 'data', v: i?.vencimento, h: 'Vazio se não tem.' }, { k: 'liquidez', r: 'Resgate', t: 'sel', op: [['', 'Não informar'], ['diaria', 'A qualquer momento'], ['vencimento', 'Só no vencimento'], ['carencia', 'Depois da carência']], v: i?.liquidez }, { k: 'ir', r: 'Imposto de renda', t: 'sel', op: Object.entries(IRT), v: i?.ir || 'regressiva', w: 1 },
    { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: i ? i.quem : eu.id }, { k: 'objetivo_id', r: 'Guardado para', t: 'sel', op: [['', 'Nenhum objetivo'], ...D.objetivos.filter(o => o.ativo).map(o => [o.id, o.nome])], v: i?.objetivo_id }, { k: 'obs', r: 'Observação', v: i?.obs, w: 1 });
  const dica = el => { const s = $('[data-c="taxa"] small'); if (s) s.textContent = { cdi: 'Ex.: 110 para 110% do CDI.', cdi_mais: 'Só o que vem depois do CDI. Ex.: 1,5.', selic: 'Só o que vem depois da Selic. Pode ser 0.', pre: 'Taxa ao ano. Ex.: 13,2.', ipca: 'Só o que vem depois do IPCA. Ex.: 6,5.' }[el.calculo.value] || ''; };
  formulario(i ? 'Editar investimento' : 'Novo investimento', cs, async o => {
    const { valor, data, atual, conta_id, ...r } = o; r.taxa = r.taxa || 0; if (r.vencimento && data && r.vencimento <= data) throw new Error('O vencimento precisa ser depois da aplicação.');
    if (!i && data > hoje()) throw new Error('A data da aplicação está no futuro.'); if (r.calculo === 'cdi' && !r.taxa) throw new Error('Informe quantos % do CDI. Ex.: 100.');
    if (i) await G(upd('investimentos', i.id, r), 'Investimento salvo.');
    else { const id = uid(), ops = [ins('investimentos', { id, ...r, ativo: true }), ins('inv_mov', { id: uid(), investimento_id: id, tipo: 'aporte', data, valor, conta_id })]; if (atual != null && atual !== valor) ops.push(ins('inv_mov', { id: uid(), investimento_id: id, tipo: 'saldo', data: hoje(), valor: atual })); await G(ops, 'Investimento salvo.'); }
    Dados.indices(A2_CONFIG.url);
  }, { muda: (n, el) => { if (n === 'nome') nomeAuto = false; if (n === 'ir') irAuto = false; if (n === 'tipo') { const t = TP[el.tipo.value]; el.calculo.value = t[2]; el.taxa.value = t[3] ?? 0; if (nomeAuto) el.nome.value = t[1].replace(/ \/.*| \(.*/, ''); irAuto = true; } if (irAuto && (n === 'tipo' || n === 'data')) el.ir.value = K.regraIR(el.tipo.value, el.data?.value || dt); dica(el); }, pronto: fm => dica(fm.elements),
    bts: i ? [{ t: i.ativo ? 'Encerrar' : 'Reativar', c: 'l', f: async () => { await G(upd('investimentos', i.id, { ativo: !i.ativo }), i.ativo ? 'Encerrado: sai dos totais.' : 'Reativado.'); fechar(); } }, { t: 'Excluir', c: 'bad', f: () => confirma('Excluir investimento', `Excluir <b>${esc(i.nome)}</b> e todos os movimentos dele? Se foi só resgatado, prefira Encerrar.`, 'Excluir', async () => { await G(del('investimentos', i.id), 'Excluído.'); fechar(); }) }] : [] });
}
const qt = v => N(v).toLocaleString('pt-BR', { maximumFractionDigits: 8 });
const MV = { aporte: 'Aplicação', resgate: 'Resgate', saldo: 'Saldo informado', rendimento: 'Dividendo ou juros recebidos' };
/* ---------- gráfico de cada criptomoeda ---------- */
const VC = { modo: 'saldo', per: 90 };
function serieCripto(i, hist) {
  const h = hoje(), agora = D.cot[i.moeda]?.brl, l = hist.filter(k => k[0] < h || !agora), ini = D.inv_mov.filter(m => m.investimento_id === i.id).map(m => m.data).sort()[0]; if (agora) l.push([h, N(agora)]);
  const s = l.slice(-VC.per - 1).map(([d, v]) => ({ d, preco: v })); if (VC.modo === 'preco') return s.map(p => ({ ...p, v: p.preco }));
  return s.filter(p => ini && p.d >= ini).map(p => { const q = K.posicao(i, D.inv_mov, { cot: { [i.moeda]: { brl: p.preco } } }, p.d); return { ...p, v: q.bruto, custo: q.aplicado }; });
}
function graficoCripto(i, hist) {
  const s = serieCripto(i, hist), sal = VC.modo === 'saldo', bt = (k, v, n) => `<button type="button" data-${k}="${v}" class="${String(VC[k === 'vcm' ? 'modo' : 'per']) === String(v) ? 'on' : ''}" aria-pressed="${String(VC[k === 'vcm' ? 'modo' : 'per']) === String(v)}">${n}</button>`;
  const cab = `<div class="gcf"><div class="seg">${bt('vcm', 'saldo', 'Meu saldo')}${bt('vcm', 'preco', 'Preço da moeda')}</div><div class="seg">${bt('vcp', 7, '7 dias')}${bt('vcp', 30, '30 dias')}${bt('vcp', 90, '3 meses')}${bt('vcp', 365, '1 ano')}</div></div>`;
  if (s.length < 2) return cab + `<div class="vz2"><p>${sal ? 'O gráfico do saldo aparece a partir do dia seguinte à primeira compra.' : 'Não há histórico para mostrar.'}</p></div>`;
  const W = cel() ? 350 : 520, H = 210, L = 56, Rg = 10, b = 180, tp = 12, n = s.length - 1, vs = s.flatMap(p => sal ? [p.v, p.custo] : [p.v]); let a = Math.min(...vs), z = Math.max(...vs); const f = (z - a || z || 1) * .08; a = Math.max(0, a - f); z += f;
  const x = k => L + k / n * (W - L - Rg), y = v => b - (v - a) / (z - a) * (b - tp), ps = passo((z - a) / 1.9), dec = ps < 1 ? 2 : ps < 10 && ps % 1 ? 1 : 0, eixo = v => z >= 1e4 ? (v / 1e3).toLocaleString('pt-BR', { maximumFractionDigits: ps < 100 ? 2 : ps < 1e3 ? 1 : 0 }) + ' mil' : v.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
  let gr = ''; for (let v = Math.ceil(a / ps) * ps; v <= z; v += ps) gr += `<line x1="${L}" x2="${W - Rg}" y1="${y(v)}" y2="${y(v)}" stroke="var(--line)"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${eixo(v)}</text>`;
  const ln = k => 'M' + s.map((p, j) => x(j).toFixed(1) + ' ' + y(p[k]).toFixed(1)).join('L'), comp = D.inv_mov.filter(m => m.investimento_id === i.id && m.tipo === 'aporte' && m.data >= s[0].d).map(m => s.findIndex(p => p.d >= m.data)).filter(k => k >= 0);
  const mk = [...new Set(comp)].map(k => `<circle cx="${x(k)}" cy="${y(s[k].v)}" r="4.5" fill="var(--c3)" stroke="var(--card)" stroke-width="2"/>`).join(''), dts = [0, Math.round(n / 2), n].filter((k, j, l) => l.indexOf(k) === j);
  return cab + `<div class="gcl" aria-live="polite"></div><svg class="gr gcx" viewBox="0 0 ${W} ${H}" tabindex="0" role="img" aria-label="${sal ? 'Valor do meu saldo em ' : 'Preço de '}${esc(i.nome)}, de ${dBR(s[0].d)} a ${dBR(s[n].d)}. Use as setas para ver cada dia.">${gr}${sal ? `<path d="${ln('custo')}" fill="none" stroke="var(--muted)" stroke-width="1.6" stroke-dasharray="5 4"/>` : `<path d="${ln('v')}L${x(n)} ${b}L${x(0)} ${b}z" fill="var(--desp)" opacity=".1"/>`}<path d="${ln('v')}" fill="none" stroke="var(--desp)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${mk}<g class="mira"><line y1="${tp}" y2="${b}" stroke="var(--muted)"/><circle r="5" fill="var(--desp)" stroke="var(--card)" stroke-width="2"/></g>${dts.map(k => `<text x="${x(k)}" y="${H - 9}" text-anchor="${k === 0 ? 'start' : k === n ? 'end' : 'middle'}">${VC.per > 90 ? mCurto(s[k].d.slice(0, 7)) + '/' + s[k].d.slice(2, 4) : dC(s[k].d)}</text>`).join('')}</svg>
  <div class="lg gcg"><span><i style="background:var(--desp)"></i>${sal ? 'Quanto vale' : 'Preço'}</span>${sal ? '<span><i class="tr"></i>Quanto custou</span>' : ''}${comp.length ? '<span><i style="background:var(--c3);border-radius:50%"></i>Compra</span>' : ''}</div>
  <details><summary class="sml">Ver em tabela</summary><div class="tb" style="max-height:220px"><table><thead><tr><th>Dia</th>${sal ? '<th>Vale</th><th>Custou</th><th>Resultado</th>' : '<th>Preço</th>'}</tr></thead><tbody>${[...s].reverse().map(p => `<tr><td>${dBR(p.d)}</td><td>${R(p.v)}</td>${sal ? `<td>${R(p.custo)}</td><td class="${p.v < p.custo ? 'ou' : 'in'}">${R(p.v - p.custo)}</td>` : ''}</tr>`).join('')}</tbody></table></div></details>`;
}
async function ligarGrafCripto(i) {
  const cx = $('#gcripto'); let hist; try { hist = await Dados.historico(i.moeda); } catch (e) { if (cx?.isConnected) cx.innerHTML = '<p class="nt">O gráfico precisa de internet. O histórico de preços não pôde ser carregado agora.</p>'; return; }
  const pinta = () => {
    if (!cx.isConnected) return; const s = serieCripto(i, hist), n = s.length - 1, sal = VC.modo === 'saldo'; cx.innerHTML = graficoCripto(i, hist);
    $$('[data-vcm]', cx).forEach(b => b.onclick = () => { VC.modo = b.dataset.vcm; pinta(); }); $$('[data-vcp]', cx).forEach(b => b.onclick = () => { VC.per = +b.dataset.vcp; pinta(); });
    const g = $('.gcx', cx); if (!g) return; const mira = $('.mira', g), W = g.viewBox.baseVal.width, L = 56, Rg = 10, pts = $$('path', g).pop().getAttribute('d').slice(1).split('L').map(p => p.split(' ').map(Number)); let k = n;
    const mostra = (j, fixo) => { k = Math.max(0, Math.min(n, j)); const p = s[k], ref = sal ? p.custo : s[0].v, df = p.v - ref; mira.style.display = fixo ? 'none' : ''; mira.firstChild.setAttribute('x1', pts[k][0]); mira.firstChild.setAttribute('x2', pts[k][0]); mira.lastChild.setAttribute('cx', pts[k][0]); mira.lastChild.setAttribute('cy', pts[k][1]);
      $('.gcl', cx).innerHTML = `<b>${R(p.v)}</b><span class="${df < 0 ? 'ou' : 'in'}">${df < 0 ? '▼' : '▲'} ${R(Math.abs(df))}${ref ? ' (' + pc(Math.abs(df / ref * 100)) + ')' : ''}</span><small>${k === n && fixo ? 'agora' : dBR(p.d)}${sal ? ', sobre o que custou' : ', no período'}</small>`; };
    const mv = e => { const r = g.getBoundingClientRect(); mostra(Math.round(((e.clientX - r.left) / r.width * W - L) / (W - L - Rg) * n)); };
    g.onpointermove = g.onpointerdown = mv; g.onpointerleave = e => { if (e.pointerType === 'mouse') mostra(n, true); }; g.onblur = () => mostra(n, true); g.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.preventDefault(); mostra(k + d); } }; mostra(n, true);
  };
  pinta();
}
function verInv(id) {
  const i = por('investimentos', id); if (i.calculo === 'caixinha') return verCaixinha(i); const p = K.posicao(i, D.inv_mov, PX(), hoje()), ms = D.inv_mov.filter(m => m.investimento_id === id).sort((a, b) => b.data.localeCompare(a.data)), x = (n, v, c = '') => `<div><small>${n}</small><b class="${c}">${v}</b></div>`;
  janela(i.nome, `<p class="mu">${esc([TP[i.tipo]?.[1], i.instituicao, taxaTxt(i), qNome(i.quem)].filter(Boolean).join(' · '))}</p>${i.calculo === 'cripto' ? '<div id="gcripto"><div class="vz2"><p>Carregando o gráfico…</p></div></div>' : ''}<div class="dl">${x(i.calculo === 'manual' ? 'Valor informado' : i.calculo === 'cripto' ? 'Valor pela cotação' : 'Valor estimado hoje', R(p.bruto))}${x('Já sem impostos', R(p.liquido))}${x('Aplicado', R(p.aplicado))}${x('Rendimento', R(p.ganho) + (p.aplicado ? ' (' + pc(p.ganho / p.aplicado * 100) + ')' : ''), p.ganho < 0 ? 'ou' : 'in')}${i.calculo === 'cripto' ? x('Quantidade', qt(p.qtd) + ' ' + esc(i.moeda)) + x('Preço médio pago', R(p.medio)) + x('Cotação agora', p.preco ? R(p.preco) : 'sem cotação') + (p.realizado ? x('Resultado das vendas', R(p.realizado), p.realizado < 0 ? 'ou' : 'in') : '') : x('Imposto estimado', R(p.imposto))}${i.vencimento ? x('Vencimento', dBR(i.vencimento)) : ''}${p.recebido ? x('Dividendos e juros recebidos', R(p.recebido)) : ''}${p.ultSaldo ? x('Saldo informado em', dBR(p.ultSaldo)) : ''}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-mv="aporte">${i.calculo === 'cripto' ? 'Comprar mais' : 'Aplicar mais'}</button><button type="button" class="btn sm" data-mv="resgate">${i.calculo === 'cripto' ? 'Vender' : 'Resgatar'}</button>${i.calculo === 'cripto' ? '<button type="button" class="btn sm" data-mv="recompensa">Recompensa recebida</button>' : '<button type="button" class="btn sm" data-mv="saldo">Informar saldo real</button>'}${['Bolsa e outros', 'Crédito privado', 'Fundos e previdência', 'Tesouro Direto'].some(g => TIPOS[g].some(t => t[0] === i.tipo)) ? '<button type="button" class="btn sm" data-mv="rendimento">Dividendo ou juros</button>' : ''}</div>
  <div class="card">${ms.map(m => `<div class="it"><div class="tx"><b>${MV[m.tipo]}</b><span>${dBR(m.data)}${m.conta_id ? ' · ' + esc(por('contas', m.conta_id)?.nome) : ''}${m.liquido != null ? ' · caiu ' + R(m.liquido) : ''}${m.qtd != null ? ' · ' + qt(m.qtd) + ' ' + esc(i.moeda) : ''}</span>${m.obs ? `<span class="ob">${I('nota')}${esc(m.obs)}</span>` : ''}</div><div class="v">${R(m.valor)}</div><button type="button" class="rd" data-dm="${m.id}" aria-label="Excluir movimento">${I('x')}</button></div>`).join('') || vazio('Sem movimentos.')}</div>`, [{ t: 'Editar', f: () => i.calculo === 'cripto' ? formMoeda(i) : formInv(i) }, { t: 'Fechar', c: 'pri', f: fechar }]);
  if (i.calculo === 'cripto') ligarGrafCripto(i);
  $$('[data-mv]').forEach(b => b.onclick = () => formMov(i, b.dataset.mv, p)); $$('[data-dm]').forEach(b => b.onclick = () => confirma('Excluir movimento', 'Excluir este movimento? O valor do investimento será recalculado.', 'Excluir', async () => { await G(del('inv_mov', b.dataset.dm), 'Excluído.'); verInv(id); }));
}
function formMov(i, tp, p) {
  if (i.calculo === 'cripto') return movCripto(i, tp, p); if (i.calculo === 'caixinha') return movCaixinha(i, tp, p); const auto = i.calculo !== 'manual'; let tocou = false;
  const cs = [{ k: 'valor', r: { aporte: 'Valor aplicado', resgate: 'Valor que sai do investimento', saldo: 'Saldo bruto que aparece no banco', rendimento: 'Valor recebido' }[tp], t: 'val', g: 1, w: 1, ob: 1, zero: tp === 'saldo', v: tp === 'saldo' ? p.bruto : '' }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }];
  if (tp === 'resgate') cs.push({ k: 'liquido', r: 'Valor que caiu na conta', t: 'val', h: auto ? 'Estimativa já sem imposto. Corrija pelo valor do banco.' : 'Já sem o imposto. Vazio se for igual.' });
  if (tp !== 'saldo') cs.push({ k: 'conta_id', r: tp === 'aporte' ? 'Saiu de' : 'Entrou em', t: 'sel', op: opContas('Nenhuma conta'), v: tp === 'aporte' ? '' : minhaConta() });
  cs.push({ k: 'obs', r: 'Observação', w: 1, t: 'area' });
  formulario(MV[tp], cs, async o => { if (o.data > hoje()) throw new Error('A data está no futuro.'); if (tp === 'resgate') { if (o.data === hoje() && o.valor > p.bruto + .01) throw new Error(`O investimento tem ${R(p.bruto)}. Se o banco mostra mais, informe antes o saldo real.`); if (o.liquido > o.valor) throw new Error('O valor que caiu na conta não pode ser maior que o resgate.'); }
    await G(ins('inv_mov', { id: uid(), investimento_id: i.id, tipo: tp, data: o.data, valor: o.valor, liquido: o.liquido ?? null, conta_id: o.conta_id || null, obs: o.obs }), 'Movimento salvo.'); Dados.indices(A2_CONFIG.url); }, {
    pronto: fm => { const el = fm.elements; if (tp === 'resgate') { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = 'Resgatar tudo: ' + R(p.bruto); b.style.cssText = 'grid-column:1/-1;justify-self:start'; b.onclick = () => { el.valor.value = vIn(p.bruto); tocou = false; fm.dispatchEvent(new Event('input')); }; $('[data-c="valor"]', fm).after(b); } fm.dispatchEvent(new Event('input')); },
    muda: (n, el) => { const v = lerValor(el.valor.value) || 0; if (n === 'liquido') tocou = true; if (tp === 'resgate' && auto && !tocou) el.liquido.value = v ? vIn(K.liquidoResgate(i, D.inv_mov, PX(), hoje(), Math.min(v, p.bruto))) : ''; } });
}

/* ---------- Caixinhas ---------- */
const abasInv = () => `<div class="seg" style="margin-bottom:14px">${[['geral', 'Todos'], ['caixinhas', 'Caixinhas'], ['cripto', 'Criptomoedas']].map(([k, n]) => `<button data-iv="${k}" class="${S.iv === k ? 'on' : ''}">${n}</button>`).join('')}</div>`;
const botaoArq = c => D.investimentos.some(i => !i.ativo && i.calculo === c) ? `<button class="btn gh" data-ac="invarq">${S.invArq ? 'Esconder' : 'Mostrar'} encerradas</button>` : '';
function tCaixinhas() {
  const l = invTot().filter(x => x.i.calculo === 'caixinha' && (S.invArq || x.i.ativo)).sort((a, b) => b.p.bruto - a.p.bruto), at = l.filter(x => x.i.ativo), so = k => at.reduce((s, x) => s + x.p[k], 0), h = hoje();
  return topo('Investimentos', `<button class="btn pri" data-ac="caixinha">${I('mais')}Caixinha</button>`) + abasInv() + (l.length ? `<div class="kp"><div class="card"><small>Guardado hoje</small><b>${R(so('bruto'))}</b></div><div class="card"><small>Já sem impostos</small><b>${R(so('liquido'))}</b></div><div class="card"><small>Depositado</small><b>${R(so('aplicado'))}</b></div><div class="card"><small>Rendimento</small><b class="in">${R(so('ganho'))}</b></div></div>
  ${agendaVenc(at)}<div class="c3">${l.map(({ i, p }) => { const fimT = i.turbo_ate && i.turbo_ate < h, pas = i.limite ? K.r2(p.livre - i.limite) : 0, pl = p.lotes.filter(l => l.taxa); return `<section class="card caixa" style="--cx:${esc(i.cor || '#2f7bff')}"><button class="cxh" data-inv="${i.id}"><span class="cxi">${I('caixa')}</span><span><b>${esc(i.nome)}</b><small>${esc([i.instituicao, !i.ativo && 'encerrada'].filter(Boolean).join(' · '))}</small></span>${qm(i.quem)}</button>
    <div class="cxv"><b>${R(p.bruto)}</b><span class="in">+${R(p.ganho)}</span></div>
    ${i.meta ? `<div class="ct"><div>Meta de ${R(i.meta)}<span>${pc(Math.floor(p.bruto / i.meta * 100))}</span></div>${barra(p.bruto, i.meta, 'var(--rec)')}</div>` : ''}
    ${i.limite ? `<div class="ct"><div>Limite de ${R(i.limite)}<span class="${pas > 0 ? 'av' : ''}">${pas > 0 ? 'passou ' + R(pas) : 'cabem ' + R(-pas)}</span></div>${barra(p.livre, i.limite, pas > 0 ? 'var(--warn)' : '')}</div>` : ''}
    ${pl.length ? `<div class="lts">${ordL(pl).slice(0, 4).map(l => `<div><b>${pc(l.taxa)} CDI</b><span class="${l.venceu ? 'ou' : ''}">${l.venceu ? 'venceu' : 'vence'} ${dBR(l.venc)}</span><b>${R(l.valor)}</b></div>`).join('')}${p.livre > 0 ? `<div><b>Livre</b><span>a qualquer momento</span><b>${R(p.livre)}</b></div>` : ''}</div>${pl.length > 4 ? `<button class="btn sm gh" data-inv="${i.id}">Ver as ${pl.length} aplicações</button>` : ''}` : ''}
    <p class="sml mu">${pl.length ? 'O dinheiro sem vencimento rende ' : 'Rende '}${pc(fimT ? i.taxa_base : i.taxa)} do CDI${i.limite && !fimT ? `; acima do limite, ${pc(i.taxa_base)}` : ''}.${i.turbo_ate ? fimT ? ` O percentual maior acabou em ${dBR(i.turbo_ate)}.` : ` Válido até ${dBR(i.turbo_ate)}, depois ${pc(i.taxa_base)}.` : ''}</p>${i.obs ? `<p class="ob">${I('nota')}${esc(i.obs)}</p>` : ''}${p.semIndice ? '<p class="sml av">Sem os índices do CDI neste aparelho.</p>' : ''}
    <div class="cxb"><button class="btn sm pri" data-mvi="aporte|${i.id}">Guardar</button><button class="btn sm" data-mvi="resgate|${i.id}" ${p.bruto > 0 ? '' : 'disabled'}>Resgatar</button><button class="btn sm gh" data-inv="${i.id}">Detalhes</button></div></section>`; }).join('')}</div><p class="nt" style="margin-top:14px">O rendimento é estimado com o CDI do Banco Central. Se o banco mostrar um valor diferente, use “Informar saldo real” em Detalhes. ${botaoArq('caixinha')}</p>` : `<section class="card">${vazio('Separem o dinheiro por finalidade, cada caixinha com o seu rendimento, limite e meta.', 'Criar caixinha', 'caixinha')}${botaoArq('caixinha')}</section>`);
}
const MODELO = { comum: ['Caixinha comum: 100% do CDI', 100, null], t115: ['Turbo: 115% do CDI, limite de R$ 5.000', 115, 5000], t120: ['Turbo Nubank+ ou Ultravioleta: 120%, limite de R$ 10.000', 120, 10000], outra: ['Definir tudo eu mesmo', null, null] };
function formCaixinha(i) {
  formulario(i ? 'Ajustar caixinha' : 'Nova caixinha', [
    ...(i ? [] : [{ k: 'mod', r: 'Modelo', t: 'sel', w: 1, op: Object.entries(MODELO).map(([k, m]) => [k, m[0]]), h: 'Preenche os campos abaixo; todos podem ser mudados. Confira os valores no app do banco.' }]),
    { k: 'nome', r: 'Nome', v: i?.nome, ob: 1, pl: 'Ex.: Reserva, Viagem' }, { k: 'instituicao', r: 'Banco', v: i?.instituicao || 'Nubank', ls: BANCOS },
    { k: 'taxa', r: 'Rendimento (% do CDI)', t: 'num', v: i ? i.taxa : 100, ob: 1 }, { k: 'limite', r: 'Limite desse rendimento', t: 'val', v: i?.limite, h: 'Vazio se não tem limite.' },
    { k: 'taxa_base', r: 'Rendimento normal (% do CDI)', t: 'num', v: i ? i.taxa_base : 100, ob: 1, zero: 1, h: 'Vale acima do limite e depois do prazo.' }, { k: 'turbo_ate', r: 'Rendimento maior vale até', t: 'data', v: i?.turbo_ate, h: 'Vazio se não acaba. Mude aqui quando renovar.' },
    { k: 'meta', r: 'Meta de quanto juntar', t: 'val', v: i?.meta, h: 'Opcional.' }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: i ? i.quem : eu.id },
    ...(i ? [] : [{ k: 'valor', r: 'Valor guardado agora', t: 'val', h: 'Pode começar vazia.' }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1, se: f => !!f.valor }, { k: 'conta_id', r: 'Descontar de', t: 'sel', op: opContas('Não descontar de nenhuma conta'), v: '', se: f => !!f.valor }]),
    { k: 'objetivo_id', r: 'Guardada para', t: 'sel', op: [['', 'Nenhum objetivo'], ...D.objetivos.filter(o => o.ativo).map(o => [o.id, o.nome])], v: i?.objetivo_id }, { k: 'cor', r: 'Cor', t: 'cor', v: i?.cor || '#2f7bff' }, { k: 'obs', r: 'Observação', v: i?.obs, w: 1, t: 'area' }],
  async o => {
    const { mod, valor, data, conta_id, ...r } = o; if (r.limite === 0) r.limite = null; if (r.meta === 0) r.meta = null; if (valor && data > hoje()) throw new Error('A data está no futuro.');
    if (i) await G(upd('investimentos', i.id, r), 'Caixinha atualizada.');
    else { const id = uid(), ops = [ins('investimentos', { id, tipo: 'caixinha', calculo: 'caixinha', ir: 'regressiva', liquidez: 'diaria', ...r, ativo: true })]; if (valor) ops.push(ins('inv_mov', { id: uid(), investimento_id: id, tipo: 'aporte', data, valor, conta_id })); S.iv = 'caixinhas'; S.v = 'inv'; await G(ops, 'Caixinha criada.'); }
    Dados.indices(A2_CONFIG.url);
  }, { muda: (n, el) => { if (n === 'mod' && el.mod.value !== 'outra') { const m = MODELO[el.mod.value]; el.taxa.value = m[1]; el.limite.value = vIn(m[2]); el.taxa_base.value = 100; } }, bts: i ? botoesInv(i) : [] });
}
const botoesInv = i => [{ t: i.ativo ? 'Encerrar' : 'Reativar', c: 'l', f: async () => { await G(upd('investimentos', i.id, { ativo: !i.ativo }), i.ativo ? 'Encerrado: sai dos totais.' : 'Reativado.'); fechar(); } }, { t: 'Excluir', c: 'bad', f: () => confirma('Excluir', `Excluir <b>${esc(i.nome)}</b> e todos os movimentos? Se foi só resgatado, prefira Encerrar.`, 'Excluir', async () => { await G(del('investimentos', i.id), 'Excluído.'); fechar(); }) }];

// aplicações com vencimento dentro da caixinha
const ordL = l => [...l].sort((a, b) => (a.venc || '9').localeCompare(b.venc || '9'));
const falta = d => { const n = K.dias(hoje(), d); return n < 0 ? `há ${-n} ${n === -1 ? 'dia' : 'dias'}` : n === 0 ? 'hoje' : n === 1 ? 'amanhã' : `em ${n} dias`; };
function agendaVenc(at) {
  const l = at.flatMap(({ i, p }) => p.lotes.filter(x => x.taxa && x.venc).map(x => ({ i, x }))).sort((a, b) => a.x.venc.localeCompare(b.x.venc)), m = {}; if (!l.length) return '';
  l.forEach(o => { const k = o.x.venc.slice(0, 7); (m[k] = m[k] || []).push(o); }); const v = Object.entries(m).map(([k, a]) => [k, a.reduce((s, o) => s + K.noVencimento(o.x, PX()), 0), a.length]), mx = Math.max(...v.map(x => x[1]));
  return `<section class="card pad" style="margin-bottom:14px"><div class="ch"><h3>Calendário de vencimentos</h3><span class="mu sml">próximo ${dBR(l[0].x.venc)}, ${falta(l[0].x.venc)}</span></div><div class="cal">${v.map(([k, t, n]) => `<div><small>${mNome(k)}</small><b>${R(t)}</b>${barra(t, mx)}<small>${n} ${n > 1 ? 'aplicações' : 'aplicação'}</small></div>`).join('')}</div><p class="sml mu" style="margin-top:10px">Valor bruto previsto na data, se o CDI continuar como está hoje.</p></section>`;
}
function verCaixinha(i) {
  const id = i.id, p = K.posicao(i, D.inv_mov, PX(), hoje()), ms = D.inv_mov.filter(m => m.investimento_id === id).sort((a, b) => b.data.localeCompare(a.data)), x = (n, v, c = '') => `<div><small>${n}</small><b class="${c}">${v}</b></div>`, pl = ordL(p.lotes.filter(l => l.taxa));
  janela(i.nome, `<div class="dl d4">${x('Total bruto', R(p.bruto))}${x('Total líquido', R(p.liquido))}${x('Rendimento', R(p.ganho), 'in')}${x('Depositado', R(p.aplicado))}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm pri" data-mv="aporte">Guardar</button><button type="button" class="btn sm" data-mv="resgate">Resgatar</button><button type="button" class="btn sm" data-mv="saldo">Informar saldo real</button></div>
  ${p.livre > 0 ? `<div class="lt"><div class="ch" style="margin:0"><h3>Livre para resgate</h3><b>${R(p.livre)}</b></div><p class="sml mu">Rende ${pc(i.turbo_ate && i.turbo_ate < hoje() ? i.taxa_base : i.taxa)} do CDI, sem vencimento.</p></div>` : ''}
  ${pl.map(l => `<div class="lt ${l.venceu ? 'vc' : ''}"><div class="ch" style="margin:0"><h3>${esc(l.titulo || 'Aplicação')} <span class="tag">${pc(l.taxa)} do CDI</span></h3><b>${R(l.valor)}</b></div><div class="dl d4">${x('Aplicado', R(l.principal))}${x('Em', dBR(l.data))}${x('Rendeu', '+' + R(l.valor - l.principal), 'in')}${x('Líquido hoje', R(l.valor - l.imposto))}${x(l.venceu ? 'Venceu' : 'Vence', dBR(l.venc))}${x('Prazo', falta(l.venc), l.venceu ? 'ou' : '')}${l.venceu ? '' : x('Previsto na data', R(K.noVencimento(l, PX())))}</div><div style="display:flex;gap:7px"><button type="button" class="btn sm ${l.venceu ? 'pri' : ''}" data-lr="${l.id}">${l.venceu ? 'Registrar destino' : 'Resgatar'}</button><button type="button" class="btn sm gh" data-le="${l.id}">Editar</button></div></div>`).join('')}
  <details><summary>Movimentos (${ms.length})</summary><div class="card" style="margin-top:8px">${ms.map(m => `<div class="it"><div class="tx"><b>${{ aporte: 'Guardado', resgate: 'Resgate', saldo: 'Saldo informado' }[m.tipo] || MV[m.tipo]}</b><span>${dBR(m.data)}${m.taxa ? ` · ${pc(m.taxa)} do CDI, vence ${dBR(m.vencimento)}` : ''}${m.conta_id ? ' · ' + esc(por('contas', m.conta_id)?.nome) : ''}${m.liquido != null ? ' · líquido ' + R(m.liquido) : ''}</span>${m.obs ? `<span class="ob">${I('nota')}${esc(m.obs)}</span>` : ''}</div><div class="v">${R(m.valor)}</div><button type="button" class="rd" data-dm="${m.id}" aria-label="Excluir movimento">${I('x')}</button></div>`).join('') || vazio('Sem movimentos.')}</div></details>`, [{ t: 'Ajustar caixinha', f: () => formCaixinha(i) }, { t: 'Fechar', c: 'pri', f: fechar }], true);
  $$('[data-mv]').forEach(b => b.onclick = () => movCaixinha(i, b.dataset.mv, p)); $$('[data-lr]').forEach(b => b.onclick = () => movCaixinha(i, 'resgate', p, b.dataset.lr)); $$('[data-le]').forEach(b => b.onclick = () => editarLote(i, D.inv_mov.find(m => m.id === b.dataset.le)));
  $$('[data-dm]').forEach(b => b.onclick = () => confirma('Excluir movimento', D.inv_mov.some(m => m.lote_id === b.dataset.dm) ? 'Excluir esta aplicação e os resgates ligados a ela?' : 'Excluir este movimento? O valor da caixinha será recalculado.', 'Excluir', async () => { await G(del('inv_mov', b.dataset.dm), 'Excluído.'); verCaixinha(por('investimentos', id)); }));
}
const camposPlan = (m, se) => [{ k: 'titulo', r: 'Nome da aplicação', v: m?.titulo || 'RDB Planejado', ob: 1, se }, { k: 'taxa', r: 'Rendimento (% do CDI)', t: 'num', v: m?.taxa ?? '', ob: 1, pl: '103', se }, { k: 'vencimento', r: 'Vencimento', t: 'data', v: m?.vencimento, ob: 1, se }];
function movCaixinha(i, tp, p, lote) {
  const pl = ordL(p.lotes.filter(l => l.taxa)), nomeL = l => `${l.titulo || 'Aplicação'} ${pc(l.taxa)}, ${l.venceu ? 'venceu' : 'vence'} ${dBR(l.venc)}: ${R(l.valor)}`; let tocou = false;
  if (tp === 'aporte') return formulario('Guardar em ' + i.nome, [{ k: 'valor', r: 'Valor', t: 'val', g: 1, w: 1, ob: 1 }, { k: 'modo', r: 'Como guardar', t: 'sel', w: 1, op: [['livre', 'Resgate a qualquer momento'], ['plan', 'Com vencimento (RDB Planejado)']], v: 'livre' }, ...camposPlan(null, f => f.modo === 'plan'), { k: 'data', r: 'Data da aplicação', t: 'data', v: hoje(), ob: 1 }, { k: 'conta_id', r: 'Saiu de', t: 'sel', op: opContas('Nenhuma conta'), v: minhaConta() }, { k: 'obs', r: 'Observação', w: 1, t: 'area' }, { k: 'n', t: 'nota', v: '', se: f => f.modo === 'livre' }],
    async o => { if (o.data > hoje()) throw new Error('A data está no futuro.'); if (o.modo === 'plan' && o.vencimento <= o.data) throw new Error('O vencimento precisa ser depois da aplicação.'); const { modo, ...r } = o; await G(ins('inv_mov', { id: uid(), investimento_id: i.id, tipo: 'aporte', ...r }), 'Guardado.'); Dados.indices(A2_CONFIG.url); },
    { pronto: fm => fm.dispatchEvent(new Event('input')), muda: (n, el) => { const v = lerValor(el.valor.value) || 0, d = i.limite ? K.r2(p.livre + v - i.limite) : 0, nt = $('[data-c="n"]'); nt.textContent = !i.limite ? `Rende ${pc(i.taxa)} do CDI.` : d > 0 ? `Passa ${R(d)} do limite de ${R(i.limite)}. Essa parte rende ${pc(i.taxa_base)} do CDI.` : `Ainda cabem ${R(-d)} no limite de ${R(i.limite)}.`; nt.classList.toggle('av', d > 0); } });
  if (tp === 'saldo') return formulario('Saldo real: ' + i.nome, [{ k: 'lote_id', r: 'De qual parte', t: 'sel', w: 1, op: [['', 'Da caixinha toda'], ...pl.map(l => [l.id, nomeL(l)])], v: lote || '' }, { k: 'valor', r: 'Saldo bruto que aparece no banco', t: 'val', g: 1, w: 1, ob: 1, zero: 1, v: p.bruto }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }], async o => { if (o.data > hoje()) throw new Error('A data está no futuro.'); await G(ins('inv_mov', { id: uid(), investimento_id: i.id, tipo: 'saldo', ...o }), 'Saldo acertado.'); }, { muda: (n, el) => { if (n === 'lote_id') el.valor.value = vIn(K.r2(pl.find(l => l.id === el.lote_id.value)?.valor ?? p.bruto)); } });
  // resgate
  if (!(p.bruto > 0)) return toast('A caixinha está vazia.');
  const maxDe = id => K.r2(id ? pl.find(l => l.id === id)?.valor || 0 : p.livre), ini = lote || (p.livre > 0 ? '' : (pl.find(l => l.venceu) || pl[0]).id), venc = id => pl.find(l => l.id === id);
  formulario('Resgatar de ' + i.nome, [{ k: 'lote_id', r: 'De onde sai', t: 'sel', w: 1, op: [...(p.livre > 0 ? [['', 'Livre para resgate: ' + R(p.livre)]] : []), ...pl.map(l => [l.id, nomeL(l)])], v: ini }, { k: 'valor', r: 'Valor bruto do resgate', t: 'val', g: 1, w: 1, ob: 1, v: maxDe(ini) }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }, { k: 'liquido', r: 'Valor já sem imposto', t: 'val', h: 'Estimativa. Corrija pelo valor do banco.' },
    { k: 'dest', r: 'Para onde foi', t: 'sel', op: [['conta', 'Para uma conta'], ['caixa', 'Ficou nesta caixinha, livre para resgate']], v: 'conta' }, { k: 'conta_id', r: 'Conta', t: 'sel', op: opContas('Nenhuma conta'), v: minhaConta(), se: f => f.dest === 'conta' }, { k: 'obs', r: 'Observação', w: 1, t: 'area' }, { k: 'n', t: 'nota', v: '' }],
    async o => { const mx = maxDe(o.lote_id); if (o.data > hoje()) throw new Error('A data está no futuro.'); if (o.data === hoje() && o.valor > mx + .01) throw new Error(`Essa parte tem ${R(mx)}. Se o banco mostra mais, informe antes o saldo real.`); if (o.liquido > o.valor) throw new Error('O valor sem imposto não pode ser maior que o bruto.');
      const { dest, ...r } = o, ops = [ins('inv_mov', { id: uid(), investimento_id: i.id, tipo: 'resgate', ...r })]; if (dest === 'caixa') ops.push(ins('inv_mov', { id: uid(), investimento_id: i.id, tipo: 'aporte', data: o.data, valor: o.liquido ?? o.valor, obs: 'Veio de uma aplicação que saiu do prazo' })); await G(ops, 'Resgate registrado.'); },
    { pronto: fm => fm.dispatchEvent(new Event('input')), muda: (n, el) => { if (n === 'lote_id') { el.valor.value = vIn(maxDe(el.lote_id.value)); tocou = false; } if (n === 'liquido') tocou = true; const v = Math.min(lerValor(el.valor.value) || 0, maxDe(el.lote_id.value)), l = venc(el.lote_id.value), nt = $('[data-c="n"]'); if (!tocou) el.liquido.value = v ? vIn(K.liquidoResgate(i, D.inv_mov, PX(), hoje(), v, el.lote_id.value || null)) : ''; nt.classList.toggle('hide', !l || l.venceu); if (l) nt.textContent = `Esta aplicação só vence em ${dBR(l.venc)}. Confira no app do banco se ele permite resgatar antes.`; } });
}
function editarLote(i, m) {
  formulario('Editar aplicação', [...camposPlan(m), { k: 'valor', r: 'Valor aplicado', t: 'val', v: m.valor, ob: 1 }, { k: 'data', r: 'Data da aplicação', t: 'data', v: m.data, ob: 1 }, { k: 'obs', r: 'Observação', v: m.obs, w: 1, t: 'area' }], async o => { if (o.vencimento <= o.data) throw new Error('O vencimento precisa ser depois da aplicação.'); await G(upd('inv_mov', m.id, o), 'Aplicação atualizada.'); Dados.indices(A2_CONFIG.url); });
}

/* ---------- Criptomoedas ---------- */
function tCripto() {
  const l = invTot().filter(x => x.i.calculo === 'cripto' && (S.invArq || x.i.ativo)).sort((a, b) => b.p.bruto - a.p.bruto), at = l.filter(x => x.i.ativo), so = k => at.reduce((s, x) => s + x.p[k], 0), g = so('ganho'), em = at.map(x => D.cot[x.i.moeda]?.em).filter(Boolean).sort().pop();
  return topo('Investimentos', `<button class="btn pri" data-ac="moeda">${I('mais')}Criptomoeda</button>`) + abasInv() + (l.length ? `<div class="kp"><div class="card"><small>Valor agora</small><b data-lv="c1">${R(so('bruto'))}</b></div><div class="card"><small>Quanto custou</small><b>${R(so('aplicado'))}</b></div><div class="card"><small>Resultado</small><b data-lv="c2" class="${g < 0 ? 'ou' : 'in'}">${g > 0 ? '+' : ''}${R(g)}${so('aplicado') ? ' (' + pc(g / so('aplicado') * 100) + ')' : ''}</b></div><div class="card"><small>Já realizado em vendas</small><b>${R(at.reduce((s, x) => s + (x.p.realizado || 0), 0))}</b></div></div>
  <div class="c3">${l.map(({ i, p }) => `<section class="card caixa" style="--cx:#f0a429"><button class="cxh" data-inv="${i.id}"><span class="cxi moe">${esc(i.moeda)}</span><span><b>${esc(MOEDAS[i.moeda] || i.nome)}</b><small>${esc([i.instituicao, !i.ativo && 'encerrada'].filter(Boolean).join(' · '))}</small></span>${qm(i.quem)}</button>
    <div class="cxv" data-lv="x${i.id}"><b>${R(p.bruto)}</b><span class="${p.ganho < 0 ? 'ou' : 'in'}">${p.ganho < 0 ? '' : '+'}${R(p.ganho)}${p.aplicado ? ' (' + pc(p.ganho / p.aplicado * 100) + ')' : ''}</span></div>
    <div class="dl"><div><small>Quantidade</small><b>${qt(p.qtd)}</b></div><div><small>Peso na carteira</small><b data-lv="w${i.id}">${pc(Math.round(p.bruto / (so('bruto') || 1) * 100))}</b></div><div><small>Preço médio</small><b>${R(p.medio)}</b></div><div data-lv="p${i.id}"><small>Cotação</small><b class="pr">${p.preco ? R(p.preco) : 'sem cotação'}</b>${p.var24 != null ? `<small class="${p.var24 < 0 ? 'ou' : 'in'}">${p.var24 < 0 ? '▼' : '▲'} ${pc(Math.abs(p.var24))} em 24 h</small>` : ''}</div></div>${i.obs ? `<p class="ob">${I('nota')}${esc(i.obs)}</p>` : ''}
    <div class="cxb"><button class="btn sm pri" data-mvi="aporte|${i.id}">Comprar</button><button class="btn sm" data-mvi="resgate|${i.id}" ${p.qtd > 0 ? '' : 'disabled'}>Vender</button><button class="btn sm gh" data-inv="${i.id}">Gráfico</button></div></section>`).join('')}</div><p class="nt" style="margin-top:14px"><span data-lv="em">${D.vivo ? `<span class="aov"><i></i>Ao vivo</span> ${new Date(em).toLocaleTimeString('pt-BR')}. ` : em ? `Sem conexão ao vivo agora. Cotação de ${new Date(em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}. ` : ''}</span>O valor no app do Nubank pode ser um pouco diferente por causa do preço que ele usa e do horário. O imposto sobre cripto não é calculado aqui. ${botaoArq('cripto')}</p>` : `<section class="card">${vazio('Cadastrem cada moeda com a quantidade e quanto pagaram. O valor em reais é atualizado sozinho.', 'Cadastrar criptomoeda', 'moeda')}${botaoArq('cripto')}</section>`);
}
const precoTxt = (el, m) => { const v = lerValor(el.valor?.value), q = lerNum(el.qtd.value), c = D.cot[m], s = $('[data-c="qtd"] small'); if (s) s.textContent = q > 0 && v > 0 ? `Dá ${R(v / q)} por ${m}${c ? `. Agora está ${R(c.brl)}` : ''}.` : c ? `Agora 1 ${m} vale ${R(c.brl)}.` : 'Como aparece no app do banco.'; };
function formMoeda(i) {
  if (i) return formulario('Editar ' + (MOEDAS[i.moeda] || i.nome), [{ k: 'instituicao', r: 'Onde está', v: i.instituicao, ls: BANCOS }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: i.quem }, { k: 'objetivo_id', r: 'Guardada para', t: 'sel', op: [['', 'Nenhum objetivo'], ...D.objetivos.filter(o => o.ativo).map(o => [o.id, o.nome])], v: i.objetivo_id }, { k: 'obs', r: 'Observação', v: i.obs, w: 1, t: 'area' }], o => G(upd('investimentos', i.id, o), 'Salvo.'), { bts: botoesInv(i) });
  formulario('Comprar criptomoeda', [{ k: 'moeda', r: 'Moeda', t: 'sel', w: 1, op: Object.entries(MOEDAS).map(([k, n]) => [k, `${n} (${k})`]) }, { k: 'valor', r: 'Quanto pagou', t: 'val', ob: 1, pl: '0,00' }, { k: 'qtd', r: 'Quantidade recebida', t: 'num', ob: 1, h: ' ', pl: '0,00012345' }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }, { k: 'instituicao', r: 'Onde está', v: 'Nubank', ls: BANCOS },
    { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: eu.id }, { k: 'conta_id', r: 'Descontar de', t: 'sel', op: opContas('Não descontar de nenhuma conta'), v: '' }, { k: 'obs', r: 'Observação', w: 1, t: 'area' }],
  async o => {
    if (o.data > hoje()) throw new Error('A data está no futuro.'); const e = D.investimentos.find(x => x.calculo === 'cripto' && x.moeda === o.moeda && (x.quem || null) === o.quem && norm(x.instituicao) === norm(o.instituicao)), id = e?.id || uid(), ops = [];
    if (!e) ops.push(ins('investimentos', { id, nome: MOEDAS[o.moeda], tipo: 'cripto', calculo: 'cripto', moeda: o.moeda, instituicao: o.instituicao, quem: o.quem, ir: 'isento', ativo: true })); else if (!e.ativo) ops.push(upd('investimentos', id, { ativo: true }));
    ops.push(ins('inv_mov', { id: uid(), investimento_id: id, tipo: 'aporte', data: o.data, valor: o.valor, qtd: o.qtd, conta_id: o.conta_id, obs: o.obs })); S.iv = 'cripto'; S.v = 'inv'; await G(ops, e ? 'Compra somada à moeda que já existia.' : 'Criptomoeda cadastrada.'); Dados.cotacoes();
  }, { muda: (n, el) => precoTxt(el, el.moeda.value), pronto: fm => precoTxt(fm.elements, fm.elements.moeda.value) });
}
function movCripto(i, tp, p) {
  const rcp = tp === 'recompensa', ve = tp === 'resgate';
  formulario((rcp ? 'Recompensa em ' : ve ? 'Vender ' : 'Comprar ') + i.moeda, [...(rcp ? [] : [{ k: 'valor', r: ve ? 'Quanto recebeu' : 'Quanto pagou', t: 'val', ob: 1 }]), { k: 'qtd', r: ve ? 'Quantidade vendida' : 'Quantidade recebida', t: 'num', ob: 1, h: ' ' }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }, ...(rcp ? [] : [{ k: 'conta_id', r: ve ? 'Entrou em' : 'Saiu de', t: 'sel', op: opContas('Nenhuma conta'), v: ve ? minhaConta() : '' }]), { k: 'obs', r: 'Observação', w: 1, t: 'area' }],
    async o => { if (o.data > hoje()) throw new Error('A data está no futuro.'); if (ve && o.qtd > p.qtd + 1e-9) throw new Error(`Há ${qt(p.qtd)} ${i.moeda}.`); await G(ins('inv_mov', { id: uid(), investimento_id: i.id, tipo: ve ? 'resgate' : 'aporte', data: o.data, valor: o.valor || 0, qtd: o.qtd, conta_id: o.conta_id || null, obs: rcp ? o.obs || 'Recompensa' : o.obs }), 'Movimento salvo.'); },
    { antes: ve ? `<p>Você tem <b>${qt(p.qtd)} ${i.moeda}</b></p>` : '', muda: (n, el) => precoTxt(el, i.moeda), pronto: fm => precoTxt(fm.elements, i.moeda) });
}

/* ---------- lista pronta de contas fixas ---------- */
// [nome, categoria, repetição, valor muda?, pessoa]
const KIT = {
  'Receitas': [['Salário do Alex', 'Salário', 1, 0, 'alex', 'receita'], ['Salário da Ana Clara', 'Salário', 1, 0, 'ana', 'receita'], ['Outra renda', 'Outros', 1, 1, '', 'receita']],
  'Casa': [['Parcela do financiamento', 'Financiamentos', 1, 0], ['Aluguel', 'Moradia', 1, 0], ['Condomínio', 'Moradia', 1, 0], ['Energia elétrica', 'Contas da casa', 1, 1], ['Água e esgoto', 'Contas da casa', 1, 1], ['Gás', 'Contas da casa', 1, 1], ['Internet', 'Contas da casa', 1, 0], ['IPTU', 'Impostos e taxas', 12, 0], ['Seguro incêndio', 'Moradia', 12, 0], ['Seguro residencial', 'Moradia', 12, 0], ['Diarista ou faxina', 'Moradia', 1, 0]],
  'Celular e assinaturas': [['Internet do celular do Alex', 'Contas da casa', 1, 0, 'alex'], ['Internet do celular da Ana Clara', 'Contas da casa', 1, 0, 'ana'], ['Streaming de vídeo', 'Assinaturas', 1, 0], ['Streaming de música', 'Assinaturas', 1, 0], ['Armazenamento na nuvem', 'Assinaturas', 1, 0]],
  'Veículo': [['Seguro do veículo', 'Transporte', 12, 0], ['Parcela do veículo', 'Financiamentos', 1, 0], ['IPVA', 'Impostos e taxas', 12, 0], ['Licenciamento', 'Impostos e taxas', 12, 0], ['Combustível', 'Transporte', 1, 1]],
  'Saúde e pessoal': [['Plano de saúde', 'Saúde', 1, 0], ['Academia', 'Saúde', 1, 0], ['Seguro de vida', 'Saúde', 12, 0], ['Mercado do mês', 'Mercado', 1, 1]]
};
function formKit() {
  const base = mesAtual() < INICIO ? INICIO : mesAtual(), ja = new Set(D.recorrentes.filter(r => !r.fim || r.fim >= base).map(r => norm(r.descricao))), dono = q => q ? gente().find(m => norm(m.nome).startsWith(q))?.id || '' : '';
  const op = (l, v) => l.map(o => `<option value="${esc(o[0])}" ${String(o[0]) === String(v) ? 'selected' : ''}>${esc(o[1])}</option>`).join(''), pag = [['', 'Paga com…'], ...ord(D.contas.filter(c => c.ativo)).map(c => ['c:' + c.id, c.nome]), ...ord(D.cartoes.filter(c => c.ativo)).map(c => ['k:' + c.id, 'Cartão ' + c.nome])];
  const linha = (g, x, i) => { const [n, ct, cada, est, q, tp] = x, feito = ja.has(norm(n)); return feito ? `<div class="kl feito"><b>${esc(n)}</b><span class="tag ok">já cadastrada</span></div>` : `<div class="kl" data-kl="${esc(g)}|${i}"><b>${esc(n)}</b><input name="v" inputmode="decimal" placeholder="Valor" aria-label="Valor de ${esc(n)}" autocomplete="off"><input name="d" type="number" min="1" max="31" inputmode="numeric" placeholder="Dia" aria-label="Dia de ${esc(n)}"><div class="km"><select name="c" aria-label="Repetição">${op(CADA, cada)}</select><select name="m" aria-label="Primeiro mês">${op(Array.from({ length: 12 }, (_, k) => { const m = K.somaMes(base, k); return [m, 'a partir de ' + mCurto(m) + '/' + m.slice(2, 4)]; }), base)}</select><select name="q" aria-label="De quem é">${op(opQuem(), dono(q))}</select><select name="p" aria-label="Paga com">${op(tp ? [['', 'Entra em…'], ...pag.slice(1).filter(o => o[0][0] === 'c')] : pag, '')}</select><select name="f" aria-label="Tipo de transação">${op([['', 'Tipo de transação…'], ...FORMAS.map(x => [x, x])], '')}</select><select name="u" aria-label="Dia fixo ou dia útil">${op(opDia, '')}</select><label><input type="checkbox" name="e" ${est ? 'checked' : ''}>valor muda</label></div><input name="o" class="ko" placeholder="Observação" aria-label="Observação de ${esc(n)}" maxlength="500"></div>`; };
  janela('Contas fixas da casa', `<p class="mu">Preencha só o que vocês têm. Cada item com valor e dia passa a aparecer sozinho nos meses. “Valor muda” faz o app prever pela média dos últimos 3 lançamentos.</p><p class="nt">Para acompanhar juros e saldo devedor de imóvel ou carro, cadastre a parcela em Planejamento, Financiamentos, e deixe vazia aqui.</p>${Object.entries(KIT).map(([g, l]) => `<fieldset class="kg"><legend>${g}</legend>${l.map((x, i) => linha(g, x, i)).join('')}</fieldset>`).join('')}<div class="ktot"></div>`, [{ t: 'Cancelar', c: 'gh', f: fechar }, { t: 'Salvar preenchidas', c: 'pri', f: async () => {
    const ops = []; for (const e of $$('[data-kl]')) {
      const g = k => $(`[name="${k}"]`, e), [gr, ix] = e.dataset.kl.split('|'), x = KIT[gr][+ix]; if (!g('v').value.trim()) continue; const erro = (el, m) => { el.focus(); return new Error(`${x[0]}: ${m}.`); };
      const v = K.r2(lerValor(g('v').value)), du = +g('u').value || null, d = +g('d').value || du; if (!(v > 0)) throw erro(g('v'), 'o valor não é válido'); if (!Number.isInteger(d) || d < 1 || d > 31) throw erro(g('d'), 'informe o dia, de 1 a 31');
      const tp = x[5] || 'despesa', p = g('p').value; ops.push(ins('recorrentes', { id: uid(), tipo: tp, descricao: x[0], valor: v, dia: d, categoria_id: D.categorias.find(c => c.tipo === tp && c.ativo && norm(c.nome) === norm(x[1]))?.id || null, conta_id: p.startsWith('c:') ? p.slice(2) : null, cartao_id: p.startsWith('k:') ? p.slice(2) : null, quem: g('q').value || null, dia_util: p.startsWith('k:') ? null : du, forma: p.startsWith('k:') ? null : g('f').value || null, obs: g('o').value.trim() || null, inicio: g('m').value, fim: null, pulados: [], cada_meses: +g('c').value, estimar: g('e').checked }));
    }
    if (!ops.length) throw new Error('Preencha o valor de pelo menos um item.'); S.v = 'plano'; S.plano = 'fixas'; await G(ops, `${ops.length} ${ops.length > 1 ? 'contas fixas criadas' : 'conta fixa criada'}.`); fechar();
  } }], true);
  const soma = () => { let r = 0, d = 0; $$('[data-kl]').forEach(e => { const v = lerValor($('[name="v"]', e).value) / +$('[name="c"]', e).value; e.classList.toggle('ok', v > 0); if (v > 0) KIT[e.dataset.kl.split('|')[0]][+e.dataset.kl.split('|')[1]][5] ? r += v : d += v; }); $('.ktot').innerHTML = `<span>Receitas <b class="in">${R(r)}</b></span><span>Despesas <b>${R(d)}</b></span><small class="mu">média por mês</small>`; };
  $('#modal form').addEventListener('input', soma); soma();
}

/* ---------- Planejamento ---------- */
function tPlano() {
  const ab = [['fixas', 'Contas fixas'], ['metas', 'Metas'], ['objetivos', 'Objetivos'], ['fin', 'Financiamentos']], h = hoje(), m = mesAtual(); let c = '', bt = '';
  if (S.plano === 'fixas') {
    const l = ord(D.recorrentes.filter(r => !r.fim || r.fim >= m), 'descricao'), so = t => l.filter(r => r.tipo === t).reduce((s, r) => s + N(r.valor) / (r.cada_meses || 1), 0); bt = '<button class="btn" data-ac="fixa">' + I('mais') + 'Conta fixa</button><button class="btn pri" data-ac="kit">Lista pronta</button>';
    c = `<div class="kp"><div class="card"><small>Receitas fixas, média por mês</small><b class="in">${R(so('receita'))}</b></div><div class="card"><small>Despesas fixas, média por mês</small><b>${R(so('despesa'))}</b></div></div><section class="card">${l.map(r => `<div class="it"><i class="dot" style="background:${cCor(r.categoria_id)}"></i><button class="tx" data-rec="${r.id}"><b>${esc(r.descricao)}</b><span>${diaTxt(r)}, ${cadaTxt(r.cada_meses)}${r.estimar ? ', valor previsto' : ''} · ${esc(cNome(r.categoria_id))}${r.cartao_id ? ' · ' + esc(por('cartoes', r.cartao_id)?.nome) : r.forma ? ' · ' + esc(r.forma) : ''}${r.fim ? ' · até ' + mNome(r.fim) : ''}</span>${r.obs ? `<span class="ob">${I('nota')}${esc(r.obs)}</span>` : ''}</button>${qm(r.quem)}<div class="v ${r.tipo === 'receita' ? 'in' : ''}">${r.tipo === 'receita' ? '+' : '−'}${R(r.valor)}</div></div>`).join('') || vazio('Luz, internet, aluguel, salário: cadastre uma vez e elas aparecem sozinhas nos meses.', 'Preencher lista pronta', 'kit')}</section>`;
  }
  if (S.plano === 'metas') {
    const g = Object.fromEntries(porCategoria(K.doMes(dd(), S.mes))), l = ord(D.categorias.filter(x => x.tipo === 'despesa' && x.ativo)), com = l.filter(x => x.meta); bt = seletor();
    c = `<div class="kp"><div class="card"><small>Soma das metas</small><b>${R(com.reduce((s, x) => s + N(x.meta), 0))}</b></div><div class="card"><small>Gasto nessas categorias</small><b>${R(com.reduce((s, x) => s + (g[x.id] || 0), 0))}</b></div></div><section class="card pad">${l.map(x => `<div style="display:grid;grid-template-columns:1fr auto;gap:14px;align-items:center;border-bottom:1px solid var(--line)">${x.meta ? linhaMeta({ c: x, g: g[x.id] || 0 }) : `<div class="ct"><div><i class="dot" style="background:${esc(x.cor)}"></i>${esc(x.nome)}<span class="mu">${R(g[x.id] || 0)}, sem meta</span></div></div>`}<button class="btn sm" data-meta="${x.id}">${x.meta ? 'Mudar' : 'Definir'}</button></div>`).join('')}</section>`;
  }
  if (S.plano === 'objetivos') {
    const inv = invTot(), l = D.objetivos.filter(o => o.ativo); bt = '<button class="btn pri" data-ac="obj">' + I('mais') + 'Objetivo</button>';
    c = l.length ? `<div class="c3">${l.map(o => { const g = objGuard(o, inv), f = Math.max(0, o.alvo - g), n = o.prazo ? K.difMes(m, o.prazo.slice(0, 7)) : 0; return `<section class="card pad grid"><div class="ch" style="margin:0"><h3>${esc(o.nome)}</h3><b>${pc(Math.floor(g / o.alvo * 100))}</b></div>${barra(g, o.alvo, 'var(--rec)')}<div class="dl"><div><small>Guardado</small><b>${R(g)}</b></div><div><small>Meta</small><b>${R(o.alvo)}</b></div></div><p class="sml mu">${!f ? 'Objetivo alcançado.' : `Faltam ${R(f)}${o.prazo ? n > 0 ? `: ${R(f / n)} por mês até ${mNome(o.prazo.slice(0, 7))}` : `, com prazo em ${dBR(o.prazo)}` : ''}.`}</p><div style="display:flex;gap:8px"><button class="btn sm" data-gu="${o.id}">Guardar ou retirar</button><button class="btn sm gh" data-ob="${o.id}">Editar</button></div></section>`; }).join('')}</div><p class="nt" style="margin-top:14px">O valor guardado é uma marcação: ele não sai do saldo das contas. Investimentos ligados a um objetivo somam sozinhos.</p>` : `<section class="card">${vazio('Casamento, viagem, reserva: definam o valor e acompanhem quanto falta.', 'Criar objetivo', 'obj')}</section>`;
  }
  if (S.plano === 'fin') {
    const l = D.financiamentos; bt = '<button class="btn pri" data-ac="fin">' + I('mais') + 'Financiamento</button>';
    c = l.length ? `<div class="c3">${l.map(f => { const r = K.resumoFin(f, D.lancamentos, h), tot = f.numero_inicial + f.parcelas - 1, feitas = r.prox ? r.prox.num - 1 : tot; return `<section class="card pad grid"><div class="ch" style="margin:0"><h3>${esc(f.nome)}</h3>${qm(f.quem)}</div><p class="sml mu">${esc([f.credor, { sac: 'SAC', price: 'Price', fixa: 'Parcela fixa' }[f.sistema], f.sistema !== 'fixa' && pc(f.taxa) + (f.taxa_tipo === 'mes' ? ' ao mês' : ' ao ano'), !f.ativo && 'encerrado'].filter(Boolean).join(' · '))}</p><div><small class="mu">Saldo devedor</small><br><b style="font-size:22px">${R(r.saldo)}</b></div>${barra(feitas, tot)}<div class="dl"><div><small>Próxima parcela</small><b>${r.prox ? R(r.prox.total) : 'Quitado'}</b>${r.prox ? `<small>nº ${r.prox.num} de ${tot}, ${dBR(r.prox.data)}</small>` : ''}</div><div><small>${f.sistema === 'fixa' ? 'Última parcela' : 'Juros até o fim'}</small><b>${f.sistema === 'fixa' ? dBR(r.fim) : R(r.jurosAbertos)}</b>${f.sistema === 'fixa' ? '' : `<small>termina em ${r.fim ? mNome(r.fim.slice(0, 7)) : ''}</small>`}</div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn sm" data-ft="${f.id}">Ver parcelas</button>${f.sistema !== 'fixa' ? `<button class="btn sm" data-am="${f.id}">Amortizar</button>` : ''}<button class="btn sm gh" data-fe="${f.id}">Editar</button></div></section>`; }).join('')}</div>` : `<section class="card">${vazio('Imóvel, carro ou empréstimo: o app monta as parcelas e o saldo devedor.', 'Cadastrar financiamento', 'fin')}</section>`;
  }
  return topo('Planejamento', bt) + `<div class="seg" style="margin-bottom:14px">${ab.map(([k, n]) => `<button data-pl="${k}" class="${k === S.plano ? 'on' : ''}">${n}</button>`).join('')}</div>` + c;
}
function editarFixa(r) {
  const m = mesAtual(); let ref = r.inicio > m ? r.inicio : m; while (K.difMes(r.inicio, ref) % (r.cada_meses || 1)) ref = K.somaMes(ref, 1);
  formulario('Conta fixa', [{ k: 'valor', r: r.estimar ? 'Valor de partida' : 'Valor', t: 'val', v: r.valor, g: 1, w: 1, ob: 1 }, { k: 'descricao', r: 'Descrição', v: r.descricao, w: 1, ob: 1 }, ...(r.cartao_id ? [] : [{ k: 'dia_util', r: 'Cai em', t: 'sel', op: opDia, v: r.dia_util, h: 'No dia útil, o sábado conta.' }]), { k: 'dia', r: 'Dia', t: 'int', v: r.dia, max: 31, ob: 1, se: f => !f.dia_util }, { k: 'categoria_id', r: 'Categoria', t: 'sel', op: opCats(r.tipo, r.categoria_id), v: r.categoria_id }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: r.quem }, ...(r.cartao_id ? [] : [{ k: 'conta_id', r: 'Conta', t: 'sel', op: opContas(), v: r.conta_id }, { k: 'forma', r: 'Tipo de transação', t: 'sel', op: opForma(r.forma), v: r.forma }]), { k: 'cada_meses', r: 'De quanto em quanto', t: 'sel', op: CADA, v: String(r.cada_meses || 1) }, { k: 'fim', r: 'Até quando', t: 'mes', v: r.fim, h: 'Vazio se não tem fim.' }, { k: 'estimar', r: 'O valor muda (prever pela média dos últimos 3)', t: 'ck', v: r.estimar, w: 1 }, { k: 'obs', r: 'Observação', v: r.obs, w: 1, t: 'area' }],
    async o => { if (o.fim && o.fim < ref) throw new Error('O mês final já passou. Use Encerrar.'); o.dia = o.dia || r.dia; o.dia_util = +o.dia_util || null; const mesDia = K.diaNoMes(ref, o.dia), ops = mudarSerie({ recorrente_id: r.id, mes_ref: ref, id: null }, { ...o, cada_meses: +o.cada_meses, forma: r.cartao_id ? r.forma : o.forma, data: mesDia }); const alvo = ops.find(x => x.t === 'recorrentes' && x.r?.valor != null); alvo.r.fim = o.fim; alvo.r.dia = o.dia; return G(ops, 'Conta fixa atualizada.'); },
    { depois: `<p class="nt">A mudança vale de ${mNome(ref)} em diante. O que já foi pago não muda.</p>`, bts: [{ t: 'Encerrar', c: 'bad l', f: () => confirma('Encerrar conta fixa', `<b>${esc(r.descricao)}</b> deixa de aparecer de ${mNome(ref)} em diante.`, 'Encerrar', async () => { await G(encerrarSerie(r, ref), 'Conta fixa encerrada.'); fechar(); }) }] });
}
const formMeta = c => formulario('Meta de ' + c.nome, [{ k: 'meta', r: 'Gastar no máximo, por mês', t: 'val', v: c.meta, g: 1, w: 1, h: 'Deixe vazio para tirar a meta.' }], o => G(upd('categorias', c.id, { meta: o.meta || null }), 'Meta salva.'));
const formObj = o => formulario(o ? 'Editar objetivo' : 'Novo objetivo', [{ k: 'nome', r: 'Objetivo', v: o?.nome, ob: 1, w: 1, pl: 'Ex.: Casamento' }, { k: 'alvo', r: 'Quanto precisa', t: 'val', v: o?.alvo, ob: 1 }, { k: 'inicial', r: 'Já guardado antes', t: 'val', v: o?.inicial ?? 0 }, { k: 'prazo', r: 'Prazo', t: 'data', v: o?.prazo }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: o ? o.quem : '' }], x => G(o ? upd('objetivos', o.id, { ...x, inicial: x.inicial || 0 }) : ins('objetivos', { id: uid(), ...x, inicial: x.inicial || 0, ativo: true }), 'Objetivo salvo.'), { bts: o ? [{ t: 'Excluir', c: 'bad l', f: () => confirma('Excluir objetivo', `Excluir <b>${esc(o.nome)}</b> e o que foi marcado como guardado?`, 'Excluir', async () => { await G(del('objetivos', o.id), 'Excluído.'); fechar(); }) }] : [] });
const guardarObj = o => { const ms = D.obj_mov.filter(m => m.objetivo_id === o.id).sort((a, b) => b.data.localeCompare(a.data)); formulario(o.nome, [{ k: 'op', r: 'O que fazer', t: 'sel', op: [['1', 'Guardar'], ['-1', 'Retirar']], v: '1' }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }, { k: 'valor', r: 'Valor', t: 'val', g: 1, w: 1, ob: 1 }], x => { if (x.op === '-1' && x.valor > N(o.inicial) + ms.reduce((s, m) => s + N(m.valor), 0) + .004) throw new Error('O valor é maior do que está guardado.'); return G(ins('obj_mov', { id: uid(), objetivo_id: o.id, data: x.data, valor: x.valor * +x.op, quem: eu.id }), 'Registrado.'); }, { depois: ms.length ? `<div class="card">${ms.slice(0, 30).map(m => `<div class="it"><div class="tx"><b>${m.valor > 0 ? 'Guardado' : 'Retirado'}</b><span>${dBR(m.data)}</span></div>${qm(m.quem)}<div class="v">${R(Math.abs(m.valor))}</div><button type="button" class="rd" data-do="${m.id}" aria-label="Excluir">${I('x')}</button></div>`).join('')}</div>` : '', pronto: () => $$('[data-do]').forEach(b => b.onclick = async () => { await G(del('obj_mov', b.dataset.do), 'Excluído.'); guardarObj(o); }) }); };
function formFin(f) {
  const jur = x => x.sistema !== 'fixa', cf = D.categorias.find(c => c.tipo === 'despesa' && c.nome === 'Financiamentos'), temPg = f && D.lancamentos.some(l => l.financiamento_id === f.id);
  formulario(f ? 'Editar financiamento' : 'Novo financiamento', [{ k: 'nome', r: 'Nome', v: f?.nome, ob: 1, pl: 'Ex.: Apartamento' }, { k: 'credor', r: 'Banco ou financeira', v: f?.credor, ls: BANCOS },
    { k: 'sistema', r: 'Tipo de parcela', t: 'sel', op: [['sac', 'SAC: parcela diminui (comum em imóvel)'], ['price', 'Price: parcela igual, com juros'], ['fixa', 'Sei só o valor da parcela']], v: f?.sistema || 'sac', w: 1 },
    { k: 'valor', r: 'Saldo devedor de partida', t: 'val', v: f?.valor, ob: 1, h: 'Valor financiado, ou o saldo de hoje se já estiver pagando.', se: jur }, { k: 'parcela_valor', r: 'Valor da parcela', t: 'val', v: f?.parcela_valor, ob: 1, se: x => !jur(x) }, { k: 'parcelas', r: 'Parcelas que faltam', t: 'int', v: f?.parcelas, max: 600, ob: 1 },
    { k: 'taxa', r: 'Juros (%)', t: 'num', v: f?.taxa ?? '', ob: 1, zero: 1, se: jur }, { k: 'taxa_tipo', r: 'Os juros são', t: 'sel', op: [['ano_efetiva', 'ao ano, taxa efetiva'], ['ano_nominal', 'ao ano, taxa nominal'], ['mes', 'ao mês']], v: f?.taxa_tipo, se: jur }, { k: 'extras', r: 'Seguros e taxas por mês', t: 'val', v: f?.extras || '', se: jur },
    { k: 'primeira', r: 'Vencimento da próxima parcela', t: 'data', v: f?.primeira || hoje(), ob: 1 }, { k: 'numero_inicial', r: 'Número da próxima parcela', t: 'int', v: f?.numero_inicial || 1, max: 600, ob: 1, h: '1 se ainda não começou.' }, { k: 'conta_id', r: 'Conta que paga', t: 'sel', op: opContas(), v: f?.conta_id }, { k: 'categoria_id', r: 'Categoria', t: 'sel', op: opCats('despesa', f?.categoria_id), v: f ? f.categoria_id : cf?.id }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: f ? f.quem : '' },
    { k: 'n', t: 'nota', v: temPg ? 'Já existem parcelas pagas aqui: mudar datas, quantidade ou numeração muda a ligação com elas. Para acertar só o valor da dívida, use “Informar saldo do banco” em Ver parcelas.' : 'A correção mensal pela TR ou IPCA, quando existe, não é calculada. De tempos em tempos, informe o saldo do banco para acertar.' }],
  o => { const r = { ...o, taxa: o.taxa || 0, taxa_tipo: o.taxa_tipo || 'mes', extras: o.extras || 0, valor: o.sistema === 'fixa' ? K.r2(o.parcela_valor * o.parcelas) : o.valor }; return G(f ? upd('financiamentos', f.id, r) : ins('financiamentos', { id: uid(), ...r, correcoes: [], ativo: true }), 'Financiamento salvo.'); },
  { bts: f ? [{ t: f.ativo ? 'Encerrar' : 'Reativar', c: 'l', f: async () => { await G(upd('financiamentos', f.id, { ativo: !f.ativo }), f.ativo ? 'Encerrado.' : 'Reativado.'); fechar(); } }, ...(temPg ? [] : [{ t: 'Excluir', c: 'bad', f: () => confirma('Excluir', `Excluir <b>${esc(f.nome)}</b>?`, 'Excluir', async () => { await G(del('financiamentos', f.id), 'Excluído.'); fechar(); }) }])] : [] });
}
function verFin(f) {
  const r = K.resumoFin(f, D.lancamentos, hoje()), ams = D.lancamentos.filter(l => l.financiamento_id === f.id && l.amort).sort((a, b) => b.data.localeCompare(a.data));
  janela(f.nome, `<div class="tb"><table><thead><tr><th>Parcela</th><th>Vencimento</th>${f.sistema === 'fixa' ? '' : '<th>Juros</th><th>Amortização</th>'}<th>Valor</th><th>Saldo</th><th></th></tr></thead><tbody>${r.linhas.map(l => { const p = r.pagas.get(l.num); return `<tr><td>${l.num}</td><td>${dBR(l.data)}</td>${f.sistema === 'fixa' ? '' : `<td>${R(l.juros)}</td><td>${R(l.amort)}</td>`}<td>${R(p ? p.valor : l.total)}</td><td>${R(l.saldo)}</td><td>${p ? '<span class="tag ok">paga</span>' : l === r.prox ? '<button type="button" class="btn sm" data-pp>Pagar</button>' : ''}</td></tr>`; }).join('')}</tbody></table></div>${ams.length || f.correcoes?.length ? `<p class="sml mu">${ams.map(a => `Amortização de ${R(a.valor)} em ${dBR(a.pago_em)}`).concat((f.correcoes || []).map(c => `Saldo do banco em ${dBR(c.data)}: ${R(c.saldo)}`)).join('<br>')}</p>` : ''}`,
    [...(f.sistema !== 'fixa' ? [{ t: 'Informar saldo do banco', c: 'l', f: () => formulario('Saldo do banco', [{ k: 'saldo', r: 'Saldo devedor', t: 'val', v: r.saldo, g: 1, w: 1, ob: 1 }, { k: 'data', r: 'Na data', t: 'data', v: hoje(), ob: 1 }], o => G(upd('financiamentos', f.id, { correcoes: [...(f.correcoes || []).filter(c => c.data !== o.data), o] }), 'Saldo atualizado e parcelas recalculadas.')) }] : []), { t: 'Fechar', c: 'pri', f: fechar }], true);
  const b = $('[data-pp]'); if (b) { b.onclick = () => pagar(D.lancamentos.find(l => l.financiamento_id === f.id && l.parcela === r.prox.num) || K.parcelaVirtual(f, r.prox)); if (r.prox.num - f.numero_inicial > 4) b.scrollIntoView({ block: 'center' }); }
}
const amortizar = f => formulario('Amortização extra', [{ k: 'valor', r: 'Valor', t: 'val', g: 1, w: 1, ob: 1 }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }, { k: 'conta_id', r: 'Saiu de', t: 'sel', op: opContas(), v: f.conta_id || minhaConta() }, { k: 'amort', r: 'Para diminuir', t: 'sel', op: [['prazo', 'o prazo (termina antes)'], ['parcela', 'o valor das parcelas']], w: 1 }], o => { const s = K.resumoFin(f, D.lancamentos, hoje()).saldo; if (o.valor > s + .01) throw new Error(`O saldo devedor é ${R(s)}.`); return G(ins('lancamentos', { id: uid(), tipo: 'despesa', descricao: 'Amortização: ' + f.nome, valor: o.valor, data: o.data, pago: true, pago_em: o.data, conta_id: o.conta_id, categoria_id: f.categoria_id, quem: f.quem, financiamento_id: f.id, amort: o.amort }), 'Amortização registrada.'); });

/* ---------- Ajustes ---------- */
function tAjustes() {
  const ab = [['categorias', 'Categorias'], ['pessoas', 'Pessoas'], ['historico', 'Histórico'], ['app', 'App e conta']]; let c = '', bt = '';
  if (S.aj === 'categorias') { bt = `<button class="btn pri" data-ac="cat">${I('mais')}Categoria</button>`; c = `<div class="c2" style="grid-template-columns:repeat(auto-fit,minmax(280px,1fr))">${[['despesa', 'Despesas'], ['receita', 'Receitas']].map(([t, n]) => `<section class="card"><div class="pad" style="padding-bottom:8px"><h3>${n}</h3></div>${ord(D.categorias.filter(x => x.tipo === t)).map(x => `<div class="it"><i class="dot" style="background:${esc(x.cor)}"></i><button class="tx" data-ct="${x.id}"><b class="${x.ativo ? '' : 'mu'}">${esc(x.nome)}${x.ativo ? '' : ' (arquivada)'}</b></button></div>`).join('')}</section>`).join('')}</div>`; }
  if (S.aj === 'pessoas') c = `<section class="card">${D.membros.map(m => `<div class="it">${qm(m.id)}<div class="tx"><b>${esc(m.nome)}</b><span>${esc(m.email)}</span></div>${m.dono ? '<span class="tag">Dono</span>' : m.liberado ? '<span class="tag ok">Com acesso</span>' : '<span class="tag wr">Aguardando</span>'}${eu.perfil.dono && !m.dono ? (m.liberado ? `<button class="btn sm bad" data-lib="${m.id}|0">Bloquear</button>` : `<button class="btn sm pri" data-lib="${m.id}|1">Liberar</button><button class="btn sm gh" data-rcs="${m.id}">Recusar</button>`) : ''}</div>`).join('')}</section><p class="nt" style="margin-top:14px">O A² aceita duas pessoas. Quem tem acesso vê e altera tudo; cada mudança fica no Histórico com o nome de quem fez. Confira o e-mail antes de liberar.</p>`;
  if (S.aj === 'historico') c = '<section class="card" id="hist"><div class="vz">Carregando…</div></section>';
  if (S.aj === 'app') c = `<div class="c2"><section class="card pad grid"><h3>Meu perfil</h3><div style="display:flex;align-items:center;gap:10px">${qm(eu.id)}<div><b>${esc(eu.perfil.nome)}</b><br><span class="mu sml">${esc(eu.email)}</span></div></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" data-ac="perfil">Nome e cor</button><button class="btn" data-ac="senha">Trocar senha</button><button class="btn bad" data-ac="sair">${I('porta')}Sair</button></div><p class="nt">O login é o mesmo do Oralis: trocar a senha aqui troca lá também.</p></section><section class="card pad grid"><h3>Sincronização</h3><p>${D.pend ? `${D.pend} ${D.pend > 1 ? 'mudanças esperando' : 'mudança esperando'} para ir ao banco.` : 'Tudo o que você lançou está no banco.'}</p><p class="mu sml">Última atualização: ${D.ultima ? new Date(D.ultima).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'ainda não'}. Uma cópia dos dados fica neste aparelho para abrir sem internet; ao sair, ela é apagada.</p><button class="btn" data-ac="sinc">Sincronizar agora</button><p class="mu sml">Created by A.F. de Souza · Versão ${VERSAO_APP}</p></section></div>`;
  return topo('Ajustes', bt) + `<div class="seg" style="margin-bottom:14px">${ab.map(([k, n]) => `<button data-aba="${k}" class="${k === S.aj ? 'on' : ''}">${n}${k === 'pessoas' && eu.perfil.dono && D.membros.some(m => !m.dono && !m.liberado) ? ' •' : ''}</button>`).join('')}</div>` + c;
}
const formCat = c => formulario(c ? 'Editar categoria' : 'Nova categoria', [{ k: 'nome', r: 'Nome', v: c?.nome, ob: 1, w: 1 }, ...(c ? [] : [{ k: 'tipo', r: 'Usar em', t: 'sel', op: [['despesa', 'Despesas'], ['receita', 'Receitas']] }]), { k: 'cor', r: 'Cor', t: 'cor', v: c?.cor || '#2f7bff' }], o => { if (D.categorias.some(x => x.id !== c?.id && x.tipo === (c?.tipo || o.tipo) && norm(x.nome) === norm(o.nome))) throw new Error('Já existe uma categoria com esse nome.'); return G(c ? upd('categorias', c.id, o) : ins('categorias', { id: uid(), ...o, ativo: true }), 'Categoria salva.'); }, { bts: c ? [apagarOuArquivar('categorias', c, ['lancamentos', 'recorrentes', 'financiamentos'].some(t => D[t].some(x => x.categoria_id === c.id)), 'categoria')] : [] });
const TN = { contas: 'conta', cartoes: 'cartão', categorias: 'categoria', recorrentes: 'conta fixa', objetivos: 'objetivo', obj_mov: 'valor guardado', financiamentos: 'financiamento', lancamentos: 'lançamento', faturas_pag: 'pagamento de fatura', investimentos: 'investimento', inv_mov: 'movimento de investimento', membros: 'pessoa' };
const CN = { valor: 'valor', descricao: 'descrição', data: 'data', pago: 'pago', pago_em: 'pago em', nome: 'nome', meta: 'meta', limite: 'limite', categoria_id: 'categoria', conta_id: 'conta', quem: 'de quem', fatura: 'fatura', liberado: 'acesso', ativo: 'ativo', taxa: 'taxa', fim: 'fim', dia: 'dia', dia_util: 'dia útil', forma: 'tipo de transação', saldo_inicial: 'saldo de partida', obs: 'observação' };
async function carregarHist() {
  const el = $('#hist'); if (!el) return; const { data, error } = await db.from('a2_historico').select('*').order('em', { ascending: false }).limit(150); if (!$('#hist')) return;
  if (error) return el.innerHTML = vazio(/fetch|network/i.test(error.message) ? 'O histórico precisa de internet.' : esc(msgErro(error)));
  const fv = (k, v) => v == null ? 'vazio' : typeof v === 'boolean' ? (v ? 'sim' : 'não') : k === 'categoria_id' ? cNome(v) : k === 'conta_id' ? por('contas', v)?.nome || '?' : k === 'quem' ? qNome(v) : ['valor', 'meta', 'limite', 'saldo_inicial'].includes(k) ? R(v) : /^\d{4}-\d\d-\d\d$/.test(v) ? dBR(v) : String(v);
  $('#hist').innerHTML = data.map(x => { const r = x.depois || x.antes || {}, mud = x.acao === 'alteração' ? Object.keys(CN).filter(k => JSON.stringify(x.antes?.[k]) !== JSON.stringify(x.depois?.[k])).map(k => `${CN[k]}: ${fv(k, x.antes?.[k])} → ${fv(k, x.depois?.[k])}`).join('; ') : ''; return `<div class="it"><div class="tx"><b style="white-space:normal">${esc(x.usuario_nome || 'Sistema')}: ${x.acao} de ${TN[x.tabela] || x.tabela}</b><span style="white-space:normal">${esc([r.descricao || r.nome, x.tabela !== 'categorias' && r.valor != null && !mud ? R(r.valor) : '', mud].filter(Boolean).join(' · '))}</span></div><div class="v"><small>${new Date(x.em).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small></div></div>`; }).join('') || vazio('Nenhuma alteração ainda.');
}

/* ---------- navegação ---------- */
const TELAS = { inicio: ['Início', tInicio], lanc: ['Lançamentos', tLanc], cartoes: ['Cartões', tCartoes], contas: ['Contas', tContas], inv: ['Investimentos', tInv], plano: ['Planejamento', tPlano], ajustes: ['Ajustes', tAjustes] };
const bNav = (k, n, bd) => `<button class="nav ${S.v === k ? 'on' : ''}" data-v="${k}" ${S.v === k ? 'aria-current="page"' : ''}>${I(k)}<span>${n}</span>${bd ? `<span class="bd">${bd}</span>` : ''}</button>`;
function menus() {
  const h = hoje(), at = pendentes(dd(), K.somaDias(h, -1)).length + faturasAbertas(dd()).filter(f => f.vence < h).length, pe = eu.perfil.dono ? D.membros.filter(m => !m.dono && !m.liberado).length : 0, bd = { inicio: at, ajustes: pe };
  $('#navSide').innerHTML = Object.entries(TELAS).map(([k, t]) => bNav(k, t[0], bd[k])).join('');
  $('#bottom').innerHTML = bNav('inicio', 'Início', at) + bNav('lanc', 'Lançamentos') + `<button class="ad" data-novo aria-label="Novo lançamento">${I('mais')}</button>` + bNav('cartoes', 'Cartões') + `<button class="nav ${['contas', 'inv', 'plano', 'ajustes'].includes(S.v) ? 'on' : ''}" data-mais>${I('menu')}<span>Menu</span>${pe ? `<span class="bd">${pe}</span>` : ''}</button>`;
  $('#fab').innerHTML = I('mais') + 'Lançar'; $('#fab').onclick = () => novoLanc('despesa');
  $('#perfil').innerHTML = perfilHTML(); ligarPerfil($('#perfil'));
  $('[data-novo]').onclick = () => folha([['despesa', 'sai', 'Despesa'], ['receita', 'ent', 'Receita'], ['cartao', 'cartoes', 'Compra no cartão'], ['transferencia', 'tr', 'Transferência entre contas']].map(([k, i, n]) => [i, n, () => novoLanc(k)]));
  $('[data-mais]').onclick = () => folha(['contas', 'inv', 'plano', 'ajustes'].map(k => [k, TELAS[k][0], () => ir(k)]), true);
  $$('[data-v]').forEach(b => b.onclick = () => ir(b.dataset.v));
}
const perfilHTML = () => `<button class="pf" data-perfil title="Nome, cor e senha">${qm(eu.id)}<span><b>${esc(eu.perfil.nome)}</b><small>${eu.perfil.dono ? 'Dono do A²' : 'Com acesso'}</small></span></button><button class="sr" data-sair>${I('porta')}Sair</button>`;
const ligarPerfil = e => { $('[data-perfil]', e).onclick = () => { fecharMenu(); S.aj = 'app'; ir('ajustes'); }; $('[data-sair]', e).onclick = () => { fecharMenu(); sair(); }; };
function folha(l, perfil) { const m = $('#menu'); m.classList.remove('hide'); m.innerHTML = `<div role="menu">${l.map((x, i) => `<button class="nav" role="menuitem" data-i="${i}">${I(x[0])}<span>${x[1]}</span></button>`).join('')}${perfil ? `<div class="perfil">${perfilHTML()}</div>` : ''}</div>`; if (perfil) ligarPerfil(m); m.onclick = e => { const b = e.target.closest('[data-i]'); if (b || e.target === m) fecharMenu(); if (b) l[+b.dataset.i][2](); }; $('[data-i]', m).focus(); }
const fecharMenu = () => { $('#menu').classList.add('hide'); $('#menu').innerHTML = ''; };
function ir(v) { S.v = v; if (v === 'inv') Dados.cotacoes(); if (v === 'cartoes') S.fat = null; scrollTo(0, 0); tela(); }
const ACOES = { kit: () => formKit(), caixinha: () => formCaixinha(), moeda: () => formMoeda(), conta: () => formConta(), cartao: () => formCartao(), edcartao: () => formCartao(por('cartoes', S.cartao)), despesa: () => novoLanc('despesa'), transferencia: () => novoLanc('transferencia'), compra: () => novoLanc('cartao', { cartao_id: S.cartao }), pagfat: pagarFatura, csv: baixarCSV, inv: () => formInv(), invarq: () => { S.invArq = !S.invArq; tela(); }, fixa: () => { novoLanc('despesa'); const e = $('#modal form').elements; e.rep.value = 'fixo'; e.rep.dispatchEvent(new Event('change', { bubbles: true })); }, obj: () => formObj(), fin: () => formFin(), cat: () => formCat(), sinc: async () => { const ok = await Dados.sincronizar(); toast(ok ? 'Tudo atualizado.' : 'Não foi possível conectar agora.', !ok); }, sair,
  senha: () => formulario('Trocar senha', [{ k: 's', r: 'Nova senha', ob: 1, w: 1, h: 'Pelo menos 6 caracteres. Vale também para o Oralis.' }], async o => { if (o.s.length < 6) throw new Error('Use pelo menos 6 caracteres.'); const { error } = await db.auth.updateUser({ password: o.s }); if (error) throw error; toast('Senha trocada.'); }, { pronto: f => { f.elements.s.type = 'password'; f.elements.s.autocomplete = 'new-password'; } }),
  perfil: () => formulario('Meu perfil', [{ k: 'n', r: 'Nome', v: eu.perfil.nome, ob: 1 }, { k: 'c', r: 'Minha cor', t: 'cor', v: eu.perfil.cor }], async o => { const { error } = await db.rpc('a2_meu_perfil', { p_nome: o.n, p_cor: o.c }); if (error) throw error; await Dados.puxar(); }) };
// cotação ao vivo: troca só os números que mudaram, sem redesenhar a tela
let ultPinta = 0; function pintar() {
  if (!eu?.perfil || document.hidden || !['inicio', 'inv'].includes(S.v) || (S.v === 'inicio' && Date.now() - ultPinta < 5e3)) return; const vs = $$('#main [data-lv]'); if (!vs.length) return; ultPinta = Date.now();
  const t = document.createElement('template'); t.innerHTML = TELAS[S.v][1](); const nv = new Map([...t.content.querySelectorAll('[data-lv]')].map(e => [e.dataset.lv, e]));
  vs.forEach(e => { const n = nv.get(e.dataset.lv); if (!n || (n.innerHTML === e.innerHTML && n.className === e.className)) return; const a = lerValor($('.pr', e)?.textContent), b = lerValor($('.pr', n)?.textContent); e.innerHTML = n.innerHTML; e.className = n.className; const p = $('.pr', e); if (p && a !== b) p.classList.add(b > a ? 'sobe' : 'desce'); });
}
function sincTxt() { const off = !D.on || !navigator.onLine || D.pend; $$('[data-sinc]').forEach(b => { b.className = 'sinc' + (off ? ' off' : ''); b.innerHTML = '<i></i>' + (!D.on || !navigator.onLine ? 'Sem internet' + (D.pend ? `, ${D.pend} na fila` : '') : D.pend ? `Enviando ${D.pend}` : 'Sincronizado'); b.onclick = ACOES.sinc; }); }
function tela() {
  if (!eu?.perfil || $('#app').classList.contains('hide')) return; MAPA.clear();
  const foco = document.activeElement?.dataset?.fl === 'q' ? document.activeElement.selectionStart : null;
  document.body.classList.toggle('so1', gente().length < 2);
  $('#main').innerHTML = TELAS[S.v][1](); menus(); ligarItens(); sincTxt();
  $$('[data-tema]').forEach(b => { b.innerHTML = I('lua'); b.onclick = alternarTema; });
  const on = (a, f) => $$(`#main [data-${a}]`).forEach(b => { b.onclick = () => f(b.dataset[a], b); });
  on('iv', v => { S.iv = v; Dados.cotacoes(); tela(); }); on('mvi', v => { const [t, id] = v.split('|'), i = por('investimentos', id); formMov(i, t, K.posicao(i, D.inv_mov, PX(), hoje())); }); ligarDicas(); on('dia', verDia); on('tdf', v => { S.tdf = v; tela(); }); on('tab', () => { S.tab = !S.tab; tela(); }); on('irm', v => { S.mes = v; tela(); }); on('vv', ir);
  on('mm', v => { S.mes = K.somaMes(S.mes, +v); tela(); }); on('ff', v => { S.fat = K.somaMes(S.fat, +v); tela(); }); on('ac', v => ACOES[v]()); on('pl', v => { S.v = 'plano'; S.plano = v; tela(); }); on('aba', v => { S.aj = v; tela(); });
  on('car', v => { S.cartao = v; S.fat = null; tela(); }); on('fat', v => { [S.cartao, S.fat] = v.split('|'); S.v = 'cartoes'; scrollTo(0, 0); tela(); }); on('dpf', v => confirma('Desfazer pagamento', 'A fatura volta a ficar em aberto e o valor volta para a conta.', 'Desfazer', async () => { await G(del('faturas_pag', v), 'Pagamento desfeito.'); fechar(); }));
  on('aj', v => acertarSaldo(por('contas', v))); on('ec', v => formConta(por('contas', v))); on('inv', verInv); $$('[data-inv]').forEach(b => b.onkeydown = e => { if (e.key === 'Enter') verInv(b.dataset.inv); });
  on('rec', v => editarFixa(por('recorrentes', v))); on('meta', v => formMeta(cat(v))); on('ob', v => formObj(por('objetivos', v))); on('gu', v => guardarObj(por('objetivos', v))); on('ft', v => verFin(por('financiamentos', v))); on('am', v => amortizar(por('financiamentos', v))); on('fe', v => formFin(por('financiamentos', v))); on('ct', v => formCat(cat(v)));
  on('lib', async v => { const [id, ok] = v.split('|'); const { error } = await db.rpc('a2_liberar', { p_id: id, p_ok: ok === '1' }); if (error) return toast(msgErro(error), true); await Dados.puxar(); toast(ok === '1' ? 'Acesso liberado.' : 'Acesso bloqueado.'); }); on('rcs', async id => { const { error } = await db.rpc('a2_recusar', { p_id: id }); if (error) return toast(msgErro(error), true); await Dados.puxar(); toast('Pedido recusado.'); });
  $$('[data-fl]').forEach(e => e[e.type === 'search' ? 'oninput' : 'onchange'] = () => { S.fl[e.dataset.fl] = e.value; tela(); });
  if (foco != null) { const q = $('[data-fl="q"]'); q.focus(); q.setSelectionRange(foco, foco); }
  if (S.v === 'ajustes' && S.aj === 'historico') carregarHist();
}

/* ---------- entrada ---------- */
function telaLogin(modo = 'entrar', msg) {
  $('#app').classList.add('hide'); $('#auth').classList.remove('hide'); const cr = modo === 'criar';
  $('#authBox').innerHTML = `<div class="seg" style="margin-bottom:14px"><button data-m="entrar" class="${cr ? '' : 'on'}">Entrar</button><button data-m="criar" class="${cr ? 'on' : ''}">Criar cadastro</button></div><form>${cr ? '<label class="f">Seu nome<input name="nome" required autocomplete="name"></label>' : ''}<label class="f">E-mail<input name="email" type="email" required autocomplete="email"></label><label class="f">Senha<input name="senha" type="password" required minlength="6" autocomplete="${cr ? 'new-password' : 'current-password'}"></label>${msg ? `<p class="nt er" role="alert">${esc(msg)}</p>` : ''}<button class="btn pri">${cr ? 'Criar cadastro' : 'Entrar'}</button>${cr ? '<p class="nt">Depois do cadastro, o seu acesso precisa ser liberado.</p>' : ''}</form>`;
  $$('#authBox [data-m]').forEach(b => b.onclick = () => telaLogin(b.dataset.m));
  $('#authBox form').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements, b = $('#authBox .btn'); b.disabled = true; const email = f.email.value.trim().toLowerCase(), password = f.senha.value;
    try { if (cr) { const { data, error } = await db.auth.signUp({ email, password, options: { data: { nome: f.nome.value.trim(), app: 'a2' } } }); if (error && !/sending|confirmation/i.test(error.message)) throw error; if (data?.session) return await entrou(data.session.user); } const { data, error } = await db.auth.signInWithPassword({ email, password }); if (error) throw error; await entrou(data.user); }
    catch (x) { let t = msgErro(x); if (/invalid login/i.test(t)) t = 'E-mail ou senha incorretos.'; if (/already/i.test(t)) t = 'Este e-mail já tem cadastro. Use “Entrar” com a mesma senha.'; if (/password should/i.test(t)) t = 'A senha precisa ter pelo menos 6 caracteres.'; const n = f.nome?.value; telaLogin(modo, t); const g = $('#authBox form').elements; g.email.value = email; if (g.nome) g.nome.value = n; } finally { b.disabled = false; }
  };
}
let aberto = false;
async function abrirApp(user, perfil) {
  if (aberto && eu && eu.id !== user.id) { lem('eu', JSON.stringify({ id: user.id, email: user.email, perfil })); return location.reload(); } // outra pessoa entrou neste aparelho
  eu = { id: user.id, email: user.email, perfil }; lem('eu', JSON.stringify(eu)); $('#auth').classList.add('hide'); $('#app').classList.remove('hide');
  if (!aberto) { aberto = true; await Dados.abrir(db, user.id, { aviso: (q, tab) => {
      if (q === 'sync') { sincTxt(); if (S.v === 'ajustes' && S.aj === 'app' && $('#modal').classList.contains('hide')) tela(); return; } if (q === 'local') return; if (q === 'vivo') return pintar();
      Dados.aoVivo();
      const p = pes(eu.id); if (p) { eu.perfil = p; lem('eu', JSON.stringify(eu)); if (!p.dono && !p.liberado) return location.reload(); }
      if ($('#modal').classList.contains('hide') && $('#menu').classList.contains('hide')) tela(); else S.sujo = true;
    }, falha: e => toast('Uma mudança não foi aceita: ' + msgErro(e), true) }); }
  if (!D.membros.length) D.membros = [perfil];
  tela();
}
async function entrou(user) {
  const { data: p, error } = await db.rpc('a2_entrar'); if (error) throw error;
  if (!p.dono && !p.liberado) {
    lem('eu', ''); $('#app').classList.add('hide'); $('#auth').classList.remove('hide');
    $('#authBox').innerHTML = `<div class="grid" style="text-align:center"><h2>Pedido enviado</h2><p class="mu">Olá, ${esc(p.nome)}. Falta o dono do A² liberar o seu acesso em Ajustes, Pessoas.</p><button class="btn pri" id="bA">Já liberou? Atualizar</button><button class="btn gh" id="bS">Sair</button></div>`;
    $('#bA').onclick = () => entrou(user).catch(e => toast(msgErro(e), true)); $('#bS').onclick = async () => { await db.auth.signOut({ scope: 'local' }); telaLogin(); }; return;
  }
  await abrirApp(user, p); Dados.ligar(); await Dados.sincronizar(); Dados.indices(A2_CONFIG.url); Dados.cotacoes(); Dados.aoVivo();
}
async function sair() {
  const f = async () => { await db.auth.signOut({ scope: 'local' }).catch(() => {}); await Dados.limpar(); lem('eu', ''); location.reload(); };
  if (D.pend) await Dados.enviar();
  if (!D.pend) return f(); // nada pendente: sai direto
  confirma('Sair', `<b>${D.pend} ${D.pend > 1 ? 'mudanças ainda não foram' : 'mudança ainda não foi'} para o banco</b> e se perde se você sair agora. Conecte à internet antes.`, 'Sair e perder', f);
}
async function iniciar() {
  $$('.ver').forEach(e => e.textContent = 'Versão ' + VERSAO_APP); const t0 = Date.now(), previa = location.pathname.includes('/previa/');
  if ('serviceWorker' in navigator && !previa) { let r1 = false; const tinha = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(r => { r.update().catch(() => {}); navigator.serviceWorker.controller?.postMessage('guardar'); }).catch(() => {}); navigator.serviceWorker.addEventListener('controllerchange', () => { if (r1 || !tinha || !$('#modal').classList.contains('hide')) return; r1 = true; location.reload(); }); }
  db = supabase.createClient(A2_CONFIG.url, A2_CONFIG.anonKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'a2-login' } });
  const some = () => setTimeout(() => { const s = $('#splash'); if (s) { s.classList.add('s'); setTimeout(() => s.remove(), 400); } }, Math.max(0, 700 - (Date.now() - t0)));
  let g = null; try { g = JSON.parse(lem('eu') || 'null'); } catch (e) { }
  if (g?.id && g.perfil) { await abrirApp(g, g.perfil); some(); } // abre na hora com a cópia do aparelho
  let ses = null, er = null; try { const r = await db.auth.getSession(); ses = r.data.session; er = r.error; } catch (e) { er = e; }
  const semNet = !navigator.onLine || /fetch|network|retry/i.test((er?.name || '') + (er?.message || ''));
  if (ses) { try { await entrou(ses.user); } catch (e) { if (g?.id) { D.on = false; sincTxt(); Dados.ligar(); } else telaLogin('entrar', msgErro(e)); } }
  else if (g?.id && semNet) { D.on = false; sincTxt(); const t = async () => { removeEventListener('online', t); const { data } = await db.auth.getSession(); if (data.session) entrou(data.session.user).catch(console.error); else telaLogin('entrar', 'Entre de novo para enviar o que foi lançado sem internet.'); }; addEventListener('online', t); }
  else telaLogin('entrar', g?.id ? 'Seu login expirou. Entre de novo.' : '');
  some();
}
addEventListener('DOMContentLoaded', () => iniciar().catch(e => { console.error(e); $('#splash')?.remove(); telaLogin('entrar', msgErro(e)); }));
{ let c0 = innerWidth <= 600; addEventListener('resize', () => { const c = innerWidth <= 600; if (c !== c0) { c0 = c; if ($('#modal').classList.contains('hide')) tela(); } }); } // girou o aparelho: redesenha
