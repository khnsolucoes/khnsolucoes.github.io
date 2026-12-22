/* KHN Soluções — assistente do site (respostas prontas, sem IA).
 * Responde às dúvidas mais comuns, leva ao WhatsApp e registra pedidos de orçamento
 * pela mesma API do formulário (planilha + aviso por e-mail). */
(function () {
  'use strict';
  var WHATS = '5554996164144';
  var WA_URL = 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent('Olá! Vim pelo site da KHN Soluções.');
  var TIPOS = ['Agenda', 'Encomendas', 'Contábil', 'Acervo', 'Associados', 'Outro'];
  var cfg = window.KHN_CONFIG || {};

  /* ---------- respostas ---------- */
  var MENU = [
    ['oque', 'O que a KHN faz?'], ['preco', 'Quanto custa?'], ['prazo', 'Quanto tempo leva?'],
    ['celular', 'Funciona no celular?'], ['demo', 'Ver um sistema funcionando'], ['orc', 'Quero um orçamento'], ['wa', 'Falar no WhatsApp']
  ];
  var NOS = {
    inicio: { txt: ['Olá! Sou o assistente da KHN Soluções.', 'Posso tirar dúvidas rápidas ou registrar seu pedido de orçamento. Como posso ajudar?'], ops: MENU },
    oque: { txt: ['A KHN cria sistemas sob medida para pequenos e médios negócios: agenda online, pedidos e encomendas, clientes, financeiro, documentos e portais para os seus clientes.',
      'Tudo com a marca da sua empresa e funcionando no computador e no celular.'], ops: [['solucoes', 'Ver as soluções'], ['orc', 'Quero um orçamento'], ['menu', 'Outras dúvidas']] },
    preco: { txt: ['Cada sistema é orçado sob medida, conforme as funções e o porte do seu negócio.',
      'O orçamento é sem compromisso e, se fizer sentido, você vê um protótipo antes de decidir. Depois da implantação, há um plano mensal de suporte; melhorias e novas funções são orçadas à parte.'],
      ops: [['orc', 'Quero um orçamento'], ['wa', 'Falar no WhatsApp'], ['menu', 'Outras dúvidas']] },
    prazo: { txt: ['Depende do tamanho do sistema. O prazo é combinado no plano, logo depois da conversa inicial, e você aprova cada etapa.'],
      ops: [['como', 'Como vocês trabalham?'], ['orc', 'Quero um orçamento'], ['menu', 'Outras dúvidas']] },
    como: { txt: ['São cinco passos: conversa, plano e protótipo clicável, desenvolvimento com testes, implantação com treinamento e suporte mensal.'],
      ops: [['pag-como', 'Ver os passos em detalhe'], ['orc', 'Quero um orçamento'], ['menu', 'Outras dúvidas']] },
    celular: { txt: ['Sim. Os sistemas funcionam no navegador do computador e do celular, e podem ser instalados na tela inicial como um aplicativo.',
      'O acesso da sua equipe é feito com login seguro do Google.'], ops: [['demo', 'Ver um sistema funcionando'], ['orc', 'Quero um orçamento'], ['menu', 'Outras dúvidas']] },
    demo: { txt: ['Você pode experimentar duas demonstrações, com dados fictícios:'],
      ops: [['demo-agenda', 'KHN Agenda (agendamento online)'], ['demo-encomendas', 'KHN Encomendas (pedidos e orçamentos)'], ['menu', 'Outras dúvidas']] },
    nao: { txt: ['Não entendi bem. Escolha uma das opções abaixo ou fale com a gente pelo WhatsApp.'], ops: MENU }
  };
  var LINKS = { solucoes: '/solucoes/', 'pag-como': '/como-trabalhamos/', 'demo-agenda': '/demo/agenda/', 'demo-encomendas': '/demo/encomendas/' };
  var PALAVRAS = [
    [/pre[cç]o|valor|cust|quanto (é|e|sai|fica)|or[cç]amento|cobr/i, 'preco'],
    [/prazo|tempo|demora|quando fica|dias|semanas/i, 'prazo'],
    [/celular|android|iphone|aplicativo|app\b|mobile/i, 'celular'],
    [/demonstra|exemplo|ver funcionando|testar|experimentar/i, 'demo'],
    [/whats|falar com|atendente|humano|pessoa|ligar|telefone/i, 'wa'],
    [/como funciona|como trabalham|etapas|passos|processo/i, 'como'],
    [/o que (vocês|voces|a khn)|fazem|servi[cç]os|solu[cç][oõ]es|sistema/i, 'oque'],
    [/^(oi|ol[aá]|bom dia|boa tarde|boa noite|e a[ií])/i, 'inicio']
  ];

  /* ---------- interface ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === 'text') e.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]);
      else e.setAttribute(k, attrs[k]);
    });
    (kids || []).forEach(function (c) { if (c) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  var ICONE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/><path d="M8.5 11h.01M12 11h.01M15.5 11h.01"/></svg>';
  var ICONE_WA = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.5 3.5A11 11 0 0 0 3.4 17L2 22l5.2-1.4A11 11 0 0 0 20.5 3.5z"/><path d="M8.5 7.5c.3-.6.6-.6 1-.6h.6c.2 0 .5 0 .7.6l.8 2c.1.3 0 .5-.1.7l-.6.7c-.1.2-.2.4 0 .6.6 1 1.5 1.9 2.6 2.5.2.1.4.1.6-.1l.8-.9c.2-.2.4-.2.6-.1l2 .9c.3.1.4.3.4.5 0 .8-.4 1.7-1.3 2-.9.3-2 .3-3.7-.5a10.6 10.6 0 0 1-4.7-4.5c-.7-1.5-.6-2.6-.2-3.2z"/></svg>';

  var raiz, painel, lista, ops, form, campo, enviarBtn, abrirBtn, aberto = false, iniciado = false;
  var lead = null; // coleta do orçamento em andamento

  function montar() {
    abrirBtn = el('button', { type: 'button', class: 'chat-fab', 'aria-label': 'Abrir o assistente da KHN', 'aria-expanded': 'false', 'aria-controls': 'chat-painel', onclick: alternar });
    abrirBtn.innerHTML = ICONE + '<span>Fale conosco</span>';
    var fechar = el('button', { type: 'button', class: 'chat-x', 'aria-label': 'Fechar o assistente', onclick: alternar, text: '×' });
    var wa = el('a', { class: 'chat-wa', href: WA_URL, target: '_blank', rel: 'noopener', 'aria-label': 'Falar no WhatsApp' });
    wa.innerHTML = ICONE_WA + '<span>WhatsApp</span>';
    lista = el('div', { class: 'chat-lista', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversa' });
    ops = el('div', { class: 'chat-ops', role: 'group', 'aria-label': 'Respostas sugeridas' });
    campo = el('input', { class: 'chat-campo', type: 'text', maxlength: '300', 'aria-label': 'Escreva sua mensagem', placeholder: 'Escreva sua dúvida…', autocomplete: 'off' });
    enviarBtn = el('button', { type: 'submit', class: 'chat-enviar', 'aria-label': 'Enviar mensagem' });
    enviarBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2-7z"/></svg>';
    form = el('form', { class: 'chat-form', onsubmit: function (e) { e.preventDefault(); digitado(); } }, [campo, enviarBtn]);
    painel = el('section', { id: 'chat-painel', class: 'chat-painel', role: 'dialog', 'aria-modal': 'false', 'aria-label': 'Assistente da KHN Soluções', hidden: '' }, [
      el('header', { class: 'chat-topo' }, [
        el('div', { class: 'chat-id' }, [el('img', { src: '/assets/icon-64.png', alt: '', width: '32', height: '32' }), el('div', {}, [el('strong', { text: 'Assistente KHN' }), el('span', { text: 'Respostas rápidas' })])]),
        wa, fechar]),
      lista, ops, form]);
    raiz = el('div', { class: 'chat-raiz' }, [painel, abrirBtn]);
    document.body.appendChild(raiz);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto) alternar(); });
  }

  function alternar() {
    aberto = !aberto;
    painel.hidden = !aberto;
    abrirBtn.setAttribute('aria-expanded', aberto ? 'true' : 'false');
    raiz.classList.toggle('aberto', aberto);
    if (aberto) {
      if (!iniciado) { iniciado = true; ir('inicio'); }
      setTimeout(function () { campo.focus(); }, 50);
    } else abrirBtn.focus();
  }

  /* Respostas do assistente entram numa fila: cada uma mostra "digitando…" antes de aparecer */
  var fila = Promise.resolve();
  var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function rolar() { lista.scrollTop = lista.scrollHeight; }
  function bolha(txt, de) {
    var b = el('div', { class: 'chat-msg ' + (de === 'eu' ? 'eu' : 'bot') });
    if (typeof txt === 'string') b.textContent = txt; else b.appendChild(txt);
    lista.appendChild(b); rolar();
    return b;
  }
  function indicador() {
    var d = el('div', { class: 'chat-msg bot chat-digitando', 'aria-label': 'Assistente digitando' }, [el('span'), el('span'), el('span')]);
    lista.appendChild(d); rolar();
    return d;
  }
  function tempo(txt) {
    var n = typeof txt === 'string' ? txt.length : (txt.textContent || '').length;
    return reduz ? 150 : Math.min(2200, 550 + n * 14);
  }
  function msg(txt, de) {
    if (de === 'eu') return bolha(txt, 'eu');
    fila = fila.then(function () {
      return new Promise(function (ok) {
        var d = indicador();
        setTimeout(function () { d.remove(); bolha(txt); setTimeout(ok, reduz ? 0 : 180); }, tempo(txt));
      });
    });
    return fila;
  }
  function opcoes(lst) {
    ops.innerHTML = '';
    fila = fila.then(function () {
      ops.innerHTML = '';
      (lst || []).forEach(function (o) {
        ops.appendChild(el('button', { type: 'button', class: 'chat-op', text: o[1], onclick: function () { escolher(o[0], o[1]); } }));
      });
      rolar();
    });
  }
  function ir(no) {
    var n = NOS[no] || NOS.nao;
    n.txt.forEach(function (t) { msg(t); });
    opcoes(n.ops);
  }
  function escolher(id, rotulo) {
    if (lead && lead.etapa === 'tipo' && TIPOS.indexOf(id) >= 0) return respostaLead(id);
    if (lead && lead.etapa === 'msg' && id === 'pular') return respostaLead('');
    if (lead && lead.etapa === 'lgpd') {
      if (id === 'aceito') return enviarLead();
      if (id === 'cancelar') { lead = null; msg('Cancelar', 'eu'); msg('Tudo bem, pedido cancelado.'); return opcoes(MENU); }
    }
    if (id === 'cancelar-lead') { lead = null; msg(rotulo, 'eu'); msg('Tudo bem.'); campo.placeholder = 'Escreva sua dúvida…'; return opcoes(MENU); }
    msg(rotulo, 'eu');
    if (id === 'menu') { opcoes(MENU); return msg('Escolha uma opção:'); }
    if (id === 'wa') { msg(link('Abrir conversa no WhatsApp', WA_URL, true)); return opcoes([['orc', 'Prefiro deixar meu contato aqui'], ['menu', 'Outras dúvidas']]); }
    if (LINKS[id]) { location.href = LINKS[id]; return; }
    if (id === 'orc') return iniciarLead();
    ir(id);
  }
  function link(txt, href, novo) {
    var a = el('a', { href: href, class: 'chat-link', text: txt });
    if (novo) { a.target = '_blank'; a.rel = 'noopener'; }
    return a;
  }
  function digitado() {
    var t = campo.value.trim();
    if (!t) return;
    campo.value = '';
    if (lead) { msg(t, 'eu'); return respostaLead(t); }
    msg(t, 'eu');
    for (var i = 0; i < PALAVRAS.length; i++) if (PALAVRAS[i][0].test(t)) {
      if (PALAVRAS[i][1] === 'wa') { msg(link('Abrir conversa no WhatsApp', WA_URL, true)); return opcoes(MENU); }
      return ir(PALAVRAS[i][1]);
    }
    ir('nao');
  }

  /* ---------- pedido de orçamento pelo chat ---------- */
  function idPedido() {
    var a = new Uint8Array(8); window.crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function iniciarLead() {
    lead = { etapa: 'nome', requestId: idPedido() };
    msg('Ótimo! Vou anotar seu pedido. Qual é o seu nome?');
    opcoes([['cancelar-lead', 'Cancelar']]);
    campo.placeholder = 'Seu nome'; campo.focus();
  }
  function respostaLead(v) {
    var e = lead.etapa;
    if (e === 'nome') {
      if (v.length < 2) return msg('Pode me dizer seu nome?');
      lead.nome = v.slice(0, 120); lead.etapa = 'contato';
      msg('Prazer, ' + lead.nome.split(' ')[0] + '! Qual é o seu WhatsApp com DDD ou o seu e-mail?');
      campo.placeholder = 'WhatsApp ou e-mail'; return;
    }
    if (e === 'contato') {
      if (/@/.test(v)) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) return msg('Esse e-mail parece incompleto. Pode conferir?');
        lead.email = v; lead.contato = 'E-mail';
      } else {
        if (v.replace(/\D/g, '').length < 10) return msg('Informe o WhatsApp com DDD (ex.: 54 99999-9999) ou um e-mail.');
        lead.whatsapp = v; lead.contato = 'WhatsApp';
      }
      lead.etapa = 'tipo'; campo.placeholder = 'Ou escreva aqui…';
      msg('Que tipo de sistema você procura?');
      return opcoes(TIPOS.map(function (t) { return [t, t === 'Outro' ? 'Outro / não sei' : t]; }));
    }
    if (e === 'tipo') {
      lead.tipo = TIPOS.indexOf(v) >= 0 ? v : 'Outro';
      if (TIPOS.indexOf(v) >= 0) msg(v === 'Outro' ? 'Outro / não sei' : v, 'eu');
      lead.etapa = 'msg';
      msg('Quer contar em poucas palavras o que precisa? (opcional)');
      campo.placeholder = 'Ex.: agenda online para meu salão';
      return opcoes([['pular', 'Pular']]);
    }
    if (e === 'msg') {
      if (v === '') msg('Pular', 'eu');
      lead.mensagem = v.slice(0, 1000); lead.etapa = 'lgpd';
      var p = el('span', {}, ['Para enviar, preciso do seu aceite: seus dados serão usados só para responder ao orçamento, conforme a ', link('Política de privacidade', '/privacidade/', true), '.']);
      msg(p);
      campo.placeholder = 'Escreva sua dúvida…';
      return opcoes([['aceito', 'Aceito e enviar'], ['cancelar', 'Cancelar']]);
    }
    if (e === 'lgpd') return msg('Use os botões "Aceito e enviar" ou "Cancelar".');
  }
  function enviarLead() {
    msg('Aceito e enviar', 'eu');
    opcoes([]);
    if (!cfg.apiUrl) { lead = null; msg('O envio está indisponível agora. Fale com a gente pelo WhatsApp:'); msg(link('Abrir conversa no WhatsApp', WA_URL, true)); return opcoes(MENU); }
    var aguarde = indicador();
    var dados = { nome: lead.nome, empresa: '', whatsapp: lead.whatsapp || '', email: lead.email || '', tipo: lead.tipo, mensagem: lead.mensagem || '',
      contato: lead.contato, lgpd: true, site: '', origem: 'chat ' + location.pathname, requestId: lead.requestId };
    fetch(cfg.apiUrl, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(dados) })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.error) || 'falha');
        aguarde.remove();
        lead = null;
        msg('Pedido registrado! Protocolo ' + r.protocolo + '. Vamos responder pelo ' + (dados.contato === 'E-mail' ? 'e-mail' : 'WhatsApp') + ' informado.');
        opcoes([['menu', 'Outras dúvidas'], ['wa', 'Falar no WhatsApp']]);
      })
      .catch(function (err) {
        if (aguarde.parentNode) aguarde.remove();
        var txt = err && err.message && err.message !== 'falha' && err.name !== 'TypeError' ? err.message : 'Não consegui enviar agora.';
        msg(txt + ' Você pode tentar de novo ou falar pelo WhatsApp.');
        lead.etapa = 'lgpd';
        opcoes([['aceito', 'Tentar de novo'], ['wa', 'Falar no WhatsApp']]);
      });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
