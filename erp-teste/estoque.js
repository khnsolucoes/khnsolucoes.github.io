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
