/* KHN Soluções — comportamento do site */
(function () {
  'use strict';

  // Revelação ao rolar para navegadores sem animação por rolagem
  var reduz = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var temTimeline = window.CSS && CSS.supports && CSS.supports('animation-timeline: view()');
  if (!temTimeline && !reduz && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('js-rv');
    var io = new IntersectionObserver(function (itens) {
      itens.forEach(function (it) {
        if (it.isIntersecting) { it.target.classList.add('is-in'); io.unobserve(it.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('.rv').forEach(function (el) { io.observe(el); });
  }

  // Orçamento: mostra o chat ou o formulário, um de cada vez (sem JavaScript, os dois aparecem)
  var areaChat = document.getElementById('area-chat');
  var areaForm = document.getElementById('formulario');
  if (areaChat && areaForm) {
    var volta = areaForm.querySelector('.chat-volta');
    if (volta) volta.hidden = false;
    var mostrar = function (qual, rolar) {
      var ehForm = qual === 'form';
      areaChat.hidden = ehForm;
      areaForm.hidden = !ehForm;
      if (!rolar) return;
      var alvo = ehForm ? areaForm : areaChat;
      alvo.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
      if (ehForm) { var t = document.getElementById('formulario-titulo'); if (t) t.focus({ preventScroll: true }); }
    };
    window.KHN_mostrarChat = function () { if (areaChat.hidden) mostrar('chat', false); };
    mostrar(location.hash === '#formulario' ? 'form' : 'chat', false);
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href="#formulario"], a[href="#area-chat"]');
      if (!a) return;
      e.preventDefault();
      mostrar(a.getAttribute('href') === '#formulario' ? 'form' : 'chat', true);
    });
  }

  // Formulário de orçamento
  var form = document.getElementById('orcamento-form');
  if (!form) return;
  var cfg = window.KHN_CONFIG || {};
  var erro = document.getElementById('form-erro');
  var ok = document.getElementById('form-ok');
  var enviar = form.querySelector('[type=submit]');
  var chips = Array.prototype.slice.call(form.querySelectorAll('.chip'));
  var tipo = '';

  function marcar(valor) {
    tipo = valor;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', c.dataset.tipo === valor ? 'true' : 'false'); });
  }
  chips.forEach(function (c) {
    c.addEventListener('click', function () { marcar(tipo === c.dataset.tipo ? '' : c.dataset.tipo); });
  });
  var inicial = new URLSearchParams(location.search).get('tipo');
  if (inicial && chips.some(function (c) { return c.dataset.tipo === inicial; })) marcar(inicial);

  function mostrarErro(texto) {
    erro.textContent = texto;
    erro.hidden = !texto;
    if (texto) erro.focus();
  }

  function idPedido() {
    var a = new Uint8Array(8);
    (window.crypto || window.msCrypto).getRandomValues(a);
    return Array.prototype.map.call(a, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  var rid = idPedido();

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = new FormData(form);
    var dados = {
      nome: String(f.get('nome') || '').trim(),
      empresa: String(f.get('empresa') || '').trim(),
      whatsapp: String(f.get('whatsapp') || '').trim(),
      email: String(f.get('email') || '').trim(),
      tipo: tipo,
      mensagem: String(f.get('mensagem') || '').trim(),
      contato: String(f.get('contato') || 'WhatsApp'),
      lgpd: !!f.get('lgpd'),
      site: String(f.get('site') || ''),
      origem: location.pathname,
      requestId: rid
    };
    if (!dados.nome) return mostrarErro('Informe seu nome.');
    if (!dados.whatsapp && !dados.email) return mostrarErro('Informe um WhatsApp ou e-mail para contato.');
    if (dados.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(dados.email)) return mostrarErro('Confira o e-mail informado.');
    if (dados.whatsapp && dados.whatsapp.replace(/\D/g, '').length < 10) return mostrarErro('Confira o WhatsApp com DDD.');
    if (!dados.lgpd) return mostrarErro('Para enviar, aceite o uso dos dados para o orçamento.');
    if (!cfg.apiUrl) return mostrarErro('O envio está indisponível no momento. Fale conosco pelo WhatsApp.');

    mostrarErro('');
    enviar.disabled = true;
    var rotulo = enviar.textContent;
    enviar.textContent = 'Enviando…';
    var ctrl = window.AbortController ? new AbortController() : null;
    var limite = setTimeout(function () { if (ctrl) ctrl.abort(); }, 25000);

    fetch(cfg.apiUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(dados),
      signal: ctrl ? ctrl.signal : undefined
    })
      .then(function (r) { return r.json(); })
      .then(function (r) {
        if (!r || !r.ok) throw new Error((r && r.error) || 'falha');
        form.hidden = true;
        document.getElementById('protocolo').textContent = r.protocolo || '';
        ok.hidden = false;
        ok.focus();
      })
      .catch(function (err) {
        var txt = err && err.message && err.message !== 'falha' && err.name !== 'AbortError' && err.name !== 'TypeError'
          ? err.message
          : 'Não foi possível enviar agora. Tente de novo ou fale conosco pelo WhatsApp.';
        mostrarErro(txt);
      })
      .then(function () {
        clearTimeout(limite);
        enviar.disabled = false;
        enviar.textContent = rotulo;
      });
  });

  var novo = document.getElementById('form-novo');
  if (novo) novo.addEventListener('click', function () {
    form.reset(); marcar(''); rid = idPedido();
    ok.hidden = true; form.hidden = false;
    form.querySelector('input[name=nome]').focus();
  });
})();
