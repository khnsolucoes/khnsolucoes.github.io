/* pagamentos.js — recebimentos: quadro usado por outros módulos e tela do período. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro;
  var FORMAS = [['PIX', 'Pix'], ['DINHEIRO', 'Dinheiro'], ['DEBITO', 'Cartão de débito'], ['CREDITO', 'Cartão de crédito'], ['TRANSFERENCIA', 'Transferência'], ['OUTRO', 'Outra']];
  function forma(v) { var f = FORMAS.find(function (x) { return x[0] === v; }); return f ? f[1] : v; }
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }

  function registrar(entidade, id, r, feito) {
    var gravar = K.gravador('pagamentos.registrar');
    var j = K.janela('Registrar pagamento', [el('p', { class: 'vago' }, r.clienteNome + ', ' + r.descricao + '. Falta pagar ' + dinheiro(r.saldo.pendente) + '.'), K.formulario([
      { nome: 'valor', rotulo: 'Valor', tipo: 'numero', obrigatorio: true, ajuda: 'Para um pagamento parcial, informe só o que foi recebido.' },
      { nome: 'forma', rotulo: 'Forma', obrigatorio: true, opcoes: FORMAS.map(function (f) { return { valor: f[0], rotulo: f[1] }; }) },
      { nome: 'data', rotulo: 'Data', tipo: 'data', obrigatorio: true }, { nome: 'observacao', rotulo: 'Observação', limite: 300 }
    ], { valores: { valor: r.saldo.pendente.toFixed(2), forma: '', data: hoje() }, acao: 'Registrar pagamento', enviar: function (d) {
      return gravar(Object.assign({ entidade: entidade, id: id }, d)).then(function (n) { j.fechar(); K.aviso('Pagamento registrado.'); feito(n); });
    } })]);
  }
  function estornar(p, feito) {
    var gravar = K.gravador('pagamentos.estornar');
    var j = K.janela('Estornar pagamento', [el('p', { class: 'vago' }, dinheiro(p.valor) + ' em ' + K.formato.data(p.data) + ', ' + forma(p.forma) + '. O sistema só registra: a devolução do dinheiro é feita por você.'), K.formulario([
      { nome: 'valor', rotulo: 'Valor', tipo: 'numero', obrigatorio: true, ajuda: 'Até ' + dinheiro(p.disponivel) + '.' }, { nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 300 }
    ], { valores: { valor: p.disponivel.toFixed(2) }, acao: 'Estornar', enviar: function (d) {
      return gravar({ pagamentoId: p.id, valor: d.valor, motivo: d.motivo }).then(function (n) { j.fechar(); K.aviso('Estorno registrado.'); feito(n); });
    } })]);
  }

  /** Situação e histórico de uma cobrança, com as ações. aoMudar() é chamado depois de gravar. */
  function quadro(entidade, id, aoMudar) {
    var area = el('section', { class: 'pilha pagamento', 'data-visita': 'x' });
    function mudou(r) { area.replaceChildren(montar(r)); if (aoMudar) aoMudar(); }
    function montar(r) {
      var s = r.saldo, admin = K.pode('pagamentos', 'TUDO'), fichas = [['Valor', dinheiro(s.valor)], ['Recebido', dinheiro(s.pago)]];
      if (s.pendente) fichas.push(['Falta pagar', el('strong', {}, dinheiro(s.pendente))]);
      if (s.credito) fichas.push(['Recebido a mais', el('strong', {}, dinheiro(s.credito))]);
      return el('div', { class: 'pilha' }, el('div', { class: 'pagamento-topo' }, el('h3', {}, 'Pagamento'), s.valor && !s.pendente ? el('span', { class: 'etiqueta certo' }, 'Pago') : null),
        r.impedimento && !r.itens.length ? el('p', { class: 'vago' }, r.impedimento) : el('dl', { class: 'fichas' }, fichas.map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
        s.credito && admin ? el('p', { class: 'recado alerta' }, 'Se for devolver, registre o estorno no pagamento.') : null,
        r.itens.length ? el('ul', { class: 'pagos' }, r.itens.map(function (p) {
          return el('li', {}, el('span', {}, (p.tipo === 'ESTORNO' ? 'Estorno de ' : '') + dinheiro(p.valor), el('small', {}, K.formato.data(p.data) + ', ' + forma(p.forma) + (p.observacao ? '. ' + p.observacao : ''))),
            admin && p.disponivel ? K.botao('Estornar', function () { estornar(p, mudou); }, 'liso') : null);
        })) : null,
        s.pendente && !r.impedimento ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Registrar pagamento', function () { registrar(entidade, id, r, mudou); })) : null);
    }
    K.carregar(area, function () { return K.api('pagamentos.obter', { entidade: entidade, id: id }); }, montar);
    return area;
  }
  K.pagamentos = { quadro: quadro };
  K.parte('agenda.detalhes', function (a) { return a.pacoteClienteId || a.situacao === 'REAGENDADO' ? null : quadro('AGENDAMENTOS', a.id); }, 'pagamentos');

  function abrir(p, aoMudar) { K.janela(p.clienteNome, [el('p', { class: 'vago' }, p.descricao), quadro(p.entidade, p.idEntidade || p.id, aoMudar)]); }

  function tela(area) {
    var visita = area.dataset.visita, abertos = el('section', { class: 'pilha', 'data-visita': visita }), periodo = el('section', { class: 'pilha', style: 'margin-top:2.5rem', 'data-visita': visita });
    var h = hoje(), de = el('input', { type: 'date', class: 'entrada', id: 'pag-de', value: h.slice(0, 8) + '01' }), ate = el('input', { type: 'date', class: 'entrada', id: 'pag-ate', value: h }), lugar = el('div', { 'data-visita': visita });
    function verAbertos() {
      abertos.replaceChildren(el('h2', {}, 'A receber'));
      K.carregar(abertos, function () { return K.api('pagamentos.abertos'); }, function (r) {
        var total = r.reduce(function (s, x) { return s + x.pendente; }, 0);
        return el('div', {}, r.length ? el('p', { class: 'total' }, dinheiro(total)) : null, K.lista({ itens: r, nome: ['cobrança em aberto', 'cobranças em aberto'], aoAbrir: function (x) { abrir(x, tudo); },
          vazio: { titulo: 'Nada em aberto', texto: 'Pacotes vendidos e atendimentos que já aconteceram aparecem aqui até serem pagos.' }, colunas: [
            { rotulo: 'Cliente', valor: function (x) { return x.clienteNome; } }, { rotulo: 'Referente a', valor: function (x) { return x.descricao; } },
            { rotulo: 'Já pago', numero: true, valor: function (x) { return dinheiro(x.pago); } }, { rotulo: 'Falta pagar', numero: true, valor: function (x) { return dinheiro(x.pendente); } }] }));
      });
    }
    var pedido = 0;
    function verPeriodo() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++pedido); // resposta de um período trocado é ignorada
      if (!de.value || !ate.value) return;
      K.carregar(lugar, function () { return K.api('pagamentos.listar', { de: de.value, ate: ate.value }); }, function (r) {
        return el('div', {}, r.itens.length ? el('p', { class: 'total' }, dinheiro(r.liquido), r.estornado ? el('small', {}, dinheiro(r.recebido) + ' recebidos, menos ' + dinheiro(r.estornado) + ' de estornos') : null) : null,
          K.lista({ itens: r.itens, nome: ['lançamento', 'lançamentos'], aoAbrir: function (x) { abrir(x, tudo); }, vazio: { titulo: 'Nenhum pagamento no período', texto: 'Escolha outras datas ou registre um pagamento pela agenda.' }, colunas: [
            { rotulo: 'Cliente', valor: function (x) { return x.clienteNome; } }, { rotulo: 'Data', valor: function (x) { return K.formato.data(x.data); } }, { rotulo: 'Referente a', valor: function (x) { return x.descricao; } }, { rotulo: 'Forma', valor: function (x) { return forma(x.forma); } },
            { rotulo: 'Valor', numero: true, valor: function (x) { return x.tipo === 'ESTORNO' ? el('span', { class: 'estorno' }, '\u2212' + dinheiro(x.valor) + ' (estorno)') : dinheiro(x.valor); } }] }));
      });
    }
    function tudo() { if (area.dataset.visita === visita) { verAbertos(); verPeriodo(); } }
    de.onchange = ate.onchange = verPeriodo;
    periodo.append(el('h2', {}, 'Recebimentos'), el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'pag-de' }, 'De'), de), el('div', {}, el('label', { for: 'pag-ate' }, 'Até'), ate)), lugar);
    area.append(K.topo('Pagamentos'), abertos, periodo); tudo();
  }
  K.modulo({ nome: 'pagamentos', tabelas: { PAGAMENTOS: 'Pagamentos' }, telas: [{ rota: 'pagamentos', grupo: 'Financeiro', titulo: 'Pagamentos', icone: 'recebimento', mostrar: tela }] });
})();
