/* financeiro_emprestimos.js — dinheiro emprestado pela empresa: quem está com ele e quanto falta voltar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { ABERTO: ['Em aberto', ''], ATRASADO: ['Atrasado', 'erro'], DEVOLVIDO: ['Devolvido', 'certo'], PERDIDO: ['Perdido', 'alerta'], CANCELADO: ['Cancelado', ''] };
  function etiqueta(e) { return K.etiqueta(SIT[e.situacao][0], SIT[e.situacao][1]); }
  function comOpcoes(fn) { return function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('financeiro.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function contas(o) { return o.contas.filter(function (c) { return c.ativo; }).map(function (c) { return { valor: c.id, rotulo: c.nome }; }); }

  function tela(area) {
    var pode = K.pode('financeiro', 'EDITAR'), novo = comOpcoes(emprestar);
    area.append(K.topo('Empréstimos', 'Dinheiro que a empresa emprestou. Conta como despesa até voltar.', pode ? K.botao('Emprestar', novo, 'principal') : null));
    var tabela = K.registros(area, { buscar: function () { return K.api('financeiro.emprestimos'); }, ordenar: function (a, b) { return a.data + a.id < b.data + b.id ? 1 : -1; }, lista: { nome: ['empréstimo', 'empréstimos'], buscar: true, aoAbrir: abrir,
      vazio: { titulo: 'Nenhum empréstimo', texto: 'Registre aqui o dinheiro que a empresa emprestar, para saber quem deve e quanto falta.', acao: pode ? { texto: 'Emprestar', fn: novo } : null }, colunas: [
        { rotulo: 'Para quem', valor: function (e) { return e.pessoaNome; } }, { rotulo: 'Data', curto: true, valor: function (e) { return data(e.data); } }, { rotulo: 'Emprestado', numero: true, valor: function (e) { return dinheiro(e.valor); } }, { rotulo: 'Devolvido', numero: true, valor: function (e) { return e.devolvido ? dinheiro(e.devolvido) : ''; } },
        { rotulo: 'Falta', numero: true, valor: function (e) { return e.falta ? dinheiro(e.falta) : ''; } }, { rotulo: 'Próxima devolução', curto: true, valor: function (e) { return data(e.proximo); } }, { rotulo: 'Situação', valor: etiqueta }] } });

    function emprestar(o) {
      K.editar({ titulo: 'Emprestar', rota: 'financeiro.emprestar', acao: 'Registrar empréstimo', feito: 'Empréstimo registrado.', aoSalvar: tabela.trocar, valores: { data: K.hoje(), parcelas: 1 }, antes: K.ativo('equipe') ? el('p', { class: 'vago' }, 'Adiantamento de salário para a equipe é lançado em Equipe, como vale.') : null, campos: [
        { nome: 'pessoaId', livre: 'pessoaNome', rotulo: 'Para quem', tipo: 'busca', itens: o.pessoas, obrigatorio: true }, { nome: 'valor', rotulo: 'Valor emprestado', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'devolver', rotulo: 'Total a devolver', tipo: 'numero', meia: true, ajuda: 'Só se houver juros. Em branco: o mesmo valor.' },
        { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS }, { nome: 'parcelas', rotulo: 'Em quantas vezes devolve', tipo: 'inteiro', meia: true, obrigatorio: true }, { nome: 'primeiro', rotulo: 'Primeira devolução', tipo: 'data', meia: true, obrigatorio: true },
        { nome: 'contaId', rotulo: 'Saiu da conta', opcoes: contas(o), ajuda: 'Em branco: a conta que paga por esta forma.' }, { nome: 'observacao', rotulo: 'Observação', limite: 500 }] });
    }
    function abrir(e) {
      var corpo = el('div', { class: 'pilha', tabindex: '-1' }, conteudo(e, function mudou(n) { corpo.replaceChildren.apply(corpo, conteudo(n, mudou).filter(Boolean)); corpo.focus(); tabela.trocar(n); }));
      K.janela('Empréstimo para ' + e.pessoaNome, corpo);
    }
    function conteudo(e, mudou) {
      var b = [];
      function encerrar(como, titulo, texto, acao) { return K.botao(acao, function () { K.pedirMotivo({ titulo: titulo, texto: texto, rota: 'financeiro.emprestimoEncerrar', dados: { id: e.id, como: como }, acao: acao, feito: function (n) { mudou(n); K.aviso('Empréstimo encerrado.'); } }); }, 'perigo'); }
      if (pode && e.falta) b.push(K.botao('Registrar devolução', comOpcoes(function (o) {
        K.editar({ titulo: 'Registrar devolução', rota: 'financeiro.emprestimoDevolver', acao: 'Registrar', feito: 'Devolução registrada.', aoSalvar: mudou, valores: { valor: e.falta, data: K.hoje() }, preparar: function (d) { d.id = e.id; return d; }, campos: [{ nome: 'valor', rotulo: 'Valor devolvido', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS }, { nome: 'contaId', rotulo: 'Conta', meia: true, opcoes: contas(o) }] });
      }), 'principal'));
      if (K.pode('financeiro', 'TUDO') && e.falta) {
        b.push(encerrar('PERDIDO', 'Dar como perdido?', 'O que falta sai de A receber e continua contando como despesa.', 'Dar como perdido'));
        if (!e.devolvido) b.push(encerrar('CANCELADO', 'Cancelar o empréstimo?', 'Use só se foi lançado por engano. O valor volta para a conta de onde saiu.', 'Cancelar empréstimo'));
      }
      return [K.fichas([['Situação', etiqueta(e)], ['Data', data(e.data)], ['Emprestado', dinheiro(e.valor)], ['A devolver', e.devolver !== e.valor ? dinheiro(e.devolver) : ''], ['Devolvido', dinheiro(e.devolvido)], ['Falta', e.falta ? el('strong', {}, dinheiro(e.falta)) : ''], ['Próxima devolução', data(e.proximo)], ['Parcelas', e.nParcelas > 1 ? String(e.nParcelas) : ''], ['Observação', e.observacao], ['Motivo', e.motivo]]),
        e.falta ? el('p', { class: 'ajuda' }, 'Para cobrar pelo WhatsApp, abra a devolução em ', el('a', { href: '#/receber' }, 'A receber'), '.') : null, b.length ? el('div', { class: 'acoes' }, b) : null];
    }
  }
  K.modulo({ nome: 'financeiro', tabelas: { EMPRESTIMOS: 'Empréstimos' }, telas: [{ rota: 'emprestimos', grupo: 'Financeiro', titulo: 'Empréstimos', icone: 'emprestimo', mostrar: tela }] });
})();
