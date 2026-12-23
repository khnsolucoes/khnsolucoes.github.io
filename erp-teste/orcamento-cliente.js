/* orcamento-cliente.js — página que o cliente abre pelo link: vê os itens e responde. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  K.publica('orcamento', function (corpo, token) {
    document.title = 'Orçamento | ' + MARCA.nome;
    K.carregar(corpo, function () { return K.api('orcamentos.publico.ver', { token: token }); }, function (o) { var area = el('div'); mostrar(o); return area;
      function mostrar(o) {
        var recado = o.aceito || o.situacao === 'APROVADO' ? ['certo', 'Você aceitou este orçamento. A empresa vai entrar em contato para combinar os próximos passos.'] : { VENCIDO: ['alerta', 'A validade deste orçamento terminou em ' + data(o.validade) + '. Peça uma atualização à empresa.'], RECUSADO: ['neutro', 'Este orçamento foi recusado.'], CONCLUIDO: ['certo', 'Pedido entregue.'], CANCELADO: ['neutro', 'Este orçamento foi cancelado.'] }[o.situacao];
        area.replaceChildren(el('div', { class: 'pilha' }, el('div', {}, el('h1', {}, o.titulo || 'Orçamento'), el('p', { class: 'vago' }, 'Orçamento ' + o.numero + ', de ' + data(o.data) + ', para ' + o.clienteNome)),
          recado ? el('p', { class: 'recado ' + recado[0], role: 'status' }, recado[1]) : null,
          el('div', { class: 'quadro' }, el('ul', { class: 'itens-cliente' }, o.itens.map(function (i) {
            return el('li', {}, el('div', {}, el('strong', {}, i.descricao), el('small', {}, (i.largura ? K.numero(i.pecas) + ' × ' + K.numero(i.largura) + ' m × ' + K.numero(i.altura) + ' m = ' : '') + K.numero(i.quantidade) + ' ' + i.unidade + ' a ' + dinheiro(i.preco))), el('span', {}, dinheiro(i.total)));
          }), o.acrescimo ? el('li', {}, el('span', {}, 'Acréscimo'), el('span', {}, dinheiro(o.acrescimo))) : null, o.desconto ? el('li', {}, el('span', {}, 'Desconto'), el('span', {}, '\u2212' + dinheiro(o.desconto))) : null,
            el('li', { class: 'soma' }, el('strong', {}, 'Total'), el('strong', {}, dinheiro(o.total))))),
          K.fichas([['Pagamento', o.pagamento], ['Válido até', data(o.validade)], ['Previsão de entrega', data(o.entrega)], ['Observações', o.observacoes], ['Condições', o.condicoes]]),
          o.podeResponder ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Aceitar o orçamento', function () { responder(true); }, 'principal'), K.botao('Não vou aceitar', function () { responder(false); })) : null));
      }
      function responder(sim) {
        K.editar({ titulo: sim ? 'Aceitar o orçamento' : 'Não aceitar', antes: el('p', {}, sim ? 'Total de ' + dinheiro(o.total) + '. A empresa recebe a sua resposta na hora.' : 'Se quiser, diga o motivo. Ajuda a empresa a refazer a proposta.'), rota: 'orcamentos.publico.responder', acao: sim ? 'Aceitar' : 'Enviar resposta', feito: 'Resposta enviada.', aoSalvar: function (n) { o = n; mostrar(n); }, valores: { nome: '' },
          campos: sim ? [{ nome: 'nome', rotulo: 'Seu nome', obrigatorio: true, limite: 120 }] : [{ nome: 'motivo', rotulo: 'Motivo', tipo: 'area', limite: 300 }], preparar: function (d) { d.token = token; d.resposta = sim ? 'ACEITAR' : 'RECUSAR'; return d; } });
      }
    });
  });
})();
