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
