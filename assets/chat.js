/* KHN Soluções — assistente do site (respostas prontas, sem IA).
 * Responde às dúvidas mais comuns e faz a triagem do pedido (orçamento ou WhatsApp):
 * o resumo é registrado na planilha pela mesma API do formulário e pode seguir para o WhatsApp.
 * Na página de orçamento (#chat-embutido) o chat fica dentro da página, sem o botão flutuante. */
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

  var raiz, painel, lista, ops, form, campo, enviarBtn, abrirBtn, aberto = false, iniciado = false;
  var triagem = null; // triagem para o WhatsApp em andamento

  var embutido = null;
  function montar() {
    embutido = document.getElementById('chat-embutido');
    abrirBtn = el('button', { type: 'button', class: 'chat-fab', 'aria-label': 'Abrir o assistente da KHN', 'aria-expanded': 'false', 'aria-controls': 'chat-painel', onclick: alternar });
    abrirBtn.innerHTML = ICONE + '<span>Fale conosco</span>';
    var fechar = el('button', { type: 'button', class: 'chat-x', 'aria-label': 'Fechar o assistente', onclick: alternar, text: '×' });
    lista = el('div', { class: 'chat-lista', role: 'log', 'aria-live': 'polite', 'aria-label': 'Conversa' });
    ops = el('div', { class: 'chat-ops', role: 'group', 'aria-label': 'Respostas sugeridas' });
    campo = el('input', { class: 'chat-campo', type: 'text', maxlength: '300', 'aria-label': 'Escreva sua mensagem', placeholder: 'Escreva sua dúvida…', autocomplete: 'off' });
    enviarBtn = el('button', { type: 'submit', class: 'chat-enviar', 'aria-label': 'Enviar mensagem' });
    enviarBtn.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12l16-8-6 16-2-7z"/></svg>';
    form = el('form', { class: 'chat-form', onsubmit: function (e) { e.preventDefault(); digitado(); } }, [campo, enviarBtn]);
    painel = el('section', embutido ? { id: 'chat-painel', class: 'chat-painel', 'aria-label': 'Assistente da KHN Soluções' }
      : { id: 'chat-painel', class: 'chat-painel', role: 'dialog', 'aria-modal': 'false', 'aria-label': 'Assistente da KHN Soluções', hidden: '' }, [
      el('header', { class: 'chat-topo' }, [
        el('div', { class: 'chat-id' }, [el('img', { src: '/assets/icon-64.png', alt: '', width: '32', height: '32' }), el('div', {}, [el('strong', { text: 'Assistente KHN' }), el('span', { text: 'Respostas rápidas' })])]),
        embutido ? null : fechar]),
      lista, ops, form]);
    if (embutido) {
      raiz = embutido; raiz.appendChild(painel);
      aberto = true; iniciado = true;
      msg('Olá! Sou o assistente da KHN Soluções.');
      iniciarTriagem('orc');
    } else {
      raiz = el('div', { class: 'chat-raiz' }, [painel, abrirBtn]);
      document.body.appendChild(raiz);
      document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && aberto) alternar(); });
    }
    /* Links de WhatsApp do site (rodapé, página de orçamento) passam pela triagem */
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href*="wa.me/' + WHATS + '"]');
      if (!a || raiz.contains(a)) return;
      e.preventDefault();
      abrirParaWhatsApp();
    });
  }
  function abrirParaWhatsApp() {
    if (embutido && window.KHN_mostrarChat) window.KHN_mostrarChat();
    if (embutido) embutido.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'center' });
    else if (!aberto) { iniciado = true; alternar(); }
    if (triagem) return;
    msg('Falar no WhatsApp', 'eu');
    iniciarTriagem('wa');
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
    if (de === 'eu') { fila = fila.then(function () { bolha(txt, 'eu'); }); return fila; }
    fila = fila.then(function () {
      return new Promise(function (ok) {
        var d = indicador();
        setTimeout(function () { d.remove(); bolha(txt); setTimeout(ok, reduz ? 0 : 180); }, tempo(txt));
      });
    });
    return fila;
  }
  var geracao = 0; // só as opções pedidas por último aparecem
  function opcoes(lst) {
    var g = ++geracao;
    ops.innerHTML = '';
    fila = fila.then(function () {
      if (g !== geracao) return;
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
    if (triagem) return escolhaTriagem(id, rotulo);
    msg(rotulo, 'eu');
    if (id === 'menu') { opcoes(MENU); return msg('Escolha uma opção:'); }
    if (id === 'wa') return iniciarTriagem('wa');
    if (id === 'wa-pedido') { msg(link('Abrir conversa no WhatsApp', ultimoWa, true)); return opcoes([['menu', 'Outras dúvidas']]); }
    if (LINKS[id]) { location.href = LINKS[id]; return; }
    if (id === 'orc') return iniciarTriagem('orc');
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
    if (triagem) { msg(t, 'eu'); return respostaTriagem(t); }
    msg(t, 'eu');
    for (var i = 0; i < PALAVRAS.length; i++) if (PALAVRAS[i][0].test(t)) {
      if (PALAVRAS[i][1] === 'wa') return iniciarTriagem('wa');
      return ir(PALAVRAS[i][1]);
    }
    ir('nao');
  }

  /* ---------- utilidades ---------- */
  function idPedido() {
    var a = new Uint8Array(8); window.crypto.getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  /* ---------- triagem do pedido (orçamento ou WhatsApp) ---------- */
  var ultimoWa = WA_URL;
  function waLink(texto) { return 'https://wa.me/' + WHATS + '?text=' + encodeURIComponent(texto); }
  function rotuloTipo(t) { return t && t !== 'Outro' ? 'KHN ' + t : 'Outro / não sei'; }
  function ehEmail(v) { return /@/.test(v); }
  var SN = ['Sim', 'Não'], SNN = ['Sim', 'Não', 'Não sei'];
  var ABERTURA = {
    orc: 'Vou montar seu pedido de orçamento com algumas perguntas rápidas. Quase tudo é só tocar nas opções. Qual é o seu nome?',
    wa: 'Vou fazer algumas perguntas rápidas para a nossa conversa no WhatsApp já começar com o que você precisa. Qual é o seu nome?'
  };
  /* q: pergunta · r: rótulo no resumo · ops: botões (texto digitado também vale) · pular: aceita "Pular" · min: tamanho mínimo do texto */
  var COMUM_INI = [
    { k: 'nome', q: '', r: 'Nome', min: 2, ph: 'Seu nome' },
    { k: 'contato', q: 'Qual é o seu WhatsApp com DDD ou, se preferir, o seu e-mail?', r: 'Contato', ph: 'WhatsApp ou e-mail', valida: function (v) {
      if (ehEmail(v)) return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Esse e-mail parece incompleto. Pode conferir?';
      return v.replace(/\D/g, '').length >= 10 ? '' : 'Informe o WhatsApp com DDD (ex.: 54 99999-9999) ou um e-mail.';
    } },
    { k: 'empresa', q: 'Qual é a sua empresa e o ramo?', r: 'Empresa', pular: true, ph: 'Ex.: Doceria Bom Gosto, confeitaria' },
    { k: 'cidade', q: 'De qual cidade você é?', r: 'Cidade', pular: true, ph: 'Ex.: Passo Fundo/RS' },
    { k: 'tipo', q: 'Que tipo de sistema você procura?', r: 'Solução', ops: TIPOS.map(function (t) { return t === 'Outro' ? 'Outro / não sei' : t; }) }
  ];
  var ESPECIFICAS = {
    Agenda: [
      { k: 'a1', q: 'Que tipo de atendimento você faz?', r: 'Atendimento', min: 2, ph: 'Ex.: massagem, salão, consultório' },
      { k: 'a2', q: 'Quantos atendimentos por semana, mais ou menos?', r: 'Atendimentos por semana', ops: ['Até 20', '20 a 50', 'Mais de 50'] },
      { k: 'a3', q: 'Quer que o cliente receba a confirmação pelo WhatsApp?', r: 'Confirmação pelo WhatsApp', ops: SNN },
      { k: 'a4', q: 'Você vende pacotes de sessões?', r: 'Pacotes', ops: SN }
    ],
    Encomendas: [
      { k: 'e1', q: 'O que você vende?', r: 'Produtos', min: 2, ph: 'Ex.: bolos, doces, salgados' },
      { k: 'e2', q: 'Tem cardápio fixo?', r: 'Cardápio fixo', ops: ['Sim', 'Não', 'Em parte'] },
      { k: 'e3', q: 'Faz encomendas personalizadas?', r: 'Personalizadas', ops: SN },
      { k: 'e4', q: 'Faz entrega ou só retirada?', r: 'Entrega', ops: ['Entrega', 'Só retirada', 'Os dois'] }
    ],
    'Contábil': [
      { k: 'c1', q: 'Quantos clientes o escritório atende?', r: 'Clientes do escritório', ops: ['Até 30', '30 a 100', 'Mais de 100'] },
      { k: 'c2', q: 'Quer um portal para os clientes enviarem e receberem documentos?', r: 'Portal do cliente', ops: SNN },
      { k: 'c3', q: 'Quais documentos mais circulam com os clientes?', r: 'Documentos', pular: true, ph: 'Ex.: notas, guias, contratos' }
    ],
    Acervo: [
      { k: 'b1', q: 'Que tipo de acervo?', r: 'Acervo', ops: ['Livros', 'Documentos', 'Mídias', 'Misto'] },
      { k: 'b2', q: 'Quantos itens, mais ou menos?', r: 'Itens', ops: ['Até 500', '500 a 5 mil', 'Mais de 5 mil'] },
      { k: 'b3', q: 'Faz empréstimos?', r: 'Empréstimos', ops: SN },
      { k: 'b4', q: 'Vai ter conteúdo digital (PDF, áudio ou vídeo)?', r: 'Conteúdo digital', ops: ['Sim', 'Não', 'Talvez'] }
    ],
    Associados: [
      { k: 's1', q: 'Quantos associados, mais ou menos?', r: 'Associados', ops: ['Até 100', '100 a 500', 'Mais de 500'] },
      { k: 's2', q: 'Cobra mensalidade dos associados?', r: 'Mensalidade', ops: SN },
      { k: 's3', q: 'Precisa de prestação de contas pública?', r: 'Prestação de contas', ops: SNN }
    ],
    Outro: [
      { k: 'o1', q: 'Conte em poucas palavras o que você precisa.', r: 'Preciso', min: 5, ph: 'Descreva o que precisa' }
    ]
  };
  var COMUM_FIM = [
    { k: 'pessoas', q: 'Quantas pessoas da sua equipe vão usar o sistema?', r: 'Usuários', ops: ['Só eu', '2 a 5', 'Mais de 5'] },
    { k: 'hoje', q: 'Como você controla isso hoje?', r: 'Hoje usa', ops: ['Papel ou caderno', 'Planilha', 'Outro sistema', 'Nada ainda'] },
    { k: 'prazo', q: 'Para quando você precisa?', r: 'Prazo', ops: ['Urgente', 'Próximo mês', 'Só pesquisando'] },
    { k: 'horario', q: 'Qual o melhor horário para falarmos?', r: 'Melhor horário', ops: ['Manhã', 'Tarde', 'Noite', 'Qualquer horário'] },
    { k: 'extra', q: 'Quer acrescentar mais alguma informação?', r: 'Observações', pular: true, ph: 'Escreva aqui (opcional)' }
  ];
  function tipoDaPagina() {
    if (!embutido) return null;
    var t = new URLSearchParams(location.search).get('tipo');
    return TIPOS.indexOf(t) >= 0 ? t : null;
  }

  function iniciarTriagem(modo) {
    triagem = { modo: modo === 'wa' ? 'wa' : 'orc', passos: COMUM_INI.slice(), i: 0, resp: {}, requestId: idPedido(), tipoInicial: tipoDaPagina() };
    perguntar();
  }
  function passoAtual() { return triagem.passos[triagem.i]; }
  function perguntar() {
    var p = passoAtual();
    if (p.k === 'tipo' && triagem.tipoInicial) {
      var t = triagem.tipoInicial; triagem.tipoInicial = null;
      msg('Você chegou pela solução ' + rotuloTipo(t) + ', então vou seguir com ela.');
      return registrar(t);
    }
    msg(p.k === 'nome' ? ABERTURA[triagem.modo] : p.q);
    var bt = (p.ops || []).map(function (o) { return ['tri:' + o, o]; });
    if (p.pular) bt.push(['tri-pular', 'Pular']);
    bt.push(['tri-cancelar', 'Cancelar']);
    opcoes(bt);
    campo.placeholder = p.ph || 'Ou escreva aqui…';
  }
  function escolhaTriagem(id, rotulo) {
    if (id === 'tri-cancelar') return cancelarTriagem(rotulo);
    if (triagem.fim) {
      if (triagem.enviando) return;
      msg(rotulo, 'eu');
      if (id === 'tri-abrir') return abrirWhatsApp();
      if (id === 'tri-enviar') return enviarPedido();
      if (id === 'tri-corrigir') { msg('Sem problema, vamos de novo.'); return iniciarTriagem(triagem.modo); }
      return;
    }
    if (id === 'tri-pular') { msg('Pular', 'eu'); return registrar(''); }
    if (id.slice(0, 4) === 'tri:') { msg(rotulo, 'eu'); return registrar(id.slice(4)); }
    cancelarTriagem(rotulo);
  }
  function respostaTriagem(v) {
    if (triagem.fim) return msg('Use os botões abaixo para enviar, corrigir ou cancelar.');
    var p = passoAtual();
    if (p.min && v.length < p.min) return msg(p.k === 'nome' ? 'Pode me dizer seu nome?' : 'Pode detalhar um pouco mais?');
    if (p.valida) { var erro = p.valida(v); if (erro) return msg(erro); }
    registrar(v.slice(0, 300));
  }
  function registrar(v) {
    var p = passoAtual();
    if (!v && !p.pular) return perguntar();
    if (p.k === 'tipo') {
      var t = v === 'Outro / não sei' ? 'Outro' : v;
      if (TIPOS.indexOf(t) < 0) { triagem.resp.tipoLivre = v; t = 'Outro'; }
      triagem.resp.tipo = t;
      triagem.passos = triagem.passos.concat(t === 'Outro' && triagem.resp.tipoLivre ? [] : ESPECIFICAS[t], COMUM_FIM);
    } else triagem.resp[p.k] = v;
    triagem.i++;
    if (p.k === 'nome') msg('Prazer, ' + v.split(' ')[0] + '!');
    if (triagem.i < triagem.passos.length) return perguntar();
    resumir();
  }
  function linhasResumo() {
    var r = triagem.resp, out = [];
    triagem.passos.forEach(function (p) {
      var v = p.k === 'tipo' ? rotuloTipo(r.tipo) + (r.tipoLivre ? ' — ' + r.tipoLivre : '') : r[p.k];
      if (v) out.push([p.r, v]);
    });
    return out;
  }
  function botoesFinais(reenvio) {
    var enviar = ['tri-enviar', reenvio ? 'Tentar enviar de novo' : 'Enviar e aguardar retorno'], abrir = ['tri-abrir', 'Enviar e abrir o WhatsApp'];
    var lst = triagem.modo === 'wa' ? [abrir, enviar] : [enviar, abrir];
    return lst.concat(reenvio ? [['tri-cancelar', 'Cancelar']] : [['tri-corrigir', 'Corrigir'], ['tri-cancelar', 'Cancelar']]);
  }
  function resumir() {
    triagem.fim = true;
    campo.placeholder = 'Escreva sua dúvida…';
    var linhas = linhasResumo();
    msg('Pronto! Confira o resumo do seu pedido:');
    var caixa = el('span', { class: 'chat-resumo' }, linhas.map(function (l) { return el('span', {}, [el('b', { text: l[0] + ': ' }), l[1]]); }));
    msg(caixa);
    msg(el('span', {}, ['Você pode enviar e aguardar nosso retorno ou já abrir o WhatsApp com o resumo. Ao enviar, o pedido fica registrado para o nosso atendimento, conforme a ',
      link('Política de privacidade', '/privacidade/', true), '.']));
    opcoes(botoesFinais(false));
  }
  function dadosPedido(origem) {
    var r = triagem.resp, email = ehEmail(r.contato);
    return { nome: r.nome, empresa: [r.empresa, r.cidade].filter(Boolean).join(' · '), whatsapp: email ? '' : r.contato, email: email ? r.contato : '',
      tipo: r.tipo || 'Outro', mensagem: linhasResumo().map(function (l) { return l[0] + ': ' + l[1]; }).join('\n'),
      contato: email ? 'E-mail' : 'WhatsApp', lgpd: true, site: '', origem: origem + ' ' + location.pathname, requestId: triagem.requestId };
  }
  function textoWhats(protocolo) {
    return ['Olá! Vim pelo site da KHN Soluções.'].concat(protocolo ? ['*Protocolo:* ' + protocolo] : [], linhasResumo().filter(function (l) { return l[0] !== 'Contato'; })
      .map(function (l) { return '*' + l[0] + ':* ' + l[1]; })).join('\n');
  }
  function postar(dados) {
    return fetch(cfg.apiUrl, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(dados) })
      .then(function (x) { return x.json(); })
      .then(function (x) { if (!x || !x.ok) throw new Error((x && x.error) || 'falha'); return x; });
  }
  function enviarPedido() {
    opcoes([]);
    if (!cfg.apiUrl) { msg('O envio está indisponível agora. Você pode abrir o WhatsApp com o resumo:'); return opcoes([['tri-abrir', 'Abrir o WhatsApp'], ['tri-cancelar', 'Cancelar']]); }
    triagem.enviando = true;
    var dados = dadosPedido('chat');
    fila = fila.then(function () {
      var aguarde = indicador();
      return postar(dados).then(function (x) {
        aguarde.remove();
        ultimoWa = waLink(textoWhats(x.protocolo));
        triagem = null;
        bolha('Pedido registrado! Protocolo ' + x.protocolo + '. Vamos responder pelo ' + (dados.contato === 'E-mail' ? 'e-mail' : 'WhatsApp') + ' informado.');
        opcoes([['wa-pedido', 'Falar no WhatsApp'], ['menu', 'Outras dúvidas']]);
      }).catch(function (err) {
        if (aguarde.parentNode) aguarde.remove();
        triagem.enviando = false;
        var txt = err && err.message && err.message !== 'falha' && err.name !== 'TypeError' ? err.message : 'Não consegui enviar agora.';
        bolha(txt + ' Você pode tentar de novo ou abrir o WhatsApp com o resumo.');
        opcoes(botoesFinais(true));
      });
    });
  }
  function abrirWhatsApp() {
    var url = waLink(textoWhats(''));
    ultimoWa = url;
    /* abre já no clique (evita bloqueio de janela); o registro segue em paralelo */
    var janela = null;
    try { janela = window.open(url, '_blank'); if (janela) janela.opener = null; } catch (e) { janela = null; }
    var dados = dadosPedido('whatsapp');
    triagem = null;
    msg(janela ? 'Abri o WhatsApp com o resumo. É só tocar em enviar por lá.' : 'Toque no botão abaixo para abrir o WhatsApp com o resumo e enviar.');
    msg(link('Abrir conversa no WhatsApp', url, true));
    opcoes([['menu', 'Outras dúvidas']]);
    if (!cfg.apiUrl) return;
    try {
      postar(dados).then(function (x) { msg('Pedido registrado com o protocolo ' + x.protocolo + '.'); })
        .catch(function () { /* o WhatsApp já foi aberto; o registro é complementar */ });
    } catch (e) { /* idem */ }
  }
  function cancelarTriagem(rotulo) {
    triagem = null;
    msg(rotulo || 'Cancelar', 'eu');
    msg('Tudo bem. Se preferir, é só me chamar de novo.');
    campo.placeholder = 'Escreva sua dúvida…';
    opcoes(MENU);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
