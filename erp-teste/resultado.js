/* resultado.js — resultado do período, com estoque e financeiro casados. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  function valor(v) { return el('span', { class: v < 0 ? 'estorno' : null }, v < 0 ? '\u2212' + dinheiro(-v) : dinheiro(v)); }
  function linha(nome, v, ajuda, forte) { return el('li', { class: forte ? 'soma' : null }, el('span', {}, nome, ajuda ? el('small', {}, ajuda) : null), valor(v)); }
  function grupo(nome, v, partes, sinal) { // total com os componentes por baixo
    return partes.length > 1 || partes.length && partes[0].nome !== nome ? el('li', { class: 'com-partes' }, el('details', {}, el('summary', {}, el('span', {}, nome), valor(v)), el('ul', { class: 'pagos' }, partes.map(function (p) { return linha(p.nome, sinal * p.valor); })))) : linha(nome, v);
  }
  function tela(area) {
    var h = K.hoje(), n = 0, visita = area.dataset.visita, lugar = el('div'), de = el('input', { type: 'date', class: 'entrada', id: 'res-de' }), ate = el('input', { type: 'date', class: 'entrada', id: 'res-ate' });
    function mes(x) { var a = new Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1 + x, 1)), b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)); de.value = a.toISOString().slice(0, 10); ate.value = b.toISOString().slice(0, 10); ver(); }
    de.onchange = ate.onchange = ver;
    area.append(K.topo('Resultado', 'O que a empresa ganhou no período, com o estoque e o financeiro juntos.'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'res-de' }, 'De'), de), el('div', {}, el('label', { for: 'res-ate' }, 'Até'), ate), el('div', { class: 'acoes periodo-atalhos' }, K.botao('Este mês', function () { mes(0); }), K.botao('Mês passado', function () { mes(-1); }))), lugar); mes(0);
    function ver() {
      if (!de.value || !ate.value) return; lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('financeiro.resultado', { de: de.value, ate: ate.value }); }, montar);
    }
  }
  function montar(r) {
    var e = r.estoque, o = r.onde;
    function quadro(t, ajuda, filhos) { return el('section', { class: 'quadro painel pilha' }, el('div', {}, el('h2', {}, t), ajuda ? el('p', { class: 'ajuda' }, ajuda) : null), filhos); }
    function se(nome, v, ajuda) { return v ? linha(nome, v, ajuda) : null; }
    var conta = quadro('Resultado do período', '', el('ul', { class: 'pagos resultado' }, grupo('Vendas e outras receitas', r.totalReceitas, r.receitas, 1), r.temEstoque ? linha('Custo do que foi vendido', -r.custoVendido) : null, r.temEstoque ? linha('Sobrou das vendas', r.bruto, r.totalReceitas > 0 ? K.numero(Math.round(r.bruto / r.totalReceitas * 1000) / 10) + '% do que entrou em vendas e receitas' : '', true) : null,
      r.ajustes.map(function (a) { return linha(a.nome, a.valor); }), grupo('Despesas', -r.totalDespesas, r.despesas, -1), linha('Resultado', r.resultado, '', true)));
    var onde = quadro('Onde ele está', 'O resultado tem de aparecer em algum destes lugares.', [el('ul', { class: 'pagos resultado' }, linha('Caixa e bancos', o.caixa, 'Entradas menos saídas'), linha('A receber', o.receber, o.receber < 0 ? 'Recebeu contas de antes, ou adiantado' : 'Vendeu e ainda não recebeu'), linha('A pagar', o.pagar, o.pagar > 0 ? 'Pagou mais contas do que fez' : 'Comprou ou gastou e ainda não pagou'), r.temEstoque ? linha('Mercadoria no estoque', o.estoque, o.estoque < 0 ? 'O estoque diminuiu' : 'O estoque aumentou') : null, linha('Soma', Math.round((r.resultado - r.diferenca) * 100) / 100, '', true)),
      r.bate ? el('p', { class: 'recado certo' }, 'Estoque e financeiro batem.') : el('p', { class: 'recado erro' }, 'Diferença de ' + dinheiro(Math.abs(r.diferenca)) + ' entre as duas contas. Avise quem cuida do sistema.'), r.aEntregar ? el('p', { class: 'ajuda' }, 'Fora desta conta: ' + dinheiro(r.aEntregar) + ' de orçamentos e reservas cobrados e ainda não entregues. Entram no dia da entrega, junto com o custo.') : null]);
    var est = e ? quadro('Estoque, pelo custo', 'Como o valor da mercadoria mudou no período.', el('ul', { class: 'pagos resultado' }, linha('Antes do período', e.antes), se('Saldo inicial de itens', e.inicial, 'Mercadoria que a empresa já tinha'), se('Compras', e.compras), se('Vendido ou usado em serviço', e.vendido), se('Quebras e perdas', e.perdas), se('Inventário e contagens', e.inventario), se('Uso interno', e.usoInterno), se('Lançado à mão', e.avulso), linha('No fim do período', e.fim, '', true),
      e.ajusteCusto ? [linha('Diferença de custo', e.ajusteCusto, 'O custo de itens mudou no cadastro, ou são centavos de arredondamento'), linha('Estoque hoje, pelo cadastro', e.cadastro, '', true)] : null)) : null;
    var pend = r.temEstoque ? quadro('Para conferir', r.pendencias.length ? 'Lançamentos em que o estoque e o financeiro contam histórias diferentes.' : '', r.pendencias.length ? r.pendencias.map(function (p) {
      return el('details', { class: 'pendencia' }, el('summary', {}, el('span', {}, p.titulo), el('strong', {}, String(p.total))), el('p', { class: 'ajuda' }, p.ajuda), el('ul', {}, p.itens.map(function (i) { return el('li', {}, i); }), p.total > p.itens.length ? el('li', {}, 'e mais ' + (p.total - p.itens.length)) : null), !K.pode(p.rota, 'VER') ? null : el('a', { class: 'botao liso', href: '#/' + p.rota }, 'Abrir'));
    }) : el('p', {}, 'Nada pendente no período.')) : null;
    return el('div', { class: 'pilha' }, el('div', { class: 'resultado-lados' }, conta, onde, est, pend), el('p', { class: 'vago' }, 'Venda conta no dia da venda; orçamento, no dia da entrega; conta avulsa, no vencimento; atendimento e pacote, quando são recebidos. Compra de mercadoria só vira custo quando é vendida, perdida ou usada. É um relatório de gestão e não substitui o contador.'));
  }
  K.modulo({ nome: 'financeiro', telas: [{ rota: 'resultado', grupo: 'Financeiro', titulo: 'Resultado', icone: 'resultado', mostrar: tela }] });
})();
