/* producao.js — ordens por etapa. Nenhum preço aparece aqui. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function pode() { return K.pode('producao', 'EDITAR'); }

  function abrirOrdem(id, q, aoMudar) {
    K.detalhe('Ordem ' + id, function () { return Promise.all([K.api('producao.obter', { id: id }), q ? Promise.resolve(q) : K.api('producao.quadro')]).then(function (r) { q = r[1]; return r[0]; }); }, function (o, j) {
      function mudou(texto) { return function (n) { j.mostrar(n); if (texto) K.aviso(texto); if (aoMudar) aoMudar(); }; }
      var i = q.etapas.findIndex(function (e) { return e.id === o.etapaId; }), proxima = q.etapas[i + 1], aberta = o.situacao === 'ABERTA', parada = o.situacao === 'PAUSADA', b = [];
      if (pode() && aberta) {
        b.push(proxima ? K.botao('Avançar para ' + proxima.nome, K.executar('producao.mover', { id: o.id, etapaId: proxima.id }, mudou('Etapa atualizada.')), 'principal') : K.botao('Concluir', concluir, 'principal'));
        b.push(K.botao('Mudar de etapa', function () { K.editar({ titulo: 'Mudar de etapa', rota: 'producao.mover', acao: 'Mudar', feito: 'Etapa atualizada.', valores: { etapaId: o.etapaId }, aoSalvar: mudou(), preparar: function (d) { d.id = o.id; return d; }, campos: [{ nome: 'etapaId', rotulo: 'Etapa', obrigatorio: true, opcoes: q.etapas.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] }); }));
        if (proxima) b.push(K.botao('Concluir', concluir));
      }
      if (pode() && (aberta || parada)) b.push(K.botao('Prazo e responsável', function () { alterar(o, q, mudou()); }));
      b.push(K.botao('Imprimir', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('producao.pdf', { id: o.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }));
      if (pode() && aberta) b.push(K.botao('Parar', function () { K.pedirMotivo({ titulo: 'Parar a ordem', texto: 'Ela continua na etapa atual, marcada como parada.', rota: 'producao.pausar', dados: { id: o.id, parar: true }, acao: 'Parar', feito: mudou('Ordem parada.') }); }));
      if (pode() && parada) b.push(K.botao('Retomar', K.executar('producao.pausar', { id: o.id, parar: false }, mudou('Ordem retomada.')), 'principal'));
      function concluir() { K.confirmar('Concluir a ordem?', 'O orçamento é concluído e os materiais usados saem do estoque. Confira os materiais antes.', 'Concluir').then(function (sim) { if (sim) K.executar('producao.concluir', { id: o.id }, mudou('Ordem concluída.'))({ currentTarget: el('button') }); }); }
      var sit = { ABERTA: i >= 0 ? q.etapas[i].nome : 'Aberta', PAUSADA: 'Parada', CONCLUIDA: 'Concluída', CANCELADA: 'Cancelada' }[o.situacao];
      return [K.fichas([['Cliente', o.clienteNome], ['Título', o.titulo], ['Situação', K.etiqueta(sit, { PAUSADA: 'alerta', CONCLUIDA: 'certo' }[o.situacao])], ['Motivo', o.motivo], ['Prazo', data(o.prazo)], ['Responsável', o.equipeNome], ['Endereço', o.endereco], ['WhatsApp', o.clienteWhatsapp ? el('a', { href: K.whatsapp(o.clienteWhatsapp), target: '_blank', rel: 'noopener' }, K.formato.telefone(o.clienteWhatsapp)) : ''], ['Orçamento', o.orcamentoId], ['Observações', o.observacoes]]),
        el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b),
        el('section', { class: 'secao pilha' }, el('h3', {}, 'O que fazer'), el('ul', { class: 'pagos' }, o.itens.map(function (x) { return el('li', {}, el('span', {}, x.descricao, x.largura ? el('small', {}, K.numero(x.pecas) + ' × ' + K.numero(x.largura) + ' m × ' + K.numero(x.altura) + ' m') : null), el('span', {}, K.numero(x.quantidade) + ' ' + x.unidade)); }))),
        el('section', { class: 'secao pilha' }, el('div', { class: 'secao-topo' }, el('h3', {}, 'Materiais'), pode() && (aberta || parada) ? K.botao('Informar o que foi usado', function () { materiais(o, mudou()); }, 'liso') : null),
          o.materiais.length ? K.lista({ itens: o.materiais, nome: ['material', 'materiais'], colunas: [{ rotulo: 'Material', valor: function (m) { return m.descricao; } }, { rotulo: 'Previsto', numero: true, valor: function (m) { return K.numero(m.previsto) + ' ' + m.unidade; } }, { rotulo: 'Usado', numero: true, valor: function (m) { return K.numero(m.usado) + ' ' + m.unidade; } }] }) : el('p', { class: 'vago' }, 'Nenhum material previsto. Informe os materiais usados na receita do item, em ' + K.termo('Produtos e serviços') + ', ou aqui.'),
          o.custoPrevisto || o.custoUsado ? K.fichas([['Custo previsto', K.formato.dinheiro(o.custoPrevisto)], ['Custo do que foi usado', K.formato.dinheiro(o.custoUsado)]]) : null),
        el('section', { class: 'secao pilha' }, el('h3', {}, 'Andamento'), el('ul', { class: 'pagos' }, o.historico.slice().reverse().map(function (h) { return el('li', {}, el('span', {}, h.etapa, el('small', {}, K.formato.dataHora(h.em) + ', ' + h.quem))); })))];
    }, { larga: true });
  }
  function alterar(o, q, feito) {
    K.editar({ titulo: 'Prazo e responsável', rota: 'producao.salvar', acao: 'Salvar', feito: 'Ordem atualizada.', valores: o, aoSalvar: feito, preparar: function (d) { d.id = o.id; return d; }, campos: [{ nome: 'prazo', rotulo: 'Prazo', tipo: 'data' }].concat(q.equipe.length ? [{ nome: 'equipeId', rotulo: 'Responsável', opcoes: q.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : [], [{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1500 }]) });
  }
  function materiais(o, feito) {
    var ops = o.produtos.map(function (p) { return { valor: p.id, rotulo: p.nome + ' (' + p.unidade + ')' }; });
    o.materiais.forEach(function (m) { if (!ops.some(function (x) { return x.valor === m.produtoId; })) ops.push({ valor: m.produtoId, rotulo: m.descricao + ' (' + m.unidade + ')' }); });
    if (!ops.length) return K.aviso('Cadastre os materiais antes, em ' + K.termo('Produtos e serviços') + '.', true);
    K.editar({ titulo: 'Materiais usados', rota: 'producao.salvar', acao: 'Salvar materiais', feito: 'Materiais atualizados.', valores: { materiais: o.materiais }, aoSalvar: feito, preparar: function (d) { d.id = o.id; return d; }, campos: [{ nome: 'materiais', rotulo: 'Materiais', tipo: 'linhas', acrescentar: 'Adicionar material', ajuda: 'Informe a quantidade que saiu de verdade, contando as perdas. O estoque é baixado na conclusão.', nova: function () { return { produtoId: ops[0].valor, usado: '' }; }, colunas: [{ nome: 'produtoId', rotulo: 'Material', opcoes: ops }, { nome: 'usado', rotulo: 'Usado', tipo: 'numero' }] }] });
  }

  function tela(area) {
    var filtro = '', lugar = el('div'), q = null, admin = K.pode('producao', 'TUDO');
    area.append(K.topo(K.termo('Produção'), '', admin ? K.botao('Etapas', function () { if (q) etapas(); }) : null));
    var atualizar = K.carregar(area, function () { return K.api('producao.quadro'); }, function (r) { q = r; desenhar(); return lugar; });
    function desenhar() {
      var pessoas = q.ordens.map(function (o) { return o.equipeNome; }).filter(function (n, i, a) { return n && a.indexOf(n) === i; }).sort();
      if (filtro && pessoas.indexOf(filtro) < 0) filtro = '';
      if (!q.ordens.length) return lugar.replaceChildren(el('div', { class: 'quadro estado' }, el('h2', {}, 'Nada em andamento'), el('p', {}, 'O orçamento aprovado entra aqui, na primeira etapa' + (q.etapas.length ? ': ' + q.etapas[0].nome : '') + '.')));
      var sel = el('select', { class: 'entrada', id: 'prod-quem', onchange: function (ev) { filtro = ev.target.value; desenhar(); } }, el('option', { value: '' }, 'Todos'), pessoas.map(function (n) { return el('option', { value: n }, n); })); sel.value = filtro;
      var visiveis = q.ordens.filter(function (o) { return !filtro || o.equipeNome === filtro; });
      // Etapa retirada do cadastro não deixa ordem invisível.
      var perdidas = visiveis.filter(function (o) { return !q.etapas.some(function (e) { return e.id === o.etapaId; }); });
      lugar.replaceChildren(el('div', {}, pessoas.length > 1 ? el('div', { class: 'filtro' }, el('label', { for: 'prod-quem' }, 'Responsável'), sel) : null,
        el('div', { class: 'etapas', tabindex: '0', role: 'group', 'aria-label': 'Ordens por etapa' }, q.etapas.concat(perdidas.length ? [{ id: null, nome: 'Outra etapa' }] : []).map(function (e) {
          var os = e.id === null ? perdidas : visiveis.filter(function (o) { return o.etapaId === e.id; });
          return el('section', { class: 'etapa-coluna' }, el('h2', {}, e.nome, el('span', { class: 'vago' }, ' ' + os.length)), os.length ? el('ul', {}, os.map(function (o) {
            return el('li', {}, el('button', { type: 'button', onclick: function () { abrirOrdem(o.id, q, atualizar); } }, el('strong', {}, o.clienteNome), o.titulo ? el('span', {}, o.titulo) : null, el('small', {}, [o.prazo ? 'Prazo ' + data(o.prazo) : 'Sem prazo', o.equipeNome].filter(Boolean).join(', ')), o.situacao === 'PAUSADA' ? K.etiqueta('Parada', 'alerta') : o.atrasada ? K.etiqueta('Atrasada', 'erro') : null));
          })) : el('p', { class: 'vago' }, 'Nenhuma'));
        }))));
    }
    function etapas() {
      K.editar({ titulo: 'Etapas', rota: 'producao.etapas', acao: 'Salvar etapas', feito: 'Etapas salvas.', valores: { etapas: q.etapas.map(function (e) { return { nome: e.nome }; }) }, aoSalvar: function (r) { q = r; desenhar(); }, campos: [{ nome: 'etapas', rotulo: 'Na ordem em que acontecem', tipo: 'linhas', ordenar: true, acrescentar: 'Adicionar etapa', ajuda: 'Cada empresa monta as suas. Uma etapa com ordens não pode ser retirada.', colunas: [{ nome: 'nome', rotulo: 'Etapa' }] }],
        // A linha não carrega o código: casa pelo nome e, no que sobrar, pela posição (nome trocado).
        preparar: function (d) {
          var usados = {}, r = d.etapas.map(function (x) { var e = q.etapas.find(function (y) { return y.nome.toLowerCase() === x.nome.toLowerCase(); }); if (e) usados[e.id] = true; return { id: e ? e.id : '', nome: x.nome }; });
          r.forEach(function (x, i) { var e = q.etapas[i]; if (!x.id && e && !usados[e.id]) { x.id = e.id; usados[e.id] = true; } });
          return { etapas: r };
        } });
    }
  }
  /** Dentro do orçamento aprovado ou concluído: a ordem ou o botão para criar. */
  K.parte('orcamento.detalhes', function (o, j) {
    if (['APROVADO', 'CONCLUIDO'].indexOf(o.situacao) < 0 || !K.pode('producao', 'VER')) return null;
    var lugar = el('p', { class: 'recado neutro' }, 'Verificando a ordem…');
    K.api('producao.doOrcamento', { orcamentoId: o.id }).then(function (r) {
      if (r.id) lugar.replaceChildren('Ordem ' + r.id + ': ' + r.etapa + '. ', K.botao('Abrir a ordem', function () { j.fechar(); abrirOrdem(r.id); }, 'liso'));
      else if (o.situacao === 'APROVADO' && pode()) lugar.replaceChildren('Ainda sem ordem. ', K.botao('Criar a ordem', K.executar('producao.criar', { orcamentoId: o.id }, function (n) { K.aviso('Ordem criada.'); j.fechar(); abrirOrdem(n.id); }), 'liso'));
      else lugar.remove();
    }).catch(function () { lugar.remove(); });
    return lugar;
  }, 'producao');
  K.modulo({ nome: 'producao', tabelas: { PRODUCAO_ORDENS: 'Ordens', PRODUCAO_ETAPAS: 'Etapas' }, acoes: { MOVER_ETAPA: 'Mudou de etapa', PARAR: 'Parou', RETOMAR: 'Retomou' }, telas: [{ rota: 'producao', grupo: 'Vendas', titulo: 'Produção', icone: 'etapas', mostrar: tela }] });
})();
