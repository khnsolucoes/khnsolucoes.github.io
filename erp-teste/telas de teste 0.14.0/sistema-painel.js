/* marca.js */
window.MARCA = {
  "id": "khn-erp",
  "nome": "KHN ERP",
  "nomeCurto": "ERP",
  "slogan": "Gestão da operação às pessoas",
  "site": "",
  "fuso": "America/Sao_Paulo",
  "logo": "",
  "cores": {
    "primaria": "#1f5fe0",
    "destaque": "#0b7fa3"
  },
  "contatos": {
    "whatsapp": "",
    "email": "",
    "endereco": "",
    "instagram": ""
  },
  "privacidade": {
    "responsavel": "Empresa Modelo",
    "contato": ""
  },
  "suporte": {
    "nome": "KHN Soluções",
    "whatsapp": "5554996164144",
    "email": "khnsolucoes@gmail.com",
    "conta": "khnsolucoes@gmail.com"
  }
};
;
/* config.js */
window.APP_CONFIG = {"api":"https://script.google.com/macros/s/AKfycbwq3laxvlYVhKt_TEEOPTn2gFDnM8ZZSBPEQoAcdWzpzO9kgj9nuJNvShOCdZUjh06N/exec"};
;
/* base.js */
/**
 * base.js — KHN Base: login, navegação, comunicação com o servidor e componentes.
 * Todo texto vindo de dados entra como texto, nunca como HTML.
 *
 * Um módulo acrescenta telas com KHN.modulo({ nome, tabelas: { TABELA: 'Nome' }, telas: [{ rota, titulo, icone, perfis, mostrar }] }).
 * mostrar(area) recebe o elemento da página e pode devolver uma Promise.
 * KHN.parte(lugar, fn, modulo) acrescenta um trecho à tela de outro módulo, que o desenha com KHN.partes(lugar, ...).
 * Tela e trecho só aparecem com o módulo ativado. KHN.pode(modulo, nivel) diz o que mostrar; quem decide é o servidor.
 * Tela com grupo entra sob um título no menu quando há muitas telas.
 */
window.KHN = (function () {
  'use strict';
  var CFG = window.APP_CONFIG || {}, MARCA = window.MARCA;
  var info = null, usuario = null, telas = [], visita = 0;
  var TABELAS = { USUARIOS: 'Usuários', ARQUIVOS: 'Arquivos', CONFIGURACOES: 'Configurações', SISTEMA: 'Sistema' };
  function nomeTabela(t) { return TABELAS[t] || t.charAt(0) + t.slice(1).toLowerCase().replace(/_/g, ' '); }

  /* ---------- Elementos ---------- */
  function el(nome, atributos) {
    var e = document.createElement(nome);
    Object.keys(atributos || {}).forEach(function (k) {
      var v = atributos[k];
      if (v === undefined || v === null || v === false) return;
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    por(e, Array.prototype.slice.call(arguments, 2));
    return e;
  }
  function por(e, filhos) {
    filhos.forEach(function (f) {
      if (Array.isArray(f)) por(e, f);
      else if (f !== undefined && f !== null && f !== false) e.append(f);
    });
    return e;
  }
  var ICONES = {
    pata: 'M12 12.500c-2.800 0-5 2.600-5 4.800 0 1.700 1.300 2.700 2.800 2.700.9 0 1.400-.4 2.200-.4s1.300.4 2.200.4c1.500 0 2.800-1 2.800-2.700 0-2.200-2.200-4.800-5-4.800ZM5.500 13.500a1.700 2.200 0 1 0 0-4.400 1.700 2.200 0 0 0 0 4.400ZM18.500 13.500a1.700 2.200 0 1 0 0-4.400 1.700 2.200 0 0 0 0 4.400ZM9.300 9a1.700 2.300 0 1 0 0-4.600 1.700 2.300 0 0 0 0 4.600ZM14.700 9a1.700 2.300 0 1 0 0-4.600 1.700 2.300 0 0 0 0 4.600Z',
    conferir: 'M9 4.500H6.500A1.500 1.500 0 0 0 5 6v13a1.500 1.500 0 0 0 1.500 1.500h11A1.500 1.500 0 0 0 19 19V6a1.500 1.500 0 0 0-1.500-1.500H15M9 3.500h6v3H9zM8.500 13.500l2.500 2.500 4.500-5', pendencia: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM12 7.500v5.500M12 16h.01',
    casa: 'M4 11 12 4l8 7M6 9.500V20h12V9.500M10 20v-5.500h4V20', mapa: 'M12 21c4-4.300 6.500-7.500 6.500-11A6.500 6.500 0 0 0 5.500 10c0 3.500 2.500 6.700 6.500 11ZM12 12.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z', reserva: 'M4 9.500h16M7.500 3v3.500M16.500 3v3.500M5.500 5h13A1.500 1.500 0 0 1 20 6.500v12a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 18.500v-12A1.500 1.500 0 0 1 5.500 5ZM9 14.500l2 2 4-4',
    pessoas: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.3-3.6 2.9-5.5 6.5-5.5s6.2 1.9 6.5 5.500M16 4.300a3.5 3.5 0 0 1 0 6.400M18 14.900c2 .7 3.3 2.4 3.5 5.1',
    pessoa: 'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20.500c.5-4 3.6-6 8-6s7.5 2 8 6',
    chave: 'M14.5 14a5.5 5.5 0 1 0-5.1-3.400L3 17v4h4v-2.500h2.500V16l2.1-2.100c.9.1 1.9.1 2.9.1ZM16 8h.01',
    ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9 19.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    historico: 'M3.5 12a8.5 8.5 0 1 0 2.7-6.200L3.5 8.300M3.5 3.500v4.800h4.800M12 7.500V12l3 2',
    copia: 'M4 6.500C4 4.8 7.6 3.5 12 3.500s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3ZM4 6.500v11c0 1.7 3.6 3 8 3s8-1.3 8-3v-11M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    relogio: 'M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.500V12l3 2', lista: 'M8.5 6.500H20M8.5 12H20M8.5 17.500H20M4.5 6.500h.01M4.5 12h.01M4.5 17.500h.01',
    dias: 'M6.500 3.500h11M6.500 20.500h11M8 3.500c0 5 8 6 8 8.500s-8 3.500-8 8.500M16 3.500c0 5-8 6-8 8.500s8 3.500 8 8.500', resultado: 'M4 17l5.500-5.500 3.500 3.500L20 8M15 8h5v5', indicadores: 'M4 18a8.500 8.500 0 1 1 16 0M12 16l4-5.500M12 6.500v2M6 12l1.500 1M4 18h16',
    comprar: 'M6 3.500h12v17H6zM9 8h6M9 11.500h2.500M14.500 13v5M12 15.500h5', emprestimo: 'M12 11a3.750 3.750 0 1 0 0-7.500 3.750 3.750 0 0 0 0 7.500ZM4 16.500h13M14 13.500l3 3-3 3M20 14v5', recebimento: 'M3 6h18v12H3zM3 10h18M6.500 14.500h4', pasta: 'M3.500 6h6l2 2.500h9V19h-17z', servico: 'M4 7.500h16V19H4zM9 7.500V5h6v2.500M4 12.500h16M12 11.500v2.500', modelo: 'M5 4h14v5H5zM5 12h6v8H5zM14 12.500h5M14 16h5M14 19.500h5', sobre: 'M12 20.500a8.500 8.500 0 1 0 0-17 8.500 8.500 0 0 0 0 17ZM12 11v5.500M12 7.750h.01',
    recolher: 'M4 5h16v14H4zM9.500 5v14M16 9.500 13.500 12l2.500 2.500', voltar: 'm14.5 6-6 6 6 6', avancar: 'm9.5 6 6 6-6 6',
    mais: 'M5 12h.01M12 12h.01M19 12h.01', fechar: 'M6 6l12 12M18 6 6 18', novo: 'M12 5v14M5 12h14', menos: 'M5 12h14',
    agenda: 'M4 9.500h16M7.5 3v3.500M16.5 3v3.500M5.5 5h13A1.5 1.5 0 0 1 20 6.500v12a1.5 1.5 0 0 1-1.5 1.500h-13A1.5 1.5 0 0 1 4 18.500v-12A1.5 1.5 0 0 1 5.5 5Z',
    dinheiro: 'M3 6.500h18v11H3zM12 14.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 12h.01M18 12h.01',
    contrato: 'M4.500 12a7.500 7.500 0 0 1 13-5.100M19.500 12a7.500 7.500 0 0 1-13 5.100M17.500 3.500v3.400h-3.400M6.500 20.500v-3.400h3.400', venda: 'M4 10.500h16V20H4zM7 10.500V4h10v6.500M8 14h2M14 14h2M8 17h2M14 17h2', prazo: 'M5 4.500h14V20H5zM8 3v3M16 3v3M8.500 13l2.500 2.500 4.500-5', processo: 'M6 6h.01M6 12h.01M6 18h.01M10 6h9M10 12h9M10 18h5',
    vai: 'M4 8.500h13M13.500 5l3.500 3.500-3.500 3.500M20 15.500H7M10.500 12 7 15.500l3.500 3.500', carteirinha: 'M3 5.500h18v13H3zM8 12.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM5 16c.3-1.500 1.500-2.300 3-2.300s2.700.8 3 2.300M14 10h4M14 13.500h4', evento: 'M4 20V8.500L12 4l8 4.500V20M9 20v-6h6v6', codigo: 'M4 5v14M7 5v14M10.500 5v14M13 5v14M17 5v14M20 5v14',
    pacote: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
    recursos: 'M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM16.750 13.500v6.500M13.500 16.750H20', inicio: 'M4 11.500 12 4.500l8 7V20h-5.500v-5h-5v5H4z',
    etapas: 'M4 5h4v14H4zM10 5h4v9h-4zM16 5h4v5h-4z', subir: 'M12 19V6M6.500 11.500 12 6l5.500 5.500',
    entra: 'M12 4v10.500M8 10.500l4 4 4-4M5 19.500h14', sai: 'M12 15V4.500M8 8.500l4-4 4 4M5 19.500h14',
    quebra: 'M12 3.500 21 20H3zM12 10v4.500M12 17.250h.01', inventario: 'M6 4.500h12v16H6zM9 3h6v3H9zM9 11l1.250 1.250L12.500 10M9 16l1.250 1.250L12.500 15M14.500 11.500H16M14.500 16.500H16', auditoria: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500 20.500 20.500M7.500 11l2 2 4-4.500',
    caixa: 'M4 8.500h16v11H4zM4 8.500 6.500 4.500h11L20 8.500M9.500 12.500h5', etiqueta: 'M4 4h8l8 8-8 8-8-8zM8 8h.01', orcamento: 'M6 3.500h12v17l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
    compra: 'M3.500 5H6l2 10.500h9.500L20 8H7M9.500 19.500h.01M16.500 19.500h.01', equipe: 'M12 10.500a3.250 3.250 0 1 0 0-6.500 3.250 3.250 0 0 0 0 6.500ZM5.500 20c.3-3.800 2.900-6 6.500-6s6.200 2.200 6.500 6M9.500 17.500l2 2 3.500-3.500', regra: 'M5 6h6v5H5zM13 13h6v5h-6zM11 8.500h5V13M8 11v4.500h5',
    mensagem: 'M4 5h16v11H9.500L5 20v-4H4z', grafico: 'M4 20h16M7.500 20v-6M12 20V5M16.500 20v-10',
    arquivo: 'M6 3.500h8l4.5 4.500v12.500H6zM14 3.500V8h4.5', painel: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
    ver: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 14.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'
  };
  function icone(nome) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    if (!ICONES[nome]) throw new Error('Ícone desconhecido: ' + nome);
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icone'); s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', ICONES[nome]); s.append(p);
    return s;
  }
  function botao(texto, acao, classe) { return el('button', { type: 'button', class: 'botao ' + (classe || ''), onclick: acao }, texto); }
  function botaoIcone(nome, rotulo, acao) { return el('button', { type: 'button', class: 'botao so-icone', 'aria-label': rotulo, title: rotulo, onclick: acao }, icone(nome)); }

  /** Impede o segundo clique enquanto a ação não termina. */
  function ocupar(b, fn) {
    if (b.getAttribute('aria-disabled') === 'true') return Promise.resolve();
    b.setAttribute('aria-disabled', 'true');
    return Promise.resolve().then(fn).finally(function () { b.removeAttribute('aria-disabled'); });
  }

  /* ---------- Módulos, permissões e palavras do ramo ---------- */
  var NIVEIS = ['NADA', 'VER', 'EDITAR', 'TUDO'];
  function ativo(m) { return !m || m === 'base' || !info || info.modulos.indexOf(m) >= 0; }
  function pode(m, nivel) {
    if (!usuario || !ativo(m)) return false;
    if (usuario.perfil === 'ADMIN') return true;
    var n = (usuario.niveis || {})[m];
    return n ? NIVEIS.indexOf(n) >= NIVEIS.indexOf(nivel) : nivel !== 'TUDO';
  }
  function ajuste(chave) { return usuario && usuario.ajustes ? usuario.ajustes[chave] : undefined; }
  /** Palavra usada neste ramo no lugar da padrão (Clientes → Pacientes). */
  function termo(t) { var ts = info && info.termos || {}; return Object.prototype.hasOwnProperty.call(ts, t) ? ts[t] : t; }

  /* ---------- Formatos ---------- */
  var formato = {
    data: function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; },
    dataHora: function (v) { var h = /T(\d{2}:\d{2})/.exec(v || ''); return formato.data(v) + (h ? ' às ' + h[1] : ''); },
    telefone: function (v) { var m = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(v || ''); return m ? '(' + m[1] + ') ' + m[2] + '-' + m[3] : v || ''; },
    dinheiro: function (v) { return v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  };

  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: MARCA.fuso }); }
  function numero(v) { return v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('pt-BR', { maximumFractionDigits: 3 }); }
  /** Texto digitado → número, para prévias. Quem vale é a conta do servidor. */
  function lerNumero(v) { var s = String(v || '').replace(/[R$\s]/g, ''); if (s.indexOf(',') >= 0) s = s.replace(/\./g, '').replace(',', '.'); return Number(s) || 0; }
  function whatsapp(fone, texto) { return 'https://wa.me/' + (fone || '') + (texto ? '?text=' + encodeURIComponent(texto) : ''); }
  function baixar(a) { // { nome, tipo, base64 }
    var b = atob(a.base64), n = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) n[i] = b.charCodeAt(i);
    var url = URL.createObjectURL(new Blob([n], { type: a.tipo })), l = el('a', { href: url, download: a.nome }); document.body.append(l); l.click(); l.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  /* ---------- Memória do navegador (pode não existir) ---------- */
  function guardar(chave, v) { try { if (v === null) sessionStorage.removeItem(chave); else sessionStorage.setItem(chave, JSON.stringify(v)); } catch (e) { /* segue só em memória */ } }
  function recuperar(chave) { try { return JSON.parse(sessionStorage.getItem(chave)); } catch (e) { return null; } }

  /* ---------- Servidor ---------- */
  /** Promise que desiste depois de ms, como se a rede tivesse faltado. */
  function comPrazo(p, ms) { return new Promise(function (sim, nao) { var t = setTimeout(function () { nao(falha('REDE', SEM_REDE)); }, ms); p.then(sim, nao).finally(function () { clearTimeout(t); }); }); }
  function falha(codigo, mensagem) { var e = new Error(mensagem); e.codigo = codigo; return e; }
  var SEM_REDE = 'Sem resposta do servidor. Confira a internet e tente novamente.';

  function buscarJson(url, opcoes) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 45000);
    return fetch(url, Object.assign({ signal: c.signal }, opcoes)).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, corpo: j }; });
    }).catch(function () { throw falha('REDE', navigator.onLine === false ? 'Sem internet. Tente de novo quando a rede voltar.' : SEM_REDE); }).finally(function () { clearTimeout(t); });
  }
  function enviar(corpo) {
    if (CFG.enviar) return CFG.enviar(corpo);
    if (!CFG.api) return Promise.reject(falha('CONFIG', 'Endereço do servidor não configurado.'));
    return buscarJson(CFG.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), redirect: 'follow' })
      .then(function (r) { return r.corpo; });
  }
  function resultado(r) {
    if (r && r.ok) return r.dados;
    var e = r && r.erro || {};
    var f = falha(e.codigo || 'INTERNO', e.mensagem || 'Não foi possível concluir a operação.'); f.detalhes = e.detalhes || null; throw f;
  }

  /* ---------- Memória de leituras ---------- */
  /**
   * Tela já vista abre na hora com a última leitura e confere com o servidor em seguida. carregar() mostra que está conferindo e troca o que mudou.
   * - Fica só na memória da página: recarregar, sair ou trocar de pessoa apaga tudo.
   * - O servidor diz as tabelas que cada rota leu ou gravou; uma gravação tira de uso as leituras que ela pode ter mudado.
   * - Leitura fora de uso (velha) só aparece se a rede faltar, com a hora dela à vista.
   * - Leitura que começou antes de uma gravação terminar não é guardada.
   */
  var LEMBRAR_MS = 30 * 60000, FRESCO_MS = 10000, LEMBRAR_TAMANHO = 8e6;
  var lidas = {}, escritas = 0, leitura = null, adiantadas = {}, repor = [], reposicao = null;
  /** A ordem dos campos não importa; campo sem valor é como não enviado. */
  function chaveDe(acao, dados) { var d = dados || {}, r = {}; Object.keys(d).sort().forEach(function (k) { if (d[k] !== undefined) r[k] = d[k]; }); return acao + ' ' + JSON.stringify(r); }
  /** Preenchido por semrede.js: o que guarda no aparelho e responde sem internet. */
  var ao = { lembrou: null, gravou: null, contato: null, sobrepor: null, trocarIds: null, reserva: null, limite: null };
  function lembrada(k) { var m = lidas[k]; return m && !m.velha && Date.now() - m.quando < LEMBRAR_MS && m.dia === hoje() ? m : null; }
  function lembrar(k, r, antes, inicio) {
    if (!r || !r.ok || !r.lidas || !r.lidas.length || antes !== escritas) return;
    lidas[k] = { texto: JSON.stringify(r.dados), tabelas: r.lidas, quando: inicio, dia: hoje(), vista: !!(lidas[k] && lidas[k].vista), levar: !!(lidas[k] && lidas[k].levar) };
    if (ao.lembrou) ao.lembrou(k);
    var ks = Object.keys(lidas).sort(function (a, b) { return lidas[b].quando - lidas[a].quando; }), soma = 0;
    ks.forEach(function (x) { soma += lidas[x].texto.length; if (soma > (ao.limite && ao.limite() || LEMBRAR_TAMANHO)) delete lidas[x]; });
  }
  /** Sem lista de tabelas, não se sabe o que mudou: nenhuma vale mais como atual. */
  function esquecer(tabelas) {
    Object.keys(lidas).forEach(function (k) {
      if (tabelas && !lidas[k].tabelas.some(function (t) { return tabelas.indexOf(t) >= 0; })) return;
      if (!lidas[k].velha && lidas[k].vista) repor = [{ k: k, quando: lidas[k].quando }].concat(repor.filter(function (x) { return x.k !== k; }));
      lidas[k].velha = true;
    });
    clearTimeout(reposicao); if (repor.length) reposicao = setTimeout(reler, 3000);
  }
  /** Depois de gravar, busca de novo as últimas telas vistas, para voltar a elas sem espera. Se falhar, a tela busca ao abrir. */
  function reler() {
    var l = repor.sort(function (a, b) { return b.quando - a.quando; }).slice(0, 3); repor = [];
    if (!document.hidden) l.forEach(function (x) { if (!lembrada(x.k)) { var i = x.k.indexOf(' '); emSilencio(x.k.slice(0, i), JSON.parse(x.k.slice(i + 1))).catch(function () { /* busca ao abrir */ }); } });
  }
  /** Leitura que ninguém está esperando: não abre o login nem mostra erro. */
  function emSilencio(acao, dados) {
    var t = sessao.valida(), antes = escritas, inicio = Date.now();
    if (!t) return Promise.reject(falha('LOGIN', ''));
    return enviar({ acao: acao, dados: dados, token: t }).then(function (r) { lembrar(chaveDe(acao, dados), r, antes, inicio); return resultado(r); });
  }
  function lerLembrando(c, acao, dados) {
    var k = chaveDe(acao, dados), m = lembrada(k), a = adiantadas[k];
    if (a) { delete adiantadas[k]; return a.catch(function () { return chamar(acao, dados, null, k); }); }
    if (lidas[k]) lidas[k].vista = true;
    if (!m || c.espera) return comReserva(c, k, chamar(acao, dados, null, k)).then(function (r) { if (lidas[k]) lidas[k].vista = true; return r; });
    if (Date.now() - m.quando > FRESCO_MS) { c.conferir.push({ acao: acao, dados: dados, k: k, texto: m.texto }); c.desde = Math.min(c.desde, m.quando); }
    return Promise.resolve(JSON.parse(m.texto));
  }
  /** Sem resposta, vale a última leitura desta página, mesmo velha: a tela diz de que hora ela é. Com reserva à mão, não espera 45 segundos. */
  function comReserva(c, k, pedido) {
    if (!lidas[k] || c.espera === 'sempre') return pedido;
    return comPrazo(pedido, 12000).catch(function (e) {
      if (e.codigo !== 'REDE' || !lidas[k]) throw e;
      if (ao.reserva) ao.reserva(); // passado o prazo, o que está no aparelho não serve mais
      c.semRede = Math.min(c.semRede || Infinity, lidas[k].quando);
      return JSON.parse(lidas[k].texto);
    });
  }
  /** Deixa uma leitura pronta no aparelho para quando faltar internet. → Promise(dados) */
  function manter(acao, dados) { var m = lembrada(chaveDe(acao, dados)); return m ? Promise.resolve(JSON.parse(m.texto)) : emSilencio(acao, dados || {}); }
  /** Uma de cada vez, para não disputar o servidor com quem está usando. Falha não interrompe. */
  function manterVarias(acao, listaDados) { return listaDados.reduce(function (p, d) { return p.then(function () { return manter(acao, d); }).catch(function () { /* fica sem esta */ }); }, Promise.resolve()); }

  /** → Promise(true) se alguma leitura mostrada na tela não é mais a do servidor. */
  function conferir(c) {
    function uma(x, vezes) {
      var antes = lidas[x.k];
      return chamar(x.acao, x.dados, null, x.k).then(function () {
        var m = lidas[x.k];
        if (m && m !== antes && !m.velha) return m.texto !== x.texto;
        return vezes > 1 ? uma(x, vezes - 1) : true; // houve gravação no meio: o que veio pode ser de antes dela
      });
    }
    return Promise.all(c.conferir.map(function (x) { return uma(x, 3); })).then(function (l) { return l.indexOf(true) >= 0; });
  }

  /** extra (só em gravação): { guardado, lidoEm }. O que espera envio no aparelho aparece por cima da resposta do servidor. */
  function api(acao, dados, idPedido, extra) {
    if (idPedido) return chamar(acao, dados, idPedido, null, extra);
    if (ao.trocarIds) dados = ao.trocarIds(dados);
    var novo = ao.sobrepor && dados && /^NOVO-/.test(dados.id || '') ? ao.sobrepor(acao, dados) : undefined;
    if (novo !== undefined) return Promise.resolve(novo);
    return (leitura ? lerLembrando(leitura, acao, dados) : lerSolta(acao, dados)).then(function (r) { if (!ao.sobrepor) return r; var s = ao.sobrepor(acao, dados || {}, r); return s === undefined ? r : s; });
  }
  /** Leitura fora de carregar(), como as opções de um formulário. Sem rede, vale a que o aparelho levou. */
  function lerSolta(acao, dados) {
    var k = chaveDe(acao, dados), m = lidas[k];
    if (!m || !m.levar) return chamar(acao, dados);
    return chamar(acao, dados, null, k).catch(function (e) { if (e.codigo !== 'REDE' || !lidas[k]) throw e; if (ao.reserva) ao.reserva(); return JSON.parse(lidas[k].texto); });
  }

  /** Sessão vencida abre o login por cima da tela e depois repete a chamada: nada do que foi digitado se perde. */
  function chamar(acao, dados, idPedido, guardarComo, extra) {
    // Aberto sem internet e ainda sem login: a pessoa escolhe quando entrar, sem janela no meio do que está fazendo.
    if (ao.semLogin && ao.semLogin() && usuario) return Promise.reject(falha('REDE', navigator.onLine === false ? 'Sem internet. Tente de novo quando a rede voltar.' : 'Entre de novo para falar com o servidor.'));
    function tentar() {
      var antes, inicio;
      return sessao.token().then(function (t) { antes = escritas; inicio = Date.now(); return enviar(Object.assign({ acao: acao, dados: (idPedido && ao.trocarIds ? ao.trocarIds(dados) : dados) || {}, token: t, idPedido: idPedido }, extra)); }).then(function (r) {
        if (r && r.ok && ao.contato) ao.contato();
        if (guardarComo) lembrar(guardarComo, r, antes, inicio);
        if (idPedido) { escritas++; if (r && r.ok) esquecer(r.gravadas); else if (!r || !r.erro || r.erro.codigo === 'INTERNO') esquecer(); if (ao.gravou) ao.gravou(); }
        return resultado(r);
      }, function (e) { if (idPedido) { escritas++; esquecer(); } throw e; }); // sem resposta, a gravação pode ter acontecido
    }
    return tentar().catch(function (e) {
      if (e.codigo !== 'LOGIN') throw e;
      return sessao.renovar(e.message).then(tentar);
    });
  }

  /** Gravação com identificação: repetir o mesmo envio depois de uma falha de rede não duplica o registro. */
  function gravador(acao) {
    var conteudo = null, id = null;
    return function (dados) {
      var c = JSON.stringify(dados || {});
      if (c !== conteudo) { conteudo = c; id = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2, 12); }
      return api(acao, dados, id).then(function (r) { conteudo = null; return r; });
    };
  }

  /* ---------- Login ---------- */
  var sessao = (function () {
    var atual = recuperar('khn.sessao'), pendente = null, renovando = null;
    function definir(s) { atual = s; guardar('khn.sessao', s); if (s && usuario && ao.entrou) setTimeout(ao.entrou); }
    function firebase(caminho, corpo) {
      return buscarJson(caminho + encodeURIComponent(info.login.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    }
    var FB = 'https://identitytoolkit.googleapis.com/v1/accounts:';

    function atualizarFirebase() {
      if (!renovando) renovando = firebase('https://securetoken.googleapis.com/v1/token?key=', { grant_type: 'refresh_token', refresh_token: atual.renova }).then(function (r) {
        if (r.status !== 200) { definir(null); throw falha('LOGIN', 'Sessão expirada. Entre novamente.'); }
        definir({ token: r.corpo.id_token, renova: r.corpo.refresh_token, ate: Date.now() + r.corpo.expires_in * 1000 });
      }).finally(function () { renovando = null; });
      return renovando;
    }

    function formularioFirebase(pronto) {
      var senha = el('input', { class: 'entrada', id: 'login-senha', type: 'password', autocomplete: 'current-password', required: true });
      var email = el('input', { class: 'entrada', id: 'login-email', type: 'email', autocomplete: 'username', required: true });
      var recado = el('p', { class: 'recado', role: 'alert', hidden: true });
      function mostrar(m) { recado.textContent = m; recado.hidden = false; }
      var entrar = el('button', { class: 'botao principal', type: 'submit' }, 'Entrar');
      return el('form', { novalidate: true, onsubmit: function (ev) {
        ev.preventDefault();
        if (!email.value.trim() || !senha.value) return mostrar('Preencha o e-mail e a senha.');
        ocupar(entrar, function () {
          return firebase(FB + 'signInWithPassword?key=', { email: email.value.trim(), password: senha.value, returnSecureToken: true }).then(function (r) {
            if (r.status !== 200) {
              var m = r.corpo.error && r.corpo.error.message || '';
              return mostrar(/TOO_MANY/.test(m) ? 'Muitas tentativas. Aguarde alguns minutos.' : 'E-mail ou senha incorretos.');
            }
            pronto({ token: r.corpo.idToken, renova: r.corpo.refreshToken, ate: Date.now() + r.corpo.expiresIn * 1000 });
          }).catch(function (e) { mostrar(e.message); });
        });
      } }, recado,
      el('div', { class: 'campo' }, el('label', { for: 'login-email' }, 'E-mail'), email),
      el('div', { class: 'campo' }, el('label', { for: 'login-senha' }, 'Senha'), el('div', { class: 'senha' }, senha,
        botaoIcone('ver', 'Mostrar ou ocultar a senha', function () { senha.type = senha.type === 'password' ? 'text' : 'password'; }))),
      entrar,
      el('button', { type: 'button', class: 'botao liso', onclick: function (ev) {
        if (!email.value.trim()) return mostrar('Preencha o e-mail para receber o link de nova senha.');
        ocupar(ev.currentTarget, function () {
          return firebase(FB + 'sendOobCode?key=', { requestType: 'PASSWORD_RESET', email: email.value.trim() })
            .then(function () { mostrar('Se o e-mail estiver cadastrado, o link de nova senha chega em instantes.'); }).catch(function (e) { mostrar(e.message); });
        });
      } }, 'Esqueci a senha'));
    }

    function botaoGoogle(pronto) {
      var lugar = el('div', { style: 'color-scheme:light' }, el('p', { class: 'vago' }, 'Carregando o login do Google…')); // sem isto o botão ganha fundo branco no tema escuro
      function falhou() { lugar.replaceChildren(el('p', { class: 'recado', role: 'alert' }, 'O login do Google não carregou. Confira a internet e recarregue a página.')); }
      function desenhar() {
        google.accounts.id.initialize({ client_id: info.login.clientId, callback: function (r) {
          pronto({ token: r.credential, ate: Date.now() + 3600000 });
        } });
        lugar.replaceChildren();
        google.accounts.id.renderButton(lugar, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'pt-BR', width: 280 });
      }
      if (window.google && google.accounts) desenhar();
      else document.head.append(el('script', { src: 'https://accounts.google.com/gsi/client', async: true, onload: desenhar, onerror: falhou }));
      return lugar;
    }

    function abrir(motivo) {
      if (pendente) return pendente;
      pendente = new Promise(function (resolver) {
        var d = el('dialog', { tabindex: '-1', autofocus: true, class: 'entrar' + (usuario ? '' : ' cheia'), 'aria-label': 'Entrar em ' + MARCA.nome });
        function pronto(s) { definir(s); d.close(); d.remove(); pendente = null; resolver(); }
        var configurado = CFG.entrar || info.login.clientId || info.login.apiKey;
        d.append(el('div', { class: 'janela-corpo' }, marca('h1'),
          motivo ? el('p', { class: 'recado alerta', role: 'alert' }, motivo) : MARCA.slogan ? el('p', { class: 'vago' }, MARCA.slogan) : null,
          !configurado ? el('p', { class: 'recado', role: 'alert' }, 'O login ainda não foi configurado neste sistema.')
            : CFG.entrar ? botao('Entrar na demonstração', function () { pronto(CFG.entrar()); }, 'principal largo')
              : info.login.tipo === 'google' ? botaoGoogle(pronto) : formularioFirebase(pronto),
          linkPrivacidade()));
        d.addEventListener('cancel', function (ev) { ev.preventDefault(); });
        document.body.append(d); d.showModal();
      });
      return pendente;
    }
    return {
      existe: function () { return !!atual; },
      valida: function () { return atual && atual.ate - Date.now() > 60000 ? atual.token : ''; },
      token: function () {
        if (!atual) return Promise.resolve('');
        if (atual.renova && atual.ate - Date.now() < 60000) return atualizarFirebase().then(function () { return atual.token; });
        return Promise.resolve(atual.token);
      },
      entrar: abrir,
      renovar: function (motivo) {
        var antes = usuario; definir(null);
        return abrir(motivo).then(function () {
          if (!antes) return;
          return sessao.token().then(function (t) { return enviar({ acao: 'sessao.obter', dados: {}, token: t }); }).then(resultado)
            .then(function (u) { if (u.email !== antes.email) location.reload(); });
        });
      },
      sair: function () { if (ao.sair) ao.sair().then(function (sim) { if (sim) sairJa(); }); else sairJa(); }
    };
    function sairJa() { definir(null); if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); mudarEndereco('', true); location.reload(); }
  })();

  function linkPrivacidade() { return CFG.enviar ? null : el('a', { class: 'link', href: (document.documentElement.dataset.raiz || '') + 'privacidade.html', target: '_blank', rel: 'noopener' }, 'Privacidade'); }

  function marca(nivel) {
    return el(nivel || 'div', { class: 'marca' },
      MARCA.logo ? el('img', { src: MARCA.logo, alt: '' }) : el('span', { class: 'sigla', 'aria-hidden': 'true' }, MARCA.nomeCurto.charAt(0).toUpperCase()),
      el('span', { class: 'nome' }, MARCA.nome));
  }

  /* ---------- Avisos e janelas ---------- */
  function aviso(texto, erro) {
    var area = document.getElementById('avisos'), a = el('div', { class: 'aviso' + (erro ? ' erro' : '') }, texto);
    // A janela aberta fica acima da página inteira; o aviso precisa subir junto.
    if (area.showPopover) { area.popover = 'manual'; if (area.matches(':popover-open')) area.hidePopover(); area.showPopover(); }
    area.replaceChildren(a);
    setTimeout(function () { a.remove(); if (!area.children.length && area.showPopover && area.matches(':popover-open')) area.hidePopover(); }, erro ? 8000 : 4000);
  }

  /** opcoes.podeFechar() → false ou Promise(false) mantém a janela aberta. */
  function janela(titulo, corpo, opcoes) {
    var op = opcoes || {}, idTitulo = 'janela-' + (++visita), volta = document.activeElement;
    var d = el('dialog', { 'aria-labelledby': idTitulo, class: op.larga ? 'larga' : null });
    function fechar() { d.close(); }
    function tentarFechar() { Promise.resolve(op.podeFechar ? op.podeFechar() : true).then(function (sim) { if (sim !== false) fechar(); }); }
    d.append(el('div', { class: 'janela-topo' }, el('h2', { id: idTitulo }, titulo), botaoIcone('fechar', 'Fechar', tentarFechar)), el('div', { class: 'janela-corpo pilha' }, corpo));
    d.addEventListener('cancel', function (ev) { ev.preventDefault(); tentarFechar(); });
    d.addEventListener('close', function () { d.remove(); if (volta && volta.isConnected && document.activeElement === document.body) volta.focus(); if (op.aoFechar) op.aoFechar(); });
    document.body.append(d); d.showModal();
    var primeiro = d.querySelector('.janela-corpo .entrada, .janela-corpo input');
    if (primeiro && matchMedia('(hover: hover)').matches) primeiro.focus();
    return { fechar: fechar, elemento: d };
  }
  function confirmar(titulo, texto, acao, perigo) {
    return new Promise(function (resolver) {
      var sim = false, j = janela(titulo, [el('p', {}, texto), el('div', { class: 'acoes' },
        botao('Cancelar', function () { j.fechar(); }), botao(acao, function () { sim = true; j.fechar(); }, perigo ? 'perigo' : 'principal'))], { aoFechar: function () { resolver(sim); } });
    });
  }

  /* ---------- Formulário ---------- */
  /**
   * campos: [{ nome, rotulo, tipo, obrigatorio, ajuda, opcoes: [{ valor, rotulo }], sugestoes: [texto], limite }]
   * tipo 'linhas' é uma lista repetível: { colunas: [campos], nova: valores iniciais, acrescentar: 'Adicionar …' }.
   * tipo 'busca' escolhe em uma lista grande: { itens: [{ id, nome, detalhe }], livre: campo que recebe o texto fora da lista }.
   * tipo 'marcas' devolve as opções marcadas; tipo 'proprio' usa criar(valor, id) → { elemento, ler }; tipo 'titulo' separa partes.
   * meia: true põe dois campos por linha; quando(dados) → false esconde o campo; aoMudar(valor, formulario) avisa a troca.
   * op: { valores, acao: 'Salvar cliente', enviar(dados) → Promise, extra: [botões à esquerda] }
   */
  function formulario(campos, op) {
    var itens = {}, recado = el('p', { class: 'recado', role: 'alert', hidden: true }), prefixo = 'f' + (++visita) + '-';
    var salvar = el('button', { type: 'submit', class: 'botao principal' }, op.acao || 'Salvar');
    var TIPOS = { email: 'email', telefone: 'tel', data: 'date', hora: 'time' };
    var linhas = campos.map(function (c) {
      if (c.tipo === 'titulo') return el('div', { class: 'secao' }, el('h3', {}, c.rotulo), c.ajuda ? el('p', { class: 'ajuda' }, c.ajuda) : null);
      var v = op.valores && op.valores[c.nome], id = prefixo + c.nome, entrada, erro = el('p', { class: 'problema', id: id + '-erro', hidden: true });
      if (c.tipo === 'linhas' || c.tipo === 'proprio' || c.tipo === 'marcas') {
        var bloco = c.tipo === 'proprio' ? c.criar(v, id) : c.tipo === 'marcas' ? marcas(c, v || [], id) : linhasRepetidas(c, v || [], id);
        itens[c.nome] = { c: c, e: bloco.elemento, erro: erro, ler: bloco.ler };
        return el('fieldset', { class: 'campo' + (c.meia ? ' meia' : ''), 'data-campo': c.nome }, el('legend', {}, c.rotulo), c.ajuda ? el('p', { class: 'ajuda' }, c.ajuda) : null, bloco.elemento, erro);
      }
      if (v === undefined || v === null) v = c.tipo === 'booleano' ? false : '';
      if (c.tipo === 'booleano') {
        entrada = el('input', { type: 'checkbox', id: id }); entrada.checked = !!v;
        itens[c.nome] = { c: c, e: entrada, erro: erro };
        return el('div', { class: 'campo' + (c.meia ? ' meia' : ''), 'data-campo': c.nome }, el('label', { class: 'marcar' }, entrada, c.rotulo), c.ajuda ? el('p', { class: 'ajuda' }, c.ajuda) : null, erro);
      }
      if (c.tipo === 'telefone') v = formato.telefone(v);
      if (c.tipo === 'numero') v = String(v).replace('.', ',');
      var comum = { class: 'entrada', id: id, 'aria-describedby': id + '-ajuda ' + id + '-erro', maxlength: c.limite, 'aria-required': c.obrigatorio ? 'true' : null };
      if (c.tipo === 'busca') {
        var rotulos = {}, atual = '';
        c.itens.forEach(function (i) { var r = i.nome + (i.detalhe ? ', ' + i.detalhe : ''); while (rotulos[r]) r += ' '; rotulos[r] = i.id; if (i.id === v) atual = r; });
        entrada = el('input', Object.assign({ type: 'text', value: atual || (c.livre && op.valores && op.valores[c.livre]) || '', autocomplete: 'off', list: id + '-lista' }, comum));
        itens[c.nome] = { c: c, e: entrada, erro: erro, ler: function () { return rotulos[entrada.value] || rotulos[entrada.value.trim()] || ''; } };
        return el('div', { class: 'campo' + (c.meia ? ' meia' : ''), 'data-campo': c.nome }, el('label', { for: id }, c.rotulo, c.obrigatorio ? null : el('span', { class: 'opcional' }, ' (opcional)')), entrada,
          el('datalist', { id: id + '-lista' }, Object.keys(rotulos).map(function (x) { return el('option', { value: x }); })), c.ajuda ? el('p', { class: 'ajuda', id: id + '-ajuda' }, c.ajuda) : null, erro);
      }
      if (c.opcoes) {
        entrada = el('select', comum, c.obrigatorio && v !== '' ? null : el('option', { value: '' }, 'Escolha'), c.opcoes.map(function (o) { return el('option', { value: o.valor }, o.rotulo); }));
        entrada.value = v;
      } else if (c.tipo === 'area') entrada = el('textarea', Object.assign({ value: v }, comum));
      else entrada = el('input', Object.assign({ type: TIPOS[c.tipo] || 'text', inputmode: c.tipo === 'inteiro' ? 'numeric' : c.tipo === 'numero' ? 'decimal' : null, value: v }, comum));
      if (c.sugestoes) entrada.setAttribute('list', id + '-lista');
      itens[c.nome] = { c: c, e: entrada, erro: erro };
      return el('div', { class: 'campo' + (c.meia ? ' meia' : ''), 'data-campo': c.nome }, el('label', { for: id }, c.rotulo, c.obrigatorio ? null : el('span', { class: 'opcional' }, ' (opcional)')), entrada,
        c.sugestoes ? el('datalist', { id: id + '-lista' }, c.sugestoes.map(function (x) { return el('option', { value: x }); })) : null,
        c.ajuda ? el('p', { class: 'ajuda', id: id + '-ajuda' }, c.ajuda) : null, erro);
    });
    function ler() { var d = {}; Object.keys(itens).forEach(function (k) { var i = itens[k]; d[k] = i.ler ? i.ler() : i.c.tipo === 'booleano' ? i.e.checked : i.e.value.trim(); if (i.c.livre) d[i.c.livre] = d[k] ? '' : i.e.value.trim(); }); return d; }
    function esconder() { var d = ler(); campos.forEach(function (c, n) { if (c.quando) linhas[n].hidden = !c.quando(d); }); }
    function mexeu(ev) { var c = ev.target.closest && ev.target.closest('[data-campo]'), i = c && itens[c.dataset.campo]; if (i && !i.erro.hidden) marcar(i, ''); esconder(); }
    function marcar(i, m) { i.erro.textContent = m; i.erro.hidden = !m; i.e.setAttribute('aria-invalid', m ? 'true' : 'false'); }
    function limpar() { recado.hidden = true; Object.keys(itens).forEach(function (k) { marcar(itens[k], ''); }); }
    /** O servidor responde "Rótulo: problema"; assim o erro aparece no campo certo. */
    function mostrarErro(e) {
      var alvo = Object.keys(itens).map(function (k) { return itens[k]; }).find(function (i) { return e.codigo === 'VALIDACAO' && e.message.indexOf(i.c.rotulo + ': ') === 0; });
      if (alvo) { var m = e.message.slice(alvo.c.rotulo.length + 2); marcar(alvo, m.charAt(0).toUpperCase() + m.slice(1)); alvo.e.focus(); }
      else { recado.textContent = e.message; recado.hidden = false; recado.scrollIntoView({ block: 'nearest' }); }
    }
    var f = el('form', { novalidate: true, class: campos.some(function (c) { return c.meia; }) ? 'duas' : null, oninput: mexeu, onchange: mexeu, onsubmit: function (ev) {
      ev.preventDefault(); limpar();
      var d = ler(), vazio = null;
      Object.keys(itens).forEach(function (k) {
        var i = itens[k], m = i.c.quando && !i.c.quando(d) ? '' : i.c.tipo === 'busca' && !d[k] && !i.c.livre && i.e.value.trim() ? 'Escolha um nome da lista.' : i.c.obrigatorio && d[k] === '' && !(i.c.livre && d[i.c.livre]) ? 'Preenchimento obrigatório.' : '';
        if (m) { marcar(i, m); vazio = vazio || i; }
      });
      if (vazio) return vazio.e.focus();
      ocupar(salvar, function () { return Promise.resolve(d).then(op.enviar).then(function () { inicial = JSON.stringify(d); }).catch(mostrarErro); });
    } }, recado, linhas, el('div', { class: 'acoes' }, el('div', { class: 'esquerda acoes' }, op.extra || null), salvar));
    var inicial = JSON.stringify(ler());
    f.alterado = function () { return JSON.stringify(ler()) !== inicial; };
    f.ler = ler; f.campo = function (nome) { return itens[nome].e; };
    f.por = function (nome, v) { itens[nome].e.value = v; }; f.erro = function (nome, m) { marcar(itens[nome], m); };
    campos.forEach(function (c) { if (c.aoMudar) itens[c.nome].e.addEventListener('change', function () { c.aoMudar(ler()[c.nome], f); }); });
    esconder();
    return f;
  }

  /** Campo de arquivo para formulários. ler() → File ou ''; use K.lerArquivo no preparar. tipos: lista de MIME. */
  function campoArquivo(op) {
    var c = Object.assign({ tipo: 'proprio', ajuda: 'PDF, JPG ou PNG, com até 10 MB.' }, op);
    c.criar = function (v, id) { var e = el('input', { type: 'file', class: 'entrada', id: id, 'aria-label': c.rotulo, accept: (op.tipos || ARQUIVOS).join(',') }); return { elemento: e, ler: function () { return e.files[0] || ''; } }; };
    return c;
  }
  var ARQUIVOS = ['application/pdf', 'image/png', 'image/jpeg'];
  function lerArquivo(a) {
    return new Promise(function (sim, nao) {
      if (ARQUIVOS.indexOf(a.type) < 0) return nao(falha('VALIDACAO', 'Arquivo: use PDF, JPG ou PNG.'));
      if (a.size > 10485760) return nao(falha('VALIDACAO', 'Arquivo: passa de 10 MB. Digitalize com qualidade menor.'));
      var l = new FileReader(); l.onload = function () { sim({ nome: a.name.slice(-150), tipo: a.type, base64: l.result.slice(l.result.indexOf(',') + 1) }); };
      l.onerror = function () { nao(falha('VALIDACAO', 'Arquivo: não foi possível ler.')); }; l.readAsDataURL(a);
    });
  }

  function marcas(c, valores, id) {
    var es = c.opcoes.map(function (o, n) { var e = el('input', { type: 'checkbox', id: id + '-' + n, value: o.valor }); e.checked = valores.indexOf(o.valor) >= 0; return e; });
    return { elemento: el('div', { class: 'marcas', tabindex: '-1' }, es.map(function (e, n) { return el('label', { class: 'marcar' }, e, c.opcoes[n].rotulo); })), ler: function () { return es.filter(function (e) { return e.checked; }).map(function (e) { return e.value; }); } };
  }

  /** Lista repetível dentro do formulário (durações e preços, faixas de horário…). */
  function linhasRepetidas(c, valores, id) {
    var corpo = el('div', { class: 'linhas' }), n = 0, TIPOS = { hora: 'time', data: 'date' };
    function linha(v) {
      n++;
      var l = el('div', { class: 'linha', role: 'group', 'aria-label': c.rotulo }, c.colunas.map(function (k) {
        var x = v[k.nome], atr = { class: 'entrada', id: id + '-' + n + '-' + k.nome, 'data-nome': k.nome };
        if (x === undefined || x === null) x = '';
        if (k.tipo === 'numero') x = String(x).replace('.', ',');
        var e = k.opcoes ? el('select', atr, k.opcoes.map(function (o) { return el('option', { value: o.valor }, o.rotulo); }))
          : el('input', Object.assign({ type: TIPOS[k.tipo] || 'text', inputmode: k.tipo === 'inteiro' ? 'numeric' : k.tipo === 'numero' ? 'decimal' : null }, atr));
        e.value = x;
        return el('div', {}, el('label', { for: atr.id }, k.rotulo), e);
      }), c.ordenar ? botaoIcone('subir', 'Mover para cima', function () { var a = l.previousElementSibling; if (a) { corpo.insertBefore(l, a); l.querySelector('.entrada').focus(); } }) : null, botaoIcone('fechar', 'Remover', function () { l.remove(); }));
      return l;
    }
    valores.forEach(function (v) { corpo.append(linha(v)); });
    var bloco = el('div', { tabindex: '-1' }, corpo, botao(c.acrescentar || 'Adicionar', function () {
      var ultima = corpo.lastElementChild, l = linha(c.nova ? c.nova(ultima && lerLinha(ultima)) : {});
      corpo.append(l); l.querySelector('.entrada').focus();
    }, 'liso'));
    function lerLinha(l) { var d = {}; l.querySelectorAll('[data-nome]').forEach(function (e) { d[e.dataset.nome] = e.value.trim(); }); return d; }
    return { elemento: bloco, ler: function () { return Array.prototype.map.call(corpo.children, lerLinha); } };
  }

  /** Janela com formulário: grava, avisa, fecha e protege o que ainda não foi salvo. op.preparar(d) monta o que vai ao servidor. */
  function editar(op) {
    var gravar = gravador(op.rota), j;
    var f = formulario(op.campos, { valores: op.valores, acao: op.acao, extra: (op.extra || []).map(function (x) { return botao(x.texto, function (ev) { x.acao(function () { j.fechar(); }, ev.currentTarget); }, x.classe); }),
      enviar: function (d) {
        return Promise.resolve(op.preparar ? op.preparar(d) : Object.assign(op.valores && op.valores.id ? { id: op.valores.id } : {}, d)).then(function (x) {
          return ao.podeGuardar && ao.podeGuardar(op.rota) ? ao.guardar(op.rota, x, op.registro || op.valores) : gravar(x); // op.registro: o que foi aberto para alterar, quando valores é outra coisa
        }).then(function (r) {
          j.fechar(); aviso(r && r.pendente ? 'Guardado no aparelho. Vai sozinho quando houver internet.' : op.feito || 'Alterações salvas.'); return op.aoSalvar && op.aoSalvar(r);
        });
      } });
    j = janela(op.titulo, op.antes ? [op.antes, f] : f, { larga: op.larga, podeFechar: function () { return f.alterado() ? confirmar('Descartar o que foi digitado?', 'As alterações ainda não foram salvas.', 'Descartar', true) : true; } });
  }

  /* ---------- Listas ---------- */
  function semAcento(s) { return String(s === undefined || s === null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  /**
   * op: { colunas: [{ rotulo, valor(item) → texto ou elemento, busca(item)?, numero? }], itens, nome: ['cliente', 'clientes'],
   *       buscar: true, aoAbrir(item), vazio: { titulo, texto, acao: { texto, fn } } }
   * A primeira coluna identifica o registro e abre os detalhes. Mostra 100 por vez.
   */
  function lista(op) {
    var LOTE = 100, limite = LOTE, estado = op.estado || {}, termo = estado.termo || '', corpo = el('tbody'), rodape = el('p', { class: 'contagem', role: 'status' }), resto = el('div'), area = el('div');
    if (!op.itens.length) {
      var v = op.vazio;
      return el('div', { class: 'quadro estado' }, el('h2', {}, v.titulo), el('p', {}, v.texto), v.acao ? botao(v.acao.texto, v.acao.fn, 'principal') : null);
    }
    var indice = op.itens.map(function (i) {
      return semAcento(op.colunas.map(function (c) { var t = c.busca ? c.busca(i) : c.valor(i); return typeof t === 'object' && t ? t.textContent : t; }).join(' '));
    });
    function desenhar() {
      var partes = semAcento(termo).split(/\s+/).filter(Boolean);
      var achados = op.itens.filter(function (i, n) { return partes.every(function (p) { return indice[n].indexOf(p) >= 0; }); });
      corpo.replaceChildren.apply(corpo, achados.slice(0, limite).map(function (item) {
        return el('tr', {}, op.colunas.map(function (c, n) {
          var v = c.valor(item), branco = v === '' || v === null || v === undefined;
          return el('td', { 'data-rotulo': c.rotulo, class: (c.numero ? 'numero ' : '') + (c.curto ? 'curto ' : '') + (branco ? 'em-branco' : '') },
            n === 0 && op.aoAbrir ? el('button', { type: 'button', class: 'abrir', 'data-id': item.id, onclick: function () { op.aoAbrir(item); } }, v) : v, n === 0 && item.pendente ? el('span', { class: 'etiqueta ' + (item.pendente === 'erro' ? 'erro' : 'alerta') + ' espera-envio' }, item.pendente === 'erro' ? 'Não aceito' : 'Aguardando envio') : null);
        }));
      }));
      if (!achados.length) corpo.replaceChildren(el('tr', {}, el('td', { colspan: op.colunas.length, class: 'vago' }, 'Nada encontrado para "' + termo + '".')));
      rodape.textContent = achados.length + ' ' + op.nome[achados.length === 1 ? 0 : 1] + (achados.length > limite ? ', mostrando ' + limite : '');
      resto.replaceChildren.apply(resto, achados.length > limite ? [botao('Mostrar mais', function () { limite += LOTE; desenhar(); })] : []);
    }
    desenhar();
    if (op.buscar) area.append(el('div', { class: 'filtro' }, el('input', { type: 'search', class: 'entrada', placeholder: 'Buscar', 'aria-label': 'Buscar ' + op.nome[1], value: termo, oninput: function (ev) { termo = estado.termo = ev.target.value.trim(); limite = LOTE; desenhar(); } })));
    return por(area, [el('div', { class: 'quadro' }, el('table', {}, el('thead', {}, el('tr', {}, op.colunas.map(function (c) { return el('th', { scope: 'col', class: c.numero ? 'numero' : null }, c.rotulo); }))), corpo)), rodape, resto]);
  }

  function topo(titulo, texto, acao) {
    return el('div', { class: 'topo' }, el('div', {}, el('h1', {}, titulo), texto ? el('p', {}, texto) : null), acao || null);
  }

  /**
   * Busca e desenha, com espera e erro recuperável. Resposta que chega depois da troca de tela é ignorada.
   * Se a leitura já foi feita há pouco, mostra na hora e confere com o servidor. op.memoria: false espera sempre o servidor:
   * é o caso de formulário que ocupa a tela, contagem, preenchimento, caixa e escolha de horário. Com op.reserva: true, se a rede faltar mostra a última leitura.
   * desenhar(dados, { semRede }) recebe a hora da leitura quando ela veio da reserva.
   */
  function carregar(area, buscar, desenhar, op) {
    var minha = area.dataset.visita, vez = 0, mexeu = false, espera = op && op.memoria === false ? op.reserva ? 'reserva' : 'sempre' : '';
    var lugar = el('div', {}, el('div', { class: 'quadro', role: 'status', 'aria-label': 'Carregando' }, el('div', { class: 'espera' }), el('div', { class: 'espera' }), el('div', { class: 'espera' })));
    area.append(lugar);
    ['input', 'change'].forEach(function (n) { lugar.addEventListener(n, function () { mexeu = true; }); });
    function vale(n) { return n === vez && area.dataset.visita === minha; }
    function erro(e) {
      if (!e.codigo) console.error(e);
      lugar.replaceChildren(el('div', { class: 'quadro estado' }, el('h2', {}, 'Não foi possível carregar'), el('p', {}, e.codigo ? e.message : 'Ocorreu um erro ao montar esta tela.'), botao('Tentar novamente', ir)));
    }
    function ir() {
      var n = ++vez, c = { conferir: [], desde: Infinity, espera: espera, semRede: 0 };
      return Promise.resolve().then(function () { leitura = c; try { return buscar(); } finally { leitura = null; } }).then(function (r) {
        if (!vale(n)) return;
        lugar.replaceChildren(desenhar(r, c)); mexeu = false;
        if (c.semRede) semConferir(c.semRede, n); else if (c.conferir.length) confirmarLeitura(c, n);
      }).catch(function (e) { if (vale(n)) erro(e); });
    }
    function faixa(texto, acao, fazer) { lugar.prepend(el('div', { class: 'recado alerta novidade', role: 'status' }, el('span', {}, texto), botao(acao, fazer || ir, 'liso'))); }
    function semConferir(quando, n) {
      var d = new Date(quando), dia = d.toLocaleDateString('sv-SE', { timeZone: MARCA.fuso });
      var entrar = ao.semLogin && ao.semLogin() && navigator.onLine !== false;
      faixa((navigator.onLine === false ? 'Sem internet.' : entrar ? 'Entre de novo para atualizar.' : 'Não deu para conferir com o servidor.') + ' Estes dados são ' + (dia === hoje() ? '' : 'de ' + formato.data(dia) + ', ') + 'das ' + d.toLocaleTimeString('pt-BR', { timeZone: MARCA.fuso, hour: '2-digit', minute: '2-digit' }) + '.', entrar ? 'Entrar' : 'Tentar de novo', entrar ? function () { KHN.entrarDeNovo(); } : ir);
      addEventListener('online', function () { if (vale(n) && lugar.isConnected && !mexeu) ir(); }, { once: true });
    }
    /** Troca sozinha só o que a pessoa ainda não tocou; depois disso avisa e deixa a escolha com ela. */
    function confirmarLeitura(c, n) {
      var selo = el('div', { class: 'conferindo', role: 'status' }, 'Conferindo…'), dono = lugar.closest('dialog');
      function aqui() { selo.remove(); return vale(n) && lugar.isConnected; }
      (dono || document.body).append(selo);
      conferir(c).then(function (mudou) {
        if (!aqui() || !mudou) return;
        var foco = document.activeElement, dentro = lugar.contains(foco), id = dentro && foco.dataset.id;
        var outra = Array.prototype.filter.call(document.querySelectorAll('dialog[open]'), function (d) { return d !== dono && !(dono && d.contains(dono)); }).pop();
        if (outra && !outra.querySelector('.novidade')) outra.querySelector('.janela-corpo').prepend(el('p', { class: 'recado alerta novidade', role: 'status' }, 'Os dados da tela mudaram no servidor. Se for alterar um registro, feche e abra de novo antes de salvar.'));
        if (outra || mexeu || dentro && /^(INPUT|TEXTAREA|SELECT)$/.test(foco.tagName)) return faixa('Há dados mais novos no servidor.', 'Atualizar');
        return ir().then(function () { var x = id && lugar.querySelector('[data-id="' + CSS.escape(id) + '"]'); if (x) x.focus({ preventScroll: true }); });
      }, function (e) {
        if (!aqui()) return;
        if (['REDE', 'INTERNO', 'INDISPONIVEL'].indexOf(e.codigo) >= 0) return semConferir(c.desde, n);
        lidas = {}; erro(e); // perdeu a permissão, ou o registro não existe mais
      }).catch(erro);
    }
    ir();
    return ir;
  }

  /**
   * Lista que se atualiza com a resposta da gravação, sem buscar tudo de novo no servidor.
   * op: { buscar() → Promise(itens), ordenar(a, b)?, lista: opções de lista() sem itens }
   * Devolve { trocar(item), retirar(id) }. A busca digitada é mantida.
   */
  function registros(area, op) {
    var itens = [], estado = {}, lugar = el('div');
    function desenhar(id) {
      if (op.ordenar) itens.sort(op.ordenar);
      lugar.replaceChildren(lista(Object.assign({}, op.lista, { itens: itens, estado: estado })));
      var linha = id && Array.prototype.find.call(lugar.querySelectorAll('.abrir'), function (b) { return b.dataset.id === id; });
      if (linha) linha.focus({ preventScroll: true });
    }
    carregar(area, op.buscar, function (r) { itens = r.slice(); desenhar(); return lugar; });
    return {
      trocar: function (item) { itens = itens.filter(function (x) { return x.id !== item.id; }).concat(item); desenhar(item.id); },
      retirar: function (id) { itens = itens.filter(function (x) { return x.id !== id; }); desenhar(); }
    };
  }

  /* ---------- Ações comuns das telas ---------- */
  /** Janela que busca e mostra um registro. montar(dados, janela) devolve o conteúdo; janela: { fechar, mostrar(dados) }. */
  function detalhe(titulo, buscar, montar, opcoes) {
    var area = el('div', { class: 'pilha' }), j = janela(titulo, area, opcoes), c = { fechar: j.fechar, mostrar: function (r) { area.replaceChildren(el('div', { class: 'pilha' }, montar(r, c))); } };
    carregar(area, buscar, function (r) { return el('div', { class: 'pilha' }, montar(r, c)); });
    return c;
  }
  /** Clique que grava: não repete enquanto espera e mostra o erro. */
  function executar(rota, dados, feito) {
    var gravar = gravador(rota);
    return function (ev) { ocupar(ev.currentTarget, function () { return gravar(dados).then(feito).catch(function (e) { aviso(e.message, true); }); }); };
  }
  /** Ação que exige motivo. op: { titulo, texto, rota, dados, acao, feito(resposta), campos? } */
  function pedirMotivo(op) {
    var gravar = gravador(op.rota), j = janela(op.titulo, [el('p', {}, op.texto), formulario([{ nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 200 }].concat(op.campos || []), { acao: op.acao, enviar: function (d) {
      return gravar(Object.assign({}, op.dados, d)).then(function (r) { j.fechar(); op.feito(r); });
    } })]);
  }
  /** Lista de rótulo e valor; linha vazia não aparece. */
  function fichas(pares) { return el('dl', { class: 'fichas' }, pares.filter(function (p) { return p && p[1] !== '' && p[1] !== null && p[1] !== undefined; }).map(function (p) { return [el('dt', {}, p[0]), el('dd', {}, p[1])]; })); }
  function etiqueta(texto, tipo) { return el('span', { class: 'etiqueta ' + (tipo || '') }, texto); }

  /* ---------- Navegação ---------- */
  function permitidas() {
    return telas.filter(function (t) {
      if (!ativo(t.modulo)) return false;
      if (usuario.perfil === 'ADMIN') return true;
      if (t.modulo !== 'base' && (usuario.niveis || {})[t.modulo]) return pode(t.modulo, t.nivel || (t.perfis && t.perfis.join() === 'ADMIN' ? 'TUDO' : 'VER'));
      return !t.perfis || t.perfis.indexOf(usuario.perfil) >= 0;
    });
  }
  /**
   * Endereço interno (#/tela). Dentro de uma prévia (página aberta em quadro, sem endereço próprio) o navegador proíbe mudar
   * o endereço; nesse caso ele fica só em memória e tudo funciona igual.
   */
  var preso = document.baseURI.split('#')[0] !== location.href.split('#')[0], enderecoPreso = '';
  function endereco() { return preso ? enderecoPreso : location.hash; }
  function mudarEndereco(h, semAviso) {
    h = h && h !== '#' ? '#' + h.replace(/^#/, '') : '';
    if (!preso) try { if (semAviso) history.replaceState(null, '', h || location.pathname + location.search); else location.hash = h; return; } catch (e) { preso = true; }
    var igual = h === enderecoPreso; enderecoPreso = h;
    if (!semAviso && !igual) setTimeout(function () { dispatchEvent(new Event('hashchange')); });
  }
  document.addEventListener('click', function (ev) {
    var a = preso && ev.target.closest && ev.target.closest('a[href^="#"]');
    if (a && !ev.defaultPrevented) { ev.preventDefault(); if (a.getAttribute('href').charAt(1) === '/') mudarEndereco(a.getAttribute('href')); else { var alvo = document.getElementById(a.getAttribute('href').slice(1)); if (alvo) alvo.focus(); } }
  });
  function rotaAtual() { return endereco().replace(/^#\/?/, '').split('?')[0]; }
  function ligacao(t) { return el('a', { href: '#/' + t.rota, 'data-rota': t.rota }, icone(t.icone), el('span', {}, termo(t.titulo))); }
  /** Com muitas telas, o menu ganha títulos, na ordem em que os grupos aparecem. */
  function ligacoes(ts) {
    var grupos = [];
    if (ts.length > 8) ts.forEach(function (t) { if (t.grupo && grupos.indexOf(t.grupo) < 0) grupos.push(t.grupo); });
    return ts.filter(function (t) { return !grupos.length || !t.grupo; }).map(ligacao).concat(grupos.map(function (g) {
      return [el('p', { class: 'grupo' }, g), ts.filter(function (t) { return t.grupo === g; }).map(ligacao)];
    }));
  }
  /* Páginas públicas por endereço: #/orcamento/<código>. Ficam na raiz do site, sem login. */
  var publicas = {};
  function publica(nome, abrir) { publicas[nome] = abrir; }
  function rotaPublica() { var p = endereco().replace(/^#\/?/, '').split('/'); return p.length === 2 && p[1] && Object.prototype.hasOwnProperty.call(publicas, p[0]) ? { abrir: publicas[p[0]], valor: p[1] } : null; }
  function linkPublico(caminho) { try { return new URL((document.documentElement.dataset.raiz || '') || './', document.baseURI.split('#')[0]).href.replace(/index\.html$/, '') + '#/' + caminho; } catch (e) { return 'https://endereco-do-site/#/' + caminho; } } // prévia sem endereço
  function verPublico(caminho) { if (CFG.enviar) mudarEndereco('#/' + caminho); else window.open(linkPublico(caminho), '_blank', 'noopener'); }
  function abrirPublica(p) {
    document.documentElement.dataset.pagina = 'publica';
    document.querySelectorAll('dialog[open]').forEach(function (d) { d.close(); });
    var app = document.getElementById('app'), corpo = el('main', { class: 'pagina-publica', id: 'conteudo', tabindex: '-1', 'data-visita': String(++visita) });
    app.className = ''; app.replaceChildren(por(document.createDocumentFragment(), [faixaDemo(), el('header', { class: 'publica-topo' }, marca()), corpo, el('footer', { class: 'publica-rodape' }, MARCA.nome + '. ', linkPrivacidade())]));
    scrollTo(0, 0); p.abrir(corpo, p.valor);
  }
  function aoMudarEndereco(ev) { var p = rotaPublica(); if (p) return abrirPublica(p); if (paginaAtual() === 'publica') return preso ? abrirPagina('painel') : location.reload(); navegar(ev); }

  var portalModulo = '', paginas = {}; // painel e, quando existe, o portal público
  function paginaAtual() { return document.documentElement.dataset.pagina || 'painel'; }
  function abrirPagina(nome) {
    document.documentElement.dataset.pagina = nome;
    mudarEndereco('', true);
    document.getElementById('app').replaceChildren();
    paginas[nome]();
  }
  function faixaDemo() {
    if (!CFG.enviar) return null;
    var outra = paginaAtual() === 'painel' ? 'portal' : 'painel';
    return el('div', { class: 'faixa-demo' }, 'Demonstração com dados fictícios. Tudo volta ao início ao recarregar a página. ',
      paginas[outra] && (outra === 'painel' || ativo(portalModulo)) ? el('button', { type: 'button', onclick: function () { abrirPagina(outra); } }, outra === 'painel' ? 'Ver o painel da equipe' : 'Ver como cliente') : null);
  }

  /* Menu do computador: aberto ou só com os ícones. A escolha fica no aparelho. */
  function menuRecolhido() { return document.documentElement.dataset.menu === 'recolhido'; }
  function lembrarMenu() { try { if (localStorage.getItem('khn.menu') === 'recolhido') document.documentElement.dataset.menu = 'recolhido'; } catch (e) { /* sem armazenamento: abre inteiro */ } }
  function montarMenu(dia, sis) {
    var texto = el('span', {}), dica = el('div', { class: 'menu-dica', 'aria-hidden': 'true', hidden: true });
    function nomear() { texto.textContent = menuRecolhido() ? 'Expandir menu' : 'Recolher menu'; }
    function esconder() { dica.hidden = true; }
    function mostrar(ev) {
      var alvo = ev.target.closest('a, .recolher');
      if (!alvo || !menuRecolhido()) return esconder();
      var r = alvo.getBoundingClientRect();
      dica.textContent = alvo.textContent; dica.style.top = r.top + r.height / 2 + 'px'; dica.style.left = r.right + 10 + 'px'; dica.hidden = false;
    }
    var botaoMenu = el('button', { type: 'button', class: 'recolher', onclick: function () {
      document.documentElement.dataset.menuAnima = ''; setTimeout(function () { delete document.documentElement.dataset.menuAnima; }, 250); // só anima no clique
      if (menuRecolhido()) delete document.documentElement.dataset.menu; else document.documentElement.dataset.menu = 'recolhido';
      try { if (menuRecolhido()) localStorage.setItem('khn.menu', 'recolhido'); else localStorage.removeItem('khn.menu'); } catch (e) { /* vale só nesta visita */ }
      nomear(); esconder();
    } }, icone('recolher'), texto);
    nomear();
    var nav = el('nav', { class: 'menu', 'aria-label': 'Menu principal' }, marca(), ligacoes(dia), el('div', { class: 'separa' }, sis.map(ligacao)), botaoMenu);
    nav.addEventListener('mouseover', mostrar); nav.addEventListener('mouseleave', esconder); nav.addEventListener('scroll', esconder);
    nav.addEventListener('focusin', function (ev) { if (ev.target.matches(':focus-visible')) mostrar(ev); }); nav.addEventListener('focusout', esconder);
    nav.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') esconder(); });
    nav.addEventListener('click', esconder);
    return [nav, dica];
  }

  function montarEstrutura() {
    lembrarMenu();
    var ts = permitidas(), dia = ts.filter(function (t) { return !t.sistema; }), sis = ts.filter(function (t) { return t.sistema; });
    // Até 5 posições no celular: se não couber tudo, a última abre o restante.
    var naBarra = ts.length <= 5 ? ts : dia.slice(0, 4), resto = ts.filter(function (t) { return naBarra.indexOf(t) < 0; });
    var app = document.getElementById('app'); app.className = 'com-menu';
    app.replaceChildren(por(document.createDocumentFragment(), [faixaDemo(), el('div', { class: 'estrutura' },
      montarMenu(dia, sis),
      el('main', { class: 'conteudo', id: 'conteudo', tabindex: '-1' }),
      el('nav', { class: 'barra', 'aria-label': 'Menu principal' }, naBarra.map(ligacao), resto.length ? el('button', { type: 'button', 'data-resto': resto.map(function (t) { return t.rota; }).join(' '), 'aria-haspopup': 'dialog', onclick: function () {
        var j = janela('Mais opções', el('nav', { class: 'mais', 'aria-label': 'Mais opções' }, ligacoes(resto)));
        marcarAtual(); j.elemento.addEventListener('click', function (ev) { if (ev.target.closest('a')) j.fechar(); });
      } }, icone('mais'), el('span', {}, 'Mais')) : null))]));
  }
  function marcarAtual() {
    var r = rotaAtual();
    document.querySelectorAll('[data-rota]').forEach(function (a) { if (a.dataset.rota === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.querySelectorAll('[data-resto]').forEach(function (b) { if (b.dataset.resto.split(' ').indexOf(r) >= 0) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  function navegar(ev) {
    if (paginaAtual() !== 'painel' || !usuario) return;
    var ts = permitidas(), t = ts.find(function (x) { return x.rota === rotaAtual(); });
    if (!t) { mudarEndereco('#/' + ts[0].rota, true); t = ts[0]; }
    document.querySelectorAll('dialog[open]:not(.entrar)').forEach(function (d) { d.close(); });
    document.querySelectorAll('.conferindo').forEach(function (s) { s.remove(); });
    var area = document.getElementById('conteudo');
    area.dataset.visita = String(++visita); area.replaceChildren();
    document.title = termo(t.titulo) + ' | ' + MARCA.nome;
    marcarAtual(); scrollTo(0, 0);
    if (ev) area.focus({ preventScroll: true });
    t.mostrar(area);
  }

  /* ---------- Telas da Base ---------- */
  var nomePerfil = function (p) { return { ADMIN: 'Administrador', OPERADOR: 'Operador' }[p] || p.charAt(0) + p.slice(1).toLowerCase(); };
  function recarregar() { navegar(); }

  function telaUsuarios(area) {
    var opcoes = null, tabela;
    function abrir(u) {
      editar({ titulo: u ? 'Editar usuário' : 'Novo usuário', rota: 'usuarios.salvar', acao: 'Salvar usuário', feito: 'Usuário salvo.', valores: opcoes.modulos.reduce(function (v, m) { v['m-' + m.nome] = u && u.permissoes[m.nome] || 'PERFIL'; return v; }, Object.assign({}, u || { ativo: true })), aoSalvar: function (r) { tabela.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 },
        { nome: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true, ajuda: info.login.tipo === 'google' ? 'O mesmo e-mail da conta Google da pessoa.' : 'O mesmo e-mail cadastrado no login.' },
        { nome: 'perfil', rotulo: 'Perfil', obrigatorio: true, opcoes: opcoes.perfis.map(function (p) { return { valor: p, rotulo: nomePerfil(p) }; }) },
        { nome: 'ativo', rotulo: 'Pode entrar no sistema', tipo: 'booleano' }, { nome: 'semInternet', rotulo: 'Pode usar sem internet', tipo: 'booleano', ajuda: 'O que a pessoa pode ver fica gravado no aparelho dela, por até 24 horas sem conexão.' }].concat(u && u.proprietario || !opcoes.modulos.length ? [] : [{ tipo: 'titulo', rotulo: 'Permissão em cada recurso', ajuda: 'Vale para quem não é administrador. Sem escolha, segue o perfil.' }], u && u.proprietario ? [] : opcoes.modulos.map(function (m) {
          return { nome: 'm-' + m.nome, rotulo: termo(m.titulo), meia: true, obrigatorio: true, opcoes: [{ valor: 'PERFIL', rotulo: m.restrito ? 'Sem acesso (padrão)' : 'Conforme o perfil' }].concat(m.restrito ? [] : [{ valor: 'NADA', rotulo: 'Sem acesso' }], [{ valor: 'VER', rotulo: 'Só ver' }, { valor: 'EDITAR', rotulo: 'Ver e alterar' }, { valor: 'TUDO', rotulo: 'Tudo, inclusive excluir e estornar' }]) };
        })), preparar: function (d) {
          var r = u ? { id: u.id } : {}; ['nome', 'email', 'perfil', 'ativo', 'semInternet'].forEach(function (k) { r[k] = d[k]; });
          if (!(u && u.proprietario)) { // o que foi dado em um recurso hoje desligado continua valendo quando ele voltar
            r.permissoes = Object.assign({}, u && u.permissoes);
            opcoes.modulos.forEach(function (m) { var v = d['m-' + m.nome]; if (v === 'PERFIL') delete r.permissoes[m.nome]; else r.permissoes[m.nome] = v; });
          }
          return r;
        } });
    }
    area.append(topo('Usuários', 'Quem pode entrar no sistema e o que cada pessoa pode fazer.', botao('Novo usuário', function () { if (opcoes) abrir(); }, 'principal')));
    tabela = registros(area, {
      buscar: function () { return Promise.all([api('usuarios.listar'), api('sistema.opcoes')]).then(function (r) { opcoes = r[1]; return r[0]; }); },
      ordenar: function (a, b) { return a.id < b.id ? -1 : 1; },
      lista: { nome: ['usuário', 'usuários'], buscar: true, aoAbrir: abrir, vazio: { titulo: 'Nenhum usuário', texto: '' }, colunas: [
        { rotulo: 'Nome', valor: function (u) { return u.nome; } }, { rotulo: 'E-mail', valor: function (u) { return u.email; } },
        { rotulo: 'Perfil', valor: function (u) { return u.proprietario ? 'Administrador (conta principal)' : u.suporte ? 'Administrador (suporte do sistema)' : nomePerfil(u.perfil); } },
        { rotulo: 'Acesso', valor: function (u) { return el('span', { class: 'etiqueta ' + (u.ativo ? 'certo' : 'erro') }, u.ativo ? 'Liberado' : 'Bloqueado'); } }] }
    });
  }

  function telaConfiguracoes(area) {
    var gravar = gravador('config.salvar');
    area.append(topo('Configurações'));
    carregar(area, function () { return api('sistema.opcoes'); }, function (o) {
      var valores = {}, campos = [], grupo = '', varios = o.configuracoes.some(function (c) { return c.grupo !== o.configuracoes[0].grupo; });
      o.configuracoes.forEach(function (c) {
        valores[c.chave] = c.valor;
        if (varios && c.grupo !== grupo) campos.push({ tipo: 'titulo', rotulo: termo(grupo = c.grupo) });
        campos.push({ nome: c.chave, rotulo: c.rotulo, tipo: c.tipo === 'texto' && (!c.limite || c.limite > 200) ? 'area' : c.tipo, limite: c.limite, obrigatorio: c.obrigatoria || ['inteiro', 'numero', 'hora'].indexOf(c.tipo) >= 0,
          ajuda: c.ajuda || (c.min !== null && c.max !== null ? 'De ' + c.min + ' a ' + c.max + '.' : ''), opcoes: c.opcoes && c.opcoes.map(function (x) { return { valor: x, rotulo: x }; }) });
      });
      return el('div', { class: 'quadro painel' }, formulario(campos, { valores: valores, acao: 'Salvar configurações', enviar: function (d) { return gravar(d).then(function () { aviso('Configurações salvas.'); }); } }));
    }, { memoria: false });
  }

  var ACOES = { INCLUIR: 'Incluiu', ALTERAR: 'Alterou', EXCLUIR: 'Excluiu', RESTAURAR: 'Restaurou', BACKUP: 'Fez backup', RESTAURAR_BACKUP: 'Restaurou backup', INSTALAR: 'Instalou', ROTINA: 'Rotina automática', VINCULAR_LOGIN: 'Primeiro acesso' };
  function telaHistorico(area) {
    function mostrarValor(v) { return v === '' || v === null || v === undefined ? 'vazio' : v === true ? 'sim' : v === false ? 'não' : typeof v === 'object' ? JSON.stringify(v) : String(v); }
    function detalhe(a) {
      var d = a.detalhes || {}, linhas = d.antes || d.depois
        ? Object.keys(d.depois || {}).filter(function (k) { return d.antes || (d.depois[k] !== '' && d.depois[k] !== null); }).map(function (k) { return [k, (d.antes ? mostrarValor(d.antes[k]) + ' passou para ' : '') + mostrarValor(d.depois[k])]; })
        : Object.keys(d).map(function (k) { return [k, mostrarValor(d[k])]; });
      janela((ACOES[a.acao] || a.acao) + ' em ' + formato.dataHora(a.quando), [el('p', { class: 'vago' }, a.usuario),
        linhas.length ? el('dl', { class: 'fichas' }, linhas.map(function (l) { return [el('dt', {}, l[0]), el('dd', {}, l[1])]; })) : el('p', {}, 'Sem detalhes.')]);
    }
    area.append(topo('Histórico', 'As últimas 200 ações registradas, da mais recente para a mais antiga.'));
    carregar(area, function () { return api('auditoria.listar'); }, function (r) {
      return lista({ itens: r, nome: ['registro', 'registros'], buscar: true, aoAbrir: detalhe, vazio: { titulo: 'Nada registrado ainda', texto: 'As ações feitas no sistema aparecem aqui.' }, colunas: [
        { rotulo: 'Ação', valor: function (a) { return (ACOES[a.acao] || a.acao) + (a.resultado === 'ok' ? '' : ' (falhou)'); } }, { rotulo: 'Onde', valor: function (a) { return nomeTabela(a.entidade); } },
        { rotulo: 'Registro', valor: function (a) { return a.idRegistro; } }, { rotulo: 'Quem', valor: function (a) { return a.usuario; } }, { rotulo: 'Quando', curto: true, valor: function (a) { return formato.dataHora(a.quando); } }] });
    });
  }

  function telaBackups(area) {
    var fazer = gravador('backups.executar'), restaurar = gravador('backups.restaurar');
    var quando = function (b) { return new Date(b.criadoEm).toLocaleString('pt-BR', { timeZone: MARCA.fuso, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às'); };
    var tipo = function (b) { return { DIARIO: 'Automático', MANUAL: 'Manual', SEGURANCA: 'Antes de restaurar' }[b.nome.split(' ')[0]] || b.nome; };
    function abrir(b) {
      var espera = janela('Backup de ' + quando(b), el('p', { role: 'status' }, 'Conferindo o conteúdo…'));
      gravador('backups.restaurar')({ id: b.id }).then(function (p) {
        espera.fechar();
        var j = janela('Backup de ' + quando(b), [el('p', {}, 'Restaurar troca os dados atuais pelos deste backup. O estado atual é salvo antes, e dá para voltar a ele.'),
          el('div', { class: 'quadro' }, el('table', {}, el('thead', {}, el('tr', {}, ['Dados', 'Agora', 'No backup'].map(function (t, n) { return el('th', { scope: 'col', class: n ? 'numero' : null }, t); }))),
            el('tbody', {}, p.tabelas.map(function (t) { return el('tr', {}, el('td', {}, nomeTabela(t.tabela)), el('td', { class: 'numero', 'data-rotulo': 'Agora' }, String(t.atual)), el('td', { class: 'numero', 'data-rotulo': 'No backup' }, String(t.backup))); })))),
          el('div', { class: 'acoes' }, botao('Cancelar', function () { j.fechar(); }), botao('Restaurar este backup', function (ev) {
            ocupar(ev.currentTarget, function () {
              return confirmar('Restaurar os dados?', 'Tudo o que foi feito depois de ' + quando(b) + ' sai do sistema. O estado atual fica guardado em um novo backup.', 'Restaurar', true).then(function (sim) {
                if (!sim) return;
                return restaurar({ id: b.id, confirmar: true }).then(function () { j.fechar(); aviso('Backup restaurado.'); recarregar(); }).catch(function (e) { aviso(e.message, true); });
              });
            });
          }, 'perigo'))]);
      }).catch(function (e) { espera.fechar(); aviso(e.message, true); });
    }
    area.append(topo('Backups', 'Uma cópia automática é feita todo dia, de madrugada. Os arquivos anexados não entram na cópia.', botao('Fazer backup agora', function (ev) {
      ocupar(ev.currentTarget, function () { return fazer({}).then(function (r) { aviso(r.aviso || 'Backup concluído.', !!r.aviso); recarregar(); }).catch(function (e) { aviso(e.message, true); }); });
    }, 'principal')));
    carregar(area, function () { return api('backups.listar'); }, function (r) {
      return lista({ itens: r, nome: ['backup', 'backups'], aoAbrir: abrir, vazio: { titulo: 'Nenhum backup ainda', texto: 'O primeiro é feito na próxima madrugada, ou agora pelo botão acima.' }, colunas: [
        { rotulo: 'Data', valor: quando }, { rotulo: 'Tipo', valor: tipo }, { rotulo: 'Tamanho', numero: true, valor: function (b) { return b.tamanho < 1048576 ? Math.max(1, Math.round(b.tamanho / 1024)) + ' KB' : (b.tamanho / 1048576).toFixed(1).replace('.', ',') + ' MB'; } }] });
    });
  }

  /** O que está ligado nesta empresa. Só o suporte altera; o administrador consulta. */
  function telaRecursos(area) {
    var salvar = gravador('modulos.salvar'), aplicar = gravador('ramos.aplicar');
    function mudou(m) { aviso(m); if (CFG.enviar) reabrir(); else setTimeout(function () { location.reload(); }, 900); }
    function frase(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' e ' + l[l.length - 1] : l[0]; }
    function escolherRamo(o) {
      var j = janela('Escolher o ramo', el('ul', { class: 'ramos' }, o.ramos.map(function (x) {
        return el('li', {}, el('div', {}, el('strong', {}, x.nome), el('p', { class: 'ajuda' }, x.descricao)), x.id === o.ramo ? el('span', { class: 'etiqueta certo' }, 'Em uso') : botao('Usar', function (ev) {
          ocupar(ev.currentTarget, function () {
            return aplicar({ ramo: x.id }).then(function (p) {
              var t = (p.liga.length ? 'Liga: ' + frase(p.liga) + '. ' : '') + (p.desliga.length ? 'Desliga: ' + frase(p.desliga) + '. Os dados deles ficam guardados. ' : '') + 'O que a empresa já configurou não muda.';
              return confirmar('Usar o ramo ' + x.nome + '?', t, 'Usar este ramo').then(function (sim) {
                if (sim) return aplicar({ ramo: x.id, confirmar: true }).then(function () { j.fechar(); mudou('Ramo aplicado.'); });
              });
            }).catch(function (e) { aviso(e.message, true); });
          });
        }));
      })));
    }
    area.append(topo('Recursos', 'O que está ligado neste sistema. Desligar esconde o recurso e mantém os dados.'));
    carregar(area, function () { return api('modulos.listar'); }, function (o) {
      var marcados = {}, ramo = o.ramos.find(function (x) { return x.id === o.ramo; });
      var itens = o.modulos.map(function (m) {
        var c = el('input', { type: 'checkbox', disabled: !o.podeAlterar }); c.checked = m.ativo; marcados[m.nome] = c;
        var precisa = m.exige.map(function (x) { return termo(o.modulos.find(function (y) { return y.nome === x; }).titulo); });
        return el('li', {}, el('label', { class: 'marcar' }, c, termo(m.titulo)), m.descricao ? el('p', { class: 'ajuda' }, m.descricao, precisa.length ? ' Usa: ' + frase(precisa) + '.' : null) : null);
      });
      var b = botao('Salvar recursos', function () {
        ocupar(b, function () { return salvar({ ativos: Object.keys(marcados).filter(function (k) { return marcados[k].checked; }) }).then(function () { mudou('Recursos atualizados.'); }).catch(function (e) { aviso(e.message, true); }); });
      }, 'principal');
      return el('div', { class: 'pilha' },
        o.ramos.length ? el('div', { class: 'quadro painel ramo-atual' }, el('div', {}, el('strong', {}, ramo ? ramo.nome : 'Nenhum ramo escolhido'), el('p', { class: 'ajuda' }, ramo ? ramo.descricao : 'O ramo liga o conjunto certo de recursos e ajusta as palavras da tela.')), o.podeAlterar ? botao(ramo ? 'Trocar o ramo' : 'Escolher o ramo', function () { escolherRamo(o); }) : null) : null,
        o.podeAlterar ? null : el('p', { class: 'recado alerta' }, 'Quem liga e desliga recursos é o suporte. ', MARCA.suporte.whatsapp ? el('a', { class: 'link', href: whatsapp(MARCA.suporte.whatsapp, 'Olá! Quero falar sobre os recursos do sistema ' + MARCA.nome + '.'), target: '_blank', rel: 'noopener' }, 'Falar com o suporte') : null),
        el('div', { class: 'quadro painel' }, el('ul', { class: 'recursos' }, itens), o.podeAlterar ? el('div', { class: 'acoes' }, b) : null));
    }, { memoria: false });
  }

  function telaConta(area) {
    var tema = 'auto'; try { tema = localStorage.getItem('khn.tema') || 'auto'; } catch (e) { /* sem armazenamento */ }
    var escolha = el('select', { class: 'entrada', id: 'tema', onchange: function (ev) {
      var v = ev.target.value; if (v === 'auto') document.documentElement.removeAttribute('data-tema'); else document.documentElement.setAttribute('data-tema', v);
      try { if (v === 'auto') localStorage.removeItem('khn.tema'); else localStorage.setItem('khn.tema', v); } catch (e) { /* vale só nesta visita */ }
    } }, [['auto', 'Igual ao do aparelho'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(function (o) { return el('option', { value: o[0] }, o[1]); }));
    escolha.value = tema;
    area.append(topo('Minha conta'), el('div', { class: 'quadro painel pilha' },
      el('dl', { class: 'fichas' }, el('dt', {}, 'Nome'), el('dd', {}, usuario.nome), el('dt', {}, 'E-mail'), el('dd', {}, usuario.email), el('dt', {}, 'Perfil'), el('dd', {}, nomePerfil(usuario.perfil))),
      el('div', { class: 'campo' }, el('label', { for: 'tema' }, 'Aparência'), escolha), KHN.aparelho ? KHN.aparelho.secao() : null,
      el('div', { class: 'acoes' }, el('span', { class: 'esquerda' }, linkPrivacidade()), botao('Sair', sessao.sair))));
  }

  var levam = [];
  /** O que o módulo leva para usar sem internet: listas(h) e, com elas em mãos, detalhes(h, ler) → [[rota, dados]]. */
  function levar(m, listas, detalhes) { levam.push({ modulo: m, listas: listas, detalhes: detalhes }); }
  function modulo(m) {
    Object.assign(TABELAS, m.tabelas); Object.assign(ACOES, m.acoes); // acoes: nome no histórico das ações próprias do módulo
    m.telas.forEach(function (t) {
      t.modulo = m.nome;
      if (telas.some(function (x) { return x.rota === t.rota; })) throw new Error('Tela repetida: ' + t.rota);
      if (t.primeira) telas.unshift(t); else telas.push(t); // a primeira tela é a que abre depois do login
    });
  }

  function iniciar() {
    modulo({ nome: 'base', telas: [
      { rota: 'usuarios', titulo: 'Usuários', icone: 'chave', perfis: ['ADMIN'], sistema: true, mostrar: telaUsuarios },
      { rota: 'recursos', titulo: 'Recursos', icone: 'recursos', perfis: ['ADMIN'], sistema: true, mostrar: telaRecursos },
      { rota: 'configuracoes', titulo: 'Configurações', icone: 'ajustes', perfis: ['ADMIN'], sistema: true, mostrar: telaConfiguracoes },
      { rota: 'historico', titulo: 'Histórico', icone: 'historico', perfis: ['ADMIN'], sistema: true, mostrar: telaHistorico },
      { rota: 'backups', titulo: 'Backups', icone: 'copia', perfis: ['ADMIN'], sistema: true, mostrar: telaBackups },
      { rota: 'conta', titulo: 'Minha conta', icone: 'pessoa', sistema: true, mostrar: telaConta },
      { rota: 'sobre', titulo: 'Sobre', icone: 'sobre', sistema: true, mostrar: function (area) { KHN.sobre(area); } }] });
    addEventListener('hashchange', aoMudarEndereco);
    document.querySelector('.pular').addEventListener('click', function (ev) { // sem mexer no endereço, que guarda a tela atual
      ev.preventDefault(); var c = document.getElementById('conteudo'); if (c) c.focus();
    });
    paginas.painel = partir;
    var p = rotaPublica(); if (p) abrirPublica(p); else paginas[paginaAtual()]();
  }
  /** Na demonstração não há o que recarregar: abre o painel de novo com o que mudou. */
  function reabrir() { lidas = {}; enviar({ acao: 'publico.info' }).then(resultado).then(function (i) { info = i; return api('sessao.obter'); }).then(function (u) { usuario = u; montarEstrutura(); navegar(); }); }
  function irPainel() { if (paginas.painel && CFG.enviar) abrirPagina('painel'); else location.replace('painel/'); }

  function partir() {
    var app = document.getElementById('app');
    app.className = '';
    // Quem já entrou não espera uma consulta para começar a outra. Se a adiantada falhar, segue o caminho normal, que sabe renovar o login.
    // A tela que vai abrir também pode adiantar a leitura dela.
    var tela = telas.find(function (t) { return t.rota === rotaAtual(); }) || telas[0];
    var passe = sessao.valida(), adiantada = passe ? enviar({ acao: 'sessao.obter', dados: {}, token: passe }).then(resultado).catch(function () { return null; }) : Promise.resolve(null);
    if (passe && tela && tela.adiantar) { var a = adiantadas[chaveDe(tela.adiantar, {})] = emSilencio(tela.adiantar, {}); a.catch(function () { /* a tela busca ao abrir */ }); }
    var ap = KHN.aparelho, inicial = enviar({ acao: 'publico.info' }).then(resultado); inicial.catch(function () { /* tratada abaixo */ });
    (ap ? ap.pronto : Promise.resolve()).then(function () { return ap && ap.podeAbrir() ? comPrazo(inicial, 8000) : inicial; }).then(function (i) {
      info = i;
      return sessao.existe() ? null : sessao.entrar();
    }).then(function () { return adiantada; }).then(function (u) { return u || api('sessao.obter'); }).then(function (u) {
      if (ap) return ap.conferirPessoa(u, info).then(function () { return u; });
      return u;
    }).then(function (u) {
      usuario = u; montarEstrutura(); navegar(); if (ap && ap.comecar()) return; // a carga completa já inclui o que as telas pedem
      setTimeout(function () { permitidas().forEach(function (t) { if (t.manter) t.manter(); }); }, 4000); // o que precisa funcionar sem internet
    }).catch(function (e) {
      if (!e.codigo) console.error(e);
      if (e.codigo === 'REDE' && ap && ap.podeAbrir()) return ap.abrir().then(function (m) { document.querySelectorAll('dialog.entrar').forEach(function (d) { d.remove(); }); info = m.info; usuario = m.usuario; montarEstrutura(); navegar(); ap.comecar(); });
      if (e.codigo === 'SEM_PERMISSAO' && ap) ap.esvaziar(true);
      if (e.codigo === 'REDE' && ap && ap.vencido()) { ap.esvaziar(); e.message = 'Passaram 24 horas sem conexão. Por segurança, os dados saíram deste aparelho. Conecte-se à internet para entrar.'; }
      app.replaceChildren(el('div', { class: 'estado', style: 'padding-top:25vh' }, el('h1', {}, e.codigo === 'SEM_PERMISSAO' ? 'Acesso não liberado' : 'Não foi possível abrir o sistema'), el('p', {}, e.codigo ? e.message : 'Recarregue a página para tentar de novo.'),
        e.codigo === 'SEM_PERMISSAO' ? botao('Entrar com outra conta', sessao.sair, 'principal') : botao('Tentar novamente', function () { app.replaceChildren(el('p', { class: 'partida', role: 'status' }, 'Abrindo…')); partir(); }, 'principal')));
    });
  }
  var trechos = {};
  function parte(lugar, fn, m) { (trechos[lugar] = trechos[lugar] || []).push({ fn: fn, modulo: m }); }
  function partes(lugar) { var a = Array.prototype.slice.call(arguments, 1); return (trechos[lugar] || []).filter(function (t) { return ativo(t.modulo); }).map(function (t) { return t.fn.apply(null, a); }).filter(Boolean); }
  document.addEventListener('DOMContentLoaded', iniciar);

  return { endereco: endereco, mudarEndereco: mudarEndereco, publica: publica, linkPublico: linkPublico, verPublico: verPublico, campoArquivo: campoArquivo, lerArquivo: lerArquivo, hoje: hoje, numero: numero, lerNumero: lerNumero, whatsapp: whatsapp, baixar: baixar, detalhe: detalhe, executar: executar, pedirMotivo: pedirMotivo, fichas: fichas, etiqueta: etiqueta, el: el, icone: icone, botao: botao, ocupar: ocupar, formato: formato, api: api, gravador: gravador, aviso: aviso, janela: janela, confirmar: confirmar,
    formulario: formulario, editar: editar, lista: lista, registros: registros, topo: topo, carregar: carregar, levar: levar, manter: manter, manterVarias: manterVarias, recarregar: recarregar, modulo: modulo, ativo: ativo, pode: pode, ajuste: ajuste, termo: termo, irPainel: irPainel, parte: parte, partes: partes, marca: marca, botaoIcone: botaoIcone, linkPrivacidade: linkPrivacidade, faixaDemo: faixaDemo, nomeTabela: nomeTabela,
    interno: { ao: ao, levam: levam, sessao: sessao, enviar: enviar, resultado: resultado, falha: falha, comPrazo: comPrazo, chaveDe: chaveDe, escritas: function () { return escritas; }, lidas: function () { return lidas; }, trocarLidas: function (l) { lidas = l; },
      modulosDoAparelho: function () { return info; }, demonstracao: !!CFG.enviar }, // só para semrede.js
    portal: function (abrir, m) { paginas.portal = abrir; portalModulo = m; }, paginaAtual: paginaAtual, usuario: function () { return usuario; }, info: function () { return info; } };
})();
;
/* codigos.js */
/* codigos.js — QR Code, código de barras, leitura pela câmera e impressão. Sem biblioteca externa. */
(function () {
  'use strict';
  var K = KHN, el = K.el;

  /* ---------- QR Code (modo byte, correção M, versões 1 a 40; ISO/IEC 18004) ---------- */
  var ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  var BLOCOS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  function brutos(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; }
  function capacidade(v) { return Math.floor(brutos(v) / 8) - ECC[v] * BLOCOS[v]; }
  function vezes(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function correcao(dados, grau) {
    var g = [], raiz = 1, i, r; for (i = 0; i < grau; i++) g.push(i === grau - 1 ? 1 : 0);
    for (i = 0; i < grau; i++) { for (var j = 0; j < grau; j++) { g[j] = vezes(g[j], raiz); if (j + 1 < grau) g[j] ^= g[j + 1]; } raiz = vezes(raiz, 2); }
    r = g.map(function () { return 0; });
    dados.forEach(function (b) { var f = b ^ r.shift(); r.push(0); g.forEach(function (c, n) { r[n] ^= vezes(c, f); }); });
    return r;
  }
  function qrMatriz(texto) {
    var bytes = Array.from(new TextEncoder().encode(texto)), v = 1, i, x, y;
    while (v <= 40 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > capacidade(v) * 8) v++;
    if (v > 40) throw new Error('Texto longo demais para um QR Code.');
    var bits = []; function por(n, q) { for (var k = q - 1; k >= 0; k--) bits.push((n >>> k) & 1); }
    por(4, 4); por(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { por(b, 8); });
    var total = capacidade(v) * 8; por(0, Math.min(4, total - bits.length)); por(0, (8 - bits.length % 8) % 8);
    for (var p = 0xEC; bits.length < total; p ^= 0xEC ^ 0x11) por(p, 8);
    var dados = []; for (i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // Blocos com correção, depois intercalados.
    var nb = BLOCOS[v], ne = ECC[v], tudo = Math.floor(brutos(v) / 8), curtos = nb - tudo % nb, tam = Math.floor(tudo / nb), bl = [], pos = 0, saida = [];
    for (i = 0; i < nb; i++) { var d = dados.slice(pos, pos + tam - ne + (i < curtos ? 0 : 1)); pos += d.length; var c = correcao(d, ne); if (i < curtos) d.push(-1); bl.push(d.concat(c)); }
    for (i = 0; i < bl[0].length; i++) bl.forEach(function (b) { if (b[i] >= 0) saida.push(b[i]); });
    // Desenho
    var n = v * 4 + 17, m = [], fixo = [];
    for (y = 0; y < n; y++) { m.push(new Array(n).fill(false)); fixo.push(new Array(n).fill(false)); }
    function f(px, py, cor) { m[py][px] = !!cor; fixo[py][px] = true; }
    for (i = 0; i < n; i++) { f(6, i, i % 2 === 0); f(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (o) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var q = Math.max(Math.abs(dx), Math.abs(dy)), a = o[0] + dx, b = o[1] + dy; if (a >= 0 && a < n && b >= 0 && b < n) f(a, b, q !== 2 && q !== 4); } });
    var al = [6]; if (v === 1) al = []; else { var na = Math.floor(v / 7) + 2, passo = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2; for (var s = n - 7; al.length < na; s -= passo) al.splice(1, 0, s); }
    al.forEach(function (a, ia) { al.forEach(function (b, ib) { if ((ia === 0 && ib === 0) || (ia === 0 && ib === al.length - 1) || (ia === al.length - 1 && ib === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) f(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    function formato(mascara) {
      var r = mascara, k; for (k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var b = (mascara << 10 | r) ^ 0x5412, bit = function (z) { return (b >>> z) & 1; };
      for (k = 0; k <= 5; k++) f(8, k, bit(k)); f(8, 7, bit(6)); f(8, 8, bit(7)); f(7, 8, bit(8)); for (k = 9; k < 15; k++) f(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) f(n - 1 - k, 8, bit(k)); for (k = 8; k < 15; k++) f(8, n - 15 + k, bit(k)); f(8, n - 8, 1);
    }
    formato(0);
    if (v >= 7) { var w = v; for (i = 0; i < 12; i++) w = (w << 1) ^ ((w >>> 11) * 0x1F25); w = v << 12 | w; for (i = 0; i < 18; i++) { var cor = (w >>> i) & 1, a1 = n - 11 + i % 3, b1 = Math.floor(i / 3); f(a1, b1, cor); f(b1, a1, cor); } }
    i = 0;
    for (var dir = n - 1; dir >= 1; dir -= 2) { if (dir === 6) dir = 5; for (var vert = 0; vert < n; vert++) for (var j = 0; j < 2; j++) { x = dir - j; y = ((dir + 1) & 2) === 0 ? n - 1 - vert : vert; if (!fixo[y][x] && i < saida.length * 8) { m[y][x] = !!((saida[i >>> 3] >>> (7 - (i & 7))) & 1); i++; } } }
    var MASC = [function (a, b) { return (a + b) % 2; }, function (a, b) { return b % 2; }, function (a) { return a % 3; }, function (a, b) { return (a + b) % 3; }, function (a, b) { return (Math.floor(a / 3) + Math.floor(b / 2)) % 2; }, function (a, b) { return a * b % 2 + a * b % 3; }, function (a, b) { return (a * b % 2 + a * b % 3) % 2; }, function (a, b) { return ((a + b) % 2 + a * b % 3) % 2; }];
    function mascarar(k) { for (var b = 0; b < n; b++) for (var a = 0; a < n; a++) if (!fixo[b][a] && MASC[k](a, b) === 0) m[b][a] = !m[b][a]; }
    function pena() {
      var r = 0, escuros = 0, a, b;
      for (var t = 0; t < 2; t++) for (b = 0; b < n; b++) {
        var corrida = 0, ant = null, linha = '';
        for (a = 0; a < n; a++) { var c2 = t ? m[a][b] : m[b][a]; linha += c2 ? 1 : 0; if (c2 === ant) { corrida++; if (corrida === 5) r += 3; else if (corrida > 5) r++; } else { ant = c2; corrida = 1; } }
        r += 40 * ((linha.match(/(?=10111010000)/g) || []).length + (linha.match(/(?=00001011101)/g) || []).length);
      }
      for (b = 0; b < n; b++) for (a = 0; a < n; a++) { if (m[b][a]) escuros++; if (a < n - 1 && b < n - 1 && m[b][a] === m[b][a + 1] && m[b][a] === m[b + 1][a] && m[b][a] === m[b + 1][a + 1]) r += 3; }
      return r + Math.floor(Math.abs(escuros * 20 - n * n * 10) / (n * n)) * 10;
    }
    var melhor = 0, menor = Infinity;
    for (i = 0; i < 8; i++) { mascarar(i); formato(i); var z = pena(); if (z < menor) { menor = z; melhor = i; } mascarar(i); }
    mascarar(melhor); formato(melhor);
    return m;
  }
  /** Elemento SVG com margem branca. Também funciona em qualquer tema: fundo sempre branco. */
  function svg(largura, altura, d, rotulo, extra) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), f = document.createElementNS(NS, 'rect'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 ' + largura + ' ' + altura); s.setAttribute('role', 'img'); s.setAttribute('aria-label', rotulo); s.setAttribute('shape-rendering', 'crispEdges'); if (extra) s.setAttribute('preserveAspectRatio', extra);
    f.setAttribute('width', largura); f.setAttribute('height', altura); f.setAttribute('fill', '#fff'); p.setAttribute('d', d); p.setAttribute('fill', '#000'); s.append(f, p); return s;
  }
  function qr(texto, rotulo) {
    var m = qrMatriz(texto), d = '';
    m.forEach(function (l, y) { l.forEach(function (c, x) { if (c) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }); });
    return svg(m.length + 8, m.length + 8, d, rotulo || 'QR Code');
  }

  /* ---------- Código de barras: EAN-13 quando o número é válido, senão Code 128 ---------- */
  var C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
  function eanValido(s) { if (!/^\d{13}$/.test(s)) return false; var t = 0; for (var i = 0; i < 12; i++) t += +s[i] * (i % 2 ? 3 : 1); return (10 - t % 10) % 10 === +s[12]; }
  function barrasModulos(s) {
    if (eanValido(s)) {
      var L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][+s[0]];
      var inv = function (x) { return x.replace(/./g, function (b) { return b === '1' ? '0' : '1'; }); }, r = '101', i;
      for (i = 1; i < 7; i++) r += P[i - 1] === 'L' ? L[+s[i]] : inv(L[+s[i]]).split('').reverse().join('');
      r += '01010'; for (i = 7; i < 13; i++) r += inv(L[+s[i]]);
      return r + '101';
    }
    if (!/^[\x20-\x7e]{1,40}$/.test(s)) throw new Error('Código com letra acentuada ou longo demais para código de barras.');
    var v = /^(\d\d){2,}$/.test(s) ? [105].concat(s.match(/\d\d/g).map(Number)) : [104].concat(s.split('').map(function (c) { return c.charCodeAt(0) - 32; }));
    v.push(v.reduce(function (t, x, n) { return t + x * (n || 1); }, 0) % 103, 106);
    return v.map(function (x) { return C128[x].split('').map(function (l, n) { return (n % 2 ? '0' : '1').repeat(+l); }).join(''); }).join('');
  }
  function barras(texto) {
    var b = barrasModulos(texto), d = '', m = 10;
    for (var i = 0; i < b.length; i++) if (b[i] === '1') d += 'M' + (i + m) + ' 0h1v40h-1z';
    return svg(b.length + 2 * m, 40, d, 'Código de barras ' + texto, 'none');
  }

  /* ---------- Leitura pela câmera, onde o navegador oferece ---------- */
  function podeLer() { return 'BarcodeDetector' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  /** Abre a câmera e chama aoLer(texto) a cada código novo, até fechar a janela. */
  function lerCamera(titulo, aoLer) {
    var video = el('video', { playsinline: true, muted: true, style: 'width:100%;border-radius:.625rem;background:#000' }), recado = el('p', { role: 'status', class: 'vago' }, 'Aponte a câmera para o código.'), parado = false, fluxo = null, ultimo = '', quando = 0;
    K.janela(titulo, [video, recado], { aoFechar: function () { parado = true; if (fluxo) fluxo.getTracks().forEach(function (t) { t.stop(); }); } });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (f) {
      fluxo = f; if (parado) return f.getTracks().forEach(function (t) { t.stop(); });
      video.srcObject = f; video.play(); var leitor = new window.BarcodeDetector();
      (function ciclo() {
        if (parado) return;
        leitor.detect(video).then(function (r) { if (r[0] && (r[0].rawValue !== ultimo || Date.now() - quando > 3000)) { ultimo = r[0].rawValue; quando = Date.now(); return Promise.resolve(aoLer(ultimo)).then(function (m) { if (m) recado.textContent = m; }); } }).catch(function () { /* quadro ainda não disponível */ }).then(function () { setTimeout(ciclo, 200); });
      })();
    }).catch(function () { recado.textContent = 'Não foi possível abrir a câmera. Confira a permissão do navegador.'; });
  }

  /* ---------- Impressão de um trecho ---------- */
  /** margem: '0' para folhas de etiqueta. tamanho: 'A4', '80mm auto'… */
  function imprimir(conteudo, tamanho, margem) {
    var folha = el('div', { class: 'impressao' }, conteudo), estilo = el('style', {}, '@page { size: ' + (tamanho || 'A4') + '; margin: ' + (margem || '12mm') + '; }');
    document.head.append(estilo); document.body.append(folha); document.documentElement.classList.add('imprimindo');
    function limpar() { removeEventListener('afterprint', limpar); folha.remove(); estilo.remove(); document.documentElement.classList.remove('imprimindo'); }
    addEventListener('afterprint', limpar); setTimeout(function () { print(); }, 60);
  }
  function copiar(texto) {
    var feito = function () { K.aviso('Copiado.'); }, manual = function () { var j = K.janela('Copiar', [el('p', {}, 'Selecione e copie:'), el('textarea', { class: 'entrada', readonly: true, value: texto })]); j.elemento.querySelector('textarea').select(); };
    if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(texto).then(feito, manual); else manual();
  }

  Object.assign(K, { qr: qr, barras: barras, barrasModulos: barrasModulos, podeLer: podeLer, lerCamera: lerCamera, imprimir: imprimir, copiar: copiar });
})();
;
/* campo.js */
/* campo.js — KHN Base. Trabalho fora do escritório: gravações que esperam a internet, foto reduzida e assinatura na tela. */
(function () {
  'use strict';
  var K = KHN, el = K.el, filas = {};

  /**
   * Fila de gravações. Guarda no aparelho, envia na ordem e, sem internet, tenta de novo sozinha. Cada envio tem identificador: não duplica.
   * por(rota, dados, { junta, unir(antes, novo), aoEnviar(resposta) }): com junta, o que ainda não saiu com a mesma chave é unido em um envio só.
   * novo: identificador provisório de um registro que ainda não existe no servidor; quem depende dele espera, e troca pelo definitivo depois.
   * ouvir(fn) avisa a cada mudança e devolve como parar. pendentes() → { faltam, erros: [{ id, erro }] }. enviar() → Promise.
   */
  K.fila = function (nome) {
    if (filas[nome]) return filas[nome];
    var CHAVE = 'khn.fila.' + MARCA.id + '.' + nome, memoria = null, cabe = true, enviando = null, parada = false, saindo = '', espera = null, ouvintes = [], retornos = {};
    function ler() { if (memoria) return memoria; try { memoria = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) { memoria = null; } if (!memoria) memoria = K.aparelho && K.aparelho.sobra(CHAVE) || []; return memoria; }
    function guardar(l) {
      memoria = l;
      var texto = l.length ? JSON.stringify(l) : '';
      try { if (texto) localStorage.setItem(CHAVE, texto); else localStorage.removeItem(CHAVE); cabe = true; if (K.aparelho) K.aparelho.guardarSobra(CHAVE, null); } catch (e) { // muitas fotos: o espaço comum acabou e a fila vai para o banco do aparelho
        cabe = false; try { localStorage.removeItem(CHAVE); } catch (e2) { /* segue */ }
        if (K.aparelho) K.aparelho.guardarSobra(CHAVE, l).then(function (sim) { cabe = sim; avisar(); });
      }
      avisar();
    }
    function avisar() { ouvintes.forEach(function (fn) { fn(); }); if (K.aparelho) K.aparelho.mudou(); }
    function eu() { return (K.usuario() || {}).email || ''; }
    function minhas() { return ler().filter(function (x) { return x.de === eu(); }); } // aparelho dividido: cada um envia só o seu
    function tirar(id) { guardar(ler().filter(function (x) { return x.id !== id; })); delete retornos[id]; }
    /** Usa um registro provisório cuja criação ainda não subiu? */
    function esperaOutro(y) { var t = JSON.stringify(y.dados); return /NOVO-/.test(t) && minhas().some(function (o) { return o.novo && o.id !== y.id && t.indexOf(o.novo) >= 0; }); }
    function agendar(ms) { clearTimeout(espera); espera = setTimeout(f.enviar, ms); }
    var f = {
      por: function (rota, dados, op) {
        op = op || {};
        var l = ler().slice(), i = op.junta ? l.findIndex(function (x) { return x.junta === op.junta && x.de === eu() && x.id !== saindo && !x.erro; }) : -1, id = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2, 12);
        if (i >= 0) { l[i] = { id: id, de: eu(), rota: rota, dados: op.unir ? op.unir(l[i].dados, dados) : dados, junta: op.junta }; } else l.push({ id: id, de: eu(), rota: rota, dados: dados, junta: op.junta || '' });
        if (op.aoEnviar) retornos[id] = op.aoEnviar;
        if (op.campos) l.forEach(function (x) { if (x.id === id) Object.assign(x, op.campos, op.campos.id ? {} : { id: id }); });
        guardar(l); agendar(op.junta ? 900 : 0);
      },
      pendentes: function () { var m = minhas(); return { faltam: m.filter(function (x) { return !x.erro; }).length, erros: m.filter(function (x) { return x.erro; }), soNaMemoria: !cabe, parada: parada || navigator.onLine === false }; },
      todos: function () { return minhas(); },
      saindo: function () { return saindo; },
      mudar: function (id, campos) { guardar(ler().map(function (x) { return x.id === id ? Object.assign({}, x, campos) : x; })); agendar(0); },
      itens: function () { return minhas().filter(function (x) { return !x.erro; }); },
      descartar: tirar,
      ouvir: function (fn) { ouvintes.push(fn); return function () { ouvintes = ouvintes.filter(function (x) { return x !== fn; }); }; },
      enviar: function () {
        if (enviando) return enviando;
        if (K.aparelho && K.aparelho.semLogin()) { parada = true; avisar(); return Promise.resolve(); } // aberto sem internet: sobe depois de entrar
        clearTimeout(espera);
        function proxima() {
          var x = eu() && minhas().find(function (y) { return !y.erro && !esperaOutro(y); });
          if (!x) return Promise.resolve();
          saindo = x.id;
          return K.api(x.rota, x.dados, x.id, x.extra).then(function (r) { parada = false; if (x.novo && r && r.id && K.aparelho) K.aparelho.nasceu(x.novo, r.id); var fn = retornos[x.id]; tirar(x.id); if (fn) fn(r); return proxima(); }, function (e) {
            if (['REDE', 'LOGIN', 'OCUPADO', 'INTERNO', 'INDISPONIVEL'].indexOf(e.codigo) >= 0 || /processado/.test(e.message)) { parada = true; if (e.codigo === 'REDE') guardar(ler().map(function (y) { return y.id === x.id ? Object.assign({}, y, { tentado: true }) : y; })); avisar(); agendar(15000); return; }
            guardar(ler().map(function (y) { return y.id === x.id ? Object.assign({}, y, { erro: e.message, versao: !!(e.detalhes && e.detalhes.versao) }) : y; })); return proxima();
          });
        }
        enviando = proxima().then(function () { saindo = ''; enviando = null; avisar(); });
        return enviando;
      }
    };
    addEventListener('online', function () { f.enviar(); });
    addEventListener('beforeunload', function (ev) { if (!cabe && minhas().length) ev.preventDefault(); });
    filas[nome] = f; if (K.aparelho) K.aparelho.pronto.then(function () { if (!(memoria || []).length) { memoria = null; avisar(); } }); return f;
  };

  /** Filas em uso nesta página. */
  K.filas = function () { return Object.keys(filas).map(function (n) { return filas[n]; }); };

  /** Faixa que diz se tudo já foi enviado. */
  K.faixaFila = function (fila) {
    var faixa = el('div', { role: 'status' });
    function ver() {
      if (!faixa.isConnected && faixa.dataset.vista) return parar();
      var p = fila.pendentes(); faixa.dataset.vista = '1';
      faixa.replaceChildren.apply(faixa, [p.faltam && !p.parada && !p.soNaMemoria ? el('p', { class: 'recado neutro' }, 'Enviando…') : p.faltam ? el('p', { class: 'recado alerta' }, (p.faltam === 1 ? '1 registro ainda não enviado. ' : p.faltam + ' registros ainda não enviados. ') + (p.soNaMemoria ? 'Não feche esta tela até a internet voltar.' : 'Vai sozinho quando houver internet.')) : null].concat(p.erros.map(function (x) {
        return el('p', { class: 'recado' }, 'Não foi aceito: ' + x.erro + ' ', K.botao('Entendi', function () { fila.descartar(x.id); }, 'liso'));
      })).filter(Boolean));
    }
    var parar = fila.ouvir(ver); ver(); delete faixa.dataset.vista; setTimeout(function () { faixa.dataset.vista = '1'; });
    return faixa;
  };

  /** Foto da câmera ou da galeria, reduzida. lado: maior lado em pixels; quadrada: corta no centro; maximo: tamanho do texto. → 'data:image/jpeg;base64,…' */
  K.reduzirFoto = function (arquivo, op) {
    op = op || {};
    return new Promise(function (sim, nao) {
      function falha() { var e = new Error('Foto: envie uma imagem JPG ou PNG.'); e.codigo = 'VALIDACAO'; nao(e); }
      if (!/^image\//.test(arquivo.type)) return falha();
      var l = new FileReader(); l.onerror = falha;
      l.onload = function () {
        var i = new Image(); i.onerror = falha;
        i.onload = function () {
          var lado = op.lado || 1280, c = document.createElement('canvas'), e, x;
          if (op.quadrada) { c.width = c.height = lado; e = Math.max(lado / i.width, lado / i.height); } else { e = Math.min(1, lado / Math.max(i.width, i.height)); c.width = Math.round(i.width * e); c.height = Math.round(i.height * e); }
          x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, (c.width - i.width * e) / 2, (c.height - i.height * e) / 2, i.width * e, i.height * e);
          var q = 0.8, r; do { r = c.toDataURL('image/jpeg', q); q -= 0.1; } while (r.length > (op.maximo || 420000) && q > 0.25);
          sim(r);
        };
        i.src = l.result;
      };
      l.readAsDataURL(arquivo);
    });
  };

  /** Botão que abre a câmera ou a galeria e devolve a foto já reduzida. */
  K.botaoFoto = function (texto, aoTirar, op) {
    var e = el('input', { type: 'file', accept: 'image/*', class: 'so-leitor', tabindex: '-1', 'aria-hidden': 'true' });
    e.addEventListener('change', function () { var a = e.files[0]; e.value = ''; if (a) K.reduzirFoto(a, op).then(aoTirar).catch(function (x) { K.aviso(x.message, true); }); });
    return el('span', { class: 'botao-foto' }, e, K.botao(texto, function () { e.click(); }, op && op.classe));
  };

  /**
   * Miniaturas. lista: [{ id, ref, local (dataURL de foto que ainda não subiu) }]. op: { imagem(id) → Promise({ tipo, base64 }), tirar(ref), auto: carrega sem clicar, nome }.
   */
  K.fotos = function (lista, op) {
    var guardadas = K.fotos.guardadas = K.fotos.guardadas || {}, vez = Promise.resolve();
    return el('div', { class: 'fotos' }, lista.map(function (f, n) {
      var nome = (op.nome || 'Foto') + ' ' + (n + 1), corpo = el('div', { class: 'foto' });
      function mostrar(src) { var b = el('button', { type: 'button', 'aria-label': 'Ampliar ' + nome.toLowerCase(), onclick: function () { K.janela(nome, el('img', { src: src, alt: nome, class: 'foto-grande' }), { larga: true }); } }, el('img', { src: src, alt: nome })); corpo.replaceChildren(b); if (op.tirar) corpo.append(tirar()); }
      function tirar() { return el('button', { type: 'button', class: 'tirar', 'aria-label': 'Tirar ' + nome.toLowerCase(), onclick: function () { op.tirar(f.ref); } }, K.icone('fechar')); }
      function buscar() { return op.imagem(f.id).then(function (a) { mostrar(guardadas[f.id] = 'data:' + a.tipo + ';base64,' + a.base64); }).catch(function (e) { K.aviso(e.message, true); }); }
      var src = f.local || guardadas[f.id];
      if (src) mostrar(src); else { var v = el('button', { type: 'button', onclick: function () { v.disabled = true; buscar().then(function () { v.disabled = false; }); } }, 'Ver ' + nome.toLowerCase()); corpo.append(v); if (op.tirar) corpo.append(tirar()); if (op.auto) vez = vez.then(buscar); }
      return corpo;
    }));
  };

  /** Assinatura com o dedo ou o mouse. aoSalvar(dataURL png) */
  K.assinar = function (titulo, aoSalvar) {
    var c = el('canvas', { class: 'assinatura', width: 900, height: 360, role: 'img', 'aria-label': 'Área para assinar com o dedo ou o mouse' }), x = c.getContext('2d'), riscou = false, desenhando = false;
    function limpar() { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#111'; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; riscou = false; }
    function ponto(ev) { var r = c.getBoundingClientRect(); return [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height]; }
    c.addEventListener('pointerdown', function (ev) { desenhando = true; c.setPointerCapture(ev.pointerId); var p = ponto(ev); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + 0.1, p[1]); x.stroke(); });
    c.addEventListener('pointermove', function (ev) { if (!desenhando) return; var p = ponto(ev); x.lineTo(p[0], p[1]); x.stroke(); riscou = true; });
    ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function () { desenhando = false; }); });
    limpar();
    var j = K.janela(titulo, [c, el('div', { class: 'acoes' }, K.botao('Limpar', limpar), K.botao('Usar assinatura', function () { if (!riscou) return K.aviso('Assine dentro do quadro.', true); j.fechar(); aoSalvar(c.toDataURL('image/png')); }, 'principal'))]);
  };

  K.momento = function () { return new Date().toLocaleString('sv-SE', { timeZone: MARCA.fuso }).replace(' ', 'T'); };
})();
;
/* semrede.js */
/* semrede.js — KHN Base. Uso sem internet neste aparelho: leva as consultas da pessoa, abre do zero e guarda cadastros simples até a rede voltar. */
(function () {
  'use strict';
  /**
   * - Só para quem tem a liberação no cadastro de usuário, e só depois de a pessoa preparar o aparelho.
   * - Passadas 24 horas sem falar com o servidor, os dados saem do aparelho. Sair do sistema também apaga.
   * - Gravam sem internet: o que os módulos declaram em K.guardaSemRede, vendas e trabalho em campo. O resto só consulta.
   */
  var K = KHN, I = K.interno, ao = I.ao, el = K.el, HORA = 3600000, PRAZO = 24 * HORA, BANCO = 'khn.' + MARCA.id, AGORA_NAO = 'khn.semrede.nao.' + MARCA.id;
  var banco = null, meta = {}, sobras = {}, andamento = null, progresso = null, falhaCarga = '', contas = [], avisados = [], abertoSemRede = false, sincronia = null, regras = {}, NOVO = /^NOVO-/;

  /* ---------- Banco do aparelho ---------- */
  function abrirBanco() {
    return new Promise(function (sim, nao) {
      if (!window.indexedDB || I.demonstracao) return nao(new Error('sem banco'));
      var p = indexedDB.open(BANCO, 1);
      p.onupgradeneeded = function () { p.result.createObjectStore('leituras'); p.result.createObjectStore('meta'); };
      p.onsuccess = function () { banco = p.result; banco.onversionchange = function () { banco.close(); }; sim(); };
      p.onerror = p.onblocked = function () { nao(p.error || new Error('banco ocupado')); };
    });
  }
  /** fn(depósito) faz os pedidos; devolve o resultado do último, depois de tudo gravado. */
  function operar(nome, modo, fn) {
    return new Promise(function (sim, nao) {
      if (!banco) return nao(new Error('sem banco'));
      var t = banco.transaction(nome, modo), r = fn(t.objectStore(nome));
      t.oncomplete = function () { sim(r && r.result); }; t.onerror = t.onabort = function () { nao(t.error || new Error('banco')); };
    });
  }
  function quieto() { /* o aparelho pode estar sem espaço: o sistema continua com internet */ }
  function gravarMeta() { return operar('meta', 'readwrite', function (d) { return d.put(meta, 'meta'); }).catch(quieto); }
  var pronto = I.comPrazo(abrirBanco().then(function () {
    return operar('meta', 'readonly', function (d) { return d.get('meta'); });
  }).then(function (m) { meta = m || {}; return Promise.all(['chaves', 'valores'].map(function (q) { return operar('meta', 'readonly', function (d) { return q === 'chaves' ? d.getAllKeys() : d.getAll(); }); })); })
    .then(function (r) { r[0].forEach(function (k, i) { if (/^fila:/.test(k)) sobras[k.slice(5)] = r[1][i]; }); }), 3000).catch(function () { banco = null; });

  function minha() { var u = K.usuario(); return !u || u.email === meta.email; }
  function ligado() { return !!banco && !!meta.ligado && minha(); }
  function vencido() { return !!meta.ligado && !(Date.now() - meta.contato < PRAZO && Date.now() > meta.contato - HORA); } // relógio atrasado de propósito também vence
  function podeAbrir() { return !!banco && !!meta.ligado && !!meta.info && !!meta.usuario && !vencido(); }
  function semLogin() { return abertoSemRede && !I.sessao.valida(); }
  ao.semLogin = semLogin;

  /* ---------- O que já está guardado ---------- */
  function carregarLidas() {
    var r = {};
    return Promise.all([operar('leituras', 'readonly', function (d) { return d.getAllKeys(); }), operar('leituras', 'readonly', function (d) { return d.getAll(); })]).then(function (x) {
      x[0].forEach(function (k, i) { r[k] = Object.assign({}, x[1][i], { velha: true, levar: true, vista: false }); });
      var atuais = I.lidas(); Object.keys(atuais).forEach(function (k) { if (r[k]) { atuais[k].levar = true; atuais[k].h = atuais[k].h || ''; } r[k] = atuais[k]; });
      I.trocarLidas(r);
    });
  }
  function guardarLidas(ks) {
    if (!ks.length || !ligado()) return Promise.resolve();
    return operar('leituras', 'readwrite', function (d) { ks.forEach(function (k) { var m = I.lidas()[k]; if (m) d.put({ texto: m.texto, tabelas: m.tabelas, quando: m.quando, dia: m.dia, h: m.h || '' }, k); else d.delete(k); }); }).catch(function () { falhaCarga = 'O aparelho está sem espaço para guardar tudo.'; });
  }
  ao.lembrou = function (k) { if (ligado() && I.lidas()[k].levar) guardarLidas([k]); };
  ao.limite = function () { return ligado() ? 8e7 : 0; };
  ao.contato = function () { if (!ligado()) return; var antes = meta.contato; meta.contato = Date.now(); if (meta.contato - antes > 60000 || meta.contato < antes) gravarMeta(); };
  ao.gravou = function () { if (ligado()) agendar(30000); };
  ao.reserva = function () {
    if (!meta.ligado || !minha() || !vencido()) return;
    esvaziar(); throw I.falha('PRAZO', 'Passaram 24 horas sem conexão. Por segurança, os dados saíram deste aparelho. Conecte-se à internet para continuar.');
  };

  /** Sem total: mantém a escolha da pessoa, para preparar de novo no próximo acesso. O que falta enviar nunca é apagado aqui. */
  function esvaziar(total) {
    I.trocarLidas({}); meta = total ? { trocas: meta.trocas } : { ligado: meta.ligado, email: meta.email, contato: meta.contato, trocas: meta.trocas };
    if (total && navigator.serviceWorker) navigator.serviceWorker.getRegistrations().then(function (l) { l.forEach(function (r) { if (new URL(raiz()).href === r.scope) r.unregister(); }); }).catch(quieto);
    pintar();
    return banco ? operar('leituras', 'readwrite', function (d) { return d.clear(); }).then(gravarMeta).catch(quieto) : Promise.resolve();
  }

  /* ---------- Carga ---------- */
  function datas() {
    var h = K.hoje();
    function somar(iso, n) { return new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10); }
    function mes(n) { var a = new Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1 + n, 1)), b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)); return { de: a.toISOString().slice(0, 10), ate: b.toISOString().slice(0, 10) }; }
    return { hoje: h, somar: somar, mes: mes, dias: function (de, ate) { var r = []; for (var i = de; i <= ate; i++) r.push(somar(h, i)); return r; },
      mesAteHoje: [0, 1].map(function (n) { var d = somar(h, n); return { de: d.slice(0, 8) + '01', ate: d }; }) }; // hoje e amanhã: o aparelho pode virar o dia sem internet
  }
  /** O que o servidor já tem deste aparelho: resposta de uma consulta levada, ou undefined. */
  function ler(acao, dados) { var m = I.lidas()[I.chaveDe(acao, dados)]; return m ? JSON.parse(m.texto) : undefined; }
  function plano(fase, ja) {
    var h = datas(), r = [], u = K.usuario();
    function juntar(l) { (l || []).filter(Boolean).forEach(function (x) { var k = I.chaveDe(x[0], x[1]); if (!ja[k]) { ja[k] = true; r.push({ k: k, acao: x[0], dados: x[1] || {} }); } }); }
    if (fase === 1) juntar([['sistema.sobre']].concat(u.perfil === 'ADMIN' ? [['usuarios.listar'], ['sistema.opcoes'], ['auditoria.listar'], ['sistema.uso']] : []));
    I.levam.forEach(function (m) {
      if (!K.ativo(m.modulo) || !K.pode(m.modulo, 'VER')) return;
      try { juntar(fase === 1 ? m.listas(h) : m.detalhes && m.detalhes(h, function (a, d) { var x = ler(a, d); if (x === undefined) throw I.falha('SEM', a); return x; })); } catch (e) { if (e.codigo !== 'SEM') console.error(e); } // a lista não veio: fica sem os detalhes dela
    });
    return r;
  }
  function baixar(lista) {
    if (!lista.length) return Promise.resolve();
    if (!ligado()) return Promise.reject(I.falha('PAROU', ''));
    var parte = lista.slice(0, 40), t = I.sessao.valida(), antes = I.escritas(), inicio = Date.now();
    if (!t) return Promise.reject(I.falha('LOGIN', 'Entre de novo para atualizar os dados deste aparelho.'));
    return I.enviar({ acao: 'sistema.leituras', dados: { pedidos: parte.map(function (p) { return { acao: p.acao, dados: p.dados, h: (I.lidas()[p.k] || {}).h || '' }; }) }, token: t }).then(I.resultado).then(function (r) {
      var ks = [], l = I.lidas(), gravou = antes !== I.escritas();
      ao.contato();
      r.itens.forEach(function (x, i) {
        var k = parte[i].k, m = l[k];
        if (x.erro) { if (x.erro !== 'INTERNO' && m) { delete l[k]; ks.push(k); } return; }
        var igual = !Object.prototype.hasOwnProperty.call(x, 'dados');
        if (igual && !m) return;
        l[k] = { texto: igual ? m.texto : JSON.stringify(x.dados), tabelas: x.lidas, quando: inicio, dia: K.hoje(), h: x.h, levar: true, vista: !!(m && m.vista), velha: gravou }; // gravou no meio: serve de reserva, e a próxima carga acerta
        ks.push(k);
      });
      progresso.feitos += r.itens.length; pintar();
      return guardarLidas(ks).then(function () { return baixar(lista.slice(Math.max(1, r.itens.length))); });
    });
  }
  function sincronizar() {
    if (andamento) return andamento;
    clearTimeout(sincronia);
    if (!ligado() || navigator.onLine === false || !I.sessao.valida() || document.hidden && meta.completo) return Promise.resolve(false);
    var ja = {}, um = plano(1, ja); progresso = { feitos: 0, total: um.length }; falhaCarga = ''; pintar();
    andamento = baixar(um).then(function () { var dois = plano(2, ja); progresso.total += dois.length; return baixar(dois); }).then(function () {
      var l = I.lidas(), sobram = Object.keys(l).filter(function (k) { return l[k].levar && !ja[k]; }); sobram.forEach(function (k) { delete l[k]; });
      meta.completo = Date.now(); return guardarLidas(sobram).then(gravarMeta).then(function () { return true; });
    }).catch(function (e) {
      if (e.codigo === 'SEM_PERMISSAO') return esvaziar(true).then(function () { K.aviso('O uso sem internet não está mais liberado para você. Os dados saíram deste aparelho.', true); return false; });
      if (e.codigo !== 'PAROU') falhaCarga = e.message; return false;
    }).then(function (r) { andamento = progresso = null; agendar(15 * 60000); pintar(); return r; });
    pintar();
    return andamento;
  }
  function agendar(ms) { clearTimeout(sincronia); sincronia = setTimeout(sincronizar, ms); }

  /* ---------- Ligar e desligar ---------- */
  function raiz() { return new URL(document.documentElement.dataset.raiz || './', location.href.split('#')[0]).href; }
  function registrar() { return navigator.serviceWorker.register(raiz() + 'sw.js', { scope: raiz(), updateViaCache: 'none' }); }
  function ligar() {
    var u = K.usuario();
    if (!banco || !navigator.serviceWorker) return Promise.reject(new Error('Este navegador não permite guardar os dados. Use o Chrome, o Edge ou o Safari atualizado, fora da janela anônima.'));
    return registrar().then(function () { return navigator.serviceWorker.ready; }).then(function () {
      meta = { ligado: true, email: u.email, usuario: u, info: K.info(), contato: Date.now(), trocas: meta.trocas };
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(quieto);
      return gravarMeta();
    }).then(sincronizar);
  }
  /** Depois do login: outra pessoa no aparelho, ou liberação retirada, apaga o que havia. */
  function conferirPessoa(u, info) {
    abertoSemRede = false;
    if (!meta.ligado) return Promise.resolve();
    if (u.email !== meta.email || !u.semInternet) return esvaziar(true);
    meta.usuario = u; meta.info = info; meta.contato = Date.now();
    return carregarLidas().then(gravarMeta).catch(quieto);
  }
  function abrir() { abertoSemRede = true; return carregarLidas().then(function () { return meta; }); }
  /** true: a carga completa cuida do que precisa estar pronto. */
  function comecar() {
    pintar();
    if (ligado()) { if (!abertoSemRede) { registrar().catch(quieto); setTimeout(sincronizar, 2500); } setTimeout(function () { K.filas().forEach(function (f) { f.enviar(); }); }, 500); return true; }
    var u = K.usuario(), nao = ''; try { nao = localStorage.getItem(AGORA_NAO); } catch (e) { /* pergunta de novo */ }
    if (u.semInternet && banco && navigator.serviceWorker && nao !== u.email) setTimeout(oferecer, 1200);
    return false;
  }
  /** Troca a tela aberta pela atual do servidor, se ninguém estiver no meio de alguma coisa. */
  function refrescar() { if (!document.querySelector('dialog[open]') && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName)) K.recarregar(); }
  ao.entrou = function () { var antes = abertoSemRede; abertoSemRede = false; pintar(); if (antes) setTimeout(refrescar, 50); contas.forEach(function (c) { c.enviar(); }); K.filas().forEach(function (f) { f.enviar(); }); agendar(5000); };

  function explica() { return el('div', { class: 'pilha' }, el('p', {}, 'O sistema passa a abrir e a consultar neste aparelho mesmo sem internet, e guarda vendas, visitas, checklists e cadastros simples para enviar depois.'),
    el('p', {}, 'Os dados que você pode ver ficam gravados aqui. Faça isso só em aparelho seu e com senha. Eles somem quando você sai do sistema ou depois de 24 horas sem conexão.')); }
  function preparar(ev, fechar) { K.ocupar(ev.currentTarget, function () { var p = ligar(); if (fechar) p.then(null, quieto); return Promise.race([p, new Promise(function (r) { setTimeout(r, 1500); })]).then(function () { if (fechar) fechar(); secaoNova(); }).catch(function (e) { K.aviso(e.message, true); }); }); }
  function oferecer() {
    if (ligado() || document.querySelector('dialog[open], .sem-rede')) return;
    var j = K.janela('Usar sem internet neste aparelho?', [explica(), el('div', { class: 'acoes' }, K.botao('Agora não', function () { try { localStorage.setItem(AGORA_NAO, K.usuario().email); } catch (e) { /* pergunta de novo */ } j.fechar(); K.aviso('Quando quiser, prepare em Minha conta.'); }), K.botao('Preparar este aparelho', function (ev) { preparar(ev, j.fechar); }, 'principal'))]);
  }
  function faltamEnviar() { return K.filas().reduce(function (s, f) { return s + f.todos().length; }, 0) + contas.reduce(function (s, c) { return s + c.quantas(); }, 0); }
  ao.sair = function () {
    var n = faltamEnviar();
    return (n ? K.confirmar('Sair sem enviar?', (n === 1 ? 'Há 1 registro neste aparelho que ainda não foi enviado.' : 'Há ' + n + ' registros neste aparelho que ainda não foram enviados.') + ' Eles ficam guardados e sobem quando você entrar de novo aqui.', 'Sair', true) : Promise.resolve(true)).then(function (sim) { return sim && esvaziar(true).then(function () { return true; }); });
  };

  /* ---------- Cadastros guardados ---------- */
  function fila() { return K.fila('cadastros'); }
  /** regra: { nome, em: { 'rota.listar': fn(resposta, registro, dados) → resposta }, provisorio(dados, antes) → registro como a tela espera } */
  K.guardaSemRede = function (rota, regra) { regras[rota] = regra; };
  ao.podeGuardar = function (rota) { return !!regras[rota] && ligado() && !vencido(); };
  function registro(x) { return Object.assign(regras[x.rota].provisorio(x.dados, x.base || null), { id: x.novo || x.dados.id, pendente: x.erro ? 'erro' : 'sim' }); }
  function codigo() { return crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2, 12); }
  ao.guardar = function (rota, dados, antes) {
    var f = fila(), id = dados.id || '', ja = id && f.todos().filter(function (x) { return x.rota === rota && (x.novo === id || x.dados.id === id) && x.id !== f.saindo() && (x.erro || !x.tentado); }).pop();
    if (ja) { // corrige o que ainda não saiu; um envio só
      var d = Object.assign({}, dados); if (ja.novo) delete d.id;
      f.mudar(ja.id, { id: codigo(), dados: d, erro: undefined, versao: false, tentado: false }); return Promise.resolve(registro(Object.assign({}, ja, { dados: d, erro: '' })));
    }
    var pedido = codigo(), extra = { guardado: true }; if (id && antes && antes.atualizadoEm) extra.lidoEm = antes.atualizadoEm;
    function por() {
      var campos = { id: pedido, extra: extra, base: id ? antes : null, novo: id ? '' : 'NOVO-' + pedido.slice(0, 13).replace(/-/g, '') };
      f.por(rota, dados, { campos: campos }); pintar();
      return registro(Object.assign({ rota: rota, dados: dados }, campos));
    }
    if (navigator.onLine === false || semLogin() || NOVO.test(id) || f.todos().some(function (x) { return x.dados.id === id && id; })) return Promise.resolve(por());
    return I.comPrazo(K.api(rota, dados, pedido, extra), 15000).catch(function (e) { if (e.codigo !== 'REDE') throw e; return por(); }); // o mesmo identificador: se já tinha chegado, não repete
  };
  /** Depois que o registro nasce no servidor, o provisório vira o definitivo em tudo que ainda vai sair. */
  function nasceu(novo, id) { meta.trocas = Object.assign({}, meta.trocas); meta.trocas[novo] = id; gravarMeta(); }
  ao.trocarIds = function (d) {
    var t = meta.trocas; if (!t || !d) return d;
    var texto = JSON.stringify(d); if (!/NOVO-/.test(texto)) return d;
    return JSON.parse(texto.replace(/"(NOVO-[0-9a-z]+)"/g, function (tudo, n) { return t[n] ? JSON.stringify(t[n]) : tudo; }));
  };
  ao.sobrepor = function (acao, dados, r) {
    if (!ligado()) return undefined;
    var mudou = false;
    fila().todos().forEach(function (x) { var fn = regras[x.rota] && regras[x.rota].em[acao]; if (!fn) return; var n = fn(r, registro(x), dados || {}); if (n !== undefined) { r = n; mudou = true; } });
    return mudou ? r : undefined;
  };
  /** Ajudas para as regras dos módulos. */
  K.sobreLista = function (l, x) { if (!l) return undefined; var i = l.findIndex(function (y) { return y.id === x.id; }), n = l.slice(); if (i >= 0) n[i] = Object.assign({}, l[i], x); else n.push(x); return n; };
  K.soNumeros = function (v) { return String(v || '').replace(/\D/g, ''); };
  K.foneProvisorio = function (v) { var n = K.soNumeros(v); return n && n.length <= 11 ? '55' + n : n; };

  /* ---------- Situação à vista ---------- */
  var selo = null;
  function pintar() {
    avisados = avisados.filter(function (a) { return a.isConnected; }); avisados.forEach(function (a) { a.replaceChildren.apply(a, conteudoSecao()); });
    if (!K.usuario() || !ligado()) { if (selo) selo.remove(); return; }
    var todos = [].concat.apply([], K.filas().map(function (f) { return f.todos(); })), ruins = todos.filter(function (x) { return x.erro; }).length, n = todos.length + contas.reduce(function (s, c) { return s + c.quantas(); }, 0) - ruins, fora = navigator.onLine === false;
    var texto = ruins ? (ruins === 1 ? '1 registro não aceito' : ruins + ' registros não aceitos') : fora ? 'Sem internet' + (n ? ', ' + n + ' para enviar' : '') : semLogin() ? 'Internet de volta: entrar' + (n ? ' e enviar ' + n : '') : n ? 'Enviando ' + n + '…' : progresso && !meta.completo ? 'Preparando para uso sem internet: ' + Math.min(99, Math.round(progresso.feitos / Math.max(1, progresso.total) * 100)) + '%' : '';
    if (!texto) { if (selo) selo.remove(); return; }
    if (!selo) selo = el('button', { type: 'button', class: 'selo-rede', onclick: function () { if (semLogin() && navigator.onLine !== false) K.entrarDeNovo(); else envios(); } });
    selo.className = 'selo-rede' + (ruins ? ' erro' : fora ? ' alerta' : ''); selo.textContent = texto; selo.setAttribute('aria-live', 'polite');
    if (!selo.isConnected) document.body.append(selo);
  }
  K.entrarDeNovo = function () { I.sessao.entrar('Entre para enviar o que está neste aparelho e atualizar os dados.').then(function () { return K.api('sessao.obter'); }).then(function (u) { if (u.email !== meta.email) location.reload(); }).catch(function (e) { K.aviso(e.message, true); }); };

  function envios() {
    var lugar = el('div', { class: 'pilha' }), j = K.janela('Uso sem internet', lugar), parar = [];
    function ver() {
      if (!lugar.isConnected) { parar.forEach(function (p) { p(); }); return; }
      var f = fila(), l = f.todos(), campo = K.filas().filter(function (x) { return x !== f; }).reduce(function (s, x) { return s + x.todos().length; }, 0), vendas = contas.reduce(function (s, c) { return s + c.quantas(); }, 0);
      lugar.replaceChildren.apply(lugar, [el('p', {}, navigator.onLine === false ? 'Sem conexão agora. O que você gravar sobe sozinho quando a internet voltar.' : 'Conectado.'),
        l.length ? el('ul', { class: 'pagos envios' }, l.map(function (x) {
          var r = registro(x);
          return el('li', {}, el('span', {}, regras[x.rota].nome + ': ' + (r.nome || r.titulo || r.clienteNome), el('small', { class: x.erro ? 'problema' : '' }, x.erro ? x.erro + (x.versao ? '' : ' Abra o registro, corrija e salve de novo.') : 'Aguardando envio.')), x.erro ? el('span', { class: 'lado' },
            K.botao(x.versao ? 'Usar a minha versão' : 'Tentar de novo', function () { f.mudar(x.id, { erro: undefined, versao: false, extra: x.versao ? { guardado: true } : x.extra, id: codigo() }); }, 'liso'),
            K.botao('Descartar', function () { K.confirmar('Descartar?', 'O que foi digitado em "' + (r.nome || r.titulo || r.clienteNome) + '" se perde' + (dependem(x).length ? ', e também ' + (dependem(x).length === 1 ? 'o registro que depende dele' : 'os ' + dependem(x).length + ' registros que dependem dele') : '') + '.', 'Descartar', true).then(function (sim) { if (sim) dependem(x).concat(x).forEach(function (y) { f.descartar(y.id); }); }); }, 'liso')) : null);
        })) : null,
        campo ? el('p', {}, (campo === 1 ? '1 registro' : campo + ' registros') + ' de visitas e checklists para enviar.') : null, vendas ? el('p', {}, (vendas === 1 ? '1 venda' : vendas + ' vendas') + ' para enviar.') : null,
        !l.length && !campo && !vendas ? el('p', { class: 'vago' }, 'Nada esperando envio.') : null, el('p', { class: 'ajuda' }, estado()), el('div', { class: 'acoes' }, K.botao('Fechar', function () { j.fechar(); }))].filter(Boolean));
    }
    function dependem(x) { return x.novo ? fila().todos().filter(function (y) { return y.id !== x.id && JSON.stringify(y.dados).indexOf(x.novo) >= 0; }) : []; }
    parar = K.filas().map(function (f) { return f.ouvir(ver); }); ver();
  }

  function hora(ms) { return new Date(ms).toLocaleString('pt-BR', { timeZone: MARCA.fuso, day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }).replace(',', ' às'); }
  function estado() {
    var l = I.lidas(), ks = Object.keys(l).filter(function (k) { return l[k].levar; }), t = ks.reduce(function (s, k) { return s + l[k].texto.length; }, 0);
    if (progresso) return 'Atualizando: ' + progresso.feitos + ' de ' + progresso.total + ' consultas.';
    return (meta.completo ? 'Dados de ' + hora(meta.completo) + ', ' + ks.length + ' consultas, ' + (t < 1048576 ? Math.ceil(t / 1024) + ' KB' : (t / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB') + '. Valem até ' + hora(meta.contato + PRAZO) + ' se não houver conexão até lá.' : 'Ainda não terminou de preparar.') + (falhaCarga ? ' ' + falhaCarga : '');
  }
  function conteudoSecao() {
    var u = K.usuario(), titulo = el('h2', {}, 'Uso sem internet');
    if (!u.semInternet) return [titulo, el('p', { class: 'ajuda' }, u.perfil === 'ADMIN' ? 'Libere em Usuários, no cadastro de cada pessoa.' : 'Peça a quem administra para liberar no seu cadastro.')];
    if (!ligado()) return [titulo, explica(), el('div', { class: 'acoes' }, K.botao('Preparar este aparelho', function (ev) { preparar(ev); }, 'principal'))];
    return [titulo, el('p', { role: 'status' }, el('span', { class: 'etiqueta ' + (meta.completo ? 'certo' : 'alerta') }, meta.completo ? 'Pronto' : 'Preparando'), ' ', estado()),
      el('div', { class: 'acoes' }, K.botao('Desligar e apagar deste aparelho', function () { K.confirmar('Apagar os dados deste aparelho?', 'O sistema volta a precisar de internet aqui. O que falta enviar continua guardado.', 'Apagar', true).then(function (sim) { if (sim) esvaziar(true).then(function () { try { localStorage.setItem(AGORA_NAO, u.email); } catch (e) { /* pergunta de novo */ } secaoNova(); K.aviso('Dados apagados deste aparelho.'); }); }); }), K.botao('Atualizar agora', function (ev) { K.ocupar(ev.currentTarget, sincronizar); }))];
  }
  function secaoNova() { pintar(); }
  function secao() { if (I.demonstracao) return null; var a = el('section', { class: 'pilha sem-rede' }); avisados.push(a); a.replaceChildren.apply(a, conteudoSecao()); return a; }

  addEventListener('online', function () { pintar(); if (ligado() && !semLogin()) { contas.forEach(function (c) { c.enviar(); }); agendar(4000); } });
  addEventListener('offline', pintar);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && ligado() && Date.now() - (meta.completo || 0) > 10 * 60000) agendar(1500); });
  setInterval(function () { if (ligado()) { if (vencido() && navigator.onLine === false) esvaziar(); pintar(); } }, 60000);

  K.aparelho = { pronto: pronto, podeAbrir: podeAbrir, vencido: vencido, abrir: abrir, comecar: comecar, conferirPessoa: conferirPessoa, esvaziar: esvaziar, semLogin: semLogin, secao: secao, ler: function (a, d) { var r = ler(a, d), s = ao.sobrepor(a, d || {}, r); return s === undefined ? r : s; }, nasceu: nasceu, mudou: pintar, sincronizar: sincronizar, ligado: ligado,
    contar: function (quantas, enviar) { contas.push({ quantas: quantas, enviar: enviar }); },
    sobra: function (chave) { return sobras[chave]; },
    guardarSobra: function (chave, l) { if (!banco || l === null && !sobras[chave]) return Promise.resolve(false); if (l) sobras[chave] = l; else delete sobras[chave]; return operar('meta', 'readwrite', function (d) { return l ? d.put(l, 'fila:' + chave) : d.delete('fila:' + chave); }).then(function () { return true; }).catch(function () { return false; }); } };
  var esperavam = 0;
  fila().ouvir(function () {
    pintar(); var n = fila().todos().length;
    // Tudo subiu: a tela que mostrava "Aguardando envio" passa a mostrar o que ficou no servidor.
    if (esperavam && !n && document.querySelector('.espera-envio')) refrescar();
    esperavam = n;
  });
})();
;
/* sobre.js */
/* sobre.js — KHN Base. O que é o sistema, o que está ligado e quanto da capacidade está em uso. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  function numero(v) { return v.toLocaleString('pt-BR'); }
  function tamanho(b) {
    if (b < 1024 * 1024) return numero(Math.ceil(b / 1024)) + ' KB';
    return b < 1073741824 ? (b / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB' : (b / 1073741824).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' GB';
  }
  function quando(iso, comHora) { return new Date(/Z$|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + '-03:00').toLocaleString('pt-BR', Object.assign({ timeZone: window.MARCA.fuso, day: '2-digit', month: '2-digit', year: 'numeric' }, comHora ? { hour: '2-digit', minute: '2-digit' } : {})); }

  /** Barra de capacidade: o texto diz tudo; a barra só mostra. */
  function medidor(nome, usado, limite, formato, explica) {
    var p = Math.min(100, usado / limite * 100), nivel = p >= 95 ? 'cheio' : p >= 80 ? 'alto' : '', b = el('span', { class: 'preenchido' });
    b.style.width = Math.max(p, usado ? 0.75 : 0) + '%';
    return el('div', { class: 'medidor ' + nivel }, el('h3', {}, nome),
      el('p', { class: 'livre' }, el('strong', {}, formato(Math.max(0, limite - usado))), ' livres'),
      el('div', { class: 'trilho', 'aria-hidden': 'true' }, b),
      el('p', { class: 'ajuda' }, formato(usado) + ' em uso de ' + formato(limite) + ' (' + (p < 0.1 && usado ? 'menos de 0,1' : p.toLocaleString('pt-BR', { maximumFractionDigits: 1 })) + '%).', nivel ? el('strong', { class: 'nivel' }, nivel === 'cheio' ? ' Quase sem espaço.' : ' Atenção: passou de 80%.') : null, explica ? ' ' + explica : null));
  }
  function ficha(pares) { return el('dl', { class: 'fichas' }, pares.filter(function (p) { return p && p[1]; }).map(function (p) { return [el('dt', {}, p[0]), el('dd', {}, p[1])]; })); }
  function secao(titulo, conteudo) { return el('section', { class: 'pilha' }, el('h2', {}, titulo), conteudo); }

  function capacidade(u) {
    var medidores = [
      u.drive && (u.drive.limite ? medidor('Espaço no Google Drive', u.drive.usado, u.drive.limite, tamanho, 'Conta tudo o que há nesta conta Google, inclusive e-mails e fotos.') : el('div', { class: 'medidor' }, el('h3', {}, 'Espaço no Google Drive'), el('p', { class: 'livre' }, el('strong', {}, tamanho(u.drive.usado)), ' em uso'), el('p', { class: 'ajuda' }, 'O Google não informou limite para esta conta.'))),
      u.banco && medidor('Planilha de dados', u.banco.celulas, u.banco.limite, function (n) { return n < 1e6 ? numero(n) + ' células' : (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi de células'; }, 'Conta também as linhas em branco. Uma planilha muito cheia fica lenta antes de chegar ao limite.')
    ].filter(Boolean);
    var nomes = u.banco ? Object.keys(u.banco.registros).filter(function (t) { return u.banco.registros[t]; }).sort(function (a, b) { return u.banco.registros[b] - u.banco.registros[a]; }) : [], total = nomes.reduce(function (s, t) { return s + u.banco.registros[t]; }, 0);
    return el('div', { class: 'pilha' },
      medidores.length ? el('div', { class: 'quadro painel medidores' }, medidores) : el('p', { class: 'recado alerta' }, 'O Google não respondeu sobre o espaço agora. Abra esta tela de novo daqui a pouco.'),
      el('dl', { class: 'numeros quadro painel' }, [
        u.banco && ['Registros gravados', numero(total)], u.arquivos && ['Arquivos anexados', numero(u.arquivos.quantidade), tamanho(u.arquivos.tamanho)], u.usuarios !== null && ['Usuários ativos', numero(u.usuarios)], u.emails !== null && ['E-mails que ainda pode enviar hoje', numero(u.emails)]
      ].filter(Boolean).map(function (n) { return el('div', {}, el('dt', {}, n[0]), el('dd', {}, n[1], n[2] ? el('small', {}, n[2]) : null)); })),
      nomes.length ? el('details', { class: 'quadro painel' }, el('summary', {}, 'Registros por área'), el('p', { class: 'ajuda' }, 'Inclui os excluídos, que ficam guardados para poder voltar.'), K.lista({ itens: nomes, nome: ['área', 'áreas'], colunas: [{ rotulo: 'Área', valor: function (t) { return K.nomeTabela(t); } }, { rotulo: 'Registros', numero: true, valor: function (t) { return numero(u.banco.registros[t]); } }] })) : null);
  }
  function situacao(u, ms) {
    var b = u.backups, velho = b && (!b.ultimo || Date.now() - Date.parse(b.ultimo) > 2 * 864e5);
    function linha(nome, bom, texto) { return el('li', {}, el('span', { class: 'etiqueta ' + (bom ? 'certo' : 'alerta') }, bom ? 'Em dia' : 'Verificar'), el('strong', {}, nome), el('span', { class: 'ajuda' }, texto)); }
    return el('ul', { class: 'quadro situacao' },
      b ? linha('Backup', !velho, b.ultimo ? 'Último em ' + quando(b.ultimo, true) + '. ' + (b.quantidade === 1 ? '1 guardado.' : b.quantidade + ' guardados.') : 'Nenhum feito ainda. O primeiro sai na próxima madrugada, ou agora em Backups.') : null,
      (u.rotinas || []).map(function (r) { return linha(r.nome + ' automático'.slice(0, r.nome === 'Backup' ? 11 : 0), r.ligada, r.ligada ? r.quando + '.' : 'A rotina não está agendada no Google. Fale com o suporte.'); }),
      linha('Resposta do servidor', ms < 5000, (ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' segundo' + (ms >= 2000 ? 's' : '') + ' nesta consulta.'));
  }

  K.sobre = function (area) {
    var adm = K.usuario().perfil === 'ADMIN', inicio = Date.now(), ms = 0, sup = window.MARCA.suporte || {};
    area.append(K.topo('Sobre'));
    var uso = adm ? K.api('sistema.uso') : null; if (uso) uso.catch(function () { /* a falha aparece no lugar dela */ });
    K.carregar(area, function () { return K.api('sistema.sobre').then(function (r) { ms = Date.now() - inicio; return r; }); }, function (s) {
      var lugar = el('div', { class: 'pilha-larga' }); lugar.dataset.visita = area.dataset.visita;
      if (adm) K.carregar(lugar, function () { var p = uso || K.api('sistema.uso'); uso = null; return p; }, function (u) { return el('div', { class: 'pilha-larga' }, secao('Capacidade', capacidade(u)), secao('Funcionamento', situacao(u, ms))); }, { memoria: false, reserva: true });
      return el('div', { class: 'pilha-larga sobre' },
        el('div', { class: 'quadro painel' }, ficha([['Sistema', s.sistema], ['Versão', s.base + (s.atualizadoEm ? ', instalada em ' + quando(s.atualizadoEm) : '')], ['Ramo', s.ramo], ['Desenvolvido por', sup.nome || 'KHN Soluções'],
          ['Suporte', sup.whatsapp || sup.email ? [sup.whatsapp ? K.formato.telefone(sup.whatsapp) : null, sup.whatsapp && sup.email ? ', ' : null, sup.email || null] : null]])),
        adm ? lugar : null,
        secao('Recursos ligados', el('div', { class: 'quadro painel' }, el('ul', { class: 'recursos' }, s.recursos.map(function (r) { return el('li', {}, el('strong', {}, K.termo(r.titulo)), el('p', { class: 'ajuda' }, r.descricao)); })), adm ? el('p', {}, el('a', { href: '#/recursos' }, s.recursos.length + ' de ' + s.instalados + ' recursos ligados. Ver todos')) : null)),
        secao('Especificações', el('div', { class: 'quadro painel' }, ficha([
          ['Onde ficam os dados', s.planilha ? 'Em uma planilha do Google, na conta da empresa. Os anexos ficam no Google Drive da mesma conta.' : 'No banco de dados contratado pela empresa.'],
          ['Entrada', s.login === 'google' ? 'Conta Google cadastrada em Usuários. O sistema não guarda senhas.' : 'E-mail e senha cadastrados em Usuários. O sistema não guarda senhas.'],
          ['Backup', 'Todo dia, de madrugada. Ficam guardados os últimos ' + s.backupManter + '. Os anexos não entram na cópia.'],
          ['Anexos', 'PDF, JPG e PNG, até ' + s.limiteArquivo / 1048576 + ' MB cada.'],
          ['Histórico', 'Cada gravação registra quem fez, o quê e quando.'],
          ['Aparelhos', 'Computador, tablet e celular, pelo navegador atualizado. Não precisa instalar.'],
          ['Internet', 'Necessária no primeiro acesso e para gravar no financeiro, no estoque e nas reservas. Quem tem a liberação prepara o aparelho em Minha conta e usa o resto sem ela por até 24 horas.']
        ])))
      );
    }, { memoria: false, reserva: true });
  };
})();
;
/* horarios.js */
/* horarios.js — datas por extenso e escolha de dia e horário, usados no portal e no painel. */
KHN.agenda = (function () {
  'use strict';
  var K = KHN, el = K.el;
  function utc(iso) { return new Date(iso + 'T12:00:00Z'); }
  function extenso(iso, op) { return utc(iso).toLocaleDateString('pt-BR', Object.assign({ timeZone: 'UTC' }, op)); }
  function somar(iso, n) { var d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function duracao(min) { var h = Math.floor(min / 60), m = min % 60; return (h ? h + ' h' : '') + (h && m ? ' ' : '') + (m ? m + ' min' : ''); }
  function longa(iso) { return extenso(iso, { weekday: 'long', day: 'numeric', month: 'long' }); }

  /**
   * dias: [{ data, horas, feriado }]. aoEscolher(data, hora) recebe hora vazia quando só o dia muda.
   * Começa no primeiro dia com horário (ou em op.data).
   */
  function escolher(dias, aoEscolher, op) {
    var porData = {}, livres = dias.filter(function (d) { porData[d.data] = d; return d.horas.length; });
    if (!livres.length) return el('p', { class: 'recado alerta' }, 'Não há horários livres no período.');
    var dia = op && op.data && porData[op.data] && porData[op.data].horas.length ? op.data : livres[0].data, hora = '';
    var mes = dia.slice(0, 7), primeiro = dias[0].data.slice(0, 7), ultimo = dias[dias.length - 1].data.slice(0, 7);
    var cal = el('div', { class: 'calendario' }), horas = el('div', { class: 'pilha', 'aria-live': 'polite' });

    function outroMes(n) { var d = utc(mes + '-01'); d.setUTCMonth(d.getUTCMonth() + n); mes = d.toISOString().slice(0, 7); desenharMes(); }
    function desenharMes() {
      var antes = K.botaoIcone('voltar', 'Mês anterior', function () { outroMes(-1); }), depois = K.botaoIcone('avancar', 'Próximo mês', function () { outroMes(1); });
      antes.disabled = mes <= primeiro; depois.disabled = mes >= ultimo;
      antes.style.visibility = antes.disabled ? 'hidden' : ''; depois.style.visibility = depois.disabled ? 'hidden' : '';
      var grade = el('div', { class: 'dias' }, ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map(function (x) { return el('span', { 'aria-hidden': 'true' }, x); }));
      for (var d = mes + '-01', i = 0; d.slice(0, 7) === mes; d = somar(d, 1), i++) {
        var info = porData[d], n = info ? info.horas.length : 0;
        var b = el('button', { type: 'button', 'data-dia': d, disabled: !n, 'aria-pressed': n ? String(d === dia) : null, onclick: trocarDia,
          'aria-label': longa(d) + (n ? ', ' + n + (n === 1 ? ' horário livre' : ' horários livres') : info && info.feriado ? ', feriado: ' + info.feriado : ', sem horários') }, String(+d.slice(8)));
        if (info && info.feriado) b.title = info.feriado;
        if (!i) b.style.gridColumnStart = utc(d).getUTCDay() + 1;
        grade.append(b);
      }
      cal.replaceChildren(el('div', { class: 'mes' }, antes, el('strong', { 'aria-live': 'polite' }, extenso(mes + '-01', { month: 'long', year: 'numeric' })), depois), grade);
    }
    function trocarDia(ev) {
      dia = ev.currentTarget.dataset.dia; hora = '';
      cal.querySelectorAll('[aria-pressed]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.dia === dia)); });
      desenharHoras(); aoEscolher(dia, '');
      var r = horas.getBoundingClientRect(); // no celular os horários ficam abaixo do calendário
      if (r.top > innerHeight * .6) horas.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    function desenharHoras() {
      var turnos = [['Manhã', '00:00', '12:00'], ['Tarde', '12:00', '18:00'], ['Noite', '18:00', '24:00']];
      horas.replaceChildren.apply(horas, [el('h2', {}, longa(dia).replace(/^./, function (c) { return c.toUpperCase(); }))].concat(turnos.map(function (t) {
        var hs = porData[dia].horas.filter(function (h) { return h >= t[1] && h < t[2]; });
        return hs.length ? el('div', { class: 'turno' }, el('h3', {}, t[0]), el('div', { class: 'horas' }, hs.map(function (h) {
          return el('button', { type: 'button', 'aria-pressed': 'false', onclick: function (ev) {
            hora = h; horas.querySelectorAll('[aria-pressed]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); });
            aoEscolher(dia, hora);
          } }, h);
        }))) : null;
      }).filter(Boolean)));
    }
    desenharMes(); desenharHoras();
    return el('div', { class: 'pilha escolha' }, cal, horas);
  }
  /** Copia para o Google Agenda etc. sem segurar a tela. Aceita um atendimento ou uma lista. Falha aqui é refeita pelo servidor. */
  function concluir(a) { K.api('agenda.publico.concluir', Array.isArray(a) ? { protocolos: a.map(function (x) { return x.protocolo; }) } : { protocolo: a.protocolo }).catch(function () { /* a rotina refaz */ }); return a; }
  return { concluir: concluir, escolher: escolher, extenso: extenso, longa: longa, somar: somar, duracao: duracao };
})();
;
/* acompanhar.js */
/* acompanhar.js — página do tutor: como foi cada visita, com tarefas, relato e fotos. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function hora(iso) { return (iso || '').slice(11, 16); }
  K.publica('acompanhar', function (corpo, token) {
    document.title = 'Acompanhar | ' + MARCA.nome;
    K.carregar(corpo, function () { return K.api('visitas.publico.ver', { token: token }); }, function (r) {
      var nomes = r.animais.map(function (a) { return a.nome; }), hosp = r.tipo === 'HOSPEDAGEM', feitas = r.visitas.filter(function (v) { return v.situacao === 'FEITA'; }).reverse(), prox = r.visitas.filter(function (v) { return v.situacao !== 'FEITA'; });
      function foto(id) { return K.api('visitas.publico.foto', { token: token, id: id }); }
      function relatorio(v, n) {
        var fotos = v.fotos.slice(); v.itens.forEach(function (i) { fotos = fotos.concat(i.fotos); });
        return el('article', { class: 'quadro relato' }, el('header', {}, el('h2', {}, data(v.data) + (hosp ? '' : ' às ' + hora(v.chegada))), hosp ? null : el('p', { class: 'vago' }, 'Das ' + hora(v.chegada) + ' às ' + hora(v.saida))), v.relato ? el('p', { class: 'relato-texto' }, v.relato) : null, fotos.length ? K.fotos(fotos.map(function (id) { return { id: id, ref: id }; }), { imagem: foto, auto: n === 0 }) : null,
          v.itens.length ? el('ul', { class: 'pagos' }, v.itens.filter(function (i) { return i.resposta; }).map(function (i) { return el('li', {}, el('span', {}, i.texto, i.obs ? el('small', {}, i.obs) : null), el('strong', { class: i.certo === false ? 'vago' : null }, i.resposta)); })) : null);
      }
      return el('div', { class: 'pilha' }, el('div', { class: 'acompanhar-topo' }, el('div', { class: 'acompanhar-fotos' }, r.animais.filter(function (a) { return a.foto; }).map(function (a) { return el('img', { src: a.foto, alt: 'Foto de ' + a.nome }); })), el('div', {}, el('h1', {}, nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0]), el('p', { class: 'vago' }, (hosp ? 'Hospedagem de ' : 'Visitas de ') + data(r.de) + ' a ' + data(r.ate)))),
        feitas.length ? feitas.map(relatorio) : el('p', { class: 'recado neutro' }, 'Olá, ' + r.nome + '! Ainda não há ' + (hosp ? 'registro da hospedagem' : 'visita feita') + '. Os relatos e as fotos aparecem aqui.'),
        prox.length && !hosp ? el('section', { class: 'quadro relato' }, el('h2', {}, 'Próximas visitas'), el('ul', { class: 'pagos' }, prox.slice(0, 20).map(function (v) { return el('li', {}, el('span', {}, data(v.data) + ' às ' + v.hora), v.situacao === 'EM_ANDAMENTO' ? K.etiqueta('Acontecendo agora', 'alerta') : null); }))) : null);
    });
  });
})();
;
/* orcamento-cliente.js */
/* orcamento-cliente.js — página que o cliente abre pelo link: vê os itens e responde. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  K.publica('orcamento', function (corpo, token) {
    document.title = 'Orçamento | ' + MARCA.nome;
    K.carregar(corpo, function () { return K.api('orcamentos.publico.ver', { token: token }); }, function (o) { var area = el('div'); mostrar(o); return area;
      function mostrar(o) {
        var recado = o.aceito || o.situacao === 'APROVADO' ? ['certo', 'Você aceitou este orçamento. A empresa vai entrar em contato para combinar os próximos passos.'] : { VENCIDO: ['alerta', 'A validade deste orçamento terminou em ' + data(o.validade) + '. Peça uma atualização à empresa.'], RECUSADO: ['neutro', 'Este orçamento foi recusado.'], CONCLUIDO: ['certo', 'Pedido entregue.'], CANCELADO: ['neutro', 'Este orçamento foi cancelado.'] }[o.situacao];
        area.replaceChildren(el('div', { class: 'pilha' }, el('div', {}, el('h1', {}, o.titulo || 'Orçamento'), el('p', { class: 'vago' }, 'Orçamento ' + o.numero + ', de ' + data(o.data) + ', para ' + o.clienteNome)),
          recado ? el('p', { class: 'recado ' + recado[0], role: 'status' }, recado[1]) : null,
          el('div', { class: 'quadro' }, el('ul', { class: 'itens-cliente' }, o.itens.map(function (i) {
            return el('li', {}, el('div', {}, el('strong', {}, i.descricao), el('small', {}, (i.largura ? K.numero(i.pecas) + ' × ' + K.numero(i.largura) + ' m × ' + K.numero(i.altura) + ' m = ' : '') + K.numero(i.quantidade) + ' ' + i.unidade + ' a ' + dinheiro(i.preco))), el('span', {}, dinheiro(i.total)));
          }), o.acrescimo ? el('li', {}, el('span', {}, 'Acréscimo'), el('span', {}, dinheiro(o.acrescimo))) : null, o.desconto ? el('li', {}, el('span', {}, 'Desconto'), el('span', {}, '\u2212' + dinheiro(o.desconto))) : null,
            el('li', { class: 'soma' }, el('strong', {}, 'Total'), el('strong', {}, dinheiro(o.total))))),
          K.fichas([['Pagamento', o.pagamento], ['Válido até', data(o.validade)], ['Previsão de entrega', data(o.entrega)], ['Observações', o.observacoes], ['Condições', o.condicoes]]),
          o.podeResponder ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Aceitar o orçamento', function () { responder(true); }, 'principal'), K.botao('Não vou aceitar', function () { responder(false); })) : null));
      }
      function responder(sim) {
        K.editar({ titulo: sim ? 'Aceitar o orçamento' : 'Não aceitar', antes: el('p', {}, sim ? 'Total de ' + dinheiro(o.total) + '. A empresa recebe a sua resposta na hora.' : 'Se quiser, diga o motivo. Ajuda a empresa a refazer a proposta.'), rota: 'orcamentos.publico.responder', acao: sim ? 'Aceitar' : 'Enviar resposta', feito: 'Resposta enviada.', aoSalvar: function (n) { o = n; mostrar(n); }, valores: { nome: '' },
          campos: sim ? [{ nome: 'nome', rotulo: 'Seu nome', obrigatorio: true, limite: 120 }] : [{ nome: 'motivo', rotulo: 'Motivo', tipo: 'area', limite: 300 }], preparar: function (d) { d.token = token; d.resposta = sim ? 'ACEITAR' : 'RECUSAR'; return d; } });
      }
    });
  });
})();
;
/* carteirinha-publica.js */
/* carteirinha-publica.js — página do QR Code: diz se a carteirinha vale. Também desenha o cartão usado no painel. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  /** c: { titulo, nome, numero, categoria, validade, foto }; qr opcional. */
  K.cartao = function (c, qr) {
    return el('div', { class: 'cartao-id' }, el('div', { class: 'cartao-topo' }, el('strong', {}, MARCA.nome), el('span', {}, c.titulo)), el('div', { class: 'cartao-corpo' }, c.foto ? el('img', { src: c.foto, alt: 'Foto de ' + c.nome, class: 'cartao-foto' }) : el('div', { class: 'cartao-foto vazia', 'aria-hidden': 'true' }, c.nome.charAt(0)),
      el('div', { class: 'cartao-dados' }, el('strong', {}, c.nome), c.categoria ? el('span', {}, c.categoria) : null, el('span', {}, 'Nº ' + String(c.numero).padStart(4, '0')), el('span', {}, 'Válida até ' + data(c.validade))), qr ? el('div', { class: 'cartao-qr' }, K.qr(qr, 'QR Code para conferir')) : null));
  };
  K.publica('carteirinha', function (corpo, token) {
    document.title = 'Conferir carteirinha | ' + MARCA.nome;
    K.carregar(corpo, function () { return K.api('carteirinhas.publico.ver', { token: token }); }, function (c) {
      var r = { ATIVA: ['certo', 'Carteirinha válida'], VENCIDA: ['erro', 'Carteirinha vencida'], SUSPENSA: ['erro', 'Carteirinha suspensa'], CANCELADA: ['erro', 'Carteirinha cancelada'] }[c.situacao];
      return el('div', { class: 'pilha' }, el('div', { class: 'recado ' + (r[0] === 'certo' ? 'certo' : ''), role: 'status' }, el('h1', {}, r[1])), K.cartao(c), el('p', { class: 'vago' }, 'Conferido em ' + new Date().toLocaleString('pt-BR', { timeZone: MARCA.fuso, dateStyle: 'short', timeStyle: 'short' }) + '. Confira se a pessoa é a da foto.'));
    });
  });
})();
;
/* agenda_semrede.js */
/* agenda_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('agenda', function (h) {
    return [['servicos.listar'], ['agenda.profissionais'], ['expediente.obter'], ['bloqueios.listar']].concat([-7, 0, 7, 14, 21].map(function (n) { var d = h.somar(h.hoje, n), dom = h.somar(d, -new Date(d + 'T12:00:00Z').getUTCDay()); return ['agenda.periodo', { de: dom, ate: h.somar(dom, 6) }]; }));
  });
})();
;
/* painel.js */
/* painel.js — telas da equipe: agenda, serviços e horários de atendimento. */
(function () {
  'use strict';
  var K = KHN, A = K.agenda, el = K.el;
  var SITUACAO = { CONFIRMADO: ['Confirmado', ''], REALIZADO: ['Realizado', 'certo'], FALTOU: ['Faltou', 'erro'], CANCELADO: ['Cancelado', ''], REAGENDADO: ['Reagendado', ''] };
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var diaAberto = '';
  function iso(d) { return d.toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }
  /** Gravação da agenda: o que puder ficar para depois é pedido em seguida. */
  function gravadorAgenda(acao) { var g = K.gravador(acao); return function (d) { return g(d).then(function (r) { return K.info().modulos.indexOf('agendagoogle') >= 0 ? A.concluir(r) : r; }); }; }
  A.gravador = gravadorAgenda;
  function curta(d) { return A.extenso(d, { day: '2-digit', month: '2-digit' }); }
  function quando(a) { return A.longa(a.data) + ', das ' + a.horaInicio + ' às ' + a.horaFim; }
  function domingo(d) { return A.somar(d, -new Date(d + 'T12:00:00Z').getUTCDay()); }

  /* ---------- Agenda ---------- */
  function telaAgenda(area) {
    var quem = '', hoje = iso(new Date()), semanas = {}, lugar = el('div', { 'data-visita': area.dataset.visita });
    if (!diaAberto) diaAberto = hoje;
    area.append(K.topo('Agenda', '', K.botao('Novo agendamento', function () { novo(diaAberto, abrirDia); }, 'principal')));
    K.partes('agenda.topo', { atualizar: function () { abrirDia(diaAberto, true); } }).forEach(function (e) { area.append(e); });
    area.append(lugar);

    function abrirDia(d, atualizar) {
      diaAberto = d;
      if (atualizar) semanas = {};
      var dom = domingo(d);
      if (semanas[dom]) return desenhar(semanas[dom]);
      lugar.replaceChildren();
      K.carregar(lugar, function () { return K.api('agenda.periodo', { de: dom, ate: A.somar(dom, 6) }); }, function (r) { semanas[dom] = r; return montar(r); });
    }
    function desenhar(r) { lugar.replaceChildren(montar(r)); }
    function montar(r) {
      hoje = r.hoje;
      var dom = domingo(diaAberto), doDia = r.agendamentos.filter(function (a) { return a.data === diaAberto && (!quem || a.equipeId === quem); });
      var bloqueios = r.bloqueios.filter(function (b) { return b.dataInicio <= diaAberto && b.dataFim >= diaAberto; });
      var ativos = doDia.filter(function (a) { return !fora(a); }).length;
      var linhas = bloqueios.map(function (b) {
        var de = b.dataInicio === diaAberto && b.horaInicio || '', ate = b.dataFim === diaAberto && b.horaFim || '';
        return { ordem: de || '00:00', e: el('div', { class: 'bloqueio' }, el('time', {}, de || (ate ? 'Até' : 'Dia todo')), el('span', { class: 'quem' }, b.motivo || 'Bloqueado'), el('small', {}, de && ate ? 'Bloqueado até ' + ate : ate ? 'Bloqueado até ' + ate : de ? 'Bloqueado o resto do dia' : 'Bloqueado')) };
      }).concat(doDia.map(function (a) {
        var s = SITUACAO[a.situacao];
        return { ordem: a.horaInicio, e: el('button', { type: 'button', class: fora(a) ? 'fora' : '', onclick: function () { detalhes(a, abrirDia, r.profissionais); } }, el('time', {}, a.horaInicio), el('span', { class: 'quem' }, a.clienteNome),
          a.situacao === 'CONFIRMADO' ? el('span') : el('span', { class: 'etiqueta ' + s[1] }, s[0]), el('small', {}, a.servicoNome + ', ' + A.duracao(a.duracaoMin) + (a.pacoteClienteId ? ', do pacote' : '') + (r.profissionais.length && !quem && a.equipeNome ? ', com ' + a.equipeNome : '') + (a.observacoes ? '. ' + a.observacoes : ''))) };
      })).sort(function (a, b) { return a.ordem < b.ordem ? -1 : a.ordem > b.ordem ? 1 : 0; });
      var falta = !r.temServico ? ['Cadastre os serviços', 'servicos'] : !r.temExpediente ? ['Defina os horários de atendimento', 'horarios'] : null;
      return el('div', {},
        falta ? el('p', { class: 'recado alerta', style: 'margin-bottom:1rem' }, 'O portal ainda não mostra horários. ', K.usuario().perfil === 'ADMIN' ? el('a', { href: '#/' + falta[1] }, falta[0]) : falta[0], ' para começar.') : null,
        el('div', { class: 'semana' }, K.botaoIcone('voltar', 'Semana anterior', function () { abrirDia(A.somar(diaAberto, -7)); }),
          el('ol', {}, [0, 1, 2, 3, 4, 5, 6].map(function (i) {
            var d = A.somar(dom, i), n = r.agendamentos.filter(function (a) { return a.data === d && !fora(a) && (!quem || a.equipeId === quem); }).length;
            return el('li', {}, el('button', { type: 'button', class: d === hoje ? 'hoje' : '', 'aria-pressed': String(d === diaAberto), 'aria-label': A.longa(d) + ', ' + (n === 1 ? '1 atendimento' : n + ' atendimentos'), onclick: function () { abrirDia(d); } },
              el('small', {}, A.extenso(d, { weekday: 'short' }).replace('.', '')), el('strong', {}, String(+d.slice(8))), el('small', {}, n ? String(n) : '\u00a0')));
          })), K.botaoIcone('avancar', 'Próxima semana', function () { abrirDia(A.somar(diaAberto, 7)); })),
        el('div', { class: 'dia-topo' }, el('h2', {}, A.longa(diaAberto).replace(/^./, function (c) { return c.toUpperCase(); }) + (diaAberto === hoje ? ' (hoje)' : '')),
          el('div', { class: 'acoes' }, r.profissionais.length ? escolhaDeQuem(r) : null, diaAberto !== hoje ? K.botao('Hoje', function () { abrirDia(hoje); }) : null,
            el('input', { type: 'date', class: 'entrada', 'aria-label': 'Ir para a data', value: diaAberto, onchange: function (ev) { if (ev.target.value) abrirDia(ev.target.value); } }))),
        r.feriados[diaAberto] ? el('p', { class: 'recado alerta', style: 'margin-bottom:.75rem' }, 'Feriado: ' + r.feriados[diaAberto] + '.') : null,
        linhas.length ? el('div', { class: 'quadro' }, el('ol', { class: 'dia' }, linhas.map(function (l) { return el('li', {}, l.e); })))
          : el('div', { class: 'quadro estado' }, el('h2', {}, 'Nenhum atendimento neste dia'), el('p', {}, 'Os horários reservados pelo portal aparecem aqui.')),
        el('p', { class: 'contagem', role: 'status' }, ativos === 1 ? '1 atendimento' : ativos + ' atendimentos'));
    }
    function escolhaDeQuem(r) {
      var s = el('select', { class: 'entrada', 'aria-label': 'Mostrar a agenda de', onchange: function (ev) { quem = ev.target.value; desenhar(r); } }, el('option', { value: '' }, 'Todos'), r.profissionais.map(function (p) { return el('option', { value: p.id }, p.nome); }));
      s.value = quem; return s;
    }
    abrirDia(diaAberto);
  }
  function fora(a) { return a.situacao === 'CANCELADO' || a.situacao === 'REAGENDADO'; }

  /** Escolha de horário livre, com a opção de encaixe em qualquer horário. confirmar(data, hora, encaixe) → Promise. */
  function horarioComEncaixe(pedido, acao, confirmar, dataInicial, profissionais) {
    var data = '', hora = '', recado = el('p', { class: 'recado', role: 'alert', hidden: true });
    var dia = el('input', { type: 'date', class: 'entrada', id: 'enc-data', value: dataInicial }), hor = el('input', { type: 'time', class: 'entrada', id: 'enc-hora' });
    var livre = el('input', { type: 'checkbox', onchange: function () { manual.hidden = !livre.checked; lista.hidden = livre.checked; } });
    var manual = el('div', { class: 'linha', hidden: true }, el('div', {}, el('label', { for: 'enc-data' }, 'Data'), dia), el('div', {}, el('label', { for: 'enc-hora' }, 'Horário'), hor));
    var lista = el('div', { 'data-visita': 'x' });
    function buscar() { data = hora = ''; lista.replaceChildren(); lista.dataset.visita = String(Math.random()); K.carregar(lista, function () { return K.api('agenda.horarios', pedido); }, function (r) { return A.escolher(r, function (d, h) { data = d; hora = h; }, { data: dataInicial }); }, { memoria: false }); }
    // Agenda por profissional: escolher alguém mostra só os horários dessa pessoa.
    var pros = (profissionais || []).filter(function (p) { return !p.servicos.length || p.servicos.indexOf(pedido.servicoId) >= 0; }), sel = null;
    if (pros.length) { sel = el('select', { class: 'entrada', id: 'enc-quem', onchange: function () { pedido.equipeId = sel.value; buscar(); } }, el('option', { value: '' }, 'Quem estiver livre'), pros.map(function (p) { return el('option', { value: p.id }, p.nome); })); sel.value = pedido.equipeId || ''; if (!sel.value) pedido.equipeId = ''; }
    buscar();
    return [sel ? el('div', { class: 'campo' }, el('label', { for: 'enc-quem' }, 'Profissional'), sel) : null, lista, el('label', { class: 'marcar' }, livre, 'Encaixar em outro horário'), manual, recado, el('div', { class: 'acoes' }, K.botao(acao, function (ev) {
      var d = livre.checked ? dia.value : data, h = livre.checked ? hor.value : hora;
      recado.hidden = !!(d && h);
      if (!d || !h) { recado.textContent = 'Escolha o dia e o horário.'; return; }
      K.ocupar(ev.currentTarget, function () { return confirmar(d, h, livre.checked, sel ? sel.value : undefined).catch(function (e) { recado.textContent = e.message; recado.hidden = false; recado.scrollIntoView({ block: 'nearest' }); }); });
    }, 'principal'))];
  }

  A.horarioComEncaixe = horarioComEncaixe;

  function novo(dia, abrirDia) {
    var espera = K.janela('Novo agendamento', el('p', { role: 'status' }, 'Carregando clientes e serviços…'));
    Promise.all([K.api('clientes.listar'), K.api('servicos.listar'), A.profissionais()]).then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var servicos = r[1].filter(function (s) { return s.ativo; }), porTexto = {}, opcoes = [];
      if (!servicos.length) return K.aviso('Cadastre um serviço antes de agendar.', true);
      r[0].forEach(function (c) { porTexto[c.nome + (c.whatsapp ? ', ' + K.formato.telefone(c.whatsapp) : ' (' + c.id + ')')] = c; });
      servicos.forEach(function (s) { s.opcoes.forEach(function (o) { opcoes.push({ valor: s.id + ':' + o.duracaoMin, rotulo: s.nome + ', ' + A.duracao(o.duracaoMin) + ', ' + (s.soPacote ? 'só em pacote' : K.formato.dinheiro(o.preco)) }); }); });
      var f = K.formulario([
        { nome: 'cliente', rotulo: 'Cliente', obrigatorio: true, limite: 160, sugestoes: Object.keys(porTexto).sort(), ajuda: 'Escolha na lista ou digite o nome de um cliente novo.' },
        { nome: 'whatsapp', rotulo: 'WhatsApp do cliente novo', tipo: 'telefone', obrigatorio: false },
        { nome: 'servico', rotulo: 'Serviço', obrigatorio: true, opcoes: opcoes },
        { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }
      ], { acao: 'Escolher o horário', enviar: function (d) {
        var c = porTexto[d.cliente];
        if (!c && !d.whatsapp) { var e = new Error('WhatsApp do cliente novo: preencha para cadastrar ' + d.cliente + '.'); e.codigo = 'VALIDACAO'; throw e; }
        var gravar = gravadorAgenda('agenda.reservar'), p = d.servico.split(':'), pedido = { servicoId: p[0], duracaoMin: Number(p[1]), de: dia };
        j.fechar();
        var j2 = K.janela('Horário para ' + (c ? c.nome : d.cliente), horarioComEncaixe(pedido, 'Agendar', function (data, hora, encaixe, quem) {
          return gravar({ servicoId: pedido.servicoId, duracaoMin: pedido.duracaoMin, data: data, hora: hora, encaixe: encaixe, equipeId: quem, observacoes: d.observacoes, clienteId: c ? c.id : '', cliente: c ? null : { nome: d.cliente, whatsapp: d.whatsapp } })
            .then(function (a) { j2.fechar(); K.aviso('Agendado para ' + curta(a.data) + ' às ' + a.horaInicio + '.' + (a.equipeNome ? ' Com ' + a.equipeNome + '.' : '') + (a.pacoteClienteId ? ' Usa uma sessão do pacote.' : '')); abrirDia(a.data, true); });
        }, dia, r[2]));
      } });
      var zap = f.querySelector('[data-campo=whatsapp]'), campo = f.campo('cliente');
      function mostrarZap() { zap.hidden = !campo.value.trim() || !!porTexto[campo.value.trim()]; }
      campo.addEventListener('input', mostrarZap); mostrarZap();
      var j = K.janela('Novo agendamento', f);
    }).catch(function (e) { espera.fechar(); K.aviso(e.message, true); });
  }

  /** Quem atende, na agenda separada por profissional; lista vazia na agenda única. */
  A.profissionais = function () { return K.ajuste('agenda.porProfissional') && K.ativo('equipe') ? K.api('agenda.profissionais') : Promise.resolve([]); };

  function trocarProfissional(a, pros, abrirDia) {
    K.editar({ titulo: 'Trocar o profissional', rota: 'agenda.profissional', acao: 'Trocar', feito: 'Profissional trocado.', valores: { equipeId: a.equipeId }, preparar: function (d) { d.id = a.id; return d; }, aoSalvar: function () { if (K.ativo('agendagoogle')) A.concluir(a); abrirDia(a.data, true); },
      campos: [{ nome: 'equipeId', rotulo: 'Profissional', obrigatorio: true, opcoes: pros.map(function (p) { return { valor: p.id, rotulo: p.nome }; }), ajuda: 'O dia e o horário não mudam.' }] });
  }

  function detalhes(a, abrirDia, profissionais) {
    var situar = gravadorAgenda('agenda.situacao'), anotar = K.gravador('agenda.observacoes'), passado = a.data <= iso(new Date()), j;
    function mudar(situacao, texto, desconta) { return function (ev) { K.ocupar(ev.currentTarget, function () { return situar({ id: a.id, situacao: situacao, desconta: desconta }).then(function () { j.fechar(); K.aviso(texto); abrirDia(a.data, true); }).catch(function (e) { K.aviso(e.message, true); }); }); }; }
    function faltaNoPacote() {
      j.fechar();
      j = K.janela('A falta desconta uma sessão?', [el('p', {}, a.clienteNome + ' faltou a uma sessão do pacote. Se descontar, a sessão é perdida; se não, ela volta para o saldo.'),
        el('div', { class: 'acoes' }, K.botao('Não descontar', mudar('FALTOU', 'Falta registrada. A sessão voltou para o pacote.', false)), K.botao('Descontar a sessão', mudar('FALTOU', 'Falta registrada e sessão descontada.', true), 'principal'))]);
    }
    var botoes = [];
    if (a.situacao === 'CONFIRMADO') {
      if (passado) botoes.push(K.botao('Realizado', mudar('REALIZADO', 'Atendimento marcado como realizado.'), 'principal'), K.botao('Faltou', a.pacoteClienteId ? faltaNoPacote : mudar('FALTOU', 'Falta registrada.')));
      botoes.push(K.botao('Reagendar', function () { j.fechar(); reagendar(a, abrirDia, profissionais); }), K.botao('Cancelar atendimento', function () { j.fechar(); cancelar(a, abrirDia); }, 'perigo'));
    } else if (!fora(a)) botoes.push(K.botao('Voltar para confirmado', mudar('CONFIRMADO', 'Situação desfeita.')));
    var habilitados = (profissionais || []).filter(function (p) { return !p.servicos.length || p.servicos.indexOf(a.servicoId) >= 0; });
    if (habilitados.length && (a.situacao === 'CONFIRMADO' || a.situacao === 'REALIZADO')) botoes.push(K.botao('Trocar o profissional', function () { j.fechar(); trocarProfissional(a, habilitados, abrirDia); }));
    j = K.janela(a.clienteNome, [
      el('dl', { class: 'fichas' }, [['Quando', quando(a)], ['Serviço', a.servicoNome + ' (' + A.duracao(a.duracaoMin) + ')'], a.equipeNome ? ['Profissional', a.equipeNome] : null, ['Valor', a.pacoteClienteId ? 'Incluído no pacote' : K.formato.dinheiro(a.valor)], ['Situação', SITUACAO[a.situacao][0] + (a.motivo ? ': ' + a.motivo : '') + (a.pacoteClienteId && a.situacao === 'FALTOU' ? (a.faltaDesconta ? ', com desconto da sessão' : ', sem desconto da sessão') : '')],
        ['WhatsApp', a.clienteWhatsapp ? el('a', { class: 'link', href: 'https://wa.me/' + a.clienteWhatsapp, target: '_blank', rel: 'noopener' }, K.formato.telefone(a.clienteWhatsapp)) : 'Não informado'], ['Lembretes', a.aceitaMensagens ? 'Autorizados' : 'Não autorizados'],
        ['Protocolo', a.protocolo], ['Origem', a.origem === 'PORTAL' ? 'Portal' : 'Painel']].filter(Boolean).map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
      botoes.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, botoes) : null,
      K.partes('agenda.detalhes', a, { fechar: function () { j.fechar(); }, atualizar: function () { abrirDia(a.data, true); } }),
      K.formulario([{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }], { valores: a, acao: 'Salvar observações', enviar: function (d) { return anotar({ id: a.id, observacoes: d.observacoes }).then(function (r) { Object.assign(a, r); K.aviso('Observações salvas.'); abrirDia(a.data); }); } })]);
  }

  function reagendar(a, abrirDia, profissionais) {
    var gravar = gravadorAgenda('agenda.reagendar');
    var j = K.janela('Reagendar ' + a.clienteNome, [el('p', { class: 'vago' }, 'Hoje marcado para ' + quando(a) + '.')].concat(horarioComEncaixe({ servicoId: a.servicoId, duracaoMin: a.duracaoMin, ignorar: a.id, equipeId: a.equipeId }, 'Reagendar', function (data, hora, encaixe, quem) {
      return gravar({ id: a.id, data: data, hora: hora, encaixe: encaixe, equipeId: quem }).then(function (n) { j.fechar(); K.aviso('Reagendado para ' + curta(n.data) + ' às ' + n.horaInicio + '.'); abrirDia(n.data, true); });
    }, a.data, profissionais)));
  }
  function cancelar(a, abrirDia) {
    var gravar = gravadorAgenda('agenda.cancelar');
    var j = K.janela('Cancelar atendimento', [el('p', {}, a.clienteNome + ', ' + quando(a) + '. O horário volta a ficar livre.'),
      K.formulario([{ nome: 'motivo', rotulo: 'Motivo', limite: 300 }], { acao: 'Cancelar atendimento', enviar: function (d) { return gravar({ id: a.id, motivo: d.motivo }).then(function () { j.fechar(); K.aviso('Atendimento cancelado.'); abrirDia(a.data, true); }); } })]);
  }

  /* ---------- Serviços ---------- */
  function telaServicos(area) {
    var materiais = [];
    if (K.ativo('produtos')) K.api('produtos.listar').then(function (r) { materiais = r.itens.filter(function (p) { return p.tipo !== 'SERVICO' && !p.composicao.length && p.ativo; }).map(function (p) { return { valor: p.id, rotulo: p.nome + ' (' + p.unidade + ')' }; }); }).catch(function () { /* sem acesso a produtos: o serviço é editado sem os materiais */ });
    function abrir(s) {
      K.editar({ titulo: s ? s.nome : 'Novo serviço', rota: 'servicos.salvar', acao: 'Salvar serviço', feito: 'Serviço salvo.', valores: s || { ativo: true, intervaloMin: 0, ordem: 0, opcoes: [{ duracaoMin: 60, preco: '' }] }, aoSalvar: function (r) { tabela.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'descricao', rotulo: 'Descrição', tipo: 'area', limite: 500, ajuda: 'Aparece para o cliente no portal.' },
        { nome: 'opcoes', rotulo: 'Durações e preços', tipo: 'linhas', acrescentar: 'Adicionar duração', colunas: [{ nome: 'duracaoMin', rotulo: 'Minutos', tipo: 'inteiro' }, { nome: 'preco', rotulo: 'Preço (R$)', tipo: 'numero' }] },
        { nome: 'intervaloMin', rotulo: 'Intervalo depois do atendimento', tipo: 'inteiro', obrigatorio: true, ajuda: 'Em minutos, para arrumar o espaço antes do próximo.' }, { nome: 'ordem', rotulo: 'Ordem', tipo: 'inteiro', obrigatorio: true, ajuda: 'Os números menores aparecem primeiro.' },
        { nome: 'ativo', rotulo: 'Disponível para agendamento', tipo: 'booleano' }]
        .concat(materiais.length ? [{ nome: 'materiais', rotulo: 'Produtos usados em cada atendimento', tipo: 'linhas', acrescentar: 'Adicionar produto', ajuda: 'Saem do estoque quando o atendimento é marcado como realizado.', nova: function () { return { produtoId: materiais[0].valor, quantidade: '' }; }, colunas: [{ nome: 'produtoId', rotulo: 'Produto', opcoes: materiais }, { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'numero' }] }] : [])
        .concat(K.info().modulos.indexOf('pacotes') >= 0 ? [{ nome: 'soPacote', rotulo: 'Só em pacote', tipo: 'booleano', ajuda: 'Não aparece no portal. A equipe agenda para quem tem sessão livre no pacote.' }] : []) });
    }
    var criar = function () { abrir(); };
    area.append(K.topo('Serviços', '', K.botao('Novo serviço', criar, 'principal')));
    var tabela = K.registros(area, { buscar: function () { return K.api('servicos.listar'); }, ordenar: function (a, b) { return a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: {
      nome: ['serviço', 'serviços'], aoAbrir: abrir, vazio: { titulo: 'Nenhum serviço cadastrado', texto: 'Cadastre o que o cliente pode agendar, com duração e preço.', acao: { texto: 'Cadastrar serviço', fn: criar } }, colunas: [
        { rotulo: 'Nome', valor: function (s) { return s.nome; } }, { rotulo: 'Durações e preços', valor: function (s) { return s.opcoes.map(function (o) { return A.duracao(o.duracaoMin) + ' por ' + K.formato.dinheiro(o.preco); }).join('; '); } },
        { rotulo: 'Portal', valor: function (s) { return el('span', { class: 'etiqueta ' + (s.ativo && !s.soPacote ? 'certo' : '') }, !s.ativo ? 'Oculto' : s.soPacote ? 'Só em pacote' : 'Disponível'); } }] } });
  }

  /* ---------- Horários ---------- */
  function periodo(b) {
    var umDia = b.dataInicio === b.dataFim;
    if (!b.horaInicio && !b.horaFim) return umDia ? curta(b.dataInicio) + ', dia todo' : curta(b.dataInicio) + ' a ' + curta(b.dataFim);
    if (umDia) return curta(b.dataInicio) + (b.horaInicio ? ', das ' + b.horaInicio : ', do início do dia') + (b.horaFim ? ' às ' + b.horaFim : ' ao fim do dia');
    return curta(b.dataInicio) + (b.horaInicio ? ' às ' + b.horaInicio : '') + ' até ' + curta(b.dataFim) + (b.horaFim ? ' às ' + b.horaFim : '');
  }
  function telaHorarios(area) {
    var admin = K.pode('agenda', 'TUDO'), salvar = K.gravador('expediente.salvar'), hoje = iso(new Date());
    function bloquear(b) {
      var remover = K.gravador('bloqueios.excluir');
      K.editar({ titulo: b ? 'Bloqueio' : 'Bloquear horários', rota: 'bloqueios.salvar', acao: 'Salvar bloqueio', feito: 'Bloqueio salvo.', valores: b, aoSalvar: function (r) {
        tabela.trocar(r);
        if (r.conflitos.length) K.janela('Há atendimentos neste período', [el('p', {}, 'Eles continuam marcados. Reagende ou cancele pela agenda:'), el('ul', {}, r.conflitos.map(function (c) { return el('li', {}, c.clienteNome + ', ' + curta(c.data) + ' às ' + c.horaInicio); }))]);
      }, campos: [{ nome: 'dataInicio', rotulo: 'Primeiro dia', tipo: 'data', obrigatorio: true }, { nome: 'dataFim', rotulo: 'Último dia', tipo: 'data', ajuda: 'Deixe em branco para um dia só.' },
        { nome: 'horaInicio', rotulo: 'Das', tipo: 'hora', ajuda: 'Sem horários, o dia inteiro fica bloqueado.' }, { nome: 'horaFim', rotulo: 'Até as', tipo: 'hora' }, { nome: 'motivo', rotulo: 'Motivo', limite: 300, ajuda: 'Só a equipe vê.' }],
      extra: b ? [{ texto: 'Desbloquear', classe: 'perigo', acao: function (fechar, bt) { K.ocupar(bt, function () { return remover({ id: b.id }).then(function () { fechar(); tabela.retirar(b.id); K.aviso('Horários liberados.'); }).catch(function (e) { K.aviso(e.message, true); }); }); } }] : [] });
    }
    area.append(K.topo('Horários', '', K.botao('Bloquear horários', function () { bloquear(); }, 'principal')));
    var semana = el('section', { class: 'pilha', style: 'margin-bottom:2.5rem', 'data-visita': area.dataset.visita }), folgas = el('section', { class: 'pilha', 'data-visita': area.dataset.visita }, el('h2', {}, 'Bloqueios e folgas'));
    area.append(folgas, semana); semana.style.marginTop = '2.5rem';
    if (!admin) semana.append(el('h2', {}, 'Horários de atendimento'));
    K.carregar(semana, function () { return K.api('expediente.obter'); }, function (faixas) {
      if (!admin) return faixas.length ? el('ul', {}, faixas.map(function (f) { return el('li', {}, DIAS[f.dia] + ', das ' + f.inicio + ' às ' + f.fim); })) : el('p', { class: 'vago' }, 'Ainda não definidos.');
      return el('div', { class: 'quadro painel' }, K.formulario([{ nome: 'faixas', rotulo: 'Horários de atendimento', tipo: 'linhas', acrescentar: 'Adicionar faixa', ajuda: 'Para o intervalo do almoço, use duas faixas no mesmo dia. O último início é opcional: limita a hora em que um atendimento pode começar.',
        nova: function (u) { return u ? { dia: (Number(u.dia) + 1) % 7, inicio: u.inicio, fim: u.fim, ultimoInicio: u.ultimoInicio } : { dia: 1, inicio: '09:00', fim: '18:00' }; },
        colunas: [{ nome: 'dia', rotulo: 'Dia', opcoes: DIAS.map(function (d, i) { return { valor: i, rotulo: d }; }) }, { nome: 'inicio', rotulo: 'Das', tipo: 'hora' }, { nome: 'fim', rotulo: 'Até as', tipo: 'hora' }, { nome: 'ultimoInicio', rotulo: 'Último início', tipo: 'hora' }] }],
      { valores: { faixas: faixas }, acao: 'Salvar horários', enviar: function (d) { return salvar(d).then(function () { K.aviso('Horários salvos.'); }); } }));
    }, { memoria: false, reserva: true });
    var tabela = K.registros(folgas, { buscar: function () { return K.api('bloqueios.listar').then(function (r) { return r.filter(function (b) { return b.dataFim >= hoje; }); }); }, ordenar: function (a, b) { return a.dataInicio < b.dataInicio ? -1 : 1; }, lista: {
      nome: ['bloqueio', 'bloqueios'], aoAbrir: bloquear, vazio: { titulo: 'Nenhum bloqueio', texto: 'Folgas, férias e compromissos entram aqui e somem do portal.' },
      colunas: [{ rotulo: 'Período', valor: periodo }, { rotulo: 'Motivo', valor: function (b) { return b.motivo; } }] } });
  }

  K.modulo({ nome: 'agenda', tabelas: { SERVICOS: 'Serviços', EXPEDIENTE: 'Horários de atendimento', BLOQUEIOS: 'Bloqueios', AGENDAMENTOS: 'Agendamentos' }, acoes: { TROCAR_PROFISSIONAL: 'Trocou o profissional', REAGENDAR: 'Reagendou', CANCELAR: 'Cancelou', SITUACAO: 'Mudou a situação' }, telas: [
    { rota: 'agenda', grupo: 'Atendimento', titulo: 'Agenda', icone: 'agenda', primeira: true, mostrar: telaAgenda },
    { rota: 'servicos', grupo: 'Atendimento', titulo: 'Serviços', icone: 'servico', perfis: ['ADMIN'], mostrar: telaServicos },
    { rota: 'horarios', grupo: 'Atendimento', titulo: 'Horários', icone: 'relogio', mostrar: telaHorarios }] });
})();
;
/* visitas.js */
/* visitas.js — o dia de quem cuida: rota, chegada, tarefas, fotos e saída. Funciona sem internet depois de aberta. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, fila = K.fila('campo'), locais = {};
  var SIT = { MARCADA: ['A fazer', ''], EM_ANDAMENTO: ['Em andamento', 'alerta'], FEITA: ['Feita', 'certo'], CANCELADA: ['Cancelada', ''] };
  function etiqueta(v) { return K.etiqueta(SIT[v.situacao][0], SIT[v.situacao][1]); }
  function pode() { return K.pode('visitas', 'EDITAR'); }
  function hora(iso) { return (iso || '').slice(11, 16); }
  function nomes(l) { var n = l.map(function (a) { return a.nome; }); return n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1] : n[0] || ''; }
  function mapa(destino) { return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destino); }
  function externo(texto, href, classe) { return el('a', { class: 'botao ' + (classe || ''), href: href, target: '_blank', rel: 'noopener' }, texto); }
  function diaDaSemana(iso) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' }); }
  function somar(iso, n) { return new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10); }

  /** O que está na fila muda o que a tela mostra: chegada e saída valem na hora em que a pessoa tocou. */
  function comFila(v) {
    fila.itens().forEach(function (x) {
      if (x.dados.id !== v.id) return;
      if (x.rota === 'visitas.chegada' && v.situacao === 'MARCADA') { v.situacao = 'EM_ANDAMENTO'; v.chegada = x.dados.quando; v.semServidor = true; }
      if (x.rota === 'visitas.relatar') v.relato = x.dados.relato;
      if (x.rota === 'visitas.foto') { locais[x.dados.ref] = 'data:image/jpeg;base64,' + x.dados.base64; if (!(v.fotos || []).some(function (f) { return f.ref === x.dados.ref; })) v.fotos = (v.fotos || []).concat({ ref: x.dados.ref }); }
      if (x.rota === 'visitas.saida' && v.situacao === 'EM_ANDAMENTO') { v.situacao = 'FEITA'; v.saida = x.dados.quando; v.relato = x.dados.relato; v.semServidor = true; }
    });
    return v;
  }

  /**
   * Ficha de uma visita ou de um dia de hospedagem, na própria tela. op: { voltar() }.
   */
  function abrir(area, id, op) {
    var visita = area.dataset.visita, n = 0, lugar = el('div', { tabindex: '-1' }); area.replaceChildren(lugar); scrollTo(0, 0); buscar();
    function buscar(pronta) { lugar.replaceChildren(); lugar.dataset.visita = visita + 'v' + (++n); K.carregar(lugar, function () { return pronta ? Promise.resolve(pronta) : K.api('visitas.obter', { id: id }); }, function (v) { return montar(comFila(v)); }, { memoria: false, reserva: true }); lugar.focus({ preventScroll: true }); }
    function aqui() { return area.contains(lugar) && lugar.isConnected; }
    function montar(v) {
      var hosp = v.tipo === 'HOSPEDAGEM', andando = v.situacao === 'EM_ANDAMENTO', edita = pode(), ck = v.checklist && andando && edita && K.checklist ? K.checklist.preencher(v.checklist) : null;
      var acoes = el('div', { class: 'acoes' }), relato, fotos = (v.fotos || []).slice(), lugarFotos = el('div');
      function chegar() { fila.por('visitas.chegada', { id: v.id, quando: K.momento() }, { aoEnviar: function (r) { if (aqui() && !(v.checklist && r.situacao === 'EM_ANDAMENTO' && r.checklist && !r.checklist.feitos)) buscar(r); } }); var x = comFila(Object.assign({}, v)); buscar(x); }
      function pintar() { lugarFotos.replaceChildren(fotos.length ? K.fotos(fotos.map(function (f) { return { id: f.id, ref: f.ref, local: locais[f.ref] }; }), { imagem: function (i) { return K.api('visitas.imagem', { id: i }); }, auto: v.situacao === 'FEITA', tirar: andando && edita ? function (ref) { fotos = fotos.filter(function (f) { return f.ref !== ref; }); fila.por('visitas.fotoTirar', { id: v.id, ref: ref }); pintar(); } : null }) : ''); }
      function guardarRelato() { fila.por('visitas.relatar', { id: v.id, relato: relato.value.trim() }, { junta: 'relato|' + v.id }); }
      function terminar() {
        if (ck && ck.mostrarFalta()) return;
        fila.itens().forEach(function (x) { if (x.rota === 'visitas.relatar' && x.dados.id === v.id) fila.descartar(x.id); }); // a saída já leva o relato
        fila.por('visitas.saida', { id: v.id, quando: K.momento(), relato: relato.value.trim() }, { aoEnviar: function (r) { if (aqui()) buscar(r); K.aviso(hosp ? 'Registro do dia fechado.' : 'Visita encerrada.'); } });
        buscar(comFila(Object.assign({}, v)));
        fila.enviar().then(function () { var p = fila.pendentes(); if (!aqui()) return; if (p.erros.length) buscar(); else if (p.faltam) K.aviso('Guardado no aparelho. Vai sozinho quando houver internet.'); });
      }
      pintar();
      if (edita && v.situacao === 'MARCADA' && v.data <= K.hoje()) acoes.append(K.botao(hosp ? 'Começar o registro do dia' : 'Cheguei', chegar, 'principal'));
      if (andando) {
        relato = el('textarea', { class: 'entrada', id: 'relato-' + v.id, maxlength: 1500, rows: 4, onchange: guardarRelato, disabled: !edita }); relato.value = v.relato || '';
        if (edita) acoes.append(K.botao(hosp ? 'Fechar o dia' : 'Terminei', terminar, 'principal'));
      }
      if (v.situacao === 'FEITA' && !v.semServidor && v.link) {
        var link = K.linkPublico(v.link), texto = v.mensagem.replace('{link}', link);
        acoes.append(K.botao('Ver como o tutor', function () { K.verPublico(v.link); })); acoes.append(K.botao('Copiar mensagem', function () { K.copiar(texto); })); if (v.whatsapp) acoes.append(externo('Avisar o tutor', K.whatsapp(v.whatsapp, texto), 'principal'));
      }
      function quadro(t, filhos) { return el('section', { class: 'quadro ck-secao' }, t ? el('h2', {}, t) : null, filhos); }
      return el('div', { class: 'pilha ck-tela' }, el('div', {}, K.botao('Voltar', op.voltar, 'liso'), K.topo(nomes(v.animais), v.clienteNome + ', ' + data(v.data) + (hosp ? ', ' + v.espacoNome : ' às ' + v.hora), etiqueta(v))), K.faixaFila(fila), v.situacao === 'MARCADA' && acoes.firstChild ? acoes : null,
        quadro('', [K.fichas([[hosp ? '' : 'Endereço', hosp ? '' : v.endereco], ['Duração', hosp || !v.duracaoMin ? '' : v.duracaoMin + ' minutos'], ['Cuidador', v.equipeNome], ['Chave', v.chave === 'RECEBIDA' ? 'Está com a gente' : v.chave === 'DEVOLVIDA' ? 'Já devolvida' : ''], ['Acesso à casa', hosp ? '' : v.acesso], ['Observações', v.observacoes], [hosp ? 'Início' : 'Chegada', hora(v.chegada)], [hosp ? 'Fim' : 'Saída', hora(v.saida)], ['Motivo', v.motivo]]),
          el('div', { class: 'acoes', style: 'justify-content:flex-start' }, !hosp && v.mapa ? externo('Abrir no mapa', mapa(v.mapa)) : null, v.whatsapp ? externo('WhatsApp do tutor', K.whatsapp(v.whatsapp)) : null)]),
        v.fichas.map(function (a) { var x = K.animal.rotina(a); return el('details', { class: 'quadro ck-secao ficha-animal', open: v.situacao !== 'FEITA' && v.fichas.length === 1 }, el('summary', {}, K.animal.retrato(a), el('span', {}, el('strong', {}, a.nome), el('small', {}, K.animal.descricao(a)), (a.remediosHoje || []).length ? el('small', { class: 'cuidado' }, 'Remédio: ' + a.remediosHoje.map(function (r) { return r.nome + ', ' + r.horarios; }).join('; ')) : null, a.saude ? el('small', { class: 'cuidado' }, 'Tem observação de saúde') : null)), x.children.length ? x : el('p', { class: 'vago' }, 'Ficha sem orientações. Complete em Animais.')); }),
        andando && v.semServidor && !v.checklist && K.ativo('checklist') ? el('p', { class: 'recado neutro' }, 'A lista de tarefas aparece assim que a chegada for enviada.') : null, v.situacao === 'FEITA' && v.semServidor && v.checklist ? el('p', { class: 'recado neutro' }, 'As tarefas respondidas aparecem aqui assim que forem enviadas.') : ck ? ck.elemento : v.checklist && v.situacao !== 'MARCADA' && K.checklist ? K.checklist.mostrar(v.checklist) : null,
        andando ? quadro('Para o tutor', [el('div', { class: 'campo' }, el('label', { for: 'relato-' + v.id }, 'Como foi'), relato), lugarFotos, edita ? el('div', {}, K.botaoFoto('Tirar foto', function (u) { if (fotos.length >= 10) return K.aviso('Até 10 fotos por visita.', true); var ref = crypto.randomUUID ? crypto.randomUUID() : 'v' + Date.now() + Math.random().toString(36).slice(2, 8); locais[ref] = u; fotos.push({ ref: ref }); fila.por('visitas.foto', { id: v.id, ref: ref, base64: u.slice(u.indexOf(',') + 1) }); pintar(); })) : null]) : v.situacao === 'FEITA' && (v.relato || fotos.length) ? quadro('Para o tutor', [v.relato ? el('p', { class: 'texto-livre' }, v.relato) : null, lugarFotos]) : null, v.situacao === 'MARCADA' ? null : acoes);
    }
  }
  K.visita = { abrir: abrir, etiqueta: etiqueta, nomes: nomes, SIT: SIT };

  /** Na casa do tutor pode não haver sinal: as visitas de hoje ficam prontas no aparelho. */
  function deixarPronto(r) { return K.manterVarias('visitas.obter', r.itens.filter(function (v) { return v.situacao === 'MARCADA' || v.situacao === 'EM_ANDAMENTO'; }).slice(0, 15).map(function (v) { return { id: v.id }; })); }

  function tela(area) {
    var dia = K.hoje(), quem = '', visita = area.dataset.visita, n = 0; lista();
    function lista() {
      var campo = el('input', { type: 'date', class: 'entrada', id: 'vis-dia', value: dia, onchange: function () { if (campo.value) { dia = campo.value; ver(); } } }), titulo = el('h2', { class: 'dia-nome', role: 'status' }), lugar = el('div'), filtro = el('div');
      function ir(x) { dia = x; campo.value = x; ver(); }
      area.dataset.visita = visita; area.replaceChildren(K.topo('Visitas'), K.faixaFila(fila), el('div', { class: 'periodo dia-barra' }, el('div', {}, el('label', { for: 'vis-dia' }, 'Dia'), campo), el('div', { class: 'acoes periodo-atalhos' }, K.botao('Anterior', function () { ir(somar(dia, -1)); }), K.botao('Hoje', function () { ir(K.hoje()); }), K.botao('Próximo', function () { ir(somar(dia, 1)); })), filtro), titulo, lugar); ver();
      function ver() {
        titulo.textContent = (dia === K.hoje() ? 'Hoje, ' : '') + diaDaSemana(dia); lugar.replaceChildren(); lugar.dataset.visita = visita + 'd' + (++n);
        K.carregar(lugar, function () { return K.api('visitas.dia', { data: dia, equipeId: quem }); }, function (r) {
          if (r.equipe.length && !filtro.firstChild) { var s = el('select', { class: 'entrada', id: 'vis-quem', onchange: function () { quem = s.value; ver(); } }, el('option', { value: '' }, 'Todos'), r.equipe.map(function (e) { return el('option', { value: e.id }, e.nome); })); s.value = quem; filtro.append(el('label', { for: 'vis-quem' }, 'Cuidador'), s); }
          if (r.semLigacao) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Seu usuário não está ligado à Equipe'), el('p', {}, 'Peça a quem administra para colocar na sua ficha, em Equipe, o mesmo e-mail que você usa para entrar.'));
          if (!r.itens.length) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Nenhuma visita neste dia'), el('p', {}, r.soMinhas ? 'Aparecem aqui as visitas marcadas para você.' : 'As visitas são criadas quando uma reserva é confirmada.'));
          if (dia === K.hoje()) deixarPronto(r);
          var itens = r.itens.map(comFila), faltam = itens.filter(function (v) { return v.situacao === 'MARCADA' && v.mapa; });
          return el('div', { class: 'pilha' }, faltam.length > 1 ? el('div', {}, externo('Ver a rota no mapa', 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(faltam[faltam.length - 1].mapa) + '&waypoints=' + encodeURIComponent(faltam.slice(0, -1).slice(0, 9).map(function (v) { return v.mapa; }).join('|')))) : null, el('ol', { class: 'visitas-dia' }, itens.map(function (v) {
            return el('li', { class: 'quadro visita ' + v.situacao.toLowerCase() }, el('div', { class: 'visita-hora' }, el('strong', {}, v.hora), el('small', {}, v.duracaoMin + ' min')), el('div', { class: 'visita-corpo' }, el('button', { type: 'button', class: 'abrir', onclick: function () { abrir(area, v.id, { voltar: lista }); } }, nomes(v.animais)), el('p', { class: 'vago' }, v.clienteNome + (v.equipeNome ? ', com ' + v.equipeNome : '')), v.endereco ? el('p', {}, v.endereco) : null, v.motivo ? el('p', { class: 'vago' }, v.motivo) : null),
              el('div', { class: 'visita-lado' }, etiqueta(v), v.chegada ? el('small', { class: 'vago' }, hora(v.chegada) + (v.saida ? ' a ' + hora(v.saida) : '')) : null), v.situacao === 'MARCADA' && v.mapa ? externo('Mapa', mapa(v.mapa), 'liso') : null);
          })));
        });
      }
    }
  }
  K.modulo({ nome: 'visitas', tabelas: { VISITAS: 'Visitas', RESERVAS: 'Reservas' }, acoes: { CHEGAR: 'Chegou', SAIR: 'Saiu', RELATAR: 'Relatou', ENTRAR: 'Deu entrada', CHAVE: 'Mudou a chave', ENCERRAR: 'Encerrou' }, telas: [{ rota: 'visitas', grupo: 'Atendimento', titulo: 'Visitas', icone: 'mapa', manter: function () { K.manter('visitas.dia', { data: K.hoje(), equipeId: '' }).then(deixarPronto).catch(function () { /* busca ao abrir */ }); }, mostrar: tela }] });
})();
;
/* visitas_reservas.js */
/* visitas_reservas.js — pedido, preço, confirmação e acompanhamento de cada reserva. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data, SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var SIT = { AGUARDANDO: ['A confirmar', 'alerta'], CONFIRMADA: ['Confirmada', 'certo'], CONCLUIDA: ['Concluída', ''], CANCELADA: ['Cancelada', ''] };
  function pode() { return K.pode('visitas', 'EDITAR'); }
  function etiqueta(r) { return K.etiqueta(SIT[r.situacao][0], SIT[r.situacao][1]); }
  function comOpcoes(fn) { return function (ev) { K.ocupar(ev && ev.currentTarget || el('button'), function () { return K.api('reservas.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function externo(texto, href, classe) { return el('a', { class: 'botao ' + (classe || ''), href: href, target: '_blank', rel: 'noopener' }, texto); }
  function conta(c, combinado) { return el('ul', { class: 'pagos conta-reserva' }, c.linhas.map(function (l) { return el('li', {}, el('span', {}, l.texto, el('small', {}, l.detalhe)), el('span', {}, dinheiro(l.total))); }), combinado !== null && combinado !== undefined && combinado !== c.soma ? el('li', {}, el('span', {}, 'Valor combinado', el('small', {}, 'No lugar da conta acima')), el('span', {}, dinheiro(combinado))) : null, el('li', { class: 'soma' }, el('strong', {}, 'Total'), el('strong', {}, dinheiro(c.total)))); }
  /** Horário ocupado ou sem vaga não é erro definitivo: a pessoa pode insistir. */
  function insistir(gravar, dados) { return gravar(dados).catch(function (e) { if (!/já ocupado|não tem vaga/.test(e.message)) throw e; return K.confirmar('Marcar mesmo assim?', e.message, 'Marcar mesmo assim').then(function (sim) { if (!sim) throw e; return gravar(Object.assign({}, dados, { encaixe: true })); }); }); }

  function tela(area) {
    var itens = [], filtro = 'ATIVAS', lugar = el('div'), FILTROS = [['ATIVAS', 'Em andamento'], ['CONCLUIDA', 'Concluídas'], ['CANCELADA', 'Canceladas']];
    var abas = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, FILTROS.map(function (f) { return el('button', { type: 'button', 'aria-pressed': String(f[0] === filtro), onclick: function (ev) { filtro = f[0]; abas.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); desenhar(); } }, f[1]); }));
    area.append(K.topo('Reservas', '', pode() ? K.botao('Nova reserva', comOpcoes(tutor), 'principal') : null), abas);
    K.carregar(area, function () { return K.api('reservas.listar'); }, function (r) { itens = r; desenhar(); return lugar; });
    function desenhar() {
      var ativas = filtro === 'ATIVAS';
      lugar.replaceChildren(K.lista({ itens: itens.filter(function (r) { return ativas ? r.situacao === 'AGUARDANDO' || r.situacao === 'CONFIRMADA' : r.situacao === filtro; }).sort(function (a, b) { return (a.de < b.de ? -1 : a.de > b.de ? 1 : 0) * (ativas ? 1 : -1); }), nome: ['reserva', 'reservas'], buscar: true, aoAbrir: function (r) { abrir(r.id); }, vazio: { titulo: ativas ? 'Nenhuma reserva em andamento' : 'Nada aqui', texto: ativas ? 'Informe o período, os horários e os animais: o sistema calcula o total e cria as visitas.' : 'As reservas encerradas aparecem nesta lista.', acao: ativas && pode() ? { texto: 'Nova reserva', fn: comOpcoes(tutor) } : null }, colunas: [
        { rotulo: 'Animais', valor: function (r) { return K.visita.nomes(r.animais); } }, { rotulo: 'Tutor', valor: function (r) { return r.clienteNome; } }, { rotulo: 'Período', curto: true, valor: function (r) { return data(r.de) + (r.ate !== r.de ? ' a ' + data(r.ate) : ''); } }, { rotulo: 'O que é', valor: function (r) { return r.tipo === 'HOSPEDAGEM' ? 'Hospedagem, ' + r.espacoNome : 'Visitas às ' + r.horarios.join(' e '); } }, { rotulo: 'Feitas', numero: true, valor: function (r) { return r.marcadas ? r.feitas + ' de ' + r.marcadas : ''; } }, { rotulo: 'Total', numero: true, valor: function (r) { return dinheiro(r.total); } }, { rotulo: 'Situação', valor: function (r) { return el('span', { class: 'etiquetas' }, etiqueta(r), r.chave === 'RECEBIDA' ? K.etiqueta('Com chave') : null); } }] }));
    }
    function trocar(r) { itens = itens.filter(function (x) { return x.id !== r.id; }).concat(r); desenhar(); }

    /* Primeiro o tutor: os animais dele vêm em seguida. */
    function tutor(o) {
      if (!o.tutores.length) return K.aviso('Cadastre o tutor antes, em ' + K.termo('Clientes') + '.', true);
      var j, f = K.formulario([{ nome: 'clienteId', rotulo: 'Tutor', tipo: 'busca', obrigatorio: true, itens: o.tutores.map(function (t) { return { id: t.id, nome: t.nome, detalhe: K.formato.telefone(t.whatsapp) }; }) }], { acao: 'Continuar', enviar: function (d) {
        var t = o.tutores.find(function (x) { return x.id === d.clienteId; }); if (!t.animais.length) { var e = new Error('Tutor: cadastre antes os animais de ' + t.nome + ', em Animais.'); e.codigo = 'VALIDACAO'; throw e; } j.fechar(); formulario(o, t);
      } }); j = K.janela('Nova reserva', f);
    }
    function formulario(o, t, r, feito) {
      if (!r && o.hospedagem && !o.espacos.length) K.aviso('Para hospedar, cadastre antes um espaço em Hospedagem.');
      var resumo = el('div', { 'aria-live': 'polite' }), tempo, vez = 0, f, visitaSo = function (d) { return d.tipo !== 'HOSPEDAGEM'; }, hospSo = function (d) { return d.tipo === 'HOSPEDAGEM'; };
      function preparar(d) { d.clienteId = t.id; if (r) d.id = r.id; if (!d.tipo) d.tipo = 'VISITA'; d.dias = (d.dias || []).map(Number); d.horarios = d.horarios.map(function (h) { return h.hora; }); delete d.resumo; return d; }
      function calcular() {
        clearTimeout(tempo); tempo = setTimeout(function () {
          if (!f.isConnected) return; var d = preparar(f.ler()), minha = ++vez;
          if (!d.animais.length || !d.de || !d.ate || d.tipo === 'VISITA' && !d.horarios.filter(Boolean).length || d.tipo === 'HOSPEDAGEM' && !d.espacoId) return resumo.replaceChildren(el('p', { class: 'vago' }, 'Preencha o período para ver o total.'));
          K.api('reservas.calcular', d).then(function (c) { if (minha === vez) resumo.replaceChildren(conta(c, K.lerNumero(d.combinado) || d.combinado === '0' ? c.total : null)); }).catch(function (e) { if (minha === vez) resumo.replaceChildren(el('p', { class: 'vago' }, e.message)); });
        }, 500);
      }
      var gravar = K.gravador('reservas.salvar'), j;
      f = K.formulario((o.hospedagem ? [{ nome: 'tipo', rotulo: 'O que é', obrigatorio: true, opcoes: [{ valor: 'VISITA', rotulo: 'Visitas na casa do tutor' }, { valor: 'HOSPEDAGEM', rotulo: 'Hospedagem no nosso espaço' }] }] : []).concat([{ nome: 'animais', rotulo: 'Animais', tipo: 'marcas', opcoes: t.animais.map(function (a) { return { valor: a.id, rotulo: a.nome }; }) }, { nome: 'de', rotulo: 'De', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'ate', rotulo: 'Até', tipo: 'data', meia: true, obrigatorio: true },
        { nome: 'horarios', rotulo: 'Horários', tipo: 'linhas', acrescentar: 'Adicionar horário', ajuda: 'Uma visita em cada horário, todos os dias.', quando: visitaSo, colunas: [{ nome: 'hora', rotulo: 'Hora', tipo: 'hora' }] }, { nome: 'duracaoMin', rotulo: 'Duração (minutos)', tipo: 'inteiro', meia: true, obrigatorio: true, quando: visitaSo }], o.usaKm ? [{ nome: 'km', rotulo: 'Km rodados por visita', tipo: 'numero', meia: true, quando: visitaSo }] : [],
        [{ nome: 'dias', rotulo: 'Dias da semana', tipo: 'marcas', ajuda: 'Nenhum marcado: todos os dias.', opcoes: SEMANA.map(function (s, n) { return { valor: String(n), rotulo: s }; }), quando: visitaSo }], o.hospedagem ? [{ nome: 'espacoId', rotulo: 'Espaço', obrigatorio: true, opcoes: o.espacos.map(function (e) { return { valor: e.id, rotulo: e.nome + ', ' + e.vagas + (e.vagas === 1 ? ' vaga' : ' vagas') }; }), quando: hospSo }] : [], o.equipe.length ? [{ nome: 'equipeId', rotulo: 'Cuidador', opcoes: o.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : [],
        [{ nome: 'acesso', rotulo: 'Chave e acesso à casa', tipo: 'area', limite: 500, quando: visitaSo, ajuda: 'Onde está a chave, com quem falar na portaria. Não escreva senha de alarme ou de porta: combine por telefone.' }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }, { nome: 'combinado', rotulo: 'Valor combinado', tipo: 'numero', ajuda: 'Só se for diferente da conta abaixo.' }, { nome: 'resumo', rotulo: 'Total', tipo: 'proprio', criar: function () { return { elemento: resumo, ler: function () { return ''; } }; } }]),
        { valores: r ? Object.assign({}, r, { animais: r.animais.map(function (a) { return a.id; }), horarios: r.horarios.map(function (h) { return { hora: h }; }), dias: r.dias.map(String), duracaoMin: r.duracaoMin || o.duracao }) : { tipo: 'VISITA', animais: t.animais.map(function (a) { return a.id; }), horarios: [{ hora: '' }], duracaoMin: o.duracao, de: K.hoje(), ate: K.hoje() }, acao: r ? 'Salvar alterações' : 'Salvar reserva', enviar: function (d) { return insistir(gravar, preparar(d)).then(function (n) { j.fechar(); K.aviso(r ? 'Reserva alterada.' : 'Reserva salva. Falta confirmar.'); trocar(n); if (feito) feito(n); else abrir(n.id, n); }); } });
      f.addEventListener('input', calcular); f.addEventListener('change', calcular); f.addEventListener('click', calcular);
      j = K.janela(r ? 'Alterar reserva' : 'Reserva para ' + t.nome, f, { larga: true, podeFechar: function () { return f.alterado() ? K.confirmar('Descartar o que foi digitado?', 'As alterações ainda não foram salvas.', 'Descartar', true) : true; } }); calcular();
    }

    function abrir(id, pronta) {
      K.detalhe('Reserva', function () { return pronta ? Promise.resolve(pronta) : K.api('reservas.obter', { id: id }); }, function (r, j) {
        var b = [], hosp = r.tipo === 'HOSPEDAGEM', ativa = r.situacao === 'AGUARDANDO' || r.situacao === 'CONFIRMADA', comecou = !!r.entradaEm || r.visitas.some(function (v) { return v.situacao === 'FEITA' || v.situacao === 'EM_ANDAMENTO'; });
        function mudou(n, texto) { j.mostrar(n); trocar(n); if (texto) K.aviso(texto); }
        if (pode() && r.situacao === 'AGUARDANDO') b.push(K.botao('Confirmar reserva', function () { confirmar(r, function (n) { mudou(n, 'Reserva confirmada.'); (n.avisos || []).forEach(function (a) { K.aviso(a, true); }); }); }, 'principal'));
        if (r.situacao === 'AGUARDANDO') { b.push(K.botao('Copiar proposta', function () { K.copiar(r.proposta); })); if (r.whatsapp) b.push(externo('Mandar no WhatsApp', K.whatsapp(r.whatsapp, r.proposta))); }
        if (r.situacao === 'CONFIRMADA' || r.situacao === 'CONCLUIDA') b.push(K.botao('Página do tutor', function () { K.verPublico(r.link); }), K.botao('Copiar endereço', function () { K.copiar(K.linkPublico(r.link)); }));
        if (pode() && ativa && !comecou) b.push(K.botao('Alterar', comOpcoes(function (o) { formulario(o, o.tutores.find(function (t) { return t.id === r.clienteId; }) || { id: r.clienteId, nome: r.clienteNome, animais: r.animais }, r, function (n) { j.mostrar(n); }); })), K.botao('Cancelar reserva', function () { K.pedirMotivo({ titulo: 'Cancelar a reserva?', texto: 'As visitas marcadas e as contas a receber são canceladas.', rota: 'reservas.cancelar', dados: { id: r.id }, acao: 'Cancelar reserva', feito: function (n) { mudou(n, 'Reserva cancelada.'); } }); }, 'perigo'));
        if (K.pode('visitas', 'TUDO') && r.situacao === 'CONFIRMADA' && comecou) b.push(K.botao('Encerrar antes do fim', function () { K.editar({ titulo: 'Encerrar antes do fim', rota: 'reservas.encerrar', acao: 'Encerrar reserva', feito: 'Reserva encerrada.', valores: { valor: r.total }, antes: el('p', {}, 'O que ainda não foi feito é cancelado. O valor final diminui só o que falta receber.'), preparar: function (d) { d.id = r.id; return d; }, aoSalvar: function (n) { mudou(n); }, campos: [{ nome: 'valor', rotulo: 'Valor final', tipo: 'numero', obrigatorio: true }, { nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 300 }] }); }));
        function chave(para, texto) { return K.botao(texto, K.executar('reservas.chave', { id: r.id, para: para }, function (n) { mudou(n, 'Chave atualizada.'); }), 'liso'); }
        return [el('div', {}, el('h3', {}, K.visita.nomes(r.animais)), el('p', { class: 'vago' }, 'Tutor: ' + r.clienteNome)), K.fichas([['Situação', etiqueta(r)], ['O que é', hosp ? 'Hospedagem, ' + r.espacoNome : 'Visitas de ' + r.duracaoMin + ' minutos'], ['Período', data(r.de) + ' a ' + data(r.ate)], ['Horários', r.horarios.join(', ')], ['Dias', r.dias.map(function (d) { return SEMANA[d]; }).join(', ')], ['Cuidador', r.equipeNome], ['Acesso à casa', r.acesso], ['Observações', r.observacoes], ['Entrada', K.formato.dataHora(r.entradaEm)], ['Saída', K.formato.dataHora(r.saidaEm)], ['Veio junto', r.pertences], ['Motivo', r.motivo]]),
          hosp || !pode() || r.situacao === 'AGUARDANDO' || r.situacao === 'CANCELADA' ? null : el('div', { class: 'secao-topo' }, el('span', {}, r.chave === 'RECEBIDA' ? 'Chave do tutor com a gente desde ' + data(r.chaveEm) : r.chave === 'DEVOLVIDA' ? 'Chave devolvida em ' + data(r.chaveEm) : 'Chave do tutor não está com a gente'), r.chave === 'RECEBIDA' ? chave('DEVOLVIDA', 'Devolvi a chave') : r.chave ? null : chave('RECEBIDA', 'Recebi a chave')),
          b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null, el('section', { class: 'secao' }, el('h3', {}, 'Valor'), conta(Object.assign({}, r.calculo, { total: r.total }), r.combinado)),
          r.visitas.length ? el('section', { class: 'secao' }, el('h3', {}, hosp ? 'Dias' : 'Visitas'), el('ul', { class: 'pagos' }, r.visitas.map(function (v) { return el('li', {}, el('span', {}, data(v.data) + (hosp ? '' : ' às ' + v.hora), v.equipeNome ? el('small', {}, v.equipeNome) : null), el('span', { class: 'lado' }, K.visita.etiqueta(v), pode() && !hosp && v.situacao === 'MARCADA' && r.situacao === 'CONFIRMADA' ? [K.botao('Mudar', comOpcoes(function (o) { mudar(o, v); }), 'liso'), K.botao('Cancelar', function () { K.pedirMotivo({ titulo: 'Cancelar esta visita?', texto: data(v.data) + ' às ' + v.hora + '. O valor da reserva não muda.', rota: 'visitas.cancelar', dados: { id: v.id }, acao: 'Cancelar visita', feito: refazer }); }, 'liso')] : null)); }))) : null];
        function refazer() { K.api('reservas.obter', { id: r.id }).then(function (n) { mudou(n, 'Visita atualizada.'); }); }
        function mudar(o, v) {
          var gravar = K.gravador('visitas.mudar'), m, f = K.formulario([{ nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'hora', rotulo: 'Hora', tipo: 'hora', meia: true, obrigatorio: true }].concat(o.equipe.length ? [{ nome: 'equipeId', rotulo: 'Cuidador', opcoes: o.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : []), { valores: v, acao: 'Salvar', enviar: function (d) { d.id = v.id; return insistir(gravar, d).then(function () { m.fechar(); refazer(); }); } }); m = K.janela('Mudar visita', f);
        }
      }, { larga: true });
    }
    function confirmar(r, feito) {
      var gravar = K.gravador('reservas.confirmar'), j, cobra = r.sugestao.cobra && r.total > 0;
      var f = K.formulario(cobra ? [{ nome: 'entrada', rotulo: 'Sinal', tipo: 'numero', meia: true, ajuda: 'Zero ou em branco: sem sinal.' }, { nome: 'parcelas', rotulo: 'Parcelas do restante', tipo: 'inteiro', meia: true, obrigatorio: true }, { nome: 'primeiro', rotulo: 'Vencimento do restante', tipo: 'data', obrigatorio: true }] : [], { valores: { entrada: r.sugestao.entrada, parcelas: 1, primeiro: r.sugestao.primeiro }, acao: 'Confirmar reserva', enviar: function (d) { d.id = r.id; return insistir(gravar, d).then(function (n) { j.fechar(); feito(n); }); } });
      j = K.janela('Confirmar reserva', [el('p', {}, 'Total de ' + dinheiro(r.total) + '. ' + (r.tipo === 'HOSPEDAGEM' ? 'A vaga fica reservada' : 'As visitas entram na agenda') + (cobra ? ' e a conta vai para A receber.' : '.')), f]);
    }
  }
  K.modulo({ nome: 'visitas', telas: [{ rota: 'reservas', grupo: 'Atendimento', titulo: 'Reservas', icone: 'reserva', mostrar: tela }] });
})();
;
/* visitas_semrede.js */
/* visitas_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('visitas', function (h) {
    return [['reservas.listar'], ['reservas.opcoes']].concat(h.dias(-1, 3).map(function (d) { return ['visitas.dia', { data: d, equipeId: '' }]; }));
  }, function (h, ler) {
    return [0, 1].reduce(function (r, n) { return r.concat(ler('visitas.dia', { data: h.somar(h.hoje, n), equipeId: '' }).itens); }, []).map(function (v) { return ['visitas.obter', { id: v.id }]; })
      .concat(K.pode('visitas', 'TUDO') ? ler('reservas.listar').slice(0, 80).map(function (x) { return ['reservas.obter', { id: x.id }]; }) : []);
  });
})();
;
/* hospedagem.js */
/* hospedagem.js — quem chega, quem está, quem sai e as vagas dos próximos dias. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function pode() { return K.pode('hospedagem', 'EDITAR'); }
  function tela(area) {
    var visita = area.dataset.visita, n = 0; quadro();
    function quadro(pronto) { var lugar = el('div', { 'data-visita': visita + 'h' + (++n) }); area.dataset.visita = visita; area.replaceChildren(K.topo('Hospedagem', '', K.pode('hospedagem', 'TUDO') ? K.botao('Novo espaço', function () { espaco(); }) : null), lugar); K.carregar(lugar, function () { return pronto ? Promise.resolve(pronto) : K.api('hospedagem.quadro', {}); }, montar); }
    function espaco(e) { K.editar({ titulo: e ? e.nome : 'Novo espaço', rota: 'hospedagem.espacoSalvar', acao: 'Salvar espaço', feito: 'Espaço salvo.', valores: e || { vagas: 1, ativo: true }, aoSalvar: function () { quadro(); }, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 60, ajuda: 'Exemplo: Sala dos gatos, Canil 1.' }, { nome: 'vagas', rotulo: 'Vagas', tipo: 'inteiro', obrigatorio: true, ajuda: 'Quantos animais cabem por noite.' }, { nome: 'observacoes', rotulo: 'Observações', limite: 300 }, { nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }] }); }
    function hospede(r, botoes) {
      return el('li', { class: 'hospede' }, el('span', { class: 'retratos' }, r.animais.map(function (a) { return K.animal.retrato(a); })), el('div', {}, el('strong', {}, K.visita.nomes(r.animais)), el('small', {}, 'Tutor: ' + r.clienteNome + '. ' + r.espacoNome + '. ' + (r.entradaEm ? 'Sai em ' : 'Fica até ') + data(r.ate)), r.pertences ? el('small', {}, 'Veio junto: ' + r.pertences) : null), el('span', { class: 'lado' }, botoes));
    }
    function montar(q) {
      if (q.semLigacao) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Seu usuário não está ligado à Equipe'), el('p', {}, 'Peça a quem administra para colocar na sua ficha o mesmo e-mail que você usa para entrar.'));
      var animais = q.dentro.reduce(function (s, r) { return s + r.animais.length; }, 0), saem = q.dentro.filter(function (r) { return r.ate <= q.hoje; }).length, ativos = q.espacos.filter(function (e) { return e.ativo; });
      return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, [['Hospedados', animais], ['Chegam', q.chegam.length], ['Saem hoje', saem]].map(function (x) { return el('div', {}, el('dt', {}, x[0]), el('dd', {}, String(x[1]))); })),
        q.chegam.length ? el('section', { class: 'quadro ck-secao' }, el('h2', {}, 'Para chegar'), el('ul', { class: 'pagos' }, q.chegam.map(function (r) { return hospede(r, pode() ? K.botao('Dar entrada', function () { K.editar({ titulo: 'Entrada de ' + K.visita.nomes(r.animais), rota: 'hospedagem.entrada', acao: 'Registrar entrada', feito: 'Entrada registrada.', preparar: function (d) { d.id = r.id; d.quando = K.momento(); return d; }, aoSalvar: quadro, campos: [{ nome: 'pertences', rotulo: 'O que veio junto', tipo: 'area', limite: 500, ajuda: 'Ração, caminha, brinquedo, remédio, guia.' }] }); }, 'principal') : null); }))) : null,
        el('section', { class: 'quadro ck-secao' }, el('h2', {}, 'Hospedados'), q.dentro.length ? el('ul', { class: 'pagos' }, q.dentro.map(function (r) { return hospede(r, [r.ate < q.hoje ? K.etiqueta('Passou da saída', 'erro') : r.ate === q.hoje ? K.etiqueta('Sai hoje', 'alerta') : null, r.diario === 'FEITA' ? K.etiqueta('Dia registrado', 'certo') : null, r.diarioId ? K.botao(r.diario === 'FEITA' ? 'Ver o dia' : 'Registro do dia', function () { K.visita.abrir(area, r.diarioId, { voltar: function () { quadro(); } }); }) : null, pode() ? K.botao('Dar saída', function (ev) { var b = ev.currentTarget; K.confirmar('Dar saída?', K.visita.nomes(r.animais) + (r.pertences ? '. Devolva: ' + r.pertences : '') + '. A reserva é concluída.', 'Dar saída').then(function (sim) { if (sim) K.ocupar(b, function () { return K.gravador('hospedagem.saida')({ id: r.id, quando: K.momento() }).then(function (x) { K.aviso('Saída registrada.'); quadro(x); }).catch(function (e) { K.aviso(e.message, true); }); }); }); }) : null]); })) : el('p', { class: 'vago' }, 'Nenhum animal hospedado agora.')),
        q.pode ? el('section', { class: 'quadro ck-secao' }, el('h2', {}, 'Vagas nos próximos 14 dias'), ativos.length ? ativos.map(function (e) {
          return el('div', { class: 'espaco' }, el('div', { class: 'secao-topo' }, el('h3', {}, e.nome, el('small', {}, ' ' + e.vagas + (e.vagas === 1 ? ' vaga' : ' vagas'))), K.pode('hospedagem', 'TUDO') ? K.botao('Alterar', function () { espaco(e); }, 'liso') : null), el('ol', { class: 'ocupacao' }, q.dias.map(function (d, i) { var o = e.ocupadas[i], livre = e.vagas - o; return el('li', { class: livre <= 0 ? 'cheio' : o ? 'parte' : '' }, el('span', {}, d.slice(8) + '/' + d.slice(5, 7)), el('strong', {}, livre <= 0 ? 'Cheio' : livre + (livre === 1 ? ' livre' : ' livres'))); })));
        }) : el('p', { class: 'vago' }, 'Cadastre o primeiro espaço para começar a hospedar.'), q.espacos.length > ativos.length ? el('p', { class: 'vago' }, 'Fora de uso: ', q.espacos.filter(function (e) { return !e.ativo; }).map(function (e) { return K.botao(e.nome, function () { espaco(e); }, 'liso'); })) : null) : null);
    }
  }
  K.modulo({ nome: 'hospedagem', tabelas: { ESPACOS: 'Espaços' }, telas: [{ rota: 'hospedagem', grupo: 'Atendimento', titulo: 'Hospedagem', icone: 'casa', mostrar: tela }] });
})();
;
/* hospedagem_semrede.js */
/* hospedagem_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('hospedagem', function (h) {
    return [['hospedagem.quadro']];
  }, function (h, ler) {
    return ler('hospedagem.quadro').dentro.filter(function (r) { return r.diarioId; }).map(function (r) { return ['visitas.obter', { id: r.diarioId }]; });
  });
})();
;
/* vendas.js */
/* vendas.js — balcão. Leitor de código funciona como teclado: digita o código e manda Enter. A venda é guardada no aparelho e enviada em seguida: o balcão não espera o servidor, e sem internet ela sobe depois, sem duplicar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, CHAVE = 'khn.vendas.' + MARCA.id, memoria = [], semMemoria = false, enviando = null, aoMudarFila = null, relogio = null;
  function ler() { if (semMemoria) return memoria; try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { return memoria; } }
  function guardar(l) { memoria = l; try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) { semMemoria = true; } if (aoMudarFila) aoMudarFila(); if (K.aparelho) K.aparelho.mudou(); }
  if (K.aparelho) K.aparelho.contar(function () { return ler().length; }, subir);
  addEventListener('beforeunload', function (ev) { if (semMemoria && memoria.length) ev.preventDefault(); });

  /** Envia uma a uma, na ordem. Sem rede, para e tenta depois. Recusada pelo servidor fica à vista para a pessoa decidir. */
  function subir() {
    if (!K.ativo('vendas')) return Promise.resolve(0);
    if (enviando) return enviando;
    if (K.aparelho && K.aparelho.semLogin()) return Promise.resolve(0);
    var feitas = 0;
    function proxima() {
      var v = ler().find(function (x) { return !x.erro; });
      if (!v) return Promise.resolve();
      return K.api('vendas.registrar', v.dados, v.id).then(function () { guardar(ler().filter(function (x) { return x.id !== v.id; })); feitas++; return proxima(); }, function (e) {
        if (['REDE', 'LOGIN', 'OCUPADO', 'INTERNO'].indexOf(e.codigo) >= 0 || /processado/.test(e.message)) { guardar(ler().map(function (x) { x.atrasada = true; return x; })); return; }
        guardar(ler().map(function (x) { if (x.id === v.id) x.erro = e.message; return x; })); return proxima();
      });
    }
    enviando = proxima().then(function () { enviando = null; return feitas; }, function (e) { enviando = null; throw e; });
    return enviando;
  }

  function tela(area) {
    var o = null, carrinho = [], desvio = 0, visita = area.dataset.visita, pode = K.pode('vendas', 'EDITAR'), admin = K.pode('vendas', 'TUDO'), gravarCaixa = K.gravador('vendas.abrirCaixa');
    if (!pode) return soLista(area);
    var topo = el('div'), lugar = el('div'), faixa = el('div'); area.append(topo, faixa, lugar);
    function aqui() { return area.dataset.visita === visita && area.isConnected; }
    aoMudarFila = function () { if (aqui()) mostrarFila(); };
    var tempo = setInterval(function () { if (!aqui()) return clearInterval(tempo); if (ler().length) tentarSubir(); }, 30000);
    function tentarSubir() { var tarde = ler().some(function (x) { return x.atrasada || x.erro; }); return subir().then(function (n) { if (n && tarde && aqui()) { K.aviso(n === 1 ? '1 venda guardada foi enviada.' : n + ' vendas guardadas foram enviadas.'); recarregar(); } }); }
    lugar.dataset.visita = visita;
    var recarregar = K.carregar(lugar, function () { return K.api('vendas.preparar'); }, function (r, leitura) { o = r; if (!leitura.semRede) relogio = Date.parse(r.agora + 'Z') - Date.now(); else if (relogio === null) relogio = Date.parse(r.agora + 'Z') - leitura.semRede; desvio = relogio; carrinho = carrinho.filter(function (i) { return r.produtos.some(function (p) { return p.id === i.p.id; }); }); cabecalho(); mostrarFila(); return r.caixa ? balcao() : fechado(); }, { memoria: false, reserva: true });
    tentarSubir();
    function agora() { return new Date(Date.now() + desvio).toISOString().slice(0, 19); } // relógio do servidor, no fuso da empresa

    function cabecalho() {
      topo.replaceChildren(K.topo('Venda rápida', o.caixa ? 'Caixa aberto em ' + K.formato.dataHora(o.caixa.abertoEm) + '.' : '', el('div', { class: 'acoes' }, K.botao('Vendas do dia', vendasDoDia), o.caixa ? K.botao('Fechar o caixa', fecharCaixa) : null)));
    }
    function mostrarFila() {
      var f = ler(), presas = f.filter(function (x) { return x.erro; }); f = f.filter(function (x) { return x.erro || x.atrasada; }); // a que acabou de sair não aparece
      faixa.replaceChildren(); if (!f.length) return;
      faixa.append(el('div', { class: 'recado alerta fila-vendas', role: 'status' }, el('span', {}, (f.length === 1 ? '1 venda guardada neste aparelho.' : f.length + ' vendas guardadas neste aparelho.') + (semMemoria ? ' Não feche esta tela antes de enviar.' : presas.length ? ' O servidor recusou ' + presas.length + '.' : (f.length === 1 ? ' Sobe sozinha quando a internet voltar.' : ' Sobem sozinhas quando a internet voltar.'))),
        K.botao('Ver', function () {
          var j = K.janela('Vendas guardadas', [el('ul', { class: 'pagos' }, f.map(function (v) { return el('li', {}, el('span', {}, dinheiro(v.total) + ', ' + K.formato.dataHora(v.dados.quando), el('small', {}, v.erro ? 'Recusada: ' + v.erro : v.resumo)), v.erro ? K.botao('Tentar de novo', function () { guardar(ler().map(function (x) { if (x.id === v.id) delete x.erro; return x; })); j.fechar(); tentarSubir(); }, 'liso') : null,
            v.erro ? K.botao('Descartar', function () { K.confirmar('Descartar esta venda?', 'Ela não entra no sistema: ' + v.resumo + ', ' + dinheiro(v.total) + '.', 'Descartar', true).then(function (sim) { if (sim) { guardar(ler().filter(function (x) { return x.id !== v.id; })); j.fechar(); } }); }, 'liso') : null); })), el('div', { class: 'acoes' }, K.botao('Enviar agora', function (ev) { K.ocupar(ev.currentTarget, function () { return tentarSubir().then(function () { if (ler().length) K.aviso('Ainda não foi possível enviar todas.', true); else j.fechar(); }); }); }, 'principal'))]);
        }, 'liso')));
    }

    function fechado() {
      return el('div', { class: 'quadro painel' }, el('h2', {}, 'O caixa está fechado'), el('p', { class: 'vago' }, 'Conte o dinheiro que ficou para troco e abra o caixa para vender.'), K.formulario([{ nome: 'fundo', rotulo: 'Troco inicial', tipo: 'numero', ajuda: 'Só o dinheiro que está na gaveta agora.' }], { acao: 'Abrir o caixa', enviar: function (d) { return gravarCaixa(d).then(function () { K.aviso('Caixa aberto.'); recarregar(); }); } }));
    }

    function balcao() {
      var busca = el('input', { type: 'text', class: 'entrada', id: 'venda-busca', autocomplete: 'off', inputmode: 'search', enterkeyhint: 'done', oninput: achar, onkeydown: tecla }), achados = el('div', { class: 'achados' }), lista = el('div', { class: 'quadro' }), total = el('strong', { class: 'venda-total', role: 'status' }), receber = K.botao('Receber', pagar, 'principal');
      function sem(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
      function pedido() { var m = /^(\d+(?:[.,]\d+)?)\s*[*x]\s*(.*)$/i.exec(busca.value.trim()); return m ? { q: K.lerNumero(m[1]), t: m[2] } : { q: 1, t: busca.value.trim() }; }
      function procurar(t) { var ps = sem(t).split(/\s+/).filter(Boolean); return ps.length ? o.produtos.filter(function (p) { var n = sem(p.nome + ' ' + p.codigo); return ps.every(function (x) { return n.indexOf(x) >= 0; }); }) : []; }
      function achar() {
        var x = pedido(), l = procurar(x.t).slice(0, 8);
        achados.replaceChildren.apply(achados, x.t && !l.length ? [el('p', { class: 'vago' }, 'Nada encontrado com "' + x.t + '".')] : l.map(function (p) { return el('button', { type: 'button', onclick: function () { por(p, pedido().q); } }, el('span', {}, p.nome, p.saldo !== null ? el('small', {}, 'Saldo ' + K.numero(p.saldo) + ' ' + p.unidade) : null), el('strong', {}, dinheiro(p.preco))); }));
      }
      function tecla(ev) {
        if (ev.key !== 'Enter') return; ev.preventDefault();
        if (!busca.value.trim()) { if (carrinho.length) pagar(); return; }
        lerCodigo(busca.value.trim(), true);
      }
      function lerCodigo(texto, daBusca) {
        var x = daBusca ? pedido() : { q: 1, t: texto }, exato = o.produtos.find(function (p) { return p.codigo && p.codigo.toLowerCase() === x.t.toLowerCase() || p.id === x.t; }), l = exato ? [exato] : procurar(x.t);
        if (l.length === 1) { por(l[0], x.q); return l[0].nome + ' na lista.'; }
        if (!l.length) { K.aviso('Código não encontrado: ' + x.t, true); busca.select(); return 'Código não encontrado: ' + x.t; }
      }
      function por(p, q) { var i = carrinho.find(function (c) { return c.p.id === p.id && c.preco === p.preco; }); if (i) i.q = arred(i.q + q); else carrinho.push({ p: p, q: arred(q), preco: p.preco }); busca.value = ''; achar(); desenhar(); if (matchMedia('(hover: hover)').matches) busca.focus(); }
      function arred(n) { return Math.round(n * 1000) / 1000; }
      function desenhar() {
        lista.replaceChildren(carrinho.length ? el('ul', { class: 'carrinho' }, carrinho.map(function (i) {
          return el('li', {}, el('span', { class: 'c-nome' }, i.p.nome, el('small', {}, dinheiro(i.preco) + ' por ' + i.p.unidade)), el('span', { class: 'c-quantos' }, K.botaoIcone('menos', 'Menos ' + i.p.nome, function () { i.q = arred(i.q - 1); if (i.q <= 0) carrinho.splice(carrinho.indexOf(i), 1); desenhar(); }),
            el('input', { class: 'entrada', inputmode: 'decimal', 'aria-label': 'Quantidade de ' + i.p.nome, value: K.numero(i.q), onchange: function (ev) { var n = arred(K.lerNumero(ev.target.value)); if (n > 0) i.q = n; else carrinho.splice(carrinho.indexOf(i), 1); desenhar(); } }), K.botaoIcone('novo', 'Mais ' + i.p.nome, function () { i.q = arred(i.q + 1); desenhar(); })), el('strong', {}, dinheiro(centavos(i.q * i.preco))));
        })) : el('div', { class: 'estado' }, el('p', {}, 'Leia o código ou escreva o nome do produto.')));
        total.textContent = dinheiro(soma()); receber.disabled = !carrinho.length;
      }
      function centavos(v) { return Math.round(v * 100 + 1e-6) / 100; }
      function soma() { return centavos(carrinho.reduce(function (s, i) { return s + centavos(i.q * i.preco); }, 0)); }

      function pagar() {
        var curto = !o.semSaldo && carrinho.find(function (i) { return i.p.saldo !== null && i.q > i.p.saldo; });
        if (curto) return K.aviso('Estoque insuficiente: ' + curto.p.nome + ', saldo de ' + K.numero(curto.p.saldo) + '.', true);
        var bruto = soma(), valor = el('strong', {}, dinheiro(bruto)), troco = el('p', { class: 'total', role: 'status' }), faltam = carrinho.filter(function (i) { return i.p.saldo !== null && i.q > i.p.saldo; }), formas = K.FORMAS.concat(o.fiado && o.clientes.length ? [{ valor: 'FIADO', rotulo: 'Fiado' }] : []);
        var f = K.formulario([{ nome: 'forma', rotulo: 'Forma de pagamento', tipo: 'proprio', criar: function () {
          var atual = 'DINHEIRO', caixa = el('div', { class: 'abas formas', role: 'group', 'aria-label': 'Forma de pagamento' }, formas.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x.valor === atual), onclick: function (ev) { atual = x.valor; caixa.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); caixa.dispatchEvent(new Event('change', { bubbles: true })); } }, x.rotulo); }));
          return { elemento: caixa, ler: function () { return atual; } }; } },
          { nome: 'recebido', rotulo: 'Dinheiro recebido', tipo: 'numero', meia: true, quando: function (d) { return d.forma === 'DINHEIRO'; }, ajuda: 'Em branco: valor exato.' }, { nome: 'desconto', rotulo: 'Desconto (R$)', tipo: 'numero', meia: true },
          { nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', itens: o.clientes.map(function (c) { return { id: c.id, nome: c.nome, detalhe: K.formato.telefone(c.whatsapp) }; }) }, { nome: 'vencimento', rotulo: 'Vence em', tipo: 'data', meia: true, quando: function (d) { return d.forma === 'FIADO'; }, ajuda: 'Em branco: 30 dias.' }]
          .concat(o.equipe.length ? [{ nome: 'equipeId', rotulo: 'Quem vendeu', meia: true, opcoes: o.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : []), { acao: 'Concluir a venda', enviar: concluir });
        var j = K.janela('Receber', [el('p', { class: 'venda-valor' }, 'Total ', valor), faltam.length ? el('p', { class: 'recado alerta' }, 'Saldo menor que a venda: ' + faltam.map(function (i) { return i.p.nome; }).join(', ') + '.') : null, f]);
        f.querySelector('.acoes').before(troco); f.addEventListener('input', calcular); f.addEventListener('change', calcular); calcular(); f.campo('recebido').focus();
        function liquido() { return centavos(bruto - K.lerNumero(f.ler().desconto)); }
        function calcular(ev) { if (ev && ev.target.closest) { var c = ev.target.closest('[data-campo]'); if (c && c.dataset.campo !== 'forma') f.erro(c.dataset.campo, ''); } var d = f.ler(), t = liquido(), r = K.lerNumero(d.recebido) - t; valor.textContent = dinheiro(t); troco.textContent = d.forma === 'DINHEIRO' && d.recebido ? (r >= 0 ? 'Troco ' + dinheiro(r) : 'Faltam ' + dinheiro(-r)) : ''; }
        function erro(campo, m) { f.erro(campo, m); f.campo(campo).focus(); }
        function concluir(d) {
          var t = liquido();
          if (t < 0) return erro('desconto', 'Passa do total.');
          if (!admin && bruto && t < centavos(bruto * (1 - o.descontoMax / 100))) return erro('desconto', 'Passa do limite de ' + K.numero(o.descontoMax) + '%.');
          if (d.forma === 'FIADO' && !d.clienteId) return erro('clienteId', 'Escolha quem fica devendo.');
          if (d.forma === 'DINHEIRO' && d.recebido && K.lerNumero(d.recebido) < t) return erro('recebido', 'Falta dinheiro para fechar a venda.');
          var recebido = d.forma === 'DINHEIRO' && d.recebido ? K.lerNumero(d.recebido) : t, id = crypto.randomUUID ? crypto.randomUUID() : 'v-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
          var dados = { itens: carrinho.map(function (i) { return { produtoId: i.p.id, quantidade: i.q, preco: i.preco }; }), desconto: K.lerNumero(d.desconto), forma: d.forma, recebido: recebido, clienteId: d.clienteId, vencimento: d.vencimento, equipeId: d.equipeId || '', quando: agora() };
          var cliente = (o.clientes.find(function (c) { return c.id === d.clienteId; }) || {}).nome || '', local = { id: '', data: dados.quando.slice(0, 10), hora: dados.quando.slice(11, 16), clienteNome: cliente, itens: carrinho.map(function (i) { return { descricao: i.p.nome, quantidade: i.q, unidade: i.p.unidade, preco: i.preco, total: centavos(i.q * i.preco) }; }), desconto: dados.desconto, total: t, forma: d.forma, troco: centavos(recebido - t) };
          guardar(ler().concat({ id: id, dados: dados, total: t, resumo: local.itens.map(function (i) { return K.numero(i.quantidade) + ' ' + i.descricao; }).join(', ') }));
          tentarSubir();
          carrinho.forEach(function (i) { if (i.p.saldo !== null) i.p.saldo = arred(i.p.saldo - i.q); }); o.caixa.vendas++; o.caixa.formas[d.forma] = centavos((o.caixa.formas[d.forma] || 0) + t);
          carrinho = []; j.fechar(); desenhar(); pronto(local);
        }
      }
      function pronto(v) {
        var j = K.janela('Venda concluída', [v.forma === 'DINHEIRO' && v.troco ? el('p', { class: 'troco' }, 'Troco ', el('strong', {}, dinheiro(v.troco))) : el('p', { class: 'troco' }, dinheiro(v.total) + ', ' + (v.forma === 'FIADO' ? 'fiado para ' + v.clienteNome : K.nomeForma(v.forma))),
          el('div', { class: 'acoes' }, K.botao('Imprimir comprovante', function () { comprovante(v); }), K.botao('Próxima venda', function () { j.fechar(); }, 'principal'))], { aoFechar: function () { if (aqui()) busca.focus(); } });
        j.elemento.querySelector('.principal').focus();
      }
      desenhar();
      setTimeout(function () { if (matchMedia('(hover: hover)').matches && busca.isConnected && !document.querySelector('dialog[open]')) busca.focus(); });
      return el('div', { class: 'balcao' }, el('section', { class: 'pilha' }, el('div', { class: 'campo' }, el('label', { for: 'venda-busca' }, 'Código ou nome'), el('div', { class: 'com-botao' }, busca, K.podeLer() ? K.botao('Câmera', function () { K.lerCamera('Ler o código', function (t) { return lerCodigo(t); }); }) : null), el('p', { class: 'ajuda' }, 'Para várias unidades: 3 * código.')), achados),
        el('section', { class: 'pilha' }, lista, el('div', { class: 'fecho' }, el('span', {}, 'Total', total), receber)));
    }

    function comprovante(v) {
      K.imprimir(el('div', { class: 'cupom' }, el('strong', {}, MARCA.nome), el('p', {}, 'Comprovante sem valor fiscal'), el('p', {}, K.formato.data(v.data) + ' ' + v.hora + (v.id ? ', ' + v.id : '')), v.clienteNome ? el('p', {}, v.clienteNome) : null, el('table', {}, v.itens.map(function (i) { return el('tr', {}, el('td', {}, K.numero(i.quantidade) + ' ' + i.unidade + ' ' + i.descricao), el('td', {}, dinheiro(i.total))); }), v.desconto ? el('tr', {}, el('td', {}, 'Desconto'), el('td', {}, '\u2212' + dinheiro(v.desconto))) : null, el('tr', { class: 'soma' }, el('td', {}, 'Total'), el('td', {}, dinheiro(v.total)))), el('p', {}, v.forma === 'FIADO' ? 'Fiado' : K.nomeForma(v.forma) + (v.troco ? '. Troco ' + dinheiro(v.troco) : ''))), '80mm auto', '3mm');
    }

    function vendasDoDia() { janelaDoDia(admin, comprovante, recarregar); }
    function fecharCaixa(ev) {
      K.ocupar(ev.currentTarget, function () { return tentarSubir().then(function () { if (ler().length) return K.aviso('Há vendas guardadas neste aparelho. Envie antes de fechar o caixa.', true); conferirCaixa(); }); });
    }
    function conferirCaixa() {
      K.detalhe('Fechar o caixa', function () { return K.api('vendas.preparar'); }, function (r, j) {
        var c = r.caixa; if (!c) { j.fechar(); recarregar(); return []; }
        var gravar = K.gravador('vendas.fecharCaixa');
        return [K.fichas([['Aberto em', K.formato.dataHora(c.abertoEm)], ['Vendas', String(c.vendas)]].concat(Object.keys(c.formas).map(function (k) { return [k === 'FIADO' ? 'Fiado' : K.nomeForma(k), dinheiro(c.formas[k])]; }), [['Troco inicial', dinheiro(c.fundo)], ['Dinheiro que deve estar na gaveta', el('strong', {}, dinheiro(c.esperado))]])),
          K.formulario([{ nome: 'contado', rotulo: 'Dinheiro contado', tipo: 'numero', obrigatorio: true }, { nome: 'observacao', rotulo: 'Observação', limite: 300, ajuda: 'Exemplo: retirada para pagar o fornecedor.' }], { acao: 'Fechar o caixa', enviar: function (d) { return gravar(d).then(function (x) { j.fechar(); recarregar(); K.janela('Caixa fechado', el('p', { class: 'troco' }, x.diferenca ? (x.diferenca > 0 ? 'Sobraram ' : 'Faltaram ') + dinheiro(Math.abs(x.diferenca)) : 'O dinheiro bateu certinho.')); }); } })];
      });
    }
  }

  function janelaDoDia(admin, comprovante, mudou) {
    var lugar = el('div'), n = 0, dia = el('input', { type: 'date', class: 'entrada', id: 'venda-dia', value: K.hoje(), onchange: function () { if (dia.value) ver(); } });
    K.janela('Vendas do dia', [el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'venda-dia' }, 'Dia'), dia)), admin ? K.botao('Fechamentos de caixa', fechamentos, 'liso') : null, lugar], { larga: true }); ver();
    function ver() {
      lugar.dataset.visita = 'dia-' + (++n); lugar.replaceChildren();
      K.carregar(lugar, function () { return K.api('vendas.listar', { data: dia.value }); }, function (r) {
        return el('div', {}, r.itens.length ? el('p', { class: 'total' }, dinheiro(r.total)) : null, K.lista({ itens: r.itens, nome: ['venda', 'vendas'], aoAbrir: abrir, vazio: { titulo: 'Nenhuma venda neste dia', texto: 'Escolha outra data.' }, colunas: [{ rotulo: 'Hora', valor: function (v) { return v.hora; } }, { rotulo: 'Itens', valor: function (v) { return v.itens.map(function (i) { return K.numero(i.quantidade) + ' ' + i.descricao; }).join(', '); } }, { rotulo: 'Pagamento', valor: function (v) { return v.forma === 'FIADO' ? 'Fiado, ' + v.clienteNome : K.nomeForma(v.forma); } }, { rotulo: 'Total', numero: true, valor: function (v) { return dinheiro(v.total); } }, { rotulo: 'Situação', valor: function (v) { return v.situacao === 'CANCELADA' ? K.etiqueta('Cancelada', 'erro') : v.semInternet ? K.etiqueta('Enviada depois') : ''; } }] }));
      });
    }
    function abrir(v) {
      var j = K.janela('Venda ' + v.id, [K.fichas([['Quando', K.formato.data(v.data) + ' às ' + v.hora], ['Cliente', v.clienteNome], ['Pagamento', v.forma === 'FIADO' ? 'Fiado' : K.nomeForma(v.forma)], ['Desconto', v.desconto ? dinheiro(v.desconto) : ''], ['Total', el('strong', {}, dinheiro(v.total))], ['Motivo do cancelamento', v.motivo]]), el('ul', { class: 'pagos' }, v.itens.map(function (i) { return el('li', {}, el('span', {}, i.descricao, el('small', {}, K.numero(i.quantidade) + ' ' + i.unidade + ' a ' + dinheiro(i.preco))), el('span', {}, dinheiro(i.total))); })),
        el('div', { class: 'acoes' }, comprovante ? K.botao('Imprimir comprovante', function () { comprovante(v); }) : null, admin && v.situacao === 'FEITA' ? K.botao('Cancelar a venda', function () { K.pedirMotivo({ titulo: 'Cancelar a venda?', texto: 'Os produtos voltam ao estoque e o recebimento é estornado.', rota: 'vendas.cancelar', dados: { id: v.id }, acao: 'Cancelar a venda', feito: function () { j.fechar(); ver(); if (mudou) mudou(); K.aviso('Venda cancelada.'); } }); }, 'perigo') : null)]);
    }
    function fechamentos() {
      K.detalhe('Fechamentos de caixa', function () { return K.api('vendas.caixas'); }, function (r) { return K.lista({ itens: r, nome: ['caixa', 'caixas'], vazio: { titulo: 'Nenhum caixa ainda', texto: 'Aparecem aqui depois do primeiro fechamento.' }, colunas: [{ rotulo: 'Aberto', valor: function (c) { return K.formato.dataHora(c.abertoEm); } }, { rotulo: 'Fechado', valor: function (c) { return c.fechadoEm ? K.formato.dataHora(c.fechadoEm) : 'Ainda aberto'; } }, { rotulo: 'Esperado', numero: true, valor: function (c) { return c.fechadoEm ? dinheiro(c.esperado) : ''; } }, { rotulo: 'Contado', numero: true, valor: function (c) { return c.fechadoEm ? dinheiro(c.contado) : ''; } }, { rotulo: 'Diferença', numero: true, valor: function (c) { return c.diferenca ? el('span', { class: c.diferenca < 0 ? 'estorno' : null }, (c.diferenca < 0 ? '\u2212' : '+') + dinheiro(Math.abs(c.diferenca))) : ''; } }, { rotulo: 'Observação', valor: function (c) { return c.observacao; } }] }); }, { larga: true });
    }
  }
  function soLista(area) { area.append(K.topo('Venda rápida', 'Sua permissão é só para consultar.', K.botao('Vendas do dia', function () { janelaDoDia(false); }, 'principal'))); }
  K.modulo({ nome: 'vendas', tabelas: { VENDAS: 'Vendas no balcão', VENDAS_CAIXA: 'Caixas' }, acoes: { FECHAR_CAIXA: 'Fechou o caixa' }, telas: [{ rota: 'vendas', manter: function () { if (K.pode('vendas', 'EDITAR')) K.manter('vendas.preparar').catch(function () { /* busca ao abrir */ }); }, grupo: 'Vendas', titulo: 'Venda rápida', icone: 'venda', mostrar: tela }] });
})();
;
/* vendas_semrede.js */
/* vendas_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('vendas', function (h) {
    return [['vendas.preparar'], ['vendas.caixas']].concat(h.dias(-6, 1).map(function (d) { return ['vendas.listar', { data: d }]; }));
  });
})();
;
/* orcamentos.js */
/* orcamentos.js — do orçamento à entrega. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { RASCUNHO: ['Rascunho', ''], ENVIADO: ['Enviado', 'alerta'], VENCIDO: ['Vencido', 'erro'], APROVADO: ['Aprovado', 'certo'], CONCLUIDO: ['Concluído', 'certo'], RECUSADO: ['Recusado', ''], CANCELADO: ['Cancelado', ''] };
  var FILTROS = [['andamento', 'Em andamento', ['RASCUNHO', 'ENVIADO', 'VENCIDO', 'APROVADO']], ['concluidos', 'Concluídos', ['CONCLUIDO']], ['encerrados', 'Recusados e cancelados', ['RECUSADO', 'CANCELADO']]];
  function etiqueta(s) { return K.etiqueta(SIT[s][0], SIT[s][1]); }
  function situacao(o) { return o.aceito && o.situacao === 'ENVIADO' || o.aceitoEm && o.situacao === 'ENVIADO' ? K.etiqueta('Aceito pelo cliente', 'certo') : etiqueta(o.situacao); }
  function numero(o) { return /^NOVO-/.test(o.id) ? 'sem número' : o.id; }
  function primeiroNome(n) { return n.split(' ')[0]; }

  function tela(area) {
    var pode = K.pode('orcamentos', 'EDITAR'), itens = [], filtro = FILTROS[0], estado = {}, lugar = el('div');
    var escolha = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, FILTROS.map(function (f) { return el('button', { type: 'button', 'aria-pressed': String(f === filtro), onclick: function (ev) { filtro = f; escolha.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); desenhar(); } }, f[1]); }));
    area.append(K.topo('Orçamentos', '', pode ? K.botao('Novo orçamento', novo, 'principal') : null), escolha);
    function desenhar() {
      lugar.replaceChildren(K.lista({ itens: itens.filter(function (o) { return filtro[2].indexOf(o.situacao) >= 0; }), estado: estado, nome: ['orçamento', 'orçamentos'], buscar: true, aoAbrir: function (o) { abrir(o.id); },
        vazio: { titulo: filtro === FILTROS[0] ? 'Nenhum orçamento em andamento' : 'Nada aqui', texto: filtro === FILTROS[0] ? 'Monte o primeiro e baixe o PDF para enviar.' : 'Os orçamentos ' + filtro[1].toLowerCase() + ' aparecem nesta lista.', acao: pode && filtro === FILTROS[0] ? { texto: 'Novo orçamento', fn: novo } : null }, colunas: [
          { rotulo: 'Cliente', valor: function (o) { return o.clienteNome; } }, { rotulo: 'Orçamento', valor: function (o) { return numero(o) + (o.titulo ? ', ' + o.titulo : ''); } }, { rotulo: 'Data', curto: true, valor: function (o) { return data(o.data); } }, { rotulo: 'Entrega', curto: true, valor: function (o) { return data(o.entrega); } },
          { rotulo: 'Total', numero: true, valor: function (o) { return dinheiro(o.total); } }, { rotulo: 'Situação', valor: situacao }] }));
    }
    function trocar(o) { itens = itens.filter(function (x) { return x.id !== o.id; }); itens.unshift(o); itens.sort(function (a, b) { return a.id < b.id ? 1 : -1; }); desenhar(); }
    K.carregar(area, function () { return K.api('orcamentos.listar'); }, function (r) { itens = r; desenhar(); return lugar; });
    function novo(ev) { opcoes(ev.currentTarget, function (o) { formulario(o); }); }
    function opcoes(b, fn) { K.ocupar(b, function () { return K.api('orcamentos.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }

    function abrir(id) {
      K.detalhe('Orçamento ' + numero({ id: id }), function () { return K.api('orcamentos.obter', { id: id }); }, function (o, j) {
        var b = [], c = o.condicao || {}, aberto = ['RASCUNHO', 'ENVIADO', 'VENCIDO'].indexOf(o.situacao) >= 0;
        function mudou(texto) { return function (n) { trocar(n); j.mostrar(n); K.aviso(texto); }; }
        function ir(para, texto) { return K.executar('orcamentos.situacao', { id: o.id, para: para }, mudou(texto)); }
        function confirmando(titulo, texto, acao, para, feito) { return function (ev) { var alvo = ev.currentTarget; K.confirmar(titulo, texto, acao).then(function (sim) { if (sim) ir(para, feito)({ currentTarget: alvo }); }); }; }
        if (pode && aberto) b.push(K.botao('Aprovar', confirmando('Aprovar o orçamento?', K.ativo('financeiro') ? 'Depois de aprovado, ele não pode ser alterado. A conta a receber é gerada conforme as configurações.' : 'Depois de aprovado, ele não pode ser alterado.', 'Aprovar', 'APROVADO', 'Orçamento aprovado.'), 'principal'));
        if (pode && o.situacao === 'APROVADO') b.push(K.botao('Concluir a entrega', confirmando('Concluir a entrega?', 'O que o tipo de operação prevê para a entrega é lançado agora.', 'Concluir', 'CONCLUIDO', 'Entrega concluída.'), 'principal'));
        b.push(K.botao('Baixar o PDF', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('orcamentos.pdf', { id: o.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }));
        if (o.clienteWhatsapp && aberto) b.push(el('a', { class: 'botao', target: '_blank', rel: 'noopener', href: K.whatsapp(o.clienteWhatsapp, 'Olá, ' + primeiroNome(o.clienteNome) + '! Segue o orçamento ' + o.id + (o.titulo ? ' (' + o.titulo + ')' : '') + ', no total de ' + dinheiro(o.total) + (o.validade ? ', válido até ' + data(o.validade) : '') + '.') }, 'Abrir no WhatsApp'));
        if (pode && ['RASCUNHO', 'ENVIADO'].indexOf(o.situacao) >= 0) b.push(K.botao('Link para aprovar', K.executar('orcamentos.gerarLink', { id: o.id }, function (n) { trocar(n); j.mostrar(n); link(n); })));
        if (pode && o.situacao === 'RASCUNHO') b.push(K.botao('Marcar como enviado', ir('ENVIADO', 'Marcado como enviado.')));
        if (pode && aberto) b.push(K.botao('Alterar', function (ev) { opcoes(ev.currentTarget, function (x) { formulario(x, o, function (n) { j.mostrar(n); }); }); }), K.botao('Cliente recusou', function () { K.pedirMotivo({ titulo: 'Cliente recusou', texto: 'O motivo ajuda a entender por que as vendas não fecham.', rota: 'orcamentos.situacao', dados: { id: o.id, para: 'RECUSADO' }, acao: 'Registrar recusa', feito: mudou('Recusa registrada.') }); }));
        if (pode && o.situacao === 'RECUSADO') b.push(K.botao('Reabrir', ir('RASCUNHO', 'Orçamento reaberto.')));
        if (pode) b.push(K.botao('Copiar para um novo', function (ev) { opcoes(ev.currentTarget, function (x) { j.fechar(); formulario(x, Object.assign({}, o, { id: '', data: '', validade: x.validade, entrega: '', condicao: Object.assign({}, c, { primeiro: '' }) })); }); }));
        if (K.pode('orcamentos', 'TUDO') && ['APROVADO', 'CONCLUIDO'].indexOf(o.situacao) >= 0) b.push(K.botao('Cancelar orçamento', function () { K.pedirMotivo({ titulo: 'Cancelar o orçamento?', texto: 'As contas a receber, a baixa no estoque e a comissão são desfeitas.', rota: 'orcamentos.cancelar', dados: { id: o.id }, acao: 'Cancelar orçamento', feito: mudou('Orçamento cancelado.') }); }, 'perigo'));
        if (o.pendente) b = pode ? [K.botao('Alterar', function (ev) { opcoes(ev.currentTarget, function (x) { formulario(x, o, function (n) { j.mostrar(n); }); }); })] : []; // o resto depende de o servidor já ter recebido
        var resto = o.total - (c.entrada || 0);
        return [K.fichas([['Cliente', o.clienteNome], ['Título', o.titulo], ['Situação', situacao(o)], ['Aceite', o.aceitoEm ? o.aceitoPor + ', em ' + K.formato.dataHora(o.aceitoEm) : ''], ['Data', data(o.data)], ['Válido até', data(o.validade)], ['Entrega', data(o.entrega)], ['Responsável', o.equipeNome], ['Operação', o.operacao.nome], ['Motivo', o.motivo]]),
          el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b), K.partes('orcamento.detalhes', o, j), K.tabelaItens(o.itens),
          K.fichas([['Acréscimo', o.acrescimo ? dinheiro(o.acrescimo) : ''], ['Desconto', o.desconto ? dinheiro(o.desconto) : ''], ['Total', el('strong', {}, dinheiro(o.total))], ['Pagamento', (c.entrada ? 'Entrada de ' + dinheiro(c.entrada) + (resto > 0 ? ' e ' : '') : '') + (resto > 0 ? (c.parcelas > 1 ? c.parcelas + ' parcelas' : c.entrada ? 'o restante' : 'À vista') + (c.primeiro ? (c.parcelas > 1 ? ', a primeira em ' : ' em ') + data(c.primeiro) : '') : '')],
            K.pode('produtos', 'EDITAR') && o.custo ? ['Margem sobre os itens', dinheiro(o.margem) + ' (sem mão de obra e despesas)'] : null, ['Observações', o.observacoes]])];
      }, { larga: true });
    }

    function link(o) {
      var url = K.linkPublico('orcamento/' + o.token);
      K.janela('Link do orçamento ' + o.id, [el('p', {}, 'O cliente abre no celular, sem senha, vê os itens e responde se aceita.'), el('p', { class: 'copiavel' }, url), el('div', { class: 'acoes', style: 'justify-content:flex-start' },
        o.clienteWhatsapp ? el('a', { class: 'botao principal', target: '_blank', rel: 'noopener', href: K.whatsapp(o.clienteWhatsapp, 'Olá, ' + primeiroNome(o.clienteNome) + '! Segue o seu orçamento, no total de ' + dinheiro(o.total) + '. Veja os itens e responda por aqui: ' + url) }, 'Enviar pelo WhatsApp') : null,
        K.botao('Copiar o link', function () { K.copiar(url); }), K.botao('Ver como o cliente', function () { K.verPublico('orcamento/' + o.token); }))]);
    }

    function formulario(x, o, feito) {
      if (!x.clientes.length) return K.aviso('Cadastre o cliente antes, em ' + K.termo('Clientes') + '.', true);
      var total = el('strong', {}, dinheiro(0)), itens = 0, efeito = el('p', { class: 'ajuda' }), c = o && o.condicao || {}, alterar = o && o.id;
      function op(d) { return x.operacoes.find(function (y) { return y.codigo === d.operacao; }) || {}; }
      var valores = o ? { clienteId: o.clienteId, titulo: o.titulo, operacao: o.operacao.codigo, equipeId: o.equipeId, itens: o.itens, acrescimo: o.acrescimo || '', desconto: o.desconto || '', entrada: c.entrada || '', parcelas: c.parcelas || 1, primeiro: c.primeiro, validade: o.validade, entrega: o.entrega, observacoes: o.observacoes } : { operacao: x.operacoes[0].codigo, parcelas: 1, validade: x.validade };
      if (!x.operacoes.some(function (y) { return y.codigo === valores.operacao; })) valores.operacao = x.operacoes[0].codigo;
      K.editar({ titulo: alterar ? 'Alterar ' + numero(o) : 'Novo orçamento', larga: true, registro: alterar ? o : null, rota: 'orcamentos.salvar', acao: 'Salvar orçamento', feito: 'Orçamento salvo.', valores: valores, aoSalvar: function (n) { trocar(n); if (feito) feito(n); else if (!n.pendente) abrir(n.id); }, preparar: function (d) {
        var r = alterar ? { id: o.id, data: o.data } : {}; ['clienteId', 'titulo', 'operacao', 'equipeId', 'itens', 'acrescimo', 'desconto', 'validade', 'entrega', 'observacoes'].forEach(function (k) { r[k] = d[k] || ''; });
        r.condicao = { entrada: d.entrada, parcelas: d.parcelas, primeiro: d.primeiro };
        return r;
      }, campos: [{ nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', obrigatorio: true, itens: x.clientes.map(function (p) { return { id: p.id, nome: p.nome, detalhe: K.formato.telefone(p.whatsapp) }; }) }, { nome: 'titulo', rotulo: 'Título', limite: 120, ajuda: 'Exemplo: armário da cozinha.' },
        K.camposItens({ produtos: x.produtos, unidades: x.unidades, livre: true, medidas: K.ajuste('orcamentos.medidas'), preco: function (p) { return p.preco; }, rotuloPreco: K.ajuste('orcamentos.medidas') ? 'Valor (un ou m²)' : 'Valor', aoMudar: function (t) { itens = t; somar(); } }),
        { nome: 'acrescimo', rotulo: 'Acréscimo', tipo: 'numero', meia: true, ajuda: 'Frete, instalação.' }, { nome: 'desconto', rotulo: 'Desconto', tipo: 'numero', meia: true },
        { nome: 'resumo', rotulo: 'Total', tipo: 'proprio', criar: function () { return { elemento: el('p', { class: 'total' }, total), ler: function () { return ''; } }; } },
        { tipo: 'titulo', rotulo: 'Pagamento' }, { nome: 'entrada', rotulo: 'Entrada', tipo: 'numero', meia: true }, { nome: 'parcelas', rotulo: 'Parcelas do restante', tipo: 'inteiro', meia: true, obrigatorio: true }, { nome: 'primeiro', rotulo: 'Primeiro vencimento', tipo: 'data', meia: true, ajuda: 'Em branco: no dia da aprovação.' },
        { tipo: 'titulo', rotulo: 'Mais informações' }, { nome: 'validade', rotulo: 'Válido até', tipo: 'data', meia: true }, { nome: 'entrega', rotulo: 'Previsão de entrega', tipo: 'data', meia: true }].concat(x.equipe.length ? [{ nome: 'equipeId', rotulo: 'Responsável', meia: true, opcoes: x.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : [],
        [{ nome: 'operacao', rotulo: 'Operação', meia: true, obrigatorio: true, opcoes: x.operacoes.map(function (y) { return { valor: y.codigo, rotulo: y.nome }; }) }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1500, ajuda: 'Aparecem no PDF.' }]) });
      var f = total.closest('form'); f.addEventListener('input', somar); f.addEventListener('change', somar); f.querySelector('.acoes').before(efeito); somar();
      function somar() {
        if (!total.isConnected) return;
        var d = total.closest('form').ler(); total.textContent = dinheiro(itens + K.lerNumero(d.acrescimo) - K.lerNumero(d.desconto)); efeito.textContent = 'Ao ser aprovado e entregue: ' + K.efeitosOperacao(op(d), x.efeitos).toLowerCase() + '.';
      }
    }
  }
  K.modulo({ nome: 'orcamentos', tabelas: { ORCAMENTOS: 'Orçamentos' }, acoes: { APROVAR: 'Aprovou', CONCLUIR: 'Concluiu' }, telas: [{ rota: 'orcamentos', grupo: 'Vendas', titulo: 'Orçamentos', icone: 'orcamento', mostrar: tela }] });
})();
;
/* orcamentos_semrede.js */
/* orcamentos_semrede.js — o que este módulo leva para usar sem internet, e o cadastro que ele guarda até a rede voltar. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('orcamentos', function (h) {
    return [['orcamentos.listar'], ['orcamentos.opcoes']];
  }, function (h, ler) {
    return ler('orcamentos.listar').filter(function (o, i) { return i < 40 || ['RASCUNHO', 'ENVIADO', 'VENCIDO', 'APROVADO'].indexOf(o.situacao) >= 0; }).slice(0, 150).map(function (o) { return ['orcamentos.obter', { id: o.id }]; });
  });
  /** A mesma conta da prévia do formulário; a que vale é a do servidor, quando receber. */
  function item(i) { var q = K.lerNumero(i.pecas), l = K.lerNumero(i.largura), a = K.lerNumero(i.altura), p = K.lerNumero(i.preco); if (l && a) q = Math.round(q * l * a * 1000) / 1000; return Object.assign({}, i, { pecas: K.lerNumero(i.pecas), largura: l || null, altura: a || null, preco: p, quantidade: q, custo: 0, total: Math.round(q * p * 100) / 100 }); }
  K.guardaSemRede('orcamentos.salvar', { nome: 'Orçamento', provisorio: function (d, antes) {
    var o = K.aparelho.ler('orcamentos.opcoes') || { clientes: [], operacoes: [], equipe: [] }, achar = function (l, k, v) { return l.find(function (y) { return y[k] === v; }) || {}; }, itens = (d.itens || []).map(item), c = d.condicao || {}, cli = achar(o.clientes, 'id', d.clienteId);
    return Object.assign({ situacao: 'RASCUNHO' }, antes, d, { data: d.data || K.hoje(), clienteNome: cli.nome || antes && antes.clienteNome || '', clienteWhatsapp: cli.whatsapp || '', itens: itens, acrescimo: K.lerNumero(d.acrescimo), desconto: K.lerNumero(d.desconto), total: Math.round((itens.reduce(function (s, i) { return s + i.total; }, 0) + K.lerNumero(d.acrescimo) - K.lerNumero(d.desconto)) * 100) / 100,
      custo: 0, operacao: achar(o.operacoes, 'codigo', d.operacao), equipeNome: achar(o.equipe, 'id', d.equipeId).nome || '', aceitoEm: '', aceitoPor: '', motivo: '', condicao: { entrada: K.lerNumero(c.entrada), parcelas: Number(c.parcelas) || 1, primeiro: c.primeiro || '' } });
  }, em: {
    'orcamentos.listar': function (r, x) { var l = K.sobreLista(r, { id: x.id, clienteNome: x.clienteNome, titulo: x.titulo, data: x.data, validade: x.validade, entrega: x.entrega, total: x.total, situacao: x.situacao, aceito: false, pendente: x.pendente }); return l && l.sort(function (a, b) { return /^NOVO-/.test(b.id) - /^NOVO-/.test(a.id); }); },
    'orcamentos.obter': function (r, x, d) { return d.id === x.id ? Object.assign({}, r, x) : undefined; } } });
})();
;
/* producao.js */
/* producao.js — ordens por etapa. Nenhum preço aparece aqui. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function pode() { return K.pode('producao', 'EDITAR'); }

  function abrirOrdem(id, q, aoMudar) {
    K.detalhe('Ordem ' + id, function () { return Promise.all([K.api('producao.obter', { id: id }), q ? Promise.resolve(q) : K.api('producao.quadro')]).then(function (r) { q = r[1]; return r[0]; }); }, function (o, j) {
      function mudou(texto) { return function (n) { j.mostrar(n); if (texto) K.aviso(texto); if (aoMudar) aoMudar(); }; }
      var i = q.etapas.findIndex(function (e) { return e.id === o.etapaId; }), proxima = q.etapas[i + 1], aberta = o.situacao === 'ABERTA', parada = o.situacao === 'PAUSADA', b = [];
      if (pode() && aberta) {
        b.push(proxima ? K.botao('Avançar para ' + proxima.nome, K.executar('producao.mover', { id: o.id, etapaId: proxima.id }, mudou('Etapa atualizada.')), 'principal') : K.botao('Concluir', concluir, 'principal'));
        b.push(K.botao('Mudar de etapa', function () { K.editar({ titulo: 'Mudar de etapa', rota: 'producao.mover', acao: 'Mudar', feito: 'Etapa atualizada.', valores: { etapaId: o.etapaId }, aoSalvar: mudou(), preparar: function (d) { d.id = o.id; return d; }, campos: [{ nome: 'etapaId', rotulo: 'Etapa', obrigatorio: true, opcoes: q.etapas.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] }); }));
        if (proxima) b.push(K.botao('Concluir', concluir));
      }
      if (pode() && (aberta || parada)) b.push(K.botao('Prazo e responsável', function () { alterar(o, q, mudou()); }));
      b.push(K.botao('Imprimir', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('producao.pdf', { id: o.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }));
      if (pode() && aberta) b.push(K.botao('Parar', function () { K.pedirMotivo({ titulo: 'Parar a ordem', texto: 'Ela continua na etapa atual, marcada como parada.', rota: 'producao.pausar', dados: { id: o.id, parar: true }, acao: 'Parar', feito: mudou('Ordem parada.') }); }));
      if (pode() && parada) b.push(K.botao('Retomar', K.executar('producao.pausar', { id: o.id, parar: false }, mudou('Ordem retomada.')), 'principal'));
      function concluir() { K.confirmar('Concluir a ordem?', 'O orçamento é concluído e os materiais usados saem do estoque. Confira os materiais antes.', 'Concluir').then(function (sim) { if (sim) K.executar('producao.concluir', { id: o.id }, mudou('Ordem concluída.'))({ currentTarget: el('button') }); }); }
      var sit = { ABERTA: i >= 0 ? q.etapas[i].nome : 'Aberta', PAUSADA: 'Parada', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada' }[o.situacao];
      return [K.fichas([['Cliente', o.clienteNome], ['Título', o.titulo], ['Situação', K.etiqueta(sit, { PAUSADA: 'alerta', CONCLUIDA: 'certo' }[o.situacao])], ['Motivo', o.motivo], ['Prazo', data(o.prazo)], ['Responsável', o.equipeNome], ['Endereço', o.endereco], ['WhatsApp', o.clienteWhatsapp ? el('a', { href: K.whatsapp(o.clienteWhatsapp), target: '_blank', rel: 'noopener' }, K.formato.telefone(o.clienteWhatsapp)) : ''], ['Orçamento', o.orcamentoId], ['Observações', o.observacoes]]),
        el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b),
        el('section', { class: 'secao pilha' }, el('h3', {}, 'O que fazer'), el('ul', { class: 'pagos' }, o.itens.map(function (x) { return el('li', {}, el('span', {}, x.descricao, x.largura ? el('small', {}, K.numero(x.pecas) + ' × ' + K.numero(x.largura) + ' m × ' + K.numero(x.altura) + ' m') : null), el('span', {}, K.numero(x.quantidade) + ' ' + x.unidade)); }))),
        el('section', { class: 'secao pilha' }, el('div', { class: 'secao-topo' }, el('h3', {}, 'Materiais'), pode() && (aberta || parada) ? K.botao('Informar o que foi usado', function () { materiais(o, mudou()); }, 'liso') : null),
          o.materiais.length ? K.lista({ itens: o.materiais, nome: ['material', 'materiais'], colunas: [{ rotulo: 'Material', valor: function (m) { return m.descricao; } }, { rotulo: 'Previsto', numero: true, valor: function (m) { return K.numero(m.previsto) + ' ' + m.unidade; } }, { rotulo: 'Usado', numero: true, valor: function (m) { return K.numero(m.usado) + ' ' + m.unidade; } }] }) : el('p', { class: 'vago' }, 'Nenhum material previsto. Informe os materiais usados na receita do item, em ' + K.termo('Produtos e serviços') + ', ou aqui.'),
          o.custoPrevisto || o.custoUsado ? K.fichas([['Custo previsto', K.formato.dinheiro(o.custoPrevisto)], ['Custo do que foi usado', K.formato.dinheiro(o.custoUsado)]]) : null),
        el('section', { class: 'secao pilha' }, el('h3', {}, 'Andamento'), el('ul', { class: 'pagos' }, o.historico.slice().reverse().map(function (h) { return el('li', {}, el('span', {}, h.etapa, el('small', {}, K.formato.dataHora(h.em) + ', ' + h.quem))); })))];
    }, { larga: true });
  }
  function alterar(o, q, feito) {
    K.editar({ titulo: 'Prazo e responsável', rota: 'producao.salvar', acao: 'Salvar', feito: 'Ordem atualizada.', valores: o, aoSalvar: feito, preparar: function (d) { d.id = o.id; return d; }, campos: [{ nome: 'prazo', rotulo: 'Prazo', tipo: 'data' }].concat(q.equipe.length ? [{ nome: 'equipeId', rotulo: 'Responsável', opcoes: q.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : [], [{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1500 }]) });
  }
  function materiais(o, feito) {
    var ops = o.produtos.map(function (p) { return { valor: p.id, rotulo: p.nome + ' (' + p.unidade + ')' }; });
    o.materiais.forEach(function (m) { if (!ops.some(function (x) { return x.valor === m.produtoId; })) ops.push({ valor: m.produtoId, rotulo: m.descricao + ' (' + m.unidade + ')' }); });
    if (!ops.length) return K.aviso('Cadastre os materiais antes, em ' + K.termo('Produtos e serviços') + '.', true);
    K.editar({ titulo: 'Materiais usados', rota: 'producao.salvar', acao: 'Salvar materiais', feito: 'Materiais atualizados.', valores: { materiais: o.materiais }, aoSalvar: feito, preparar: function (d) { d.id = o.id; return d; }, campos: [{ nome: 'materiais', rotulo: 'Materiais', tipo: 'linhas', acrescentar: 'Adicionar material', ajuda: 'Informe a quantidade que saiu de verdade, contando as perdas. O estoque é baixado na conclusão.', nova: function () { return { produtoId: ops[0].valor, usado: '' }; }, colunas: [{ nome: 'produtoId', rotulo: 'Material', opcoes: ops }, { nome: 'usado', rotulo: 'Usado', tipo: 'numero' }] }] });
  }

  function tela(area) {
    var filtro = '', lugar = el('div'), q = null, admin = K.pode('producao', 'TUDO');
    area.append(K.topo(K.termo('Produção'), '', admin ? K.botao('Etapas', function () { if (q) etapas(); }) : null));
    var atualizar = K.carregar(area, function () { return K.api('producao.quadro'); }, function (r) { q = r; desenhar(); return lugar; });
    function desenhar() {
      var pessoas = q.ordens.map(function (o) { return o.equipeNome; }).filter(function (n, i, a) { return n && a.indexOf(n) === i; }).sort();
      if (filtro && pessoas.indexOf(filtro) < 0) filtro = '';
      if (!q.ordens.length) return lugar.replaceChildren(el('div', { class: 'quadro estado' }, el('h2', {}, 'Nada em andamento'), el('p', {}, 'O orçamento aprovado entra aqui, na primeira etapa' + (q.etapas.length ? ': ' + q.etapas[0].nome : '') + '.')));
      var sel = el('select', { class: 'entrada', id: 'prod-quem', onchange: function (ev) { filtro = ev.target.value; desenhar(); } }, el('option', { value: '' }, 'Todos'), pessoas.map(function (n) { return el('option', { value: n }, n); })); sel.value = filtro;
      var visiveis = q.ordens.filter(function (o) { return !filtro || o.equipeNome === filtro; });
      // Etapa retirada do cadastro não deixa ordem invisível.
      var perdidas = visiveis.filter(function (o) { return !q.etapas.some(function (e) { return e.id === o.etapaId; }); });
      lugar.replaceChildren(el('div', {}, pessoas.length > 1 ? el('div', { class: 'filtro' }, el('label', { for: 'prod-quem' }, 'Responsável'), sel) : null,
        el('div', { class: 'etapas', tabindex: '0', role: 'group', 'aria-label': 'Ordens por etapa' }, q.etapas.concat(perdidas.length ? [{ id: null, nome: 'Outra etapa' }] : []).map(function (e) {
          var os = e.id === null ? perdidas : visiveis.filter(function (o) { return o.etapaId === e.id; });
          return el('section', { class: 'etapa-coluna' }, el('h2', {}, e.nome, el('span', { class: 'vago' }, ' ' + os.length)), os.length ? el('ul', {}, os.map(function (o) {
            return el('li', {}, el('button', { type: 'button', onclick: function () { abrirOrdem(o.id, q, atualizar); } }, el('strong', {}, o.clienteNome), o.titulo ? el('span', {}, o.titulo) : null, el('small', {}, [o.prazo ? 'Prazo ' + data(o.prazo) : 'Sem prazo', o.equipeNome].filter(Boolean).join(', ')), o.situacao === 'PAUSADA' ? K.etiqueta('Parada', 'alerta') : o.atrasada ? K.etiqueta('Atrasada', 'erro') : null));
          })) : el('p', { class: 'vago' }, 'Nenhuma'));
        }))));
    }
    function etapas() {
      K.editar({ titulo: 'Etapas', rota: 'producao.etapas', acao: 'Salvar etapas', feito: 'Etapas salvas.', valores: { etapas: q.etapas.map(function (e) { return { nome: e.nome }; }) }, aoSalvar: function (r) { q = r; desenhar(); }, campos: [{ nome: 'etapas', rotulo: 'Na ordem em que acontecem', tipo: 'linhas', ordenar: true, acrescentar: 'Adicionar etapa', ajuda: 'Cada empresa monta as suas. Uma etapa com ordens não pode ser retirada.', colunas: [{ nome: 'nome', rotulo: 'Etapa' }] }],
        // A linha não carrega o código: casa pelo nome e, no que sobrar, pela posição (nome trocado).
        preparar: function (d) {
          var usados = {}, r = d.etapas.map(function (x) { var e = q.etapas.find(function (y) { return y.nome.toLowerCase() === x.nome.toLowerCase(); }); if (e) usados[e.id] = true; return { id: e ? e.id : '', nome: x.nome }; });
          r.forEach(function (x, i) { var e = q.etapas[i]; if (!x.id && e && !usados[e.id]) { x.id = e.id; usados[e.id] = true; } });
          return { etapas: r };
        } });
    }
  }
  /** Dentro do orçamento aprovado ou concluído: a ordem ou o botão para criar. */
  K.parte('orcamento.detalhes', function (o, j) {
    if (['APROVADO', 'CONCLUIDO'].indexOf(o.situacao) < 0 || !K.pode('producao', 'VER')) return null;
    var lugar = el('p', { class: 'recado neutro' }, 'Verificando a ordem…');
    K.api('producao.doOrcamento', { orcamentoId: o.id }).then(function (r) {
      if (r.id) lugar.replaceChildren('Ordem ' + r.id + ': ' + r.etapa + '. ', K.botao('Abrir a ordem', function () { j.fechar(); abrirOrdem(r.id); }, 'liso'));
      else if (o.situacao === 'APROVADO' && pode()) lugar.replaceChildren('Ainda sem ordem. ', K.botao('Criar a ordem', K.executar('producao.criar', { orcamentoId: o.id }, function (n) { K.aviso('Ordem criada.'); j.fechar(); abrirOrdem(n.id); }), 'liso'));
      else lugar.remove();
    }).catch(function () { lugar.remove(); });
    return lugar;
  }, 'producao');
  K.modulo({ nome: 'producao', tabelas: { PRODUCAO_ORDENS: 'Ordens', PRODUCAO_ETAPAS: 'Etapas' }, acoes: { MOVER_ETAPA: 'Mudou de etapa', PARAR: 'Parou', RETOMAR: 'Retomou' }, telas: [{ rota: 'producao', grupo: 'Vendas', titulo: 'Produção', icone: 'etapas', mostrar: tela }] });
})();
;
/* producao_semrede.js */
/* producao_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('producao', function (h) {
    return [['producao.quadro']];
  }, function (h, ler) {
    return ler('producao.quadro').ordens.slice(0, 150).map(function (o) { return ['producao.obter', { id: o.id }]; });
  });
})();
;
/* clientes.js */
/* clientes.js — cadastro de clientes; no modo completo, também fornecedores, documento, endereço e contatos. */
(function () {
  'use strict';
  var K = window.KHN, el = K.el;
  var PAPEIS = [{ valor: 'CLIENTE', rotulo: 'Cliente' }, { valor: 'FORNECEDOR', rotulo: 'Fornecedor' }];
  var UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ').map(function (u) { return { valor: u, rotulo: u }; });
  function completo() { return K.ajuste('clientes.completo'); }
  function documento(v) {
    if ((v || '').length === 11) return v.replace(/^(.{3})(.{3})(.{3})(.{2})$/, '$1.$2.$3-$4');
    return (v || '').length === 14 ? v.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5') : v || '';
  }

  /** Campos do endereço, com busca pelo CEP. Usados também pela equipe. */
  function endereco() {
    return [
      { nome: 'cep', rotulo: 'CEP', meia: true, limite: 9, aoMudar: function (v, f) {
        if (v.replace(/\D/g, '').length !== 8) return;
        K.api('clientes.cep', { cep: v }).then(function (r) { ['logradouro', 'bairro', 'cidade', 'uf'].forEach(function (k) { if (r[k]) f.por(k, r[k]); }); f.erro('cep', ''); f.campo('numero').focus(); }).catch(function (e) { f.erro('cep', e.message.replace(/^CEP: /, '')); });
      } },
      { nome: 'uf', rotulo: 'UF', meia: true, opcoes: UFS }, { nome: 'logradouro', rotulo: 'Rua', limite: 160 }, { nome: 'numero', rotulo: 'Número', meia: true, limite: 20 }, { nome: 'complemento', rotulo: 'Complemento', meia: true, limite: 80 },
      { nome: 'bairro', rotulo: 'Bairro', meia: true, limite: 80 }, { nome: 'cidade', rotulo: 'Cidade', meia: true, limite: 80 }];
  }

  function campos() {
    var c = [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 }];
    if (completo()) c.push({ nome: 'papeis', rotulo: 'Esta pessoa ou empresa é', tipo: 'marcas', opcoes: PAPEIS }, { nome: 'documento', rotulo: 'CPF ou CNPJ', limite: 20, ajuda: 'Com um CNPJ, o sistema busca a razão social e o endereço.', aoMudar: buscarCnpj }, { nome: 'razaoSocial', rotulo: 'Razão social', limite: 160, quando: function (d) { return d.documento.replace(/[^0-9A-Za-z]/g, '').length > 11; } },
      { nome: 'inscricaoEstadual', rotulo: 'Inscrição estadual', limite: 30, quando: function (d) { return d.documento.replace(/[^0-9A-Za-z]/g, '').length > 11; } });
    c.push({ nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'telefone', ajuda: 'Com DDD.', meia: completo() }, { nome: 'email', rotulo: 'E-mail', tipo: 'email', limite: 200, meia: completo() }, { nome: 'aceitaMensagens', rotulo: 'Autorizou receber mensagens', tipo: 'booleano' });
    if (completo()) c = c.concat([{ tipo: 'titulo', rotulo: 'Endereço' }], endereco(), [{ tipo: 'titulo', rotulo: 'Mais informações' },
      { nome: 'contatos', rotulo: 'Outros contatos', tipo: 'linhas', acrescentar: 'Adicionar contato', colunas: [{ nome: 'nome', rotulo: 'Nome' }, { nome: 'funcao', rotulo: 'Função' }, { nome: 'telefone', rotulo: 'Telefone' }] }]);
    return c.concat({ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 });
  }

  /** Só completa o que está vazio. */
  function buscarCnpj(v, f) {
    if (v.replace(/[^0-9A-Za-z]/g, '').length !== 14) return;
    K.api('clientes.cnpj', { cnpj: v }).then(function (r) {
      var d = f.ler();
      ['nome', 'razaoSocial', 'email', 'cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'uf'].forEach(function (k) { if (!d[k] && r[k]) f.por(k, r[k]); });
      if (!d.whatsapp && /^55\d{2}9/.test(r.telefone)) f.por('whatsapp', K.formato.telefone(r.telefone));
      f.erro('documento', r.situacao && !/ATIVA/i.test(r.situacao) ? 'Situação na Receita: ' + r.situacao.toLowerCase() + '.' : '');
    }).catch(function (e) { f.erro('documento', e.message.replace(/^CNPJ: /, '')); });
  }

  function abrir(tabela, c) {
    var excluir = K.gravador('clientes.excluir'), valores = c ? Object.assign({}, c, { documento: documento(c.documento), contatos: (c.contatos || []).map(function (x) { return Object.assign({}, x, { telefone: K.formato.telefone(x.telefone) }); }) }) : { papeis: ['CLIENTE'] };
    K.editar({
      titulo: c ? c.nome : 'Novo cadastro', campos: campos(), valores: valores, rota: 'clientes.salvar', acao: completo() ? 'Salvar cadastro' : 'Salvar cliente', feito: completo() ? 'Cadastro salvo.' : 'Cliente salvo.', aoSalvar: tabela.trocar,
      extra: c && K.pode('clientes', 'TUDO') ? [{ texto: 'Excluir', classe: 'perigo', acao: function (fechar, botao) {
        K.confirmar('Excluir ' + c.nome + '?', 'O cadastro sai da lista. O histórico é mantido.', completo() ? 'Excluir cadastro' : 'Excluir cliente', true).then(function (sim) {
          if (!sim) return;
          K.ocupar(botao, function () {
            return excluir({ id: c.id }).then(function () { fechar(); K.aviso(completo() ? 'Cadastro excluído.' : 'Cliente excluído.'); tabela.retirar(c.id); }).catch(function (e) { K.aviso(e.message, true); });
          });
        });
      } }] : []
    });
  }

  function tela(area) {
    var novo = function () { abrir(tabela); };
    area.append(K.topo(K.termo('Clientes'), completo() ? 'Clientes e fornecedores em um cadastro só.' : '', K.pode('clientes', 'EDITAR') ? K.botao(completo() ? 'Novo cadastro' : 'Novo cliente', novo, 'principal') : null));
    var colunas = [
      { rotulo: 'Nome', valor: function (c) { return c.nome; }, busca: function (c) { return c.nome + ' ' + c.razaoSocial; } },
      { rotulo: 'WhatsApp', valor: function (c) { return c.whatsapp ? el('a', { href: K.whatsapp(c.whatsapp), target: '_blank', rel: 'noopener' }, K.formato.telefone(c.whatsapp)) : ''; }, busca: function (c) { return c.whatsapp + ' ' + K.formato.telefone(c.whatsapp); } }];
    if (completo()) colunas.push({ rotulo: 'CPF ou CNPJ', curto: true, valor: function (c) { return documento(c.documento); }, busca: function (c) { return c.documento + ' ' + documento(c.documento); } }, { rotulo: 'Cidade', valor: function (c) { return c.cidade; } },
      { rotulo: 'Papel', valor: function (c) { return c.papeis.map(function (p) { return { CLIENTE: 'Cliente', FORNECEDOR: 'Fornecedor', EQUIPE: 'Equipe' }[p]; }).join(', '); } });
    else colunas.push({ rotulo: 'E-mail', valor: function (c) { return c.email; } });
    var tabela = K.registros(area, {
      buscar: function () { return K.api('clientes.listar'); },
      ordenar: function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); },
      lista: {
        nome: completo() ? ['cadastro', 'cadastros'] : ['cliente', 'clientes'], buscar: true, aoAbrir: K.pode('clientes', 'EDITAR') ? function (c) { abrir(tabela, c); } : null,
        vazio: { titulo: completo() ? 'Nenhum cadastro' : 'Nenhum cliente cadastrado', texto: 'Cadastre o primeiro para começar.', acao: { texto: completo() ? 'Novo cadastro' : 'Cadastrar cliente', fn: novo } }, colunas: colunas }
    });
  }
  K.cadastro = { endereco: endereco, documento: documento };
  K.modulo({ nome: 'clientes', tabelas: { CLIENTES: 'Clientes' }, telas: [{ rota: 'clientes', grupo: 'Cadastros', titulo: 'Clientes', icone: 'pessoas', mostrar: tela }] });
})();
;
/* clientes_semrede.js */
/* clientes_semrede.js — o que este módulo leva para usar sem internet, e o cadastro que ele guarda até a rede voltar. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('clientes', function (h) {
    return [['clientes.listar']];
  });
  function opcao(r, x) { return r && x.papeis.indexOf('CLIENTE') >= 0 ? Object.assign({}, r, { clientes: K.sobreLista(r.clientes, { id: x.id, nome: x.nome, whatsapp: x.whatsapp }) }) : undefined; }
  K.guardaSemRede('clientes.salvar', { nome: 'Cadastro', provisorio: function (d, antes) {
    var x = Object.assign({ razaoSocial: '', email: '', cidade: '', contatos: [], papeis: ['CLIENTE'] }, antes, d);
    x.whatsapp = K.foneProvisorio(d.whatsapp); x.documento = String(d.documento || '').replace(/[^0-9A-Za-z]/g, '').toUpperCase(); x.contatos = (x.contatos || []).map(function (c) { return Object.assign({}, c, { telefone: K.foneProvisorio(c.telefone) }); });
    if (antes && antes.papeis && antes.papeis.indexOf('EQUIPE') >= 0) x.papeis = x.papeis.concat('EQUIPE'); return x;
  }, em: { 'clientes.listar': function (r, x) { return K.sobreLista(r, x); }, 'animais.opcoes': opcao, 'orcamentos.opcoes': opcao } });
})();
;
/* animais.js */
/* animais.js — ficha de cada animal, vacinas e outros cuidados. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, SIT = { VENCIDA: ['Vencida', 'erro'], VENCENDO: ['Vence logo', 'alerta'], INATIVO: ['Não atendemos mais', ''] };
  function pode() { return K.pode('animais', 'EDITAR'); }
  function retrato(a, classe) { return a.foto ? el('img', { src: a.foto, alt: '', class: 'retrato ' + (classe || '') }) : el('span', { class: 'retrato sem ' + (classe || ''), 'aria-hidden': 'true' }, K.icone('pata')); }
  function comOpcoes(fn) { return function (ev) { K.ocupar(ev && ev.currentTarget || el('button'), function () { return K.api('animais.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }

  /** Tudo o que quem cuida precisa saber. Usada também na visita e na hospedagem. */
  function rotina(a) {
    function bloco(t, v) { return v ? el('div', {}, el('h3', {}, t), el('p', { class: 'texto-livre' }, v)) : null; }
    return el('div', { class: 'pilha' }, bloco('Alimentação', a.alimentacao),
      (a.remediosHoje || []).length ? el('div', {}, el('h3', {}, 'Remédios'), el('ul', { class: 'pagos' }, a.remediosHoje.map(function (r) { return el('li', {}, el('span', {}, r.nome, el('small', {}, r.dose + ', ' + r.horarios)), r.ate ? el('span', { class: 'vago' }, 'até ' + data(r.ate)) : null); }))) : null,
      bloco('Saúde e alergias', a.saude), bloco('Comportamento', a.comportamento), bloco('Rotina e manias', a.rotina),
      a.veterinario || a.veterinarioFone ? el('div', {}, el('h3', {}, 'Veterinário'), el('p', {}, a.veterinario, a.veterinario && a.veterinarioFone ? ', ' : '', a.veterinarioFone ? el('a', { href: 'tel:+' + a.veterinarioFone }, K.formato.telefone(a.veterinarioFone)) : null), el('p', { class: a.emergencia ? 'vago' : 'problema' }, a.emergencia ? 'O tutor autoriza levar em caso de emergência.' : 'Sem autorização para levar: fale com o tutor antes.')) : null);
  }
  function descricao(a) { return [a.especie, a.raca, a.sexo, a.idade, a.peso ? K.numero(a.peso) + ' kg' : ''].filter(Boolean).join(', '); }
  K.animal = { retrato: retrato, rotina: rotina, descricao: descricao };

  function tela(area) {
    area.append(K.topo('Animais', '', pode() ? K.botao('Novo animal', comOpcoes(function (o) { formulario(o); }), 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('animais.listar'); }, ordenar: function (a, b) { return a.ativo === b.ativo ? a.nome.localeCompare(b.nome, 'pt-BR') : a.ativo ? -1 : 1; }, lista: { nome: ['animal', 'animais'], buscar: true, aoAbrir: function (a) { abrir(a.id, a.nome); }, vazio: { titulo: 'Nenhum animal cadastrado', texto: 'Cadastre o tutor em ' + K.termo('Clientes') + ' e depois os animais dele aqui.', acao: pode() ? { texto: 'Novo animal', fn: comOpcoes(function (o) { formulario(o); }) } : null }, colunas: [
      { rotulo: 'Nome', valor: function (a) { return a.nome; } }, { rotulo: 'Foto', valor: function (a) { return retrato(a); }, busca: function () { return ''; } }, { rotulo: 'Espécie', valor: function (a) { return [a.especie, a.raca].filter(Boolean).join(', '); } }, { rotulo: 'Tutor', valor: function (a) { return a.clienteNome; } }, { rotulo: 'Próximo cuidado', valor: function (a) { return a.vence ? a.venceNome + ', ' + data(a.vence) : ''; } }, { rotulo: 'Situação', valor: function (a) { return a.situacao ? K.etiqueta(SIT[a.situacao][0], SIT[a.situacao][1]) : ''; } }] } });
    function trocar(a) { K.api('animais.listar').then(function (l) { var x = l.find(function (y) { return y.id === a.id; }); if (x) tabela.trocar(x); }).catch(function () { /* a lista se refaz ao voltar */ }); }

    function abrir(id, nome) {
      K.detalhe(nome, function () { return K.api('animais.obter', { id: id }); }, function (a, j) {
        function mudou(n) { j.mostrar(n); trocar(n); }
        return [el('div', { class: 'animal-topo' }, retrato(a, 'grande'), el('div', {}, el('p', {}, el('strong', {}, descricao(a))), el('p', { class: 'vago' }, 'Tutor: ' + a.clienteNome), a.cor ? el('p', { class: 'vago' }, a.cor) : null, a.castrado ? el('p', { class: 'vago' }, a.castrado === 'Sim' ? 'Castrado' : 'Não castrado') : null, a.ativo ? null : K.etiqueta('Não atendemos mais'), a.motivo ? el('p', { class: 'vago' }, a.motivo) : null)),
          pode() ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Alterar ficha', comOpcoes(function (o) { formulario(o, a, mudou); })), a.pendente ? null : K.botao('Registrar cuidado', comOpcoes(function (o) { cuidado(o, a, null, mudou); }), 'principal')) : null, rotina(a),
          el('section', { class: 'secao' }, el('h3', {}, 'Vacinas e cuidados'), a.cuidados.length ? el('ul', { class: 'pagos' }, a.cuidados.map(function (s) { return el('li', {}, el('span', {}, s.nome, el('small', {}, s.tipo + ', ' + data(s.data) + (s.proxima ? '. Próxima: ' + data(s.proxima) : '') + (s.observacao ? '. ' + s.observacao : ''))), el('span', { class: 'lado' }, s.vencido ? K.etiqueta('Vencida', 'erro') : null, s.arquivoId ? K.botao('Ver anexo', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('animais.anexo', { id: s.arquivoId }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }, 'liso') : null, pode() ? K.botao('Alterar', comOpcoes(function (o) { cuidado(o, a, s, mudou); }), 'liso') : null)); })) : el('p', { class: 'vago' }, 'Nenhum registro ainda.'))];
      }, { larga: true });
    }
    function cuidado(o, a, s, feito) {
      K.editar({ titulo: s ? 'Alterar cuidado' : 'Registrar cuidado', rota: 'animais.cuidadoSalvar', acao: 'Salvar', feito: 'Cuidado registrado.', aoSalvar: feito, valores: s || { tipo: 'Vacina', data: K.hoje() }, extra: s && K.pode('animais', 'TUDO') ? [{ texto: 'Excluir', classe: 'perigo', acao: function (fechar) { K.confirmar('Excluir este registro?', s.nome + ', de ' + data(s.data) + '.', 'Excluir', true).then(function (sim) { if (sim) K.gravador('animais.cuidadoExcluir')({ id: s.id }).then(function (n) { fechar(); feito(n); K.aviso('Registro excluído.'); }).catch(function (e) { K.aviso(e.message, true); }); }); } }] : [],
        preparar: function (d) { d.animalId = a.id; if (s) d.id = s.id; var x = d.arquivo; delete d.arquivo; return x ? K.lerArquivo(x).then(function (l) { d.arquivo = l; return d; }) : d; }, campos: [{ nome: 'tipo', rotulo: 'Tipo', meia: true, obrigatorio: true, opcoes: o.cuidados.map(function (x) { return { valor: x, rotulo: x }; }) }, { nome: 'nome', rotulo: 'Nome', meia: true, obrigatorio: true, limite: 80, sugestoes: a.cuidados.map(function (x) { return x.nome; }).filter(function (x, n, l) { return l.indexOf(x) === n; }), ajuda: 'Exemplo: Antirrábica.' }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'proxima', rotulo: 'Próxima', tipo: 'data', meia: true, ajuda: 'O sistema avisa antes.' }, { nome: 'observacao', rotulo: 'Observação', limite: 300 }, K.campoArquivo({ nome: 'arquivo', rotulo: 'Foto da carteira ou comprovante' })] });
    }
    function formulario(o, a, feito) {
      if (!o.clientes.length) return K.aviso('Cadastre o tutor antes, em ' + K.termo('Clientes') + '.', true);
      function lista(l) { return l.map(function (x) { return { valor: x, rotulo: x }; }); }
      K.editar({ titulo: a ? a.nome : 'Novo animal', larga: true, rota: 'animais.salvar', acao: 'Salvar ficha', feito: 'Ficha salva.', valores: a || { ativo: true, especie: 'Cão', remedios: [] }, aoSalvar: function (n) { if (feito) feito(n); else { trocar(n); abrir(n.id, n.nome); } },
        preparar: function (d) { if (a) d.id = a.id; var f = d.arquivo; delete d.arquivo; return f ? K.reduzirFoto(f, { lado: 240, quadrada: true, maximo: 38000 }).then(function (u) { d.foto = u; return d; }) : d; },
        campos: [{ nome: 'clienteId', rotulo: 'Tutor', tipo: 'busca', obrigatorio: true, itens: o.clientes.map(function (c) { return { id: c.id, nome: c.nome, detalhe: K.formato.telefone(c.whatsapp) }; }) }, { nome: 'nome', rotulo: 'Nome do animal', obrigatorio: true, meia: true, limite: 60 }, { nome: 'especie', rotulo: 'Espécie', meia: true, obrigatorio: true, opcoes: lista(o.especies) }, { nome: 'raca', rotulo: 'Raça', meia: true, limite: 60 }, { nome: 'cor', rotulo: 'Cor e sinais', meia: true, limite: 100 }, { nome: 'sexo', rotulo: 'Sexo', meia: true, opcoes: lista(['Fêmea', 'Macho']) }, { nome: 'castrado', rotulo: 'Castrado', meia: true, opcoes: lista(['Sim', 'Não']) }, { nome: 'nascimento', rotulo: 'Nascimento', tipo: 'data', meia: true, ajuda: 'Pode ser aproximado.' }, { nome: 'peso', rotulo: 'Peso (kg)', tipo: 'numero', meia: true }, K.campoArquivo({ nome: 'arquivo', rotulo: a && a.foto ? 'Trocar a foto' : 'Foto', tipos: ['image/jpeg', 'image/png'], ajuda: 'O sistema corta no centro e reduz.' }),
          { tipo: 'titulo', nome: 't1', rotulo: 'Cuidado no dia a dia' }, { nome: 'alimentacao', rotulo: 'Alimentação', tipo: 'area', limite: 1500, ajuda: 'O que come, quanto, a que horas e onde fica.' }, { nome: 'remedios', rotulo: 'Remédios', tipo: 'linhas', acrescentar: 'Adicionar remédio', colunas: [{ nome: 'nome', rotulo: 'Nome' }, { nome: 'dose', rotulo: 'Dose' }, { nome: 'horarios', rotulo: 'Horários' }, { nome: 'ate', rotulo: 'Até', tipo: 'data' }] }, { nome: 'saude', rotulo: 'Saúde e alergias', tipo: 'area', limite: 1500 }, { nome: 'comportamento', rotulo: 'Comportamento', tipo: 'area', limite: 1500, ajuda: 'Medos, se morde, se foge, como reage a estranhos e a outros animais.' }, { nome: 'rotina', rotulo: 'Rotina e manias', tipo: 'area', limite: 1500 },
          { tipo: 'titulo', nome: 't2', rotulo: 'Emergência' }, { nome: 'veterinario', rotulo: 'Veterinário ou clínica', meia: true, limite: 120 }, { nome: 'veterinarioFone', rotulo: 'Telefone do veterinário', tipo: 'telefone', meia: true }, { nome: 'emergencia', rotulo: 'O tutor autoriza levar ao veterinário em emergência', tipo: 'booleano' }, { nome: 'ativo', rotulo: 'Atendemos este animal', tipo: 'booleano' }, { nome: 'motivo', rotulo: 'Por que saiu', limite: 200, quando: function (d) { return !d.ativo; } }] });
    }
  }
  K.modulo({ nome: 'animais', tabelas: { ANIMAIS: 'Animais', ANIMAIS_SAUDE: 'Vacinas e cuidados' }, telas: [{ rota: 'animais', grupo: 'Cadastros', titulo: 'Animais', icone: 'pata', mostrar: tela }] });
})();
;
/* animais_semrede.js */
/* animais_semrede.js — o que este módulo leva para usar sem internet, e o cadastro que ele guarda até a rede voltar. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('animais', function (h) {
    return [['animais.listar'], ['animais.opcoes']];
  }, function (h, ler) {
    return ler('animais.listar').filter(function (a) { return a.ativo; }).slice(0, 400).map(function (a) { return ['animais.obter', { id: a.id }]; });
  });
  function dono(x) { var c = ((K.aparelho.ler('animais.opcoes') || {}).clientes || []).find(function (y) { return y.id === x.clienteId; }); return c ? c.nome : ''; }
  K.guardaSemRede('animais.salvar', { nome: 'Animal', provisorio: function (d, antes) {
    var x = Object.assign({ foto: '', cuidados: [], idade: '' }, antes, d); x.clienteNome = dono(x) || x.clienteNome || ''; x.peso = K.lerNumero(d.peso) || null; x.veterinarioFone = K.foneProvisorio(d.veterinarioFone);
    x.remediosHoje = x.remedios = (d.remedios || []).filter(function (m) { return m.nome; }); return x;
  }, em: {
    'animais.listar': function (r, x) { return K.sobreLista(r, Object.assign({ id: x.id, nome: x.nome, foto: x.foto, especie: x.especie, raca: x.raca || '', clienteId: x.clienteId, clienteNome: x.clienteNome, ativo: x.ativo !== false, situacao: x.ativo === false ? 'INATIVO' : '', pendente: x.pendente }, /^NOVO-/.test(x.id) ? { vence: '', venceNome: '' } : {})); },
    'animais.obter': function (r, x, d) { return d.id === x.id ? Object.assign({}, r, x) : undefined; } } });
})();
;
/* carteirinha.js */
/* carteirinha.js — emissão, foto, impressão e segunda via. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, SIT = { ATIVA: ['Válida', 'certo'], VENCIDA: ['Vencida', 'erro'], SUSPENSA: ['Suspensa', 'alerta'], CANCELADA: ['Cancelada', ''] };
  function etiqueta(c) { return K.etiqueta(SIT[c.situacao][0], SIT[c.situacao][1]); }
  function cartao(c) { return K.cartao({ titulo: K.ajuste('carteirinha.titulo'), nome: c.clienteNome, numero: c.numero, categoria: c.categoria, validade: c.validade, foto: c.foto }, K.linkPublico('carteirinha/' + c.token)); }
  /** Recorta no formato 3x4 e reduz, para caber no cadastro. */
  function reduzir(a) {
    return K.lerArquivo(a).then(function (l) { return new Promise(function (ok, nao) { // data: e não blob:, que a política do site bloqueia
      var i = new Image(); i.onerror = function () { nao(erro('Foto: envie uma imagem JPG ou PNG.')); };
      i.onload = function () { var c = document.createElement('canvas'), e = Math.max(210 / i.width, 280 / i.height); c.width = 210; c.height = 280; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 210, 280); x.drawImage(i, (210 - i.width * e) / 2, (280 - i.height * e) / 3, i.width * e, i.height * e); var q = 0.85, r; do { r = c.toDataURL('image/jpeg', q); q -= 0.1; } while (r.length > 38000 && q > 0.2); ok(r); }; i.src = 'data:' + l.tipo + ';base64,' + l.base64;
    }); });
  }
  function erro(m) { var e = new Error(m); e.codigo = 'VALIDACAO'; return e; }
  function campos(nova, o) { return (nova ? [{ nome: 'clienteId', rotulo: 'Pessoa', tipo: 'busca', obrigatorio: true, itens: o.pessoas.map(function (p) { return { id: p.id, nome: p.nome, detalhe: K.formato.telefone(p.whatsapp) }; }) }] : []).concat([{ nome: 'categoria', rotulo: 'Categoria', limite: 40, meia: true, sugestoes: o.categorias, ajuda: 'Efetivo, dependente, honorário.' }, { nome: 'validade', rotulo: 'Válida até', tipo: 'data', meia: true, obrigatorio: !nova, ajuda: nova ? 'Em branco: ' + o.meses + ' meses.' : '' }], nova ? [{ nome: 'numero', rotulo: 'Número', tipo: 'inteiro', ajuda: 'Em branco: o próximo.' }] : [], [K.campoArquivo({ nome: 'arquivo', rotulo: 'Foto', tipos: ['image/jpeg', 'image/png'], ajuda: 'O sistema recorta no formato 3x4.' })]); }
  function comFoto(id) { return function (d) { var a = d.arquivo; delete d.arquivo; if (id) d.id = id; return a ? reduzir(a).then(function (f) { d.foto = f; return d; }) : d; }; }

  function tela(area) {
    var o = null, lugar = el('div'), pode = K.pode('carteirinha', 'EDITAR');
    area.append(K.topo(K.termo('Carteirinhas'), '', el('div', { class: 'acoes' }, K.botao('Imprimir várias', varias), pode ? K.botao('Emitir carteirinha', nova, 'principal') : null)));
    var atualizar = K.carregar(area, function () { return K.api('carteirinhas.listar'); }, function (r) { o = r; o.categorias = r.itens.map(function (c) { return c.categoria; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }); desenhar(); return lugar; });
    function desenhar() { lugar.replaceChildren(K.lista({ itens: o.itens, nome: ['carteirinha', 'carteirinhas'], buscar: true, aoAbrir: function (c) { abrir(c.id); }, vazio: { titulo: 'Nenhuma carteirinha', texto: 'Emita a primeira para alguém do cadastro.', acao: pode ? { texto: 'Emitir carteirinha', fn: nova } : null }, colunas: [{ rotulo: 'Nome', valor: function (c) { return c.clienteNome; } }, { rotulo: 'Número', numero: true, valor: function (c) { return String(c.numero); } }, { rotulo: 'Categoria', valor: function (c) { return c.categoria; } }, { rotulo: 'Válida até', curto: true, valor: function (c) { return data(c.validade); } }, { rotulo: 'Situação', valor: etiqueta }] })); }
    function nova() { if (!o) return; if (!o.pessoas.length) return K.aviso('Cadastre a pessoa antes, em ' + K.termo('Clientes') + '.', true); K.editar({ titulo: 'Emitir carteirinha', rota: 'carteirinhas.emitir', acao: 'Emitir', feito: 'Carteirinha emitida.', campos: campos(true, o), preparar: comFoto(), aoSalvar: function (c) { atualizar(); abrir(c.id); } }); }
    function abrir(id) {
      K.detalhe('Carteirinha', function () { return K.api('carteirinhas.obter', { id: id }); }, function (c, j) {
        var b = [], url = K.linkPublico('carteirinha/' + c.token), viva = c.situacao !== 'CANCELADA'; function mudou(texto) { return function (n) { j.mostrar(n); atualizar(); K.aviso(texto); }; }
        if (viva) b.push(K.botao('Imprimir', function () { K.imprimir(cartao(c)); }, 'principal'), K.botao('Copiar o link', function () { K.copiar(url); }), K.botao('Ver a conferência', function () { K.verPublico('carteirinha/' + c.token); }));
        if (pode && viva) b.push(K.botao('Alterar', function () { K.editar({ titulo: 'Alterar carteirinha', rota: 'carteirinhas.alterar', acao: 'Salvar', feito: 'Carteirinha salva.', valores: { categoria: c.categoria, validade: c.validade }, campos: campos(false, o), preparar: comFoto(c.id), aoSalvar: mudou('Carteirinha salva.') }); }));
        if (pode && (c.situacao === 'ATIVA' || c.situacao === 'VENCIDA')) b.push(K.botao('Renovar', K.executar('carteirinhas.renovar', { id: c.id }, mudou('Validade renovada.'))), K.botao('Segunda via', function () { K.confirmar('Emitir a segunda via?', 'O QR Code anterior deixa de valer.', 'Emitir segunda via').then(function (s) { if (s) K.executar('carteirinhas.renovar', { id: c.id, novaVia: true }, mudou('Segunda via emitida.'))({ currentTarget: el('button') }); }); }), K.botao('Suspender', motivo('SUSPENSA', 'Suspender a carteirinha?', 'Suspender')));
        if (pode && c.situacao === 'SUSPENSA') b.push(K.botao('Liberar', K.executar('carteirinhas.situacao', { id: c.id, para: 'ATIVA' }, mudou('Carteirinha liberada.')), 'principal'));
        if (pode && viva) b.push(K.botao('Cancelar carteirinha', motivo('CANCELADA', 'Cancelar a carteirinha?', 'Cancelar carteirinha'), 'perigo'));
        function motivo(para, t, acao) { return function () { K.pedirMotivo({ titulo: t, texto: 'Quem ler o QR Code vê que ela não vale.', rota: 'carteirinhas.situacao', dados: { id: c.id, para: para }, acao: acao, feito: mudou('Situação atualizada.') }); }; }
        return [cartao(c), K.fichas([['Situação', etiqueta(c)], ['Emitida em', data(c.emitida)], ['Via', c.via > 1 ? String(c.via) + 'ª' : ''], ['Motivo', c.motivo]]), el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b)];
      });
    }
    function varias(ev) {
      var l = o ? o.itens.filter(function (c) { return c.situacao === 'ATIVA'; }) : []; if (!l.length) return K.aviso('Nenhuma carteirinha válida para imprimir.', true);
      K.janela('Imprimir várias', K.formulario([{ nome: 'ids', rotulo: 'Quais', tipo: 'marcas', opcoes: l.map(function (c) { return { valor: c.id, rotulo: c.clienteNome }; }) }], { valores: { ids: [] }, acao: 'Imprimir', enviar: function (d) {
        if (!d.ids.length || d.ids.length > 30) throw erro('Quais: marque de 1 a 30.');
        return Promise.all(d.ids.map(function (id) { return K.api('carteirinhas.obter', { id: id }); })).then(function (cs) { K.imprimir(el('div', { class: 'folha-cartoes' }, cs.map(cartao)), 'A4', '14mm'); });
      } }));
    }
  }
  K.modulo({ nome: 'carteirinha', tabelas: { CARTEIRINHAS: 'Carteirinhas' }, acoes: { SEGUNDA_VIA: 'Emitiu segunda via', RENOVAR: 'Renovou' }, telas: [{ rota: 'carteirinhas', grupo: 'Cadastros', titulo: 'Carteirinhas', icone: 'carteirinha', mostrar: tela }] });
})();
;
/* carteirinha_semrede.js */
/* carteirinha_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('carteirinha', function (h) {
    return [['carteirinhas.listar']];
  }, function (h, ler) {
    return ler('carteirinhas.listar').itens.slice(0, 300).map(function (c) { return ['carteirinhas.obter', { id: c.id }]; });
  });
})();
;
/* eventos.js */
/* eventos.js — eventos, lista de presença e ata. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function tela(area) {
    var pode = K.pode('eventos', 'EDITAR');
    area.append(K.topo('Eventos', '', pode ? K.botao('Novo evento', function () { formulario(); }, 'principal') : null));
    var atualizar = K.carregar(area, function () { return K.api('eventos.listar'); }, function (r) {
      var hoje = K.hoje();
      return K.lista({ itens: r, nome: ['evento', 'eventos'], buscar: true, aoAbrir: function (e) { abrir(e.id); }, vazio: { titulo: 'Nenhum evento', texto: 'Reuniões, assembleias, cursos: com lista de presença e ata.', acao: pode ? { texto: 'Novo evento', fn: function () { formulario(); } } : null }, colunas: [{ rotulo: 'Evento', valor: function (e) { return e.titulo; } }, { rotulo: 'Data', curto: true, valor: function (e) { return data(e.data) + (e.hora ? ' ' + e.hora : ''); } }, { rotulo: 'Local', valor: function (e) { return e.local; } }, { rotulo: 'Presentes', numero: true, valor: function (e) { return e.inscritos ? e.presentes + ' de ' + e.inscritos : ''; } }, { rotulo: 'Situação', valor: function (e) { return e.situacao === 'CANCELADO' ? K.etiqueta('Cancelado', 'erro') : e.data === hoje ? K.etiqueta('Hoje', 'alerta') : e.data > hoje ? K.etiqueta('Marcado') : ''; } }] });
    });
    function formulario(e, feito) {
      K.editar({ titulo: e ? 'Alterar evento' : 'Novo evento', rota: 'eventos.salvar', acao: 'Salvar evento', feito: 'Evento salvo.', valores: e ? Object.assign({}, e, { vagas: e.vagas || '' }) : { data: K.hoje() }, aoSalvar: function (n) { atualizar(); if (feito) feito(n); else abrir(n.id); }, preparar: function (d) { if (e) d.id = e.id; return d; }, campos: [{ nome: 'titulo', rotulo: 'Título', obrigatorio: true, limite: 160 }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'hora', rotulo: 'Hora', tipo: 'hora', meia: true }, { nome: 'local', rotulo: 'Local', limite: 160 }, { nome: 'vagas', rotulo: 'Vagas', tipo: 'inteiro', ajuda: 'Em branco: sem limite.' }, { nome: 'descricao', rotulo: 'Descrição', tipo: 'area', limite: 2000 }] });
    }
    function abrir(id) {
      K.detalhe('Evento', function () { return K.api('eventos.obter', { id: id }); }, function (e, j) {
        var ativo = e.situacao !== 'CANCELADO', b = []; function mudou(texto) { return function (n) { j.mostrar(n); atualizar(); if (texto) K.aviso(texto); }; }
        function pdf(assinar) { return function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('eventos.pdf', { id: e.id, assinar: assinar }).then(K.baixar).catch(function (x) { K.aviso(x.message, true); }); }); }; }
        if (pode && ativo) b.push(K.botao('Alterar', function () { formulario(e, mudou()); }), K.botao(e.ata ? 'Alterar a ata' : 'Escrever a ata', function () { K.editar({ titulo: 'Ata', larga: true, rota: 'eventos.ata', acao: 'Salvar a ata', feito: 'Ata salva.', valores: e, aoSalvar: mudou(), preparar: function (d) { d.id = e.id; return d; }, campos: [{ nome: 'ata', rotulo: 'Texto', tipo: 'area', limite: 20000, ajuda: 'A lista de presentes entra sozinha no fim do PDF.' }] }); }));
        if (e.ata) b.push(K.botao('Baixar a ata', pdf(false))); if (e.pessoas.length) b.push(K.botao('Lista para assinar', pdf(true)));
        if (pode && ativo) b.push(K.botao('Cancelar evento', function () { K.pedirMotivo({ titulo: 'Cancelar o evento?', texto: 'Ele continua na lista, marcado como cancelado.', rota: 'eventos.cancelar', dados: { id: e.id }, acao: 'Cancelar evento', feito: mudou('Evento cancelado.') }); }, 'perigo'));
        var nomes = {}, campo = el('input', { type: 'text', class: 'entrada', id: 'evento-nome', list: 'evento-nomes', autocomplete: 'off', onkeydown: function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); incluir(el('button')); } } });
        e.cadastro.forEach(function (c) { if (!e.pessoas.some(function (p) { return p.clienteId === c.id; })) nomes[c.nome] = c.id; });
        /** Aceita nome do cadastro, convidado ou a leitura do QR Code por um leitor USB. */
        function incluir(botao) {
          var v = campo.value.trim(); if (!v) return campo.focus();
          if (/[0-9a-f]{32}\/?$/.test(v)) return K.ocupar(botao, function () { return ler(v); });
          K.executar('eventos.presenca', Object.assign({ eventoId: e.id, situacao: e.data <= K.hoje() ? 'PRESENTE' : 'INSCRITO' }, nomes[v] ? { clienteId: nomes[v] } : { nome: v }), function (n) { mudou()(n); var c = document.getElementById('evento-nome'); if (c) c.focus(); })({ currentTarget: botao });
        }
        function ler(codigo) { return K.api('eventos.lerCarteirinha', { eventoId: e.id, codigo: codigo }, 'leitura-' + Date.now()).then(function (r) { mudou()(r.evento); e = r.evento; var m = r.nome + (r.repetida ? ' já estava na lista.' : ': presença marcada.'); K.aviso(m); return m; }).catch(function (x) { K.aviso(x.message, true); return x.message; }); }
        return [el('h3', { class: 'titulo-evento' }, e.titulo), K.fichas([['Quando', data(e.data) + (e.hora ? ' às ' + e.hora : '')], ['Local', e.local], ['Vagas', e.vagas ? e.pessoas.length + ' de ' + e.vagas + ' preenchidas' : ''], ['Descrição', e.descricao], ['Motivo do cancelamento', e.motivo]]), el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b),
          el('section', { class: 'secao pilha' }, el('h3', {}, 'Presença: ' + e.presentes + ' de ' + e.pessoas.length), pode && ativo ? el('div', { class: 'campo' }, el('label', { for: 'evento-nome' }, e.leitor ? 'Nome ou QR Code da carteirinha' : 'Nome'), el('div', { class: 'com-botao' }, campo, K.botao('Incluir', function (ev) { incluir(ev.currentTarget); }), e.leitor && K.podeLer() ? K.botao('Câmera', function () { K.lerCamera('Ler carteirinhas', ler); }) : null), el('datalist', { id: 'evento-nomes' }, Object.keys(nomes).map(function (n) { return el('option', { value: n }); }))) : null,
            e.pessoas.length ? el('ul', { class: 'pagos' }, e.pessoas.map(function (p) { var c = el('input', { type: 'checkbox', disabled: !pode || !ativo, onchange: function () { c.disabled = true; K.api('eventos.presenca', { presencaId: p.id, situacao: c.checked ? 'PRESENTE' : 'INSCRITO' }, 'presenca-' + Date.now()).then(mudou()).catch(function (x) { c.disabled = false; c.checked = !c.checked; K.aviso(x.message, true); }); } }); c.checked = p.presente;
              return el('li', {}, el('label', { class: 'marcar' }, c, el('span', {}, p.nome, p.presente ? el('small', {}, 'Às ' + p.em.slice(11, 16) + (p.como === 'QR Code' ? ', pelo QR Code' : '')) : p.clienteId ? null : el('small', {}, 'Convidado'))), pode && ativo ? K.botaoIcone('fechar', 'Retirar ' + p.nome, K.executar('eventos.presenca', { presencaId: p.id, situacao: 'RETIRADO' }, mudou())) : null); })) : el('p', { class: 'vago' }, 'Ninguém na lista ainda.'))];
      }, { larga: true });
    }
  }
  K.modulo({ nome: 'eventos', tabelas: { EVENTOS: 'Eventos', EVENTOS_PRESENCAS: 'Presenças' }, acoes: { ATA: 'Escreveu a ata' }, telas: [{ rota: 'eventos', grupo: 'Atendimento', titulo: 'Eventos', icone: 'evento', mostrar: tela }] });
})();
;
/* eventos_semrede.js */
/* eventos_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('eventos', function (h) {
    return [['eventos.listar']];
  }, function (h, ler) {
    return ler('eventos.listar').slice(0, 20).map(function (e) { return ['eventos.obter', { id: e.id }]; });
  });
})();
;
/* arquivos.js */
/* arquivos.js — documentos de cada cliente e o que falta entregar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function tela(area) {
    var itens = [], lugar = el('div'), pode = K.pode('arquivos', 'EDITAR'), admin = K.pode('arquivos', 'TUDO');
    area.append(K.topo('Arquivos dos clientes', 'Ficam guardados no Drive da empresa, sem acesso público.'));
    K.carregar(area, function () { return K.api('arquivos.clientes'); }, function (r) { itens = r; desenhar(); return lugar; });
    function desenhar() { lugar.replaceChildren(K.lista({ itens: itens, nome: ['cliente', 'clientes'], buscar: true, aoAbrir: abrir, vazio: { titulo: 'Nenhum cliente', texto: 'Cadastre os clientes para guardar os documentos deles.' }, colunas: [{ rotulo: 'Cliente', valor: function (c) { return c.nome; } }, { rotulo: 'Arquivos', numero: true, valor: function (c) { return c.quantidade ? String(c.quantidade) : ''; } }, { rotulo: 'Falta entregar', valor: function (c) { return c.faltam.length ? K.etiqueta(c.faltam.length > 1 ? c.faltam.length + ' documentos' : c.faltam[0], 'alerta') : ''; } }] })); }
    function abrir(c) {
      K.detalhe(c.nome, function () { return K.api('arquivos.doCliente', { clienteId: c.id }); }, function (r, j) {
        function mudou(n) { j.mostrar(n); itens = itens.map(function (x) { return x.id === n.id ? n : x; }); desenhar(); }
        function enviar() { K.editar({ titulo: 'Adicionar arquivo', rota: 'arquivos.enviar', acao: 'Adicionar', feito: 'Arquivo guardado.', valores: { documento: r.faltam[0] || '' }, aoSalvar: mudou, campos: [{ nome: 'documento', rotulo: 'Documento', obrigatorio: true, limite: 80, sugestoes: r.esperados }, K.campoArquivo({ nome: 'arquivo', rotulo: 'Arquivo', obrigatorio: true }), { nome: 'validade', rotulo: 'Validade', tipo: 'data', ajuda: 'Só para documento que vence.' }, { nome: 'observacao', rotulo: 'Observação', limite: 300 }], preparar: function (d) { return K.lerArquivo(d.arquivo).then(function (a) { return Object.assign(a, { clienteId: r.id, documento: d.documento, validade: d.validade, observacao: d.observacao }); }); } }); }
        return [r.faltam.length ? el('p', { class: 'recado alerta' }, 'Falta entregar: ' + r.faltam.join(', ') + '.') : null, pode ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Adicionar arquivo', enviar, 'principal')) : null,
          r.itens.length ? el('ul', { class: 'pagos' }, r.itens.map(function (a) { return el('li', {}, el('span', {}, a.tipo, el('small', {}, a.nome + (a.validade ? ', válido até ' + data(a.validade) : '')), a.observacao ? el('small', {}, a.observacao) : null), el('span', { class: 'lado' }, a.vencido ? K.etiqueta('Vencido', 'erro') : null, K.botao('Baixar', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('arquivos.baixar', { id: a.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }, 'liso'),
            admin ? K.botao('Retirar', function () { K.confirmar('Retirar o arquivo?', a.tipo + ', ' + a.nome + '. Ele sai da lista deste cliente.', 'Retirar', true).then(function (s) { if (s) K.executar('arquivos.retirar', { id: a.id }, function (n) { mudou(n); K.aviso('Arquivo retirado.'); })({ currentTarget: el('button') }); }); }, 'liso') : null)); })) : el('p', { class: 'vago' }, 'Nenhum arquivo ainda.')];
      });
    }
  }
  K.modulo({ nome: 'arquivos', tabelas: { CLIENTES_ARQUIVOS: 'Arquivos dos clientes' }, telas: [{ rota: 'arquivos', grupo: 'Cadastros', titulo: 'Arquivos', icone: 'pasta', mostrar: tela }] });
})();
;
/* arquivos_semrede.js */
/* arquivos_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('arquivos', function (h) {
    return [['arquivos.clientes']];
  }, function (h, ler) {
    return ler('arquivos.clientes').sort(function (a, b) { return b.quantidade - a.quantidade; }).slice(0, 200).map(function (c) { return ['arquivos.doCliente', { clienteId: c.id }]; });
  });
})();
;
/* itens.js */
/* itens.js — editor de itens usado por orçamentos e compras. O total mostrado é prévia; o servidor refaz a conta. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  /**
   * Campo de formulário com os itens.
   * op: { produtos, unidades, livre (aceita item fora do cadastro), medidas, preco(produto), rotuloPreco, aoMudar(total) }
   */
  K.camposItens = function (op) {
    return { nome: 'itens', rotulo: 'Itens', tipo: 'proprio', criar: function (valores, id) {
      var corpo = el('div', { class: 'itens' }), n = 0, porNome = {};
      op.produtos.forEach(function (p) { porNome[p.nome] = p; if (p.codigo) porNome[p.codigo + ' ' + p.nome] = p; });
      var opcoes = el('datalist', { id: id + '-produtos' }, op.produtos.map(function (p) { return el('option', { value: (p.codigo ? p.codigo + ' ' : '') + p.nome }); }));
      function caixa(rotulo, classe, e) { return el('div', { class: classe }, el('label', { for: e.id }, rotulo), e); }
      function linha(v) {
        n++;
        var base = id + '-' + n, sugerido = '', escolhido = v.produtoId ? { id: v.produtoId, texto: v.descricao, unidade: v.unidade } : null;
        function campo(nome, valor) { return el('input', { type: 'text', inputmode: 'decimal', class: 'entrada', id: base + nome, value: valor === null || valor === undefined ? '' : String(valor).replace('.', ','), oninput: conta }); }
        var desc = el('input', { type: 'text', class: 'entrada', id: base + 'd', list: opcoes.id, maxlength: 300, autocomplete: 'off', value: v.descricao || '', oninput: escolher });
        var un = el('select', { class: 'entrada', id: base + 'u' }, (op.unidades || ['un']).map(function (u) { return el('option', { value: u }, u); })), pecas = campo('q', v.pecas || 1), larg = campo('l', v.largura), alt = campo('a', v.altura), preco = campo('p', v.preco), total = el('output', {}), nota = el('span', { class: 'ajuda' });
        un.value = v.unidade || 'un'; preco.readOnly = !!op.precoFixo; // custo que vem do cadastro
        var caixaUn = caixa('Unidade', 'c-un', un);
        function escolher() {
          var p = porNome[desc.value.trim()];
          if (p) { escolhido = { id: p.id, texto: desc.value.trim(), unidade: p.unidade }; var x = String(op.preco(p) || '').replace('.', ','); if (op.precoFixo || !preco.value || preco.value === sugerido) preco.value = sugerido = x; }
          else if (!escolhido || desc.value.trim() !== escolhido.texto) escolhido = null;
          conta();
        }
        function quantidade() { var q = K.lerNumero(pecas.value), l = K.lerNumero(larg.value), a = K.lerNumero(alt.value); return op.medidas && l && a ? Math.round(q * l * a * 1000) / 1000 : q; }
        function conta() {
          caixaUn.hidden = !op.livre || !!escolhido;
          l.valor = Math.round(quantidade() * K.lerNumero(preco.value) * 100) / 100;
          var medida = op.medidas && K.lerNumero(larg.value) && K.lerNumero(alt.value);
          total.textContent = K.formato.dinheiro(l.valor);
          nota.textContent = 'Total' + (medida ? ', ' + K.numero(quantidade()) + ' m²' : escolhido ? ' em ' + escolhido.unidade : '');
          somar();
        }
        var l = el('div', { class: 'item', role: 'group', 'aria-label': 'Item da lista' }, caixa(op.livre ? 'Descrição' : 'Item', 'c-desc', desc), caixaUn, caixa(op.medidas ? 'Peças' : 'Quantidade', '', pecas),
          op.medidas ? caixa('Largura (m)', '', larg) : null, op.medidas ? caixa('Altura (m)', '', alt) : null, caixa(op.rotuloPreco, 'c-preco', preco), el('div', { class: 'c-total' }, nota, total),
          K.botaoIcone('fechar', 'Remover o item', function () { l.remove(); somar(); }));
        l.ler = function () {
          var d = { produtoId: escolhido ? escolhido.id : '', descricao: escolhido && porNome[escolhido.texto] ? porNome[escolhido.texto].nome : desc.value.trim(), unidade: un.value, pecas: pecas.value.trim(), preco: preco.value.trim() };
          if (op.medidas) { d.largura = larg.value.trim(); d.altura = alt.value.trim(); }
          return d;
        };
        conta();
        return l;
      }
      function filhos() { return Array.prototype.slice.call(corpo.children); }
      function somar() { if (op.aoMudar) op.aoMudar(filhos().reduce(function (s, l) { return s + (l.valor || 0); }, 0)); }
      (valores && valores.length ? valores : [{}]).forEach(function (v) { corpo.append(linha(v)); }); somar(); // a última linha entra depois da própria conta
      return { elemento: el('div', { tabindex: '-1' }, corpo, opcoes, K.botao('Adicionar item', function () { var l = linha({}); corpo.append(l); l.querySelector('.entrada').focus(); }, 'liso')),
        ler: function () { return filhos().map(function (l) { return l.ler(); }).filter(function (d) { return d.descricao || (d.preco && !op.precoFixo); }); } };
    } };
  };
  /** Tabela dos itens gravados. */
  K.tabelaItens = function (itens, rotuloPreco) {
    return el('div', { class: 'quadro' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', { scope: 'col' }, 'Item'), ['Quantidade', rotuloPreco || 'Valor', 'Total'].map(function (t) { return el('th', { scope: 'col', class: 'numero' }, t); }))), el('tbody', {}, itens.map(function (i) {
      return el('tr', {}, el('td', { 'data-rotulo': 'Item' }, i.descricao, i.largura ? el('p', { class: 'ajuda' }, K.numero(i.pecas) + ' × ' + K.numero(i.largura) + ' m × ' + K.numero(i.altura) + ' m') : null),
        el('td', { class: 'numero', 'data-rotulo': 'Quantidade' }, K.numero(i.quantidade) + ' ' + (i.largura ? 'm²' : i.unidade)), el('td', { class: 'numero', 'data-rotulo': rotuloPreco || 'Valor' }, K.formato.dinheiro(i.preco)), el('td', { class: 'numero', 'data-rotulo': 'Total' }, K.formato.dinheiro(i.total)));
    }))));
  };
})();
;
/* produtos.js */
/* produtos.js — cadastro de produtos, materiais e serviços. */
(function () {
  'use strict';
  var K = KHN, dinheiro = K.formato.dinheiro;
  var TIPOS = [{ valor: 'PRODUTO', rotulo: 'Produto que vendo' }, { valor: 'MATERIAL', rotulo: 'Material que uso' }, { valor: 'SERVICO', rotulo: 'Serviço' }], CURTO = { PRODUTO: 'Produto', MATERIAL: 'Material', SERVICO: 'Serviço' };
  K.modulo({ nome: 'produtos', tabelas: { PRODUTOS: 'Produtos e serviços' }, acoes: { CUSTO_MEDIO: 'Refez o custo médio' }, telas: [{ rota: 'produtos', grupo: 'Cadastros', titulo: 'Produtos e serviços', icone: 'etiqueta', mostrar: function (area) {
    var unidades = [], itens = [], pode = K.pode('produtos', 'EDITAR'), novo = function () { abrir(); };
    function abrir(p) {
      var naoServico = function (d) { return d.tipo !== 'SERVICO'; }, categorias = itens.map(function (x) { return x.categoria; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }).sort();
      var materiais = itens.filter(function (x) { return x.tipo !== 'SERVICO' && !x.composicao.length && (x.ativo || (p && p.composicao.some(function (m) { return m.produtoId === x.id; }))) && !(p && x.id === p.id); }).map(function (x) { return { valor: x.id, rotulo: x.nome + ' (' + x.unidade + ')' }; });
      K.editar({ titulo: p ? p.nome : 'Novo item', rota: 'produtos.salvar', acao: 'Salvar item', feito: 'Item salvo.', valores: p || { tipo: 'PRODUTO', unidade: 'un', ativo: true }, aoSalvar: function (r) { itens = itens.filter(function (x) { return x.id !== r.id; }).concat(r); tabela.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 }, { nome: 'tipo', rotulo: 'Tipo', meia: true, obrigatorio: true, opcoes: TIPOS }, { nome: 'unidade', rotulo: 'Unidade', meia: true, obrigatorio: true, opcoes: unidades.map(function (u) { return { valor: u, rotulo: u }; }) },
        { nome: 'preco', rotulo: 'Preço de venda', meia: true, tipo: 'numero' }, { nome: 'custo', rotulo: 'Custo', meia: true, tipo: 'numero', quando: function (d) { return !d.composicao.some(function (m) { return m.quantidade; }); }, ajuda: K.ativo('compras') && K.ativo('estoque') ? 'Refeito a cada compra.' : '' }, { nome: 'codigo', rotulo: 'Código', meia: true, limite: 40 }, { nome: 'categoria', rotulo: 'Categoria', meia: true, limite: 60, sugestoes: categorias }].concat(K.ativo('estoque') ? [
          { nome: 'controlaEstoque', rotulo: 'Controlar o estoque', tipo: 'booleano', quando: naoServico }, { nome: 'estoqueMinimo', rotulo: 'Avisar quando chegar a', tipo: 'numero', quando: function (d) { return naoServico(d) && d.controlaEstoque; } }] : [],
        [{ nome: 'composicao', rotulo: 'Materiais usados', tipo: 'linhas', acrescentar: 'Adicionar material', ajuda: 'O que se gasta para fazer uma unidade. O custo passa a vir daqui, e o estoque desses materiais é baixado na entrega.', quando: function (d) { return d.tipo !== 'MATERIAL'; }, nova: function () { return { produtoId: materiais[0] ? materiais[0].valor : '', quantidade: '' }; }, colunas: [{ nome: 'produtoId', rotulo: 'Material', opcoes: materiais }, { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'numero' }] },
         { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 500 }, { nome: 'ativo', rotulo: 'Disponível para uso', tipo: 'booleano' }]),
        preparar: function (d) { if (d.tipo === 'MATERIAL') d.composicao = []; if (p) { d.id = p.id; if (d.controlaEstoque === undefined) { d.controlaEstoque = p.controlaEstoque; d.estoqueMinimo = p.estoqueMinimo; } } return d; },
        extra: p && K.pode('produtos', 'TUDO') ? [{ texto: 'Excluir', classe: 'perigo', acao: function (fechar, b) {
          K.confirmar('Excluir ' + p.nome + '?', 'O item sai da lista. O que já foi lançado com ele continua.', 'Excluir item', true).then(function (sim) { if (sim) K.executar('produtos.excluir', { id: p.id }, function () { fechar(); tabela.retirar(p.id); K.aviso('Item excluído.'); })({ currentTarget: b }); });
        } }] : [] });
    }
    area.append(K.topo(K.termo('Produtos e serviços'), '', pode ? K.botao('Novo item', novo, 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('produtos.listar').then(function (r) { unidades = r.unidades; return (itens = r.itens); }); }, ordenar: function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: {
      nome: ['item', 'itens'], buscar: true, aoAbrir: pode ? abrir : null, vazio: { titulo: 'Nenhum item cadastrado', texto: 'Cadastre o que a empresa vende, usa ou faz.', acao: pode ? { texto: 'Cadastrar item', fn: novo } : null }, colunas: [
        { rotulo: 'Nome', valor: function (p) { return p.nome; }, busca: function (p) { return p.nome + ' ' + p.codigo; } }, { rotulo: 'Tipo', valor: function (p) { return CURTO[p.tipo]; } }, { rotulo: 'Categoria', valor: function (p) { return p.categoria; } },
        { rotulo: 'Custo', numero: true, valor: function (p) { return p.custo ? dinheiro(p.custo) : ''; } }, { rotulo: 'Preço', numero: true, valor: function (p) { return p.preco ? dinheiro(p.preco) + ' / ' + p.unidade : ''; } }, { rotulo: 'Situação', valor: function (p) { return K.etiqueta(p.ativo ? 'Disponível' : 'Desativado', p.ativo ? 'certo' : ''); } }] } });
  } }] });
})();
;
/* produtos_semrede.js */
/* produtos_semrede.js — o que este módulo leva para usar sem internet, e o cadastro que ele guarda até a rede voltar. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('produtos', function (h) {
    return [['produtos.listar']];
  });
  K.guardaSemRede('produtos.salvar', { nome: 'Item', provisorio: function (d, antes) {
    var x = Object.assign({ composicao: [] }, antes, d); x.preco = K.lerNumero(d.preco); x.custo = K.lerNumero(d.custo); x.estoqueMinimo = K.lerNumero(d.estoqueMinimo); x.codigo = String(d.codigo || '').toUpperCase(); x.composicao = (x.composicao || []).filter(function (m) { return m.produtoId; }); return x;
  }, em: {
    'produtos.listar': function (r, x) { return r && Object.assign({}, r, { itens: K.sobreLista(r.itens, x) }); },
    'orcamentos.opcoes': function (r, x) { return r && x.ativo !== false ? Object.assign({}, r, { produtos: K.sobreLista(r.produtos, { id: x.id, nome: x.nome, codigo: x.codigo, unidade: x.unidade, preco: x.preco, custo: x.custo }) }) : undefined; } } });
})();
;
/* estoque.js */
/* estoque.js — saldo, movimentos e contagem. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  K.modulo({ nome: 'estoque', tabelas: { ESTOQUE_MOVIMENTOS: 'Estoque' }, telas: [{ rota: 'estoque', grupo: 'Estoque', titulo: 'Estoque', icone: 'caixa', mostrar: function (area) {
    var pode = K.pode('estoque', 'EDITAR'), dados = null;
    area.append(K.topo('Estoque'));
    var atualizar = K.carregar(area, function () { return K.api('estoque.listar'); }, function (r) {
      dados = r;
      var itens = r.itens.sort(function (a, b) { return b.baixo - a.baixo || a.nome.localeCompare(b.nome, 'pt-BR'); });
      return el('div', {}, itens.length ? el('p', { class: 'total' }, K.formato.dinheiro(r.valor), el('small', {}, 'em estoque, pelo custo')) : null, K.lista({ itens: itens, nome: ['item', 'itens'], buscar: true, aoAbrir: abrir,
        vazio: { titulo: 'Nenhum item com estoque', texto: 'No cadastro do produto ou material, marque Controlar o estoque.' }, colunas: [
          { rotulo: 'Item', valor: function (i) { return i.nome; }, busca: function (i) { return i.nome + ' ' + i.codigo; } }, { rotulo: 'Categoria', valor: function (i) { return i.categoria; } }, { rotulo: 'Saldo', numero: true, valor: function (i) { return K.numero(i.saldo) + ' ' + i.unidade; } },
          { rotulo: 'Mínimo', numero: true, valor: function (i) { return i.minimo ? K.numero(i.minimo) : ''; } }, { rotulo: 'Valor', numero: true, valor: function (i) { return i.valor ? K.formato.dinheiro(i.valor) : ''; } }, { rotulo: 'Situação', valor: function (i) { return i.baixo ? K.etiqueta(i.saldo < 0 ? 'Negativo' : 'Baixo', 'alerta') : K.etiqueta('Normal', 'certo'); } }] }));
    });
    function abrir(i) {
      K.detalhe(i.nome, function () { return K.api('estoque.historico', { produtoId: i.id }); }, function (r, j) {
        function feito(n) { j.mostrar(n); atualizar(); }
        return [el('p', { class: 'total' }, K.numero(r.saldo) + ' ' + r.unidade), pode ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Lançar movimento', function () { movimentar(i, feito); }, 'principal'), K.botao('Lançar quebra ou perda', function (ev) { K.ocupar(ev.currentTarget, function () { return K.lancarPerda(function () { K.api('estoque.historico', { produtoId: i.id }).then(feito, function (e) { K.aviso(e.message, true); }); }, i); }); }), K.botao('Acertar pela contagem', function () { contar(i, r, feito); })) : null,
          r.itens.length ? K.lista({ itens: r.itens, nome: ['movimento', 'movimentos'], colunas: [{ rotulo: 'Data', curto: true, valor: function (m) { return K.formato.data(m.data); } }, { rotulo: 'Movimento', valor: function (m) { return m.operacao + (m.observacao ? ': ' + m.observacao : ''); } },
            { rotulo: 'Quantidade', numero: true, valor: function (m) { return (m.quantidade > 0 ? '+' : '\u2212') + K.numero(Math.abs(m.quantidade)); } }, { rotulo: 'Saldo', numero: true, valor: function (m) { return K.numero(m.saldo); } }] }) : el('p', { class: 'vago' }, 'Nenhum movimento ainda.')];
      }, { larga: true });
    }
    function movimentar(i, feito) {
      K.editar({ titulo: 'Movimento de ' + i.nome, rota: 'estoque.movimentar', acao: 'Lançar', feito: 'Movimento lançado.', valores: { data: K.hoje() }, aoSalvar: feito, preparar: function (d) { d.produtoId = i.id; return d; }, campos: [
        { nome: 'operacao', rotulo: 'O que aconteceu', obrigatorio: true, opcoes: dados.operacoes.map(function (o) { return { valor: o.codigo, rotulo: o.nome + (o.estoque === 'ENTRADA' ? ' (entrada)' : ' (saída)') }; }) }, { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'numero', meia: true, obrigatorio: true, ajuda: 'Em ' + i.unidade + '.' }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true },
        { nome: 'custo', rotulo: 'Custo por unidade', tipo: 'numero', quando: function (d) { return dados.operacoes.some(function (o) { return o.codigo === d.operacao && o.estoque === 'ENTRADA'; }); } }, { nome: 'observacao', rotulo: 'Observação', limite: 300 }] });
    }
    function contar(i, r, feito) {
      K.editar({ titulo: 'Contagem de ' + i.nome, rota: 'estoque.contar', acao: 'Acertar o saldo', feito: 'Saldo acertado.', aoSalvar: feito, preparar: function (d) { d.produtoId = i.id; return d; }, campos: [
        { nome: 'contado', rotulo: 'Quantidade contada', tipo: 'numero', obrigatorio: true, ajuda: 'O sistema tem ' + K.numero(r.saldo) + ' ' + r.unidade + ' e lança a diferença.' }, { nome: 'observacao', rotulo: 'Observação', limite: 300 }] });
    }
  } }] });
})();
;
/* estoque_semrede.js */
/* estoque_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('estoque', function (h) {
    return [['estoque.listar'], ['estoque.giro', { dias: 30, usoInterno: false }], ['estoque.sugestao', { cobrir: '', entrega: '', dias: 30 }], ['perdas.listar'], ['perdas.opcoes'], ['inventarios.listar']].concat(h.mesAteHoje.map(function (p) { return ['estoque.auditoria', p]; }));
  }, function (h, ler) {
    return ler('estoque.listar').itens.slice(0, 200).map(function (i) { return ['estoque.historico', { produtoId: i.id }]; }).concat(ler('inventarios.listar').itens.slice(0, 5).map(function (i) { return ['inventarios.obter', { id: i.id }]; }));
  });
})();
;
/* inventario.js */
/* inventario.js — contagem e conferência do estoque. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { ABERTO: ['Em andamento', 'alerta'], FECHADO: ['Fechado', 'certo'], CANCELADO: ['Cancelado', ''] };
  function sem(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function sinal(v, f) { return v ? el('span', { class: v < 0 ? 'estorno' : null }, (v < 0 ? '\u2212' : '+') + f(Math.abs(v))) : f(0); }
  function abas(rotulo, itens, atual, mudar) { var a = el('div', { class: 'abas', role: 'group', 'aria-label': rotulo }, itens.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x[0] === atual), onclick: function (ev) { a.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); mudar(x[0]); } }, x[1]); })); return a; }
  /** Aceita soma: 12+5 (o mesmo item em dois lugares). null quando não é número. */
  function quanto(t) { t = String(t).replace(/\s/g, ''); if (!/^\d+([.,]\d{1,3})?(\+\d+([.,]\d{1,3})?)*$/.test(t)) return null; return Math.round(t.split('+').reduce(function (s, x) { return s + Number(x.replace(',', '.')); }, 0) * 1000) / 1000; }
  function pdf(id, folha) { return function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('inventarios.pdf', { id: id, folha: folha }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }; }

  function tela(area) {
    var admin = K.pode('estoque', 'TUDO'), visita = area.dataset.visita;
    listar();
    function limpar() { area.replaceChildren(); area.dataset.visita = visita = visita.split('.')[0] + '.' + Date.now(); }
    function listar() {
      var o = null; limpar();
      area.append(K.topo('Inventários', '', admin ? K.botao('Abrir inventário', novo, 'principal') : null));
      K.carregar(area, function () { return K.api('inventarios.listar'); }, function (r) {
        o = r;
        return K.lista({ itens: r.itens, nome: ['inventário', 'inventários'], aoAbrir: function (i) { abrir(i.id); }, vazio: { titulo: 'Nenhum inventário', texto: admin ? 'Conte tudo de uma vez ou uma parte por semana. A empresa não precisa parar.' : 'Quando um administrador abrir um inventário, ele aparece aqui para você contar.', acao: admin ? { texto: 'Abrir inventário', fn: novo } : null }, colunas: [
          { rotulo: 'Inventário', valor: function (i) { return i.nome; } }, { rotulo: 'Aberto em', curto: true, valor: function (i) { return data(i.abertoEm); } }, { rotulo: 'Contados', numero: true, valor: function (i) { return i.contados + ' de ' + i.total; } }]
          .concat(admin ? [{ rotulo: 'Faltas', numero: true, valor: function (i) { return i.resumo && i.resumo.valorFaltas ? dinheiro(i.resumo.valorFaltas) : ''; } }, { rotulo: 'Sobras', numero: true, valor: function (i) { return i.resumo && i.resumo.valorSobras ? dinheiro(i.resumo.valorSobras) : ''; } }] : [], [{ rotulo: 'Situação', valor: function (i) { return K.etiqueta(SIT[i.situacao][0], SIT[i.situacao][1]); } }]) });
      });
      function novo() {
        if (!o) return;
        if (!o.produtos.length) return K.aviso('Nenhum item controla estoque. Marque isso no cadastro do produto ou material.', true);
        K.editar({ titulo: 'Abrir inventário', rota: 'inventarios.abrir', acao: 'Abrir inventário', feito: 'Inventário aberto.', valores: { escopo: 'TUDO', cego: o.cega, categorias: [], produtos: [] }, aoSalvar: function (i) { mostrar(i); }, campos: [{ nome: 'nome', rotulo: 'Nome', limite: 100, ajuda: 'Em branco: Inventário de ' + data(K.hoje()) + '.' },
          { nome: 'escopo', rotulo: 'O que contar', obrigatorio: true, opcoes: [{ valor: 'TUDO', rotulo: 'Todo o estoque (' + o.produtos.length + ')' }, { valor: 'CATEGORIAS', rotulo: 'Algumas categorias' }, { valor: 'ITENS', rotulo: 'Itens escolhidos' }] },
          { nome: 'categorias', rotulo: 'Categorias', tipo: 'marcas', quando: function (d) { return d.escopo === 'CATEGORIAS'; }, opcoes: o.categorias.map(function (c) { return { valor: c.nome, rotulo: (c.nome || 'Sem categoria') + ' (' + c.itens + ')' }; }) },
          { nome: 'produtos', rotulo: 'Itens', tipo: 'marcas', quando: function (d) { return d.escopo === 'ITENS'; }, opcoes: o.produtos.map(function (p) { return { valor: p.id, rotulo: p.nome }; }) },
          { nome: 'cego', rotulo: 'Às cegas: quem conta não vê o saldo do sistema', tipo: 'booleano' }] });
      }
    }
    function abrir(id) { limpar(); area.append(voltar()); K.carregar(area, function () { return K.api('inventarios.obter', { id: id }); }, function (i) { mostrar(i); return el('span'); }, { memoria: false, reserva: true }); }
    function voltar() { return K.botao('Voltar para os inventários', listar, 'liso'); }

    function mostrar(i) {
      limpar();
      var aberto = i.situacao === 'ABERTO', visao = aberto && K.pode('estoque', 'EDITAR') ? 'CONTAR' : 'CONFERIR', lugar = el('div'), botoes = el('div', { class: 'acoes' }), outros = el('div', { class: 'acoes', style: 'justify-content:flex-start;margin-top:1.5rem' }), contagem = null, minha = visita;
      function motivo(t, texto, acao, feito) { return function () { K.pedirMotivo({ titulo: t, texto: texto, rota: 'inventarios.cancelar', dados: { id: i.id }, acao: acao, feito: function (n) { K.aviso(feito); mostrar(n); } }); }; }
      if (aberto) outros.append(K.botao('Folha para contar no papel', pdf(i.id, true)));
      if (admin && aberto) { outros.append(K.botao('Descartar inventário', motivo('Descartar o inventário?', 'As contagens ficam registradas, mas nenhum saldo muda.', 'Descartar', 'Inventário descartado.'), 'perigo')); botoes.append(K.botao('Fechar inventário', fechar, 'principal')); }
      if (admin && i.situacao === 'FECHADO') { outros.append(K.botao('Desfazer o fechamento', motivo('Desfazer o fechamento?', 'O sistema lança o contrário de cada acerto deste inventário.', 'Desfazer', 'Fechamento desfeito.'), 'perigo')); botoes.append(K.botao('Baixar o resultado', pdf(i.id, false), 'principal')); }
      area.append(voltar(), K.topo(i.nome, (aberto ? 'Aberto' : SIT[i.situacao][0]) + ' em ' + K.formato.dataHora(aberto || !i.fechadoEm ? i.abertoEm : i.fechadoEm) + (i.situacao === 'CANCELADO' ? '. Motivo: ' + i.motivo : '') + '.', botoes));
      if (aberto && admin) area.append(abas('Mostrar', [['CONTAR', 'Contar'], ['CONFERIR', 'Conferir as diferenças']], visao, function (v) { visao = v; if (contagem) contagem.enviar().then(desenhar, desenhar); else desenhar(); }));
      area.append(lugar, outros); desenhar();
      function aqui() { return visita === minha && lugar.isConnected; }
      function desenhar() { if (!aqui()) return; if (visao === 'CONTAR') { contagem = contar(); lugar.replaceChildren(contagem.elemento); } else { contagem = null; lugar.replaceChildren(conferir()); } }

      /* ---------- Contar ---------- */
      function contar() {
        var CHAVE = 'khn.inventario.' + MARCA.id + '.' + i.id, fila = {}, enviando = null, tempo = null, filtro = 'TODOS', limite = 150, linhas = {}, deLeitura = false;
        try { fila = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { /* sem armazenamento: só em memória */ }
        Object.keys(fila).forEach(function (id) { if (!i.itens.some(function (x) { return x.id === id; })) delete fila[id]; });
        var estado = el('p', { class: 'vago', role: 'status' }), corpo = el('ul', { class: 'contagem-lista' }), mais = K.botao('Mostrar mais itens', function () { limite += 150; pintar(); }, 'liso'), progresso = el('strong');
        var busca = el('input', { type: 'text', class: 'entrada', id: 'inv-busca', autocomplete: 'off', enterkeyhint: 'next', oninput: function () { limite = 150; pintar(); }, onkeydown: function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); if (busca.value.trim()) ler(busca.value.trim()); } } });
        function guardar() { try { if (Object.keys(fila).length) localStorage.setItem(CHAVE, JSON.stringify(fila)); else localStorage.removeItem(CHAVE); } catch (e) { /* segue em memória */ } }
        function contado(x) { return fila[x.id] !== undefined ? fila[x.id] : x.contado; }
        function resumo() {
          var n = i.itens.filter(function (x) { return contado(x) !== null; }).length, f = Object.keys(fila).length; progresso.textContent = n + ' de ' + i.itens.length + ' contados';
          estado.textContent = enviando ? 'Salvando…' : f ? (f === 1 ? '1 contagem ainda não salva.' : f + ' contagens ainda não salvas.') : n ? 'Tudo salvo.' : 'Escreva a quantidade de cada item. Salva sozinho.';
        }
        function enviar() {
          clearTimeout(tempo); if (enviando) return enviando.then(enviar);
          var ids = Object.keys(fila).slice(0, 100); if (!ids.length) { resumo(); return Promise.resolve(); }
          var foi = {}; ids.forEach(function (id) { foi[id] = fila[id]; });
          enviando = K.gravador('inventarios.contar')({ id: i.id, contagens: ids.map(function (id) { return { produtoId: id, quantidade: foi[id] }; }) }).then(function (n) {
            ids.forEach(function (id) { if (fila[id] === foi[id]) delete fila[id]; }); guardar(); enviando = null; i = n;
            if (!aqui()) return; Object.keys(linhas).forEach(function (id) { linhas[id].item = i.itens.find(function (x) { return x.id === id; }); linhas[id].situar(); }); resumo();
            if (Object.keys(fila).length) return enviar();
          }, function (e) { enviando = null; guardar(); if (aqui()) { resumo(); K.aviso(e.codigo === 'REDE' ? 'Sem resposta do servidor. As contagens ficam neste aparelho e são enviadas na próxima.' : e.message, true); } throw e; });
          resumo(); return enviando;
        }
        function agendar() { clearTimeout(tempo); tempo = setTimeout(function () { enviar().catch(function () { if (aqui()) tempo = setTimeout(function () { enviar().catch(function () {}); }, 20000); }); }, 2500); }
        function ler(t) {
          var c = t.toLowerCase(), ach = i.itens.filter(function (x) { return x.codigo && x.codigo.toLowerCase() === c || x.id.toLowerCase() === c; }), v = visiveis(); if (!ach.length && v.length === 1) ach = v;
          if (!ach.length) { if (!v.length) K.aviso('Este item não faz parte do inventário: ' + t, true); busca.select(); return 'Não faz parte do inventário: ' + t; }
          busca.value = ''; filtro = 'TODOS'; pintar(ach[0].id); deLeitura = true; linhas[ach[0].id].campo.focus(); linhas[ach[0].id].campo.select(); return ach[0].nome;
        }
        function visiveis() {
          var ps = sem(busca.value).split(/\s+/).filter(Boolean);
          return i.itens.filter(function (x) { if (filtro === 'FALTAM' && contado(x) !== null) return false; if (filtro === 'DENOVO' && !x.recontar) return false; var n = sem(x.nome + ' ' + x.codigo + ' ' + x.categoria); return ps.every(function (p) { return n.indexOf(p) >= 0; }); });
        }
        function linha(x) {
          var l = { item: x }, rotulo = el('span', { class: 'lado' }), erro = el('small', { class: 'erro-campo', role: 'alert' }), q = contado(x);
          l.campo = el('input', { class: 'entrada', inputmode: 'text', autocomplete: 'off', enterkeyhint: 'next', 'aria-label': 'Quantidade de ' + x.nome, value: q === null ? '' : K.numero(q), onchange: aceitar, onkeydown: function (ev) {
            if (ev.key !== 'Enter') return; ev.preventDefault(); if (!aceitar()) return;
            if (deLeitura) { deLeitura = false; busca.focus(); return; }
            var prox = l.elemento.nextElementSibling; if (prox) prox.querySelector('input').focus(); else l.campo.blur();
          } });
          function aceitar() {
            var t = l.campo.value.trim(), v = quanto(t), atual = contado(l.item);
            if (!t) { if (atual !== null) l.campo.value = K.numero(atual); erro.textContent = ''; return true; } // vazio não apaga contagem; zero se escreve
            if (v === null) { erro.textContent = 'Use só número, como 12 ou 12,5. Para somar: 12+5.'; return false; }
            erro.textContent = ''; l.campo.value = K.numero(v);
            if (v !== atual || l.item.recontar) { fila[l.item.id] = v; guardar(); l.situar(); resumo(); agendar(); }
            return true;
          }
          l.situar = function () { var pend = fila[l.item.id] !== undefined; rotulo.replaceChildren(l.item.recontar && !pend ? K.etiqueta('Contar de novo', 'alerta') : pend ? el('small', { class: 'vago' }, 'A salvar') : l.item.contado !== null ? K.etiqueta('Contado', 'certo') : ''); if (l.item.recontar && !pend && document.activeElement !== l.campo) l.campo.value = ''; };
          l.elemento = el('li', {}, el('span', { class: 'c-nome' }, x.nome, el('small', {}, [x.codigo, x.categoria, !i.cego && x.sistema !== undefined && x.sistema !== null ? 'Sistema: ' + K.numero(x.sistema) + ' ' + x.unidade : ''].filter(Boolean).join(', ')), erro), rotulo, el('span', { class: 'c-campo' }, l.campo, el('span', {}, x.unidade)));
          l.situar(); return l;
        }
        function pintar(garantir) {
          var v = visiveis(), corte = v.slice(0, limite); if (garantir && !corte.some(function (x) { return x.id === garantir; })) corte = v.filter(function (x) { return x.id === garantir; }).concat(corte);
          linhas = {}; corpo.replaceChildren.apply(corpo, corte.map(function (x) { var l = linhas[x.id] = linha(x); return l.elemento; }));
          if (!v.length) corpo.append(el('li', {}, el('span', { class: 'vago' }, filtro === 'FALTAM' ? 'Todos os itens já foram contados.' : filtro === 'DENOVO' ? 'Nenhum item para contar de novo.' : 'Nada encontrado.')));
          mais.hidden = v.length <= limite; resumo();
        }
        pintar(); if (Object.keys(fila).length) agendar();
        return { enviar: enviar, elemento: el('div', { class: 'pilha' }, el('div', { class: 'campo' }, el('label', { for: 'inv-busca' }, 'Código ou nome'), el('div', { class: 'com-botao' }, busca, K.podeLer() ? K.botao('Câmera', function () { K.lerCamera('Ler o item', function (t) { var m = ler(t); return m; }); }) : null)),
          abas('Itens', [['TODOS', 'Todos'], ['FALTAM', 'Faltam contar'], ['DENOVO', 'Contar de novo']], filtro, function (f) { filtro = f; limite = 150; pintar(); }), el('div', { class: 'progresso-contagem' }, progresso, estado), el('div', { class: 'quadro' }, corpo), mais) };
      }

      /* ---------- Conferir ---------- */
      function conferir() {
        if (!admin && i.cego) return el('p', { class: 'vago' }, 'Contagem encerrada. O resultado fica com quem administra o estoque.');
        var so = 'DIF', area2 = el('div'), cont = i.itens.filter(function (x) { return x.contado !== null; }), f = 0, s = 0;
        cont.forEach(function (x) { if (x.valor < 0) f -= x.valor; else s += x.valor || 0; }); var r = i.resumo;
        var numeros = [['Contados', cont.length + ' de ' + i.itens.length], ['Sem diferença', String(cont.filter(function (x) { return !x.diferenca; }).length)]].concat(admin ? [['Faltas', dinheiro(r ? r.valorFaltas : f)], ['Sobras', dinheiro(r ? r.valorSobras : s)]] : []);
        if (r && r.zerados) numeros.push(['Zerados sem contar', String(r.zerados)]);
        function pintar() {
          var l = i.itens.filter(function (x) { return so === 'DIF' ? x.contado !== null && (x.diferenca || x.recontar) : so === 'FALTAM' ? x.contado === null : x.contado !== null; }).sort(function (a, b) { return Math.abs(b.valor || 0) - Math.abs(a.valor || 0); });
          area2.replaceChildren(K.lista({ itens: l, nome: ['item', 'itens'], buscar: true, aoAbrir: admin ? historico : null, vazio: so === 'DIF' ? { titulo: cont.length ? 'Nenhuma diferença' : 'Nada contado ainda', texto: cont.length ? 'O que foi contado bate com o sistema.' : 'As diferenças aparecem aqui conforme a contagem é salva.' } : { titulo: 'Nenhum item', texto: so === 'FALTAM' ? 'Todos foram contados.' : 'Nada foi contado ainda.' }, colunas: [
            { rotulo: 'Item', valor: function (x) { return x.nome; }, busca: function (x) { return x.nome + ' ' + x.codigo; } }, { rotulo: 'Sistema', numero: true, valor: function (x) { return x.sistema === null || x.sistema === undefined ? '' : K.numero(x.sistema) + ' ' + x.unidade; } }, { rotulo: 'Contado', numero: true, valor: function (x) { return x.contado === null ? '' : K.numero(x.contado); } }, { rotulo: 'Diferença', numero: true, valor: function (x) { return x.contado === null ? '' : sinal(x.diferenca, K.numero); } }]
            .concat(admin ? [{ rotulo: 'Valor', numero: true, valor: function (x) { return x.valor ? sinal(x.valor, dinheiro) : ''; } }] : [], aberto && admin && so !== 'FALTAM' ? [{ rotulo: 'Conferência', valor: function (x) { return x.recontar ? K.etiqueta('Contar de novo', 'alerta') : K.botao('Contar de novo', K.executar('inventarios.recontar', { id: i.id, produtos: [x.id] }, function (n) { i = n; desenhar(); K.aviso('Pedido enviado para a contagem.'); }), 'liso'); } }] : []) }));
        }
        pintar();
        return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, numeros.map(function (n) { return el('div', {}, el('dt', {}, n[0]), el('dd', {}, n[1])); })), abas('Itens', [['DIF', 'Com diferença'], ['TODOS', 'Todos os contados'], ['FALTAM', 'Não contados']], so, function (v) { so = v; pintar(); }), area2);
      }
      function historico(x) { K.janela(x.nome, x.historico && x.historico.length ? el('ul', { class: 'pagos' }, x.historico.map(function (h) { return el('li', {}, el('span', {}, 'Contou ' + K.numero(h.quantidade) + ' ' + x.unidade, el('small', {}, h.quem + ', ' + K.formato.dataHora(h.em))), el('span', {}, 'Sistema: ' + K.numero(h.sistema))); })) : el('p', { class: 'vago' }, 'Ainda não foi contado.')); }

      function fechar(ev) {
        K.ocupar(ev.currentTarget, function () {
          return (contagem ? contagem.enviar() : Promise.resolve()).then(function () { return K.api('inventarios.obter', { id: i.id }); }).then(function (n) {
            i = n; var cont = i.itens.filter(function (x) { return x.contado !== null; }), de = i.itens.filter(function (x) { return x.recontar; }).length, faltam = i.itens.length - cont.length, dif = cont.filter(function (x) { return x.diferenca; });
            if (!cont.length) return K.aviso('Nenhum item foi contado.', true);
            if (de) return K.aviso(de === 1 ? 'Falta contar de novo 1 item.' : 'Falta contar de novo ' + de + ' itens.', true);
            var saldo = dif.reduce(function (s, x) { return s + x.valor; }, 0);
            K.editar({ titulo: 'Fechar inventário', rota: 'inventarios.fechar', acao: 'Fechar e acertar os saldos', feito: 'Inventário fechado e saldos acertados.', valores: { naoContados: 'MANTER' }, preparar: function (d) { d.id = i.id; return d; }, aoSalvar: mostrar,
              antes: el('p', {}, cont.length + ' de ' + i.itens.length + ' itens contados. ' + (dif.length ? (dif.length === 1 ? '1 item tem diferença' : dif.length + ' itens têm diferença') + ', no valor de ' + (saldo < 0 ? '\u2212' : '') + dinheiro(Math.abs(saldo)) + ' pelo custo.' : 'Nenhuma diferença.')),
              campos: (faltam ? [{ nome: 'naoContados', rotulo: faltam === 1 ? '1 item não contado' : faltam + ' itens não contados', obrigatorio: true, opcoes: [{ valor: 'MANTER', rotulo: 'Manter o saldo do sistema' }, { valor: 'ZERAR', rotulo: 'Zerar o saldo' }], ajuda: 'Zere só se procurou e não achou.' }] : []).concat([{ nome: 'observacao', rotulo: 'Observação', tipo: 'area', limite: 500 }]) });
          }).catch(function (e) { K.aviso(e.message, true); });
        });
      }
    }
  }

  K.estoque = { sinal: sinal, abas: abas };
  K.modulo({ nome: 'estoque', tabelas: { INVENTARIOS: 'Inventários', INVENTARIOS_CONTAGENS: 'Contagens de inventário' }, acoes: { FECHAR_INVENTARIO: 'Fechou o inventário', RECONTAR: 'Contou de novo', PEDIR_RECONTAGEM: 'Pediu nova contagem' }, telas: [{ rota: 'inventarios', grupo: 'Estoque', titulo: 'Inventários', icone: 'inventario', mostrar: tela }] });
})();
;
/* perdas.js */
/* perdas.js — lançamento de quebras e perdas, aprovação e cancelamento. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { LANCADA: ['Lançada', 'certo'], PENDENTE: ['Espera aprovação', 'alerta'], RECUSADA: ['Recusada', 'erro'], CANCELADA: ['Cancelada', ''] };
  function etiqueta(p) { return K.etiqueta(SIT[p.situacao][0], SIT[p.situacao][1]); }

  /** Também chamado pela ficha do item, em Estoque. inicial: { id, nome } */
  K.lancarPerda = function (feito, inicial) {
    return K.api('perdas.opcoes').then(function (o) {
      if (!o.ativa) return K.aviso('O tipo de operação Perda ou quebra está desativado. Ative em Tipos de operação.', true);
      if (!o.produtos.length) return K.aviso('Nenhum item controla estoque. Marque isso no cadastro do produto ou material.', true);
      var total = el('strong', {}, dinheiro(0)), aviso = el('p', { class: 'ajuda' }), p = inicial && o.produtos.find(function (x) { return x.id === inicial.id; });
      K.editar({ titulo: 'Lançar quebra ou perda', larga: true, rota: 'perdas.salvar', acao: 'Lançar', aoSalvar: function (r) { K.aviso(r.situacao === 'PENDENTE' ? 'Enviada. O saldo muda quando um administrador aprovar.' : 'Perda lançada e baixada do estoque.'); feito(r); },
        valores: { data: K.hoje(), motivo: o.motivos.length === 1 ? o.motivos[0] : '', itens: p ? [{ produtoId: p.id, descricao: p.nome, unidade: p.unidade, preco: p.custo, pecas: 1 }] : [] },
        campos: [{ nome: 'motivo', rotulo: 'Motivo', meia: true, obrigatorio: true, opcoes: o.motivos.map(function (m) { return { valor: m, rotulo: m }; }) }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true },
          K.camposItens({ produtos: o.produtos, preco: function (x) { return x.custo; }, rotuloPreco: 'Custo', precoFixo: true, aoMudar: function (t) { total.textContent = dinheiro(t); aviso.textContent = o.limite && t > o.limite && !K.pode('estoque', 'TUDO') ? 'Acima de ' + dinheiro(o.limite) + ', um administrador precisa aprovar.' : ''; } }),
          { nome: 'resumo', rotulo: 'Total pelo custo', tipo: 'proprio', criar: function () { return { elemento: el('div', {}, el('p', { class: 'total', role: 'status' }, total), aviso), ler: function () { return ''; } }; } },
          { nome: 'observacao', rotulo: 'O que aconteceu', tipo: 'area', limite: 500 }] });
    }).catch(function (e) { K.aviso(e.message, true); });
  };

  function tela(area) {
    var pode = K.pode('estoque', 'EDITAR'), admin = K.pode('estoque', 'TUDO');
    function nova(ev) { K.ocupar(ev.currentTarget, function () { return K.lancarPerda(tabela.trocar); }); }
    area.append(K.topo('Quebras e perdas', '', pode ? K.botao('Lançar quebra ou perda', nova, 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('perdas.listar'); }, ordenar: function (a, b) { return (b.situacao === 'PENDENTE') - (a.situacao === 'PENDENTE') || (a.data + a.id < b.data + b.id ? 1 : -1); }, lista: { nome: ['lançamento', 'lançamentos'], buscar: true, aoAbrir: abrir,
      vazio: { titulo: 'Nenhuma perda lançada', texto: 'Quebrou, venceu ou sumiu? Lance aqui para o saldo bater e o prejuízo aparecer nos relatórios.', acao: pode ? { texto: 'Lançar quebra ou perda', fn: nova } : null }, colunas: [
        { rotulo: 'Itens', valor: function (p) { return p.itens.map(function (i) { return K.numero(i.quantidade) + ' ' + i.unidade + ' de ' + i.descricao; }).join(', '); } }, { rotulo: 'Motivo', valor: function (p) { return p.motivo; } }, { rotulo: 'Data', curto: true, valor: function (p) { return data(p.data); } },
        { rotulo: 'Valor', numero: true, valor: function (p) { return dinheiro(p.total); } }, { rotulo: 'Situação', valor: etiqueta }] } });
    function abrir(p) {
      function feito(texto) { return function (n) { j.fechar(); tabela.trocar(n); K.aviso(texto); }; }
      var b = [];
      if (admin && p.situacao === 'PENDENTE') b.push(K.botao('Aprovar', K.executar('perdas.decidir', { id: p.id, aprovar: true }, feito('Aprovada e baixada do estoque.')), 'principal'), K.botao('Recusar', function () { K.pedirMotivo({ titulo: 'Recusar a perda?', texto: 'O saldo continua como está.', rota: 'perdas.decidir', dados: { id: p.id, aprovar: false }, acao: 'Recusar', feito: feito('Perda recusada.') }); }));
      if (admin && p.situacao === 'LANCADA') b.push(K.botao('Cancelar lançamento', function () { K.pedirMotivo({ titulo: 'Cancelar a perda?', texto: 'Os itens voltam ao estoque. O lançamento continua no histórico.', rota: 'perdas.cancelar', dados: { id: p.id }, acao: 'Cancelar lançamento', feito: feito('Perda cancelada.') }); }, 'perigo'));
      var j = K.janela('Perda ' + p.id, [K.fichas([['Situação', etiqueta(p)], ['Motivo', p.motivo], ['Data', data(p.data)], ['Lançada por', p.por], ['O que aconteceu', p.observacao], ['Total pelo custo', el('strong', {}, dinheiro(p.total))], ['Decisão', p.decididoPor ? p.decididoPor + ', em ' + K.formato.dataHora(p.decididoEm) : ''], ['Justificativa', p.justificativa]]),
        K.tabelaItens(p.itens.map(function (i) { return Object.assign({}, i, { preco: i.custo }); }), 'Custo'), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null], { larga: true });
    }
  }
  K.modulo({ nome: 'estoque', tabelas: { ESTOQUE_PERDAS: 'Quebras e perdas' }, acoes: { APROVAR_PERDA: 'Aprovou a perda', RECUSAR_PERDA: 'Recusou a perda' }, telas: [{ rota: 'perdas', grupo: 'Estoque', titulo: 'Quebras e perdas', icone: 'quebra', mostrar: tela }] });
})();
;
/* relatorio-auditoria.js */
/* relatorio-auditoria.js — auditoria: o que mudou o saldo sem ser compra, venda, produção ou atendimento. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data, sinal = K.estoque.sinal, abas = K.estoque.abas;
  function telaAuditoria(area) {
    var h = K.hoje(), n = 0, visita = area.dataset.visita, lugar = el('div'), de = el('input', { type: 'date', class: 'entrada', id: 'aud-de', value: h.slice(0, 8) + '01' }), ate = el('input', { type: 'date', class: 'entrada', id: 'aud-ate', value: h });
    de.onchange = ate.onchange = ver;
    area.append(K.topo('Auditoria de estoque', 'Tudo o que mudou o saldo sem ser compra, venda, produção ou atendimento: quem lançou, quando e quanto custou.'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'aud-de' }, 'De'), de), el('div', {}, el('label', { for: 'aud-ate' }, 'Até'), ate)), lugar); ver();
    function ver() {
      if (!de.value || !ate.value) return; lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('estoque.auditoria', { de: de.value, ate: ate.value }); }, function (r) {
        var grupo = '', tabela = el('div');
        function pintar() {
          tabela.replaceChildren(K.lista({ itens: r.linhas.filter(function (l) { return !grupo || l.grupo === grupo; }), nome: ['lançamento', 'lançamentos'], buscar: true, aoAbrir: function (l) { K.janela(l.item, K.fichas([['O que foi', l.tipo], ['Quantidade', el('span', {}, sinal(l.quantidade, K.numero), ' ' + l.unidade)], ['Valor pelo custo', sinal(l.valor, dinheiro)], ['Data', data(l.data)], ['Lançado em', K.formato.dataHora(l.em)], ['Por', l.quem], ['Observação', l.observacao], ['Origem', l.origemId]])); },
            vazio: { titulo: 'Nenhum lançamento no período', texto: 'Escolha outras datas.' }, colunas: [{ rotulo: 'Item', valor: function (l) { return l.item; } }, { rotulo: 'O que foi', valor: function (l) { return l.tipo; } }, { rotulo: 'Data', curto: true, valor: function (l) { return data(l.data); } }, { rotulo: 'Quantidade', numero: true, valor: function (l) { return sinal(l.quantidade, K.numero); } }, { rotulo: 'Valor', numero: true, valor: function (l) { return l.valor ? sinal(l.valor, dinheiro) : ''; } }, { rotulo: 'Por', valor: function (l) { return l.quem; } }] }));
        }
        pintar(); if (!r.total) return tabela;
        function quadro(t, l) { return l.length ? el('section', { class: 'quadro painel pilha' }, el('h2', {}, t), el('ul', { class: 'pagos' }, l)) : null; }
        return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, r.grupos.map(function (g) { return el('div', {}, el('dt', {}, g.nome), el('dd', {}, sinal(g.entradas - g.saidas, dinheiro), g.entradas && g.saidas ? el('small', {}, 'Faltas ' + dinheiro(g.saidas) + ', sobras ' + dinheiro(g.entradas)) : null)); })),
          el('div', { class: 'auditoria-lados' }, quadro('Perdas por motivo', r.motivos.map(function (m) { return el('li', {}, el('span', {}, m.nome), el('strong', {}, dinheiro(m.valor))); })), quadro('Itens com maior prejuízo', r.itens.filter(function (x) { return x.valor < 0; }).slice(0, 8).map(function (x) { return el('li', {}, el('span', {}, x.nome, el('small', {}, K.numero(Math.abs(x.quantidade)) + ' ' + x.unidade)), el('strong', {}, dinheiro(-x.valor))); }))),
          abas('Lançamentos', [['', 'Todos']].concat(r.grupos.map(function (g) { return [g.codigo, g.nome]; })), '', function (g) { grupo = g; pintar(); }), tabela, r.total > r.linhas.length ? el('p', { class: 'vago' }, 'Mostrando os 1.000 mais recentes de ' + K.numero(r.total) + '. Os totais incluem todos.') : null);
      });
    }
  }
  K.modulo({ nome: 'estoque', telas: [{ rota: 'auditoria-estoque', grupo: 'Estoque', titulo: 'Auditoria de estoque', icone: 'auditoria', perfis: ['ADMIN'], mostrar: telaAuditoria }] });
})();
;
/* relatorio-giro.js */
/* relatorio-giro.js — média de venda e dias de estoque por item. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { FALTA: ['Sem estoque', 'erro'], ACABANDO: ['Acabando', 'alerta'], NORMAL: ['Normal', 'certo'], EXCESSO: ['Sobrando', ''], PARADO: ['Sem venda', ''], NOVO: ['Item novo', ''] };
  function etiqueta(i) { return K.etiqueta(SIT[i.situacao][0], SIT[i.situacao][1]); }
  function media(v) { return !v ? '0' : v < 0.01 ? 'menos de 0,01' : K.numero(Math.round(v * 100) / 100); }
  function dias(n) { return n === null ? '' : n > 999 ? 'mais de 999' : K.numero(n); }

  function tela(area) {
    var n = 0, visita = area.dataset.visita, lugar = el('div'), filtro = '';
    var periodo = el('select', { class: 'entrada', id: 'giro-dias', onchange: ver }, [[7, '7 dias'], [15, '15 dias'], [30, '30 dias'], [60, '60 dias'], [90, '90 dias'], [180, '6 meses'], [365, '1 ano']].map(function (x) { return el('option', { value: x[0], selected: x[0] === 30 }, 'Últimos ' + x[1]); })), interno = el('input', { type: 'checkbox', onchange: ver });
    periodo.value = '30';
    area.append(K.topo('Média de venda e dias de estoque', 'Quanto sai por dia, em média, e por quanto tempo o saldo de hoje ainda dá.'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'giro-dias' }, 'Calcular a média com'), periodo), el('label', { class: 'marcar giro-interno' }, interno, 'Somar o uso interno')), lugar); ver();
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('estoque.giro', { dias: Number(periodo.value), usoInterno: interno.checked }); }, function (r) {
        var tabela = el('div'), por = {}; r.itens.forEach(function (i) { var x = por[i.situacao] = por[i.situacao] || { n: 0, valor: 0 }; x.n++; x.valor += i.valor; });
        function q(s) { return por[s] ? por[s].n : 0; }
        function pintar() {
          tabela.replaceChildren(K.lista({ itens: r.itens.filter(function (i) { return !filtro || i.situacao === filtro; }), nome: ['item', 'itens'], buscar: true, aoAbrir: function (i) { abrir(i, r); }, vazio: { titulo: filtro ? 'Nenhum item nesta situação' : 'Nenhum item com estoque', texto: filtro ? 'Escolha outro filtro ou período.' : 'Marque Controlar o estoque no cadastro do produto ou material e lance as entradas.' }, colunas: [
            { rotulo: 'Item', valor: function (i) { return i.nome; }, busca: function (i) { return i.nome + ' ' + i.codigo + ' ' + i.categoria; } }, { rotulo: 'Vendido', numero: true, valor: function (i) { return K.numero(i.vendido) + '\u00a0' + i.unidade; } }, { rotulo: 'Média por dia', numero: true, valor: function (i) { return media(i.media); } },
            { rotulo: 'Saldo', numero: true, valor: function (i) { return K.numero(i.saldo) + '\u00a0' + i.unidade; } }, { rotulo: 'Dias de estoque', numero: true, valor: function (i) { return i.diasEstoque === null ? '' : el('strong', { class: i.situacao === 'FALTA' ? 'estorno' : null }, dias(i.diasEstoque)); } }, { rotulo: 'Dá até', curto: true, valor: function (i) { return data(i.acaba); } }, { rotulo: 'Situação', valor: etiqueta }] }));
        }
        if (filtro && !q(filtro)) filtro = '';
        pintar(); if (!r.itens.length) return tabela;
        var parado = por.PARADO ? por.PARADO.valor : 0;
        return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, [['Sem estoque', String(q('FALTA')), 'com venda no período'], ['Acabando', String(q('ACABANDO')), 'até ' + r.minimo + ' dias de estoque'], ['Sobrando', String(q('EXCESSO')), 'mais de ' + r.maximo + ' dias'], ['Parado sem venda', dinheiro(parado), q('PARADO') === 1 ? '1 item, pelo custo' : q('PARADO') + ' itens, pelo custo']].map(function (x) { return el('div', {}, el('dt', {}, x[0]), el('dd', {}, x[1], el('small', {}, x[2]))); })),
          K.estoque.abas('Situação', [['', 'Todos']].concat(Object.keys(SIT).filter(q).map(function (s) { return [s, SIT[s][0]]; })), filtro, function (s) { filtro = s; pintar(); }), tabela);
      });
    }
  }
  function abrir(i, r) {
    var fora = i.diasContados - i.diasComItem;
    K.janela(i.nome, [K.fichas([['Situação', etiqueta(i)], ['Saldo', K.numero(i.saldo) + ' ' + i.unidade + (i.valor ? ', ' + dinheiro(i.valor) + ' pelo custo' : '')], ['Dias de estoque', dias(i.diasEstoque)], ['Dá até', data(i.acaba)], ['Vendido no período', K.numero(i.vendido) + ' ' + i.unidade], ['Média por dia', media(i.media)], ['Média por semana', i.media ? media(i.media * 7) : ''], ['Média por mês', i.media ? media(i.media * 30) : ''], ['Última venda', data(i.ultimaVenda)]]),
      i.origens.length > 1 ? el('section', { class: 'secao pilha' }, el('h3', {}, 'Por onde saiu'), el('ul', { class: 'pagos' }, i.origens.map(function (o) { return el('li', {}, el('span', {}, o.nome), el('span', {}, K.numero(o.quantidade) + ' ' + i.unidade)); }))) : null,
      el('p', { class: 'ajuda' }, 'Média calculada com ' + (i.diasComItem === 1 ? '1 dia' : i.diasComItem + ' dias') + (i.diasContados < r.dias ? ', porque o item tem movimento há ' + (i.diasContados === 1 ? '1 dia' : i.diasContados + ' dias') : '') + (fora > 0 ? '. ' + (fora === 1 ? '1 dia ficou de fora' : fora + ' dias ficaram de fora') + ' porque o item estava em falta' : '') + '.' + (i.media && i.diasComItem < 7 ? ' Ainda é pouco tempo para confiar no número.' : ''))]);
  }
  K.modulo({ nome: 'estoque', telas: [{ rota: 'dias-estoque', grupo: 'Estoque', titulo: 'Dias de estoque', icone: 'dias', mostrar: tela }] });
})();
;
/* sugestao.js */
/* sugestao.js — sugestão de compra: o que comprar, quanto e de quem, para não faltar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  function un(v, u) { return K.numero(v) + '\u00a0' + u; }
  function media(v) { return v < 0.01 ? 'menos de 0,01' : K.numero(Math.round(v * 100) / 100); }

  function tela(area) {
    var n = 0, visita = area.dataset.visita, lugar = el('div');
    function numero(id, rotulo) { return el('div', {}, el('label', { for: id }, rotulo), el('input', { type: 'text', inputmode: 'numeric', class: 'entrada dias-campo', id: id, value: '', onchange: ver, maxlength: 3 })); }
    var cobrir = numero('sug-cobrir', 'Comprar para quantos dias'), entrega = numero('sug-entrega', 'Dias até chegar'), dias = el('select', { class: 'entrada', id: 'sug-dias', onchange: ver }, [[7, '7 dias'], [15, '15 dias'], [30, '30 dias'], [60, '60 dias'], [90, '90 dias'], [180, '6 meses'], [365, '1 ano']].map(function (x) { return el('option', { value: x[0] }, 'Últimos ' + x[1]); }));
    dias.value = '30';
    area.append(K.topo('Sugestão de compra', 'O que está para faltar e quanto comprar, pela média de venda.'), el('div', { class: 'periodo' }, cobrir, entrega, el('div', {}, el('label', { for: 'sug-dias' }, 'Média de venda dos'), dias)), lugar); ver();
    function campo(c) { return c.querySelector('input'); }
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('estoque.sugestao', { cobrir: campo(cobrir).value.trim(), entrega: campo(entrega).value.trim(), dias: Number(dias.value) }); }, montar);
    }
    function montar(r) {
      campo(cobrir).value = r.cobrir; campo(entrega).value = r.entrega;
      if (!r.itens.length) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Nada para comprar agora'), el('p', {}, 'O que está em estoque dá até a próxima compra chegar, com ' + r.folga + (r.folga === 1 ? ' dia' : ' dias') + ' de folga.'));
      var geral = el('dd', {}), grupos = {}, ordem = [];
      r.itens.forEach(function (i) { var k = i.fornecedorId || '-'; if (!grupos[k]) { grupos[k] = { id: i.fornecedorId, nome: i.fornecedorNome || (r.compras ? 'Sem compra anterior' : 'Itens'), whatsapp: i.fornecedorWhatsapp, itens: [] }; ordem.push(k); } i.pedir = i.quantidade; grupos[k].itens.push(i); });
      var falta = r.itens.filter(function (i) { return i.saldo <= 0; }).length, estranho = r.itens.filter(function (i) { return i.poucoHistorico; }).length;
      function somar() { geral.textContent = dinheiro(ordem.reduce(function (s, k) { return s + grupos[k].somar(); }, 0)); }
      var avisar = []; // refaz os avisos sem perder as quantidades digitadas
      r.avisar = function (pedidos) { r.itens.forEach(function (i) { i.pedidos = pedidos[i.id] || []; }); avisar.forEach(function (fn) { fn(); }); }; r.aoAvisar = function (fn) { avisar.push(fn); };
      var blocos = ordem.map(function (k) { return grupo(grupos[k], somar, r); }); somar();
      return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, el('div', {}, el('dt', {}, 'Itens para comprar'), el('dd', {}, String(r.itens.length))), el('div', {}, el('dt', {}, 'Já em falta'), el('dd', {}, String(falta))), el('div', {}, el('dt', {}, 'Valor estimado'), geral)),
        estranho ? el('p', { class: 'recado neutro' }, (estranho === 1 ? '1 item tem' : estranho + ' itens têm') + ' menos de 7 dias de histórico. Confira a quantidade antes de comprar.') : null, blocos);
    }
    function grupo(g, somarTudo, r) {
      var total = el('strong', {}), acoes = el('div', { class: 'acoes' });
      g.somar = function () { var t = g.itens.reduce(function (s, i) { return s + Math.round(i.pedir * i.preco * 100) / 100; }, 0); total.textContent = dinheiro(t); return t; };
      function escolhidos() { return g.itens.filter(function (i) { return i.pedir > 0; }); }
      function texto() { return 'Olá! Pedido de ' + window.MARCA.nome + ':\n\n' + escolhidos().map(function (i) { return '- ' + K.numero(i.pedir) + ' ' + i.unidade + ' de ' + i.nome + (i.codigo ? ' (' + i.codigo + ')' : ''); }).join('\n') + '\n\nPode confirmar o preço e o prazo de entrega?'; }
      function comItens(fn) { return function (ev) { if (!escolhidos().length) return K.aviso('Informe a quantidade de pelo menos um item.', true); fn(ev); }; }
      var gravar = K.gravador('estoque.pedidoAnotar');
      function anotar() {
        if (!K.pode('estoque', 'EDITAR')) return;
        gravar({ fornecedorId: g.id, itens: escolhidos().map(function (i) { return { produtoId: i.id, quantidade: i.pedir }; }) }).then(function (x) { r.avisar(x.pedidos); }).catch(function (e) { K.aviso('O pedido não foi anotado. ' + e.message, true); });
      }
      acoes.append(K.botao('Copiar o pedido', comItens(function () { K.copiar(texto()); anotar(); })));
      if (g.whatsapp) acoes.append(K.botao('Pedir no WhatsApp', comItens(function () { window.open(K.whatsapp(g.whatsapp, texto()), '_blank', 'noopener'); anotar(); })));
      if (r.compras && K.compras && K.pode('compras', 'EDITAR')) acoes.append(K.botao('Lançar a compra', comItens(function (ev) {
        K.compras.lancar(ev.currentTarget, { fornecedorId: g.id, itens: escolhidos().map(function (i) { return { produtoId: i.id, descricao: i.nome, unidade: i.unidade, pecas: i.pedir, preco: i.preco }; }) }, ver);
      }), 'principal'));
      return el('section', { class: 'quadro sugestao' }, el('div', { class: 'secao-topo' }, el('h2', {}, g.nome), total), el('ul', { class: 'contagem-lista' }, g.itens.map(function (i, x) {
        var id = 'sug-' + (g.id || 'x') + '-' + x, q = el('input', { type: 'text', inputmode: 'decimal', class: 'entrada', id: id, value: String(i.quantidade).replace('.', ','), 'aria-label': 'Comprar ' + i.nome, oninput: function () { i.pedir = Math.max(0, K.lerNumero(q.value) || 0); pintar(); somarTudo(); } }), custo = el('span', { class: 'lado' }), feitos = el('span', { class: 'ja-pedido', role: 'status' });
        function pintar() { custo.textContent = i.preco ? dinheiro(Math.round(i.pedir * i.preco * 100) / 100) : 'Sem custo'; } pintar();
        function avisos() {
          feitos.replaceChildren.apply(feitos, i.pedidos.map(function (p) {
            return el('small', {}, 'Já pedido: ' + un(p.quantidade, i.unidade) + ' em ' + K.formato.data(p.data) + (p.por ? ', por ' + p.por : '') + '. ', K.pode('estoque', 'EDITAR') ? K.botao('Tirar aviso', K.executar('estoque.pedidoTirar', { id: p.id }, function (x) { r.avisar(x.pedidos); }), 'liso') : null);
          }));
        } r.aoAvisar(avisos); avisos();
        var fatos = ['Tem ' + un(i.saldo, i.unidade), i.media ? 'sai ' + media(i.media) + ' por dia' : '', i.saldo > 0 && i.diasEstoque !== null ? 'dá para ' + (i.diasEstoque < 1 ? 'menos de 1 dia' : i.diasEstoque === 1 ? '1 dia' : i.diasEstoque + ' dias') : '', i.reservado ? un(i.reservado, i.unidade) + ' em orçamento aprovado' : '', i.minimo ? 'mínimo ' + un(i.minimo, i.unidade) : ''].filter(Boolean).join(', ');
        return el('li', {}, el('span', { class: 'c-nome' }, i.nome, ' ', K.etiqueta(i.motivos[0], i.motivos[0] === 'Está acabando' || i.motivos[0] === 'No estoque mínimo' ? 'alerta' : 'erro'), el('small', {}, fatos + '.'), feitos), custo, el('span', { class: 'c-campo' }, q, el('span', {}, i.unidade)));
      })), acoes);
    }
  }
  K.modulo({ nome: 'estoque', telas: [{ rota: 'sugestao-compra', grupo: 'Estoque', titulo: 'Sugestão de compra', icone: 'comprar', mostrar: tela }] });
})();
;
/* compras.js */
/* compras.js — lançamento de compras. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  K.modulo({ nome: 'compras', tabelas: { COMPRAS: 'Compras' }, telas: [{ rota: 'compras', grupo: 'Estoque', titulo: 'Compras', icone: 'compra', mostrar: function (area) {
    var pode = K.pode('compras', 'EDITAR');
    area.append(K.topo('Compras', '', pode ? K.botao('Lançar compra', nova, 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('compras.listar'); }, ordenar: function (a, b) { return a.data + a.id < b.data + b.id ? 1 : -1; }, lista: { nome: ['compra', 'compras'], buscar: true, aoAbrir: abrir,
      vazio: { titulo: 'Nenhuma compra lançada', texto: 'A compra dá entrada no estoque e gera a conta a pagar.', acao: pode ? { texto: 'Lançar compra', fn: nova } : null }, colunas: [
        { rotulo: 'Fornecedor', valor: function (c) { return c.fornecedorNome; } }, { rotulo: 'Número', valor: function (c) { return c.id; } }, { rotulo: 'Data', curto: true, valor: function (c) { return K.formato.data(c.data); } }, { rotulo: 'Nota', valor: function (c) { return c.nota; } }, { rotulo: 'Total', numero: true, valor: function (c) { return dinheiro(c.total); } },
        { rotulo: 'Situação', valor: function (c) { return c.situacao === 'CANCELADA' ? K.etiqueta('Cancelada') : K.etiqueta(c.operacaoNome, 'certo'); } }] } });
    function abrir(c) {
      var j = K.janela('Compra de ' + c.fornecedorNome, [K.fichas([['Número', c.id], ['Data', K.formato.data(c.data)], ['Nota', c.nota], ['Operação', c.operacaoNome], ['Frete e outros', c.acrescimo ? dinheiro(c.acrescimo) : ''], ['Desconto', c.desconto ? dinheiro(c.desconto) : ''], ['Total', el('strong', {}, dinheiro(c.total))], ['Observações', c.observacoes], ['Cancelada', c.motivo]]), K.tabelaItens(c.itens, 'Custo'),
        c.situacao !== 'CANCELADA' && K.pode('compras', 'TUDO') ? el('div', { class: 'acoes' }, K.botao('Cancelar compra', function () {
          K.pedirMotivo({ titulo: 'Cancelar a compra?', texto: 'O estoque e as contas a pagar desta compra são desfeitos.', rota: 'compras.cancelar', dados: { id: c.id }, acao: 'Cancelar compra', feito: function (n) { j.fechar(); tabela.trocar(n); K.aviso('Compra cancelada.'); } });
        }, 'perigo')) : null], { larga: true });
    }
    function nova(ev) { lancar(ev.currentTarget, {}, tabela.trocar); }
  } }] });

  /** Abre o formulário de compra. valores: o que já vem preenchido, por exemplo da sugestão de compra. */
  function lancar(botao, valores, aoSalvar) {
    K.ocupar(botao, function () { return K.api('compras.opcoes').then(formulario).catch(function (e) { K.aviso(e.message, true); }); });
    function formulario(o) {
      if (!o.fornecedores.length) return K.aviso('Cadastre um fornecedor antes, em ' + K.termo('Clientes') + ', marcando o papel Fornecedor.', true);
      if (!o.produtos.length) return K.aviso('Cadastre os itens antes, em ' + K.termo('Produtos e serviços') + '.', true);
      var total = el('strong', {}, dinheiro(0)), itens = 0, efeito = el('p', { class: 'ajuda' });
      function op(d) { return o.operacoes.find(function (x) { return x.codigo === d.operacao; }) || {}; }
      function cobra(d) { return o.efeitos.financeiro && op(d).financeiro !== 'NENHUM'; }
      K.editar({ titulo: 'Lançar compra', larga: true, rota: 'compras.salvar', acao: 'Lançar compra', feito: 'Compra lançada.', aoSalvar: aoSalvar, valores: Object.assign({ operacao: o.operacoes[0].codigo, data: K.hoje(), pagamento: 'PRAZO', parcelas: 1, primeiro: K.hoje() }, valores), preparar: function (d) {
        var r = {}; ['fornecedorId', 'operacao', 'data', 'nota', 'itens', 'acrescimo', 'desconto', 'observacoes'].forEach(function (k) { r[k] = d[k]; });
        r.condicao = !cobra(d) ? {} : d.pagamento === 'PAGO' ? { forma: d.forma } : { parcelas: d.parcelas, primeiro: d.primeiro };
        return r;
      }, campos: [{ nome: 'fornecedorId', rotulo: 'Fornecedor', tipo: 'busca', itens: o.fornecedores, obrigatorio: true }, { nome: 'operacao', rotulo: 'Operação', meia: true, obrigatorio: true, opcoes: o.operacoes.map(function (x) { return { valor: x.codigo, rotulo: x.nome }; }) }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true },
        K.camposItens({ produtos: o.produtos, preco: function (p) { return p.custo; }, rotuloPreco: 'Custo', aoMudar: function (t) { itens = t; somar(); } }), { nome: 'acrescimo', rotulo: 'Frete e outros', tipo: 'numero', meia: true }, { nome: 'desconto', rotulo: 'Desconto', tipo: 'numero', meia: true },
        { nome: 'resumo', rotulo: 'Total da compra', tipo: 'proprio', criar: function () { return { elemento: el('p', { class: 'total' }, total), ler: function () { return ''; } }; } },
        { nome: 'pagamento', rotulo: 'Pagamento', meia: true, obrigatorio: true, quando: cobra, opcoes: [{ valor: 'PRAZO', rotulo: 'A pagar' }, { valor: 'PAGO', rotulo: 'Já foi pago' }] }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS, quando: function (d) { return cobra(d) && d.pagamento === 'PAGO'; } },
        { nome: 'parcelas', rotulo: 'Parcelas', tipo: 'inteiro', meia: true, obrigatorio: true, quando: function (d) { return cobra(d) && d.pagamento !== 'PAGO'; } }, { nome: 'primeiro', rotulo: 'Primeiro vencimento', tipo: 'data', meia: true, obrigatorio: true, quando: function (d) { return cobra(d) && d.pagamento !== 'PAGO'; } },
        { nome: 'nota', rotulo: 'Número da nota', meia: true, limite: 60 }, { nome: 'observacoes', rotulo: 'Observações', limite: 500 }] });
      var f = total.closest('form'); f.addEventListener('input', somar); f.addEventListener('change', somar); f.querySelector('.acoes').before(efeito); somar();
      function somar() {
        if (!total.isConnected) return; // os itens somam antes de o formulário existir
        var d = total.closest('form').ler(); total.textContent = dinheiro(itens + K.lerNumero(d.acrescimo) - K.lerNumero(d.desconto)); efeito.textContent = K.efeitosOperacao(op(d), o.efeitos) + '.';
      }
    }
  }
  K.compras = { lancar: lancar };
})();
;
/* compras_semrede.js */
/* compras_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('compras', function (h) {
    return [['compras.listar'], ['compras.opcoes']];
  });
})();
;
/* etiquetas.js */
/* etiquetas.js — folhas de etiquetas em A4, com posição inicial para aproveitar a folha já usada. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  // Medidas em milímetros. Conferir sempre com a embalagem: as marcas variam alguns décimos.
  var FOLHAS = [{ nome: '3 colunas x 11 linhas', largura: 63.5, altura: 25.4, colunas: 3, linhas: 11, esquerda: 7.2, topo: 8.8, entreColunas: 2.5, entreLinhas: 0 }, { nome: '2 colunas x 7 linhas', largura: 99, altura: 38.1, colunas: 2, linhas: 7, esquerda: 4.7, topo: 15.1, entreColunas: 2.6, entreLinhas: 0 }, { nome: '5 colunas x 13 linhas', largura: 38.1, altura: 21.2, colunas: 5, linhas: 13, esquerda: 4.7, topo: 10.7, entreColunas: 2.5, entreLinhas: 0 }];
  var MEDIDAS = [['largura', 'Largura da etiqueta'], ['altura', 'Altura da etiqueta'], ['colunas', 'Colunas'], ['linhas', 'Linhas'], ['esquerda', 'Margem esquerda'], ['topo', 'Margem de cima'], ['entreColunas', 'Espaço entre colunas'], ['entreLinhas', 'Espaço entre linhas']];

  function etiqueta(i, op, f) {
    var codigo = null, letra = Math.max(6, Math.min(11, f.altura / 3.4));
    if (op.codigo === 'QR') codigo = el('div', { class: 'e-qr' }, K.qr(i.codigo));
    else if (op.codigo === 'BARRAS') { try { codigo = el('div', { class: 'e-barras' }, K.barras(i.codigo), el('small', {}, i.codigo)); } catch (e) { codigo = el('div', { class: 'e-qr' }, K.qr(i.codigo)); } }
    return el('div', { class: 'etq' + (op.codigo === 'QR' ? ' lado-a-lado' : ''), style: 'font-size:' + letra.toFixed(1) + 'pt' }, el('div', { class: 'e-texto' }, el('strong', {}, i.texto), op.detalhe && i.detalhe ? el('small', {}, i.detalhe) : null, op.preco && i.preco ? el('b', {}, K.formato.dinheiro(i.preco)) : null, op.codigo === 'QR' ? el('small', {}, i.codigo) : null), codigo);
  }
  function folhas(lista, op, f, inicio) {
    var por = f.colunas * f.linhas, casas = new Array(inicio - 1).fill(null).concat(lista), r = [];
    for (var n = 0; n < casas.length; n += por) r.push(el('div', { class: 'folha-etq' }, casas.slice(n, n + por).map(function (i, k) {
      var c = k % f.colunas, l = Math.floor(k / f.colunas); if (!i) return null;
      return el('div', { class: 'casa-etq', style: 'left:' + (f.esquerda + c * (f.largura + f.entreColunas)).toFixed(2) + 'mm;top:' + (f.topo + l * (f.altura + f.entreLinhas)).toFixed(2) + 'mm;width:' + f.largura + 'mm;height:' + f.altura + 'mm' }, etiqueta(i, op, f));
    })));
    return r;
  }

  function tela(area) {
    area.append(K.topo('Etiquetas'));
    K.carregar(area, function () { return K.api('etiquetas.listar'); }, function (r) {
      var f = r.folha || FOLHAS[0], quantas = {}, inicio = 1, op = { codigo: 'BARRAS', preco: true, detalhe: false }, lista = r.listas[0], previa = el('div', { class: 'previa-etq' }), itens = el('div'), casas = el('div'), nomeFolha = el('span'), conta = el('p', { role: 'status', class: 'vago' });
      if (!lista) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Nada para etiquetar'), el('p', {}, 'Ative Produtos ou Retiradas e devoluções em Recursos.'));
      function escolhidos() { var l = []; r.listas.forEach(function (x) { x.itens.forEach(function (i) { for (var n = 0; n < (quantas[i.id] || 0); n++) l.push(i); }); }); return l; }
      function atualizar() {
        var l = escolhidos(), por = f.colunas * f.linhas; nomeFolha.textContent = f.nome + ', ' + K.numero(f.largura) + ' × ' + K.numero(f.altura) + ' mm';
        previa.replaceChildren(el('div', { class: 'uma-etq', style: 'width:' + f.largura + 'mm;height:' + f.altura + 'mm' }, etiqueta(l[0] || lista.itens[0] || { texto: 'Exemplo', detalhe: '', preco: 10, codigo: '123' }, op, f)));
        if (inicio > por) inicio = 1;
        casas.replaceChildren(el('div', { class: 'casas', role: 'group', 'aria-label': 'Primeira etiqueta livre na folha', style: 'grid-template-columns:repeat(' + f.colunas + ',1.75rem)' }, Array.apply(null, Array(por)).map(function (x, n) { return el('button', { type: 'button', 'aria-label': 'Começar na linha ' + (Math.floor(n / f.colunas) + 1) + ', coluna ' + (n % f.colunas + 1), 'aria-pressed': String(n + 1 === inicio), class: n + 1 >= inicio && n + 1 < inicio + l.length ? 'cheia' : null, onclick: function () { inicio = n + 1; atualizar(); } }); })));
        var fs = Math.ceil((inicio - 1 + l.length) / por); conta.textContent = l.length ? l.length + (l.length === 1 ? ' etiqueta em ' : ' etiquetas em ') + fs + (fs === 1 ? ' folha.' : ' folhas.') : 'Informe quantas etiquetas de cada item.'; imprimir.disabled = !l.length;
      }
      function mostrarItens() {
        itens.replaceChildren(K.lista({ itens: lista.itens, nome: ['item', 'itens'], buscar: true, vazio: { titulo: 'Nenhum item', texto: 'Cadastre em ' + lista.titulo + '.' }, colunas: [{ rotulo: 'Item', valor: function (i) { return i.texto; } }, { rotulo: 'Código', valor: function (i) { return i.codigo; } }, { rotulo: 'Etiquetas', valor: function (i) { return el('input', { class: 'entrada quantas', inputmode: 'numeric', 'aria-label': 'Etiquetas de ' + i.texto, value: quantas[i.id] || '', oninput: function (ev) { quantas[i.id] = Math.min(500, Math.max(0, parseInt(ev.target.value, 10) || 0)); atualizar(); } }); } }] }));
      }
      var imprimir = K.botao('Imprimir', function () { var l = escolhidos(); if (l.length > 1000) return K.aviso('Imprima até 1.000 etiquetas de cada vez.', true); K.imprimir(folhas(l, op, f, inicio), 'A4', '0'); }, 'principal');
      function marcar(chave, rotulo) { var e = el('input', { type: 'checkbox', onchange: function () { op[chave] = e.checked; atualizar(); } }); e.checked = op[chave]; return el('label', { class: 'marcar' }, e, rotulo); }
      var codigo = el('select', { class: 'entrada', id: 'etq-codigo', onchange: function () { op.codigo = codigo.value; atualizar(); } }, [['BARRAS', 'Código de barras'], ['QR', 'QR Code'], ['', 'Sem código']].map(function (x) { return el('option', { value: x[0] }, x[1]); }));
      var abas = r.listas.length > 1 ? el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, r.listas.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x === lista), onclick: function (ev) { lista = x; abas.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); mostrarItens(); atualizar(); } }, x.titulo); })) : null;
      mostrarItens(); atualizar();
      return el('div', { class: 'etiquetas-tela' }, el('section', {}, abas, itens), el('section', { class: 'quadro painel pilha' }, el('div', {}, conta, el('div', { class: 'acoes', style: 'justify-content:flex-start;margin:.5rem 0' }, imprimir), el('p', { class: 'ajuda' }, 'Na janela de impressão, use escala 100% e margens "nenhuma". Teste antes em papel comum.')), el('div', { class: 'campo' }, el('label', { for: 'etq-codigo' }, 'Código na etiqueta'), codigo), el('div', { class: 'marcas' }, marcar('preco', 'Preço'), marcar('detalhe', 'Detalhe')), el('div', {}, el('h3', {}, 'Modelo'), previa), el('div', {}, el('h3', {}, 'Folha'), el('p', {}, nomeFolha), K.pode('etiquetas', 'EDITAR') ? K.botao('Trocar a folha', trocarFolha, 'liso') : null),
        el('div', {}, el('h3', {}, 'Primeira etiqueta livre'), el('p', { class: 'ajuda' }, 'Folha já usada? Toque onde a impressão deve começar.'), casas)));

      function trocarFolha() {
        var campos = [{ nome: 'pronta', rotulo: 'Começar de', opcoes: FOLHAS.map(function (x, n) { return { valor: String(n), rotulo: x.nome }; }), aoMudar: function (v, fo) { var x = FOLHAS[v]; if (x) { MEDIDAS.forEach(function (m) { fo.por(m[0], K.numero(x[m[0]])); }); fo.por('nome', x.nome); } } }, { nome: 'nome', rotulo: 'Nome da folha', obrigatorio: true, limite: 40 }, { tipo: 'titulo', rotulo: 'Medidas em milímetros', ajuda: 'Estão na embalagem das etiquetas.' }];
        K.editar({ titulo: 'Folha de etiquetas', rota: 'etiquetas.folha', acao: 'Usar esta folha', feito: 'Folha salva.', valores: f, aoSalvar: function (n) { f = n; inicio = 1; atualizar(); }, preparar: function (d) { delete d.pronta; return d; }, campos: campos.concat(MEDIDAS.map(function (m) { return { nome: m[0], rotulo: m[1], tipo: m[0] === 'colunas' || m[0] === 'linhas' ? 'inteiro' : 'numero', meia: true, obrigatorio: true }; })) });
      }
    });
  }
  K.modulo({ nome: 'etiquetas', telas: [{ rota: 'etiquetas', grupo: 'Estoque', titulo: 'Etiquetas', icone: 'codigo', mostrar: tela }] });
})();
;
/* etiquetas_semrede.js */
/* etiquetas_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('etiquetas', function (h) {
    return [['etiquetas.listar']];
  });
})();
;
/* circulacao.js */
/* circulacao.js — quem está com o quê, retirada, devolução, espera e cadastro dos itens. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data, COMO = [{ valor: 'BOM', rotulo: 'Em ordem' }, { valor: 'AVARIA', rotulo: 'Com avaria' }, { valor: 'PERDIDO', rotulo: 'Não voltou (perdido)' }];
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
  function tela(area) {
    var q = null, visao = 'FORA', lugar = el('div'), pode = K.pode('circulacao', 'EDITAR');
    var abas = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, [['FORA', 'Fora agora'], ['ITENS', 'Todos os itens']].map(function (v) { return el('button', { type: 'button', 'aria-pressed': String(v[0] === visao), onclick: function (ev) { visao = v[0]; abas.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); desenhar(); } }, v[1]); }));
    area.append(K.topo(K.termo('Retiradas e devoluções'), '', pode ? el('div', { class: 'acoes' }, K.botao('Novo item', function () { if (q) item(); }), K.botao('Registrar retirada', function () { if (q) retirar(); }, 'principal')) : null), abas);
    K.carregar(area, function () { return K.api('circulacao.quadro'); }, function (r) { q = r; desenhar(); return lugar; });
    function novoQuadro(texto) { return function (r) { q = r.quadro || r; desenhar(); if (texto) K.aviso(texto); }; }
    function buscar() { return K.api('circulacao.quadro').then(function (r) { q = r; desenhar(); }); }
    function desenhar() {
      lugar.replaceChildren(visao === 'FORA' ? K.lista({ itens: q.fora, nome: ['retirada', 'retiradas'], buscar: true, aoAbrir: retirada, vazio: { titulo: 'Tudo está no lugar', texto: q.itens.length ? 'Quando alguém levar um item, ele aparece aqui.' : 'Cadastre os itens para começar.' }, colunas: [{ rotulo: 'Item', valor: function (c) { return c.itemNome; } }, { rotulo: 'Com quem', valor: function (c) { return c.pessoaNome; } }, { rotulo: 'Quantidade', numero: true, valor: function (c) { return String(c.fora); } }, { rotulo: 'Saiu', curto: true, valor: function (c) { return data(c.retirada); } }, { rotulo: 'Devolver até', curto: true, valor: function (c) { return data(c.prazo); } }, { rotulo: 'Situação', valor: function (c) { return c.atrasado ? K.etiqueta('Atrasado', 'erro') : ''; } }] })
        : K.lista({ itens: q.itens, nome: ['item', 'itens'], buscar: true, aoAbrir: abrirItem, vazio: { titulo: 'Nenhum item', texto: 'Ferramentas, livros, equipamentos: o que sai e precisa voltar.', acao: pode ? { texto: 'Novo item', fn: function () { item(); } } : null }, colunas: [{ rotulo: 'Item', valor: function (a) { return a.nome; } }, { rotulo: 'Código', valor: function (a) { return a.codigo; } }, { rotulo: 'Categoria', valor: function (a) { return a.categoria; } }, { rotulo: 'Onde fica', valor: function (a) { return a.local; } }, { rotulo: 'Disponível', numero: true, valor: function (a) { return a.livre + ' de ' + a.quantidade; } }, { rotulo: 'Situação', valor: function (a) { return !a.ativo ? K.etiqueta('Desativado') : a.espera ? K.etiqueta(plural(a.espera, 'pessoa na espera', 'pessoas na espera'), 'alerta') : !a.livre ? K.etiqueta('Tudo fora', 'alerta') : ''; } }] }));
    }

    function retirar(inicial) {
      var ativos = q.itens.filter(function (a) { return a.ativo && a.livre; });
      if (!ativos.length) return K.aviso(q.itens.length ? 'Nenhum item disponível agora.' : 'Cadastre os itens antes.', true);
      if (!q.pessoas.length) return K.aviso('Cadastre antes quem vai retirar.', true);
      var ops = ativos.map(function (a) { return { valor: a.id, rotulo: a.nome + (a.codigo ? ', ' + a.codigo : '') + ' (' + a.livre + ')' }; }), passar = false;
      var hoje = K.hoje(), prazo = q.dias ? new Date(Date.parse(hoje) + q.dias * 86400000).toISOString().slice(0, 10) : '', gravar = K.gravador('circulacao.retirar');
      var j = K.janela('Registrar retirada', K.formulario([{ nome: 'pessoaId', rotulo: 'Quem retira', tipo: 'busca', obrigatorio: true, itens: q.pessoas }, { nome: 'itens', rotulo: 'Itens', tipo: 'linhas', acrescentar: 'Adicionar item', nova: function () { return { itemId: ops[0].valor, quantidade: 1 }; }, colunas: [{ nome: 'itemId', rotulo: 'Item (disponível)', opcoes: ops }, { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'inteiro' }] }, { nome: 'prazo', rotulo: 'Devolver até', tipo: 'data', meia: true }, { nome: 'observacao', rotulo: 'Observação', limite: 300, ajuda: 'Obra, estado do item, acessórios que foram junto.' }], { valores: { itens: [{ itemId: inicial || ops[0].valor, quantidade: 1 }], prazo: prazo }, acao: 'Registrar retirada', enviar: function enviar(d) {
        if (passar) d.passarFila = true;
        return gravar(d).then(function (r) { j.fechar(); novoQuadro('Retirada registrada.')(r); }).catch(function (e) {
          if (!/está esperando antes/.test(e.message)) throw e;
          return K.confirmar('Entregar mesmo assim?', e.message + ' Entregar agora passa na frente da espera.', 'Entregar mesmo assim').then(function (sim) { if (!sim) throw e; passar = true; return enviar(d); });
        });
      } }));
    }

    function retirada(c) {
      var b = []; if (pode) b.push(K.botao('Registrar devolução', function () { j.fechar(); devolver(c); }, 'principal'), K.botao('Renovar', K.executar('circulacao.renovar', { id: c.id }, function (r) { j.fechar(); novoQuadro('Prazo renovado.')(r); })));
      var j = K.janela(c.itemNome, [K.fichas([['Com quem', c.pessoaNome], ['Quantidade', String(c.fora) + (c.fora !== c.quantidade ? ' (de ' + c.quantidade + ')' : '')], ['Saiu em', data(c.retirada)], ['Devolver até', c.prazo ? el('span', {}, data(c.prazo) + ' ', c.atrasado ? K.etiqueta('Atrasado', 'erro') : null) : ''], ['Renovações', c.renovacoes ? String(c.renovacoes) : ''], ['Valor por dia', c.valorDia ? dinheiro(c.valorDia) : ''], ['Observação', c.observacao]]), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null]);
    }
    function devolver(c) {
      var dias = Math.max(1, Math.round((Date.parse(K.hoje()) - Date.parse(c.retirada)) / 86400000)), a = q.itens.find(function (x) { return x.id === c.itemId; }) || {};
      K.editar({ titulo: 'Devolução: ' + c.itemNome, antes: el('p', { class: 'vago' }, 'Com ' + c.pessoaNome + ' há ' + plural(dias, 'dia', 'dias') + '.'), rota: 'circulacao.devolver', acao: 'Registrar devolução', feito: 'Devolução registrada.', valores: { quantidade: c.fora, estado: 'BOM', valor: c.valorDia ? (dias * c.valorDia * c.fora).toFixed(2) : '' }, preparar: function (d) { d.id = c.id; return d; }, aoSalvar: function (r) { novoQuadro()(r); if (r.proximo) K.janela('Tem gente esperando', el('p', {}, r.proximo + ' está na espera deste item. Avise que já pode retirar.')); },
        campos: [{ nome: 'quantidade', rotulo: 'Quantidade', tipo: 'inteiro', meia: true, obrigatorio: true, aoMudar: function (v, f) { if (c.valorDia && f.ler().estado !== 'PERDIDO') f.por('valor', (dias * c.valorDia * (Number(v) || 0)).toFixed(2).replace('.', ',')); } }, { nome: 'estado', rotulo: 'Como voltou', meia: true, obrigatorio: true, opcoes: COMO, aoMudar: function (v, f) { if (v === 'PERDIDO' && a.valorReposicao) f.por('valor', (a.valorReposicao * (Number(f.ler().quantidade) || 1)).toFixed(2).replace('.', ',')); } }, { nome: 'valor', rotulo: 'Valor a cobrar', tipo: 'numero', ajuda: K.ativo('financeiro') ? 'Vira uma conta a receber. Em branco ou zero: nada é cobrado.' : '' }, { nome: 'observacao', rotulo: 'Observação', limite: 300 }].map(function (x) { return x; }) });
    }

    function item(a, feito) {
      var cats = q.itens.map(function (x) { return x.categoria; }).filter(function (c, i, l) { return c && l.indexOf(c) === i; });
      K.editar({ titulo: a ? 'Alterar item' : 'Novo item', rota: 'circulacao.itemSalvar', acao: 'Salvar item', feito: 'Item salvo.', valores: a || { quantidade: 1, ativo: true }, aoSalvar: function (r) { buscar(); if (feito) feito(r); }, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 160 }, { nome: 'codigo', rotulo: 'Código', meia: true, limite: 40, ajuda: 'Patrimônio, etiqueta ou ISBN.' }, { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'inteiro', meia: true, obrigatorio: true }, { nome: 'categoria', rotulo: 'Categoria', meia: true, limite: 60, sugestoes: cats }, { nome: 'local', rotulo: 'Onde fica', meia: true, limite: 80 }, { nome: 'detalhe', rotulo: 'Detalhe', limite: 160, ajuda: 'Marca, modelo ou autor.' }, { nome: 'valorDia', rotulo: 'Valor por dia', tipo: 'numero', meia: true, ajuda: 'Só para locação.' }, { nome: 'valorReposicao', rotulo: 'Valor para repor', tipo: 'numero', meia: true }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }].concat(a ? [{ nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }] : []) });
    }
    function abrirItem(x) {
      K.detalhe(x.nome, function () { return K.api('circulacao.item', { id: x.id }); }, function (a, j) {
        var b = []; if (pode) { if (a.livre && a.ativo) b.push(K.botao('Registrar retirada', function () { j.fechar(); retirar(a.id); }, 'principal')); else if (a.ativo) b.push(K.botao('Pôr na espera', function () { K.editar({ titulo: 'Pôr na espera', rota: 'circulacao.esperar', acao: 'Pôr na espera', feito: 'Pessoa na espera.', preparar: function (d) { d.itemId = a.id; return d; }, aoSalvar: function (n) { j.mostrar(n); buscar(); }, campos: [{ nome: 'pessoaId', rotulo: 'Quem retira', tipo: 'busca', obrigatorio: true, itens: q.pessoas }] }); }, 'principal')); b.push(K.botao('Alterar', function () { item(a, function (n) { j.mostrar(n); }); })); }
        return [K.fichas([['Disponível', a.livre + ' de ' + a.quantidade], ['Código', a.codigo], ['Detalhe', a.detalhe], ['Categoria', a.categoria], ['Onde fica', a.local], ['Valor por dia', a.valorDia ? dinheiro(a.valorDia) : ''], ['Valor para repor', a.valorReposicao ? dinheiro(a.valorReposicao) : ''], ['Observações', a.observacoes]]), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null,
          a.fila.length ? el('section', { class: 'secao pilha' }, el('h3', {}, 'Na espera'), el('ul', { class: 'pagos' }, a.fila.map(function (e) { return el('li', {}, el('span', {}, e.pessoaNome, el('small', {}, 'Desde ' + K.formato.dataHora(e.desde))), pode ? K.botao('Tirar da espera', K.executar('circulacao.sairEspera', { id: e.id }, function (n) { j.mostrar(n); buscar(); }), 'liso') : null); }))) : null,
          el('section', { class: 'secao pilha' }, el('h3', {}, 'Histórico'), a.historico.length ? el('ul', { class: 'pagos' }, a.historico.map(function (c) { return el('li', {}, el('span', {}, c.pessoaNome, el('small', {}, data(c.retirada) + (c.devolucoes.length ? ' a ' + data(c.devolucoes[c.devolucoes.length - 1].em) : '') + (c.quantidade > 1 ? ', ' + c.quantidade : '')), c.devolucoes.filter(function (d) { return d.estado !== 'BOM'; }).map(function (d) { return el('small', {}, (d.estado === 'PERDIDO' ? 'Perdido: ' : 'Avaria: ') + d.observacao); })), c.situacao === 'FORA' ? K.etiqueta(c.atrasado ? 'Atrasado' : 'Fora', c.atrasado ? 'erro' : 'alerta') : null); })) : el('p', { class: 'vago' }, 'Ainda não saiu.'))];
      });
    }
  }
  K.modulo({ nome: 'circulacao', tabelas: { ACERVO: 'Itens que saem e voltam', CIRCULACAO: 'Retiradas', CIRCULACAO_ESPERA: 'Lista de espera' }, acoes: { DEVOLVER: 'Registrou devolução', RENOVAR: 'Renovou', PERDA: 'Deu baixa por perda' }, telas: [{ rota: 'circulacao', grupo: 'Estoque', titulo: 'Retiradas e devoluções', icone: 'vai', mostrar: tela }] });
})();
;
/* circulacao_semrede.js */
/* circulacao_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('circulacao', function (h) {
    return [['circulacao.quadro']];
  }, function (h, ler) {
    return ler('circulacao.quadro').itens.slice(0, 200).map(function (i) { return ['circulacao.item', { id: i.id }]; });
  });
})();
;
/* pacotes.js */
/* pacotes.js — pacotes vendidos, saldo de sessões e cadastro dos pacotes. */
(function () {
  'use strict';
  var K = KHN, A = K.agenda, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var ANDAMENTO = { ATIVO: ['Ativo', 'certo'], CONCLUIDO: ['Concluído', ''], VENCIDO: ['Vencido', 'erro'], CANCELADO: ['Cancelado', ''] };
  var SESSAO = { CONFIRMADO: 'marcada', REALIZADO: 'realizada', FALTOU: 'faltou', CANCELADO: 'cancelada' };
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
  function composicao(itens, nomes) { return itens.map(function (i) { return i.quantidade + ' de ' + (i.servicoNome || nomes[i.servicoId] || 'serviço removido'); }).join(', '); }
  function erro(e) { K.aviso(e.message, true); }
  function buscarUm(id) { return K.api('pacotesClientes.listar', { id: id }).then(function (r) { return r[0]; }); }

  /* ---------- Na janela do atendimento ---------- */
  K.parte('agenda.detalhes', function (a, janela) {
    if (a.situacao === 'CANCELADO' || a.situacao === 'REAGENDADO') return null;
    var vincular = A.gravador('pacotesClientes.vincular'), area = el('div', { class: 'acoes', style: 'justify-content:flex-start' });
    function mudar(id, texto) { return function (ev) { K.ocupar(ev.currentTarget, function () { return vincular({ agendamentoId: a.id, pacoteClienteId: id }).then(function () { janela.fechar(); K.aviso(texto); janela.atualizar(); reverFora(); }).catch(erro); }); }; }
    if (a.pacoteClienteId) area.append(K.botao('Cobrar à parte', mudar('', 'O atendimento saiu do pacote e passa a ser cobrado.')));
    else if (a.situacao !== 'FALTOU') K.api('pacotesClientes.disponiveis', { agendamentoId: a.id }).then(function (r) {
      r.forEach(function (p) { area.append(!p.cobre ? K.botao('Trocar por um serviço do pacote ' + p.pacoteNome, function (ev) { K.ocupar(ev.currentTarget, function () { return trocarServico(p.id, a.id, function () { janela.atualizar(); }, janela.fechar); }); })
        : K.botao('Usar o pacote ' + p.pacoteNome + ' (' + plural(p.livres, 'sessão livre', 'sessões livres') + ')', mudar(p.id, 'O atendimento agora usa uma sessão do pacote.'))); });
    }).catch(function () { /* a sugestão é opcional: o atendimento continua aberto */ });
    return area;
  }, 'pacotes');

  /* ---------- Pôr no pacote, trocando o serviço se for preciso ---------- */
  /** r: resposta de pacotesClientes.candidatos; a: um dos atendimentos dela. */
  function colocar(id, r, a, feito) {
    var gravar = A.gravador('pacotesClientes.vincular'), opcoes = a.cobre ? [{ valor: 'manter', rotulo: 'Manter ' + a.servicoNome + ', ' + A.duracao(a.duracaoMin) }] : [];
    r.destinos.forEach(function (d) { if (d.servicoId !== a.servicoId || d.duracaoMin !== a.duracaoMin) opcoes.push({ valor: d.servicoId + ':' + d.duracaoMin, rotulo: d.servicoNome + ', ' + A.duracao(d.duracaoMin) + ' (' + plural(d.livres, 'livre', 'livres') + ')' }); });
    if (!opcoes.length) return K.aviso('Os serviços deste pacote não estão disponíveis para agendamento.', true);
    var j = K.janela('Colocar no pacote ' + r.pacoteNome, [el('p', {}, r.clienteNome + ', ' + data(a.data) + ' às ' + a.horaInicio + ': ' + a.servicoNome + ', ' + A.duracao(a.duracaoMin) + '. O protocolo, a data e o horário de início não mudam.'),
      K.formulario([{ nome: 'servico', rotulo: 'Serviço', obrigatorio: true, opcoes: opcoes }, { nome: 'encaixe', rotulo: 'Aceitar fora do horário de atendimento', tipo: 'booleano', ajuda: 'Se o serviço novo durar mais. Nunca passa por cima de outro atendimento.' }],
        { acao: 'Colocar no pacote', valores: { servico: opcoes[0].valor }, enviar: function (d) {
          var p = d.servico.split(':'), pedido = { agendamentoId: a.id, pacoteClienteId: id, encaixe: d.encaixe };
          if (p[1]) { pedido.servicoId = p[0]; pedido.duracaoMin = Number(p[1]); }
          return gravar(pedido).then(function () { j.fechar(); K.aviso('O atendimento agora usa uma sessão do pacote.'); reverFora(); feito(); });
        } })]);
  }
  function trocarServico(id, agendamentoId, feito, antes) {
    return K.api('pacotesClientes.candidatos', { id: id }).then(function (r) {
      var a = r.atendimentos.find(function (x) { return x.id === agendamentoId; });
      if (!a) return K.aviso('Este atendimento não pode entrar no pacote. Se já foi pago, estorne antes.', true);
      if (antes) antes();
      colocar(id, r, a, feito);
    }).catch(erro);
  }
  function revisar(id, r, feito) {
    var j = K.janela('Atendimentos sem pacote', [el('p', {}, r.clienteNome + ' tem estes atendimentos fora do pacote ' + r.pacoteNome + '. Coloque os que devem usar uma sessão.'), el('ul', { class: 'saldos' }, r.atendimentos.map(function (a) {
      return el('li', {}, el('span', {}, el('strong', {}, data(a.data) + ' às ' + a.horaInicio), el('small', {}, a.servicoNome + ', ' + A.duracao(a.duracaoMin) + (a.situacao === 'REALIZADO' ? ', realizado' : '') + (a.cobre ? '' : ', serviço de fora do pacote'))),
        K.botao('Colocar no pacote', function () { j.fechar(); colocar(id, r, a, feito); }));
    }))]);
  }

  /* ---------- Aviso no alto da agenda ---------- */
  var reverFora = function () {};
  K.parte('agenda.topo', function (tela) {
    var lugar = el('div'), manter = K.gravador('pacotesClientes.manterAParte');
    function ver() {
      if (lugar.isConnected || !lugar.dataset.lido) K.api('pacotesClientes.fora').then(function (r) {
        lugar.dataset.lido = '1';
        lugar.replaceChildren();
        if (r.length) lugar.append(el('section', { class: 'recado alerta fora-do-pacote', 'aria-label': 'Atendimentos fora do pacote' }, el('p', {}, r.length === 1 ? 'Um cliente com pacote marcou pelo portal um serviço que o pacote não cobre:' : 'Clientes com pacote marcaram pelo portal serviços que o pacote não cobre:'),
          el('ul', {}, r.map(function (a) {
            return el('li', {}, el('span', {}, a.clienteNome + ', ' + data(a.data) + ' às ' + a.horaInicio + ': ' + a.servicoNome + ' (pacote ' + a.pacoteNome + ')'), el('span', { class: 'acoes' },
              K.botao('Trocar o serviço', function (ev) { K.ocupar(ev.currentTarget, function () { return trocarServico(a.pacoteClienteId, a.id, tela.atualizar); }); }),
              K.botao('Manter à parte', function (ev) { K.ocupar(ev.currentTarget, function () { return manter({ agendamentoId: a.id }).then(function () { K.aviso('Fica à parte e será cobrado normalmente.'); ver(); }).catch(erro); }); })));
          }))));
      }).catch(function () { /* aviso opcional: a agenda funciona sem ele */ });
    }
    reverFora = ver; ver();
    return lugar;
  }, 'pacotes');

  /* ---------- Várias sessões de uma vez ---------- */
  var LOTE = 12;
  function agendarVarias(p, feito) {
    var espera = K.janela('Agendar sessões', el('p', { role: 'status' }, 'Carregando…'));
    Promise.all([K.api('servicos.listar'), A.profissionais()]).then(function (y) {
      var r = y[0], pros = y[1], quem = '';
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var linhas = [], fora = [];
      p.itens.forEach(function (i) {
        var s = r.find(function (x) { return x.id === i.servicoId && x.ativo; });
        if (i.livres && !s) fora.push(i.servicoNome);
        for (var n = 0; s && n < i.livres; n++) linhas.push({ servico: s, dur: s.opcoes[0].duracaoMin });
      });
      if (!linhas.length) return K.aviso('Os serviços deste pacote não estão disponíveis para agendamento.', true);
      var total = linhas.length; linhas = linhas.slice(0, LOTE);
      var gravar = K.gravador('pacotesClientes.agendar'), dias = {}, filas = {}, gravadas = 0, recado = el('p', { class: 'recado', role: 'alert', hidden: true });

      /** Quem não faz o serviço da linha não a filtra: fica com quem estiver livre. */
      function faz(l) { var p = pros.find(function (y) { return y.id === quem; }); return p && (!p.servicos.length || p.servicos.indexOf(l.servico.id) >= 0); }
      /** Horários livres de um dia. Cada busca traz cerca de dois meses, uma por serviço e duração. */
      function livres(l, dia) {
        var k = l.servico.id + ':' + l.dur, h = hoje();
        filas[k] = (filas[k] || Promise.resolve()).catch(function () {}).then(function () {
          dias[k] = dias[k] || {};
          if (dias[k][dia] || dia < h) return;
          return K.api('agenda.horarios', { servicoId: l.servico.id, duracaoMin: l.dur, equipeId: faz(l) ? quem : '', de: dia <= A.somar(h, 60) ? h : dia }).then(function (x) { x.forEach(function (d) { dias[k][d.data] = d.horas; }); });
        });
        return filas[k].then(function () { return dias[k][dia] || []; });
      }
      function nota(l, texto) { l.nota.textContent = texto || ''; l.nota.hidden = !texto; }
      /** Mostra os horários do dia e mantém o desejado, se estiver livre. */
      function horarios(l, desejada) {
        var dia = l.data.value, vez = l.vez = (l.vez || 0) + 1; nota(l, '');
        l.livre.hidden = !encaixe.checked; l.hora.hidden = encaixe.checked;
        if (encaixe.checked) { if (desejada) l.livre.value = desejada; return Promise.resolve(); }
        function opcoes(texto, lista) { l.hora.replaceChildren.apply(l.hora, [el('option', { value: '' }, texto)].concat(lista.map(function (h) { return el('option', { value: h }, h); }))); l.hora.disabled = !lista.length; }
        if (!dia) { opcoes('Escolha a data', []); return Promise.resolve(); }
        if (p.validade && dia > p.validade) { opcoes('Indisponível', []); nota(l, 'O pacote vale até ' + data(p.validade) + '.'); return Promise.resolve(); }
        opcoes('Buscando…', []);
        return livres(l, dia).then(function (hs) {
          if (vez !== l.vez) return;
          opcoes(hs.length ? 'Escolha' : 'Sem horários', hs);
          if (hs.indexOf(desejada) >= 0) l.hora.value = desejada;
          else if (desejada) nota(l, desejada + ' não está livre neste dia.');
        }).catch(function (e) { if (vez === l.vez) { opcoes('Não carregou', []); nota(l, e.message); } });
      }
      function horaDe(l) { return encaixe.checked ? l.livre.value : l.hora.value; }
      /** As seguintes do mesmo serviço, até uma que a pessoa já ajustou, vão para a semana seguinte no mesmo horário. */
      function repetir(l) {
        if (!semanal.checked || !l.data.value) return;
        var dia = l.data.value, hora = horaDe(l);
        for (var i = linhas.indexOf(l) + 1; i < linhas.length; i++) {
          var x = linhas[i];
          if (x.servico !== l.servico || x.feita) continue;
          if (x.mexida) return;
          dia = A.somar(dia, 7);
          if (p.validade && dia > p.validade) { x.data.value = ''; x.livre.value = ''; horarios(x); nota(x, 'A semana seguinte passa da validade do pacote (' + data(p.validade) + ').'); return; }
          x.data.value = dia; horarios(x, hora);
        }
      }
      function mudou(l) { return function () { l.mexida = true; repetir(l); }; }
      function mudouDia(l) { return function () { var h = horaDe(l); l.mexida = true; horarios(l, h).then(function () { if (!l.feita) repetir(l); }); }; }
      var semanal = el('input', { type: 'checkbox' }), encaixe = el('input', { type: 'checkbox', onchange: function () { linhas.forEach(function (l) { if (!l.feita) horarios(l, encaixe.checked ? l.hora.value : l.livre.value); }); } });
      semanal.checked = true;
      var lista = el('ol', { class: 'sessoes' }, linhas.map(function (l, n) {
        var id = 'ses-' + n; l.ref = n;
        l.data = el('input', { type: 'date', class: 'entrada', id: id + '-data', min: hoje(), max: p.validade || null, onchange: mudouDia(l) });
        l.hora = el('select', { class: 'entrada', id: id + '-hora', onchange: mudou(l) }); l.livre = el('input', { type: 'time', class: 'entrada', 'aria-label': 'Horário', hidden: true, onchange: mudou(l) });
        l.nota = el('p', { class: 'problema', role: 'status', hidden: true });
        var dur = l.servico.opcoes.length > 1 ? el('select', { class: 'entrada', id: id + '-dur', onchange: function (ev) { l.dur = Number(ev.target.value); horarios(l, horaDe(l)); } }, l.servico.opcoes.map(function (o) { return el('option', { value: o.duracaoMin }, A.duracao(o.duracaoMin)); })) : null;
        l.campos = el('div', { class: 'linha' }, dur ? el('div', {}, el('label', { for: id + '-dur' }, 'Duração'), dur) : null, el('div', {}, el('label', { for: id + '-data' }, 'Data'), l.data), el('div', {}, el('label', { for: id + '-hora' }, 'Horário'), l.hora, l.livre));
        horarios(l);
        return l.e = el('li', { role: 'group', 'aria-label': 'Sessão ' + (n + 1) }, el('strong', {}, (n + 1) + '. ' + l.servico.nome), l.campos, l.nota);
      }));
      function enviar(ev) {
        var prontas = linhas.filter(function (l) { return !l.feita && l.data.value && horaDe(l); });
        recado.hidden = !!prontas.length;
        if (!prontas.length) { recado.textContent = 'Escolha a data e o horário de ao menos uma sessão.'; return; }
        K.ocupar(ev.currentTarget, function () {
          return gravar({ id: p.id, encaixe: encaixe.checked, sessoes: prontas.map(function (l) { return { ref: l.ref, equipeId: faz(l) ? quem : '', servicoId: l.servico.id, duracaoMin: l.dur, data: l.data.value, hora: horaDe(l) }; }) }).then(function (r) {
            var certas = r.resultados.filter(function (x) { return x.ok; }); gravadas += certas.length; dias = {}; filas = {};
            if (certas.length && K.info().modulos.indexOf('agendagoogle') >= 0) A.concluir(certas);
            r.resultados.forEach(function (x) {
              var l = linhas[x.ref];
              if (!x.ok) return horarios(l, horaDe(l)).then(function () { nota(l, x.motivo); });
              l.feita = true; nota(l, ''); l.campos.replaceWith(el('span', { class: 'feita' }, 'Agendada para ' + data(x.data) + ' às ' + x.horaInicio));
            });
            var faltam = linhas.filter(function (l) { return !l.feita; }).length, recusadas = r.resultados.length - certas.length;
            if (certas.length) K.aviso(plural(certas.length, 'sessão agendada', 'sessões agendadas') + '.');
            if (!faltam || (!recusadas && certas.length)) return j.fechar();
            recado.textContent = plural(recusadas, 'sessão não foi agendada', 'sessões não foram agendadas') + '. Veja o motivo em cada uma, ajuste e agende de novo.'; recado.hidden = false; recado.scrollIntoView({ block: 'nearest' });
          }).catch(function (e) { recado.textContent = e.message; recado.hidden = false; recado.scrollIntoView({ block: 'nearest' }); });
        });
      }
      var j = K.janela('Sessões de ' + p.clienteNome, [el('p', { class: 'vago' }, 'Preencha a primeira. O que ficar sem data continua livre no pacote.' + (total > LOTE ? ' Aqui estão ' + LOTE + ' de ' + total + '; agende as outras depois.' : '') + (fora.length ? ' Fora de agendamento: ' + fora.join(', ') + '.' : '')),
        pros.length ? el('div', { class: 'campo' }, el('label', { for: 'ses-quem' }, 'Profissional'), el('select', { class: 'entrada', id: 'ses-quem', onchange: function (ev) { quem = ev.target.value; dias = {}; filas = {}; linhas.forEach(function (l) { if (!l.feita) horarios(l, horaDe(l)); }); } }, el('option', { value: '' }, 'Quem estiver livre'), pros.map(function (x) { return el('option', { value: x.id }, x.nome); }))) : null,
        el('div', {}, el('label', { class: 'marcar' }, semanal, 'Repetir toda semana, no mesmo dia e horário'), el('label', { class: 'marcar' }, encaixe, 'Encaixar em qualquer horário')), lista, recado, el('div', { class: 'acoes' }, K.botao('Agendar sessões', enviar, 'principal'))], { aoFechar: function () { if (gravadas) feito(); } });
    }).catch(function (e) { espera.fechar(); erro(e); });
  }

  /* ---------- Pacote vendido ---------- */
  function detalhes(p, tabela) {
    var admin = K.pode('pacotes', 'TUDO'), j;
    function recarregar(abrir) { return buscarUm(p.id).then(function (n) { tabela.trocar(n); if (abrir) detalhes(n, tabela); }).catch(erro); }
    function marcar(i) { j.fechar(); marcarSessao(p, i, function () { recarregar(true); }); }
    var s = ANDAMENTO[p.andamento], aberto = p.andamento === 'ATIVO', botoes = [], soltos = el('div', { hidden: true });
    if (aberto && p.livres) K.api('pacotesClientes.candidatos', { id: p.id }).then(function (r) {
      if (!r.atendimentos.length || !soltos.isConnected) return;
      soltos.className = 'recado alerta'; soltos.hidden = false;
      soltos.append(plural(r.atendimentos.length, 'atendimento deste cliente não usa', 'atendimentos deste cliente não usam') + ' o pacote. ', K.botao('Revisar', function () { j.fechar(); revisar(p.id, r, function () { recarregar(true); }); }));
    }).catch(function () { /* a sugestão é opcional */ });
    if (admin && p.situacao === 'ATIVO') botoes.push(K.botao('Mudar a validade', function () {
      j.fechar();
      K.editar({ titulo: 'Validade do pacote', rota: 'pacotesClientes.validade', acao: 'Salvar validade', feito: 'Validade salva.', valores: p, aoSalvar: function (n) { tabela.trocar(n); detalhes(n, tabela); }, campos: [{ nome: 'validade', rotulo: 'Válido até', tipo: 'data', ajuda: 'Em branco, o pacote não vence.' }] });
    }), K.botao('Cancelar pacote', function () {
      var gravar = K.gravador('pacotesClientes.cancelar'); j.fechar();
      var c = K.janela('Cancelar pacote', [el('p', {}, 'Pacote ' + p.pacoteNome + ' de ' + p.clienteNome + '. As sessões livres deixam de valer.' + (p.saldo.pago ? ' Já foram recebidos ' + dinheiro(p.saldo.pago) + ': se for devolver, registre o estorno depois.' : '')),
        K.formulario([{ nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 300 }], { acao: 'Cancelar pacote', enviar: function (d) { return gravar({ id: p.id, motivo: d.motivo }).then(function (n) { c.fechar(); K.aviso('Pacote cancelado.'); tabela.trocar(n); detalhes(n, tabela); }); } })]);
    }, 'perigo'));
    j = K.janela('Pacote ' + p.pacoteNome, [
      el('dl', { class: 'fichas' }, [['Cliente', p.clienteNome], ['Situação', el('span', { class: 'etiqueta ' + s[1] }, s[0])], p.motivo ? ['Motivo', p.motivo] : null, ['Compra', data(p.dataCompra)], ['Validade', p.validade ? 'Até ' + data(p.validade) : 'Sem validade'], p.observacoes ? ['Observações', p.observacoes] : null]
        .filter(Boolean).map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
      el('ul', { class: 'saldos' }, p.itens.map(function (i) {
        return el('li', {}, el('span', {}, el('strong', {}, i.servicoNome), el('small', {}, plural(i.livres, 'livre', 'livres') + ' de ' + i.quantidade + (i.marcadas ? ', ' + plural(i.marcadas, 'marcada', 'marcadas') : '') + (i.usadas ? ', ' + plural(i.usadas, 'usada', 'usadas') : ''))),
          aberto && i.livres ? K.botao('Agendar sessão', function () { marcar(i); }) : null);
      })),
      aberto && p.livres > 1 ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Agendar várias sessões', function () { j.fechar(); agendarVarias(p, function () { recarregar(true); }); }, 'principal')) : null,
      soltos,
      p.sessoes.length ? el('details', {}, el('summary', {}, plural(p.sessoes.length, 'sessão no histórico', 'sessões no histórico')), el('ul', {}, p.sessoes.map(function (x) {
        return el('li', {}, data(x.data) + ' às ' + x.horaInicio + ', ' + x.servicoNome + ', ' + SESSAO[x.situacao] + (x.situacao === 'FALTOU' ? (x.faltaDesconta ? ' (descontada)' : ' (não descontada)') : ''));
      }))) : null,
      K.pagamentos.quadro('PACOTES_CLIENTES', p.id, function () { recarregar(false); }),
      botoes.length ? el('div', { class: 'acoes' }, botoes) : null]);
  }

  function marcarSessao(p, item, feito) {
    var espera = K.janela('Agendar sessão', el('p', { role: 'status' }, 'Carregando…'));
    K.api('servicos.listar').then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var s = r.find(function (x) { return x.id === item.servicoId && x.ativo; });
      if (!s) return K.aviso(item.servicoNome + ' não está disponível para agendamento.', true);
      function horario(min) {
        var gravar = A.gravador('agenda.reservar');
        var j = K.janela(item.servicoNome + ' de ' + p.clienteNome, A.horarioComEncaixe({ servicoId: s.id, duracaoMin: min }, 'Agendar', function (d, h, encaixe) {
          return gravar({ servicoId: s.id, duracaoMin: min, data: d, hora: h, encaixe: encaixe, clienteId: p.clienteId, pacoteClienteId: p.id }).then(function (a) { j.fechar(); K.aviso('Sessão agendada para ' + data(a.data) + ' às ' + a.horaInicio + '.'); feito(); });
        }, hoje()));
      }
      if (s.opcoes.length === 1) return horario(s.opcoes[0].duracaoMin);
      var j2 = K.janela('Duração da sessão', el('div', { class: 'acoes', style: 'justify-content:flex-start' }, s.opcoes.map(function (o) { return K.botao(A.duracao(o.duracaoMin), function () { j2.fechar(); horario(o.duracaoMin); }); })));
    }).catch(function (e) { espera.fechar(); erro(e); });
  }

  /* ---------- Venda ---------- */
  function vender(tabela) {
    var espera = K.janela('Vender pacote', el('p', { role: 'status' }, 'Carregando clientes e pacotes…'));
    Promise.all([K.api('clientes.listar'), K.api('pacotes.listar')]).then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var porTexto = {}, tipos = r[1].filter(function (p) { return p.ativo; });
      if (!tipos.length) return K.aviso('Cadastre um pacote antes de vender.', true);
      if (!r[0].length) return K.aviso('Cadastre o cliente antes de vender.', true);
      r[0].forEach(function (c) { porTexto[c.nome + (c.whatsapp ? ', ' + K.formato.telefone(c.whatsapp) : ' (' + c.id + ')')] = c; });
      K.editar({ titulo: 'Vender pacote', rota: 'pacotesClientes.vender', acao: 'Vender pacote', feito: 'Pacote vendido.', valores: { dataCompra: hoje() }, aoSalvar: function (p) { tabela.trocar(p); detalhes(p, tabela); },
        preparar: function (d) {
          var c = porTexto[d.cliente];
          if (!c) { var e = new Error('Cliente: escolha um nome da lista.'); e.codigo = 'VALIDACAO'; throw e; }
          return { clienteId: c.id, pacoteId: d.pacoteId, dataCompra: d.dataCompra, validade: d.validade, observacoes: d.observacoes };
        }, campos: [
          { nome: 'cliente', rotulo: 'Cliente', obrigatorio: true, limite: 160, sugestoes: Object.keys(porTexto).sort(), ajuda: 'Escolha na lista. Cliente novo é cadastrado em Clientes.' },
          { nome: 'pacoteId', rotulo: 'Pacote', obrigatorio: true, opcoes: tipos.map(function (p) { return { valor: p.id, rotulo: p.nome + ', ' + dinheiro(p.preco) }; }) },
          { nome: 'dataCompra', rotulo: 'Data da compra', tipo: 'data', obrigatorio: true }, { nome: 'validade', rotulo: 'Validade', tipo: 'data', ajuda: 'Em branco, vale o prazo definido no pacote.' }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }] });
    }).catch(function (e) { espera.fechar(); erro(e); });
  }

  /* ---------- Tela ---------- */
  function tela(area) {
    var visita = area.dataset.visita, admin = K.pode('pacotes', 'TUDO'), vendidos = el('section', { 'data-visita': visita });
    area.append(K.topo('Pacotes', '', K.botao('Vender pacote', function () { vender(tabela); }, 'principal')), vendidos);
    var tabela = K.registros(vendidos, { buscar: function () { return K.api('pacotesClientes.listar'); }, ordenar: function (a, b) { return a.dataCompra + a.id < b.dataCompra + b.id ? 1 : -1; }, lista: {
      nome: ['pacote vendido', 'pacotes vendidos'], buscar: true, aoAbrir: function (p) { detalhes(p, tabela); }, vazio: { titulo: 'Nenhum pacote vendido', texto: 'Ao vender, o saldo de sessões e os pagamentos do cliente aparecem aqui.' }, colunas: [
        { rotulo: 'Cliente', valor: function (p) { return p.clienteNome; } }, { rotulo: 'Pacote', valor: function (p) { return p.pacoteNome; } },
        { rotulo: 'Sessões livres', valor: function (p) { return p.livres + ' de ' + p.itens.reduce(function (s, i) { return s + i.quantidade; }, 0); } }, { rotulo: 'Validade', valor: function (p) { return p.validade ? data(p.validade) : 'Sem validade'; } },
        { rotulo: 'Falta pagar', numero: true, valor: function (p) { return p.saldo.pendente ? dinheiro(p.saldo.pendente) : ''; } }, { rotulo: 'Situação', valor: function (p) { var s = ANDAMENTO[p.andamento]; return el('span', { class: 'etiqueta ' + s[1] }, s[0]); } }] } });
    if (!admin) return;

    var nomes = {}, servicos = [], tipos = el('section', { class: 'pilha', style: 'margin-top:2.5rem', 'data-visita': visita });
    function abrir(p) {
      var usados = (p ? p.itens : []).map(function (i) { return i.servicoId; }), opcoes = servicos.filter(function (s) { return s.ativo || usados.indexOf(s.id) >= 0; });
      if (!opcoes.length) return K.aviso('Cadastre um serviço antes de criar o pacote.', true);
      K.editar({ titulo: p ? p.nome : 'Novo pacote', rota: 'pacotes.salvar', acao: 'Salvar pacote', feito: 'Pacote salvo.', valores: p || { ativo: true, validadeDias: 0, ordem: 0, itens: [{ servicoId: opcoes[0].id, quantidade: 4 }] }, aoSalvar: function (r) { catalogo.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'descricao', rotulo: 'Descrição', tipo: 'area', limite: 500 },
        { nome: 'itens', rotulo: 'Sessões do pacote', tipo: 'linhas', acrescentar: 'Adicionar serviço', nova: function () { return { servicoId: opcoes[0].id, quantidade: 1 }; }, colunas: [{ nome: 'servicoId', rotulo: 'Serviço', opcoes: opcoes.map(function (s) { return { valor: s.id, rotulo: s.nome }; }) }, { nome: 'quantidade', rotulo: 'Sessões', tipo: 'inteiro' }] },
        { nome: 'preco', rotulo: 'Preço (R$)', tipo: 'numero', obrigatorio: true, ajuda: 'Mudar aqui não altera os pacotes já vendidos.' }, { nome: 'validadeDias', rotulo: 'Validade em dias', tipo: 'inteiro', obrigatorio: true, ajuda: 'Contados da compra. Use 0 para não vencer.' },
        { nome: 'ordem', rotulo: 'Ordem', tipo: 'inteiro', obrigatorio: true, ajuda: 'Os números menores aparecem primeiro.' }, { nome: 'ativo', rotulo: 'Disponível para venda', tipo: 'booleano' }] });
    }
    tipos.append(el('div', { class: 'topo', style: 'margin:0' }, el('h2', {}, 'Pacotes à venda'), K.botao('Novo pacote', function () { abrir(); })));
    area.append(tipos);
    var catalogo = K.registros(tipos, { buscar: function () { return Promise.all([K.api('pacotes.listar'), K.api('servicos.listar')]).then(function (r) { servicos = r[1]; servicos.forEach(function (s) { nomes[s.id] = s.nome; }); return r[0]; }); }, ordenar: function (a, b) { return a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: {
      nome: ['pacote', 'pacotes'], aoAbrir: abrir, vazio: { titulo: 'Nenhum pacote cadastrado', texto: 'Defina os serviços, a quantidade de sessões e o preço.' }, colunas: [
        { rotulo: 'Nome', valor: function (p) { return p.nome; } }, { rotulo: 'Sessões', valor: function (p) { return composicao(p.itens, nomes); } }, { rotulo: 'Validade', valor: function (p) { return p.validadeDias ? p.validadeDias + ' dias' : 'Não vence'; } },
        { rotulo: 'Preço', numero: true, valor: function (p) { return dinheiro(p.preco); } }, { rotulo: 'Venda', valor: function (p) { return el('span', { class: 'etiqueta ' + (p.ativo ? 'certo' : '') }, p.ativo ? 'Disponível' : 'Fora de venda'); } }] } });
  }
  K.modulo({ nome: 'pacotes', tabelas: { PACOTES: 'Pacotes', PACOTES_CLIENTES: 'Pacotes vendidos' }, acoes: { USAR_PACOTE: 'Usou o pacote', COBRAR_A_PARTE: 'Passou a cobrar à parte', TROCAR_PARA_PACOTE: 'Trocou o serviço e usou o pacote', MANTER_A_PARTE: 'Manteve fora do pacote' }, telas: [{ rota: 'pacotes', grupo: 'Atendimento', titulo: 'Pacotes', icone: 'pacote', mostrar: tela }] });
})();
;
/* pacotes_semrede.js */
/* pacotes_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('pacotes', function (h) {
    return [['pacotesClientes.listar'], ['pacotes.listar'], ['pacotesClientes.fora']];
  });
})();
;
/* lembretes.js */
/* lembretes.js — mensagens prontas para a equipe enviar pelo WhatsApp. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  var TIPO = { VESPERA: 'Véspera', HOJE: 'Hoje' };
  function link(whatsapp, mensagem, texto) { return el('a', { class: 'botao principal', href: 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(mensagem), target: '_blank', rel: 'noopener' }, texto || 'Abrir no WhatsApp'); }
  function previa(m) { return el('blockquote', { class: 'mensagem' }, m); }

  K.parte('agenda.detalhes', function (a) {
    var agora = new Date().toLocaleString('sv-SE', { timeZone: window.MARCA.fuso }).slice(0, 16);
    if (a.situacao !== 'CONFIRMADO' || !a.clienteWhatsapp || a.data + ' ' + a.horaInicio <= agora) return null;
    return el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Enviar confirmação', function (ev) {
      K.ocupar(ev.currentTarget, function () {
        return K.api('lembretes.confirmacao', { id: a.id }).then(function (r) { K.janela('Confirmação para ' + a.clienteNome, [previa(r.mensagem), el('div', { class: 'acoes' }, link(r.whatsapp, r.mensagem))]); }).catch(function (e) { K.aviso(e.message, true); });
      });
    }));
  }, 'lembretes');

  function tela(area) {
    var visita = area.dataset.visita, pendentes = el('section', { class: 'pilha', 'data-visita': visita }), feitos = el('section', { class: 'pilha', style: 'margin-top:2.5rem' });
    area.append(K.topo('Lembretes', 'O sistema prepara a mensagem na hora certa. Você envia pelo WhatsApp e registra o envio aqui.'), pendentes, feitos);
    function abrir(l) {
      var registrar = K.gravador('lembretes.registrar');
      function feito(situacao, texto) { return function (ev) { K.ocupar(ev.currentTarget, function () { return registrar({ id: l.id, tipo: l.tipo, situacao: situacao }).then(function () { j.fechar(); K.aviso(texto); ver(); }).catch(function (e) { K.aviso(e.message, true); }); }); }; }
      var j = K.janela('Lembrete para ' + l.clienteNome, [el('p', { class: 'vago' }, l.servicoNome + ', ' + data(l.data) + ' às ' + l.horaInicio + '.'), previa(l.mensagem), el('div', { class: 'acoes', style: 'justify-content:flex-start' }, link(l.whatsapp, l.mensagem)),
        el('p', { class: 'vago' }, 'Depois de enviar, volte aqui e registre:'), el('div', { class: 'acoes' }, K.botao('Não vou enviar', feito('DISPENSADO', 'Lembrete dispensado.')), K.botao('Já enviei', feito('ENVIADO', 'Envio registrado.')))]);
    }
    function ver() {
      pendentes.replaceChildren(el('h2', {}, 'Para enviar agora')); feitos.replaceChildren();
      K.carregar(pendentes, function () { return K.api('lembretes.listar'); }, function (r) {
        feitos.replaceChildren(el('h2', {}, 'Últimos registros'), K.lista({ itens: r.feitos, nome: ['registro', 'registros'], vazio: { titulo: 'Nada registrado ainda', texto: 'Os lembretes enviados ou dispensados ficam aqui.' }, colunas: [
          { rotulo: 'Cliente', valor: function (l) { return l.clienteNome; } }, { rotulo: 'Atendimento', valor: function (l) { return l.atendimento; } }, { rotulo: 'Lembrete', valor: function (l) { return TIPO[l.tipo]; } }, { rotulo: 'Registrado em', valor: function (l) { return K.formato.dataHora(l.criadoEm); } },
          { rotulo: 'Situação', valor: function (l) { return el('span', { class: 'etiqueta ' + (l.situacao === 'ENVIADO' ? 'certo' : '') }, l.situacao === 'ENVIADO' ? 'Enviado' : 'Dispensado'); } }] }));
        return K.lista({ itens: r.pendentes, nome: ['lembrete', 'lembretes'], aoAbrir: abrir, vazio: { titulo: 'Nenhum lembrete para enviar', texto: 'Aparecem aqui os atendimentos de quem autorizou receber mensagens.' }, colunas: [
          { rotulo: 'Cliente', valor: function (l) { return l.clienteNome; } }, { rotulo: 'Horário', valor: function (l) { return data(l.data) + ' às ' + l.horaInicio; } }, { rotulo: 'Serviço', valor: function (l) { return l.servicoNome; } }, { rotulo: 'Lembrete', valor: function (l) { return TIPO[l.tipo]; } }] });
      });
    }
    ver();
  }
  K.modulo({ nome: 'lembretes', tabelas: { LEMBRETES: 'Lembretes' }, telas: [{ rota: 'lembretes', grupo: 'Atendimento', titulo: 'Lembretes', icone: 'mensagem', mostrar: tela }] });
})();
;
/* lembretes_semrede.js */
/* lembretes_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('lembretes', function (h) {
    return [['lembretes.listar']];
  });
})();
;
/* agendagoogle.js */
/* agendagoogle.js — aviso na agenda quando algo não foi copiado para o Google Agenda. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  K.parte('agenda.topo', function () {
    if (!K.pode('agendagoogle', 'TUDO')) return null;
    var lugar = el('div'), copiar = K.gravador('agendagoogle.sincronizar');
    function mostrar(r) {
      lugar.replaceChildren();
      if (r.parada || r.erros) lugar.append(el('p', { class: 'recado alerta', style: 'margin-bottom:1rem' }, (r.parada ? 'Os atendimentos não estão sendo copiados' : r.erros === 1 ? '1 atendimento não foi copiado' : r.erros + ' atendimentos não foram copiados') + ' para o Google Agenda. ' + r.motivo + ' O sistema tenta de novo a cada 15 minutos. ',
        K.botao('Tentar agora', function (ev) { K.ocupar(ev.currentTarget, function () { return copiar({}).then(function (n) { mostrar(n); if (!n.erros && !n.parada) K.aviso('Google Agenda atualizado.'); }).catch(function (e) { K.aviso(e.message, true); }); }); })));
    }
    K.api('agendagoogle.situacao').then(mostrar).catch(function () { /* aviso opcional: a agenda funciona sem ele */ });
    return lugar;
  }, 'agendagoogle');
  K.modulo({ nome: 'agendagoogle', tabelas: { AGENDA_GOOGLE: 'Google Agenda' }, telas: [] });
})();
;
/* agendagoogle_semrede.js */
/* agendagoogle_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('agendagoogle', function (h) {
    return [['agendagoogle.situacao']];
  });
})();
;
/* financeiro.js */
/* financeiro.js — caixa e bancos, contas a receber e contas a pagar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { ABERTO: ['Em aberto', ''], PARCIAL: ['Pago em parte', 'alerta'], ATRASADO: ['Atrasado', 'erro'], PAGO: ['Pago', 'certo'], CANCELADO: ['Cancelado', ''] };
  var TIPO_CONTA = [{ valor: 'CAIXA', rotulo: 'Caixa' }, { valor: 'BANCO', rotulo: 'Banco' }, { valor: 'CARTAO', rotulo: 'Maquininha ou cartão' }];
  function pode() { return K.pode('financeiro', 'EDITAR'); }
  function admin() { return K.pode('financeiro', 'TUDO'); }
  function etiqueta(s) { return K.etiqueta(SIT[s][0], SIT[s][1]); }
  function parcela(t) { return t.parcelas > 1 ? ' (' + t.parcela + '/' + t.parcelas + ')' : ''; }
  function mes(n) { var h = K.hoje(), a = new Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1 + n, 1)), b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)); return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)]; }
  function valor(v) { return el('span', { class: v < 0 ? 'estorno' : null }, v < 0 ? '\u2212' + dinheiro(-v) : dinheiro(v)); }
  /** Abre um formulário que depende das contas e categorias atuais. */
  function comOpcoes(fn) { return function (ev) { var b = ev && ev.currentTarget || el('button'); K.ocupar(b, function () { return K.api('financeiro.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function contas(o) { return o.contas.filter(function (c) { return c.ativo; }).map(function (c) { return { valor: c.id, rotulo: c.nome }; }); }
  function categorias(o, tipo) { return o.categorias.filter(function (c) { return c.ativo && c.tipo === tipo; }).map(function (c) { return c.nome; }); }
  function periodo(id, inicial, aoMudar) {
    var de = el('input', { type: 'date', class: 'entrada', id: id + '-de', value: inicial[0], onchange: mudou }), ate = el('input', { type: 'date', class: 'entrada', id: id + '-ate', value: inicial[1], onchange: mudou });
    function mudou() { if (de.value && ate.value) aoMudar(); }
    return { elemento: el('div', { class: 'periodo' }, el('div', {}, el('label', { for: id + '-de' }, 'De'), de), el('div', {}, el('label', { for: id + '-ate' }, 'Até'), ate)), ler: function () { return { de: de.value, ate: ate.value }; } };
  }

  /* ---------- Contas a receber e a pagar ---------- */
  function telaTitulos(tipo) {
    var receber = tipo === 'RECEBER', VISOES = [['ABERTOS', 'Em aberto'], ['PAGOS', receber ? 'Recebidas' : 'Pagas'], ['CANCELADOS', 'Canceladas']];
    return function (area) {
      var visao = 'ABERTOS', visita = area.dataset.visita, pedido = 0, lugar = el('div'), p = periodo('tit', mes(0), ver);
      var abas = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, VISOES.map(function (v) { return el('button', { type: 'button', 'aria-pressed': String(v[0] === visao), onclick: function (ev) { visao = v[0]; abas.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); ver(); } }, v[1]); }));
      var nova = comOpcoes(function (o) { editar(o, null, ver); });
      area.append(K.topo(receber ? 'Contas a receber' : 'Contas a pagar', '', pode() ? K.botao(receber ? 'Nova conta a receber' : 'Nova conta a pagar', nova, 'principal') : null), abas, p.elemento, lugar);
      function ver() {
        p.elemento.hidden = visao === 'ABERTOS'; lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++pedido);
        K.carregar(lugar, function () { return K.api('financeiro.titulos', Object.assign({ tipo: tipo, visao: visao }, p.ler())); }, function (r) {
          return el('div', {}, r.itens.length ? el('p', { class: 'total' }, dinheiro(r.total), r.atrasado ? el('small', { class: 'estorno' }, dinheiro(r.atrasado) + ' em atraso') : null) : null,
            r.outros ? el('p', { class: 'recado neutro' }, 'Há mais ' + dinheiro(r.outros.total) + ' de atendimentos e pacotes a receber em ', el('a', { href: '#/pagamentos' }, 'Pagamentos'), '.') : null,
            K.lista({ itens: r.itens, nome: ['conta', 'contas'], buscar: true, aoAbrir: function (t) { abrir(t, ver); }, vazio: { titulo: visao === 'ABERTOS' ? 'Nenhuma conta em aberto' : 'Nada no período', texto: visao === 'ABERTOS' ? (receber ? 'O que os clientes devem aparece aqui.' : 'O que a empresa tem a pagar aparece aqui.') : 'Escolha outras datas.' }, colunas: [
              { rotulo: 'Descrição', valor: function (t) { return t.descricao + parcela(t); } }, { rotulo: receber ? 'De quem' : 'Para quem', valor: function (t) { return t.pessoaNome; } }, { rotulo: visao === 'PAGOS' ? 'Pago em' : 'Vencimento', curto: true, valor: function (t) { return data(visao === 'PAGOS' ? t.ultimoPagamento : t.vencimento); } },
              { rotulo: 'Valor', numero: true, valor: function (t) { return dinheiro(visao === 'ABERTOS' ? t.saldo : t.valor); } }, { rotulo: 'Situação', valor: function (t) { return etiqueta(t.situacao); } }] }));
        });
      }
      ver();

      function editar(o, t, feito) {
        var origem = t && t.origemId;
        K.editar({ titulo: t ? 'Alterar conta' : receber ? 'Nova conta a receber' : 'Nova conta a pagar', rota: 'financeiro.tituloSalvar', acao: 'Salvar conta', feito: 'Conta salva.', aoSalvar: function (r) { feito(r[0]); }, valores: t || { repetir: 'NAO', vezes: 2, vencimento: K.hoje() }, preparar: function (d) {
          d.tipo = tipo; if (t) d.id = t.id; if (origem) { d.descricao = t.descricao; d.valor = t.valor; } return d;
        }, campos: (origem ? [] : [{ nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, limite: 160 }, { nome: 'pessoaId', livre: 'pessoaNome', rotulo: receber ? 'De quem' : 'Para quem', tipo: 'busca', itens: o.pessoas }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }]).concat([
          { nome: 'vencimento', rotulo: 'Vencimento', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'categoria', rotulo: 'Categoria', limite: 60, sugestoes: categorias(o, receber ? 'RECEITA' : 'DESPESA'), ajuda: 'Escolha na lista ou escreva uma nova.' }], t ? [] : [
          { nome: 'repetir', rotulo: 'Repetição', meia: true, obrigatorio: true, opcoes: [{ valor: 'NAO', rotulo: 'Uma vez só' }, { valor: 'PARCELAR', rotulo: 'Parcelar este valor' }, { valor: 'MENSAL', rotulo: 'Repetir todo mês' }] }, { nome: 'vezes', rotulo: 'Quantas vezes', tipo: 'inteiro', meia: true, obrigatorio: true, quando: function (d) { return d.repetir !== 'NAO'; } }],
          [{ nome: 'observacao', rotulo: 'Observação', limite: 500 }]) });
      }

      function abrir(t, aoMudar) {
        K.detalhe(t.descricao + parcela(t), function () { return K.api('financeiro.titulo', { id: t.id }); }, function (r, j) {
          var b = [];
          function mudou(n) { j.mostrar(n); aoMudar(); }
          if (pode() && r.saldo) b.push(K.botao(receber ? 'Registrar recebimento' : 'Registrar pagamento', comOpcoes(function (o) { baixar(o, r, mudou); }), 'principal'));
          if (receber && r.saldo) b.push(K.botao('Cobrar', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('financeiro.cobrar', { id: r.id }).then(function (c) { cobrar(r, c, mudou); }).catch(function (e) { K.aviso(e.message, true); }); }); }));
          if (pode() && !r.cancelado) b.push(K.botao('Alterar', comOpcoes(function (o) { editar(o, r, mudou); })));
          if (admin() && !r.cancelado && !r.pago && !r.origemId) b.push(K.botao('Cancelar conta', function () {
            K.pedirMotivo({ titulo: 'Cancelar a conta?', texto: 'Ela sai das contas em aberto e fica em Canceladas.', rota: 'financeiro.cancelar', dados: { id: r.id }, acao: 'Cancelar conta', campos: r.seguintes ? [{ nome: 'seguintes', rotulo: 'Cancelar também as próximas (' + r.seguintes + ')', tipo: 'booleano' }] : [], feito: function () { j.fechar(); aoMudar(); K.aviso('Conta cancelada.'); } });
          }, 'perigo'));
          return [K.fichas([[receber ? 'De quem' : 'Para quem', r.pessoaNome], ['Vencimento', data(r.vencimento)], ['Valor', dinheiro(r.valor)], r.pago ? [receber ? 'Recebido' : 'Pago', dinheiro(r.pago)] : null, r.saldo ? ['Falta', el('strong', {}, dinheiro(r.saldo))] : null, ['Situação', etiqueta(r.situacao)], ['Categoria', r.categoria], ['Origem', r.origemId], ['Última cobrança', r.saldo ? data(r.cobradoEm) : ''], ['Observação', r.observacao], ['Motivo', r.motivo]]),
            b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null,
            r.lancamentos.length ? el('ul', { class: 'pagos' }, r.lancamentos.map(function (l) {
              return el('li', {}, el('span', {}, (l.estorno ? 'Estorno de ' : '') + dinheiro(l.valor), el('small', {}, data(l.data) + ', ' + K.nomeForma(l.forma) + ', ' + l.conta + (l.juros ? '. Juros: ' + dinheiro(l.juros) : '') + (l.desconto ? '. Desconto: ' + dinheiro(l.desconto) : '')),
                l.anexos.map(function (a) { return K.botao('Ver ' + a.nome, function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('financeiro.anexo', { id: a.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }, 'liso'); })),
                pode() && !l.estorno && !l.estornado ? K.botao('Anexar comprovante', function () { anexar(l, mudou); }, 'liso') : null,
                admin() && !l.estorno && !l.estornado ? K.botao('Estornar', function () { estornar(l.id, function () { K.api('financeiro.titulo', { id: r.id }).then(mudou); }); }, 'liso') : null);
            })) : null];
        });
      }

      function cobrar(t, c, feito) {
        var texto = el('textarea', { class: 'entrada', id: 'cobranca-texto', rows: 9, value: c.texto }), envio = c.whatsapp ? el('a', { class: 'botao principal', target: '_blank', rel: 'noopener', onclick: function () { envio.href = K.whatsapp(c.whatsapp, texto.value); } }, 'Abrir no WhatsApp') : null;
        if (envio) envio.href = K.whatsapp(c.whatsapp, c.texto);
        var j = K.janela('Cobrar ' + (t.pessoaNome || t.descricao), [c.cobradoEm ? el('p', { class: 'recado neutro' }, 'Já cobrado em ' + data(c.cobradoEm) + '.') : null, el('div', { class: 'campo' }, el('label', { for: 'cobranca-texto' }, 'Mensagem'), texto),
          c.pix ? el('div', { class: 'cobranca-pix' }, el('div', { class: 'codigo-qr' }, K.qr(c.pix, 'QR Code do Pix')), el('div', { class: 'pilha' }, el('p', {}, 'O cliente também pode pagar por este QR Code. O pagamento não é percebido pelo sistema: registre o recebimento quando o dinheiro entrar.'), K.botao('Copiar o código Pix', function () { K.copiar(c.pix); }))) : el('p', { class: 'ajuda' }, 'Preencha a chave Pix em Configurações para a mensagem levar o código copia e cola.'),
          el('div', { class: 'acoes' }, K.botao('Copiar a mensagem', function () { K.copiar(texto.value); }), pode() ? K.botao('Marcar como cobrado', K.executar('financeiro.cobrado', { id: t.id }, function (n) { j.fechar(); feito(n); K.aviso('Cobrança anotada.'); })) : null, envio)]);
      }
      function anexar(l, feito) {
        K.editar({ titulo: 'Anexar comprovante', rota: 'financeiro.anexar', acao: 'Anexar', feito: 'Comprovante anexado.', aoSalvar: feito, campos: [K.campoArquivo({ nome: 'arquivo', rotulo: 'Arquivo', obrigatorio: true })], preparar: function (d) { return K.lerArquivo(d.arquivo).then(function (a) { a.id = l.id; return a; }); } });
      }

      function baixar(o, t, feito) {
        K.editar({ titulo: receber ? 'Registrar recebimento' : 'Registrar pagamento', antes: el('p', { class: 'vago' }, t.descricao + parcela(t) + '. Falta ' + dinheiro(t.saldo) + '.'), rota: 'financeiro.baixar', acao: 'Registrar', feito: receber ? 'Recebimento registrado.' : 'Pagamento registrado.', aoSalvar: feito, valores: { valor: t.saldo.toFixed(2), data: K.hoje() }, preparar: function (d) { d.id = t.id; return d; }, campos: [
          { nome: 'valor', rotulo: receber ? 'Valor recebido' : 'Valor pago', tipo: 'numero', meia: true, obrigatorio: true, ajuda: 'Pode ser só uma parte.' }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS },
          { nome: 'contaId', rotulo: 'Conta', meia: true, opcoes: contas(o), ajuda: 'Em branco: a conta que recebe esta forma.' }, { nome: 'juros', rotulo: 'Juros e multa', tipo: 'numero', meia: true, ajuda: 'Já dentro do valor.' }, { nome: 'desconto', rotulo: 'Desconto', tipo: 'numero', meia: true }] });
      }
    };
  }
  function estornar(id, feito) {
    K.pedirMotivo({ titulo: 'Estornar o lançamento?', texto: 'O lançamento continua no histórico e o contrário dele é registrado hoje.', rota: 'financeiro.estornar', dados: { id: id }, acao: 'Estornar', feito: function () { K.aviso('Estorno registrado.'); feito(); } });
  }

  /* ---------- Caixa e bancos ---------- */
  function telaCaixa(area) {
    var resumo = el('div', { 'data-visita': area.dataset.visita });
    area.append(K.topo('Caixa e bancos', '', pode() ? el('div', { class: 'acoes' }, K.botao('Lançar entrada', lancar('ENTRADA')), K.botao('Lançar saída', lancar('SAIDA')), K.botao('Transferir', transferir)) : null), resumo);
    function tudo() {
      resumo.replaceChildren();
      K.carregar(resumo, function () { return K.api('financeiro.resumo'); }, function (r) {
        return el('div', { class: 'relatorios-caixa' }, el('section', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, el('div', {}, el('dt', {}, 'Saldo total'), el('dd', {}, valor(r.saldo))), r.contas.map(function (c) { return el('div', {}, el('dt', {}, c.nome), el('dd', {}, valor(c.saldo))); })),
          el('div', { class: 'acoes', style: 'justify-content:flex-start' }, r.contas.map(function (c) { return K.botao('Extrato: ' + c.nome, function () { extrato(c); }, 'liso'); }), admin() ? K.botao('Contas e categorias', comOpcoes(cadastros), 'liso') : null)),
          el('section', { class: 'pilha' }, el('h2', {}, 'O que vem pela frente'), K.lista({ itens: r.faixas, nome: ['período', 'períodos'], colunas: [{ rotulo: 'Quando', valor: function (f) { return f.rotulo; } }, { rotulo: 'A receber', numero: true, valor: function (f) { return f.receber ? dinheiro(f.receber) : ''; } }, { rotulo: 'A pagar', numero: true, valor: function (f) { return f.pagar ? dinheiro(f.pagar) : ''; } }, { rotulo: 'Saldo previsto', numero: true, valor: function (f) { return valor(f.previsto); } }] })));
      });
    }
    tudo();
    function lancar(tipo) {
      return comOpcoes(function (o) {
        K.editar({ titulo: tipo === 'ENTRADA' ? 'Lançar entrada' : 'Lançar saída', antes: el('p', { class: 'vago' }, 'Para o que já foi ' + (tipo === 'ENTRADA' ? 'recebido' : 'pago') + '. O que ainda vai vencer entra em ' + (tipo === 'ENTRADA' ? 'Contas a receber.' : 'Contas a pagar.')), rota: 'financeiro.lancar', acao: 'Lançar', feito: 'Lançamento feito.', aoSalvar: tudo, valores: { data: K.hoje() }, preparar: function (d) { d.tipo = tipo; return d; }, campos: [
          { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, limite: 160 }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS }, { nome: 'contaId', rotulo: 'Conta', meia: true, opcoes: contas(o), ajuda: 'Em branco: a conta que recebe esta forma.' },
          { nome: 'categoria', rotulo: 'Categoria', limite: 60, sugestoes: categorias(o, tipo === 'ENTRADA' ? 'RECEITA' : 'DESPESA') }, { nome: 'pessoaId', livre: 'pessoaNome', rotulo: tipo === 'ENTRADA' ? 'De quem' : 'Para quem', tipo: 'busca', itens: o.pessoas }] });
      });
    }
    function transferir(ev) {
      comOpcoes(function (o) {
        if (contas(o).length < 2) return K.aviso('Cadastre outra conta antes, em Contas e categorias.', true);
        K.editar({ titulo: 'Transferir entre contas', rota: 'financeiro.transferir', acao: 'Transferir', feito: 'Transferência registrada.', aoSalvar: tudo, valores: { data: K.hoje() }, campos: [{ nome: 'de', rotulo: 'De', meia: true, obrigatorio: true, opcoes: contas(o) }, { nome: 'para', rotulo: 'Para', meia: true, obrigatorio: true, opcoes: contas(o) }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }] });
      })(ev);
    }
    function extrato(c) {
      var lugar = el('div'), n = 0, p = periodo('ext', mes(0), ver);
      K.janela('Extrato: ' + c.nome, [p.elemento, lugar], { larga: true }); ver();
      function ver() {
        lugar.replaceChildren(); lugar.dataset.visita = String(++n);
        K.carregar(lugar, function () { return K.api('financeiro.extrato', Object.assign({ contaId: c.id }, p.ler())); }, function (r) {
          return el('div', { class: 'pilha' }, K.fichas([['Saldo anterior', valor(r.anterior)], ['Saldo no fim', el('strong', {}, valor(r.saldo))]]), K.lista({ itens: r.itens, nome: ['lançamento', 'lançamentos'], vazio: { titulo: 'Nenhum lançamento no período', texto: 'Escolha outras datas.' }, colunas: [
            { rotulo: 'Data', curto: true, valor: function (l) { return data(l.data); } }, { rotulo: 'Descrição', valor: function (l) { return el('span', {}, l.descricao, l.pessoaNome ? el('span', { class: 'vago' }, ' ' + l.pessoaNome) : null); } }, { rotulo: 'Valor', numero: true, valor: function (l) { return valor(l.valor); } }, { rotulo: 'Saldo', numero: true, valor: function (l) { return valor(l.saldo); } }].concat(admin() ? [
              { rotulo: 'Ação', valor: function (l) { return l.podeEstornar ? K.botao('Estornar', function () { estornar(l.id, function () { ver(); tudo(); }); }, 'liso') : ''; } }] : []) }));
        });
      }
    }
    function cadastros(o) {
      var j = K.janela('Contas e categorias', [el('h3', {}, 'Contas'), linhas(o.contas, conta, 'Nova conta'), el('h3', {}, 'Categorias'), linhas(o.categorias, categoria, 'Nova categoria')]);
      function linhas(l, fn, novo) { return el('div', {}, el('ul', { class: 'pagos' }, l.map(function (x) { return el('li', {}, el('span', {}, x.nome, el('small', {}, x.tipo === 'RECEITA' ? 'Entrada' : x.tipo === 'DESPESA' ? 'Saída' : (x.formas || []).map(K.nomeForma).join(', '))), x.ativo ? null : K.etiqueta('Desativada'), K.botao('Alterar', function () { fn(x); }, 'liso')); })), K.botao(novo, function () { fn(); }, 'liso')); }
      function salvo() { j.fechar(); tudo(); comOpcoes(cadastros)(); }
      function conta(c) { K.editar({ titulo: c ? c.nome : 'Nova conta', rota: 'financeiro.contaSalvar', acao: 'Salvar conta', feito: 'Conta salva.', aoSalvar: salvo, valores: c || { tipo: 'BANCO', saldoInicial: '0', ativo: true }, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 60 }, { nome: 'tipo', rotulo: 'Tipo', meia: true, obrigatorio: true, opcoes: TIPO_CONTA }, { nome: 'saldoInicial', rotulo: 'Saldo inicial', tipo: 'numero', meia: true, ajuda: 'O que havia na conta quando começou a usar o sistema.' }, { nome: 'formas', rotulo: 'Recebe e paga por', tipo: 'marcas', opcoes: K.FORMAS, ajuda: 'Cada forma cai em uma conta só.' }, { nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }] }); }
      function categoria(c) { K.editar({ titulo: c ? c.nome : 'Nova categoria', rota: 'financeiro.categoriaSalvar', acao: 'Salvar categoria', feito: 'Categoria salva.', aoSalvar: salvo, valores: c || { ativo: true }, preparar: function (d) { if (c) { d.id = c.id; d.tipo = c.tipo; } return d; }, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 60 }].concat(c ? [] : [{ nome: 'tipo', rotulo: 'Tipo', obrigatorio: true, opcoes: [{ valor: 'RECEITA', rotulo: 'Entrada' }, { valor: 'DESPESA', rotulo: 'Saída' }] }], [{ nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }]) }); }
    }
  }
  K.modulo({ nome: 'financeiro', tabelas: { FIN_CONTAS: 'Contas', FIN_CATEGORIAS: 'Categorias', TITULOS: 'Contas a pagar e receber', FIN_LANCAMENTOS: 'Lançamentos' }, telas: [
    { rota: 'financeiro', grupo: 'Financeiro', titulo: 'Caixa e bancos', icone: 'dinheiro', mostrar: telaCaixa }, { rota: 'receber', grupo: 'Financeiro', titulo: 'A receber', icone: 'entra', mostrar: telaTitulos('RECEBER') }, { rota: 'pagar', grupo: 'Financeiro', titulo: 'A pagar', icone: 'sai', mostrar: telaTitulos('PAGAR') }] });
})();
;
/* financeiro_emprestimos.js */
/* financeiro_emprestimos.js — dinheiro emprestado pela empresa: quem está com ele e quanto falta voltar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { ABERTO: ['Em aberto', ''], ATRASADO: ['Atrasado', 'erro'], DEVOLVIDO: ['Devolvido', 'certo'], PERDIDO: ['Perdido', 'alerta'], CANCELADO: ['Cancelado', ''] };
  function etiqueta(e) { return K.etiqueta(SIT[e.situacao][0], SIT[e.situacao][1]); }
  function comOpcoes(fn) { return function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('financeiro.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function contas(o) { return o.contas.filter(function (c) { return c.ativo; }).map(function (c) { return { valor: c.id, rotulo: c.nome }; }); }

  function tela(area) {
    var pode = K.pode('financeiro', 'EDITAR'), novo = comOpcoes(emprestar);
    area.append(K.topo('Empréstimos', 'Dinheiro que a empresa emprestou. Conta como despesa até voltar.', pode ? K.botao('Emprestar', novo, 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('financeiro.emprestimos'); }, ordenar: function (a, b) { return a.data + a.id < b.data + b.id ? 1 : -1; }, lista: { nome: ['empréstimo', 'empréstimos'], buscar: true, aoAbrir: abrir,
      vazio: { titulo: 'Nenhum empréstimo', texto: 'Registre aqui o dinheiro que a empresa emprestar, para saber quem deve e quanto falta.', acao: pode ? { texto: 'Emprestar', fn: novo } : null }, colunas: [
        { rotulo: 'Para quem', valor: function (e) { return e.pessoaNome; } }, { rotulo: 'Data', curto: true, valor: function (e) { return data(e.data); } }, { rotulo: 'Emprestado', numero: true, valor: function (e) { return dinheiro(e.valor); } }, { rotulo: 'Devolvido', numero: true, valor: function (e) { return e.devolvido ? dinheiro(e.devolvido) : ''; } },
        { rotulo: 'Falta', numero: true, valor: function (e) { return e.falta ? dinheiro(e.falta) : ''; } }, { rotulo: 'Próxima devolução', curto: true, valor: function (e) { return data(e.proximo); } }, { rotulo: 'Situação', valor: etiqueta }] } });

    function emprestar(o) {
      K.editar({ titulo: 'Emprestar', rota: 'financeiro.emprestar', acao: 'Registrar empréstimo', feito: 'Empréstimo registrado.', aoSalvar: tabela.trocar, valores: { data: K.hoje(), parcelas: 1 }, antes: K.ativo('equipe') ? el('p', { class: 'vago' }, 'Adiantamento de salário para a equipe é lançado em Equipe, como vale.') : null, campos: [
        { nome: 'pessoaId', livre: 'pessoaNome', rotulo: 'Para quem', tipo: 'busca', itens: o.pessoas, obrigatorio: true }, { nome: 'valor', rotulo: 'Valor emprestado', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'devolver', rotulo: 'Total a devolver', tipo: 'numero', meia: true, ajuda: 'Só se houver juros. Em branco: o mesmo valor.' },
        { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS }, { nome: 'parcelas', rotulo: 'Em quantas vezes devolve', tipo: 'inteiro', meia: true, obrigatorio: true }, { nome: 'primeiro', rotulo: 'Primeira devolução', tipo: 'data', meia: true, obrigatorio: true },
        { nome: 'contaId', rotulo: 'Saiu da conta', opcoes: contas(o), ajuda: 'Em branco: a conta que paga por esta forma.' }, { nome: 'observacao', rotulo: 'Observação', limite: 500 }] });
    }
    function abrir(e) {
      var corpo = el('div', { class: 'pilha', tabindex: '-1' }, conteudo(e, function mudou(n) { corpo.replaceChildren.apply(corpo, conteudo(n, mudou).filter(Boolean)); corpo.focus(); tabela.trocar(n); }));
      K.janela('Empréstimo para ' + e.pessoaNome, corpo);
    }
    function conteudo(e, mudou) {
      var b = [];
      function encerrar(como, titulo, texto, acao) { return K.botao(acao, function () { K.pedirMotivo({ titulo: titulo, texto: texto, rota: 'financeiro.emprestimoEncerrar', dados: { id: e.id, como: como }, acao: acao, feito: function (n) { mudou(n); K.aviso('Empréstimo encerrado.'); } }); }, 'perigo'); }
      if (pode && e.falta) b.push(K.botao('Registrar devolução', comOpcoes(function (o) {
        K.editar({ titulo: 'Registrar devolução', rota: 'financeiro.emprestimoDevolver', acao: 'Registrar', feito: 'Devolução registrada.', aoSalvar: mudou, valores: { valor: e.falta, data: K.hoje() }, preparar: function (d) { d.id = e.id; return d; }, campos: [{ nome: 'valor', rotulo: 'Valor devolvido', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS }, { nome: 'contaId', rotulo: 'Conta', meia: true, opcoes: contas(o) }] });
      }), 'principal'));
      if (K.pode('financeiro', 'TUDO') && e.falta) {
        b.push(encerrar('PERDIDO', 'Dar como perdido?', 'O que falta sai de A receber e continua contando como despesa.', 'Dar como perdido'));
        if (!e.devolvido) b.push(encerrar('CANCELADO', 'Cancelar o empréstimo?', 'Use só se foi lançado por engano. O valor volta para a conta de onde saiu.', 'Cancelar empréstimo'));
      }
      return [K.fichas([['Situação', etiqueta(e)], ['Data', data(e.data)], ['Emprestado', dinheiro(e.valor)], ['A devolver', e.devolver !== e.valor ? dinheiro(e.devolver) : ''], ['Devolvido', dinheiro(e.devolvido)], ['Falta', e.falta ? el('strong', {}, dinheiro(e.falta)) : ''], ['Próxima devolução', data(e.proximo)], ['Parcelas', e.nParcelas > 1 ? String(e.nParcelas) : ''], ['Observação', e.observacao], ['Motivo', e.motivo]]),
        e.falta ? el('p', { class: 'ajuda' }, 'Para cobrar pelo WhatsApp, abra a devolução em ', el('a', { href: '#/receber' }, 'A receber'), '.') : null, b.length ? el('div', { class: 'acoes' }, b) : null];
    }
  }
  K.modulo({ nome: 'financeiro', tabelas: { EMPRESTIMOS: 'Empréstimos' }, telas: [{ rota: 'emprestimos', grupo: 'Financeiro', titulo: 'Empréstimos', icone: 'emprestimo', mostrar: tela }] });
})();
;
/* financeiro_semrede.js */
/* financeiro_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('financeiro', function (h) {
    return [['financeiro.opcoes'], ['financeiro.resumo'], ['financeiro.emprestimos'], ['financeiro.resultado', h.mes(0)], ['financeiro.resultado', h.mes(-1)]].concat(['RECEBER', 'PAGAR'].reduce(function (r, t) {
      return r.concat(['ABERTOS', 'PAGOS', 'CANCELADOS'].map(function (v) { return ['financeiro.titulos', Object.assign({ tipo: t, visao: v }, h.mes(0))]; }));
    }, []));
  }, function (h, ler) {
    return ler('financeiro.opcoes').contas.map(function (c) { return ['financeiro.extrato', Object.assign({ contaId: c.id }, h.mes(0))]; }).concat(['RECEBER', 'PAGAR'].reduce(function (r, t) {
      return r.concat(ler('financeiro.titulos', Object.assign({ tipo: t, visao: 'ABERTOS' }, h.mes(0))).itens.slice(0, 100).map(function (x) { return ['financeiro.titulo', { id: x.id }]; }));
    }, []));
  });
})();
;
/* resultado.js */
/* resultado.js — resultado do período, com estoque e financeiro casados. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  function valor(v) { return el('span', { class: v < 0 ? 'estorno' : null }, v < 0 ? '\u2212' + dinheiro(-v) : dinheiro(v)); }
  function linha(nome, v, ajuda, forte) { return el('li', { class: forte ? 'soma' : null }, el('span', {}, nome, ajuda ? el('small', {}, ajuda) : null), valor(v)); }
  function grupo(nome, v, partes, sinal) { // total com os componentes por baixo
    return partes.length > 1 || partes.length && partes[0].nome !== nome ? el('li', { class: 'com-partes' }, el('details', {}, el('summary', {}, el('span', {}, nome), valor(v)), el('ul', { class: 'pagos' }, partes.map(function (p) { return linha(p.nome, sinal * p.valor); })))) : linha(nome, v);
  }
  function tela(area) {
    var h = K.hoje(), n = 0, visita = area.dataset.visita, lugar = el('div'), de = el('input', { type: 'date', class: 'entrada', id: 'res-de' }), ate = el('input', { type: 'date', class: 'entrada', id: 'res-ate' });
    function mes(x) { var a = new Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1 + x, 1)), b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)); de.value = a.toISOString().slice(0, 10); ate.value = b.toISOString().slice(0, 10); ver(); }
    de.onchange = ate.onchange = ver;
    area.append(K.topo('Resultado', 'O que a empresa ganhou no período, com o estoque e o financeiro juntos.'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'res-de' }, 'De'), de), el('div', {}, el('label', { for: 'res-ate' }, 'Até'), ate), el('div', { class: 'acoes periodo-atalhos' }, K.botao('Este mês', function () { mes(0); }), K.botao('Mês passado', function () { mes(-1); }))), lugar); mes(0);
    function ver() {
      if (!de.value || !ate.value) return; lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('financeiro.resultado', { de: de.value, ate: ate.value }); }, montar);
    }
  }
  function montar(r) {
    var e = r.estoque, o = r.onde;
    function quadro(t, ajuda, filhos) { return el('section', { class: 'quadro painel pilha' }, el('div', {}, el('h2', {}, t), ajuda ? el('p', { class: 'ajuda' }, ajuda) : null), filhos); }
    function se(nome, v, ajuda) { return v ? linha(nome, v, ajuda) : null; }
    var conta = quadro('Resultado do período', '', el('ul', { class: 'pagos resultado' }, grupo('Vendas e outras receitas', r.totalReceitas, r.receitas, 1), r.temEstoque ? linha('Custo do que foi vendido', -r.custoVendido) : null, r.temEstoque ? linha('Sobrou das vendas', r.bruto, r.totalReceitas > 0 ? K.numero(Math.round(r.bruto / r.totalReceitas * 1000) / 10) + '% do que entrou em vendas e receitas' : '', true) : null,
      r.ajustes.map(function (a) { return linha(a.nome, a.valor); }), grupo('Despesas', -r.totalDespesas, r.despesas, -1), linha('Resultado', r.resultado, '', true)));
    var onde = quadro('Onde ele está', 'O resultado tem de aparecer em algum destes lugares.', [el('ul', { class: 'pagos resultado' }, linha('Caixa e bancos', o.caixa, 'Entradas menos saídas'), linha('A receber', o.receber, o.receber < 0 ? 'Recebeu contas de antes, ou adiantado' : 'Vendeu e ainda não recebeu'), linha('A pagar', o.pagar, o.pagar > 0 ? 'Pagou mais contas do que fez' : 'Comprou ou gastou e ainda não pagou'), r.temEstoque ? linha('Mercadoria no estoque', o.estoque, o.estoque < 0 ? 'O estoque diminuiu' : 'O estoque aumentou') : null, linha('Soma', Math.round((r.resultado - r.diferenca) * 100) / 100, '', true)),
      r.bate ? el('p', { class: 'recado certo' }, 'Estoque e financeiro batem.') : el('p', { class: 'recado erro' }, 'Diferença de ' + dinheiro(Math.abs(r.diferenca)) + ' entre as duas contas. Avise quem cuida do sistema.'), r.aEntregar ? el('p', { class: 'ajuda' }, 'Fora desta conta: ' + dinheiro(r.aEntregar) + ' de orçamentos e reservas cobrados e ainda não entregues. Entram no dia da entrega, junto com o custo.') : null]);
    var est = e ? quadro('Estoque, pelo custo', 'Como o valor da mercadoria mudou no período.', el('ul', { class: 'pagos resultado' }, linha('Antes do período', e.antes), se('Saldo inicial de itens', e.inicial, 'Mercadoria que a empresa já tinha'), se('Compras', e.compras), se('Vendido ou usado em serviço', e.vendido), se('Quebras e perdas', e.perdas), se('Inventário e contagens', e.inventario), se('Uso interno', e.usoInterno), se('Lançado à mão', e.avulso), linha('No fim do período', e.fim, '', true),
      e.ajusteCusto ? [linha('Diferença de custo', e.ajusteCusto, 'O custo de itens mudou no cadastro, ou são centavos de arredondamento'), linha('Estoque hoje, pelo cadastro', e.cadastro, '', true)] : null)) : null;
    var pend = r.temEstoque ? quadro('Para conferir', r.pendencias.length ? 'Lançamentos em que o estoque e o financeiro contam histórias diferentes.' : '', r.pendencias.length ? r.pendencias.map(function (p) {
      return el('details', { class: 'pendencia' }, el('summary', {}, el('span', {}, p.titulo), el('strong', {}, String(p.total))), el('p', { class: 'ajuda' }, p.ajuda), el('ul', {}, p.itens.map(function (i) { return el('li', {}, i); }), p.total > p.itens.length ? el('li', {}, 'e mais ' + (p.total - p.itens.length)) : null), !K.pode(p.rota, 'VER') ? null : el('a', { class: 'botao liso', href: '#/' + p.rota }, 'Abrir'));
    }) : el('p', {}, 'Nada pendente no período.')) : null;
    return el('div', { class: 'pilha' }, el('div', { class: 'resultado-lados' }, conta, onde, est, pend), el('p', { class: 'vago' }, 'Venda conta no dia da venda; orçamento, no dia da entrega; conta avulsa, no vencimento; atendimento e pacote, quando são recebidos. Compra de mercadoria só vira custo quando é vendida, perdida ou usada. É um relatório de gestão e não substitui o contador.'));
  }
  K.modulo({ nome: 'financeiro', telas: [{ rota: 'resultado', grupo: 'Financeiro', titulo: 'Resultado', icone: 'resultado', mostrar: tela }] });
})();
;
/* contratos.js */
/* contratos.js — mensalidades e outras cobranças que se repetem. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { ATIVO: ['Ativa', 'certo'], SUSPENSO: ['Suspensa', 'alerta'], ENCERRADO: ['Encerrada', ''] }, CADA = [[1, 'Todo mês'], [2, 'A cada 2 meses'], [3, 'A cada 3 meses'], [6, 'A cada 6 meses'], [12, 'Uma vez por ano']];
  function cada(n) { return CADA.find(function (c) { return c[0] === n; })[1]; }
  function etiqueta(c) { return el('span', { class: 'etiquetas' }, c.isento && c.situacao === 'ATIVO' ? K.etiqueta('Isenta até ' + data(c.isentoAte), 'alerta') : K.etiqueta(SIT[c.situacao][0], SIT[c.situacao][1]), c.atrasadas ? K.etiqueta(c.atrasadas === 1 ? '1 atrasada' : c.atrasadas + ' atrasadas', 'erro') : null); }

  function tela(area) {
    var pode = K.pode('contratos', 'EDITAR'), admin = K.pode('contratos', 'TUDO'), itens = [], lugar = el('div');
    area.append(K.topo(K.termo('Mensalidades'), 'As contas são criadas sozinhas, alguns dias antes de vencer, e aparecem em A receber.', pode ? el('div', { class: 'acoes' }, admin ? K.botao('Reajustar', reajustar) : null, K.botao('Gerar agora', function (ev) { K.ocupar(ev.currentTarget, function () { return gerar({}).then(function (r) { itens = r.itens; desenhar(); K.aviso(r.gerados ? r.gerados + (r.gerados === 1 ? ' conta criada.' : ' contas criadas.') : 'Tudo já estava em dia.'); }).catch(function (e) { K.aviso(e.message, true); }); }); }), K.botao('Nova mensalidade', nova, 'principal')) : null));
    var gerar = K.gravador('contratos.gerar'), atualizar = K.carregar(area, function () { return K.api('contratos.listar'); }, function (r) { itens = r; desenhar(); return lugar; });
    function desenhar() {
      var mes = itens.reduce(function (s, c) { return c.situacao === 'ATIVO' && !c.isento ? s + c.valor / c.meses : s; }, 0);
      lugar.replaceChildren(el('div', {}, mes ? el('p', { class: 'total' }, dinheiro(mes), el('small', {}, 'por mês, somando as ativas')) : null, K.lista({ itens: itens, nome: ['mensalidade', 'mensalidades'], buscar: true, aoAbrir: abrir, vazio: { titulo: 'Nenhuma mensalidade', texto: 'Cadastre o valor, o dia e o cliente. O resto acontece sozinho.', acao: pode ? { texto: 'Nova mensalidade', fn: nova } : null }, colunas: [
        { rotulo: 'Cliente', valor: function (c) { return c.clienteNome; } }, { rotulo: 'Descrição', valor: function (c) { return c.descricao; } }, { rotulo: 'Valor', numero: true, valor: function (c) { return dinheiro(c.valor); } }, { rotulo: 'Próximo vencimento', curto: true, valor: function (c) { return data(c.proximo); } }, { rotulo: 'Situação', valor: etiqueta }] })));
    }
    function trocar(n) { var v = itens.find(function (c) { return c.id === n.id; }); if (v) { n.atrasadas = v.atrasadas; n.atrasado = v.atrasado; } itens = itens.filter(function (c) { return c.id !== n.id; }).concat(n).sort(function (a, b) { return a.clienteNome.localeCompare(b.clienteNome, 'pt-BR'); }); desenhar(); }

    function nova(ev) { K.ocupar(ev.currentTarget, function () { return K.api('clientes.listar').then(function (cs) { formulario(cs); }).catch(function (e) { K.aviso(e.message, true); }); }); }
    function formulario(clientes, c, feito) {
      if (!c && !clientes.length) return K.aviso('Cadastre o cliente antes, em ' + K.termo('Clientes') + '.', true);
      K.editar({ titulo: c ? 'Alterar mensalidade' : 'Nova mensalidade', rota: 'contratos.salvar', acao: 'Salvar mensalidade', feito: 'Mensalidade salva.', aoSalvar: function (n) { trocar(n); if (feito) feito(n); }, valores: c || { meses: 1, dia: 10, inicio: K.hoje(), descricao: 'Mensalidade' }, preparar: function (d) { d.meses = Number(d.meses); if (c) { d.id = c.id; d.clienteId = c.clienteId; if (c.geradoAte) d.inicio = c.inicio; } return d; },
        antes: c && c.geradoAte ? el('p', { class: 'vago' }, 'O que mudar vale para as próximas contas. As já criadas ficam como estão.') : null,
        campos: (c ? [] : [{ nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', obrigatorio: true, itens: clientes.map(function (x) { return { id: x.id, nome: x.nome, detalhe: K.formato.telefone(x.whatsapp) }; }) }]).concat([
          { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, limite: 120, ajuda: 'Aparece na conta: "Mensalidade, 01/2027".' }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'dia', rotulo: 'Dia do vencimento', tipo: 'inteiro', meia: true, obrigatorio: true },
          { nome: 'meses', rotulo: 'Repete', meia: true, obrigatorio: true, opcoes: CADA.map(function (x) { return { valor: x[0], rotulo: x[1] }; }) }], c && c.geradoAte ? [] : [{ nome: 'inicio', rotulo: 'Início', tipo: 'data', meia: true, obrigatorio: true }], [{ nome: 'fim', rotulo: 'Fim', tipo: 'data', meia: true, ajuda: 'Em branco: sem data para acabar.' }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }]) });
    }

    function abrir(c) {
      K.detalhe(c.clienteNome, function () { return Promise.resolve(c); }, function (c, j) {
        var b = []; function mudou(texto) { return function (n) { trocar(n); n = itens.find(function (x) { return x.id === n.id; }); j.mostrar(n); K.aviso(texto); }; }
        if (pode && c.situacao !== 'ENCERRADO') b.push(K.botao('Alterar', function () { formulario([], c, function (n) { j.mostrar(n); }); }));
        if (admin && c.situacao === 'ATIVO') b.push(c.isento ? K.botao('Retirar a isenção', K.executar('contratos.isentar', { id: c.id, ate: '' }, mudou('Isenção retirada.'))) : K.botao('Dar isenção', function () { K.pedirMotivo({ titulo: 'Dar isenção', texto: 'Os vencimentos até esta data não viram conta a receber.', rota: 'contratos.isentar', dados: { id: c.id }, acao: 'Dar isenção', campos: [{ nome: 'ate', rotulo: 'Isento até', tipo: 'data', obrigatorio: true }], feito: mudou('Isenção registrada.') }); }));
        if (pode && c.situacao === 'ATIVO') b.push(K.botao('Suspender', function () { K.pedirMotivo({ titulo: 'Suspender a mensalidade?', texto: 'Nenhuma conta nova é criada até ela voltar. Os meses parados não são cobrados.', rota: 'contratos.situacao', dados: { id: c.id, para: 'SUSPENSO' }, acao: 'Suspender', feito: mudou('Mensalidade suspensa.') }); }));
        if (pode && c.situacao === 'SUSPENSO') b.push(K.botao('Voltar a cobrar', K.executar('contratos.situacao', { id: c.id, para: 'ATIVO' }, mudou('Mensalidade ativa de novo.')), 'principal'));
        if (pode && c.situacao !== 'ENCERRADO') b.push(K.botao('Encerrar', function () { K.pedirMotivo({ titulo: 'Encerrar a mensalidade?', texto: 'Ela não volta. As contas já criadas continuam em A receber.', rota: 'contratos.situacao', dados: { id: c.id, para: 'ENCERRADO' }, acao: 'Encerrar', feito: mudou('Mensalidade encerrada.') }); }, 'perigo'));
        return [K.fichas([['Descrição', c.descricao], ['Valor', dinheiro(c.valor)], ['Repete', cada(c.meses) + ', dia ' + c.dia], ['Início', data(c.inicio)], ['Fim', data(c.fim)], ['Próximo vencimento', data(c.proximo)], ['Em atraso', c.atrasado ? el('strong', { class: 'estorno' }, dinheiro(c.atrasado)) : ''], ['Situação', etiqueta(c)], ['Motivo da isenção', c.isento ? c.isencaoMotivo : ''], ['Motivo', c.motivo], ['Observações', c.observacoes]]), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null];
      });
    }

    function reajustar() {
      var ativos = itens.filter(function (c) { return c.situacao === 'ATIVO'; }), aplicar = K.gravador('contratos.reajustar');
      if (!ativos.length) return K.aviso('Não há mensalidade ativa.', true);
      var j = K.janela('Reajustar', [K.formulario([{ nome: 'percentual', rotulo: 'Reajuste (%)', tipo: 'numero', obrigatorio: true }, { nome: 'ids', rotulo: 'Quais', tipo: 'marcas', opcoes: ativos.map(function (c) { return { valor: c.id, rotulo: c.clienteNome + ', ' + dinheiro(c.valor) }; }) }], { valores: { ids: ativos.map(function (c) { return c.id; }) }, acao: 'Conferir os valores', enviar: function (d) {
        return K.api('contratos.reajustar', d, 'conferir-' + Date.now()).then(function (r) {
          var c = K.janela('Conferir o reajuste', [el('div', { class: 'quadro' }, el('ul', { class: 'pagos com-margem' }, r.itens.map(function (x) { return el('li', {}, el('span', {}, x.clienteNome), el('span', {}, dinheiro(x.antes) + ' para ', el('strong', {}, dinheiro(x.depois)))); }))), el('div', { class: 'acoes' }, K.botao('Aplicar o reajuste', function (ev) { K.ocupar(ev.currentTarget, function () { return aplicar({ percentual: d.percentual, ids: d.ids, confirmar: true }).then(function () { c.fechar(); j.fechar(); K.aviso('Reajuste aplicado às próximas contas.'); atualizar(); }).catch(function (e) { K.aviso(e.message, true); }); }); }, 'principal'))]);
        });
      } })]);
    }
  }
  K.modulo({ nome: 'contratos', tabelas: { CONTRATOS: 'Mensalidades' }, acoes: { GERAR_COBRANCA: 'Gerou cobrança', ISENTAR: 'Mudou a isenção', REAJUSTAR: 'Reajustou', COBRAR: 'Cobrou', GERAR_LINK: 'Gerou o link', ACEITE_CLIENTE: 'Cliente aceitou' }, telas: [{ rota: 'mensalidades', grupo: 'Financeiro', titulo: 'Mensalidades', icone: 'contrato', mostrar: tela }] });
})();
;
/* contratos_semrede.js */
/* contratos_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('contratos', function (h) {
    return [['contratos.listar']];
  });
})();
;
/* pagamentos.js */
/* pagamentos.js — recebimentos: quadro usado por outros módulos e tela do período. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  var FORMAS = [['PIX', 'Pix'], ['DINHEIRO', 'Dinheiro'], ['DEBITO', 'Cartão de débito'], ['CREDITO', 'Cartão de crédito'], ['TRANSFERENCIA', 'Transferência'], ['OUTRO', 'Outra']];
  function forma(v) { var f = FORMAS.find(function (x) { return x[0] === v; }); return f ? f[1] : v; }
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }

  function registrar(entidade, id, r, feito) {
    var gravar = K.gravador('pagamentos.registrar');
    var j = K.janela('Registrar pagamento', [el('p', { class: 'vago' }, r.clienteNome + ', ' + r.descricao + '. Falta pagar ' + dinheiro(r.saldo.pendente) + '.'), K.formulario([
      { nome: 'valor', rotulo: 'Valor', tipo: 'numero', obrigatorio: true, ajuda: 'Para um pagamento parcial, informe só o que foi recebido.' },
      { nome: 'forma', rotulo: 'Forma', obrigatorio: true, opcoes: FORMAS.map(function (f) { return { valor: f[0], rotulo: f[1] }; }) },
      { nome: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true }, { nome: 'observacao', rotulo: 'Observação', limite: 300 }
    ], { valores: { valor: r.saldo.pendente.toFixed(2), forma: '', data: hoje() }, acao: 'Registrar pagamento', enviar: function (d) {
      return gravar(Object.assign({ entidade: entidade, id: id }, d)).then(function (n) { j.fechar(); K.aviso('Pagamento registrado.'); feito(n); });
    } })]);
  }
  function estornar(p, feito) {
    var gravar = K.gravador('pagamentos.estornar');
    var j = K.janela('Estornar pagamento', [el('p', { class: 'vago' }, dinheiro(p.valor) + ' em ' + K.formato.data(p.data) + ', ' + forma(p.forma) + '. O sistema só registra: a devolução do dinheiro é feita por você.'), K.formulario([
      { nome: 'valor', rotulo: 'Valor', tipo: 'numero', obrigatorio: true, ajuda: 'Até ' + dinheiro(p.disponivel) + '.' }, { nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 300 }
    ], { valores: { valor: p.disponivel.toFixed(2) }, acao: 'Estornar', enviar: function (d) {
      return gravar({ pagamentoId: p.id, valor: d.valor, motivo: d.motivo }).then(function (n) { j.fechar(); K.aviso('Estorno registrado.'); feito(n); });
    } })]);
  }

  /** Situação e histórico de uma cobrança, com as ações. aoMudar() é chamado depois de gravar. */
  function quadro(entidade, id, aoMudar) {
    var area = el('section', { class: 'pilha pagamento', 'data-visita': 'x' });
    function mudou(r) { area.replaceChildren(montar(r)); if (aoMudar) aoMudar(); }
    function montar(r) {
      var s = r.saldo, admin = K.pode('pagamentos', 'TUDO'), fichas = [['Valor', dinheiro(s.valor)], ['Recebido', dinheiro(s.pago)]];
      if (s.pendente) fichas.push(['Falta pagar', el('strong', {}, dinheiro(s.pendente))]);
      if (s.credito) fichas.push(['Recebido a mais', el('strong', {}, dinheiro(s.credito))]);
      return el('div', { class: 'pilha' }, el('div', { class: 'pagamento-topo' }, el('h3', {}, 'Pagamento'), s.valor && !s.pendente ? el('span', { class: 'etiqueta certo' }, 'Pago') : null),
        r.impedimento && !r.itens.length ? el('p', { class: 'vago' }, r.impedimento) : el('dl', { class: 'fichas' }, fichas.map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
        s.credito && admin ? el('p', { class: 'recado alerta' }, 'Se for devolver, registre o estorno no pagamento.') : null,
        r.itens.length ? el('ul', { class: 'pagos' }, r.itens.map(function (p) {
          return el('li', {}, el('span', {}, (p.tipo === 'ESTORNO' ? 'Estorno de ' : '') + dinheiro(p.valor), el('small', {}, K.formato.data(p.data) + ', ' + forma(p.forma) + (p.observacao ? '. ' + p.observacao : ''))),
            admin && p.disponivel ? K.botao('Estornar', function () { estornar(p, mudou); }, 'liso') : null);
        })) : null,
        s.pendente && !r.impedimento ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Registrar pagamento', function () { registrar(entidade, id, r, mudou); })) : null);
    }
    K.carregar(area, function () { return K.api('pagamentos.obter', { entidade: entidade, id: id }); }, montar, { memoria: false, reserva: true });
    return area;
  }
  K.pagamentos = { quadro: quadro };
  K.parte('agenda.detalhes', function (a) { return a.pacoteClienteId || a.situacao === 'REAGENDADO' ? null : quadro('AGENDAMENTOS', a.id); }, 'pagamentos');

  function abrir(p, aoMudar) { K.janela(p.clienteNome, [el('p', { class: 'vago' }, p.descricao), quadro(p.entidade, p.idEntidade || p.id, aoMudar)]); }

  function tela(area) {
    var visita = area.dataset.visita, abertos = el('section', { class: 'pilha', 'data-visita': visita }), periodo = el('section', { class: 'pilha', style: 'margin-top:2.5rem', 'data-visita': visita });
    var h = hoje(), de = el('input', { type: 'date', class: 'entrada', id: 'pag-de', value: h.slice(0, 8) + '01' }), ate = el('input', { type: 'date', class: 'entrada', id: 'pag-ate', value: h }), lugar = el('div', { 'data-visita': visita });
    function verAbertos() {
      abertos.replaceChildren(el('h2', {}, 'A receber'));
      K.carregar(abertos, function () { return K.api('pagamentos.abertos'); }, function (r) {
        var total = r.reduce(function (s, x) { return s + x.pendente; }, 0);
        return el('div', {}, r.length ? el('p', { class: 'total' }, dinheiro(total)) : null, K.lista({ itens: r, nome: ['cobrança em aberto', 'cobranças em aberto'], aoAbrir: function (x) { abrir(x, tudo); },
          vazio: { titulo: 'Nada em aberto', texto: 'Pacotes vendidos e atendimentos que já aconteceram aparecem aqui até serem pagos.' }, colunas: [
            { rotulo: 'Cliente', valor: function (x) { return x.clienteNome; } }, { rotulo: 'Referente a', valor: function (x) { return x.descricao; } },
            { rotulo: 'Já pago', numero: true, valor: function (x) { return dinheiro(x.pago); } }, { rotulo: 'Falta pagar', numero: true, valor: function (x) { return dinheiro(x.pendente); } }] }));
      });
    }
    var pedido = 0;
    function verPeriodo() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++pedido); // resposta de um período trocado é ignorada
      if (!de.value || !ate.value) return;
      K.carregar(lugar, function () { return K.api('pagamentos.listar', { de: de.value, ate: ate.value }); }, function (r) {
        return el('div', {}, r.itens.length ? el('p', { class: 'total' }, dinheiro(r.liquido), r.estornado ? el('small', {}, dinheiro(r.recebido) + ' recebidos, menos ' + dinheiro(r.estornado) + ' de estornos') : null) : null,
          K.lista({ itens: r.itens, nome: ['lançamento', 'lançamentos'], aoAbrir: function (x) { abrir(x, tudo); }, vazio: { titulo: 'Nenhum pagamento no período', texto: 'Escolha outras datas ou registre um pagamento pela agenda.' }, colunas: [
            { rotulo: 'Cliente', valor: function (x) { return x.clienteNome; } }, { rotulo: 'Data', valor: function (x) { return K.formato.data(x.data); } }, { rotulo: 'Referente a', valor: function (x) { return x.descricao; } }, { rotulo: 'Forma', valor: function (x) { return forma(x.forma); } },
            { rotulo: 'Valor', numero: true, valor: function (x) { return x.tipo === 'ESTORNO' ? el('span', { class: 'estorno' }, '\u2212' + dinheiro(x.valor) + ' (estorno)') : dinheiro(x.valor); } }] }));
      });
    }
    function tudo() { if (area.dataset.visita === visita) { verAbertos(); verPeriodo(); } }
    de.onchange = ate.onchange = verPeriodo;
    periodo.append(el('h2', {}, 'Recebimentos'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'pag-de' }, 'De'), de), el('div', {}, el('label', { for: 'pag-ate' }, 'Até'), ate)), lugar);
    area.append(K.topo('Pagamentos'), abertos, periodo); tudo();
  }
  K.modulo({ nome: 'pagamentos', tabelas: { PAGAMENTOS: 'Pagamentos' }, telas: [{ rota: 'pagamentos', grupo: 'Financeiro', titulo: 'Pagamentos', icone: 'recebimento', mostrar: tela }] });
})();
;
/* pagamentos_semrede.js */
/* pagamentos_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('pagamentos', function (h) {
    return [['pagamentos.abertos']].concat(h.mesAteHoje.map(function (p) { return ['pagamentos.listar', p]; }));
  }, function (h, ler) {
    return ler('pagamentos.abertos').slice(0, 100).map(function (p) { return ['pagamentos.obter', { entidade: p.entidade, id: p.id }]; });
  });
})();
;
/* equipe.js */
/* equipe.js — gestão de pessoas. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var VINCULO = [{ valor: 'SOCIO', rotulo: 'Sócio' }, { valor: 'EMPREGADO', rotulo: 'Empregado' }, { valor: 'PARCEIRO', rotulo: 'Parceiro' }, { valor: 'AUTONOMO', rotulo: 'Autônomo' }, { valor: 'ESTAGIO', rotulo: 'Estagiário' }];
  var AUSENCIA = [{ valor: 'FALTA', rotulo: 'Falta' }, { valor: 'FERIAS', rotulo: 'Férias' }, { valor: 'FOLGA', rotulo: 'Folga' }, { valor: 'AFASTAMENTO', rotulo: 'Afastamento' }, { valor: 'OUTRO', rotulo: 'Outro' }];
  var VALOR = { COMISSAO: 'Comissão', GRATIFICACAO: 'Gratificação', VALE: 'Vale', DESCONTO: 'Desconto' };
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  function nome(l, v) { var x = l.find(function (o) { return o.valor === v; }); return x ? x.rotulo : ''; }
  function saldo(v) { return el('span', { class: v < 0 ? 'estorno' : null }, v < 0 ? '\u2212' + dinheiro(-v) : dinheiro(v)); }

  function tela(area) {
    var pode = K.pode('equipe', 'EDITAR'), admin = K.pode('equipe', 'TUDO'), nova = function () { editar(); };
    area.append(K.topo(K.termo('Equipe'), 'Escala, ausências, vales, comissões e documentos. A folha de pagamento e o registro de ponto continuam com o contador.', el('div', { class: 'acoes' }, admin ? K.botao('Regras de comissão', regras) : null, pode ? K.botao('Nova pessoa', nova, 'principal') : null)));
    var atualizar = K.carregar(area, function () { return K.api('equipe.listar'); }, function (r) {
      return K.lista({ itens: r.sort(function (a, b) { return b.ativo - a.ativo || a.nome.localeCompare(b.nome, 'pt-BR'); }), nome: ['pessoa', 'pessoas'], buscar: true, aoAbrir: abrir, vazio: { titulo: 'Ninguém cadastrado', texto: 'Cadastre quem trabalha na empresa.', acao: pode ? { texto: 'Cadastrar pessoa', fn: nova } : null }, colunas: [
        { rotulo: 'Nome', valor: function (e) { return e.nome; } }, { rotulo: 'Função', valor: function (e) { return e.funcao; } }, { rotulo: 'Vínculo', valor: function (e) { return nome(VINCULO, e.vinculo); } }, { rotulo: 'A acertar', numero: true, valor: function (e) { return e.saldo ? saldo(e.saldo) : ''; } },
        { rotulo: 'Situação', valor: function (e) { return el('span', { class: 'etiquetas' }, !e.ativo ? K.etiqueta('Saiu') : e.ausente ? K.etiqueta(nome(AUSENCIA, e.ausente), 'alerta') : K.etiqueta('Ativo', 'certo'), e.ativo && e.vencendo ? K.etiqueta('Documento vencendo', 'alerta') : null); } }] });
    });

    function editar(e, feito) {
      if (!K.ativo('agenda')) return ficha(e, feito, []);
      K.api('servicos.listar').then(function (s) { ficha(e, feito, s.filter(function (x) { return x.ativo || (e && e.servicos.indexOf(x.id) >= 0); })); }).catch(function (x) { if (x.codigo === 'SEM_PERMISSAO') ficha(e, feito, []); else K.aviso(x.message, true); });
    }
    function ficha(e, feito, servicos) {
      K.editar({ titulo: e ? e.nome : 'Nova pessoa', rota: 'equipe.salvar', acao: 'Salvar pessoa', feito: 'Pessoa salva.', aoSalvar: function (r) { atualizar(); if (feito) feito(r); }, valores: e ? Object.assign({}, e, { documento: K.cadastro.documento(e.documento), escala: (e.escala || []).map(function (x) { return Object.assign({}, x, { dia: String(x.dia) }); }) }) : { vinculo: 'EMPREGADO', ativo: true }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 }, { nome: 'funcao', rotulo: 'Função', meia: true, obrigatorio: true, limite: 60 }, { nome: 'vinculo', rotulo: 'Vínculo', meia: true, obrigatorio: true, opcoes: VINCULO, ajuda: 'O contrato certo para cada caso é com o contador.' }, { nome: 'admissao', rotulo: 'Início', tipo: 'data', meia: true }, { nome: 'comissao', rotulo: 'Comissão (%)', tipo: 'numero', meia: true, ajuda: 'Em branco: vale a regra geral. Zero: não recebe.' },
        { nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'telefone', meia: true }, { nome: 'email', rotulo: 'E-mail', tipo: 'email', meia: true }, { nome: 'documento', rotulo: 'CPF ou CNPJ', meia: true, limite: 20 }, { nome: 'nascimento', rotulo: 'Nascimento', tipo: 'data', meia: true },
        { nome: 'atende', rotulo: 'Atende clientes na agenda', tipo: 'booleano', quando: function () { return servicos.length > 0; } }, { nome: 'nomePublico', rotulo: 'Nome na página do cliente', limite: 40, ajuda: 'Em branco: só o primeiro nome.', quando: function (d) { return servicos.length > 0 && d.atende; } },
        { nome: 'servicos', rotulo: 'Serviços que faz', tipo: 'marcas', ajuda: 'Nenhum marcado: faz todos.', opcoes: servicos.map(function (s) { return { valor: s.id, rotulo: s.nome }; }), quando: function (d) { return servicos.length > 0 && d.atende; } },
        { nome: 'escala', rotulo: 'Escala da semana', tipo: 'linhas', acrescentar: 'Adicionar período', nova: function (u) { return u ? { dia: String((+u.dia + 1) % 7), inicio: u.inicio, fim: u.fim } : { dia: '1', inicio: '08:00', fim: '12:00' }; }, colunas: [{ nome: 'dia', rotulo: 'Dia', opcoes: DIAS.map(function (d, i) { return { valor: String(i), rotulo: d }; }) }, { nome: 'inicio', rotulo: 'Das', tipo: 'hora' }, { nome: 'fim', rotulo: 'Até', tipo: 'hora' }] },
        { tipo: 'titulo', rotulo: 'Endereço' }].concat(K.cadastro.endereco(), [{ tipo: 'titulo', rotulo: 'Mais informações' }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000, ajuda: 'Não registre aqui informações de saúde.' }, { nome: 'ativo', rotulo: 'Trabalha na empresa', tipo: 'booleano' }, { nome: 'saida', rotulo: 'Saiu em', tipo: 'data', quando: function (d) { return !d.ativo; } }]), preparar: function (d) { if (e) d.id = e.id; if (!servicos.length) { delete d.atende; delete d.nomePublico; delete d.servicos; } return d; } });
    }
    function regras(ev) { K.ocupar(ev.currentTarget, function () { return K.api('equipe.comissoes').then(comissoes).catch(function (e) { K.aviso(e.message, true); }); }); }

    function abrir(p) {
      K.detalhe(p.nome, function () { return K.api('equipe.obter', { id: p.id }); }, function (e, j) {
        function mudou(n) { j.mostrar(n); atualizar(); }
        function secao(titulo, itens, vazio, acao) { return el('section', { class: 'secao pilha' }, el('div', { class: 'secao-topo' }, el('h3', {}, titulo), acao), itens.length ? el('ul', { class: 'pagos' }, itens) : el('p', { class: 'vago' }, vazio)); }
        function remover(lista, x) { return pode ? K.botao('Excluir', K.executar('equipe.excluirItem', { equipeId: e.id, lista: lista, id: x.id }, function (n) { mudou(n); K.aviso('Excluído.'); }), 'liso') : null; }
        var limite = new Date(Date.now() + 30 * 864e5).toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }), hoje = K.hoje();
        return [K.fichas([['Função', e.funcao], ['Vínculo', nome(VINCULO, e.vinculo)], ['Início', data(e.admissao)], ['Saída', data(e.saida)], ['Comissão', typeof e.comissao === 'number' ? K.numero(e.comissao) + '%' : ''], ['WhatsApp', e.whatsapp ? el('a', { href: K.whatsapp(e.whatsapp), target: '_blank', rel: 'noopener' }, K.formato.telefone(e.whatsapp)) : ''], ['Escala', escala(e.escala)], ['Observações', e.observacoes]]),
          pode ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Alterar cadastro', function () { editar(e, j.mostrar); })) : null,
          secao('Valores em aberto', e.valores.map(function (v) {
            var soma = v.tipo === 'COMISSAO' || v.tipo === 'GRATIFICACAO';
            return el('li', {}, el('span', {}, VALOR[v.tipo] + (v.descricao ? ': ' + v.descricao : ''), el('small', {}, data(v.data))), el('span', { class: 'lado' }, saldo(soma ? v.valor : -v.valor), admin && !v.origemId ? K.botao('Cancelar', K.executar('equipe.cancelarValor', { id: v.id }, function (n) { mudou(n); K.aviso('Valor cancelado.'); }), 'liso') : null));
          }).concat(e.valores.length ? el('li', {}, el('strong', {}, 'Saldo'), el('strong', {}, saldo(e.saldo))) : []), 'Nada a acertar.', el('span', { class: 'acoes' }, pode ? K.botao('Lançar valor', function () { valor(e, mudou); }, 'liso') : null, admin && e.saldo >= 0 && e.valores.length ? K.botao('Fazer o acerto', function () { acertar(e, mudou); }) : null)),
          e.acertos.length ? secao('Acertos', e.acertos.map(function (a) { return el('li', {}, el('span', {}, 'Até ' + data(a.ate) + ': ' + dinheiro(a.total), el('small', {}, dinheiro(a.creditos) + ' a favor, ' + dinheiro(a.debitos) + ' de vales e descontos')), admin ? K.botao('Desfazer', function (ev) { var b = ev.currentTarget; K.confirmar('Desfazer o acerto?', 'Os valores voltam a ficar em aberto e a conta a pagar é cancelada.', 'Desfazer', true).then(function (sim) { if (sim) K.executar('equipe.desfazerAcerto', { id: a.id }, function (n) { mudou(n); K.aviso('Acerto desfeito.'); })({ currentTarget: b }); }); }, 'liso') : null); }), '') : null,
          secao('Ausências', e.ausencias.slice(0, 20).map(function (a) { return el('li', {}, el('span', {}, nome(AUSENCIA, a.tipo), el('small', {}, data(a.inicio) + (a.fim !== a.inicio ? ' a ' + data(a.fim) : '') + (a.observacao ? '. ' + a.observacao : ''))), remover('EQUIPE_AUSENCIAS', a)); }), 'Nenhuma ausência registrada.', pode ? K.botao('Registrar ausência', function () { ausencia(e, mudou); }, 'liso') : null),
          secao('Documentos com vencimento', e.documentos.map(function (d) { return el('li', {}, el('span', {}, d.nome, el('small', {}, 'Vence em ' + data(d.vencimento) + (d.observacao ? '. ' + d.observacao : ''))), el('span', { class: 'lado' }, d.vencimento < hoje ? K.etiqueta('Vencido', 'erro') : d.vencimento <= limite ? K.etiqueta('Vencendo', 'alerta') : null, remover('EQUIPE_DOCUMENTOS', d))); }), 'Nenhum documento.', pode ? K.botao('Adicionar documento', function () { documento(e, mudou); }, 'liso') : null)];
      }, { larga: true });
    }
    function escala(l) { return l && l.length ? el('span', {}, DIAS.map(function (d, i) { var h = l.filter(function (x) { return x.dia === i; }); return h.length ? el('span', { class: 'dia' }, d + ': ' + h.map(function (x) { return x.inicio + ' às ' + x.fim; }).join(' e ')) : null; })) : ''; }
    function simples(titulo, rota, e, campos, feito, extra) { K.editar(Object.assign({ titulo: titulo, rota: rota, campos: campos, aoSalvar: feito, preparar: function (d) { d.equipeId = e.id; return d; } }, extra)); }
    function valor(e, feito) {
      simples('Lançar valor', 'equipe.valor', e, [{ nome: 'tipo', rotulo: 'Tipo', obrigatorio: true, opcoes: [{ valor: 'VALE', rotulo: 'Vale ou adiantamento' }, { valor: 'GRATIFICACAO', rotulo: 'Gratificação' }, { valor: 'DESCONTO', rotulo: 'Desconto' }] }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }].concat(K.ativo('financeiro') ? [{ nome: 'forma', rotulo: 'Pago em', obrigatorio: true, opcoes: K.FORMAS, ajuda: 'O vale sai do caixa agora.', quando: function (d) { return d.tipo === 'VALE'; } }] : [], [{ nome: 'descricao', rotulo: 'Descrição', limite: 160 }]), feito, { acao: 'Lançar', feito: 'Valor lançado.', valores: { data: K.hoje() } });
    }
    function acertar(e, feito) {
      simples('Acerto com ' + e.nome, 'equipe.acertar', e, [{ nome: 'ate', rotulo: 'Valores até', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'vencimento', rotulo: 'Pagar em', tipo: 'data', meia: true, obrigatorio: true }], feito, { acao: 'Fechar o acerto', feito: 'Acerto fechado.', valores: { ate: K.hoje(), vencimento: K.hoje() }, antes: el('p', {}, 'Saldo de hoje: ', el('strong', {}, dinheiro(e.saldo)), K.ativo('financeiro') ? '. O total vira uma conta a pagar.' : '.') });
    }
    function ausencia(e, feito) { simples('Registrar ausência', 'equipe.ausencia', e, [{ nome: 'tipo', rotulo: 'Tipo', obrigatorio: true, opcoes: AUSENCIA }, { nome: 'inicio', rotulo: 'De', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'fim', rotulo: 'Até', tipo: 'data', meia: true }, { nome: 'observacao', rotulo: 'Observação', limite: 200, ajuda: 'Não registre motivo de saúde.' }], feito, { acao: 'Registrar', feito: 'Ausência registrada.', valores: { inicio: K.hoje() } }); }
    function documento(e, feito) { simples('Documento com vencimento', 'equipe.documento', e, [{ nome: 'nome', rotulo: 'Documento', obrigatorio: true, limite: 100, ajuda: 'Exemplo: CNH, contrato, curso.' }, { nome: 'vencimento', rotulo: 'Vencimento', tipo: 'data', obrigatorio: true }, { nome: 'observacao', rotulo: 'Observação', limite: 200 }], feito, { acao: 'Salvar documento', feito: 'Documento salvo.' }); }
  }
  /** Regras por serviço, produto ou pessoa. Vale a mais específica. */
  function comissoes(r) {
    var area = el('div', { class: 'pilha' }); K.janela('Regras de comissão', area); desenhar(r);
    function valor(x) { return x.tipo === 'VALOR' ? dinheiro(x.valor) + ' por unidade' : K.numero(x.valor) + '%'; }
    function desenhar(n) {
      r = n;
      var itens = r.itens.slice().sort(function (a, b) { return (a.alvoNome + a.equipeNome).localeCompare(b.alvoNome + b.equipeNome, 'pt-BR'); });
      area.replaceChildren(el('p', { class: 'ajuda' }, 'Vale a regra mais específica: pessoa e serviço, depois serviço para todos, depois o percentual da ficha da pessoa e, por último, a regra geral.'),
        itens.length ? el('ul', { class: 'pagos' }, itens.map(function (x) {
          return el('li', {}, el('span', {}, x.alvoNome || 'Tudo', el('small', {}, x.equipeNome || 'Todas as pessoas')), el('span', { class: 'lado' }, el('strong', {}, valor(x)), K.botao('Alterar', function () { regra(x); }, 'liso'), K.botao('Excluir', K.executar('equipe.comissaoExcluir', { id: x.id }, function (n) { desenhar(n); K.aviso('Regra excluída.'); }), 'liso')));
        })) : el('p', { class: 'vago' }, 'Nenhuma regra. Sem regra e sem percentual na ficha, não há comissão.'), el('div', { class: 'acoes' }, K.botao('Nova regra', function () { regra(); }, 'principal')));
    }
    function regra(x) {
      K.editar({ titulo: x ? 'Alterar regra' : 'Nova regra', rota: 'equipe.comissaoSalvar', acao: 'Salvar regra', feito: 'Regra salva.', valores: x || { tipo: 'PERCENTUAL' }, aoSalvar: desenhar, campos: [
        { nome: 'alvoId', rotulo: 'Serviço ou produto', tipo: 'busca', itens: r.alvos, ajuda: 'Em branco: vale para tudo.' }, { nome: 'equipeId', rotulo: 'Pessoa', opcoes: r.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }), ajuda: 'Em branco: vale para todas.' },
        { nome: 'tipo', rotulo: 'Tipo', meia: true, obrigatorio: true, opcoes: [{ valor: 'PERCENTUAL', rotulo: 'Percentual' }, { valor: 'VALOR', rotulo: 'Valor fixo por unidade' }] }, { nome: 'valor', rotulo: 'Comissão', tipo: 'numero', meia: true, obrigatorio: true, ajuda: 'Zero: não paga comissão.' }] });
    }
  }

  K.modulo({ nome: 'equipe', tabelas: { EQUIPE_COMISSOES: 'Regras de comissão', EQUIPE: 'Equipe', EQUIPE_AUSENCIAS: 'Ausências', EQUIPE_VALORES: 'Valores da equipe', EQUIPE_ACERTOS: 'Acertos', EQUIPE_DOCUMENTOS: 'Documentos da equipe' }, acoes: { ACERTAR: 'Incluiu no acerto', DESFAZER_ACERTO: 'Retirou do acerto' }, telas: [{ rota: 'equipe', grupo: 'Gestão', titulo: 'Equipe', icone: 'equipe', mostrar: tela }] });
})();
;
/* equipe_semrede.js */
/* equipe_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('equipe', function (h) {
    return [['equipe.listar'], ['equipe.comissoes']];
  }, function (h, ler) {
    return ler('equipe.listar').map(function (p) { return ['equipe.obter', { id: p.id }]; });
  });
})();
;
/* prazos.js */
/* prazos.js — prazos e compromissos; processos em etapas. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], CADA = [[1, 'Todo mês'], [2, 'A cada 2 meses'], [3, 'A cada 3 meses'], [6, 'A cada 6 meses'], [12, 'Uma vez por ano']];
  function pode() { return K.pode('prazos', 'EDITAR'); }
  function pessoas(o) { return { nome: 'equipeId', rotulo: 'Responsável', meia: true, opcoes: o.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }; }
  function cliente(o, obrigatorio) { return { nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', obrigatorio: obrigatorio, itens: o.clientes.map(function (c) { return { id: c.id, nome: c.nome, detalhe: '' }; }) }; }
  function comOpcoes(fn) { return function (ev) { K.ocupar(ev && ev.currentTarget || el('button'), function () { return K.api('prazos.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function abas(itens, atual, mudar) { var a = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, itens.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x[0] === atual), onclick: function (ev) { a.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); mudar(x[0]); } }, x[1]); })); return a; }

  /* ---------- Prazos ---------- */
  function telaPrazos(area) {
    var visao = 'PENDENTES', visita = area.dataset.visita, n = 0, lugar = el('div');
    area.append(K.topo('Prazos', '', pode() ? K.botao('Novo prazo', comOpcoes(function (o) { formulario(o); }), 'principal') : null), abas([['PENDENTES', 'A fazer'], ['FEITOS', 'Feitos'], ['MODELOS', 'Que se repetem']], visao, function (v) { visao = v; ver(); }), lugar);
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      if (visao === 'MODELOS') return K.carregar(lugar, function () { return K.api('prazos.opcoes'); }, modelos);
      K.carregar(lugar, function () { return K.api('prazos.listar', { visao: visao }); }, function (r) {
        var hoje = K.hoje();
        return K.lista({ itens: r, nome: ['prazo', 'prazos'], buscar: true, aoAbrir: abrir, vazio: { titulo: visao === 'PENDENTES' ? 'Nada a fazer' : 'Nada feito no último mês', texto: visao === 'PENDENTES' ? 'O que se repete todo mês pode ser criado sozinho, em "Que se repetem".' : 'O que for marcado como feito aparece aqui.' }, colunas: [
          { rotulo: 'O que fazer', valor: function (p) { return p.titulo; } }, { rotulo: 'Cliente', valor: function (p) { return p.clienteNome; } }, { rotulo: 'Data', curto: true, valor: function (p) { return data(p.vencimento) + (p.hora ? ' ' + p.hora : ''); } }, { rotulo: 'Responsável', valor: function (p) { return p.equipeNome; } },
          { rotulo: 'Situação', valor: function (p) { return p.situacao === 'FEITO' ? K.etiqueta('Feito', 'certo') : p.situacao === 'DISPENSADO' ? K.etiqueta('Dispensado') : p.atrasado ? K.etiqueta('Atrasado', 'erro') : p.vencimento === hoje ? K.etiqueta('Hoje', 'alerta') : ''; } }].concat(visao === 'PENDENTES' && pode() ? [{ rotulo: 'Ação', valor: function (p) { return K.botao('Feito', K.executar('prazos.situacao', { id: p.id, para: 'FEITO' }, function () { K.aviso('Marcado como feito.'); ver(); }), 'liso'); } }] : []) });
      });
    }
    ver();
    function abrir(p) {
      var b = []; function ir(para, texto) { return K.executar('prazos.situacao', { id: p.id, para: para }, function () { j.fechar(); ver(); K.aviso(texto); }); }
      if (pode() && p.situacao === 'PENDENTE') b.push(K.botao('Marcar como feito', ir('FEITO', 'Marcado como feito.'), 'principal'), K.botao('Alterar', comOpcoes(function (o) { j.fechar(); formulario(o, p); })), K.botao('Dispensar', function () { K.pedirMotivo({ titulo: 'Dispensar o prazo?', texto: 'Ele sai da lista e não volta a ser criado para este período.', rota: 'prazos.situacao', dados: { id: p.id, para: 'DISPENSADO' }, acao: 'Dispensar', feito: function () { j.fechar(); ver(); K.aviso('Prazo dispensado.'); } }); }));
      if (pode() && p.situacao !== 'PENDENTE') b.push(K.botao('Reabrir', ir('PENDENTE', 'Prazo reaberto.')));
      var j = K.janela(p.titulo, [K.fichas([['Cliente', p.clienteNome], ['Data', data(p.vencimento) + (p.hora ? ' às ' + p.hora : '')], ['Responsável', p.equipeNome], ['Referência', p.referencia ? p.referencia.slice(5) + '/' + p.referencia.slice(0, 4) : ''], ['Feito', p.feitoEm ? K.formato.dataHora(p.feitoEm) + ', por ' + p.feitoPor : ''], ['Motivo', p.motivo], ['Observações', p.observacoes]]), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null]);
    }
    function formulario(o, p) {
      K.editar({ titulo: p ? 'Alterar prazo' : 'Novo prazo', rota: 'prazos.salvar', acao: 'Salvar prazo', feito: 'Prazo salvo.', valores: p || { vencimento: K.hoje() }, aoSalvar: ver, campos: [{ nome: 'titulo', rotulo: 'O que fazer', obrigatorio: true, limite: 160 }, { nome: 'vencimento', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'hora', rotulo: 'Hora', tipo: 'hora', meia: true }, cliente(o)].concat(o.equipe.length ? [pessoas(o)] : [], [{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }]) });
    }
    function modelos(o) {
      var nomes = {}; o.clientes.forEach(function (c) { nomes[c.id] = c.nome; });
      return el('div', {}, pode() ? el('div', { class: 'acoes', style: 'justify-content:flex-start;margin-bottom:1rem' }, K.botao('Novo prazo que se repete', function () { modelo(o); })) : null, K.lista({ itens: o.modelos, nome: ['modelo', 'modelos'], aoAbrir: pode() ? function (m) { modelo(o, m); } : null, vazio: { titulo: 'Nada se repete ainda', texto: 'Exemplo: guia de imposto, todo dia 20, para os clientes escolhidos.' }, colunas: [
        { rotulo: 'O que fazer', valor: function (m) { return m.titulo; } }, { rotulo: 'Quando', valor: function (m) { return 'Dia ' + m.dia + ', ' + CADA.find(function (c) { return c[0] === m.meses; })[1].toLowerCase(); } }, { rotulo: 'Para', valor: function (m) { return !m.clientes.length ? 'A própria empresa' : m.clientes.length === 1 ? nomes[m.clientes[0]] || '1 cliente' : m.clientes.length + ' clientes'; } }, { rotulo: 'Situação', valor: function (m) { return m.ativo ? K.etiqueta('Ativo', 'certo') : K.etiqueta('Desativado'); } }] }));
    }
    function modelo(o, m) {
      K.editar({ titulo: m ? m.titulo : 'Novo prazo que se repete', rota: 'prazos.modeloSalvar', acao: 'Salvar', feito: 'Salvo. Os próximos prazos já estão na lista.', valores: m || { dia: 20, meses: 1, mes: new Date().getMonth() + 1, ajuste: o.ajustes[1], ativo: true, clientes: [] }, aoSalvar: ver, preparar: function (d) { d.meses = Number(d.meses); if (m) d.id = m.id; return d; }, campos: [{ nome: 'titulo', rotulo: 'O que fazer', obrigatorio: true, limite: 160 }, { nome: 'dia', rotulo: 'Dia', tipo: 'inteiro', meia: true, obrigatorio: true }, { nome: 'meses', rotulo: 'Repete', meia: true, obrigatorio: true, opcoes: CADA.map(function (c) { return { valor: c[0], rotulo: c[1] }; }) },
        { nome: 'mes', rotulo: 'Primeiro mês', meia: true, obrigatorio: true, opcoes: MESES.map(function (x, n) { return { valor: n + 1, rotulo: x }; }), quando: function (d) { return d.meses !== '1'; } }, { nome: 'ajuste', rotulo: 'Se cair em dia sem expediente', obrigatorio: true, opcoes: o.ajustes.map(function (a) { return { valor: a, rotulo: a }; }) }].concat(o.equipe.length ? [pessoas(o)] : [], o.clientes.length ? [{ nome: 'clientes', rotulo: 'Para quais clientes', tipo: 'marcas', ajuda: 'Nenhum marcado: o prazo é da própria empresa.', opcoes: o.clientes.map(function (c) { return { valor: c.id, rotulo: c.nome }; }) }] : [], [{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }], m ? [{ nome: 'ativo', rotulo: 'Continuar criando', tipo: 'booleano' }] : []) });
    }
  }

  /* ---------- Processos ---------- */
  function telaProcessos(area) {
    var itens = [], filtro = 'ABERTO', lugar = el('div'), SIT = { ABERTO: ['Em andamento', 'alerta'], CONCLUIDO: ['Concluído', 'certo'], CANCELADO: ['Cancelado', ''] };
    function etiqueta(p) { return p.atrasado ? K.etiqueta('Fora do prazo', 'erro') : K.etiqueta(SIT[p.situacao][0], SIT[p.situacao][1]); }
    area.append(K.topo('Processos', '', pode() ? el('div', { class: 'acoes' }, K.botao('Tipos de processo', comOpcoes(tipos)), K.botao('Novo processo', comOpcoes(novo), 'principal')) : null), abas([['ABERTO', 'Em andamento'], ['CONCLUIDO', 'Concluídos'], ['CANCELADO', 'Cancelados']], filtro, function (v) { filtro = v; desenhar(); }));
    var atualizar = K.carregar(area, function () { return K.api('processos.listar'); }, function (r) { itens = r; desenhar(); return lugar; });
    function desenhar() {
      lugar.replaceChildren(K.lista({ itens: itens.filter(function (p) { return p.situacao === filtro; }), nome: ['processo', 'processos'], buscar: true, aoAbrir: abrir, vazio: { titulo: filtro === 'ABERTO' ? 'Nenhum processo em andamento' : 'Nada aqui', texto: filtro === 'ABERTO' ? 'Primeiro cadastre um tipo, com as etapas. Depois abra o processo de cada cliente.' : 'Os encerrados aparecem nesta lista.' }, colunas: [
        { rotulo: 'Processo', valor: function (p) { return p.titulo; } }, { rotulo: 'Cliente', valor: function (p) { return p.clienteNome; } }, { rotulo: 'Etapa atual', valor: function (p) { return el('span', {}, p.atual || 'Todas feitas', el('span', { class: 'vago' }, ' ' + p.feitas + ' de ' + p.total)); } }, { rotulo: 'Prazo', curto: true, valor: function (p) { return data(p.prazo); } }, { rotulo: 'Situação', valor: etiqueta }] }));
    }
    function trocar(p) { itens = itens.filter(function (x) { return x.id !== p.id; }).concat(p).sort(function (a, b) { return a.id < b.id ? 1 : -1; }); desenhar(); }
    function novo(o) {
      var ts = o.tipos.filter(function (t) { return t.ativo; });
      if (!ts.length) { K.aviso('Cadastre antes um tipo de processo, com as etapas.', true); return tipo(); }
      K.editar({ titulo: 'Novo processo', rota: 'processos.salvar', acao: 'Abrir processo', feito: 'Processo aberto.', valores: { inicio: K.hoje(), tipoId: ts[0].id }, aoSalvar: function (p) { trocar(p); abrir(p); }, campos: [{ nome: 'tipoId', rotulo: 'Tipo', obrigatorio: true, opcoes: ts.map(function (t) { return { valor: t.id, rotulo: t.nome }; }) }, { nome: 'titulo', rotulo: 'Título', limite: 160, ajuda: 'Em branco: o nome do tipo.' }].concat(comuns(o)) });
    }
    function comuns(o) { return [cliente(o), { nome: 'inicio', rotulo: 'Início', tipo: 'data', meia: true }, { nome: 'prazo', rotulo: 'Prazo', tipo: 'data', meia: true, ajuda: 'Em branco: o do tipo.' }].concat(o.equipe.length ? [pessoas(o)] : [], [{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 2000 }]); }
    function abrir(p) {
      K.detalhe(p.titulo, function () { return Promise.resolve(p); }, function (p, j) {
        var aberto = p.situacao === 'ABERTO', b = []; function mudou(texto) { return function (n) { trocar(n); j.mostrar(n); if (texto) K.aviso(texto); }; }
        if (pode() && aberto && p.feitas === p.total) b.push(K.botao('Concluir o processo', K.executar('processos.situacao', { id: p.id, para: 'CONCLUIDO' }, mudou('Processo concluído.')), 'principal'));
        if (pode() && aberto) b.push(K.botao('Alterar', comOpcoes(function (o) { K.editar({ titulo: 'Alterar processo', rota: 'processos.salvar', acao: 'Salvar', feito: 'Processo salvo.', valores: p, aoSalvar: mudou(), campos: [{ nome: 'titulo', rotulo: 'Título', obrigatorio: true, limite: 160 }].concat(comuns(o)) }); })), K.botao('Cancelar processo', function () { K.pedirMotivo({ titulo: 'Cancelar o processo?', texto: 'O que já foi feito continua registrado.', rota: 'processos.situacao', dados: { id: p.id, para: 'CANCELADO' }, acao: 'Cancelar processo', feito: mudou('Processo cancelado.') }); }, 'perigo'));
        if (pode() && !aberto) b.push(K.botao('Reabrir', K.executar('processos.situacao', { id: p.id, para: 'ABERTO' }, mudou('Processo reaberto.'))));
        return [K.fichas([['Cliente', p.clienteNome], ['Início', data(p.inicio)], ['Prazo', data(p.prazo)], ['Responsável', p.equipeNome], ['Situação', etiqueta(p)], ['Motivo', p.motivo], ['Observações', p.observacoes]]), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null,
          el('ol', { class: 'pagos passos' }, p.etapas.map(function (e, n) {
            var id = 'etapa-' + n, c = el('input', { type: 'checkbox', id: id, disabled: !pode() || !aberto, onchange: function () { c.disabled = true; K.api('processos.etapa', { id: p.id, etapa: n, feita: c.checked }, 'etapa-' + Date.now() + '-' + n).then(mudou()).catch(function (x) { c.disabled = false; c.checked = !c.checked; K.aviso(x.message, true); }); } }); c.checked = !!e.feitoEm;
            return el('li', {}, el('label', { class: 'marcar', for: id }, c, el('span', {}, e.nome, e.feitoEm ? el('small', {}, K.formato.dataHora(e.feitoEm) + ', ' + e.quem) : null, e.nota ? el('small', {}, e.nota) : null)), pode() && aberto ? K.botao(e.nota ? 'Mudar anotação' : 'Anotar', function () { K.editar({ titulo: e.nome, rota: 'processos.etapa', acao: 'Salvar anotação', feito: 'Anotação salva.', valores: e, aoSalvar: mudou(), preparar: function (d) { d.id = p.id; d.etapa = n; return d; }, campos: [{ nome: 'nota', rotulo: 'Anotação', tipo: 'area', limite: 300, ajuda: 'Protocolo, pendência, com quem falou.' }] }); }, 'liso') : null);
          }))];
      });
    }
    function tipos(o) {
      var j = K.janela('Tipos de processo', [o.tipos.length ? el('ul', { class: 'pagos' }, o.tipos.map(function (t) { return el('li', {}, el('span', {}, t.nome, el('small', {}, t.etapas.map(function (e) { return e.nome; }).join(', '))), t.ativo ? null : K.etiqueta('Desativado'), K.botao('Alterar', function () { j.fechar(); tipo(t); }, 'liso')); })) : el('p', { class: 'vago' }, 'Nenhum tipo ainda. Exemplo: abertura de empresa.'), K.botao('Novo tipo', function () { j.fechar(); tipo(); })]);
    }
    function tipo(t) { K.editar({ titulo: t ? t.nome : 'Novo tipo de processo', rota: 'processos.tipoSalvar', acao: 'Salvar tipo', feito: 'Tipo salvo.', aoSalvar: atualizar, valores: t || { ativo: true, dias: '', etapas: [{ nome: '' }] }, antes: t ? el('p', { class: 'vago' }, 'Os processos já abertos mantêm as etapas que tinham.') : null, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'dias', rotulo: 'Prazo em dias', tipo: 'inteiro', ajuda: 'Em branco: sem prazo padrão.' }, { nome: 'etapas', rotulo: 'Etapas', tipo: 'linhas', ordenar: true, acrescentar: 'Adicionar etapa', colunas: [{ nome: 'nome', rotulo: 'Etapa' }] }].concat(t ? [{ nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }] : []) }); }
  }
  K.modulo({ nome: 'prazos', tabelas: { PRAZOS: 'Prazos', PRAZOS_MODELOS: 'Prazos que se repetem', PROCESSOS: 'Processos', PROCESSOS_TIPOS: 'Tipos de processo' }, acoes: { DISPENSAR: 'Dispensou', REABRIR: 'Reabriu', ETAPA: 'Marcou etapa' }, telas: [{ rota: 'prazos', grupo: 'Gestão', titulo: 'Prazos', icone: 'prazo', mostrar: telaPrazos }, { rota: 'processos', grupo: 'Gestão', titulo: 'Processos', icone: 'processo', mostrar: telaProcessos }] });
})();
;
/* prazos_semrede.js */
/* prazos_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('prazos', function (h) {
    return [['prazos.opcoes'], ['prazos.listar', { visao: 'PENDENTES' }], ['prazos.listar', { visao: 'FEITOS' }], ['processos.listar']];
  });
})();
;
/* checklist.js */
/* checklist.js — preencher no celular, inclusive sem internet; modelos e pendências. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, fila = K.fila('campo');
  var RESP = { SIM: 'Conforme', NAO: 'Não conforme', NA: 'Não se aplica' }, SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  function pode() { return K.pode('checklist', 'EDITAR'); }
  function admin() { return K.pode('checklist', 'TUDO'); }
  function vazio(v) { return v === undefined || v === null || v === ''; }
  function ruim(i, r) { return !!r && !vazio(r.v) && (i.tipo === 'CONFORME' ? r.v === 'NAO' : i.tipo === 'NUMERO' && (typeof i.min === 'number' && r.v < i.min || typeof i.max === 'number' && r.v > i.max)); }
  function respondido(i, r) { return !!r && (i.tipo === 'FOTO' || i.tipo === 'ASSINATURA' ? (r.fotos || []).length > 0 : !vazio(r.v)); }
  function texto(i, r) { return !respondido(i, r) ? '' : i.tipo === 'CONFORME' ? RESP[r.v] : i.tipo === 'SIM_NAO' ? r.v === 'SIM' ? 'Sim' : 'Não' : i.tipo === 'NUMERO' ? K.numero(r.v) + (i.unidade ? ' ' + i.unidade : '') : i.tipo === 'DATA' ? data(r.v) : i.tipo === 'FOTO' || i.tipo === 'ASSINATURA' ? '' : r.v; }
  function limite(i) { return typeof i.min === 'number' && typeof i.max === 'number' ? 'de ' + K.numero(i.min) + ' a ' + K.numero(i.max) : typeof i.min === 'number' ? 'a partir de ' + K.numero(i.min) : typeof i.max === 'number' ? 'até ' + K.numero(i.max) : ''; }
  function imagem(id) { return K.api('checklists.imagem', { id: id }); }
  function visiveis(itens, resp) { var por = {}; itens.forEach(function (i) { por[i.id] = i; }); function v(i) { return !i.seItem || !!por[i.seItem] && v(por[i.seItem]) && (resp[i.seItem] || {}).v === i.seValor; } return itens.filter(v); }
  function nota(c) { return typeof c.nota === 'number' ? K.numero(c.nota) + '%' : ''; }
  function secoes(itens, fazer) { // agrupa perguntas seguidas da mesma parte
    var r = [], atual = null; itens.forEach(function (i) { if (!atual || atual.nome !== i.secao) r.push(atual = { nome: i.secao, itens: [] }); atual.itens.push(i); }); return r.map(fazer);
  }

  /** Perguntas para preencher. c: checklist do servidor. Devolve { elemento, falta() → pergunta ou null, ruins() }. */
  function preencher(c, aoMudar) {
    var resp = JSON.parse(JSON.stringify(c.respostas || {})), partes = {}, progresso = el('p', { class: 'vago', role: 'status' }), locais = preencher.locais = preencher.locais || {};
    fila.itens().forEach(function (x) { // o que ainda está no aparelho vale mais do que o servidor
      if (x.dados.id !== c.id) return;
      if (x.rota === 'checklists.responder') Object.keys(x.dados.respostas).forEach(function (k) { var r = resp[k] = resp[k] || {}, n = x.dados.respostas[k]; if (n.v !== undefined) r.v = n.v; if (n.obs !== undefined) r.obs = n.obs; });
      if (x.rota === 'checklists.foto') { locais[x.dados.ref] = 'data:' + x.dados.tipo + ';base64,' + x.dados.base64; var f = resp[x.dados.itemId] = resp[x.dados.itemId] || {}; if (!(f.fotos || []).some(function (y) { return y.ref === x.dados.ref; })) f.fotos = (f.fotos || []).concat({ ref: x.dados.ref }); }
    });
    function mudar(i, n) {
      var r = resp[i.id] = resp[i.id] || {}, d = {}; Object.assign(r, n); d[i.id] = n;
      if (i.tipo === 'NUMERO' && n.v !== undefined && n.v !== '') r.v = K.lerNumero(n.v);
      fila.por('checklists.responder', { id: c.id, respostas: d }, { junta: 'r|' + c.id, unir: function (antes, novo) { var t = Object.assign({}, antes.respostas); Object.keys(novo.respostas).forEach(function (k) { t[k] = Object.assign({}, t[k], novo.respostas[k]); }); return { id: c.id, respostas: t }; } });
      atualizar();
    }
    function foto(i, url) {
      var tipo = url.slice(5, url.indexOf(';')), ref = (crypto.randomUUID ? crypto.randomUUID() : 'f' + Date.now() + Math.random().toString(36).slice(2, 9)), r = resp[i.id] = resp[i.id] || {}; locais[ref] = url;
      r.fotos = (i.tipo === 'ASSINATURA' ? [] : r.fotos || []).concat({ ref: ref }); fila.por('checklists.foto', { id: c.id, itemId: i.id, ref: ref, tipo: tipo, base64: url.slice(url.indexOf(',') + 1) }); partes[i.id].fotos(); atualizar();
    }
    function semFoto(i, ref) { var r = resp[i.id]; r.fotos = r.fotos.filter(function (f) { return f.ref !== ref; }); fila.por('checklists.fotoTirar', { id: c.id, itemId: i.id, ref: ref }); partes[i.id].fotos(); atualizar(); }
    function pergunta(i) {
      var nome = 'ck-' + c.id + '-' + i.id, r = resp[i.id] || {}, controle = null, avisos = el('p', { class: 'problema', role: 'status' }), lugar = el('div'), obs = el('textarea', { class: 'entrada', maxlength: 500, 'aria-label': 'Observação de ' + i.texto, hidden: !r.obs, onchange: function () { mudar(i, { obs: obs.value.trim() }); } });
      obs.value = r.obs || '';
      function escolha(ops) { return el('div', { class: 'ck-opcoes', role: 'radiogroup', 'aria-label': i.texto }, ops.map(function (o) { var e = el('input', { type: 'radio', name: nome, value: o[0], onchange: function () { mudar(i, { v: o[0] }); } }); e.checked = r.v === o[0]; return el('label', { class: 'ck-' + (i.tipo === 'CONFORME' ? o[0].toLowerCase() : 'op') }, e, el('span', {}, o[1])); })); }
      function entrada(tipo, x) { var e = el(tipo === 'area' ? 'textarea' : 'input', Object.assign({ class: 'entrada', 'aria-label': i.texto, onchange: function () { mudar(i, { v: e.value.trim() }); } }, tipo === 'area' ? { maxlength: 1000 } : { type: tipo }, x)); e.value = vazio(r.v) ? '' : i.tipo === 'NUMERO' ? String(r.v).replace('.', ',') : r.v; return e; }
      if (i.tipo === 'CONFORME') controle = escolha([['SIM', 'Conforme'], ['NAO', 'Não conforme'], ['NA', 'Não se aplica']]);
      else if (i.tipo === 'SIM_NAO') controle = escolha([['SIM', 'Sim'], ['NAO', 'Não']]);
      else if (i.tipo === 'ESCOLHA') controle = escolha(i.opcoes.map(function (o) { return [o, o]; }));
      else if (i.tipo === 'NUMERO') controle = el('div', { class: 'ck-numero' }, entrada('text', { inputmode: 'decimal' }), i.unidade ? el('span', {}, i.unidade) : null, limite(i) ? el('span', { class: 'vago' }, limite(i)) : null);
      else if (i.tipo === 'DATA') controle = entrada('date'); else if (i.tipo === 'TEXTO') controle = entrada('area');
      var acoes = el('div', { class: 'ck-acoes' }, i.tipo === 'ASSINATURA' ? K.botao('Assinar', function () { K.assinar(i.texto, function (u) { foto(i, u); }); }) : K.botaoFoto(i.tipo === 'FOTO' ? 'Tirar foto' : 'Foto', function (u) { foto(i, u); }, { classe: i.tipo === 'FOTO' ? '' : 'liso' }), i.tipo === 'TEXTO' ? null : K.botao('Observação', function () { obs.hidden = false; obs.focus(); }, 'liso'));
      var e = el('fieldset', { class: 'ck-item', 'data-item': i.id, tabindex: '-1' }, el('legend', {}, i.texto, i.obrigatoria ? null : el('span', { class: 'opcional' }, ' (opcional)')), i.ajuda ? el('p', { class: 'ajuda' }, i.ajuda) : null, controle, avisos, lugar, obs, acoes);
      partes[i.id] = { e: e, aviso: avisos, fotos: function () { var l = (resp[i.id] || {}).fotos || []; lugar.replaceChildren(l.length ? K.fotos(l.map(function (f) { return { id: f.id, ref: f.ref, local: locais[f.ref] }; }), { imagem: imagem, tirar: function (ref) { semFoto(i, ref); }, nome: i.tipo === 'ASSINATURA' ? 'Assinatura' : 'Foto' }) : ''); } };
      partes[i.id].fotos(); return e;
    }
    function falta() {
      return visiveis(c.itens, resp).filter(function (i) { var r = resp[i.id], tem = respondido(i, r), f = i.foto === 'SEMPRE' && (tem || i.obrigatoria) || i.foto === 'SE_NAO' && ruim(i, r); return i.obrigatoria && !tem || f && !((r || {}).fotos || []).length; })[0] || null;
    }
    function atualizar() {
      var v = visiveis(c.itens, resp), feitos = v.filter(function (i) { return respondido(i, resp[i.id]); }).length;
      c.itens.forEach(function (i) { var p = partes[i.id], r = resp[i.id]; p.e.hidden = v.indexOf(i) < 0; p.aviso.textContent = i.tipo === 'NUMERO' && ruim(i, r) ? 'Fora do limite, ' + limite(i) + '.' : i.foto === 'SE_NAO' && ruim(i, r) && !(r.fotos || []).length ? 'Tire uma foto do que não está conforme.' : ''; });
      area.querySelectorAll('.ck-secao').forEach(function (s) { s.hidden = !Array.prototype.some.call(s.querySelectorAll('.ck-item'), function (x) { return !x.hidden; }); });
      progresso.textContent = feitos + ' de ' + v.length + ' respondidas'; if (aoMudar) aoMudar();
    }
    var area = el('div', { class: 'pilha' }, progresso, secoes(c.itens, function (s) { return el('section', { class: 'quadro ck-secao' }, s.nome ? el('h2', {}, s.nome) : null, s.itens.map(pergunta)); }));
    atualizar();
    return { elemento: area, falta: falta, ruins: function () { return visiveis(c.itens, resp).filter(function (i) { return ruim(i, resp[i.id]); }).map(function (i) { return { itemId: i.id, oQue: (i.texto + (resp[i.id].obs ? ': ' + resp[i.id].obs : '')).slice(0, 300) }; }); },
      mostrarFalta: function () { var i = falta(); if (!i) return false; var p = partes[i.id]; if (!p.aviso.textContent) p.aviso.textContent = respondido(i, resp[i.id]) ? 'Falta a foto.' : 'Falta responder.'; p.e.scrollIntoView({ block: 'center' }); p.e.focus({ preventScroll: true }); return true; } };
  }

  /** Só leitura. itens e respostas do servidor. */
  function mostrar(c) {
    return el('div', { class: 'pilha' }, secoes(visiveis(c.itens, c.respostas), function (s) { return el('section', { class: 'quadro ck-secao' }, s.nome ? el('h2', {}, s.nome) : null, el('ul', { class: 'pagos com-margem' }, s.itens.map(function (i) {
      var r = c.respostas[i.id], t = texto(i, r); return el('li', { class: 'ck-lida' }, el('span', {}, i.texto, r && r.obs ? el('small', {}, r.obs) : null, r && (r.fotos || []).length ? K.fotos(r.fotos, { imagem: imagem, nome: i.tipo === 'ASSINATURA' ? 'Assinatura' : 'Foto' }) : null), ruim(i, r) ? K.etiqueta(t, 'erro') : el('span', {}, t || (respondido(i, r) ? '' : el('span', { class: 'vago' }, 'Sem resposta')))); }))); }));
  }
  K.checklist = { preencher: preencher, mostrar: mostrar, nota: nota };

  function abas(itens, atual, mudar) { var a = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, itens.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x[0] === atual), onclick: function (ev) { a.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); mudar(x[0]); } }, x[1]); })); return a; }
  function comOpcoes(rota, fn) { return function (ev) { K.ocupar(ev && ev.currentTarget || el('button'), function () { return K.api(rota).then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function responsavel(o, nome) { return o.equipe.length ? [{ nome: 'equipeId', rotulo: nome || 'Responsável', meia: true, opcoes: o.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : []; }

  /* ---------- Fazer ---------- */
  function telaChecklists(area) {
    var visao = 'ABERTOS', visita = area.dataset.visita, n = 0, corpo = el('div'); area.append(corpo); lista();
    function lugar() { corpo.replaceChildren(); corpo.dataset.visita = visita + '-' + (++n); return corpo; }
    function lista() {
      var dentro = el('div'), aqui = lugar(); aqui.append(K.topo('Checklists', '', pode() ? K.botao('Começar checklist', comOpcoes('checklists.opcoes', comecar), 'principal') : null), K.faixaFila(fila), abas([['ABERTOS', 'A fazer'], ['FEITOS', 'Feitos']], visao, function (v) { visao = v; ver(); }), dentro); ver();
      function ver() {
        dentro.replaceChildren(); dentro.dataset.visita = aqui.dataset.visita + visao + (++n); var hoje = K.hoje(), feitos = visao === 'FEITOS';
        K.carregar(dentro, function () { return K.api('checklists.listar', { visao: visao }); }, function (r) {
          return K.lista({ itens: r, nome: ['checklist', 'checklists'], buscar: true, aoAbrir: function (c) { abrir(c.id); }, vazio: { titulo: feitos ? 'Nada concluído no último mês' : 'Nada a fazer', texto: feitos ? 'O que for concluído aparece aqui.' : admin() ? 'Crie um modelo em Modelos de checklist. O que se repete aparece aqui sozinho.' : 'Quando houver um checklist para fazer, ele aparece aqui.' }, colunas: [
            { rotulo: 'Checklist', valor: function (c) { return c.nome; } }, { rotulo: 'Sobre', valor: function (c) { return [c.assunto, c.clienteNome].filter(Boolean).join(', '); } }, { rotulo: 'Data', curto: true, valor: function (c) { return data(feitos ? c.fim : c.previsto); } }, { rotulo: feitos ? 'Feito por' : 'Responsável', valor: function (c) { return feitos ? c.feitoPor : c.equipeNome; } },
            feitos ? { rotulo: 'Nota', numero: true, valor: nota } : { rotulo: 'Respostas', numero: true, valor: function (c) { return c.feitos + ' de ' + c.total; } }, { rotulo: 'Situação', valor: function (c) { return feitos ? c.ruins ? K.etiqueta(c.ruins === 1 ? '1 não conforme' : c.ruins + ' não conformes', 'alerta') : K.etiqueta('Tudo certo', 'certo') : c.atrasado ? K.etiqueta('Atrasado', 'erro') : c.previsto === hoje ? K.etiqueta('Hoje', 'alerta') : ''; } }] });
        });
      }
    }
    function comecar(o) {
      var ms = o.modelos.filter(function (m) { return !m.uso; });
      if (!ms.length) return K.aviso(admin() ? 'Crie antes um modelo, em Modelos de checklist.' : 'Ainda não há modelo de checklist. Fale com quem administra.', true);
      K.editar({ titulo: 'Começar checklist', rota: 'checklists.iniciar', acao: 'Começar', feito: 'Checklist aberto.', valores: { modeloId: ms[0].id, previsto: K.hoje() }, aoSalvar: function (c) { abrir(c.id, c); }, campos: [{ nome: 'modeloId', rotulo: 'Checklist', obrigatorio: true, opcoes: ms.map(function (m) { return { valor: m.id, rotulo: m.nome }; }) }, { nome: 'assunto', rotulo: 'Sobre o quê', limite: 120, ajuda: 'Exemplo: Ordem 12, carro branco, sala 3.' }, { nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', itens: o.clientes.map(function (c) { return { id: c.id, nome: c.nome, detalhe: '' }; }) }, { nome: 'previsto', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }].concat(responsavel(o)) });
    }
    function abrir(id, pronto) { K.carregar(lugar(), function () { return pronto ? Promise.resolve(pronto) : K.api('checklists.obter', { id: id }); }, tela, { memoria: false, reserva: true }); scrollTo(0, 0); }
    function tela(c) {
      var aberto = c.situacao === 'ABERTO', edita = aberto && pode(), p = edita ? preencher(c) : null;
      function encerrar(para, titulo, texto, acao) { return K.botao(acao, function () { K.pedirMotivo({ titulo: titulo, texto: texto, rota: 'checklists.encerrar', dados: { id: c.id, para: para }, acao: acao, feito: function (r) { if (para === 'ABERTO') abrir(c.id, r); else lista(); K.aviso(para === 'ABERTO' ? 'Checklist reaberto.' : 'Checklist cancelado.'); } }); }, para === 'ABERTO' ? '' : 'perigo'); }
      return el('div', { class: 'pilha ck-tela' }, el('div', {}, K.botao('Voltar', lista, 'liso'), K.topo(c.nome, [c.assunto, c.clienteNome, aberto ? data(c.previsto) : 'Concluído em ' + K.formato.dataHora(c.fim) + ' por ' + c.feitoPor].filter(Boolean).join(', '))),
        aberto ? null : el('dl', { class: 'numeros quadro painel' }, el('div', {}, el('dt', {}, 'Nota'), el('dd', {}, nota(c) || 'Sem nota')), el('div', {}, el('dt', {}, 'Não conformes'), el('dd', {}, String(c.ruins || 0)))),
        edita ? K.faixaFila(fila) : null, p ? p.elemento : mostrar(c), !aberto && c.pendencias.length ? el('section', { class: 'quadro ck-secao' }, el('h2', {}, 'Pendências'), el('ul', { class: 'pagos com-margem' }, c.pendencias.map(function (x) { return el('li', {}, el('span', {}, x.oQue, el('small', {}, [x.equipeNome, data(x.prazo)].filter(Boolean).join(', '))), etiquetaPendencia(x)); }))) : null,
        el('div', { class: 'acoes' }, el('div', { class: 'esquerda acoes' }, admin() ? aberto ? encerrar('CANCELADO', 'Cancelar o checklist?', 'Ele sai da lista. O que foi respondido continua guardado.', 'Cancelar checklist') : c.entidade ? null : encerrar('ABERTO', 'Reabrir o checklist?', 'As pendências já criadas continuam como estão.', 'Reabrir') : null), K.botao('Baixar PDF', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('checklists.pdf', { id: c.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }), edita ? K.botao('Concluir', function (ev) { concluir(c, p, ev.currentTarget); }, 'principal') : null));
    }
    function concluir(c, p, botao) {
      if (p.mostrarFalta()) return;
      var ruins = p.ruins(), gravar = K.gravador('checklists.concluir');
      function ir(pend) { return fila.enviar().then(function () { var f = fila.pendentes(); if (f.faltam || f.erros.length) throw new Error(f.erros.length ? 'Uma resposta não foi aceita. Veja o aviso no alto.' : 'Sem internet. As respostas estão guardadas no aparelho; conclua quando ela voltar.'); return gravar({ id: c.id, pendencias: pend }); }).then(function (r) { K.aviso('Checklist concluído.'); abrir(c.id, r); }); }
      if (!ruins.length) return K.ocupar(botao, function () { return ir([]).catch(function (e) { K.aviso(e.message, true); }); });
      comOpcoes('checklists.opcoes', function (o) {
        var padrao = new Date(Date.parse(K.hoje()) + o.prazoDias * 864e5).toISOString().slice(0, 10), linhas = ruins.map(function (x, k) {
          var cria = el('input', { type: 'checkbox', id: 'pd-' + k }), oQue = el('input', { class: 'entrada', value: x.oQue, maxlength: 300, 'aria-label': 'O que resolver' }), quem = el('select', { class: 'entrada', 'aria-label': 'Responsável' }, el('option', { value: '' }, 'Sem responsável'), o.equipe.map(function (e) { return el('option', { value: e.id }, e.nome); })), prazo = el('input', { type: 'date', class: 'entrada', value: padrao, 'aria-label': 'Prazo' }); cria.checked = true;
          return { e: el('fieldset', { class: 'secao pilha' }, el('label', { class: 'marcar', for: 'pd-' + k }, cria, 'Criar pendência'), oQue, el('div', { class: 'linha' }, o.equipe.length ? el('div', {}, quem) : null, el('div', {}, prazo))), ler: function () { return cria.checked ? { itemId: x.itemId, oQue: oQue.value.trim(), equipeId: quem.value, prazo: prazo.value } : null; } };
        });
        var j = K.janela('O que não está conforme', [el('p', { class: 'vago' }, 'Cada item vira uma pendência para ser resolvida até o prazo.'), linhas.map(function (l) { return l.e; }), el('div', { class: 'acoes' }, K.botao('Concluir checklist', function (ev) { K.ocupar(ev.currentTarget, function () { return ir(linhas.map(function (l) { return l.ler(); }).filter(Boolean)).then(j.fechar).catch(function (e) { K.aviso(e.message, true); }); }); }, 'principal'))]);
      })();
    }
  }

  /* ---------- Pendências ---------- */
  function etiquetaPendencia(p) { return p.atrasada ? K.etiqueta('Fora do prazo', 'erro') : { ABERTA: K.etiqueta('Aberta', 'alerta'), RESOLVIDA: K.ajuste('checklist.conferir') ? K.etiqueta('Para conferir', 'alerta') : K.etiqueta('Resolvida', 'certo'), CONFERIDA: K.etiqueta('Conferida', 'certo'), CANCELADA: K.etiqueta('Cancelada') }[p.situacao]; }
  function telaPendencias(area) {
    var visao = 'ABERTAS', visita = area.dataset.visita, n = 0, lugar = el('div');
    area.append(K.topo('Pendências', 'O que precisa ser resolvido, com responsável e prazo.', pode() ? K.botao('Nova pendência', comOpcoes('checklists.opcoes', function (o) { formulario(o); }), 'principal') : null), abas([['ABERTAS', 'Em aberto'], ['FEITAS', 'Resolvidas']], visao, function (v) { visao = v; ver(); }), lugar); ver();
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('pendencias.listar', { visao: visao }); }, function (r) { return K.lista({ itens: r, nome: ['pendência', 'pendências'], buscar: true, aoAbrir: abrir, vazio: { titulo: visao === 'ABERTAS' ? 'Nenhuma pendência' : 'Nada resolvido ainda', texto: visao === 'ABERTAS' ? 'O que não estiver conforme em um checklist aparece aqui.' : 'As pendências resolvidas ficam nesta lista.' }, colunas: [{ rotulo: 'O que resolver', valor: function (p) { return p.oQue; } }, { rotulo: 'Origem', valor: function (p) { return p.assunto; } }, { rotulo: 'Responsável', valor: function (p) { return p.equipeNome; } }, { rotulo: 'Prazo', curto: true, valor: function (p) { return data(p.prazo); } }, { rotulo: 'Situação', valor: etiquetaPendencia }] }); });
    }
    function formulario(o, p) { K.editar({ titulo: p ? 'Alterar pendência' : 'Nova pendência', rota: 'pendencias.salvar', acao: 'Salvar pendência', feito: 'Pendência salva.', valores: p || { prazo: new Date(Date.parse(K.hoje()) + o.prazoDias * 864e5).toISOString().slice(0, 10) }, aoSalvar: ver, campos: [{ nome: 'oQue', rotulo: 'O que resolver', tipo: 'area', obrigatorio: true, limite: 300 }, { nome: 'prazo', rotulo: 'Prazo', tipo: 'data', meia: true, obrigatorio: true }].concat(responsavel(o)) }); }
    function abrir(p) {
      var b = [], j;
      function motivo(para, titulo, texto, acao) { return K.botao(acao, function () { K.pedirMotivo({ titulo: titulo, texto: texto, rota: 'pendencias.conferir', dados: { id: p.id, para: para }, acao: acao, feito: function () { j.fechar(); ver(); K.aviso('Pendência atualizada.'); } }); }, para === 'CANCELADA' ? 'perigo' : ''); }
      if (pode() && p.situacao === 'ABERTA') b.push(K.botao('Resolver', function () { resolver(p, function () { j.fechar(); ver(); }); }, 'principal'), K.botao('Alterar', comOpcoes('checklists.opcoes', function (o) { j.fechar(); formulario(o, p); })));
      if (admin()) { if (p.situacao === 'ABERTA') b.push(motivo('CANCELADA', 'Cancelar a pendência?', 'Ela sai da lista sem ser resolvida.', 'Cancelar pendência')); else { if (p.situacao === 'RESOLVIDA' && K.ajuste('checklist.conferir')) b.push(K.botao('Está certo', K.executar('pendencias.conferir', { id: p.id, para: 'CONFERIDA' }, function () { j.fechar(); ver(); K.aviso('Pendência conferida.'); }), 'principal')); b.push(motivo('ABERTA', 'Devolver a pendência?', 'Ela volta para a lista do que falta resolver.', 'Devolver')); } }
      j = K.janela('Pendência', [el('p', {}, el('strong', {}, p.oQue)), K.fichas([['Situação', etiquetaPendencia(p)], ['Origem', p.assunto], ['Responsável', p.equipeNome], ['Prazo', data(p.prazo)], ['O que foi feito', p.solucao], ['Resolvida', p.resolvidoEm ? K.formato.dataHora(p.resolvidoEm) + ', por ' + p.resolvidoPor : ''], ['Motivo', p.motivo]]), (p.fotos || []).length ? K.fotos(p.fotos, { imagem: function (id) { return K.api('pendencias.imagem', { id: id }); }, auto: true }) : null, b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null]);
    }
    function resolver(p, feito) {
      var fotos = [], lugarFotos = el('div'), bt = K.botaoFoto('Tirar foto', function (u) { if (fotos.length >= 3) return K.aviso('Até 3 fotos.', true); fotos.push({ ref: 'p' + Date.now() + Math.random().toString(36).slice(2, 8), local: u }); desenhar(); });
      function desenhar() { lugarFotos.replaceChildren(fotos.length ? K.fotos(fotos, { tirar: function (ref) { fotos = fotos.filter(function (f) { return f.ref !== ref; }); desenhar(); } }) : ''); }
      K.editar({ titulo: 'Resolver pendência', antes: el('p', {}, p.oQue), rota: 'pendencias.resolver', acao: 'Marcar como resolvida', feito: 'Pendência resolvida.', aoSalvar: feito, preparar: function (d) { return { id: p.id, solucao: d.solucao, fotos: fotos.map(function (f) { return { ref: f.ref, base64: f.local.slice(f.local.indexOf(',') + 1) }; }) }; }, campos: [{ nome: 'solucao', rotulo: 'O que foi feito', tipo: 'area', obrigatorio: true, limite: 500 }, { nome: 'fotos', rotulo: 'Foto da solução', tipo: 'proprio', criar: function () { return { elemento: el('div', { class: 'pilha', tabindex: '-1' }, lugarFotos, el('div', {}, bt)), ler: function () { return fotos.length; } }; } }] });
    }
  }

  /* ---------- Modelos ---------- */
  function quando(m) { var r = m.repetir || {}; return r.cada === 'DIA' ? 'Todos os dias' : r.cada === 'SEMANA' ? r.dias.map(function (d) { return SEMANA[d]; }).join(', ') : r.cada === 'MES' ? 'Todo dia ' + r.dia : ''; }
  function telaModelos(area) {
    var o = null, atualizar;
    area.append(K.topo('Modelos de checklist', 'As perguntas de cada conferência da empresa.', K.botao('Novo modelo', function () { if (o) editor(); }, 'principal')));
    atualizar = K.carregar(area, function () { return K.api('checklists.modelos'); }, function (r) { o = r; var usos = {}; r.usos.forEach(function (u) { usos[u.valor] = u.rotulo; });
      return K.lista({ itens: r.modelos, nome: ['modelo', 'modelos'], aoAbrir: editor, vazio: { titulo: 'Nenhum modelo', texto: 'Exemplo: abertura da loja, limpeza da cozinha, entrega do serviço.', acao: { texto: 'Novo modelo', fn: function () { editor(); } } }, colunas: [{ rotulo: 'Modelo', valor: function (m) { return m.nome; } }, { rotulo: 'Perguntas', numero: true, valor: function (m) { return String(m.itens.length); } }, { rotulo: 'Quando', valor: function (m) { return m.uso ? usos[m.uso] || 'Recurso desligado' : quando(m) || 'Quando precisar'; } }, { rotulo: 'Situação', valor: function (m) { return m.ativo ? K.etiqueta('Ativo', 'certo') : K.etiqueta('Desativado'); } }] }); });
    function opcoes(x) { return Object.keys(x).map(function (k) { return { valor: k, rotulo: x[k] }; }); }
    function editor(m) {
      var r = m && m.repetir || {}, itens = m ? JSON.parse(JSON.stringify(m.itens)) : [];
      K.editar({ titulo: m ? m.nome : 'Novo modelo', larga: true, rota: 'checklists.modeloSalvar', acao: 'Salvar modelo', feito: 'Modelo salvo.', aoSalvar: atualizar, antes: m ? el('p', { class: 'vago' }, 'Checklists que já começaram mantêm as perguntas que tinham.') : null, valores: m ? { nome: m.nome, descricao: m.descricao, uso: m.uso, cada: r.cada || 'NUNCA', dias: (r.dias || []).map(String), dia: r.dia, equipeId: m.equipeId, ativo: m.ativo, itens: itens } : { cada: 'NUNCA', ativo: true, dia: 1 },
        preparar: function (d) { return { id: m && m.id, nome: d.nome, descricao: d.descricao, uso: d.uso || '', equipeId: d.equipeId, ativo: d.ativo, itens: d.itens, repetir: { cada: d.uso ? 'NUNCA' : d.cada, dias: d.dias.map(Number), dia: d.dia } }; },
        campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'descricao', rotulo: 'Para que serve', limite: 300 }, { nome: 'itens', rotulo: 'Perguntas', tipo: 'proprio', criar: function () { return perguntas(itens); } }].concat(o.usos.length ? [{ nome: 'uso', rotulo: 'Usar sozinho em', opcoes: o.usos, ajuda: 'Em branco: começa pela tela Checklists ou pela repetição.' }] : [], [{ nome: 'cada', rotulo: 'Repetição', meia: true, obrigatorio: true, opcoes: opcoes(o.cada), quando: function (d) { return !d.uso; } }, { nome: 'dia', rotulo: 'Dia do mês', tipo: 'inteiro', meia: true, obrigatorio: true, quando: function (d) { return !d.uso && d.cada === 'MES'; } }, { nome: 'dias', rotulo: 'Dias da semana', tipo: 'marcas', opcoes: SEMANA.map(function (s, n) { return { valor: String(n), rotulo: s }; }), quando: function (d) { return !d.uso && d.cada === 'SEMANA'; } }], responsavel(o), [{ nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }]) });
    }
    function perguntas(itens) {
      var corpo = el('ol', { class: 'ck-perguntas' });
      function desenhar() {
        corpo.replaceChildren.apply(corpo, itens.map(function (i, n) {
          return el('li', {}, el('span', {}, i.texto, el('small', {}, [i.secao, o.tipos[i.tipo], i.obrigatoria ? 'obrigatória' : '', i.foto && i.foto !== 'NUNCA' ? 'foto exigida' : '', i.seItem ? 'com condição' : '', i.interno ? 'interna' : ''].filter(Boolean).join(', '))), el('span', { class: 'lado' }, n ? K.botaoIcone('subir', 'Mover para cima: ' + i.texto, function () { if (i.seItem === itens[n - 1].id) return K.aviso('Esta pergunta depende da anterior.', true); itens.splice(n - 1, 0, itens.splice(n, 1)[0]); desenhar(); }) : null, K.botao('Alterar', function () { pergunta(i); }, 'liso'), K.botaoIcone('fechar', 'Remover: ' + i.texto, function () { if (itens.some(function (x) { return x.seItem === i.id; })) return K.aviso('Outra pergunta depende desta. Mude a condição dela antes.', true); itens.splice(n, 1); desenhar(); })));
        }));
      }
      function valores(i) { return !i ? [] : i.tipo === 'CONFORME' ? opcoes(RESP) : i.tipo === 'SIM_NAO' ? [{ valor: 'SIM', rotulo: 'Sim' }, { valor: 'NAO', rotulo: 'Não' }] : i.tipo === 'ESCOLHA' ? i.opcoes.map(function (x) { return { valor: x, rotulo: x }; }) : []; }
      function pergunta(i) {
        var n = i ? itens.indexOf(i) : itens.length, pais = itens.slice(0, n).filter(function (x) { return valores(x).length; }), conds = [], ultima = itens[itens.length - 1], j;
        pais.forEach(function (p) { valores(p).forEach(function (v) { conds.push({ valor: p.id + '|' + v.valor, rotulo: p.texto + ': ' + v.rotulo }); }); });
        function tipo() { var t = Array.prototype.slice.call(arguments); return function (d) { return t.indexOf(d.tipo) >= 0; }; }
        var f = K.formulario([{ nome: 'texto', rotulo: 'Pergunta', obrigatorio: true, limite: 200 }, { nome: 'tipo', rotulo: 'Resposta', meia: true, obrigatorio: true, opcoes: opcoes(o.tipos) }, { nome: 'secao', rotulo: 'Parte', meia: true, limite: 60, sugestoes: itens.map(function (x) { return x.secao; }).filter(function (s, k, a) { return s && a.indexOf(s) === k; }), ajuda: 'Junta as perguntas de um mesmo assunto.' }, { nome: 'opcoes', rotulo: 'Opções', obrigatorio: true, quando: tipo('ESCOLHA'), ajuda: 'Separe por vírgula.' }, { nome: 'min', rotulo: 'Mínimo aceito', tipo: 'numero', meia: true, quando: tipo('NUMERO') }, { nome: 'max', rotulo: 'Máximo aceito', tipo: 'numero', meia: true, quando: tipo('NUMERO') }, { nome: 'unidade', rotulo: 'Unidade', meia: true, limite: 15, quando: tipo('NUMERO') },
          { nome: 'peso', rotulo: 'Peso na nota', tipo: 'inteiro', meia: true, quando: tipo('CONFORME', 'NUMERO'), ajuda: 'De 0 a 10.' }, { nome: 'foto', rotulo: 'Foto', meia: true, obrigatorio: true, opcoes: opcoes(o.fotos), quando: function (d) { return d.tipo !== 'FOTO' && d.tipo !== 'ASSINATURA'; } }, { nome: 'condicao', rotulo: 'Só aparece se', opcoes: conds, quando: function () { return conds.length > 0; }, ajuda: 'Em branco: aparece sempre.' }, { nome: 'ajuda', rotulo: 'Orientação para quem preenche', limite: 300 }, { nome: 'obrigatoria', rotulo: 'Resposta obrigatória', tipo: 'booleano', meia: true }, { nome: 'interno', rotulo: 'Interna: o cliente não vê', tipo: 'booleano', meia: true }],
          { valores: i ? Object.assign({}, i, { opcoes: (i.opcoes || []).join(', '), condicao: i.seItem ? i.seItem + '|' + i.seValor : '', foto: i.foto || 'NUNCA' }) : { tipo: 'CONFORME', secao: ultima ? ultima.secao : '', peso: 1, foto: 'NUNCA', obrigatoria: true }, acao: i ? 'Aplicar' : 'Adicionar pergunta', enviar: function (d) {
            var c = d.condicao ? d.condicao.split('|') : [], x = { id: i ? i.id : Math.random().toString(36).slice(2, 10).padEnd(8, '0'), texto: d.texto, tipo: d.tipo, secao: d.secao, ajuda: d.ajuda, obrigatoria: d.obrigatoria, interno: d.interno, foto: d.foto, peso: d.peso, unidade: d.unidade, min: d.min === '' ? null : K.lerNumero(d.min), max: d.max === '' ? null : K.lerNumero(d.max), opcoes: d.opcoes.split(',').map(function (s) { return s.trim(); }).filter(Boolean), seItem: c[0] || '', seValor: c.slice(1).join('|') };
            if (i) itens[n] = x; else itens.push(x); desenhar(); j.fechar();
          } });
        j = K.janela(i ? 'Alterar pergunta' : 'Nova pergunta', f);
      }
      desenhar();
      return { elemento: el('div', { tabindex: '-1' }, corpo, K.botao('Adicionar pergunta', function () { pergunta(); }, 'liso')), ler: function () { return itens.slice(); } };
    }
  }

  K.modulo({ nome: 'checklist', tabelas: { CHECKLIST_MODELOS: 'Modelos de checklist', CHECKLISTS: 'Checklists', CHECKLIST_PENDENCIAS: 'Pendências' }, acoes: { RESPONDER: 'Respondeu', FOTO: 'Enviou foto', TIRAR_FOTO: 'Tirou foto', RESOLVER: 'Resolveu', CONFERIR: 'Conferiu', DEVOLVER: 'Devolveu' }, telas: [
    { rota: 'checklists', manter: function () { K.manter('checklists.listar', { visao: 'ABERTOS' }).then(function (r) { return K.manterVarias('checklists.obter', r.slice(0, 10).map(function (c) { return { id: c.id }; })); }).catch(function () { /* busca ao abrir */ }); }, grupo: 'Conferência', titulo: 'Checklists', icone: 'conferir', mostrar: telaChecklists }, { rota: 'pendencias', grupo: 'Conferência', titulo: 'Pendências', icone: 'pendencia', mostrar: telaPendencias }, { rota: 'checklist-modelos', grupo: 'Conferência', titulo: 'Modelos de checklist', icone: 'modelo', perfis: ['ADMIN'], mostrar: telaModelos }] });
})();
;
/* checklist_semrede.js */
/* checklist_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('checklist', function (h) {
    return [['checklists.listar', { visao: 'ABERTOS' }], ['checklists.listar', { visao: 'FEITOS' }], ['checklists.modelos'], ['checklists.opcoes'], ['pendencias.listar', { visao: 'ABERTAS' }], ['pendencias.listar', { visao: 'FEITAS' }]];
  }, function (h, ler) {
    return ler('checklists.listar', { visao: 'ABERTOS' }).slice(0, 30).concat(ler('checklists.listar', { visao: 'FEITOS' }).slice(0, 15)).map(function (c) { return ['checklists.obter', { id: c.id }]; });
  });
})();
;
/* documentos.js */
/* documentos.js — modelos, preenchimento, emissão em PDF e via assinada. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  var SITUACAO = { RASCUNHO: ['Rascunho', 'alerta'], EMITIDO: ['Emitido', ''], ASSINADO: ['Assinado', 'certo'], CANCELADO: ['Cancelado', 'erro'] };
  var LIMITE = 10 * 1024 * 1024, TEXTO_MAX = 30000;
  function erro(e) { K.aviso(e.message, true); }
  function etiqueta(x) { var s = SITUACAO[x.situacao]; return el('span', { class: 'etiqueta ' + s[1] }, s[0]); }
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }
  function resumo(x) { return { id: x.id, titulo: x.titulo, clienteId: x.clienteId, clienteNome: x.clienteNome, data: x.data, situacao: x.situacao }; }

  /** As mesmas regras do PDF: "# " título, "## " subtítulo, "---" linha; linha em branco separa parágrafos. */
  function folha(texto) {
    var partes = [], p = [];
    function trecho(l) { return l.split(/(\[A PREENCHER[^\]]*\])/).map(function (t) { return /^\[A PREENCHER/.test(t) ? el('mark', {}, t) : t; }); }
    function fechar() { if (p.length) partes.push(el('p', {}, p.map(function (l, i) { return [i ? el('br') : null, trecho(l)]; }))); p = []; }
    texto.replace(/\r/g, '').split('\n').forEach(function (l) {
      var m = /^(##?) +(.+)$/.exec(l);
      if (m) { fechar(); partes.push(el(m[1] === '#' ? 'h3' : 'h4', {}, trecho(m[2]))); }
      else if (/^-{3,}\s*$/.test(l)) { fechar(); partes.push(el('hr')); }
      else if (l.trim()) p.push(l); else fechar();
    });
    fechar();
    return el('div', { class: 'folha', tabindex: '0', role: 'document', 'aria-label': 'Texto do documento' }, partes);
  }

  function baixar(id, assinado) {
    return function (ev) {
      K.ocupar(ev.currentTarget, function () {
        return K.api('documentos.arquivo', { id: id, assinado: !!assinado }).then(function (a) {
          var bytes = Uint8Array.from(atob(a.base64), function (c) { return c.charCodeAt(0); }), url = URL.createObjectURL(new Blob([bytes], { type: a.tipo }));
          var link = el('a', { href: url, download: a.nome, hidden: true }); document.body.append(link); link.click(); link.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        }).catch(erro);
      });
    };
  }

  /* ---------- Documento ---------- */
  function abrir(id, tabela) {
    var espera = K.janela('Documento', el('p', { role: 'status' }, 'Carregando…'));
    return K.api('documentos.obter', { id: id }).then(function (x) { if (!espera.elemento.isConnected) return; espera.fechar(); mostrar(x, tabela); }).catch(function (e) { espera.fechar(); erro(e); });
  }
  function mostrar(x, tabela) {
    var admin = K.pode('documentos', 'TUDO'), botoes = [], j;
    function mudou(n, texto) { n.clienteWhatsapp = x.clienteWhatsapp; tabela.trocar(resumo(n)); K.aviso(texto); j.fechar(); mostrar(n, tabela); }
    if (x.situacao === 'RASCUNHO') {
      var emitir = K.gravador('documentos.emitir'), excluir = K.gravador('documentos.excluir');
      botoes.push(K.botao('Emitir', function (ev) {
        var b = ev.currentTarget;
        K.confirmar('Emitir o documento?', 'O PDF é gerado e o texto não poderá mais ser alterado. Confira antes de emitir.', 'Emitir').then(function (sim) { if (sim) K.ocupar(b, function () { return emitir({ id: x.id }).then(function (n) { mudou(n, 'Documento emitido.'); }).catch(erro); }); });
      }, 'principal'), K.botao('Editar o texto', function () { j.fechar(); editarTexto(x, tabela); }), K.botao('Excluir rascunho', function (ev) {
        var b = ev.currentTarget;
        K.confirmar('Excluir o rascunho?', x.titulo + ', de ' + x.clienteNome + '.', 'Excluir', true).then(function (sim) { if (sim) K.ocupar(b, function () { return excluir({ id: x.id }).then(function () { j.fechar(); tabela.retirar(x.id); K.aviso('Rascunho excluído.'); }).catch(erro); }); });
      }, 'perigo'));
      if (x.pendentes.length) botoes[0].disabled = true;
    } else {
      botoes.push(K.botao('Baixar o PDF', baixar(x.id), x.assinadoId ? '' : 'principal'));
      if (x.assinadoId) botoes.unshift(K.botao('Baixar a via assinada', baixar(x.id, true), 'principal'));
      if (x.situacao !== 'CANCELADO') {
        if (x.clienteWhatsapp) botoes.push(el('a', { class: 'botao', target: '_blank', rel: 'noopener', href: 'https://wa.me/' + x.clienteWhatsapp + '?text=' + encodeURIComponent('Olá, ' + x.clienteNome.split(' ')[0] + '! Segue o documento "' + x.titulo + '", ' + x.id + '. ' + window.MARCA.nome) }, 'Abrir no WhatsApp'));
        botoes.push(K.botao(x.assinadoId ? 'Trocar a via assinada' : 'Anexar a via assinada', function () { j.fechar(); anexar(x, tabela, mudou); }));
        if (admin) botoes.push(K.botao('Cancelar documento', function () {
          var gravar = K.gravador('documentos.cancelar'); j.fechar();
          var c = K.janela('Cancelar documento', [el('p', {}, x.titulo + ', de ' + x.clienteNome + '. O registro e os arquivos continuam guardados.'), K.formulario([{ nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 300 }], { acao: 'Cancelar documento', enviar: function (d) { return gravar({ id: x.id, motivo: d.motivo }).then(function (n) { c.fechar(); mudou(n, 'Documento cancelado.'); }); } })]);
        }, 'perigo'));
      }
    }
    j = K.janela(x.titulo, [
      el('dl', { class: 'fichas' }, [['Cliente', x.clienteNome], ['Número', x.id], ['Data', data(x.data)], ['Situação', etiqueta(x)], x.motivo ? ['Motivo', x.motivo] : null].filter(Boolean).map(function (f) { return [el('dt', {}, f[0]), el('dd', {}, f[1])]; })),
      x.pendentes.length ? el('p', { class: 'recado alerta' }, 'Falta preencher: ' + x.pendentes.join(', ') + '. Complete no texto para poder emitir.') : null,
      el('div', { class: 'acoes', style: 'justify-content:flex-start' }, botoes),
      x.situacao !== 'RASCUNHO' && x.situacao !== 'CANCELADO' && x.clienteWhatsapp ? el('p', { class: 'ajuda' }, 'O WhatsApp abre com a mensagem pronta; anexe o PDF baixado na conversa.') : null,
      folha(x.texto)]);
  }

  function editarTexto(x, tabela) {
    var j, gravar = K.gravador('documentos.salvar'), f = K.formulario([{ nome: 'titulo', rotulo: 'Título', obrigatorio: true, limite: 150 }, campoTexto()], { valores: x, acao: 'Salvar rascunho', enviar: function (d) {
      return gravar(Object.assign(x.id ? { id: x.id } : { clienteId: x.clienteId, modeloId: x.modeloId, data: x.data, campos: x.campos }, d)).then(function (n) { n.clienteWhatsapp = x.clienteWhatsapp; tabela.trocar(resumo(n)); j.fechar(); K.aviso('Rascunho salvo.'); return x.id ? mostrar(n, tabela) : abrir(n.id, tabela); });
    } });
    j = K.janela(x.id ? 'Editar o texto' : 'Conferir o texto', [x.pendentes && x.pendentes.length ? el('p', { class: 'recado alerta' }, 'Falta preencher: ' + x.pendentes.join(', ') + '. Procure por [A PREENCHER] no texto.') : null, f],
      { podeFechar: function () { return !x.id || f.alterado() ? K.confirmar('Descartar o que foi feito?', 'O rascunho ainda não foi salvo.', 'Descartar', true) : true; } });
  }
  function campoTexto(ajuda) { return { nome: 'texto', rotulo: 'Texto', tipo: 'area', obrigatorio: true, limite: TEXTO_MAX, ajuda: (ajuda ? ajuda + ' ' : '') + 'Comece a linha com # para título e ## para subtítulo. Uma linha com --- faz um traço.' }; }

  function anexar(x, tabela, mudou) {
    var gravar = K.gravador('documentos.anexarAssinado'), recado = el('p', { class: 'recado', role: 'alert', hidden: true }), campo = el('input', { type: 'file', class: 'entrada', id: 'doc-assinado', accept: 'application/pdf,image/png,image/jpeg' });
    function falhou(t) { recado.textContent = t; recado.hidden = false; }
    var j = K.janela('Via assinada', [el('p', {}, x.titulo + ', de ' + x.clienteNome + '. ' + (x.assinadoId ? 'O arquivo novo passa a valer no lugar do atual.' : 'Envie o documento digitalizado ou com assinatura eletrônica.')),
      el('div', { class: 'campo' }, el('label', { for: 'doc-assinado' }, 'Arquivo'), campo, el('p', { class: 'ajuda' }, 'PDF, JPG ou PNG, com até 10 MB.')), recado,
      el('div', { class: 'acoes' }, K.botao('Anexar', function (ev) {
        var a = campo.files[0]; recado.hidden = true;
        if (!a) return falhou('Escolha o arquivo.');
        if (['application/pdf', 'image/png', 'image/jpeg'].indexOf(a.type) < 0) return falhou('Use um arquivo PDF, JPG ou PNG.');
        if (a.size > LIMITE) return falhou('O arquivo tem mais de 10 MB. Digitalize com qualidade menor.');
        K.ocupar(ev.currentTarget, function () {
          return new Promise(function (ok, nao) { var l = new FileReader(); l.onload = function () { ok(l.result.slice(l.result.indexOf(',') + 1)); }; l.onerror = function () { nao(new Error('Não foi possível ler o arquivo.')); }; l.readAsDataURL(a); })
            .then(function (b64) { return gravar({ id: x.id, tipo: a.type, base64: b64 }); }).then(function (n) { j.fechar(); mudou(n, 'Via assinada anexada.'); }).catch(function (e) { falhou(e.message); });
        });
      }, 'principal'))]);
  }

  /* ---------- Novo: cliente e modelo, depois o que falta, depois o texto ---------- */
  function novo(tabela) {
    var espera = K.janela('Novo documento', el('p', { role: 'status' }, 'Carregando clientes e modelos…'));
    Promise.all([K.api('clientes.listar'), K.api('modelosDocumento.listar')]).then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var modelos = r[1].filter(function (m) { return m.ativo; }), porTexto = {};
      if (!modelos.length) return K.aviso('Cadastre um modelo antes de criar o documento.', true);
      if (!r[0].length) return K.aviso('Cadastre o cliente antes de criar o documento.', true);
      r[0].forEach(function (c) { porTexto[c.nome + (c.whatsapp ? ', ' + K.formato.telefone(c.whatsapp) : ' (' + c.id + ')')] = c; });
      var j = K.janela('Novo documento', K.formulario([
        { nome: 'cliente', rotulo: 'Cliente', obrigatorio: true, limite: 160, sugestoes: Object.keys(porTexto).sort(), ajuda: 'Escolha na lista. Cliente novo é cadastrado em Clientes.' },
        { nome: 'modeloId', rotulo: 'Modelo', obrigatorio: true, opcoes: modelos.map(function (m) { return { valor: m.id, rotulo: m.nome }; }) }, { nome: 'data', rotulo: 'Data do documento', tipo: 'data', obrigatorio: true }
      ], { valores: { data: hoje(), modeloId: modelos.length === 1 ? modelos[0].id : '' }, acao: 'Continuar', enviar: function (d) {
        var c = porTexto[d.cliente], e;
        if (!c) { e = new Error('Cliente: escolha um nome da lista.'); e.codigo = 'VALIDACAO'; throw e; }
        var pedido = { clienteId: c.id, modeloId: d.modeloId, data: d.data };
        return K.api('documentos.preparar', pedido).then(function (p) { return p.campos.length ? (j.fechar(), perguntar(pedido, p, tabela)) : montar(pedido, {}, tabela).then(j.fechar); });
      } }));
    }).catch(function (e) { espera.fechar(); erro(e); });
  }
  function perguntar(pedido, p, tabela) {
    var valores = {}, campos = p.campos.map(function (c, i) { valores['c' + i] = c.valor; return { nome: 'c' + i, rotulo: c.rotulo, limite: 2000 }; });
    var j = K.janela(p.titulo + ' para ' + p.clienteNome, [el('p', { class: 'vago' }, 'O que ficar em branco aparece marcado no texto, para completar depois.'), K.formulario(campos, { valores: valores, acao: 'Montar o texto', enviar: function (d) {
      var v = {}; p.campos.forEach(function (c, i) { v[c.chave] = d['c' + i]; });
      return montar(pedido, v, tabela).then(j.fechar);
    } })]);
  }
  function montar(pedido, campos, tabela) {
    return K.api('documentos.montar', Object.assign({ campos: campos }, pedido)).then(function (m) { editarTexto(Object.assign({ campos: campos, titulo: m.titulo, texto: m.texto, pendentes: m.pendentes }, pedido), tabela); });
  }

  /* ---------- Tela ---------- */
  function tela(area) {
    var visita = area.dataset.visita, lista = el('section', { 'data-visita': visita });
    area.append(K.topo('Documentos', '', K.botao('Novo documento', function () { novo(tabela); }, 'principal')), lista);
    var tabela = K.registros(lista, { buscar: function () { return K.api('documentos.listar'); }, ordenar: function (a, b) { return a.data + a.id < b.data + b.id ? 1 : -1; }, lista: {
      nome: ['documento', 'documentos'], buscar: true, aoAbrir: function (x) { abrir(x.id, tabela); }, vazio: { titulo: 'Nenhum documento', texto: 'Escolha um cliente e um modelo: o sistema preenche os dados que já conhece.' }, colunas: [
        { rotulo: 'Cliente', valor: function (x) { return x.clienteNome; } }, { rotulo: 'Documento', valor: function (x) { return x.titulo; } }, { rotulo: 'Número', valor: function (x) { return x.id; } }, { rotulo: 'Data', valor: function (x) { return data(x.data); } }, { rotulo: 'Situação', valor: etiqueta }] } });
    if (K.usuario().perfil !== 'ADMIN') return;
    var modelos = el('section', { class: 'pilha', style: 'margin-top:2.5rem', 'data-visita': visita });
    function abrirModelo(m) {
      K.editar({ titulo: m ? m.nome : 'Novo modelo', rota: 'modelosDocumento.salvar', acao: 'Salvar modelo', feito: 'Modelo salvo.', valores: m || { ativo: true, ordem: 0 }, aoSalvar: function (r) { catalogo.trocar(r); }, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 },
        campoTexto('Entre chaves, o sistema preenche: {nome} {whatsapp} {email} {empresa} {endereco_empresa} {cidade} {data} {data_extenso} {numero}. Qualquer outro nome, como {valor} ou {CPF do cliente}, é perguntado na hora; os que terminam com "do cliente" ficam lembrados. Contratos devem ser revisados por um advogado antes do uso.'),
        { nome: 'ordem', rotulo: 'Ordem', tipo: 'inteiro', obrigatorio: true, ajuda: 'Os números menores aparecem primeiro.' }, { nome: 'ativo', rotulo: 'Disponível para uso', tipo: 'booleano' }] });
    }
    modelos.append(el('div', { class: 'topo', style: 'margin:0' }, el('h2', {}, 'Modelos'), K.botao('Novo modelo', function () { abrirModelo(); })));
    area.append(modelos);
    var catalogo = K.registros(modelos, { buscar: function () { return K.api('modelosDocumento.listar'); }, ordenar: function (a, b) { return a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: { nome: ['modelo', 'modelos'], aoAbrir: abrirModelo, vazio: { titulo: 'Nenhum modelo cadastrado', texto: 'Escreva o texto uma vez e use com qualquer cliente: recibo, declaração, contrato.' }, colunas: [
      { rotulo: 'Nome', valor: function (m) { return m.nome; } }, { rotulo: 'Versão', valor: function (m) { return String(m.versao); } }, { rotulo: 'Uso', valor: function (m) { return el('span', { class: 'etiqueta ' + (m.ativo ? 'certo' : '') }, m.ativo ? 'Disponível' : 'Fora de uso'); } }] } });
  }
  K.modulo({ nome: 'documentos', tabelas: { DOCUMENTOS: 'Documentos', MODELOS_DOCUMENTO: 'Modelos de documento' }, acoes: { EMITIR: 'Emitiu', ASSINAR: 'Anexou a via assinada' }, telas: [{ rota: 'documentos', grupo: 'Cadastros', titulo: 'Documentos', icone: 'arquivo', mostrar: tela }] });
})();
;
/* documentos_semrede.js */
/* documentos_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('documentos', function (h) {
    return [['documentos.listar'], ['modelosDocumento.listar']];
  }, function (h, ler) {
    return ler('documentos.listar').slice(0, 40).map(function (d) { return ['documentos.obter', { id: d.id }]; });
  });
})();
;
/* relatorios.js */
/* relatorios.js — números do período, montados com os blocos que cada módulo envia. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }
  function mostrar(v, emReais) { return emReais ? dinheiro(v) : typeof v === 'number' ? v.toLocaleString('pt-BR') : v; }
  function bloco(b) {
    return el('section', { class: 'pilha relatorio' }, el('h2', {}, b.titulo), el('dl', { class: 'numeros' }, b.numeros.map(function (n) { return el('div', {}, el('dt', {}, n.rotulo), el('dd', {}, mostrar(n.valor, n.dinheiro), n.detalhe ? el('small', {}, n.detalhe) : null)); })),
      b.tabela && b.tabela.linhas.length ? K.lista({ itens: b.tabela.linhas, nome: b.tabela.nome, colunas: b.tabela.colunas.map(function (c, i) { return { rotulo: c.rotulo, numero: i > 0, valor: function (l) { return mostrar(l[i], c.dinheiro); } }; }) }) : null);
  }
  function tela(area) {
    var visita = area.dataset.visita, h = hoje(), lugar = el('div'), pedido = 0;
    var de = el('input', { type: 'date', class: 'entrada', id: 'rel-de' }), ate = el('input', { type: 'date', class: 'entrada', id: 'rel-ate' });
    function mes(n) { // mês inteiro: o atual inclui o que já está marcado até o fim
      var a = new Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1 + n, 1)), b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0));
      de.value = a.toISOString().slice(0, 10); ate.value = b.toISOString().slice(0, 10); ver();
    }
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++pedido);
      if (de.value && ate.value) K.carregar(lugar, function () { return K.api('relatorios.periodo', { de: de.value, ate: ate.value }); }, function (r) { return el('div', { class: 'relatorios' }, r.blocos.map(bloco)); });
    }
    de.onchange = ate.onchange = ver;
    area.append(K.topo('Relatórios'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'rel-de' }, 'De'), de), el('div', {}, el('label', { for: 'rel-ate' }, 'Até'), ate), el('div', { class: 'acoes periodo-atalhos' }, K.botao('Este mês', function () { mes(0); }), K.botao('Mês passado', function () { mes(-1); }))), lugar);
    mes(0);
  }
  K.modulo({ nome: 'relatorios', telas: [{ rota: 'relatorios', grupo: 'Gestão', titulo: 'Relatórios', icone: 'grafico', perfis: ['ADMIN'], mostrar: tela }] });
})();
;
/* relatorios_semrede.js */
/* relatorios_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('relatorios', function (h) {
    return [['relatorios.periodo', h.mes(0)], ['relatorios.periodo', h.mes(-1)]];
  });
})();
;
/* operacoes.js */
/* operacoes.js — regras de cada lançamento. Também traz as formas de pagamento usadas pelas outras telas. */
(function () {
  'use strict';
  var K = KHN;
  K.FORMAS = [['PIX', 'Pix'], ['DINHEIRO', 'Dinheiro'], ['DEBITO', 'Cartão de débito'], ['CREDITO', 'Cartão de crédito'], ['BOLETO', 'Boleto'], ['TRANSFERENCIA', 'Transferência'], ['OUTRO', 'Outra']].map(function (f) { return { valor: f[0], rotulo: f[1] }; });
  K.nomeForma = function (v) { var f = K.FORMAS.find(function (x) { return x.valor === v; }); return f ? f.rotulo : v; };
  var ESTOQUE = [{ valor: 'NENHUM', rotulo: 'Não mexe' }, { valor: 'ENTRADA', rotulo: 'Dá entrada' }, { valor: 'SAIDA', rotulo: 'Dá baixa' }], FIN = [{ valor: 'NENHUM', rotulo: 'Não gera' }, { valor: 'RECEBER', rotulo: 'Gera conta a receber' }, { valor: 'PAGAR', rotulo: 'Gera conta a pagar' }];

  /** O que a operação provoca, em uma frase. */
  K.efeitosOperacao = function (o, efeitos) {
    var t = [];
    if (o.estoque !== 'NENHUM' && efeitos.estoque) t.push(o.estoque === 'ENTRADA' ? 'dá entrada no estoque' : 'dá baixa no estoque');
    if (o.financeiro !== 'NENHUM' && efeitos.financeiro) t.push(o.financeiro === 'RECEBER' ? 'gera conta a receber' : 'gera conta a pagar');
    if (o.comissao && efeitos.comissao) t.push('calcula a comissão');
    if (!t.length) return 'Só registra';
    t = t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0];
    return t.charAt(0).toUpperCase() + t.slice(1);
  };

  K.modulo({ nome: 'operacoes', tabelas: { OPERACOES: 'Tipos de operação' }, telas: [{ rota: 'operacoes', titulo: 'Tipos de operação', icone: 'regra', perfis: ['ADMIN'], sistema: true, mostrar: function (area) {
    area.append(K.topo('Tipos de operação', 'O que cada lançamento provoca. A mudança vale para os próximos; o que já foi lançado não se altera.', K.botao('Nova operação', function () { if (dados) abrir(); }, 'principal')));
    var dados = null, atualizar = K.carregar(area, function () { return K.api('operacoes.listar'); }, function (r) {
      dados = r;
      return K.lista({ itens: r.itens.map(function (o) { return Object.assign({ id: o.codigo }, o); }), nome: ['operação', 'operações'], aoAbrir: abrir, vazio: { titulo: 'Nenhuma operação', texto: 'Ative um recurso que use operações.' }, colunas: [
        { rotulo: 'Operação', valor: function (o) { return o.nome; } }, { rotulo: 'Onde é usada', valor: function (o) { return uso(o.uso); } }, { rotulo: 'O que provoca', valor: function (o) { return K.efeitosOperacao(o, r.efeitos); } },
        { rotulo: 'Situação', valor: function (o) { return K.etiqueta(o.ativo ? 'Ativa' : 'Desativada', o.ativo ? 'certo' : ''); } }] });
    });
    function uso(v) { var u = dados.usos.find(function (x) { return x.valor === v; }); return u ? u.rotulo : ''; }
    function abrir(o) {
      var campos = [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 60 }];
      if (!o) campos.push({ nome: 'uso', rotulo: 'Onde é usada', obrigatorio: true, opcoes: dados.usos });
      campos.push({ nome: 'estoque', rotulo: 'Estoque', obrigatorio: true, opcoes: ESTOQUE, ajuda: dados.efeitos.estoque ? '' : 'O recurso Estoque não está ativo: por enquanto, sem efeito.' }, { nome: 'financeiro', rotulo: 'Financeiro', obrigatorio: true, opcoes: FIN, ajuda: dados.efeitos.financeiro ? '' : 'O recurso Financeiro não está ativo: por enquanto, sem efeito.' },
        { nome: 'categoria', rotulo: 'Categoria no financeiro', limite: 60, quando: function (d) { return d.financeiro !== 'NENHUM'; } }, { nome: 'comissao', rotulo: 'Calcula comissão do responsável', tipo: 'booleano', quando: function (d) { return (o ? o.uso : d.uso) === 'VENDA'; } }, { nome: 'ativo', rotulo: 'Ativa', tipo: 'booleano' });
      K.editar({ titulo: o ? o.nome : 'Nova operação', rota: 'operacoes.salvar', acao: 'Salvar operação', feito: 'Operação salva.', campos: campos, valores: o || { estoque: 'NENHUM', financeiro: 'NENHUM', ativo: true }, preparar: function (d) { if (o) { d.codigo = o.codigo; d.uso = o.uso; } if (d.uso !== 'VENDA') d.comissao = false; return d; }, aoSalvar: atualizar });
    }
  } }] });
})();
;
/* operacoes_semrede.js */
/* operacoes_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('operacoes', function (h) {
    return [['operacoes.listar']];
  });
})();
;
/* indicadores.js */
/* indicadores.js — como a empresa vai, com comparação justa entre períodos do mesmo tamanho. */
(function () {
  'use strict';
  var K = KHN, el = K.el, MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function casas(v, n) { return v.toLocaleString('pt-BR', { maximumFractionDigits: n }); }
  function valor(v, tipo) {
    if (v === null || v === undefined) return 'Sem dados';
    if (tipo === 'dinheiro') return K.formato.dinheiro(v);
    return tipo === 'porcento' ? casas(v, 1) + '%' : tipo === 'dias' ? casas(v, 1) + (Math.abs(v) === 1 ? ' dia' : ' dias') : casas(v, 2);
  }
  /** Rótulo curto para o gráfico: 12.400 vira 12,4 mil. */
  function curto(v) { var a = Math.abs(v), s = v < 0 ? '-' : ''; return s + (a >= 1e6 ? casas(a / 1e6, 1) + ' mi' : a >= 1e4 ? casas(a / 1e3, 0) + ' mil' : a >= 1e3 ? casas(a / 1e3, 1) + ' mil' : casas(a, 0)); }
  function mudanca(i) {
    if (i.agora) return el('p', { class: 'mudanca' }, 'Neste momento');
    if (i.antes === null || i.antes === undefined || i.valor === null) return el('p', { class: 'mudanca' }, 'Sem dados para comparar');
    var dif = i.valor - i.antes, antes = ' (era ' + valor(i.antes, i.tipo) + ')';
    if (Math.abs(dif) < 0.005) return el('p', { class: 'mudanca' }, i.valor ? 'Igual ao período anterior' : 'Nada nos dois períodos');
    var bom = i.melhor ? (dif > 0) === (i.melhor === 'mais') ? 'bom' : 'ruim' : '', p = i.antes > 0 ? Math.abs(dif) / i.antes * 100 : 0;
    var quanto = i.tipo === 'porcento' ? casas(Math.abs(dif), 1) + (Math.abs(dif) < 2 ? ' ponto ' : ' pontos ') : i.tipo === 'dias' || !p || p > 999 ? valor(Math.abs(dif), i.tipo) + ' ' : casas(p, p < 10 ? 1 : 0) + '% ';
    return el('p', { class: 'mudanca' }, el('strong', { class: bom }, el('span', { class: 'seta ' + (dif > 0 ? 'sobe' : 'desce'), 'aria-hidden': 'true' }), quanto + (dif > 0 ? 'a mais' : 'a menos')), antes);
  }
  function cartao(i) {
    return el('div', { class: 'indicador' }, el('dt', {}, el('a', { href: '#/' + i.rota }, i.nome)), el('dd', { class: i.valor === null ? 'sem' : i.grave ? 'grave' : null }, valor(i.valor, i.tipo)), el('dd', { class: 'nota' }, mudanca(i), i.explica ? el('p', { class: 'ajuda' }, i.explica) : null));
  }
  function mes(m, longo) { var n = +m.slice(5, 7) - 1; return longo ? MESES[n] + ' de ' + m.slice(0, 4) : MESES[n]; }

  /** Colunas por mês a partir de uma linha de zero; negativo desce. Todo valor está escrito, então não há eixo. */
  function grafico(g) {
    var max = Math.max.apply(null, g.pontos.map(function (p) { return p[1]; }).concat(0)), min = Math.min.apply(null, g.pontos.map(function (p) { return p[1]; }).concat(0)), faixa = max - min || 1, ALTURA = 8;
    return el('figure', { class: 'grafico' }, el('figcaption', {}, g.titulo), el('ol', { class: 'colunas' }, g.pontos.map(function (p) {
      var cima = el('span', { class: 'cima' }), baixo = el('span', { class: 'baixo' }), barra = el('span', { class: 'coluna' }), v = el('span', { class: 'rotulo', 'aria-hidden': 'true' }, curto(p[1]));
      cima.style.height = max / faixa * ALTURA + 1.5 + 'rem'; baixo.style.height = min < 0 ? -min / faixa * ALTURA + 1.5 + 'rem' : '0'; barra.style.height = Math.abs(p[1]) / faixa * ALTURA + 'rem';
      por(p[1] < 0 ? baixo : cima, p[1] < 0 ? [barra, v] : [v, barra]);
      return el('li', { tabindex: '0', 'aria-label': mes(p[0], true) + ': ' + valor(p[1], g.tipo) }, cima, baixo, el('span', { class: 'mes', 'aria-hidden': 'true' }, mes(p[0])), el('span', { class: 'dica', 'aria-hidden': 'true' }, valor(p[1], g.tipo)));
    })));
  }
  function por(e, l) { l.forEach(function (x) { e.append(x); }); }
  function ranking(l) {
    var max = l.linhas.length ? l.linhas[0][1] : 1;
    return el('div', { class: 'ranking' }, el('h3', {}, l.titulo), el('ol', {}, l.linhas.map(function (x) { var b = el('span', { class: 'faixa', 'aria-hidden': 'true' }); b.style.width = Math.max(1, x[1] / max * 100) + '%'; return el('li', {}, el('span', { class: 'nome' }, x[0]), el('span', { class: 'quanto' }, valor(x[1], l.tipo)), b); })));
  }
  function bloco(b) {
    var listas = (b.listas || []).filter(function (l) { return l.linhas.length; }), g = b.graficos || [];
    return el('section', { class: 'pilha bloco-ind' }, el('h2', {}, K.termo(b.titulo)), el('div', { class: 'quadro painel' }, el('dl', { class: 'indicadores' }, b.itens.map(cartao)), g.length ? el('div', { class: 'graficos' }, g.map(grafico)) : null, listas.map(ranking)));
  }
  function data(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }
  function frase(r) { return data(r.de) + ' a ' + data(r.ate) + ', comparado com ' + data(r.antesDe) + ' a ' + data(r.antesAte) + '.'; }

  function tela(area) {
    var visita = area.dataset.visita, pedido = 0, lugar = el('div'), quais = [['MES', 'Este mês'], ['MES_PASSADO', 'Mês passado'], ['DIAS_90', '90 dias'], ['ANO', 'Este ano']];
    var botoes = quais.map(function (q) { return el('button', { type: 'button', onclick: function () { ver(q[0]); } }, q[1]); });
    function ver(qual) {
      botoes.forEach(function (b, i) { b.setAttribute('aria-pressed', String(quais[i][0] === qual)); });
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++pedido);
      K.carregar(lugar, function () { return K.api('indicadores.obter', { periodo: qual }); }, function (r) {
        return el('div', { class: 'relatorios' }, el('p', { class: 'vago' }, frase(r)), r.blocos.length ? r.blocos.map(bloco) : el('div', { class: 'quadro estado' }, el('h2', {}, 'Nenhum indicador ainda'), el('p', {}, 'Eles aparecem conforme os recursos ligados.')));
      });
    }
    area.append(K.topo('Indicadores'), el('div', { class: 'escolha-periodo', role: 'group', 'aria-label': 'Período' }, botoes), lugar);
    ver('MES');
  }
  /** Bloco da primeira tela, só para administrador. */
  K.destaques = function (area) {
    var lugar = el('section', { class: 'pilha destaques' }); lugar.dataset.visita = area.dataset.visita; area.append(lugar);
    K.api('indicadores.destaques').then(function (r) {
      if (!lugar.isConnected || !r.itens.length) return;
      por(lugar, [el('div', { class: 'secao-topo' }, el('h2', {}, 'Este mês'), el('a', { href: '#/indicadores' }, 'Ver todos os indicadores')), el('dl', { class: 'indicadores quadro painel' }, r.itens.map(cartao))]);
    }).catch(function (e) { if (!e.codigo) console.error(e); }); // o resto da tela não depende disto
  };
  K.modulo({ nome: 'inicio', telas: [{ rota: 'indicadores', titulo: 'Indicadores', icone: 'indicadores', perfis: ['ADMIN'], mostrar: tela }] });
})();
;
/* inicio.js */
/* inicio.js — primeira tela: números do dia e o que pede atenção, enviados pelos módulos ativos. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  K.modulo({ nome: 'inicio', telas: [{ rota: 'inicio', titulo: 'Início', icone: 'inicio', primeira: true, adiantar: 'inicio.obter', mostrar: function (area) {
    area.append(K.topo(new Date().toLocaleDateString('pt-BR', { timeZone: window.MARCA.fuso, weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, function (c) { return c.toUpperCase(); })));
    K.carregar(area, function () { return K.api('inicio.obter'); }, function (r) {
      if (!r.numeros.length && !r.avisos.length) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Tudo em dia'), el('p', {}, 'Os números e avisos aparecem aqui conforme o sistema é usado.'));
      return el('div', { class: 'inicio-painel' },
        r.numeros.length ? el('dl', { class: 'numeros quadro painel' }, r.numeros.map(function (n) { return el('div', {}, el('dt', {}, el('a', { href: '#/' + n.rota }, n.rotulo)), el('dd', {}, n.dinheiro ? K.formato.dinheiro(n.valor) : K.numero(n.valor))); })) : null,
        el('section', { class: 'pilha' }, el('h2', {}, 'Precisa de atenção'), r.avisos.length ? el('ul', { class: 'quadro atencao' }, r.avisos.map(function (a) {
          return el('li', {}, el('a', { href: '#/' + a.rota, class: a.grave ? 'grave' : null }, el('span', {}, a.texto), K.icone('avancar')));
        })) : el('p', { class: 'vago' }, 'Nada pendente agora.')));
    });
    if (K.usuario().perfil === 'ADMIN') K.destaques(area);
  } }] });
})();
;
/* inicio_semrede.js */
/* inicio_semrede.js — o que este módulo leva para usar sem internet. */
(function () {
  'use strict';
  var K = KHN;
  K.levar('inicio', function (h) {
    return [['inicio.obter'], ['indicadores.destaques']].concat(['MES', 'MES_PASSADO', 'DIAS_90', 'ANO'].map(function (p) { return ['indicadores.obter', { periodo: p }]; }));
  });
})();
