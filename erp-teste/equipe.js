/* equipe.js — gestão de pessoas. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var VINCULO = [{ valor: 'SOCIO', rotulo: 'Sócio' }, { valor: 'EMPREGADO', rotulo: 'Empregado' }, { valor: 'PARCEIRO', rotulo: 'Parceiro' }, { valor: 'AUTONOMO', rotulo: 'Autônomo' }, { valor: 'ESTAGIO', rotulo: 'Estagiário' }];
  var AUSENCIA = [{ valor: 'FALTA', rotulo: 'Falta' }, { valor: 'FERIAS', rotulo: 'Férias' }, { valor: 'FOLGA', rotulo: 'Folga' }, { valor: 'AFASTAMENTO', rotulo: 'Afastamento' }, { valor: 'OUTRO', rotulo: 'Outro' }];
  var VALOR = { COMISSAO: 'Comissão', GRATIFICACAO: 'Gratificação', VALE: 'Vale', DESCONTO: 'Desconto' };
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  function nome(l, v) { var x = l.find(function (o) { return o.valor === v; }); return x ? x.rotulo : ''; }
  function saldo(v) { return el('span', { class: v < 0 ? 'estorno' : null }, v < 0 ? '\u2212' + dinheiro(-v) : dinheiro(v)); }

  function tela(area) {
    var pode = K.pode('equipe', 'EDITAR'), admin = K.pode('equipe', 'TUDO'), nova = function () { editar(); };
    area.append(K.topo(K.termo('Equipe'), 'Escala, ausências, vales, comissões e documentos. A folha de pagamento e o registro de ponto continuam com o contador.', el('div', { class: 'acoes' }, admin ? K.botao('Regras de comissão', regras) : null, pode ? K.botao('Nova pessoa', nova, 'principal') : null)));
    var atualizar = K.carregar(area, function () { return K.api('equipe.listar'); }, function (r) {
      return K.lista({ itens: r.sort(function (a, b) { return b.ativo - a.ativo || a.nome.localeCompare(b.nome, 'pt-BR'); }), nome: ['pessoa', 'pessoas'], buscar: true, aoAbrir: abrir, vazio: { titulo: 'Ninguém cadastrado', texto: 'Cadastre quem trabalha na empresa.', acao: pode ? { texto: 'Cadastrar pessoa', fn: nova } : null }, colunas: [
        { rotulo: 'Nome', valor: function (e) { return e.nome; } }, { rotulo: 'Função', valor: function (e) { return e.funcao; } }, { rotulo: 'Vínculo', valor: function (e) { return nome(VINCULO, e.vinculo); } }, { rotulo: 'A acertar', numero: true, valor: function (e) { return e.saldo ? saldo(e.saldo) : ''; } },
        { rotulo: 'Situação', valor: function (e) { return el('span', { class: 'etiquetas' }, !e.ativo ? K.etiqueta('Saiu') : e.ausente ? K.etiqueta(nome(AUSENCIA, e.ausente), 'alerta') : K.etiqueta('Ativo', 'certo'), e.ativo && e.vencendo ? K.etiqueta('Documento vencendo', 'alerta') : null); } }] });
    });

    function editar(e, feito) {
      if (!K.ativo('agenda')) return ficha(e, feito, []);
      K.api('servicos.listar').then(function (s) { ficha(e, feito, s.filter(function (x) { return x.ativo || (e && e.servicos.indexOf(x.id) >= 0); })); }).catch(function (x) { if (x.codigo === 'SEM_PERMISSAO') ficha(e, feito, []); else K.aviso(x.message, true); });
    }
    function ficha(e, feito, servicos) {
      K.editar({ titulo: e ? e.nome : 'Nova pessoa', rota: 'equipe.salvar', acao: 'Salvar pessoa', feito: 'Pessoa salva.', aoSalvar: function (r) { atualizar(); if (feito) feito(r); }, valores: e ? Object.assign({}, e, { documento: K.cadastro.documento(e.documento), escala: (e.escala || []).map(function (x) { return Object.assign({}, x, { dia: String(x.dia) }); }) }) : { vinculo: 'EMPREGADO', ativo: true }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 }, { nome: 'funcao', rotulo: 'Função', meia: true, obrigatorio: true, limite: 60 }, { nome: 'vinculo', rotulo: 'Vínculo', meia: true, obrigatorio: true, opcoes: VINCULO, ajuda: 'O contrato certo para cada caso é com o contador.' }, { nome: 'admissao', rotulo: 'Início', tipo: 'data', meia: true }, { nome: 'comissao', rotulo: 'Comissão (%)', tipo: 'numero', meia: true, ajuda: 'Em branco: vale a regra geral. Zero: não recebe.' },
        { nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'telefone', meia: true }, { nome: 'email', rotulo: 'E-mail', tipo: 'email', meia: true }, { nome: 'documento', rotulo: 'CPF ou CNPJ', meia: true, limite: 20 }, { nome: 'nascimento', rotulo: 'Nascimento', tipo: 'data', meia: true },
        { nome: 'atende', rotulo: 'Atende clientes na agenda', tipo: 'booleano', quando: function () { return servicos.length > 0; } }, { nome: 'nomePublico', rotulo: 'Nome na página do cliente', limite: 40, ajuda: 'Em branco: só o primeiro nome.', quando: function (d) { return servicos.length > 0 && d.atende; } },
        { nome: 'servicos', rotulo: 'Serviços que faz', tipo: 'marcas', ajuda: 'Nenhum marcado: faz todos.', opcoes: servicos.map(function (s) { return { valor: s.id, rotulo: s.nome }; }), quando: function (d) { return servicos.length > 0 && d.atende; } },
        { nome: 'escala', rotulo: 'Escala da semana', tipo: 'linhas', acrescentar: 'Adicionar período', nova: function (u) { return u ? { dia: String((+u.dia + 1) % 7), inicio: u.inicio, fim: u.fim } : { dia: '1', inicio: '08:00', fim: '12:00' }; }, colunas: [{ nome: 'dia', rotulo: 'Dia', opcoes: DIAS.map(function (d, i) { return { valor: String(i), rotulo: d }; }) }, { nome: 'inicio', rotulo: 'Das', tipo: 'hora' }, { nome: 'fim', rotulo: 'Até', tipo: 'hora' }] },
        { tipo: 'titulo', rotulo: 'Endereço' }].concat(K.cadastro.endereco(), [{ tipo: 'titulo', rotulo: 'Mais informações' }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000, ajuda: 'Não registre aqui informações de saúde.' }, { nome: 'ativo', rotulo: 'Trabalha na empresa', tipo: 'booleano' }, { nome: 'saida', rotulo: 'Saiu em', tipo: 'data', quando: function (d) { return !d.ativo; } }]), preparar: function (d) { if (e) d.id = e.id; if (!servicos.length) { delete d.atende; delete d.nomePublico; delete d.servicos; } return d; } });
    }
    function regras(ev) { K.ocupar(ev.currentTarget, function () { return K.api('equipe.comissoes').then(comissoes).catch(function (e) { K.aviso(e.message, true); }); }); }

    function abrir(p) {
      K.detalhe(p.nome, function () { return K.api('equipe.obter', { id: p.id }); }, function (e, j) {
        function mudou(n) { j.mostrar(n); atualizar(); }
        function secao(titulo, itens, vazio, acao) { return el('section', { class: 'secao pilha' }, el('div', { class: 'secao-topo' }, el('h3', {}, titulo), acao), itens.length ? el('ul', { class: 'pagos' }, itens) : el('p', { class: 'vago' }, vazio)); }
        function remover(lista, x) { return pode ? K.botao('Excluir', K.executar('equipe.excluirItem', { equipeId: e.id, lista: lista, id: x.id }, function (n) { mudou(n); K.aviso('Excluído.'); }), 'liso') : null; }
        var limite = new Date(Date.now() + 30 * 864e5).toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }), hoje = K.hoje();
        return [K.fichas([['Função', e.funcao], ['Vínculo', nome(VINCULO, e.vinculo)], ['Início', data(e.admissao)], ['Saída', data(e.saida)], ['Comissão', typeof e.comissao === 'number' ? K.numero(e.comissao) + '%' : ''], ['WhatsApp', e.whatsapp ? el('a', { href: K.whatsapp(e.whatsapp), target: '_blank', rel: 'noopener' }, K.formato.telefone(e.whatsapp)) : ''], ['Escala', escala(e.escala)], ['Observações', e.observacoes]]),
          pode ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Alterar cadastro', function () { editar(e, j.mostrar); })) : null,
          secao('Valores em aberto', e.valores.map(function (v) {
            var soma = v.tipo === 'COMISSAO' || v.tipo === 'GRATIFICACAO';
            return el('li', {}, el('span', {}, VALOR[v.tipo] + (v.descricao ? ': ' + v.descricao : ''), el('small', {}, data(v.data))), el('span', { class: 'lado' }, saldo(soma ? v.valor : -v.valor), admin && !v.origemId ? K.botao('Cancelar', K.executar('equipe.cancelarValor', { id: v.id }, function (n) { mudou(n); K.aviso('Valor cancelado.'); }), 'liso') : null));
          }).concat(e.valores.length ? el('li', {}, el('strong', {}, 'Saldo'), el('strong', {}, saldo(e.saldo))) : []), 'Nada a acertar.', el('span', { class: 'acoes' }, pode ? K.botao('Lançar valor', function () { valor(e, mudou); }, 'liso') : null, admin && e.saldo >= 0 && e.valores.length ? K.botao('Fazer o acerto', function () { acertar(e, mudou); }) : null)),
          e.acertos.length ? secao('Acertos', e.acertos.map(function (a) { return el('li', {}, el('span', {}, 'Até ' + data(a.ate) + ': ' + dinheiro(a.total), el('small', {}, dinheiro(a.creditos) + ' a favor, ' + dinheiro(a.debitos) + ' de vales e descontos')), admin ? K.botao('Desfazer', function (ev) { var b = ev.currentTarget; K.confirmar('Desfazer o acerto?', 'Os valores voltam a ficar em aberto e a conta a pagar é cancelada.', 'Desfazer', true).then(function (sim) { if (sim) K.executar('equipe.desfazerAcerto', { id: a.id }, function (n) { mudou(n); K.aviso('Acerto desfeito.'); })({ currentTarget: b }); }); }, 'liso') : null); }), '') : null,
          secao('Ausências', e.ausencias.slice(0, 20).map(function (a) { return el('li', {}, el('span', {}, nome(AUSENCIA, a.tipo), el('small', {}, data(a.inicio) + (a.fim !== a.inicio ? ' a ' + data(a.fim) : '') + (a.observacao ? '. ' + a.observacao : ''))), remover('EQUIPE_AUSENCIAS', a)); }), 'Nenhuma ausência registrada.', pode ? K.botao('Registrar ausência', function () { ausencia(e, mudou); }, 'liso') : null),
          secao('Documentos com vencimento', e.documentos.map(function (d) { return el('li', {}, el('span', {}, d.nome, el('small', {}, 'Vence em ' + data(d.vencimento) + (d.observacao ? '. ' + d.observacao : ''))), el('span', { class: 'lado' }, d.vencimento < hoje ? K.etiqueta('Vencido', 'erro') : d.vencimento <= limite ? K.etiqueta('Vencendo', 'alerta') : null, remover('EQUIPE_DOCUMENTOS', d))); }), 'Nenhum documento.', pode ? K.botao('Adicionar documento', function () { documento(e, mudou); }, 'liso') : null)];
      }, { larga: true });
    }
    function escala(l) { return l && l.length ? el('span', {}, DIAS.map(function (d, i) { var h = l.filter(function (x) { return x.dia === i; }); return h.length ? el('span', { class: 'dia' }, d + ': ' + h.map(function (x) { return x.inicio + ' às ' + x.fim; }).join(' e ')) : null; })) : ''; }
    function simples(titulo, rota, e, campos, feito, extra) { K.editar(Object.assign({ titulo: titulo, rota: rota, campos: campos, aoSalvar: feito, preparar: function (d) { d.equipeId = e.id; return d; } }, extra)); }
    function valor(e, feito) {
      simples('Lançar valor', 'equipe.valor', e, [{ nome: 'tipo', rotulo: 'Tipo', obrigatorio: true, opcoes: [{ valor: 'VALE', rotulo: 'Vale ou adiantamento' }, { valor: 'GRATIFICACAO', rotulo: 'Gratificação' }, { valor: 'DESCONTO', rotulo: 'Desconto' }] }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }].concat(K.ativo('financeiro') ? [{ nome: 'forma', rotulo: 'Pago em', obrigatorio: true, opcoes: K.FORMAS, ajuda: 'O vale sai do caixa agora.', quando: function (d) { return d.tipo === 'VALE'; } }] : [], [{ nome: 'descricao', rotulo: 'Descrição', limite: 160 }]), feito, { acao: 'Lançar', feito: 'Valor lançado.', valores: { data: K.hoje() } });
    }
    function acertar(e, feito) {
      simples('Acerto com ' + e.nome, 'equipe.acertar', e, [{ nome: 'ate', rotulo: 'Valores até', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'vencimento', rotulo: 'Pagar em', tipo: 'data', meia: true, obrigatorio: true }], feito, { acao: 'Fechar o acerto', feito: 'Acerto fechado.', valores: { ate: K.hoje(), vencimento: K.hoje() }, antes: el('p', {}, 'Saldo de hoje: ', el('strong', {}, dinheiro(e.saldo)), K.ativo('financeiro') ? '. O total vira uma conta a pagar.' : '.') });
    }
    function ausencia(e, feito) { simples('Registrar ausência', 'equipe.ausencia', e, [{ nome: 'tipo', rotulo: 'Tipo', obrigatorio: true, opcoes: AUSENCIA }, { nome: 'inicio', rotulo: 'De', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'fim', rotulo: 'Até', tipo: 'data', meia: true }, { nome: 'observacao', rotulo: 'Observação', limite: 200, ajuda: 'Não registre motivo de saúde.' }], feito, { acao: 'Registrar', feito: 'Ausência registrada.', valores: { inicio: K.hoje() } }); }
    function documento(e, feito) { simples('Documento com vencimento', 'equipe.documento', e, [{ nome: 'nome', rotulo: 'Documento', obrigatorio: true, limite: 100, ajuda: 'Exemplo: CNH, contrato, curso.' }, { nome: 'vencimento', rotulo: 'Vencimento', tipo: 'data', obrigatorio: true }, { nome: 'observacao', rotulo: 'Observação', limite: 200 }], feito, { acao: 'Salvar documento', feito: 'Documento salvo.' }); }
  }
  /** Regras por serviço, produto ou pessoa. Vale a mais específica. */
  function comissoes(r) {
    var area = el('div', { class: 'pilha' }); K.janela('Regras de comissão', area); desenhar(r);
    function valor(x) { return x.tipo === 'VALOR' ? dinheiro(x.valor) + ' por unidade' : K.numero(x.valor) + '%'; }
    function desenhar(n) {
      r = n;
      var itens = r.itens.slice().sort(function (a, b) { return (a.alvoNome + a.equipeNome).localeCompare(b.alvoNome + b.equipeNome, 'pt-BR'); });
      area.replaceChildren(el('p', { class: 'ajuda' }, 'Vale a regra mais específica: pessoa e serviço, depois serviço para todos, depois o percentual da ficha da pessoa e, por último, a regra geral.'),
        itens.length ? el('ul', { class: 'pagos' }, itens.map(function (x) {
          return el('li', {}, el('span', {}, x.alvoNome || 'Tudo', el('small', {}, x.equipeNome || 'Todas as pessoas')), el('span', { class: 'lado' }, el('strong', {}, valor(x)), K.botao('Alterar', function () { regra(x); }, 'liso'), K.botao('Excluir', K.executar('equipe.comissaoExcluir', { id: x.id }, function (n) { desenhar(n); K.aviso('Regra excluída.'); }), 'liso')));
        })) : el('p', { class: 'vago' }, 'Nenhuma regra. Sem regra e sem percentual na ficha, não há comissão.'), el('div', { class: 'acoes' }, K.botao('Nova regra', function () { regra(); }, 'principal')));
    }
    function regra(x) {
      K.editar({ titulo: x ? 'Alterar regra' : 'Nova regra', rota: 'equipe.comissaoSalvar', acao: 'Salvar regra', feito: 'Regra salva.', valores: x || { tipo: 'PERCENTUAL' }, aoSalvar: desenhar, campos: [
        { nome: 'alvoId', rotulo: 'Serviço ou produto', tipo: 'busca', itens: r.alvos, ajuda: 'Em branco: vale para tudo.' }, { nome: 'equipeId', rotulo: 'Pessoa', opcoes: r.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }), ajuda: 'Em branco: vale para todas.' },
        { nome: 'tipo', rotulo: 'Tipo', meia: true, obrigatorio: true, opcoes: [{ valor: 'PERCENTUAL', rotulo: 'Percentual' }, { valor: 'VALOR', rotulo: 'Valor fixo por unidade' }] }, { nome: 'valor', rotulo: 'Comissão', tipo: 'numero', meia: true, obrigatorio: true, ajuda: 'Zero: não paga comissão.' }] });
    }
  }

  K.modulo({ nome: 'equipe', tabelas: { EQUIPE_COMISSOES: 'Regras de comissão', EQUIPE: 'Equipe', EQUIPE_AUSENCIAS: 'Ausências', EQUIPE_VALORES: 'Valores da equipe', EQUIPE_ACERTOS: 'Acertos', EQUIPE_DOCUMENTOS: 'Documentos da equipe' }, acoes: { ACERTAR: 'Incluiu no acerto', DESFAZER_ACERTO: 'Retirou do acerto' }, telas: [{ rota: 'equipe', grupo: 'Gestão', titulo: 'Equipe', icone: 'equipe', mostrar: tela }] });
})();
