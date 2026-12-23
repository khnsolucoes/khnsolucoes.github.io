/* relatorio-giro.js — média de venda e dias de estoque por item. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { FALTA: ['Sem estoque', 'erro'], ACABANDO: ['Acabando', 'alerta'], NORMAL: ['Normal', 'certo'], EXCESSO: ['Sobrando', ''], PARADO: ['Sem venda', ''], NOVO: ['Item novo', ''] };
  function etiqueta(i) { return K.etiqueta(SIT[i.situacao][0], SIT[i.situacao][1]); }
  function media(v) { return !v ? '0' : v < 0.01 ? 'menos de 0,01' : K.numero(Math.round(v * 100) / 100); }
  function dias(n) { return n === null ? '' : n > 999 ? 'mais de 999' : K.numero(n); }

  function tela(area) {
    var n = 0, visita = area.dataset.visita, lugar = el('div'), filtro = '';
    var periodo = el('select', { class: 'entrada', id: 'giro-dias', onchange: ver }, [[7, '7 dias'], [15, '15 dias'], [30, '30 dias'], [60, '60 dias'], [90, '90 dias'], [180, '6 meses'], [365, '1 ano']].map(function (x) { return el('option', { value: x[0], selected: x[0] === 30 }, 'Últimos ' + x[1]); })), interno = el('input', { type: 'checkbox', onchange: ver });
    periodo.value = '30';
    area.append(K.topo('Média de venda e dias de estoque', 'Quanto sai por dia, em média, e por quanto tempo o saldo de hoje ainda dá.'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'giro-dias' }, 'Calcular a média com'), periodo), el('label', { class: 'marcar giro-interno' }, interno, 'Somar o uso interno')), lugar); ver();
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('estoque.giro', { dias: Number(periodo.value), usoInterno: interno.checked }); }, function (r) {
        var tabela = el('div'), por = {}; r.itens.forEach(function (i) { var x = por[i.situacao] = por[i.situacao] || { n: 0, valor: 0 }; x.n++; x.valor += i.valor; });
        function q(s) { return por[s] ? por[s].n : 0; }
        function pintar() {
          tabela.replaceChildren(K.lista({ itens: r.itens.filter(function (i) { return !filtro || i.situacao === filtro; }), nome: ['item', 'itens'], buscar: true, aoAbrir: function (i) { abrir(i, r); }, vazio: { titulo: filtro ? 'Nenhum item nesta situação' : 'Nenhum item com estoque', texto: filtro ? 'Escolha outro filtro ou período.' : 'Marque Controlar o estoque no cadastro do produto ou material e lance as entradas.' }, colunas: [
            { rotulo: 'Item', valor: function (i) { return i.nome; }, busca: function (i) { return i.nome + ' ' + i.codigo + ' ' + i.categoria; } }, { rotulo: 'Vendido', numero: true, valor: function (i) { return K.numero(i.vendido) + '\u00a0' + i.unidade; } }, { rotulo: 'Média por dia', numero: true, valor: function (i) { return media(i.media); } },
            { rotulo: 'Saldo', numero: true, valor: function (i) { return K.numero(i.saldo) + '\u00a0' + i.unidade; } }, { rotulo: 'Dias de estoque', numero: true, valor: function (i) { return i.diasEstoque === null ? '' : el('strong', { class: i.situacao === 'FALTA' ? 'estorno' : null }, dias(i.diasEstoque)); } }, { rotulo: 'Dá até', curto: true, valor: function (i) { return data(i.acaba); } }, { rotulo: 'Situação', valor: etiqueta }] }));
        }
        if (filtro && !q(filtro)) filtro = '';
        pintar(); if (!r.itens.length) return tabela;
        var parado = por.PARADO ? por.PARADO.valor : 0;
        return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, [['Sem estoque', String(q('FALTA')), 'com venda no período'], ['Acabando', String(q('ACABANDO')), 'até ' + r.minimo + ' dias de estoque'], ['Sobrando', String(q('EXCESSO')), 'mais de ' + r.maximo + ' dias'], ['Parado sem venda', dinheiro(parado), q('PARADO') === 1 ? '1 item, pelo custo' : q('PARADO') + ' itens, pelo custo']].map(function (x) { return el('div', {}, el('dt', {}, x[0]), el('dd', {}, x[1], el('small', {}, x[2]))); })),
          K.estoque.abas('Situação', [['', 'Todos']].concat(Object.keys(SIT).filter(q).map(function (s) { return [s, SIT[s][0]]; })), filtro, function (s) { filtro = s; pintar(); }), tabela);
      });
    }
  }
  function abrir(i, r) {
    var fora = i.diasContados - i.diasComItem;
    K.janela(i.nome, [K.fichas([['Situação', etiqueta(i)], ['Saldo', K.numero(i.saldo) + ' ' + i.unidade + (i.valor ? ', ' + dinheiro(i.valor) + ' pelo custo' : '')], ['Dias de estoque', dias(i.diasEstoque)], ['Dá até', data(i.acaba)], ['Vendido no período', K.numero(i.vendido) + ' ' + i.unidade], ['Média por dia', media(i.media)], ['Média por semana', i.media ? media(i.media * 7) : ''], ['Média por mês', i.media ? media(i.media * 30) : ''], ['Última venda', data(i.ultimaVenda)]]),
      i.origens.length > 1 ? el('section', { class: 'secao pilha' }, el('h3', {}, 'Por onde saiu'), el('ul', { class: 'pagos' }, i.origens.map(function (o) { return el('li', {}, el('span', {}, o.nome), el('span', {}, K.numero(o.quantidade) + ' ' + i.unidade)); }))) : null,
      el('p', { class: 'ajuda' }, 'Média calculada com ' + (i.diasComItem === 1 ? '1 dia' : i.diasComItem + ' dias') + (i.diasContados < r.dias ? ', porque o item tem movimento há ' + (i.diasContados === 1 ? '1 dia' : i.diasContados + ' dias') : '') + (fora > 0 ? '. ' + (fora === 1 ? '1 dia ficou de fora' : fora + ' dias ficaram de fora') + ' porque o item estava em falta' : '') + '.' + (i.media && i.diasComItem < 7 ? ' Ainda é pouco tempo para confiar no número.' : ''))]);
  }
  K.modulo({ nome: 'estoque', telas: [{ rota: 'dias-estoque', grupo: 'Estoque', titulo: 'Dias de estoque', icone: 'dias', mostrar: tela }] });
})();
