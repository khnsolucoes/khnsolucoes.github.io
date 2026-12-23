/* produtos.js — cadastro de produtos, materiais e serviços. */
(function () {
  'use strict';
  var K = KHN, dinheiro = K.formato.dinheiro;
  var TIPOS = [{ valor: 'PRODUTO', rotulo: 'Produto que vendo' }, { valor: 'MATERIAL', rotulo: 'Material que uso' }, { valor: 'SERVICO', rotulo: 'Serviço' }], CURTO = { PRODUTO: 'Produto', MATERIAL: 'Material', SERVICO: 'Serviço' };
  K.modulo({ nome: 'produtos', tabelas: { PRODUTOS: 'Produtos e serviços' }, acoes: { CUSTO_MEDIO: 'Refez o custo médio' }, telas: [{ rota: 'produtos', grupo: 'Cadastros', titulo: 'Produtos e serviços', icone: 'etiqueta', mostrar: function (area) {
    var unidades = [], itens = [], pode = K.pode('produtos', 'EDITAR'), novo = function () { abrir(); };
    function abrir(p) {
      var naoServico = function (d) { return d.tipo !== 'SERVICO'; }, categorias = itens.map(function (x) { return x.categoria; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }).sort();
      var materiais = itens.filter(function (x) { return x.tipo !== 'SERVICO' && !x.composicao.length && (x.ativo || (p && p.composicao.some(function (m) { return m.produtoId === x.id; }))) && !(p && x.id === p.id); }).map(function (x) { return { valor: x.id, rotulo: x.nome + ' (' + x.unidade + ')' }; });
      K.editar({ titulo: p ? p.nome : 'Novo item', rota: 'produtos.salvar', acao: 'Salvar item', feito: 'Item salvo.', valores: p || { tipo: 'PRODUTO', unidade: 'un', ativo: true }, aoSalvar: function (r) { itens = itens.filter(function (x) { return x.id !== r.id; }).concat(r); tabela.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 }, { nome: 'tipo', rotulo: 'Tipo', meia: true, obrigatorio: true, opcoes: TIPOS }, { nome: 'unidade', rotulo: 'Unidade', meia: true, obrigatorio: true, opcoes: unidades.map(function (u) { return { valor: u, rotulo: u }; }) },
        { nome: 'preco', rotulo: 'Preço de venda', meia: true, tipo: 'numero' }, { nome: 'custo', rotulo: 'Custo', meia: true, tipo: 'numero', quando: function (d) { return !d.composicao.some(function (m) { return m.quantidade; }); }, ajuda: K.ativo('compras') && K.ativo('estoque') ? 'Refeito a cada compra.' : '' }, { nome: 'codigo', rotulo: 'Código', meia: true, limite: 40 }, { nome: 'categoria', rotulo: 'Categoria', meia: true, limite: 60, sugestoes: categorias }].concat(K.ativo('estoque') ? [
          { nome: 'controlaEstoque', rotulo: 'Controlar o estoque', tipo: 'booleano', quando: naoServico }, { nome: 'estoqueMinimo', rotulo: 'Avisar quando chegar a', tipo: 'numero', quando: function (d) { return naoServico(d) && d.controlaEstoque; } }] : [],
        [{ nome: 'composicao', rotulo: 'Materiais usados', tipo: 'linhas', acrescentar: 'Adicionar material', ajuda: 'O que se gasta para fazer uma unidade. O custo passa a vir daqui, e o estoque desses materiais é baixado na entrega.', quando: function (d) { return d.tipo !== 'MATERIAL'; }, nova: function () { return { produtoId: materiais[0] ? materiais[0].valor : '', quantidade: '' }; }, colunas: [{ nome: 'produtoId', rotulo: 'Material', opcoes: materiais }, { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'numero' }] },
         { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 500 }, { nome: 'ativo', rotulo: 'Disponível para uso', tipo: 'booleano' }]),
        preparar: function (d) { if (d.tipo === 'MATERIAL') d.composicao = []; if (p) { d.id = p.id; if (d.controlaEstoque === undefined) { d.controlaEstoque = p.controlaEstoque; d.estoqueMinimo = p.estoqueMinimo; } } return d; },
        extra: p && K.pode('produtos', 'TUDO') ? [{ texto: 'Excluir', classe: 'perigo', acao: function (fechar, b) {
          K.confirmar('Excluir ' + p.nome + '?', 'O item sai da lista. O que já foi lançado com ele continua.', 'Excluir item', true).then(function (sim) { if (sim) K.executar('produtos.excluir', { id: p.id }, function () { fechar(); tabela.retirar(p.id); K.aviso('Item excluído.'); })({ currentTarget: b }); });
        } }] : [] });
    }
    area.append(K.topo(K.termo('Produtos e serviços'), '', pode ? K.botao('Novo item', novo, 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('produtos.listar').then(function (r) { unidades = r.unidades; return (itens = r.itens); }); }, ordenar: function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: {
      nome: ['item', 'itens'], buscar: true, aoAbrir: pode ? abrir : null, vazio: { titulo: 'Nenhum item cadastrado', texto: 'Cadastre o que a empresa vende, usa ou faz.', acao: pode ? { texto: 'Cadastrar item', fn: novo } : null }, colunas: [
        { rotulo: 'Nome', valor: function (p) { return p.nome; }, busca: function (p) { return p.nome + ' ' + p.codigo; } }, { rotulo: 'Tipo', valor: function (p) { return CURTO[p.tipo]; } }, { rotulo: 'Categoria', valor: function (p) { return p.categoria; } },
        { rotulo: 'Custo', numero: true, valor: function (p) { return p.custo ? dinheiro(p.custo) : ''; } }, { rotulo: 'Preço', numero: true, valor: function (p) { return p.preco ? dinheiro(p.preco) + ' / ' + p.unidade : ''; } }, { rotulo: 'Situação', valor: function (p) { return K.etiqueta(p.ativo ? 'Disponível' : 'Desativado', p.ativo ? 'certo' : ''); } }] } });
  } }] });
})();
