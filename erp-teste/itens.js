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
