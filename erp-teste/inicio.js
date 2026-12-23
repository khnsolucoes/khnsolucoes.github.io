/* inicio.js — primeira tela: números do dia e o que pede atenção, enviados pelos módulos ativos. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  K.modulo({ nome: 'inicio', telas: [{ rota: 'inicio', titulo: 'Início', icone: 'inicio', primeira: true, mostrar: function (area) {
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
