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
