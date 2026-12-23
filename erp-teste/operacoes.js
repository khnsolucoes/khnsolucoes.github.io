/* operacoes.js — regras de cada lançamento. Também traz as formas de pagamento usadas pelas outras telas. */
(function () {
  'use strict';
  var K = KHN;
  K.FORMAS = [['PIX', 'Pix'], ['DINHEIRO', 'Dinheiro'], ['DEBITO', 'Cartão de débito'], ['CREDITO', 'Cartão de crédito'], ['BOLETO', 'Boleto'], ['TRANSFERENCIA', 'Transferência'], ['OUTRO', 'Outra']].map(function (f) { return { valor: f[0], rotulo: f[1] }; });
  K.nomeForma = function (v) { var f = K.FORMAS.find(function (x) { return x.valor === v; }); return f ? f.rotulo : v; };
  var ESTOQUE = [{ valor: 'NENHUM', rotulo: 'Não mexe' }, { valor: 'ENTRADA', rotulo: 'Dá entrada' }, { valor: 'SAIDA', rotulo: 'Dá baixa' }], FIN = [{ valor: 'NENHUM', rotulo: 'Não gera' }, { valor: 'RECEBER', rotulo: 'Gera conta a receber' }, { valor: 'PAGAR', rotulo: 'Gera conta a pagar' }];

  /** O que a operação provoca, em uma frase. */
  K.efeitosOperacao = function (o, efeitos) {
    var t = [];
    if (o.estoque !== 'NENHUM' && efeitos.estoque) t.push(o.estoque === 'ENTRADA' ? 'dá entrada no estoque' : 'dá baixa no estoque');
    if (o.financeiro !== 'NENHUM' && efeitos.financeiro) t.push(o.financeiro === 'RECEBER' ? 'gera conta a receber' : 'gera conta a pagar');
    if (o.comissao && efeitos.comissao) t.push('calcula a comissão');
    if (!t.length) return 'Só registra';
    t = t.length > 1 ? t.slice(0, -1).join(', ') + ' e ' + t[t.length - 1] : t[0];
    return t.charAt(0).toUpperCase() + t.slice(1);
  };

  K.modulo({ nome: 'operacoes', tabelas: { OPERACOES: 'Tipos de operação' }, telas: [{ rota: 'operacoes', titulo: 'Tipos de operação', icone: 'regra', perfis: ['ADMIN'], sistema: true, mostrar: function (area) {
    area.append(K.topo('Tipos de operação', 'O que cada lançamento provoca. A mudança vale para os próximos; o que já foi lançado não se altera.', K.botao('Nova operação', function () { if (dados) abrir(); }, 'principal')));
    var dados = null, atualizar = K.carregar(area, function () { return K.api('operacoes.listar'); }, function (r) {
      dados = r;
      return K.lista({ itens: r.itens.map(function (o) { return Object.assign({ id: o.codigo }, o); }), nome: ['operação', 'operações'], aoAbrir: abrir, vazio: { titulo: 'Nenhuma operação', texto: 'Ative um recurso que use operações.' }, colunas: [
        { rotulo: 'Operação', valor: function (o) { return o.nome; } }, { rotulo: 'Onde é usada', valor: function (o) { return uso(o.uso); } }, { rotulo: 'O que provoca', valor: function (o) { return K.efeitosOperacao(o, r.efeitos); } },
        { rotulo: 'Situação', valor: function (o) { return K.etiqueta(o.ativo ? 'Ativa' : 'Desativada', o.ativo ? 'certo' : ''); } }] });
    });
    function uso(v) { var u = dados.usos.find(function (x) { return x.valor === v; }); return u ? u.rotulo : ''; }
    function abrir(o) {
      var campos = [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 60 }];
      if (!o) campos.push({ nome: 'uso', rotulo: 'Onde é usada', obrigatorio: true, opcoes: dados.usos });
      campos.push({ nome: 'estoque', rotulo: 'Estoque', obrigatorio: true, opcoes: ESTOQUE, ajuda: dados.efeitos.estoque ? '' : 'O recurso Estoque não está ativo: por enquanto, sem efeito.' }, { nome: 'financeiro', rotulo: 'Financeiro', obrigatorio: true, opcoes: FIN, ajuda: dados.efeitos.financeiro ? '' : 'O recurso Financeiro não está ativo: por enquanto, sem efeito.' },
        { nome: 'categoria', rotulo: 'Categoria no financeiro', limite: 60, quando: function (d) { return d.financeiro !== 'NENHUM'; } }, { nome: 'comissao', rotulo: 'Calcula comissão do responsável', tipo: 'booleano', quando: function (d) { return (o ? o.uso : d.uso) === 'VENDA'; } }, { nome: 'ativo', rotulo: 'Ativa', tipo: 'booleano' });
      K.editar({ titulo: o ? o.nome : 'Nova operação', rota: 'operacoes.salvar', acao: 'Salvar operação', feito: 'Operação salva.', campos: campos, valores: o || { estoque: 'NENHUM', financeiro: 'NENHUM', ativo: true }, preparar: function (d) { if (o) { d.codigo = o.codigo; d.uso = o.uso; } if (d.uso !== 'VENDA') d.comissao = false; return d; }, aoSalvar: atualizar });
    }
  } }] });
})();
