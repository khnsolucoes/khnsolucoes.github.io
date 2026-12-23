/* compras.js — lançamento de compras. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  K.modulo({ nome: 'compras', tabelas: { COMPRAS: 'Compras' }, telas: [{ rota: 'compras', grupo: 'Estoque', titulo: 'Compras', icone: 'compra', mostrar: function (area) {
    var pode = K.pode('compras', 'EDITAR');
    area.append(K.topo('Compras', '', pode ? K.botao('Lançar compra', nova, 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('compras.listar'); }, ordenar: function (a, b) { return a.data + a.id < b.data + b.id ? 1 : -1; }, lista: { nome: ['compra', 'compras'], buscar: true, aoAbrir: abrir,
      vazio: { titulo: 'Nenhuma compra lançada', texto: 'A compra dá entrada no estoque e gera a conta a pagar.', acao: pode ? { texto: 'Lançar compra', fn: nova } : null }, colunas: [
        { rotulo: 'Fornecedor', valor: function (c) { return c.fornecedorNome; } }, { rotulo: 'Número', valor: function (c) { return c.id; } }, { rotulo: 'Data', curto: true, valor: function (c) { return K.formato.data(c.data); } }, { rotulo: 'Nota', valor: function (c) { return c.nota; } }, { rotulo: 'Total', numero: true, valor: function (c) { return dinheiro(c.total); } },
        { rotulo: 'Situação', valor: function (c) { return c.situacao === 'CANCELADA' ? K.etiqueta('Cancelada') : K.etiqueta(c.operacaoNome, 'certo'); } }] } });
    function abrir(c) {
      var j = K.janela('Compra de ' + c.fornecedorNome, [K.fichas([['Número', c.id], ['Data', K.formato.data(c.data)], ['Nota', c.nota], ['Operação', c.operacaoNome], ['Frete e outros', c.acrescimo ? dinheiro(c.acrescimo) : ''], ['Desconto', c.desconto ? dinheiro(c.desconto) : ''], ['Total', el('strong', {}, dinheiro(c.total))], ['Observações', c.observacoes], ['Cancelada', c.motivo]]), K.tabelaItens(c.itens, 'Custo'),
        c.situacao !== 'CANCELADA' && K.pode('compras', 'TUDO') ? el('div', { class: 'acoes' }, K.botao('Cancelar compra', function () {
          K.pedirMotivo({ titulo: 'Cancelar a compra?', texto: 'O estoque e as contas a pagar desta compra são desfeitos.', rota: 'compras.cancelar', dados: { id: c.id }, acao: 'Cancelar compra', feito: function (n) { j.fechar(); tabela.trocar(n); K.aviso('Compra cancelada.'); } });
        }, 'perigo')) : null], { larga: true });
    }
    function nova(ev) { lancar(ev.currentTarget, {}, tabela.trocar); }
  } }] });

  /** Abre o formulário de compra. valores: o que já vem preenchido, por exemplo da sugestão de compra. */
  function lancar(botao, valores, aoSalvar) {
    K.ocupar(botao, function () { return K.api('compras.opcoes').then(formulario).catch(function (e) { K.aviso(e.message, true); }); });
    function formulario(o) {
      if (!o.fornecedores.length) return K.aviso('Cadastre um fornecedor antes, em ' + K.termo('Clientes') + ', marcando o papel Fornecedor.', true);
      if (!o.produtos.length) return K.aviso('Cadastre os itens antes, em ' + K.termo('Produtos e serviços') + '.', true);
      var total = el('strong', {}, dinheiro(0)), itens = 0, efeito = el('p', { class: 'ajuda' });
      function op(d) { return o.operacoes.find(function (x) { return x.codigo === d.operacao; }) || {}; }
      function cobra(d) { return o.efeitos.financeiro && op(d).financeiro !== 'NENHUM'; }
      K.editar({ titulo: 'Lançar compra', larga: true, rota: 'compras.salvar', acao: 'Lançar compra', feito: 'Compra lançada.', aoSalvar: aoSalvar, valores: Object.assign({ operacao: o.operacoes[0].codigo, data: K.hoje(), pagamento: 'PRAZO', parcelas: 1, primeiro: K.hoje() }, valores), preparar: function (d) {
        var r = {}; ['fornecedorId', 'operacao', 'data', 'nota', 'itens', 'acrescimo', 'desconto', 'observacoes'].forEach(function (k) { r[k] = d[k]; });
        r.condicao = !cobra(d) ? {} : d.pagamento === 'PAGO' ? { forma: d.forma } : { parcelas: d.parcelas, primeiro: d.primeiro };
        return r;
      }, campos: [{ nome: 'fornecedorId', rotulo: 'Fornecedor', tipo: 'busca', itens: o.fornecedores, obrigatorio: true }, { nome: 'operacao', rotulo: 'Operação', meia: true, obrigatorio: true, opcoes: o.operacoes.map(function (x) { return { valor: x.codigo, rotulo: x.nome }; }) }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true },
        K.camposItens({ produtos: o.produtos, preco: function (p) { return p.custo; }, rotuloPreco: 'Custo', aoMudar: function (t) { itens = t; somar(); } }), { nome: 'acrescimo', rotulo: 'Frete e outros', tipo: 'numero', meia: true }, { nome: 'desconto', rotulo: 'Desconto', tipo: 'numero', meia: true },
        { nome: 'resumo', rotulo: 'Total da compra', tipo: 'proprio', criar: function () { return { elemento: el('p', { class: 'total' }, total), ler: function () { return ''; } }; } },
        { nome: 'pagamento', rotulo: 'Pagamento', meia: true, obrigatorio: true, quando: cobra, opcoes: [{ valor: 'PRAZO', rotulo: 'A pagar' }, { valor: 'PAGO', rotulo: 'Já foi pago' }] }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS, quando: function (d) { return cobra(d) && d.pagamento === 'PAGO'; } },
        { nome: 'parcelas', rotulo: 'Parcelas', tipo: 'inteiro', meia: true, obrigatorio: true, quando: function (d) { return cobra(d) && d.pagamento !== 'PAGO'; } }, { nome: 'primeiro', rotulo: 'Primeiro vencimento', tipo: 'data', meia: true, obrigatorio: true, quando: function (d) { return cobra(d) && d.pagamento !== 'PAGO'; } },
        { nome: 'nota', rotulo: 'Número da nota', meia: true, limite: 60 }, { nome: 'observacoes', rotulo: 'Observações', limite: 500 }] });
      var f = total.closest('form'); f.addEventListener('input', somar); f.addEventListener('change', somar); f.querySelector('.acoes').before(efeito); somar();
      function somar() {
        if (!total.isConnected) return; // os itens somam antes de o formulário existir
        var d = total.closest('form').ler(); total.textContent = dinheiro(itens + K.lerNumero(d.acrescimo) - K.lerNumero(d.desconto)); efeito.textContent = K.efeitosOperacao(op(d), o.efeitos) + '.';
      }
    }
  }
  K.compras = { lancar: lancar };
})();
