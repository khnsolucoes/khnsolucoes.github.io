/* arquivos.js — documentos de cada cliente e o que falta entregar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function tela(area) {
    var itens = [], lugar = el('div'), pode = K.pode('arquivos', 'EDITAR'), admin = K.pode('arquivos', 'TUDO');
    area.append(K.topo('Arquivos dos clientes', 'Ficam guardados no Drive da empresa, sem acesso público.'));
    K.carregar(area, function () { return K.api('arquivos.clientes'); }, function (r) { itens = r; desenhar(); return lugar; });
    function desenhar() { lugar.replaceChildren(K.lista({ itens: itens, nome: ['cliente', 'clientes'], buscar: true, aoAbrir: abrir, vazio: { titulo: 'Nenhum cliente', texto: 'Cadastre os clientes para guardar os documentos deles.' }, colunas: [{ rotulo: 'Cliente', valor: function (c) { return c.nome; } }, { rotulo: 'Arquivos', numero: true, valor: function (c) { return c.quantidade ? String(c.quantidade) : ''; } }, { rotulo: 'Falta entregar', valor: function (c) { return c.faltam.length ? K.etiqueta(c.faltam.length > 1 ? c.faltam.length + ' documentos' : c.faltam[0], 'alerta') : ''; } }] })); }
    function abrir(c) {
      K.detalhe(c.nome, function () { return K.api('arquivos.doCliente', { clienteId: c.id }); }, function (r, j) {
        function mudou(n) { j.mostrar(n); itens = itens.map(function (x) { return x.id === n.id ? n : x; }); desenhar(); }
        function enviar() { K.editar({ titulo: 'Adicionar arquivo', rota: 'arquivos.enviar', acao: 'Adicionar', feito: 'Arquivo guardado.', valores: { documento: r.faltam[0] || '' }, aoSalvar: mudou, campos: [{ nome: 'documento', rotulo: 'Documento', obrigatorio: true, limite: 80, sugestoes: r.esperados }, K.campoArquivo({ nome: 'arquivo', rotulo: 'Arquivo', obrigatorio: true }), { nome: 'validade', rotulo: 'Validade', tipo: 'data', ajuda: 'Só para documento que vence.' }, { nome: 'observacao', rotulo: 'Observação', limite: 300 }], preparar: function (d) { return K.lerArquivo(d.arquivo).then(function (a) { return Object.assign(a, { clienteId: r.id, documento: d.documento, validade: d.validade, observacao: d.observacao }); }); } }); }
        return [r.faltam.length ? el('p', { class: 'recado alerta' }, 'Falta entregar: ' + r.faltam.join(', ') + '.') : null, pode ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Adicionar arquivo', enviar, 'principal')) : null,
          r.itens.length ? el('ul', { class: 'pagos' }, r.itens.map(function (a) { return el('li', {}, el('span', {}, a.tipo, el('small', {}, a.nome + (a.validade ? ', válido até ' + data(a.validade) : '')), a.observacao ? el('small', {}, a.observacao) : null), el('span', { class: 'lado' }, a.vencido ? K.etiqueta('Vencido', 'erro') : null, K.botao('Baixar', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('arquivos.baixar', { id: a.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }, 'liso'),
            admin ? K.botao('Retirar', function () { K.confirmar('Retirar o arquivo?', a.tipo + ', ' + a.nome + '. Ele sai da lista deste cliente.', 'Retirar', true).then(function (s) { if (s) K.executar('arquivos.retirar', { id: a.id }, function (n) { mudou(n); K.aviso('Arquivo retirado.'); })({ currentTarget: el('button') }); }); }, 'liso') : null)); })) : el('p', { class: 'vago' }, 'Nenhum arquivo ainda.')];
      });
    }
  }
  K.modulo({ nome: 'arquivos', tabelas: { CLIENTES_ARQUIVOS: 'Arquivos dos clientes' }, telas: [{ rota: 'arquivos', grupo: 'Cadastros', titulo: 'Arquivos', icone: 'pasta', mostrar: tela }] });
})();
