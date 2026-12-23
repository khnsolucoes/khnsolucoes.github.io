/* relatorio-auditoria.js — auditoria: o que mudou o saldo sem ser compra, venda, produção ou atendimento. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data, sinal = K.estoque.sinal, abas = K.estoque.abas;
  function telaAuditoria(area) {
    var h = K.hoje(), n = 0, visita = area.dataset.visita, lugar = el('div'), de = el('input', { type: 'date', class: 'entrada', id: 'aud-de', value: h.slice(0, 8) + '01' }), ate = el('input', { type: 'date', class: 'entrada', id: 'aud-ate', value: h });
    de.onchange = ate.onchange = ver;
    area.append(K.topo('Auditoria de estoque', 'Tudo o que mudou o saldo sem ser compra, venda, produção ou atendimento: quem lançou, quando e quanto custou.'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'aud-de' }, 'De'), de), el('div', {}, el('label', { for: 'aud-ate' }, 'Até'), ate)), lugar); ver();
    function ver() {
      if (!de.value || !ate.value) return; lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('estoque.auditoria', { de: de.value, ate: ate.value }); }, function (r) {
        var grupo = '', tabela = el('div');
        function pintar() {
          tabela.replaceChildren(K.lista({ itens: r.linhas.filter(function (l) { return !grupo || l.grupo === grupo; }), nome: ['lançamento', 'lançamentos'], buscar: true, aoAbrir: function (l) { K.janela(l.item, K.fichas([['O que foi', l.tipo], ['Quantidade', el('span', {}, sinal(l.quantidade, K.numero), ' ' + l.unidade)], ['Valor pelo custo', sinal(l.valor, dinheiro)], ['Data', data(l.data)], ['Lançado em', K.formato.dataHora(l.em)], ['Por', l.quem], ['Observação', l.observacao], ['Origem', l.origemId]])); },
            vazio: { titulo: 'Nenhum lançamento no período', texto: 'Escolha outras datas.' }, colunas: [{ rotulo: 'Item', valor: function (l) { return l.item; } }, { rotulo: 'O que foi', valor: function (l) { return l.tipo; } }, { rotulo: 'Data', curto: true, valor: function (l) { return data(l.data); } }, { rotulo: 'Quantidade', numero: true, valor: function (l) { return sinal(l.quantidade, K.numero); } }, { rotulo: 'Valor', numero: true, valor: function (l) { return l.valor ? sinal(l.valor, dinheiro) : ''; } }, { rotulo: 'Por', valor: function (l) { return l.quem; } }] }));
        }
        pintar(); if (!r.total) return tabela;
        function quadro(t, l) { return l.length ? el('section', { class: 'quadro painel pilha' }, el('h2', {}, t), el('ul', { class: 'pagos' }, l)) : null; }
        return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, r.grupos.map(function (g) { return el('div', {}, el('dt', {}, g.nome), el('dd', {}, sinal(g.entradas - g.saidas, dinheiro), g.entradas && g.saidas ? el('small', {}, 'Faltas ' + dinheiro(g.saidas) + ', sobras ' + dinheiro(g.entradas)) : null)); })),
          el('div', { class: 'auditoria-lados' }, quadro('Perdas por motivo', r.motivos.map(function (m) { return el('li', {}, el('span', {}, m.nome), el('strong', {}, dinheiro(m.valor))); })), quadro('Itens com maior prejuízo', r.itens.filter(function (x) { return x.valor < 0; }).slice(0, 8).map(function (x) { return el('li', {}, el('span', {}, x.nome, el('small', {}, K.numero(Math.abs(x.quantidade)) + ' ' + x.unidade)), el('strong', {}, dinheiro(-x.valor))); }))),
          abas('Lançamentos', [['', 'Todos']].concat(r.grupos.map(function (g) { return [g.codigo, g.nome]; })), '', function (g) { grupo = g; pintar(); }), tabela, r.total > r.linhas.length ? el('p', { class: 'vago' }, 'Mostrando os 1.000 mais recentes de ' + K.numero(r.total) + '. Os totais incluem todos.') : null);
      });
    }
  }
  K.modulo({ nome: 'estoque', telas: [{ rota: 'auditoria-estoque', grupo: 'Estoque', titulo: 'Auditoria de estoque', icone: 'auditoria', perfis: ['ADMIN'], mostrar: telaAuditoria }] });
})();
