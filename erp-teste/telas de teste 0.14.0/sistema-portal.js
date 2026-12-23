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
/* portal.js */
/* portal.js — agendamento pelo cliente: serviço, dia e horário, dados e confirmação. Sem cadastro nem senha. */
(function () {
  'use strict';
  var K = KHN, A = K.agenda, el = K.el, M = window.MARCA;
  var catalogo, dias, reservar, S, corpo;
  function limpar() { S = { equipeId: '', servico: null, opcao: null, data: '', hora: '', cliente: {}, resultado: null }; dias = null; var gravar = K.gravador('agenda.publico.reservar'); reservar = function (d) { return gravar(d).then(function (r) { return r.concluir ? A.concluir(r) : r; }); }; }

  function dinheiro(v) { return v ? K.formato.dinheiro(v).replace(/,00$/, '') : 'Valor a combinar'; }
  function whatsapp(texto) { return M.contatos.whatsapp ? 'https://wa.me/' + M.contatos.whatsapp + (texto ? '?text=' + encodeURIComponent(texto) : '') : ''; }
  function externo(texto, href, classe) { return href ? el('a', { class: classe || 'link', href: href, target: '_blank', rel: 'noopener' }, texto) : null; }
  function resumo() { return S.servico.nome + ', ' + A.duracao(S.opcao.duracaoMin) + ', ' + dinheiro(S.opcao.preco); }

  /* O endereço guarda a etapa, para o botão Voltar do celular funcionar. */
  function ir(etapa) { if (K.endereco() === '#' + etapa) desenhar(); else K.mudarEndereco(etapa); }
  function etapaAtual() {
    var h = K.endereco().slice(1);
    if (h === 'pronto' && S.resultado) return 'pronto';
    if (S.resultado) limpar(); // voltou depois de confirmar: começa outra reserva
    if (h === 'dados' && S.hora) return h;
    if ((h === 'horario' || h === 'dados') && S.opcao) return 'horario';
    return '';
  }
  function desenhar() {
    if (K.paginaAtual() !== 'portal' || !catalogo) return;
    var e = etapaAtual();
    corpo.replaceChildren({ '': inicio, horario: horario, dados: dados, pronto: pronto }[e]());
    document.title = ({ horario: 'Dia e horário', dados: 'Seus dados', pronto: 'Horário reservado' }[e] || 'Agendar') + ' | ' + M.nome;
    scrollTo(0, 0); corpo.focus({ preventScroll: true });
  }

  function inicio() {
    var c = catalogo.configuracoes, mapa = M.contatos.endereco && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(M.nome + ', ' + M.contatos.endereco);
    return el('div', { class: 'inicio' },
      el('section', { class: 'apresentacao' }, el('h1', {}, M.slogan || M.nome),
        c['agenda.avisoHorarios'] ? el('p', {}, c['agenda.avisoHorarios']) : null,
        M.contatos.endereco ? el('address', {}, M.contatos.endereco, el('br'), externo('Como chegar', mapa)) : null,
        externo('Falar no WhatsApp', whatsapp(), 'botao')),
      el('section', { class: 'servicos', 'aria-label': 'Serviços' }, catalogo.servicos.length ? catalogo.servicos.map(function (s) {
        return el('article', { class: 'servico' }, el('h2', {}, s.nome), s.descricao ? el('p', {}, s.descricao) : null,
          s.proximo ? el('div', { class: 'duracoes', role: 'group', 'aria-label': 'Durações de ' + s.nome }, s.opcoes.map(function (o) {
            return el('button', { type: 'button', onclick: function () { S.servico = s; S.equipeId = ''; S.opcao = o; S.data = S.hora = ''; dias = null; ir('horario'); } }, A.duracao(o.duracaoMin), el('span', {}, dinheiro(o.preco)));
          })) : null,
          el('p', { class: 'proximo' }, s.proximo ? 'Próximo horário: ' + A.extenso(s.proximo.data, { weekday: 'long', day: '2-digit', month: '2-digit' }) + ' às ' + s.proximo.hora : 'Sem horários livres no momento.'));
      }) : el('p', { class: 'estado' }, 'Nenhum serviço disponível para agendamento no momento.')), K.partes('portal.inicio', catalogo));
  }

  function voltar(texto, etapa) { return el('button', { type: 'button', class: 'botao liso voltar', onclick: function () { ir(etapa); } }, K.icone('voltar'), texto); }

  function horario() {
    var aviso = S.aviso; S.aviso = '';
    var continuar = K.botao('Escolha um horário', function () { if (S.hora) ir('dados'); }, 'principal');
    function marcar() { continuar.textContent = S.hora ? 'Continuar com ' + A.extenso(S.data, { day: '2-digit', month: '2-digit' }) + ' às ' + S.hora : 'Escolha um horário'; continuar.disabled = !S.hora; }
    S.hora = ''; marcar();
    var area = el('div', { 'data-visita': String(Date.now()) }), barra = el('div', { class: 'continuar', hidden: true }, continuar);
    var pros = S.servico.profissionais || [], quem = pros.length > 1 ? el('select', { class: 'entrada', id: 'quem', onchange: function () { S.equipeId = quem.value; dias = null; S.data = ''; desenhar(); var n = document.getElementById('quem'); if (n) n.focus(); } }, el('option', { value: '' }, 'Tanto faz'), pros.map(function (p) { return el('option', { value: p.id }, p.nome); })) : null;
    if (quem) quem.value = S.equipeId;
    K.carregar(area, function () {
      return dias ? Promise.resolve(dias) : K.api('agenda.publico.horarios', { servicoId: S.servico.id, duracaoMin: S.opcao.duracaoMin, equipeId: S.equipeId });
    }, function (r) {
      dias = r; barra.hidden = !r.some(function (d) { return d.horas.length; });
      return A.escolher(r, function (d, h) { S.data = d; S.hora = h; marcar(); }, { data: S.data });
    });
    return el('section', { class: 'etapa larga' }, voltar('Trocar o serviço', ''), el('header', {}, el('h1', {}, 'Escolha o dia e o horário'), el('p', {}, resumo())),
      aviso ? el('p', { class: 'recado alerta', role: 'alert' }, aviso) : null, quem ? el('div', { class: 'campo quem' }, el('label', { for: 'quem' }, 'Com quem'), quem) : null, area, barra);
  }

  function dados() {
    var robo = el('input', { class: 'armadilha', name: 'site', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    var f = K.formulario([
      { nome: 'nome', rotulo: 'Nome completo', obrigatorio: true, limite: 120 },
      { nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'telefone', obrigatorio: true, ajuda: 'Com DDD. É por ele que falamos sobre o seu horário.' },
      { nome: 'aceitaMensagens', rotulo: 'Quero receber lembretes pelo WhatsApp', tipo: 'booleano' }
    ], { valores: S.cliente, acao: 'Confirmar agendamento', enviar: function (d) {
      S.cliente = d;
      return reservar({ servicoId: S.servico.id, duracaoMin: S.opcao.duracaoMin, data: S.data, hora: S.hora, equipeId: S.equipeId, site: robo.value, cliente: d }).then(function (r) {
        S.resultado = r; catalogo.vencido = true; ir('pronto');
      }).catch(function (e) {
        if (e.codigo !== 'CONFLITO' || /processado/.test(e.message)) {
          if (/^Nome: /.test(e.message)) e.message = e.message.replace('Nome: ', 'Nome completo: ');
          throw e;
        }
        dias = null; S.aviso = e.message; ir('horario');
      });
    } });
    f.campo('nome').autocomplete = 'name'; f.campo('whatsapp').autocomplete = 'tel-national'; f.append(robo);
    return el('section', { class: 'etapa' }, voltar('Trocar o horário', 'horario'), el('header', {}, el('h1', {}, 'Seus dados'), el('p', {}, resumo()), el('p', {}, A.longa(S.data) + ' às ' + S.hora)), f,
      el('p', { class: 'ajuda' }, 'Usamos os seus dados só para o agendamento e o contato sobre ele. ', K.linkPrivacidade()));
  }

  function pronto() {
    var r = S.resultado, limpa = function (d, h) { return d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00'; };
    var agenda = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(r.servicoNome + ', ' + M.nome) + '&dates=' + limpa(r.data, r.horaInicio) + '/' + limpa(r.data, r.horaFim) +
      '&ctz=' + encodeURIComponent(M.fuso) + '&details=' + encodeURIComponent('Protocolo ' + r.protocolo) + '&location=' + encodeURIComponent(M.contatos.endereco || '');
    return el('section', { class: 'etapa' }, el('header', {}, el('h1', {}, 'Horário reservado'), el('p', {}, r.clienteNome + ', esperamos você.')),
      el('div', { class: 'protocolo' }, 'Protocolo', el('strong', {}, r.protocolo)),
      el('dl', { class: 'fichas' }, [['Quando', A.longa(r.data) + ', das ' + r.horaInicio + ' às ' + r.horaFim], ['Serviço', r.servicoNome + ' (' + A.duracao(r.duracaoMin) + ')'], ['Com', r.profissional], ['Valor', dinheiro(r.valor)],
        ['Endereço', M.contatos.endereco], ['Lembretes', r.aceitaMensagens ? 'Pelo WhatsApp' : 'Não enviar']].filter(function (x) { return x[1]; }).map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
      catalogo.configuracoes['agenda.politica'] ? el('p', {}, catalogo.configuracoes['agenda.politica']) : null,
      el('div', { class: 'acoes', style: 'justify-content:flex-start' }, externo('Salvar na minha agenda', agenda, 'botao principal'), externo('Falar no WhatsApp', whatsapp('Olá! Fiz o agendamento ' + r.protocolo + '.'), 'botao'),
        K.botao('Agendar outro horário', function () { limpar(); K.mudarEndereco('', true); abrir(); }, 'liso')));
  }

  function abrir() {
    limpar();
    var app = document.getElementById('app'); app.className = 'portal';
    corpo = el('main', { class: 'portal-corpo', id: 'conteudo', tabindex: '-1' });
    app.replaceChildren.apply(app, [K.faixaDemo(), el('header', { class: 'portal-topo' }, K.marca()), corpo,
      el('footer', { class: 'portal-rodape' }, M.nome + (M.contatos.email ? ', ' + M.contatos.email : '') + '. ', K.linkPrivacidade())].filter(Boolean));
    corpo.dataset.visita = 'inicio'; catalogo = null;
    K.carregar(corpo, function () { return K.api('agenda.publico.catalogo').catch(function (e) { if (e.codigo === 'NAO_ENCONTRADO') K.irPainel(); throw e; }); /* agenda não ativada: só existe o painel */ }, function (r) { catalogo = r; setTimeout(desenhar); return el('span'); });
  }
  addEventListener('hashchange', function () {
    if (K.paginaAtual() !== 'portal') return;
    if (catalogo && catalogo.vencido && !/^#(pronto|horario|dados)$/.test(K.endereco())) return abrir(); // depois de reservar, busca os horários de novo
    desenhar();
  });
  K.portal(abrir, 'agenda');
})();
;
/* vitrine.js */
/* vitrine.js — pacotes à venda na página do cliente. A compra é combinada pelo WhatsApp. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  function sessoes(itens) {
    var t = itens.map(function (i) { return i.quantidade + (i.quantidade === 1 ? ' sessão de ' : ' sessões de ') + i.servicoNome; });
    return t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0];
  }
  K.parte('portal.inicio', function (catalogo) {
    var zap = window.MARCA.contatos.whatsapp;
    if (!(catalogo.pacotes || []).length) return null;
    return el('section', { class: 'vitrine', 'aria-labelledby': 'vitrine-titulo' }, el('h2', { id: 'vitrine-titulo' }, 'Pacotes'), el('ul', {}, catalogo.pacotes.map(function (p) {
      return el('li', {}, el('h3', {}, p.nome), p.descricao ? el('p', {}, p.descricao) : null, el('p', {}, sessoes(p.itens) + '.'),
        el('p', { class: 'preco' }, el('strong', {}, K.formato.dinheiro(p.preco).replace(/,00$/, '')), p.validadeDias ? ' para usar em ' + p.validadeDias + ' dias' : null),
        zap ? el('a', { class: 'botao', target: '_blank', rel: 'noopener', 'aria-label': 'Tenho interesse no pacote ' + p.nome, href: 'https://wa.me/' + zap + '?text=' + encodeURIComponent('Olá! Tenho interesse no pacote ' + p.nome + '.') }, 'Tenho interesse') : null);
    })));
  }, 'pacotes');
})();
