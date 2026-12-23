/* contratos.js — mensalidades e outras cobranças que se repetem. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { ATIVO: ['Ativa', 'certo'], SUSPENSO: ['Suspensa', 'alerta'], ENCERRADO: ['Encerrada', ''] }, CADA = [[1, 'Todo mês'], [2, 'A cada 2 meses'], [3, 'A cada 3 meses'], [6, 'A cada 6 meses'], [12, 'Uma vez por ano']];
  function cada(n) { return CADA.find(function (c) { return c[0] === n; })[1]; }
  function etiqueta(c) { return el('span', { class: 'etiquetas' }, c.isento && c.situacao === 'ATIVO' ? K.etiqueta('Isenta até ' + data(c.isentoAte), 'alerta') : K.etiqueta(SIT[c.situacao][0], SIT[c.situacao][1]), c.atrasadas ? K.etiqueta(c.atrasadas === 1 ? '1 atrasada' : c.atrasadas + ' atrasadas', 'erro') : null); }

  function tela(area) {
    var pode = K.pode('contratos', 'EDITAR'), admin = K.pode('contratos', 'TUDO'), itens = [], lugar = el('div');
    area.append(K.topo(K.termo('Mensalidades'), 'As contas são criadas sozinhas, alguns dias antes de vencer, e aparecem em A receber.', pode ? el('div', { class: 'acoes' }, admin ? K.botao('Reajustar', reajustar) : null, K.botao('Gerar agora', function (ev) { K.ocupar(ev.currentTarget, function () { return gerar({}).then(function (r) { itens = r.itens; desenhar(); K.aviso(r.gerados ? r.gerados + (r.gerados === 1 ? ' conta criada.' : ' contas criadas.') : 'Tudo já estava em dia.'); }).catch(function (e) { K.aviso(e.message, true); }); }); }), K.botao('Nova mensalidade', nova, 'principal')) : null));
    var gerar = K.gravador('contratos.gerar'), atualizar = K.carregar(area, function () { return K.api('contratos.listar'); }, function (r) { itens = r; desenhar(); return lugar; });
    function desenhar() {
      var mes = itens.reduce(function (s, c) { return c.situacao === 'ATIVO' && !c.isento ? s + c.valor / c.meses : s; }, 0);
      lugar.replaceChildren(el('div', {}, mes ? el('p', { class: 'total' }, dinheiro(mes), el('small', {}, 'por mês, somando as ativas')) : null, K.lista({ itens: itens, nome: ['mensalidade', 'mensalidades'], buscar: true, aoAbrir: abrir, vazio: { titulo: 'Nenhuma mensalidade', texto: 'Cadastre o valor, o dia e o cliente. O resto acontece sozinho.', acao: pode ? { texto: 'Nova mensalidade', fn: nova } : null }, colunas: [
        { rotulo: 'Cliente', valor: function (c) { return c.clienteNome; } }, { rotulo: 'Descrição', valor: function (c) { return c.descricao; } }, { rotulo: 'Valor', numero: true, valor: function (c) { return dinheiro(c.valor); } }, { rotulo: 'Próximo vencimento', curto: true, valor: function (c) { return data(c.proximo); } }, { rotulo: 'Situação', valor: etiqueta }] })));
    }
    function trocar(n) { var v = itens.find(function (c) { return c.id === n.id; }); if (v) { n.atrasadas = v.atrasadas; n.atrasado = v.atrasado; } itens = itens.filter(function (c) { return c.id !== n.id; }).concat(n).sort(function (a, b) { return a.clienteNome.localeCompare(b.clienteNome, 'pt-BR'); }); desenhar(); }

    function nova(ev) { K.ocupar(ev.currentTarget, function () { return K.api('clientes.listar').then(function (cs) { formulario(cs); }).catch(function (e) { K.aviso(e.message, true); }); }); }
    function formulario(clientes, c, feito) {
      if (!c && !clientes.length) return K.aviso('Cadastre o cliente antes, em ' + K.termo('Clientes') + '.', true);
      K.editar({ titulo: c ? 'Alterar mensalidade' : 'Nova mensalidade', rota: 'contratos.salvar', acao: 'Salvar mensalidade', feito: 'Mensalidade salva.', aoSalvar: function (n) { trocar(n); if (feito) feito(n); }, valores: c || { meses: 1, dia: 10, inicio: K.hoje(), descricao: 'Mensalidade' }, preparar: function (d) { d.meses = Number(d.meses); if (c) { d.id = c.id; d.clienteId = c.clienteId; if (c.geradoAte) d.inicio = c.inicio; } return d; },
        antes: c && c.geradoAte ? el('p', { class: 'vago' }, 'O que mudar vale para as próximas contas. As já criadas ficam como estão.') : null,
        campos: (c ? [] : [{ nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', obrigatorio: true, itens: clientes.map(function (x) { return { id: x.id, nome: x.nome, detalhe: K.formato.telefone(x.whatsapp) }; }) }]).concat([
          { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, limite: 120, ajuda: 'Aparece na conta: "Mensalidade, 01/2027".' }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'dia', rotulo: 'Dia do vencimento', tipo: 'inteiro', meia: true, obrigatorio: true },
          { nome: 'meses', rotulo: 'Repete', meia: true, obrigatorio: true, opcoes: CADA.map(function (x) { return { valor: x[0], rotulo: x[1] }; }) }], c && c.geradoAte ? [] : [{ nome: 'inicio', rotulo: 'Início', tipo: 'data', meia: true, obrigatorio: true }], [{ nome: 'fim', rotulo: 'Fim', tipo: 'data', meia: true, ajuda: 'Em branco: sem data para acabar.' }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }]) });
    }

    function abrir(c) {
      K.detalhe(c.clienteNome, function () { return Promise.resolve(c); }, function (c, j) {
        var b = []; function mudou(texto) { return function (n) { trocar(n); n = itens.find(function (x) { return x.id === n.id; }); j.mostrar(n); K.aviso(texto); }; }
        if (pode && c.situacao !== 'ENCERRADO') b.push(K.botao('Alterar', function () { formulario([], c, function (n) { j.mostrar(n); }); }));
        if (admin && c.situacao === 'ATIVO') b.push(c.isento ? K.botao('Retirar a isenção', K.executar('contratos.isentar', { id: c.id, ate: '' }, mudou('Isenção retirada.'))) : K.botao('Dar isenção', function () { K.pedirMotivo({ titulo: 'Dar isenção', texto: 'Os vencimentos até esta data não viram conta a receber.', rota: 'contratos.isentar', dados: { id: c.id }, acao: 'Dar isenção', campos: [{ nome: 'ate', rotulo: 'Isento até', tipo: 'data', obrigatorio: true }], feito: mudou('Isenção registrada.') }); }));
        if (pode && c.situacao === 'ATIVO') b.push(K.botao('Suspender', function () { K.pedirMotivo({ titulo: 'Suspender a mensalidade?', texto: 'Nenhuma conta nova é criada até ela voltar. Os meses parados não são cobrados.', rota: 'contratos.situacao', dados: { id: c.id, para: 'SUSPENSO' }, acao: 'Suspender', feito: mudou('Mensalidade suspensa.') }); }));
        if (pode && c.situacao === 'SUSPENSO') b.push(K.botao('Voltar a cobrar', K.executar('contratos.situacao', { id: c.id, para: 'ATIVO' }, mudou('Mensalidade ativa de novo.')), 'principal'));
        if (pode && c.situacao !== 'ENCERRADO') b.push(K.botao('Encerrar', function () { K.pedirMotivo({ titulo: 'Encerrar a mensalidade?', texto: 'Ela não volta. As contas já criadas continuam em A receber.', rota: 'contratos.situacao', dados: { id: c.id, para: 'ENCERRADO' }, acao: 'Encerrar', feito: mudou('Mensalidade encerrada.') }); }, 'perigo'));
        return [K.fichas([['Descrição', c.descricao], ['Valor', dinheiro(c.valor)], ['Repete', cada(c.meses) + ', dia ' + c.dia], ['Início', data(c.inicio)], ['Fim', data(c.fim)], ['Próximo vencimento', data(c.proximo)], ['Em atraso', c.atrasado ? el('strong', { class: 'estorno' }, dinheiro(c.atrasado)) : ''], ['Situação', etiqueta(c)], ['Motivo da isenção', c.isento ? c.isencaoMotivo : ''], ['Motivo', c.motivo], ['Observações', c.observacoes]]), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null];
      });
    }

    function reajustar() {
      var ativos = itens.filter(function (c) { return c.situacao === 'ATIVO'; }), aplicar = K.gravador('contratos.reajustar');
      if (!ativos.length) return K.aviso('Não há mensalidade ativa.', true);
      var j = K.janela('Reajustar', [K.formulario([{ nome: 'percentual', rotulo: 'Reajuste (%)', tipo: 'numero', obrigatorio: true }, { nome: 'ids', rotulo: 'Quais', tipo: 'marcas', opcoes: ativos.map(function (c) { return { valor: c.id, rotulo: c.clienteNome + ', ' + dinheiro(c.valor) }; }) }], { valores: { ids: ativos.map(function (c) { return c.id; }) }, acao: 'Conferir os valores', enviar: function (d) {
        return K.api('contratos.reajustar', d, 'conferir-' + Date.now()).then(function (r) {
          var c = K.janela('Conferir o reajuste', [el('div', { class: 'quadro' }, el('ul', { class: 'pagos com-margem' }, r.itens.map(function (x) { return el('li', {}, el('span', {}, x.clienteNome), el('span', {}, dinheiro(x.antes) + ' para ', el('strong', {}, dinheiro(x.depois)))); }))), el('div', { class: 'acoes' }, K.botao('Aplicar o reajuste', function (ev) { K.ocupar(ev.currentTarget, function () { return aplicar({ percentual: d.percentual, ids: d.ids, confirmar: true }).then(function () { c.fechar(); j.fechar(); K.aviso('Reajuste aplicado às próximas contas.'); atualizar(); }).catch(function (e) { K.aviso(e.message, true); }); }); }, 'principal'))]);
        });
      } })]);
    }
  }
  K.modulo({ nome: 'contratos', tabelas: { CONTRATOS: 'Mensalidades' }, acoes: { GERAR_COBRANCA: 'Gerou cobrança', ISENTAR: 'Mudou a isenção', REAJUSTAR: 'Reajustou', COBRAR: 'Cobrou', GERAR_LINK: 'Gerou o link', ACEITE_CLIENTE: 'Cliente aceitou' }, telas: [{ rota: 'mensalidades', grupo: 'Financeiro', titulo: 'Mensalidades', icone: 'contrato', mostrar: tela }] });
})();
