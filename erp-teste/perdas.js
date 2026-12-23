/* perdas.js — lançamento de quebras e perdas, aprovação e cancelamento. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { LANCADA: ['Lançada', 'certo'], PENDENTE: ['Espera aprovação', 'alerta'], RECUSADA: ['Recusada', 'erro'], CANCELADA: ['Cancelada', ''] };
  function etiqueta(p) { return K.etiqueta(SIT[p.situacao][0], SIT[p.situacao][1]); }

  /** Também chamado pela ficha do item, em Estoque. inicial: { id, nome } */
  K.lancarPerda = function (feito, inicial) {
    return K.api('perdas.opcoes').then(function (o) {
      if (!o.ativa) return K.aviso('O tipo de operação Perda ou quebra está desativado. Ative em Tipos de operação.', true);
      if (!o.produtos.length) return K.aviso('Nenhum item controla estoque. Marque isso no cadastro do produto ou material.', true);
      var total = el('strong', {}, dinheiro(0)), aviso = el('p', { class: 'ajuda' }), p = inicial && o.produtos.find(function (x) { return x.id === inicial.id; });
      K.editar({ titulo: 'Lançar quebra ou perda', larga: true, rota: 'perdas.salvar', acao: 'Lançar', aoSalvar: function (r) { K.aviso(r.situacao === 'PENDENTE' ? 'Enviada. O saldo muda quando um administrador aprovar.' : 'Perda lançada e baixada do estoque.'); feito(r); },
        valores: { data: K.hoje(), motivo: o.motivos.length === 1 ? o.motivos[0] : '', itens: p ? [{ produtoId: p.id, descricao: p.nome, unidade: p.unidade, preco: p.custo, pecas: 1 }] : [] },
        campos: [{ nome: 'motivo', rotulo: 'Motivo', meia: true, obrigatorio: true, opcoes: o.motivos.map(function (m) { return { valor: m, rotulo: m }; }) }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true },
          K.camposItens({ produtos: o.produtos, preco: function (x) { return x.custo; }, rotuloPreco: 'Custo', precoFixo: true, aoMudar: function (t) { total.textContent = dinheiro(t); aviso.textContent = o.limite && t > o.limite && !K.pode('estoque', 'TUDO') ? 'Acima de ' + dinheiro(o.limite) + ', um administrador precisa aprovar.' : ''; } }),
          { nome: 'resumo', rotulo: 'Total pelo custo', tipo: 'proprio', criar: function () { return { elemento: el('div', {}, el('p', { class: 'total', role: 'status' }, total), aviso), ler: function () { return ''; } }; } },
          { nome: 'observacao', rotulo: 'O que aconteceu', tipo: 'area', limite: 500 }] });
    }).catch(function (e) { K.aviso(e.message, true); });
  };

  function tela(area) {
    var pode = K.pode('estoque', 'EDITAR'), admin = K.pode('estoque', 'TUDO');
    function nova(ev) { K.ocupar(ev.currentTarget, function () { return K.lancarPerda(tabela.trocar); }); }
    area.append(K.topo('Quebras e perdas', '', pode ? K.botao('Lançar quebra ou perda', nova, 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('perdas.listar'); }, ordenar: function (a, b) { return (b.situacao === 'PENDENTE') - (a.situacao === 'PENDENTE') || (a.data + a.id < b.data + b.id ? 1 : -1); }, lista: { nome: ['lançamento', 'lançamentos'], buscar: true, aoAbrir: abrir,
      vazio: { titulo: 'Nenhuma perda lançada', texto: 'Quebrou, venceu ou sumiu? Lance aqui para o saldo bater e o prejuízo aparecer nos relatórios.', acao: pode ? { texto: 'Lançar quebra ou perda', fn: nova } : null }, colunas: [
        { rotulo: 'Itens', valor: function (p) { return p.itens.map(function (i) { return K.numero(i.quantidade) + ' ' + i.unidade + ' de ' + i.descricao; }).join(', '); } }, { rotulo: 'Motivo', valor: function (p) { return p.motivo; } }, { rotulo: 'Data', curto: true, valor: function (p) { return data(p.data); } },
        { rotulo: 'Valor', numero: true, valor: function (p) { return dinheiro(p.total); } }, { rotulo: 'Situação', valor: etiqueta }] } });
    function abrir(p) {
      function feito(texto) { return function (n) { j.fechar(); tabela.trocar(n); K.aviso(texto); }; }
      var b = [];
      if (admin && p.situacao === 'PENDENTE') b.push(K.botao('Aprovar', K.executar('perdas.decidir', { id: p.id, aprovar: true }, feito('Aprovada e baixada do estoque.')), 'principal'), K.botao('Recusar', function () { K.pedirMotivo({ titulo: 'Recusar a perda?', texto: 'O saldo continua como está.', rota: 'perdas.decidir', dados: { id: p.id, aprovar: false }, acao: 'Recusar', feito: feito('Perda recusada.') }); }));
      if (admin && p.situacao === 'LANCADA') b.push(K.botao('Cancelar lançamento', function () { K.pedirMotivo({ titulo: 'Cancelar a perda?', texto: 'Os itens voltam ao estoque. O lançamento continua no histórico.', rota: 'perdas.cancelar', dados: { id: p.id }, acao: 'Cancelar lançamento', feito: feito('Perda cancelada.') }); }, 'perigo'));
      var j = K.janela('Perda ' + p.id, [K.fichas([['Situação', etiqueta(p)], ['Motivo', p.motivo], ['Data', data(p.data)], ['Lançada por', p.por], ['O que aconteceu', p.observacao], ['Total pelo custo', el('strong', {}, dinheiro(p.total))], ['Decisão', p.decididoPor ? p.decididoPor + ', em ' + K.formato.dataHora(p.decididoEm) : ''], ['Justificativa', p.justificativa]]),
        K.tabelaItens(p.itens.map(function (i) { return Object.assign({}, i, { preco: i.custo }); }), 'Custo'), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null], { larga: true });
    }
  }
  K.modulo({ nome: 'estoque', tabelas: { ESTOQUE_PERDAS: 'Quebras e perdas' }, acoes: { APROVAR_PERDA: 'Aprovou a perda', RECUSAR_PERDA: 'Recusou a perda' }, telas: [{ rota: 'perdas', grupo: 'Estoque', titulo: 'Quebras e perdas', icone: 'quebra', mostrar: tela }] });
})();
