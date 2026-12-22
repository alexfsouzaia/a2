/* A² — finanças da nossa casa. Telas. Created by A.F. de Souza. */
'use strict';
const VERSAO_APP = '22/12/2026 v1';
const { D, gravar } = Dados, K = Calc, N = K.N;
let db, eu = null;
const S = { v: 'inicio', mes: mesAtual(), fl: { tipo: '', quem: '', cat: '', q: '' }, cartao: null, plano: 'fixas', aj: 'categorias' };

/* ---------- utilidades ---------- */
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }), R = v => nf.format(N(v)), pc = v => N(v).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
function hoje() { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); }
function mesAtual() { return hoje().slice(0, 7); }
const MES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'], SEM = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
const mNome = m => MES[+m.slice(5) - 1] + ' de ' + m.slice(0, 4), mCurto = m => MES[+m.slice(5) - 1].slice(0, 3);
const dBR = d => d ? d.split('-').reverse().join('/') : '', dC = d => d ? d.slice(8) + '/' + d.slice(5, 7) : '';
function lerValor(s) { s = String(s ?? '').replace(/[R$\s]/g, ''); if (!s) return NaN; if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.'); else if (/^-?\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, ''); return /^-?\d*\.?\d+$/.test(s) ? Number(s) : NaN; }
const vIn = (v, c = 2) => v == null || v === '' ? '' : N(v).toLocaleString('pt-BR', { minimumFractionDigits: c === 2 ? 2 : 0, maximumFractionDigits: c, useGrouping: false });
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const dd = () => ({ ...D, cartoesPor: Object.fromEntries(D.cartoes.map(c => [c.id, c])) });
const por = (t, id) => D[t].find(x => x.id === id), ord = (a, k = 'nome') => [...a].sort((x, y) => x[k].localeCompare(y[k], 'pt-BR'));
const lem = (k, v) => { try { if (v === undefined) return localStorage.getItem('a2-' + k); localStorage.setItem('a2-' + k, v); } catch (e) { return null; } };
function toast(m, er) { const t = $('#toast'); t.textContent = m; t.className = er ? 'err' : ''; clearTimeout(toast.h); toast.h = setTimeout(() => t.className = 'hide', er ? 5500 : 2600); }
function msgErro(e) { const m = e?.message || String(e); if (/row-level|42501|permission/i.test(m + e?.code)) return 'Seu acesso não permite fazer isso.'; if (/foreign key|23503/i.test(m + e?.code)) return 'Este item está em uso por outro lançamento.'; if (/fetch|network/i.test(m)) return 'Sem conexão com a internet.'; return m; }
const uid = () => crypto.randomUUID();
const P = { inicio: 'M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z', lanc: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01', cartoes: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM2 10h20M6 15h4', inv: 'M3 17l6-6 4 4 8-8M15 7h6v6', contas: 'M3 10 12 4l9 6zM5 10v8M10 10v8M14 10v8M19 10v8M3 20h18', plano: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 12h.01', ajustes: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z', mais: 'M12 5v14M5 12h14', menu: 'M4 7h16M4 12h16M4 17h16', x: 'M6 6l12 12M18 6 6 18', ok: 'M5 12.5l4.5 4.5L19 7.5', sai: 'M12 5v14M5 12l7 7 7-7', ent: 'M12 19V5M5 12l7-7 7 7', tr: 'M4 8h14l-4-4M20 16H6l4 4', lua: 'M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z', porta: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9', baixa: 'M12 3v12M7 10l5 5 5-5M4 21h16' };
const I = k => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`;

/* ---------- listas prontas ---------- */
const BANCOS = ['Banco do Brasil', 'Caixa Econômica Federal', 'Bradesco', 'Itaú Unibanco', 'Santander', 'Nubank', 'Inter', 'C6 Bank', 'BTG Pactual', 'XP Investimentos', 'Rico', 'Clear', 'Banco Pan', 'Banco Original', 'PicPay', 'Mercado Pago', 'PagBank (PagSeguro)', 'Neon', 'Next', 'Digio', 'Will Bank', 'Safra', 'Sicoob', 'Sicredi', 'Unicred', 'Cresol', 'Ailos', 'Banrisul', 'Banco do Nordeste', 'Banco da Amazônia', 'Banestes', 'BRB', 'Banpará', 'Banese', 'BMG', 'Daycoval', 'Sofisa Direto', 'ABC Brasil', 'BV', 'Pine', 'BS2', 'Mercantil', 'Agibank', 'Votorantim', 'Banco Rendimento', 'Paraná Banco', 'Omni', 'Fibra', 'Bmg', 'Genial Investimentos', 'Ágora Investimentos', 'NuInvest', 'Toro Investimentos', 'Órama', 'Modal', 'Warren', 'Avenue', 'Ativa Investimentos', 'Guide', 'Terra Investimentos', 'Nova Futura', 'Tesouro Direto', 'Stone', 'InfinitePay', 'Cora', 'Efí', 'Wise', 'Nomad', '99Pay', 'RecargaPay', 'Porto Bank', 'Carrefour (CSF)', 'Magalu (Luizacred)', 'Mercado Bitcoin', 'Binance', 'Foxbit', 'Brasilprev', 'Bradesco Vida e Previdência', 'Caixa Vida e Previdência', 'Icatu'].filter((b, i, a) => a.findIndex(x => norm(x) === norm(b)) === i);
// [código, nome, cálculo padrão, taxa padrão]
const TIPOS = {
  'Bancos (renda fixa)': [['poupanca', 'Poupança', 'poupanca'], ['cdb', 'CDB', 'cdi', 100], ['rdb', 'RDB', 'cdi', 100], ['cofrinho', 'Cofrinho / caixinha / conta que rende', 'cdi', 100], ['lci', 'LCI', 'cdi', 90], ['lca', 'LCA', 'cdi', 90], ['lcd', 'LCD', 'cdi', 90], ['lig', 'LIG', 'ipca', 0], ['lc', 'Letra de câmbio (LC)', 'cdi', 100], ['lf', 'Letra financeira (LF)', 'cdi', 100], ['compromissada', 'Operação compromissada', 'cdi', 100]],
  'Tesouro Direto': [['t_selic', 'Tesouro Selic', 'selic', 0], ['t_reserva', 'Tesouro Reserva', 'selic', 0], ['t_pre', 'Tesouro Prefixado', 'pre', 0], ['t_ipca', 'Tesouro IPCA+', 'ipca', 0], ['t_renda', 'Tesouro RendA+', 'ipca', 0], ['t_educa', 'Tesouro Educa+', 'ipca', 0]],
  'Crédito privado': [['cri', 'CRI', 'ipca', 0], ['cra', 'CRA', 'ipca', 0], ['deb', 'Debênture comum', 'cdi_mais', 0], ['deb_inc', 'Debênture incentivada', 'ipca', 0]],
  'Fundos e previdência': [['fundo_rf', 'Fundo de renda fixa', 'manual'], ['fundo_multi', 'Fundo multimercado', 'manual'], ['fundo_acoes', 'Fundo de ações', 'manual'], ['fundo_camb', 'Fundo cambial', 'manual'], ['previdencia', 'Previdência privada (PGBL / VGBL)', 'manual']],
  'Bolsa e outros': [['acoes', 'Ações', 'manual'], ['fii', 'Fundo imobiliário (FII)', 'manual'], ['fiagro', 'Fiagro', 'manual'], ['etf', 'ETF', 'manual'], ['bdr', 'BDR', 'manual'], ['coe', 'COE', 'manual'], ['cripto', 'Criptomoedas', 'manual'], ['ouro', 'Ouro', 'manual'], ['exterior', 'Investimento no exterior / dólar', 'manual'], ['outro', 'Outro', 'manual']]
};
const TP = Object.fromEntries(Object.values(TIPOS).flat().map(t => [t[0], t]));
const CALC = { cdi: '% do CDI', cdi_mais: 'CDI + % ao ano', selic: 'Selic + % ao ano', pre: 'Prefixado (% ao ano)', ipca: 'IPCA + % ao ano', poupanca: 'Regra da poupança', manual: 'Valor informado por mim' };
const taxaTxt = i => ({ cdi: pc(i.taxa) + ' do CDI', cdi_mais: 'CDI + ' + pc(i.taxa), selic: N(i.taxa) ? 'Selic + ' + pc(i.taxa) : 'Selic', pre: pc(i.taxa) + ' ao ano', ipca: 'IPCA + ' + pc(i.taxa), poupanca: 'poupança', manual: 'valor informado' })[i.calculo];
const IRT = { regressiva: 'Tabela regressiva (22,5% a 15%)', isento: 'Isento ou não calcular', cinco: '5% (LCI, LCA, CRI, CRA e LIG emitidos de 2027 em diante)', quinze: '15% sobre o ganho', vinte: '20% sobre o ganho' };
const CONTA = { corrente: 'Conta corrente', poupanca: 'Conta poupança', pagamento: 'Conta digital', salario: 'Conta salário', dinheiro: 'Dinheiro em mãos', outra: 'Outra' };
const FORMAS = ['Pix', 'Débito', 'Dinheiro', 'Boleto', 'Débito automático', 'Transferência', 'Outra'];

/* ---------- pessoas ---------- */
const gente = () => D.membros.filter(m => m.dono || m.liberado), pes = id => D.membros.find(m => m.id === id);
const qNome = id => id ? (pes(id)?.nome || 'Pessoa').split(' ')[0] : 'Casal';
const qm = id => { const p = pes(id); return `<span class="qm" title="${esc(qNome(id))}" style="background:${p ? esc(p.cor) : 'linear-gradient(135deg,#9fc0ff,#35d0ff)'}">${id ? esc(qNome(id).slice(0, 2)) : 'A²'}</span>`; };
const opQuem = () => [['', 'Casal (nós dois)'], ...gente().map(m => [m.id, m.nome])];
const opContas = vazio => [['', vazio || 'Não informar'], ...ord(D.contas.filter(c => c.ativo)).map(c => [c.id, c.nome])];
const opCats = (t, atual) => [['', 'Sem categoria'], ...ord(D.categorias.filter(c => c.tipo === t && (c.ativo || c.id === atual))).map(c => [c.id, c.nome])];
const cat = id => por('categorias', id), cNome = id => cat(id)?.nome || 'Sem categoria', cCor = id => cat(id)?.cor || '#6b7da3';
const minhaConta = () => { const u = lem('conta'), a = D.contas.filter(c => c.ativo); return (a.find(c => c.id === u) || a.find(c => c.quem === eu.id) || a[0])?.id || ''; };

/* ---------- janela e formulário ---------- */
let volta = null;
function janela(tit, html, bts = [], larga) {
  volta = volta || document.activeElement; const m = $('#modal'); m.classList.remove('hide');
  m.innerHTML = `<div class="bx ${larga ? 'lg2' : ''}" role="dialog" aria-modal="true" aria-label="${esc(tit)}"><header><h2>${esc(tit)}</h2><button class="rd" data-x aria-label="Fechar">${I('x')}</button></header><form class="cp" novalidate>${html}</form>${bts.length ? `<footer>${bts.map((b, i) => `<button type="button" class="btn ${b.c || ''}" data-b="${i}">${esc(b.t)}</button>`).join('')}</footer>` : ''}</div>`;
  $('[data-x]', m).onclick = fechar; m.onmousedown = e => { if (e.target === m) fechar(); };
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
    else if (c.t === 'val' || c.t === 'num') el = `<input ${at} inputmode="${c.neg ? 'text' : 'decimal'}" autocomplete="off" class="${c.g ? 'vl' : ''}" value="${vIn(c.v, c.t === 'val' ? 2 : 6)}">`;
    else if (c.t === 'area') el = `<textarea ${at} rows="2">${esc(c.v)}</textarea>`;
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
      if (c.t === 'val' || c.t === 'num') { if (v === '') v = null; else { v = lerValor(v); if (Number.isNaN(v)) throw erroCampo(c, 'não é um valor válido'); if (c.t === 'val') v = K.r2(v); if (v < 0 && !c.neg) throw erroCampo(c, 'não pode ser negativo'); } if (c.ob && !v && !c.zero) throw erroCampo(c, 'precisa ser preenchido'); if (c.ob && v == null) throw erroCampo(c, 'precisa ser preenchido'); }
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
function firmar(l) { if (!l.virtual) return []; const { virtual, ...r } = l; return [ins('lancamentos', r)]; }

/* ---------- lançamento ---------- */
function novoLanc(tipo, pre = {}) {
  if (tipo === 'cartao' && !D.cartoes.some(c => c.ativo)) { toast('Cadastre primeiro um cartão.'); S.v = 'cartoes'; tela(); return formCartao(); }
  if (tipo === 'transferencia' && D.contas.filter(c => c.ativo).length < 2) { toast('Para transferir, cadastre pelo menos duas contas.'); S.v = 'contas'; tela(); return formConta(); }
  const car = tipo === 'cartao', tra = tipo === 'transferencia', rec = tipo === 'receita', h = hoje(), cartoes = ord(D.cartoes.filter(c => c.ativo)), c0 = pre.cartao_id || lem('cartao');
  const antigos = {}; D.lancamentos.filter(l => !l.virtual && l.tipo === (rec ? 'receita' : 'despesa')).forEach(l => antigos[l.descricao] = l.categoria_id);
  const parc = f => f.rep === 'parc', fixo = f => f.rep === 'fixo'; let tocouPago = false;
  const cs = [
    { k: 'valor', r: 'Valor', t: 'val', g: 1, w: 1, ob: 1, pl: '0,00' },
    { k: 'descricao', r: 'Descrição', w: 1, ob: !tra, ls: Object.keys(antigos).slice(-300), pl: car ? 'Ex.: Supermercado' : rec ? 'Ex.: Salário' : tra ? 'Opcional' : 'Ex.: Conta de luz' },
    { k: 'data', r: car ? 'Data da compra' : tra ? 'Data' : rec ? 'Data do recebimento' : 'Vencimento', t: 'data', v: h, ob: 1 }
  ];
  if (car) cs.push({ k: 'cartao_id', r: 'Cartão', t: 'sel', op: cartoes.map(c => [c.id, c.nome]), v: cartoes.some(c => c.id === c0) ? c0 : cartoes[0].id });
  if (tra) cs.push({ k: 'conta_id', r: 'Sai de', t: 'sel', op: opContas('Escolha…').slice(0), v: minhaConta(), ob: 1 }, { k: 'conta_destino', r: 'Entra em', t: 'sel', op: opContas('Escolha…'), ob: 1 });
  else cs.push({ k: 'categoria_id', r: 'Categoria', t: 'sel', op: opCats(rec ? 'receita' : 'despesa') });
  cs.push({ k: 'quem', r: tra ? 'Quem fez' : 'De quem é', t: 'sel', op: opQuem(), v: eu.id });
  if (car) cs.push({ k: 'estorno', r: 'É um estorno (devolução do valor)', t: 'ck', w: 1 });
  if (!tra) cs.push({ k: 'rep', r: 'Repetição', t: 'sel', op: [['', 'Só uma vez'], ['parc', 'Parcelado'], ['fixo', car ? 'Todo mês (assinatura)' : 'Todo mês (conta fixa)']], se: f => !f.estorno },
    { k: 'n', r: 'Número de parcelas', t: 'int', v: 2, min: 2, max: 480, ob: 1, se: parc }, { k: 'modo', r: 'O valor digitado é', t: 'sel', op: [['total', 'o total da compra'], ['cada', 'o valor de cada parcela']], se: parc },
    { k: 'ini', r: 'Começar na parcela', t: 'int', v: 1, max: 480, ob: 1, h: 'Já está pagando? Coloque a próxima parcela.', se: parc },
    { k: 'fim', r: 'Até quando', t: 'mes', h: 'Deixe vazio se não tem fim.', se: fixo });
  if (car) cs.push({ k: 'ajf', r: 'Fatura', t: 'sel', op: [['0', 'Automática'], ['1', 'Uma depois'], ['-1', 'Uma antes']], v: '0', h: ' ' });
  if (!car && !tra) cs.push({ k: 'conta_id', r: rec ? 'Entra em' : 'Conta', t: 'sel', op: opContas(), v: minhaConta() }, { k: 'forma', r: 'Forma', t: 'sel', op: [['', 'Não informar'], ...FORMAS.map(x => [x, x])], v: '' },
    { k: 'pago', r: rec ? 'Já recebi' : 'Já foi pago', t: 'ck', v: 1, w: 1, se: f => !parc(f) || +f.ini === 1 || true });
  cs.push({ k: 'obs', r: 'Observação', w: 1 });
  const seg = `<div class="seg">${[['despesa', 'Despesa'], ['receita', 'Receita'], ['cartao', 'Cartão'], ['transferencia', 'Transferência']].map(([k, n]) => `<button type="button" data-tp="${k}" class="${k === tipo ? 'on' : ''}">${n}</button>`).join('')}</div>`;
  const dicaFat = el => { if (!car) return; const c = por('cartoes', el.cartao_id.value), s = $('[data-c="ajf"] small'); if (c && el.data.value) { const f = K.somaMes(K.faturaDe(c, el.data.value), +el.ajf.value); s.textContent = `Entra na que vence em ${dBR(K.vencFatura(c, f))}.`; } };
  formulario('Novo lançamento', cs, async o => {
    const base = { descricao: o.descricao || 'Transferência', quem: o.quem, obs: o.obs, categoria_id: o.categoria_id || null }, tp = car ? (o.estorno ? 'receita' : 'despesa') : tipo;
    if (tra && o.conta_id === o.conta_destino) throw new Error('Escolha duas contas diferentes.');
    if (o.conta_id) lem('conta', o.conta_id); if (car) lem('cartao', o.cartao_id);
    const c = car && por('cartoes', o.cartao_id), f0 = car && K.somaMes(K.faturaDe(c, o.data), +o.ajf);
    if (o.rep === 'fixo') {
      const ref = o.data.slice(0, 7); if (o.fim && o.fim < ref) throw new Error('O mês final é anterior ao início.');
      const r = { id: uid(), ...base, tipo: tp, valor: o.valor, dia: +o.data.slice(8), conta_id: car ? null : o.conta_id, cartao_id: car ? o.cartao_id : null, forma: o.forma || null, inicio: ref, fim: o.fim, pulados: [] }, ops = [ins('recorrentes', r)];
      if (o.pago || (car && +o.ajf)) { const v = K.recorrenteNoMes(r, ref, dd().cartoesPor); if (car) v.fatura = f0; ops.push(...firmar({ ...v, pago: !!o.pago, pago_em: o.pago ? (o.data > h ? h : o.data) : null })); }
      return G(ops, 'Conta fixa criada.');
    }
    if (o.rep === 'parc') {
      if (o.ini > o.n) throw new Error('A parcela inicial é maior que o número de parcelas.');
      const vs = o.modo === 'cada' ? Array(o.n).fill(o.valor) : K.parcelar(o.valor, o.n), g = uid(), ops = []; if (vs.some(v => v <= 0)) throw new Error('O valor é pequeno demais para esse número de parcelas.');
      for (let k = o.ini; k <= o.n; k++) { const j = k - o.ini, pg = !car && j === 0 && o.pago; ops.push(ins('lancamentos', { id: uid(), ...base, tipo: tp, valor: vs[k - 1], data: car ? o.data : K.maisMeses(o.data, j), fatura: car ? K.somaMes(f0, j) : null, cartao_id: car ? o.cartao_id : null, conta_id: car ? null : o.conta_id, forma: o.forma || null, grupo: g, parcela: k, parcelas: o.n, pago: pg, pago_em: pg ? (o.data > h ? h : o.data) : null })); }
      return G(ops, `${ops.length} parcelas lançadas.`);
    }
    const pg = tra || !!o.pago;
    return G(ins('lancamentos', { id: uid(), ...base, tipo: tp, valor: o.valor, data: o.data, fatura: f0 || null, cartao_id: car ? o.cartao_id : null, conta_id: car ? null : o.conta_id, conta_destino: o.conta_destino || null, forma: o.forma || null, pago: pg, pago_em: pg ? (o.data > h && !tra ? h : o.data) : null }), 'Lançamento salvo.');
  }, { antes: seg, pronto: fm => { $$('[data-tp]').forEach(b => b.onclick = () => { const v = fm.elements.valor.value, ds = fm.elements.descricao.value; novoLanc(b.dataset.tp); const e = $('#modal form')?.elements; if (e?.valor) { e.valor.value = v; e.descricao.value = ds; } }); dicaFat(fm.elements); },
    muda: (n, el) => { if (n === 'pago') tocouPago = true; if (el.pago && !tocouPago) el.pago.checked = el.data.value <= hoje(); if (n === 'descricao' && antigos[el.descricao.value] && !el.categoria_id?.value && el.categoria_id) el.categoria_id.value = antigos[el.descricao.value]; dicaFat(el); } });
}
function pagar(l) {
  if (l.cartao_id) return; const rec = l.tipo === 'receita';
  if (l.pago) return confirma('Desfazer', `Marcar <b>${esc(l.descricao)}</b> como ${rec ? 'não recebido' : 'não pago'}?`, 'Desfazer', async () => { await G(upd('lancamentos', l.id, { pago: false, pago_em: null }), 'Voltou para pendente.'); fechar(); });
  formulario(rec ? 'Recebimento' : 'Pagamento', [
    { k: 'valor', r: rec ? 'Valor recebido' : 'Valor pago', t: 'val', v: l.valor, g: 1, w: 1, ob: 1 }, { k: 'pago_em', r: 'Data', t: 'data', v: hoje(), ob: 1 },
    { k: 'conta_id', r: rec ? 'Entrou em' : 'Saiu de', t: 'sel', op: opContas(), v: l.conta_id || minhaConta() }], o => G([...firmar(l), upd('lancamentos', l.id, { valor: o.valor, pago: true, pago_em: o.pago_em, conta_id: o.conta_id })], rec ? 'Recebimento registrado.' : 'Pagamento registrado.'), { antes: `<p><b>${esc(l.descricao)}</b> <span class="mu">vence em ${dBR(l.data)}</span></p>`, ok: rec ? 'Recebi' : 'Paguei' });
}
function editarLanc(l) {
  if (l.financiamento_id && !l.amort && l.virtual) return pagar(l);
  const car = !!l.cartao_id, tra = l.tipo === 'transferencia', aj = l.tipo === 'ajuste', rec = l.tipo === 'receita' && !car, serie = l.recorrente_id && por('recorrentes', l.recorrente_id) ? 'rec' : l.grupo ? 'parc' : '';
  const cs = [{ k: 'valor', r: 'Valor', t: 'val', v: l.valor, g: 1, w: 1, ob: 1, neg: aj }, { k: 'descricao', r: 'Descrição', v: l.descricao, w: 1, ob: 1 },
    { k: 'data', r: car ? 'Data da compra' : rec || tra || aj ? 'Data' : 'Vencimento', t: 'data', v: l.data, ob: 1 }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: l.quem }];
  if (!tra && !aj) cs.push({ k: 'categoria_id', r: 'Categoria', t: 'sel', op: opCats(rec ? 'receita' : 'despesa', l.categoria_id), v: l.categoria_id });
  if (car) cs.push({ k: 'fatura', r: 'Mês da fatura', t: 'mes', v: l.fatura, ob: 1 });
  else { cs.push({ k: 'conta_id', r: tra ? 'Sai de' : 'Conta', t: 'sel', op: opContas(), v: l.conta_id, ob: tra }); if (tra) cs.push({ k: 'conta_destino', r: 'Entra em', t: 'sel', op: opContas(), v: l.conta_destino, ob: 1 }); }
  if (!car && !tra && !aj) cs.push({ k: 'forma', r: 'Forma', t: 'sel', op: [['', 'Não informar'], ...FORMAS.map(x => [x, x])], v: l.forma });
  if (l.pago && !tra && !aj) cs.push({ k: 'pago_em', r: rec ? 'Recebido em' : 'Pago em', t: 'data', v: l.pago_em, ob: 1 });
  if (serie) cs.push({ k: 'alc', r: 'Aplicar em', t: 'sel', w: 1, op: serie === 'rec' ? [['um', 'Só neste mês'], ['px', 'Neste mês e nos próximos']] : [['um', 'Só nesta parcela'], ['px', 'Nesta e nas próximas ainda não pagas']], v: 'um' });
  cs.push({ k: 'obs', r: 'Observação', v: l.obs, w: 1 });
  formulario(l.parcela ? `Parcela ${l.parcela} de ${l.parcelas}` : 'Lançamento', cs, async o => {
    const { alc, ...m } = o; if (tra) { if (m.conta_id === m.conta_destino) throw new Error('Escolha duas contas diferentes.'); m.pago_em = m.data; } if (aj) m.pago_em = m.data;
    if (car && m.data !== l.data && m.fatura === l.fatura && !l.grupo) m.fatura = K.faturaDe(por('cartoes', l.cartao_id), m.data);
    if (alc === 'px' && serie === 'rec') return G(mudarSerie(l, m), 'Conta fixa atualizada.');
    const ops = [...firmar(l), upd('lancamentos', l.id, m)];
    if (alc === 'px') { const dm = car ? K.difMes(l.fatura, m.fatura) : 0; D.lancamentos.filter(x => x.grupo === l.grupo && x.parcela > l.parcela && !x.pago).forEach(x => ops.push(upd('lancamentos', x.id, { valor: m.valor, descricao: m.descricao, quem: m.quem, categoria_id: m.categoria_id ?? null, conta_id: car ? null : m.conta_id, ...(car ? { data: m.data, fatura: K.somaMes(x.fatura, dm) } : { data: K.maisMeses(m.data, x.parcela - l.parcela) }) }))); }
    return G(ops, 'Alteração salva.');
  }, { bts: [{ t: 'Excluir', c: 'bad l', f: () => excluirLanc(l, serie) }, ...(!car && !tra && !aj ? [{ t: l.pago ? 'Desfazer pagamento' : rec ? 'Recebi' : 'Paguei', f: () => pagar(l) }] : [])] });
}
// muda a conta fixa a partir de um mês; os meses anteriores ficam como estavam
function mudarSerie(l, m) {
  const r = por('recorrentes', l.recorrente_id), ref = l.mes_ref, ops = [], novo = { tipo: r.tipo, descricao: m.descricao, valor: m.valor, dia: +m.data.slice(8), categoria_id: m.categoria_id ?? null, conta_id: r.cartao_id ? null : m.conta_id, cartao_id: r.cartao_id, quem: m.quem, forma: m.forma ?? r.forma, obs: m.obs };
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
  const um = async () => { const ops = l.virtual ? [] : [del('lancamentos', l.id)]; if (l.recorrente_id && l.mes_ref) { const r = por('recorrentes', l.recorrente_id); if (r) ops.push(upd('recorrentes', r.id, { pulados: [...new Set([...(r.pulados || []), l.mes_ref])] })); } await G(ops, 'Excluído.'); fechar(); };
  const bts = [{ t: 'Cancelar', c: 'gh', f: fechar }];
  if (serie === 'rec') bts.push({ t: 'Este mês e os próximos', f: async () => { await G(encerrarSerie(por('recorrentes', l.recorrente_id), l.mes_ref), 'Conta fixa encerrada.'); fechar(); } });
  if (serie === 'parc') bts.push({ t: 'Esta e as próximas não pagas', f: async () => { await G(D.lancamentos.filter(x => x.grupo === l.grupo && (x.id === l.id || (x.parcela > l.parcela && !x.pago))).map(x => del('lancamentos', x.id)), 'Parcelas excluídas.'); fechar(); } });
  bts.push({ t: serie === 'rec' ? 'Só este mês' : serie ? 'Só esta parcela' : 'Excluir', c: 'pri', f: um });
  janela('Excluir', `<p>Excluir <b>${esc(l.descricao)}</b>, ${R(l.valor)}? A exclusão fica registrada no Histórico.</p>`, bts);
}

/* ---------- pedaços de tela ---------- */
const MAPA = new Map(); // lançamentos desenhados na tela, por id
function itemLanc(l, op = {}) {
  MAPA.set(l.id, l); const s = K.sinalDesp(l), rec = l.tipo === 'receita', h = hoje(), atras = !l.pago && !l.cartao_id && l.data < h && s;
  const sub = [l.tipo === 'transferencia' ? `${por('contas', l.conta_id)?.nome || ''} → ${por('contas', l.conta_destino)?.nome || ''}` : l.tipo === 'ajuste' ? 'Acerto de saldo' : cNome(l.categoria_id), l.parcela ? `${l.parcela}/${l.parcelas}` : l.recorrente_id ? 'todo mês' : '', l.cartao_id && !op.semCartao ? por('cartoes', l.cartao_id)?.nome : !l.cartao_id && l.pago && l.tipo !== 'transferencia' ? por('contas', l.conta_id)?.nome : '', op.data ? (l.cartao_id ? dC(l.data) : 'vence ' + dC(l.data)) : ''].filter(Boolean).join(' · ');
  const bt = l.cartao_id || l.tipo === 'transferencia' || l.tipo === 'ajuste' ? `<span style="width:28px;display:grid;place-items:center" class="mu">${I(l.cartao_id ? 'cartoes' : 'tr')}</span>` : `<button class="pg ${l.pago ? 'on' : ''}" data-pg="${l.id}" aria-label="${l.pago ? 'Desfazer pagamento de' : 'Marcar como pago:'} ${esc(l.descricao)}">${I('ok')}</button>`;
  return `<div class="it">${bt}<button class="tx" data-ed="${l.id}"><b>${esc(l.descricao)}</b><span><i class="dot" style="display:inline-block;width:8px;height:8px;margin-right:6px;background:${cCor(l.categoria_id)}"></i>${esc(sub)}</span></button>${qm(l.quem)}<div class="v ${rec ? 'in' : ''}">${rec ? '+' : l.tipo === 'despesa' ? '−' : ''}${R(l.valor)}${atras ? '<small class="ou">atrasada</small>' : !l.pago && s && !l.cartao_id ? '<small>a pagar</small>' : rec && !l.pago && !l.cartao_id ? '<small>a receber</small>' : ''}</div></div>`;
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
const invTot = () => { const Px = K.prepIndices(D.indices), h = hoje(); return D.investimentos.map(i => ({ i, p: K.posicao(i, D.inv_mov, Px, h) })); };
const objGuard = (o, inv) => K.r2(N(o.inicial) + D.obj_mov.filter(m => m.objetivo_id === o.id).reduce((s, m) => s + N(m.valor), 0) + inv.filter(x => x.i.objetivo_id === o.id && x.i.ativo).reduce((s, x) => s + x.p.liquido, 0));

/* ---------- Início ---------- */
function tInicio() {
  const d = dd(), h = hoje(), ls = K.doMes(d, S.mes), t = K.totais(ls), contas = D.contas.filter(c => c.ativo), saldo = contas.reduce((s, c) => s + K.saldoConta(d, c), 0), inv = invTot();
  const pend = pendentes(d, K.somaDias(h, 10)), fats = faturasAbertas(d), atras = pend.filter(l => l.data < h).length;
  const cats = porCategoria(ls), metas = D.categorias.filter(c => c.meta && c.ativo).map(c => ({ c, g: cats.find(x => x[0] === c.id)?.[1] || 0 })).sort((a, b) => b.g / b.c.meta - a.g / a.c.meta), objs = D.objetivos.filter(o => o.ativo);
  const inves = inv.filter(x => x.i.ativo).reduce((s, x) => s + x.p.liquido, 0), usado = D.cartoes.reduce((s, c) => s + K.usadoCartao(d, c, h), 0), dev = D.financiamentos.filter(f => f.ativo).reduce((s, f) => s + K.resumoFin(f, D.lancamentos, h).saldo, 0);
  const quem = {}; ls.forEach(l => { const s = K.sinalDesp(l); if (s) quem[l.quem || ''] = (quem[l.quem || ''] || 0) + s * N(l.valor); });
  const comeco = !contas.length && !D.lancamentos.length && !D.cartoes.length;
  return topo('Olá, ' + esc(qNome(eu.id)), seletor()) + `
  <section class="hero"><div><small>Saldo nas contas hoje</small><div class="big">${R(saldo)}</div></div><div class="tr"><div><small>Receitas</small><b>${R(t.rec)}</b><em>${R(t.recPago)} recebido</em></div><div><small>Despesas</small><b>${R(t.desp)}</b><em>com cartão e previstas</em></div><div><small>Sobra</small><b>${R(t.saldo)}</b><em>${t.saldo < 0 ? 'vai faltar' : 'previsto'}</em></div></div></section>
  ${comeco ? `<div class="card pad" style="margin-bottom:14px"><h3>Por onde começar</h3><p class="mu" style="margin:4px 0 12px">Cadastre as contas com o saldo de hoje, depois os cartões e as contas fixas da casa.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn pri" data-ac="conta">Cadastrar conta</button><button class="btn" data-ac="cartao">Cadastrar cartão</button><button class="btn" data-ac="despesa">Lançar despesa</button></div></div>` : ''}
  <div class="c2"><div class="col">
   <section class="card"><div class="ch pad" style="margin:0;padding-bottom:8px"><h3>A pagar até ${dC(K.somaDias(h, 10))}</h3>${atras ? `<span class="tag bad">${atras} ${atras > 1 ? 'atrasadas' : 'atrasada'}</span>` : ''}</div>
    ${fats.filter(f => f.vence <= K.somaDias(h, 10)).map(f => `<div class="it"><span class="mu" style="width:28px;display:grid;place-items:center">${I('cartoes')}</span><button class="tx" data-fat="${f.c.id}|${f.ym}"><b>Fatura ${esc(f.c.nome)}</b><span>vence ${dC(f.vence)}</span></button><div class="v">−${R(f.falta)}${f.vence < h ? '<small class="ou">atrasada</small>' : ''}</div></div>`).join('')}${pend.map(l => itemLanc(l, { data: 1 })).join('') || (fats.some(f => f.vence <= K.somaDias(h, 10)) ? '' : vazio('Nada a pagar nos próximos dias.'))}</section>
   <section class="card pad"><div class="ch"><h3>Receitas e despesas</h3><div class="lg"><span><i style="background:var(--rec)"></i>Receitas</span><span><i style="background:var(--desp)"></i>Despesas</span></div></div>${grafico(d)}</section>
   ${objs.length ? `<section class="card pad"><div class="ch"><h3>Objetivos</h3><button class="btn sm gh" data-pl="objetivos">Ver todos</button></div>${objs.map(o => { const g = objGuard(o, inv); return `<div class="ct"><div>${esc(o.nome)}<span>${R(g)} <em class="mu" style="font-style:normal">de ${R(o.alvo)}</em></span></div>${barra(g, o.alvo, 'var(--rec)')}</div>`; }).join('')}</section>` : ''}
  </div><div class="col">
   <section class="card pad"><div class="ch"><h3>Para onde foi o dinheiro</h3></div>${cats.length ? cats.slice(0, 8).map(([id, v]) => `<div class="ct"><div><i class="dot" style="background:${cCor(id)}"></i>${esc(cNome(id))}<span>${R(v)}</span></div>${barra(v, cats[0][1], cCor(id))}</div>`).join('') : '<p class="mu">Nenhuma despesa neste mês.</p>'}</section>
   ${metas.length ? `<section class="card pad"><div class="ch"><h3>Metas do mês</h3><button class="btn sm gh" data-pl="metas">Ajustar</button></div>${metas.slice(0, 6).map(linhaMeta).join('')}</section>` : ''}
   <section class="card pad"><div class="ch"><h3>Patrimônio</h3></div><div class="grid" style="gap:9px">${[['Contas', saldo], ['Investimentos (já sem impostos)', inves], ['Compras no cartão a pagar', -usado], ['Financiamentos', -dev]].map(([n, v]) => `<div style="display:flex;justify-content:space-between"><span class="mu">${n}</span><b>${R(v)}</b></div>`).join('')}<div style="display:flex;justify-content:space-between;border-top:1px solid var(--line);padding-top:9px"><b>Total</b><b>${R(saldo + inves - usado - dev)}</b></div></div></section>
   <section class="card pad"><div class="ch"><h3>Despesas por pessoa</h3></div>${Object.entries(quem).sort((a, b) => b[1] - a[1]).map(([q, v]) => `<div style="display:flex;align-items:center;gap:10px;padding:5px 0">${qm(q || null)}<span>${esc(qNome(q || null))}</span><b style="margin-left:auto">${R(v)}</b></div>`).join('') || '<p class="mu">Nada lançado neste mês.</p>'}</section>
  </div></div>`;
}
const linhaMeta = ({ c, g }) => { const x = g / c.meta; return `<div class="ct"><div><i class="dot" style="background:${esc(c.cor)}"></i>${esc(c.nome)}<span class="${x > 1 ? 'ou' : ''}">${R(g)} <em class="mu" style="font-style:normal">de ${R(c.meta)}</em></span></div>${barra(g, c.meta, x > 1 ? '#e0394a' : x > .85 ? '#e09a1c' : c.cor)}${x > 1 ? `<p class="sml ou" style="margin-top:4px">Passou ${R(g - c.meta)}</p>` : ''}</div>`; };
function grafico(d) {
  const ms = Array.from({ length: 8 }, (_, k) => K.somaMes(S.mes, k - 5)), v = ms.map(m => K.totais(K.doMes(d, m))), mx = Math.max(1, ...v.flatMap(t => [t.rec, t.desp])), W = 560, H = 190, b = 150, lw = W / 8;
  return `<svg class="gr" viewBox="0 0 ${W} ${H}" role="img" aria-label="Receitas e despesas por mês">${v.map((t, i) => { const x = i * lw + lw / 2, r = Math.max(0, t.rec) / mx * (b - 12), p = Math.max(0, t.desp) / mx * (b - 12), sel = ms[i] === S.mes; return `<g opacity="${ms[i] > mesAtual() ? .5 : 1}"><title>${mNome(ms[i])}: receitas ${R(t.rec)}, despesas ${R(t.desp)}</title><rect x="${i * lw}" y="0" width="${lw}" height="${H}" fill="${sel ? 'var(--card2)' : 'transparent'}" rx="10"/><rect x="${x - 18}" y="${b - r}" width="16" height="${r}" rx="4" fill="var(--rec)"/><rect x="${x + 2}" y="${b - p}" width="16" height="${p}" rx="4" fill="var(--desp)"/><text x="${x}" y="${b + 18}" text-anchor="middle">${mCurto(ms[i])}</text></g>`; }).join('')}<line x1="0" x2="${W}" y1="${b}" y2="${b}" stroke="var(--line)"/></svg><p class="sml mu" style="margin-top:4px">Os meses mais claros são previsão: contas fixas, parcelas e financiamentos.</p>`;
}

/* ---------- Lançamentos ---------- */
function tLanc() {
  const d = dd(), f = S.fl, tudo = K.doMes(d, S.mes).concat(D.lancamentos.filter(l => l.tipo === 'ajuste' && l.data.slice(0, 7) === S.mes)), q = norm(f.q);
  const ls = tudo.filter(l => (!f.tipo || (f.tipo === 'pend' ? !l.pago && !l.cartao_id && l.tipo !== 'transferencia' : f.tipo === 'cartao' ? l.cartao_id : f.tipo === 'despesa' ? K.sinalDesp(l) : f.tipo === l.tipo && !l.cartao_id)) && (!f.quem || (f.quem === 'casal' ? !l.quem : l.quem === f.quem)) && (!f.cat || (f.cat === '-' ? !l.categoria_id && K.sinalDesp(l) : l.categoria_id === f.cat)) && (!q || norm(l.descricao + ' ' + (l.obs || '') + ' ' + cNome(l.categoria_id)).includes(q))).sort((a, b) => b.data.localeCompare(a.data));
  const t = K.totais(ls), dias = {}; ls.forEach(l => (dias[l.data] = dias[l.data] || []).push(l));
  const sel = (k, op) => `<select data-fl="${k}" aria-label="Filtro">${op.map(o => `<option value="${o[0]}" ${o[0] === f[k] ? 'selected' : ''}>${esc(o[1])}</option>`).join('')}</select>`;
  return topo('Lançamentos', seletor() + `<button class="btn" data-ac="csv">${I('baixa')}Planilha</button>`) + `
  <div class="fl">${sel('tipo', [['', 'Todos os tipos'], ['despesa', 'Despesas'], ['receita', 'Receitas'], ['cartao', 'Compras no cartão'], ['transferencia', 'Transferências'], ['pend', 'Só pendentes']])}${sel('quem', [['', 'Todas as pessoas'], ['casal', 'Casal'], ...gente().map(m => [m.id, m.nome.split(' ')[0]])])}${sel('cat', [['', 'Todas as categorias'], ['-', 'Sem categoria'], ...ord(D.categorias).map(c => [c.id, c.nome + (c.tipo === 'receita' ? ' (receita)' : '')])])}<input type="search" data-fl="q" placeholder="Buscar" aria-label="Buscar" value="${esc(f.q)}"></div>
  <div class="kp"><div class="card"><small>Receitas</small><b class="in">${R(t.rec)}</b></div><div class="card"><small>Despesas</small><b>${R(t.desp)}</b></div><div class="card"><small>Sobra</small><b class="${t.saldo < 0 ? 'ou' : ''}">${R(t.saldo)}</b></div></div>
  <section class="card">${Object.entries(dias).map(([dt, l]) => `<div class="dia"><span>${dBR(dt)}, ${SEM[new Date(dt + 'T12:00').getDay()]}</span></div>${l.map(x => itemLanc(x)).join('')}`).join('') || vazio(tudo.length ? 'Nada encontrado com esses filtros.' : 'Nenhum lançamento em ' + mNome(S.mes) + '.', 'Lançar agora', 'despesa')}</section>
  <p class="sml mu" style="margin-top:10px">Compras no cartão aparecem no mês em que a fatura vence.</p>`;
}
function baixarCSV() {
  const ls = K.doMes(dd(), S.mes), c = v => { v = String(v ?? ''); if (/^[=+\-@]/.test(v) && !/^-?[\d,]+$/.test(v)) v = "'" + v; return '"' + v.replace(/"/g, '""') + '"'; };
  const linhas = [['Data', 'Tipo', 'Descrição', 'Categoria', 'Valor', 'De quem', 'Conta ou cartão', 'Parcela', 'Situação', 'Pago em', 'Observação'], ...ls.map(l => [dBR(l.data), l.cartao_id && l.tipo === 'receita' ? 'estorno' : l.tipo, l.descricao, l.tipo === 'transferencia' ? '' : cNome(l.categoria_id), vIn(l.valor), qNome(l.quem), l.cartao_id ? por('cartoes', l.cartao_id)?.nome : por('contas', l.conta_id)?.nome, l.parcela ? `${l.parcela} de ${l.parcelas}` : '', l.cartao_id ? 'na fatura' : l.pago ? 'pago' : 'pendente', dBR(l.pago_em), l.obs])];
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
   ${f.itens.map(l => itemLanc(l, { semCartao: 1, data: 1 })).join('') || vazio('Nenhuma compra nesta fatura.')}</section>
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
  formulario('Pagar fatura', [{ k: 'valor', r: 'Valor pago', t: 'val', v: f.falta, g: 1, w: 1, ob: 1 }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }, { k: 'conta_id', r: 'Saiu de', t: 'sel', op: opContas(), v: c.conta_id || minhaConta() }, { k: 'n', t: 'nota', v: 'Se pagar menos que o total, a diferença continua em aberto. Juros e encargos: lance como uma compra no cartão.' }],
    o => G(ins('faturas_pag', { id: uid(), cartao_id: c.id, fatura: S.fat, ...o, quem: eu.id }), 'Pagamento registrado.'), { ok: 'Paguei', antes: `<p><b>${esc(c.nome)}</b>, fatura de ${mNome(S.fat)}</p>` });
}

/* ---------- Contas ---------- */
function tContas() {
  const d = dd(), cs = ord(D.contas.filter(c => c.ativo)), arq = D.contas.filter(c => !c.ativo), tot = cs.reduce((s, c) => s + K.saldoConta(d, c), 0);
  const cx = c => { const s = K.saldoConta(d, c); return `<section class="card pad grid"><div class="ch" style="margin:0"><h3>${esc(c.nome)}</h3>${qm(c.quem)}</div><p class="mu sml">${[c.banco, CONTA[c.tipo], !c.ativo && 'arquivada'].filter(Boolean).map(esc).join(' · ')}</p><b style="font-size:23px" class="${s < 0 ? 'ou' : ''}">${R(s)}</b><div style="display:flex;gap:8px"><button class="btn sm" data-aj="${c.id}">Acertar saldo</button><button class="btn sm gh" data-ec="${c.id}">Editar</button></div></section>`; };
  return topo('Contas', `<button class="btn" data-ac="transferencia">Transferir</button><button class="btn pri" data-ac="conta">${I('mais')}Conta</button>`) + (cs.length ? `<div class="kp"><div class="card"><small>Saldo somado</small><b>${R(tot)}</b></div>${[...gente().map(m => m.id), null].map(q => { const l = cs.filter(c => (c.quem || null) === q); return l.length ? `<div class="card"><small>${esc(qNome(q))}</small><b>${R(l.reduce((s, c) => s + K.saldoConta(d, c), 0))}</b></div>` : ''; }).join('')}</div><div class="c3">${cs.map(cx).join('')}${arq.map(cx).join('')}</div>` : `<section class="card">${vazio('Nenhuma conta cadastrada. Comece pelo saldo que vocês têm hoje em cada banco e em dinheiro.', 'Cadastrar conta', 'conta')}</section>${arq.length ? `<div class="c3" style="margin-top:14px">${arq.map(cx).join('')}</div>` : ''}`);
}
function formConta(c) {
  formulario(c ? 'Editar conta' : 'Nova conta', [{ k: 'nome', r: 'Nome da conta', v: c?.nome, ob: 1, w: 1, pl: 'Ex.: Itaú da casa' }, { k: 'banco', r: 'Banco', v: c?.banco, ls: BANCOS }, { k: 'tipo', r: 'Tipo', t: 'sel', op: Object.entries(CONTA), v: c?.tipo || 'corrente' },
    { k: 'saldo_inicial', r: 'Saldo de partida', t: 'val', v: c?.saldo_inicial ?? '', ob: 1, zero: 1, neg: 1, pl: '0,00' }, { k: 'saldo_data', r: 'Na data', t: 'data', v: c?.saldo_data || hoje(), ob: 1 }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: c ? c.quem : eu.id },
    { k: 'n', t: 'nota', v: 'O app soma e desconta tudo o que for pago dessa data em diante, inclusive no mesmo dia.' }],
  o => G(c ? upd('contas', c.id, o) : ins('contas', { id: uid(), ...o, ativo: true }), 'Conta salva.'), { bts: c ? [apagarOuArquivar('contas', c, ['lancamentos', 'cartoes', 'recorrentes', 'financiamentos', 'faturas_pag', 'inv_mov'].some(t => D[t].some(x => x.conta_id === c.id || x.conta_destino === c.id)), 'conta')] : [] });
}
function acertarSaldo(c) {
  const s = K.saldoConta(dd(), c);
  formulario('Acertar saldo', [{ k: 'novo', r: 'Saldo que aparece no banco agora', t: 'val', v: s, g: 1, w: 1, ob: 1, zero: 1, neg: 1 }], async o => { const dif = K.r2(o.novo - s); if (!dif) return toast('O saldo já está certo.'); return G(ins('lancamentos', { id: uid(), tipo: 'ajuste', descricao: 'Acerto de saldo: ' + c.nome, valor: dif, data: hoje(), pago: true, pago_em: hoje(), conta_id: c.id, quem: eu.id }), 'Saldo acertado.'); }, { antes: `<p><b>${esc(c.nome)}</b> <span class="mu">no app: ${R(s)}</span></p>`, depois: '<p class="nt">A diferença fica registrada como acerto e não entra nas receitas nem nas despesas.</p>' });
}

/* ---------- Investimentos ---------- */
function tInv() {
  const l = invTot().filter(x => S.invArq || x.i.ativo).sort((a, b) => b.p.bruto - a.p.bruto), at = l.filter(x => x.i.ativo), so = k => at.reduce((s, x) => s + x.p[k], 0), gr = {}, ins_ = {};
  if (!D.investimentos.length) return topo('Investimentos') + `<section class="card">${vazio('Nenhum investimento cadastrado.', 'Cadastrar investimento', 'inv')}</section>`;
  at.forEach(x => { const g = Object.keys(TIPOS).find(k => TIPOS[k].some(t => t[0] === x.i.tipo)); gr[g] = (gr[g] || 0) + x.p.bruto; ins_[x.i.instituicao || 'Não informado'] = (ins_[x.i.instituicao || 'Não informado'] || 0) + x.p.bruto; });
  const ult = D.indices?.[12]?.slice(-1)[0]?.[0], lst = (o, c) => { const e = Object.entries(o).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]); return e.map(([n, v]) => `<div class="ct"><div>${esc(n)}<span>${R(v)} <em class="mu" style="font-style:normal">${pc(Math.round(v / (so('bruto') || 1) * 1000) / 10)}</em></span></div>${barra(v, e[0][1], c)}</div>`).join('') || '<p class="mu">Sem saldo.</p>'; };
  return topo('Investimentos', `<button class="btn pri" data-ac="inv">${I('mais')}Investimento</button>`) + `
  <div class="kp"><div class="card"><small>Valor hoje</small><b>${R(so('bruto'))}</b></div><div class="card"><small>Já sem impostos</small><b>${R(so('liquido'))}</b></div><div class="card"><small>Aplicado</small><b>${R(so('aplicado'))}</b></div><div class="card"><small>Rendimento</small><b class="${so('ganho') < 0 ? 'ou' : 'in'}">${R(so('ganho'))}</b></div></div>
  ${at.some(x => x.p.semIndice) ? '<p class="nt er" style="margin-bottom:14px">Os índices do Banco Central ainda não foram carregados neste aparelho. Os valores automáticos aparecem sem rendimento até haver internet.</p>' : ''}
  <div class="c2"><section class="card">${l.map(({ i, p }) => `<div class="it cl" data-inv="${i.id}" tabindex="0" role="button"><div class="tx"><b>${esc(i.nome)}</b><span>${esc([TP[i.tipo]?.[1], i.instituicao, taxaTxt(i)].filter(Boolean).join(' · '))}</span>${p.venceu ? '<span class="av">Venceu em ' + dBR(i.vencimento) + '</span>' : ''}</div>${qm(i.quem)}<div class="v">${R(p.bruto)}<small class="${p.ganho < 0 ? 'ou' : 'in'}">${p.ganho < 0 ? '' : '+'}${R(p.ganho)}${p.aplicado ? ' (' + pc(p.ganho / p.aplicado * 100) + ')' : ''}</small></div></div>`).join('') || vazio('Nenhum investimento ativo.')}</section>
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
const MV = { aporte: 'Aplicação', resgate: 'Resgate', saldo: 'Saldo informado', rendimento: 'Dividendo ou juros recebidos' };
function verInv(id) {
  const i = por('investimentos', id), p = K.posicao(i, D.inv_mov, K.prepIndices(D.indices), hoje()), ms = D.inv_mov.filter(m => m.investimento_id === id).sort((a, b) => b.data.localeCompare(a.data)), x = (n, v, c = '') => `<div><small>${n}</small><b class="${c}">${v}</b></div>`;
  janela(i.nome, `<p class="mu">${esc([TP[i.tipo]?.[1], i.instituicao, taxaTxt(i), qNome(i.quem)].filter(Boolean).join(' · '))}</p><div class="dl">${x(i.calculo === 'manual' ? 'Valor informado' : 'Valor estimado hoje', R(p.bruto))}${x('Já sem impostos', R(p.liquido))}${x('Aplicado', R(p.aplicado))}${x('Rendimento', R(p.ganho) + (p.aplicado ? ' (' + pc(p.ganho / p.aplicado * 100) + ')' : ''), p.ganho < 0 ? 'ou' : 'in')}${x('Imposto estimado', R(p.imposto))}${i.vencimento ? x('Vencimento', dBR(i.vencimento)) : ''}${p.recebido ? x('Dividendos e juros recebidos', R(p.recebido)) : ''}${p.ultSaldo ? x('Saldo informado em', dBR(p.ultSaldo)) : ''}</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn sm" data-mv="aporte">Aplicar mais</button><button type="button" class="btn sm" data-mv="resgate">Resgatar</button><button type="button" class="btn sm" data-mv="saldo">Informar saldo real</button>${['Bolsa e outros', 'Crédito privado', 'Fundos e previdência', 'Tesouro Direto'].some(g => TIPOS[g].some(t => t[0] === i.tipo)) ? '<button type="button" class="btn sm" data-mv="rendimento">Dividendo ou juros</button>' : ''}</div>
  <div class="card">${ms.map(m => `<div class="it"><div class="tx"><b>${MV[m.tipo]}</b><span>${dBR(m.data)}${m.conta_id ? ' · ' + esc(por('contas', m.conta_id)?.nome) : ''}${m.liquido != null ? ' · caiu ' + R(m.liquido) : ''}</span></div><div class="v">${R(m.valor)}</div><button type="button" class="rd" data-dm="${m.id}" aria-label="Excluir movimento">${I('x')}</button></div>`).join('') || vazio('Sem movimentos.')}</div>`, [{ t: 'Editar', f: () => formInv(i) }, { t: 'Fechar', c: 'pri', f: fechar }]);
  $$('[data-mv]').forEach(b => b.onclick = () => formMov(i, b.dataset.mv, p)); $$('[data-dm]').forEach(b => b.onclick = () => confirma('Excluir movimento', 'Excluir este movimento? O valor do investimento será recalculado.', 'Excluir', async () => { await G(del('inv_mov', b.dataset.dm), 'Excluído.'); verInv(id); }));
}
function formMov(i, tp, p) {
  const cs = [{ k: 'valor', r: { aporte: 'Valor aplicado', resgate: 'Valor que sai do investimento', saldo: 'Saldo bruto que aparece no banco', rendimento: 'Valor recebido' }[tp], t: 'val', g: 1, w: 1, ob: 1, zero: tp === 'saldo', v: tp === 'saldo' ? p.bruto : '' }, { k: 'data', r: 'Data', t: 'data', v: hoje(), ob: 1 }];
  if (tp === 'resgate') cs.push({ k: 'liquido', r: 'Valor que caiu na conta', t: 'val', h: 'Já sem o imposto. Vazio se for igual.' });
  if (tp !== 'saldo') cs.push({ k: 'conta_id', r: tp === 'aporte' ? 'Saiu de' : 'Entrou em', t: 'sel', op: opContas('Nenhuma conta'), v: tp === 'aporte' ? '' : minhaConta() });
  formulario(MV[tp], cs, async o => { if (o.data > hoje()) throw new Error('A data está no futuro.'); if (tp === 'resgate') { if (o.data === hoje() && o.valor > p.bruto + .01) throw new Error(`O investimento tem ${R(p.bruto)}. Se o banco mostra mais, informe antes o saldo real.`); if (o.liquido > o.valor) throw new Error('O valor que caiu na conta não pode ser maior que o resgate.'); }
    await G(ins('inv_mov', { id: uid(), investimento_id: i.id, tipo: tp, data: o.data, valor: o.valor, liquido: o.liquido ?? null, conta_id: o.conta_id || null }), 'Movimento salvo.'); Dados.indices(A2_CONFIG.url); });
}

/* ---------- Planejamento ---------- */
function tPlano() {
  const ab = [['fixas', 'Contas fixas'], ['metas', 'Metas'], ['objetivos', 'Objetivos'], ['fin', 'Financiamentos']], h = hoje(), m = mesAtual(); let c = '', bt = '';
  if (S.plano === 'fixas') {
    const l = ord(D.recorrentes.filter(r => !r.fim || r.fim >= m), 'descricao'), so = t => l.filter(r => r.tipo === t && r.inicio <= m).reduce((s, r) => s + N(r.valor), 0); bt = '<button class="btn pri" data-ac="fixa">' + I('mais') + 'Conta fixa</button>';
    c = `<div class="kp"><div class="card"><small>Receitas fixas por mês</small><b class="in">${R(so('receita'))}</b></div><div class="card"><small>Despesas fixas por mês</small><b>${R(so('despesa'))}</b></div></div><section class="card">${l.map(r => `<div class="it"><i class="dot" style="background:${cCor(r.categoria_id)}"></i><button class="tx" data-rec="${r.id}"><b>${esc(r.descricao)}</b><span>dia ${r.dia} · ${esc(cNome(r.categoria_id))}${r.cartao_id ? ' · ' + esc(por('cartoes', r.cartao_id)?.nome) : ''}${r.fim ? ' · até ' + mNome(r.fim) : ''}</span></button>${qm(r.quem)}<div class="v ${r.tipo === 'receita' ? 'in' : ''}">${r.tipo === 'receita' ? '+' : '−'}${R(r.valor)}</div></div>`).join('') || vazio('Luz, internet, aluguel, salário: cadastre uma vez e elas aparecem todo mês.', 'Cadastrar conta fixa', 'fixa')}</section>`;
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
  const m = mesAtual(), ref = r.inicio > m ? r.inicio : m;
  formulario('Conta fixa', [{ k: 'valor', r: 'Valor por mês', t: 'val', v: r.valor, g: 1, w: 1, ob: 1 }, { k: 'descricao', r: 'Descrição', v: r.descricao, w: 1, ob: 1 }, { k: 'dia', r: 'Dia', t: 'int', v: r.dia, max: 31, ob: 1 }, { k: 'categoria_id', r: 'Categoria', t: 'sel', op: opCats(r.tipo, r.categoria_id), v: r.categoria_id }, { k: 'quem', r: 'De quem é', t: 'sel', op: opQuem(), v: r.quem }, ...(r.cartao_id ? [] : [{ k: 'conta_id', r: 'Conta', t: 'sel', op: opContas(), v: r.conta_id }]), { k: 'fim', r: 'Até quando', t: 'mes', v: r.fim, h: 'Vazio se não tem fim.' }],
    async o => { if (o.fim && o.fim < ref) throw new Error('O mês final já passou. Use Encerrar.'); const mesDia = K.diaNoMes(ref, o.dia), ops = mudarSerie({ recorrente_id: r.id, mes_ref: ref, id: null }, { ...o, forma: r.forma, obs: r.obs, data: mesDia }); const alvo = ops.find(x => x.t === 'recorrentes' && x.r?.valor != null); alvo.r.fim = o.fim; alvo.r.dia = o.dia; return G(ops, 'Conta fixa atualizada.'); },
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
const CN = { valor: 'valor', descricao: 'descrição', data: 'data', pago: 'pago', pago_em: 'pago em', nome: 'nome', meta: 'meta', limite: 'limite', categoria_id: 'categoria', conta_id: 'conta', quem: 'de quem', fatura: 'fatura', liberado: 'acesso', ativo: 'ativo', taxa: 'taxa', fim: 'fim', dia: 'dia', saldo_inicial: 'saldo de partida', obs: 'observação' };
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
  $('[data-novo]').onclick = () => folha([['despesa', 'sai', 'Despesa'], ['receita', 'ent', 'Receita'], ['cartao', 'cartoes', 'Compra no cartão'], ['transferencia', 'tr', 'Transferência entre contas']].map(([k, i, n]) => [i, n, () => novoLanc(k)]));
  $('[data-mais]').onclick = () => folha(['contas', 'inv', 'plano', 'ajustes'].map(k => [k, TELAS[k][0], () => ir(k)]));
  $$('[data-v]').forEach(b => b.onclick = () => ir(b.dataset.v));
}
function folha(l) { const m = $('#menu'); m.classList.remove('hide'); m.innerHTML = `<div role="menu">${l.map((x, i) => `<button class="nav" role="menuitem" data-i="${i}">${I(x[0])}<span>${x[1]}</span></button>`).join('')}</div>`; m.onclick = e => { const b = e.target.closest('[data-i]'); if (b || e.target === m) fecharMenu(); if (b) l[+b.dataset.i][2](); }; $('[data-i]', m).focus(); }
const fecharMenu = () => { $('#menu').classList.add('hide'); $('#menu').innerHTML = ''; };
function ir(v) { S.v = v; if (v === 'cartoes') S.fat = null; scrollTo(0, 0); tela(); }
const ACOES = { conta: () => formConta(), cartao: () => formCartao(), edcartao: () => formCartao(por('cartoes', S.cartao)), despesa: () => novoLanc('despesa'), transferencia: () => novoLanc('transferencia'), compra: () => novoLanc('cartao', { cartao_id: S.cartao }), pagfat: pagarFatura, csv: baixarCSV, inv: () => formInv(), invarq: () => { S.invArq = !S.invArq; tela(); }, fixa: () => { novoLanc('despesa'); const e = $('#modal form').elements; e.rep.value = 'fixo'; e.rep.dispatchEvent(new Event('change', { bubbles: true })); }, obj: () => formObj(), fin: () => formFin(), cat: () => formCat(), sinc: async () => { const ok = await Dados.sincronizar(); toast(ok ? 'Tudo atualizado.' : 'Não foi possível conectar agora.', !ok); }, sair,
  senha: () => formulario('Trocar senha', [{ k: 's', r: 'Nova senha', ob: 1, w: 1, h: 'Pelo menos 6 caracteres. Vale também para o Oralis.' }], async o => { if (o.s.length < 6) throw new Error('Use pelo menos 6 caracteres.'); const { error } = await db.auth.updateUser({ password: o.s }); if (error) throw error; toast('Senha trocada.'); }, { pronto: f => { f.elements.s.type = 'password'; f.elements.s.autocomplete = 'new-password'; } }),
  perfil: () => formulario('Meu perfil', [{ k: 'n', r: 'Nome', v: eu.perfil.nome, ob: 1 }, { k: 'c', r: 'Minha cor', t: 'cor', v: eu.perfil.cor }], async o => { const { error } = await db.rpc('a2_meu_perfil', { p_nome: o.n, p_cor: o.c }); if (error) throw error; await Dados.puxar(); }) };
function sincTxt() { const off = !D.on || !navigator.onLine || D.pend; $$('[data-sinc]').forEach(b => { b.className = 'sinc' + (off ? ' off' : ''); b.innerHTML = '<i></i>' + (!D.on || !navigator.onLine ? 'Sem internet' + (D.pend ? `, ${D.pend} na fila` : '') : D.pend ? `Enviando ${D.pend}` : 'Sincronizado'); b.onclick = ACOES.sinc; }); }
function tela() {
  if (!eu?.perfil || $('#app').classList.contains('hide')) return; MAPA.clear();
  const foco = document.activeElement?.dataset?.fl === 'q' ? document.activeElement.selectionStart : null;
  $('#main').innerHTML = TELAS[S.v][1](); menus(); ligarItens(); sincTxt();
  $$('[data-tema]').forEach(b => { b.innerHTML = I('lua'); b.onclick = alternarTema; });
  const on = (a, f) => $$(`#main [data-${a}]`).forEach(b => { b.onclick = () => f(b.dataset[a], b); });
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
  $('#authBox').innerHTML = `<div class="seg" style="margin-bottom:14px"><button data-m="entrar" class="${cr ? '' : 'on'}">Entrar</button><button data-m="criar" class="${cr ? 'on' : ''}">Criar cadastro</button></div><form>${cr ? '<label class="f">Seu nome<input name="nome" required autocomplete="name"></label>' : ''}<label class="f">E-mail<input name="email" type="email" required autocomplete="email"></label><label class="f">Senha<input name="senha" type="password" required minlength="6" autocomplete="${cr ? 'new-password' : 'current-password'}"></label>${msg ? `<p class="nt er" role="alert">${esc(msg)}</p>` : ''}<button class="btn pri">${cr ? 'Criar cadastro' : 'Entrar'}</button><p class="nt">${cr ? 'Depois do cadastro, o dono do A² precisa liberar o seu acesso.' : 'Já usa o Oralis? Entre com o mesmo e-mail e senha.'}</p></form>`;
  $$('#authBox [data-m]').forEach(b => b.onclick = () => telaLogin(b.dataset.m));
  $('#authBox form').onsubmit = async e => {
    e.preventDefault(); const f = e.target.elements, b = $('#authBox .btn'); b.disabled = true; const email = f.email.value.trim().toLowerCase(), password = f.senha.value;
    try { if (cr) { const { data, error } = await db.auth.signUp({ email, password, options: { data: { nome: f.nome.value.trim(), app: 'a2' } } }); if (error && !/sending|confirmation/i.test(error.message)) throw error; if (data?.session) return await entrou(data.session.user); } const { data, error } = await db.auth.signInWithPassword({ email, password }); if (error) throw error; await entrou(data.user); }
    catch (x) { let t = msgErro(x); if (/invalid login/i.test(t)) t = 'E-mail ou senha incorretos.'; if (/already/i.test(t)) t = 'Este e-mail já tem cadastro (talvez do Oralis). Use “Entrar” com a mesma senha.'; if (/password should/i.test(t)) t = 'A senha precisa ter pelo menos 6 caracteres.'; const n = f.nome?.value; telaLogin(modo, t); const g = $('#authBox form').elements; g.email.value = email; if (g.nome) g.nome.value = n; } finally { b.disabled = false; }
  };
}
let aberto = false;
async function abrirApp(user, perfil) {
  if (aberto && eu && eu.id !== user.id) { lem('eu', JSON.stringify({ id: user.id, email: user.email, perfil })); return location.reload(); } // outra pessoa entrou neste aparelho
  eu = { id: user.id, email: user.email, perfil }; lem('eu', JSON.stringify(eu)); $('#auth').classList.add('hide'); $('#app').classList.remove('hide');
  if (!aberto) { aberto = true; await Dados.abrir(db, user.id, { aviso: (q, tab) => {
      if (q === 'sync') { sincTxt(); if (S.v === 'ajustes' && S.aj === 'app' && $('#modal').classList.contains('hide')) tela(); return; } if (q === 'local') return;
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
  await abrirApp(user, p); Dados.ligar(); await Dados.sincronizar(); Dados.indices(A2_CONFIG.url);
}
async function sair() {
  const f = async () => { await db.auth.signOut({ scope: 'local' }).catch(() => {}); await Dados.limpar(); lem('eu', ''); location.reload(); };
  if (D.pend) await Dados.enviar();
  confirma('Sair', D.pend ? `<b>${D.pend} ${D.pend > 1 ? 'mudanças ainda não foram' : 'mudança ainda não foi'} para o banco</b> e será perdida se você sair agora. Conecte à internet antes.` : 'A cópia dos dados neste aparelho será apagada. No banco, tudo continua.', D.pend ? 'Sair e perder' : 'Sair', f);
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
