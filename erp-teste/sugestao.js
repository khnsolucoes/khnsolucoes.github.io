/* sugestao.js — sugestão de compra: o que comprar, quanto e de quem, para não faltar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  function un(v, u) { return K.numero(v) + '\u00a0' + u; }
  function media(v) { return v < 0.01 ? 'menos de 0,01' : K.numero(Math.round(v * 100) / 100); }

  function tela(area) {
    var n = 0, visita = area.dataset.visita, lugar = el('div');
    function numero(id, rotulo) { return el('div', {}, el('label', { for: id }, rotulo), el('input', { type: 'text', inputmode: 'numeric', class: 'entrada dias-campo', id: id, value: '', onchange: ver, maxlength: 3 })); }
    var cobrir = numero('sug-cobrir', 'Comprar para quantos dias'), entrega = numero('sug-entrega', 'Dias até chegar'), dias = el('select', { class: 'entrada', id: 'sug-dias', onchange: ver }, [[7, '7 dias'], [15, '15 dias'], [30, '30 dias'], [60, '60 dias'], [90, '90 dias'], [180, '6 meses'], [365, '1 ano']].map(function (x) { return el('option', { value: x[0] }, 'Últimos ' + x[1]); }));
    dias.value = '30';
    area.append(K.topo('Sugestão de compra', 'O que está para faltar e quanto comprar, pela média de venda.'), el('div', { class: 'periodo' }, cobrir, entrega, el('div', {}, el('label', { for: 'sug-dias' }, 'Média de venda dos'), dias)), lugar); ver();
    function campo(c) { return c.querySelector('input'); }
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('estoque.sugestao', { cobrir: campo(cobrir).value.trim(), entrega: campo(entrega).value.trim(), dias: Number(dias.value) }); }, montar);
    }
    function montar(r) {
      campo(cobrir).value = r.cobrir; campo(entrega).value = r.entrega;
      if (!r.itens.length) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Nada para comprar agora'), el('p', {}, 'O que está em estoque dá até a próxima compra chegar, com ' + r.folga + (r.folga === 1 ? ' dia' : ' dias') + ' de folga.'));
      var geral = el('dd', {}), grupos = {}, ordem = [];
      r.itens.forEach(function (i) { var k = i.fornecedorId || '-'; if (!grupos[k]) { grupos[k] = { id: i.fornecedorId, nome: i.fornecedorNome || (r.compras ? 'Sem compra anterior' : 'Itens'), whatsapp: i.fornecedorWhatsapp, itens: [] }; ordem.push(k); } i.pedir = i.quantidade; grupos[k].itens.push(i); });
      var falta = r.itens.filter(function (i) { return i.saldo <= 0; }).length, estranho = r.itens.filter(function (i) { return i.poucoHistorico; }).length;
      function somar() { geral.textContent = dinheiro(ordem.reduce(function (s, k) { return s + grupos[k].somar(); }, 0)); }
      var avisar = []; // refaz os avisos sem perder as quantidades digitadas
      r.avisar = function (pedidos) { r.itens.forEach(function (i) { i.pedidos = pedidos[i.id] || []; }); avisar.forEach(function (fn) { fn(); }); }; r.aoAvisar = function (fn) { avisar.push(fn); };
      var blocos = ordem.map(function (k) { return grupo(grupos[k], somar, r); }); somar();
      return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, el('div', {}, el('dt', {}, 'Itens para comprar'), el('dd', {}, String(r.itens.length))), el('div', {}, el('dt', {}, 'Já em falta'), el('dd', {}, String(falta))), el('div', {}, el('dt', {}, 'Valor estimado'), geral)),
        estranho ? el('p', { class: 'recado neutro' }, (estranho === 1 ? '1 item tem' : estranho + ' itens têm') + ' menos de 7 dias de histórico. Confira a quantidade antes de comprar.') : null, blocos);
    }
    function grupo(g, somarTudo, r) {
      var total = el('strong', {}), acoes = el('div', { class: 'acoes' });
      g.somar = function () { var t = g.itens.reduce(function (s, i) { return s + Math.round(i.pedir * i.preco * 100) / 100; }, 0); total.textContent = dinheiro(t); return t; };
      function escolhidos() { return g.itens.filter(function (i) { return i.pedir > 0; }); }
      function texto() { return 'Olá! Pedido de ' + window.MARCA.nome + ':\n\n' + escolhidos().map(function (i) { return '- ' + K.numero(i.pedir) + ' ' + i.unidade + ' de ' + i.nome + (i.codigo ? ' (' + i.codigo + ')' : ''); }).join('\n') + '\n\nPode confirmar o preço e o prazo de entrega?'; }
      function comItens(fn) { return function (ev) { if (!escolhidos().length) return K.aviso('Informe a quantidade de pelo menos um item.', true); fn(ev); }; }
      var gravar = K.gravador('estoque.pedidoAnotar');
      function anotar() {
        if (!K.pode('estoque', 'EDITAR')) return;
        gravar({ fornecedorId: g.id, itens: escolhidos().map(function (i) { return { produtoId: i.id, quantidade: i.pedir }; }) }).then(function (x) { r.avisar(x.pedidos); }).catch(function (e) { K.aviso('O pedido não foi anotado. ' + e.message, true); });
      }
      acoes.append(K.botao('Copiar o pedido', comItens(function () { K.copiar(texto()); anotar(); })));
      if (g.whatsapp) acoes.append(K.botao('Pedir no WhatsApp', comItens(function () { window.open(K.whatsapp(g.whatsapp, texto()), '_blank', 'noopener'); anotar(); })));
      if (r.compras && K.compras && K.pode('compras', 'EDITAR')) acoes.append(K.botao('Lançar a compra', comItens(function (ev) {
        K.compras.lancar(ev.currentTarget, { fornecedorId: g.id, itens: escolhidos().map(function (i) { return { produtoId: i.id, descricao: i.nome, unidade: i.unidade, pecas: i.pedir, preco: i.preco }; }) }, ver);
      }), 'principal'));
      return el('section', { class: 'quadro sugestao' }, el('div', { class: 'secao-topo' }, el('h2', {}, g.nome), total), el('ul', { class: 'contagem-lista' }, g.itens.map(function (i, x) {
        var id = 'sug-' + (g.id || 'x') + '-' + x, q = el('input', { type: 'text', inputmode: 'decimal', class: 'entrada', id: id, value: String(i.quantidade).replace('.', ','), 'aria-label': 'Comprar ' + i.nome, oninput: function () { i.pedir = Math.max(0, K.lerNumero(q.value) || 0); pintar(); somarTudo(); } }), custo = el('span', { class: 'lado' }), feitos = el('span', { class: 'ja-pedido', role: 'status' });
        function pintar() { custo.textContent = i.preco ? dinheiro(Math.round(i.pedir * i.preco * 100) / 100) : 'Sem custo'; } pintar();
        function avisos() {
          feitos.replaceChildren.apply(feitos, i.pedidos.map(function (p) {
            return el('small', {}, 'Já pedido: ' + un(p.quantidade, i.unidade) + ' em ' + K.formato.data(p.data) + (p.por ? ', por ' + p.por : '') + '. ', K.pode('estoque', 'EDITAR') ? K.botao('Tirar aviso', K.executar('estoque.pedidoTirar', { id: p.id }, function (x) { r.avisar(x.pedidos); }), 'liso') : null);
          }));
        } r.aoAvisar(avisos); avisos();
        var fatos = ['Tem ' + un(i.saldo, i.unidade), i.media ? 'sai ' + media(i.media) + ' por dia' : '', i.saldo > 0 && i.diasEstoque !== null ? 'dá para ' + (i.diasEstoque < 1 ? 'menos de 1 dia' : i.diasEstoque === 1 ? '1 dia' : i.diasEstoque + ' dias') : '', i.reservado ? un(i.reservado, i.unidade) + ' em orçamento aprovado' : '', i.minimo ? 'mínimo ' + un(i.minimo, i.unidade) : ''].filter(Boolean).join(', ');
        return el('li', {}, el('span', { class: 'c-nome' }, i.nome, ' ', K.etiqueta(i.motivos[0], i.motivos[0] === 'Está acabando' || i.motivos[0] === 'No estoque mínimo' ? 'alerta' : 'erro'), el('small', {}, fatos + '.'), feitos), custo, el('span', { class: 'c-campo' }, q, el('span', {}, i.unidade)));
      })), acoes);
    }
  }
  K.modulo({ nome: 'estoque', telas: [{ rota: 'sugestao-compra', grupo: 'Estoque', titulo: 'Sugestão de compra', icone: 'comprar', mostrar: tela }] });
})();
