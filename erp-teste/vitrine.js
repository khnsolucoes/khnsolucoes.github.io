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
