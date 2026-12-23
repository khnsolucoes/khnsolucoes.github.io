/* pacotes.js — pacotes vendidos, saldo de sessões e cadastro dos pacotes. */
(function () {
  'use strict';
  var K = KHN, A = K.agenda, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var ANDAMENTO = { ATIVO: ['Ativo', 'certo'], CONCLUIDO: ['Concluído', ''], VENCIDO: ['Vencido', 'erro'], CANCELADO: ['Cancelado', ''] };
  var SESSAO = { CONFIRMADO: 'marcada', REALIZADO: 'realizada', FALTOU: 'faltou', CANCELADO: 'cancelada' };
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
  function composicao(itens, nomes) { return itens.map(function (i) { return i.quantidade + ' de ' + (i.servicoNome || nomes[i.servicoId] || 'serviço removido'); }).join(', '); }
  function erro(e) { K.aviso(e.message, true); }
  function buscarUm(id) { return K.api('pacotesClientes.listar', { id: id }).then(function (r) { return r[0]; }); }

  /* ---------- Na janela do atendimento ---------- */
  K.parte('agenda.detalhes', function (a, janela) {
    if (a.situacao === 'CANCELADO' || a.situacao === 'REAGENDADO') return null;
    var vincular = A.gravador('pacotesClientes.vincular'), area = el('div', { class: 'acoes', style: 'justify-content:flex-start' });
    function mudar(id, texto) { return function (ev) { K.ocupar(ev.currentTarget, function () { return vincular({ agendamentoId: a.id, pacoteClienteId: id }).then(function () { janela.fechar(); K.aviso(texto); janela.atualizar(); reverFora(); }).catch(erro); }); }; }
    if (a.pacoteClienteId) area.append(K.botao('Cobrar à parte', mudar('', 'O atendimento saiu do pacote e passa a ser cobrado.')));
    else if (a.situacao !== 'FALTOU') K.api('pacotesClientes.disponiveis', { agendamentoId: a.id }).then(function (r) {
      r.forEach(function (p) { area.append(!p.cobre ? K.botao('Trocar por um serviço do pacote ' + p.pacoteNome, function (ev) { K.ocupar(ev.currentTarget, function () { return trocarServico(p.id, a.id, function () { janela.atualizar(); }, janela.fechar); }); })
        : K.botao('Usar o pacote ' + p.pacoteNome + ' (' + plural(p.livres, 'sessão livre', 'sessões livres') + ')', mudar(p.id, 'O atendimento agora usa uma sessão do pacote.'))); });
    }).catch(function () { /* a sugestão é opcional: o atendimento continua aberto */ });
    return area;
  }, 'pacotes');

  /* ---------- Pôr no pacote, trocando o serviço se for preciso ---------- */
  /** r: resposta de pacotesClientes.candidatos; a: um dos atendimentos dela. */
  function colocar(id, r, a, feito) {
    var gravar = A.gravador('pacotesClientes.vincular'), opcoes = a.cobre ? [{ valor: 'manter', rotulo: 'Manter ' + a.servicoNome + ', ' + A.duracao(a.duracaoMin) }] : [];
    r.destinos.forEach(function (d) { if (d.servicoId !== a.servicoId || d.duracaoMin !== a.duracaoMin) opcoes.push({ valor: d.servicoId + ':' + d.duracaoMin, rotulo: d.servicoNome + ', ' + A.duracao(d.duracaoMin) + ' (' + plural(d.livres, 'livre', 'livres') + ')' }); });
    if (!opcoes.length) return K.aviso('Os serviços deste pacote não estão disponíveis para agendamento.', true);
    var j = K.janela('Colocar no pacote ' + r.pacoteNome, [el('p', {}, r.clienteNome + ', ' + data(a.data) + ' às ' + a.horaInicio + ': ' + a.servicoNome + ', ' + A.duracao(a.duracaoMin) + '. O protocolo, a data e o horário de início não mudam.'),
      K.formulario([{ nome: 'servico', rotulo: 'Serviço', obrigatorio: true, opcoes: opcoes }, { nome: 'encaixe', rotulo: 'Aceitar fora do horário de atendimento', tipo: 'booleano', ajuda: 'Se o serviço novo durar mais. Nunca passa por cima de outro atendimento.' }],
        { acao: 'Colocar no pacote', valores: { servico: opcoes[0].valor }, enviar: function (d) {
          var p = d.servico.split(':'), pedido = { agendamentoId: a.id, pacoteClienteId: id, encaixe: d.encaixe };
          if (p[1]) { pedido.servicoId = p[0]; pedido.duracaoMin = Number(p[1]); }
          return gravar(pedido).then(function () { j.fechar(); K.aviso('O atendimento agora usa uma sessão do pacote.'); reverFora(); feito(); });
        } })]);
  }
  function trocarServico(id, agendamentoId, feito, antes) {
    return K.api('pacotesClientes.candidatos', { id: id }).then(function (r) {
      var a = r.atendimentos.find(function (x) { return x.id === agendamentoId; });
      if (!a) return K.aviso('Este atendimento não pode entrar no pacote. Se já foi pago, estorne antes.', true);
      if (antes) antes();
      colocar(id, r, a, feito);
    }).catch(erro);
  }
  function revisar(id, r, feito) {
    var j = K.janela('Atendimentos sem pacote', [el('p', {}, r.clienteNome + ' tem estes atendimentos fora do pacote ' + r.pacoteNome + '. Coloque os que devem usar uma sessão.'), el('ul', { class: 'saldos' }, r.atendimentos.map(function (a) {
      return el('li', {}, el('span', {}, el('strong', {}, data(a.data) + ' às ' + a.horaInicio), el('small', {}, a.servicoNome + ', ' + A.duracao(a.duracaoMin) + (a.situacao === 'REALIZADO' ? ', realizado' : '') + (a.cobre ? '' : ', serviço de fora do pacote'))),
        K.botao('Colocar no pacote', function () { j.fechar(); colocar(id, r, a, feito); }));
    }))]);
  }

  /* ---------- Aviso no alto da agenda ---------- */
  var reverFora = function () {};
  K.parte('agenda.topo', function (tela) {
    var lugar = el('div'), manter = K.gravador('pacotesClientes.manterAParte');
    function ver() {
      if (lugar.isConnected || !lugar.dataset.lido) K.api('pacotesClientes.fora').then(function (r) {
        lugar.dataset.lido = '1';
        lugar.replaceChildren();
        if (r.length) lugar.append(el('section', { class: 'recado alerta fora-do-pacote', 'aria-label': 'Atendimentos fora do pacote' }, el('p', {}, r.length === 1 ? 'Um cliente com pacote marcou pelo portal um serviço que o pacote não cobre:' : 'Clientes com pacote marcaram pelo portal serviços que o pacote não cobre:'),
          el('ul', {}, r.map(function (a) {
            return el('li', {}, el('span', {}, a.clienteNome + ', ' + data(a.data) + ' às ' + a.horaInicio + ': ' + a.servicoNome + ' (pacote ' + a.pacoteNome + ')'), el('span', { class: 'acoes' },
              K.botao('Trocar o serviço', function (ev) { K.ocupar(ev.currentTarget, function () { return trocarServico(a.pacoteClienteId, a.id, tela.atualizar); }); }),
              K.botao('Manter à parte', function (ev) { K.ocupar(ev.currentTarget, function () { return manter({ agendamentoId: a.id }).then(function () { K.aviso('Fica à parte e será cobrado normalmente.'); ver(); }).catch(erro); }); })));
          }))));
      }).catch(function () { /* aviso opcional: a agenda funciona sem ele */ });
    }
    reverFora = ver; ver();
    return lugar;
  }, 'pacotes');

  /* ---------- Várias sessões de uma vez ---------- */
  var LOTE = 12;
  function agendarVarias(p, feito) {
    var espera = K.janela('Agendar sessões', el('p', { role: 'status' }, 'Carregando…'));
    Promise.all([K.api('servicos.listar'), A.profissionais()]).then(function (y) {
      var r = y[0], pros = y[1], quem = '';
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var linhas = [], fora = [];
      p.itens.forEach(function (i) {
        var s = r.find(function (x) { return x.id === i.servicoId && x.ativo; });
        if (i.livres && !s) fora.push(i.servicoNome);
        for (var n = 0; s && n < i.livres; n++) linhas.push({ servico: s, dur: s.opcoes[0].duracaoMin });
      });
      if (!linhas.length) return K.aviso('Os serviços deste pacote não estão disponíveis para agendamento.', true);
      var total = linhas.length; linhas = linhas.slice(0, LOTE);
      var gravar = K.gravador('pacotesClientes.agendar'), dias = {}, filas = {}, gravadas = 0, recado = el('p', { class: 'recado', role: 'alert', hidden: true });

      /** Quem não faz o serviço da linha não a filtra: fica com quem estiver livre. */
      function faz(l) { var p = pros.find(function (y) { return y.id === quem; }); return p && (!p.servicos.length || p.servicos.indexOf(l.servico.id) >= 0); }
      /** Horários livres de um dia. Cada busca traz cerca de dois meses, uma por serviço e duração. */
      function livres(l, dia) {
        var k = l.servico.id + ':' + l.dur, h = hoje();
        filas[k] = (filas[k] || Promise.resolve()).catch(function () {}).then(function () {
          dias[k] = dias[k] || {};
          if (dias[k][dia] || dia < h) return;
          return K.api('agenda.horarios', { servicoId: l.servico.id, duracaoMin: l.dur, equipeId: faz(l) ? quem : '', de: dia <= A.somar(h, 60) ? h : dia }).then(function (x) { x.forEach(function (d) { dias[k][d.data] = d.horas; }); });
        });
        return filas[k].then(function () { return dias[k][dia] || []; });
      }
      function nota(l, texto) { l.nota.textContent = texto || ''; l.nota.hidden = !texto; }
      /** Mostra os horários do dia e mantém o desejado, se estiver livre. */
      function horarios(l, desejada) {
        var dia = l.data.value, vez = l.vez = (l.vez || 0) + 1; nota(l, '');
        l.livre.hidden = !encaixe.checked; l.hora.hidden = encaixe.checked;
        if (encaixe.checked) { if (desejada) l.livre.value = desejada; return Promise.resolve(); }
        function opcoes(texto, lista) { l.hora.replaceChildren.apply(l.hora, [el('option', { value: '' }, texto)].concat(lista.map(function (h) { return el('option', { value: h }, h); }))); l.hora.disabled = !lista.length; }
        if (!dia) { opcoes('Escolha a data', []); return Promise.resolve(); }
        if (p.validade && dia > p.validade) { opcoes('Indisponível', []); nota(l, 'O pacote vale até ' + data(p.validade) + '.'); return Promise.resolve(); }
        opcoes('Buscando…', []);
        return livres(l, dia).then(function (hs) {
          if (vez !== l.vez) return;
          opcoes(hs.length ? 'Escolha' : 'Sem horários', hs);
          if (hs.indexOf(desejada) >= 0) l.hora.value = desejada;
          else if (desejada) nota(l, desejada + ' não está livre neste dia.');
        }).catch(function (e) { if (vez === l.vez) { opcoes('Não carregou', []); nota(l, e.message); } });
      }
      function horaDe(l) { return encaixe.checked ? l.livre.value : l.hora.value; }
      /** As seguintes do mesmo serviço, até uma que a pessoa já ajustou, vão para a semana seguinte no mesmo horário. */
      function repetir(l) {
        if (!semanal.checked || !l.data.value) return;
        var dia = l.data.value, hora = horaDe(l);
        for (var i = linhas.indexOf(l) + 1; i < linhas.length; i++) {
          var x = linhas[i];
          if (x.servico !== l.servico || x.feita) continue;
          if (x.mexida) return;
          dia = A.somar(dia, 7);
          if (p.validade && dia > p.validade) { x.data.value = ''; x.livre.value = ''; horarios(x); nota(x, 'A semana seguinte passa da validade do pacote (' + data(p.validade) + ').'); return; }
          x.data.value = dia; horarios(x, hora);
        }
      }
      function mudou(l) { return function () { l.mexida = true; repetir(l); }; }
      function mudouDia(l) { return function () { var h = horaDe(l); l.mexida = true; horarios(l, h).then(function () { if (!l.feita) repetir(l); }); }; }
      var semanal = el('input', { type: 'checkbox' }), encaixe = el('input', { type: 'checkbox', onchange: function () { linhas.forEach(function (l) { if (!l.feita) horarios(l, encaixe.checked ? l.hora.value : l.livre.value); }); } });
      semanal.checked = true;
      var lista = el('ol', { class: 'sessoes' }, linhas.map(function (l, n) {
        var id = 'ses-' + n; l.ref = n;
        l.data = el('input', { type: 'date', class: 'entrada', id: id + '-data', min: hoje(), max: p.validade || null, onchange: mudouDia(l) });
        l.hora = el('select', { class: 'entrada', id: id + '-hora', onchange: mudou(l) }); l.livre = el('input', { type: 'time', class: 'entrada', 'aria-label': 'Horário', hidden: true, onchange: mudou(l) });
        l.nota = el('p', { class: 'problema', role: 'status', hidden: true });
        var dur = l.servico.opcoes.length > 1 ? el('select', { class: 'entrada', id: id + '-dur', onchange: function (ev) { l.dur = Number(ev.target.value); horarios(l, horaDe(l)); } }, l.servico.opcoes.map(function (o) { return el('option', { value: o.duracaoMin }, A.duracao(o.duracaoMin)); })) : null;
        l.campos = el('div', { class: 'linha' }, dur ? el('div', {}, el('label', { for: id + '-dur' }, 'Duração'), dur) : null, el('div', {}, el('label', { for: id + '-data' }, 'Data'), l.data), el('div', {}, el('label', { for: id + '-hora' }, 'Horário'), l.hora, l.livre));
        horarios(l);
        return l.e = el('li', { role: 'group', 'aria-label': 'Sessão ' + (n + 1) }, el('strong', {}, (n + 1) + '. ' + l.servico.nome), l.campos, l.nota);
      }));
      function enviar(ev) {
        var prontas = linhas.filter(function (l) { return !l.feita && l.data.value && horaDe(l); });
        recado.hidden = !!prontas.length;
        if (!prontas.length) { recado.textContent = 'Escolha a data e o horário de ao menos uma sessão.'; return; }
        K.ocupar(ev.currentTarget, function () {
          return gravar({ id: p.id, encaixe: encaixe.checked, sessoes: prontas.map(function (l) { return { ref: l.ref, equipeId: faz(l) ? quem : '', servicoId: l.servico.id, duracaoMin: l.dur, data: l.data.value, hora: horaDe(l) }; }) }).then(function (r) {
            var certas = r.resultados.filter(function (x) { return x.ok; }); gravadas += certas.length; dias = {}; filas = {};
            if (certas.length && K.info().modulos.indexOf('agendagoogle') >= 0) A.concluir(certas);
            r.resultados.forEach(function (x) {
              var l = linhas[x.ref];
              if (!x.ok) return horarios(l, horaDe(l)).then(function () { nota(l, x.motivo); });
              l.feita = true; nota(l, ''); l.campos.replaceWith(el('span', { class: 'feita' }, 'Agendada para ' + data(x.data) + ' às ' + x.horaInicio));
            });
            var faltam = linhas.filter(function (l) { return !l.feita; }).length, recusadas = r.resultados.length - certas.length;
            if (certas.length) K.aviso(plural(certas.length, 'sessão agendada', 'sessões agendadas') + '.');
            if (!faltam || (!recusadas && certas.length)) return j.fechar();
            recado.textContent = plural(recusadas, 'sessão não foi agendada', 'sessões não foram agendadas') + '. Veja o motivo em cada uma, ajuste e agende de novo.'; recado.hidden = false; recado.scrollIntoView({ block: 'nearest' });
          }).catch(function (e) { recado.textContent = e.message; recado.hidden = false; recado.scrollIntoView({ block: 'nearest' }); });
        });
      }
      var j = K.janela('Sessões de ' + p.clienteNome, [el('p', { class: 'vago' }, 'Preencha a primeira. O que ficar sem data continua livre no pacote.' + (total > LOTE ? ' Aqui estão ' + LOTE + ' de ' + total + '; agende as outras depois.' : '') + (fora.length ? ' Fora de agendamento: ' + fora.join(', ') + '.' : '')),
        pros.length ? el('div', { class: 'campo' }, el('label', { for: 'ses-quem' }, 'Profissional'), el('select', { class: 'entrada', id: 'ses-quem', onchange: function (ev) { quem = ev.target.value; dias = {}; filas = {}; linhas.forEach(function (l) { if (!l.feita) horarios(l, horaDe(l)); }); } }, el('option', { value: '' }, 'Quem estiver livre'), pros.map(function (x) { return el('option', { value: x.id }, x.nome); }))) : null,
        el('div', {}, el('label', { class: 'marcar' }, semanal, 'Repetir toda semana, no mesmo dia e horário'), el('label', { class: 'marcar' }, encaixe, 'Encaixar em qualquer horário')), lista, recado, el('div', { class: 'acoes' }, K.botao('Agendar sessões', enviar, 'principal'))], { aoFechar: function () { if (gravadas) feito(); } });
    }).catch(function (e) { espera.fechar(); erro(e); });
  }

  /* ---------- Pacote vendido ---------- */
  function detalhes(p, tabela) {
    var admin = K.pode('pacotes', 'TUDO'), j;
    function recarregar(abrir) { return buscarUm(p.id).then(function (n) { tabela.trocar(n); if (abrir) detalhes(n, tabela); }).catch(erro); }
    function marcar(i) { j.fechar(); marcarSessao(p, i, function () { recarregar(true); }); }
    var s = ANDAMENTO[p.andamento], aberto = p.andamento === 'ATIVO', botoes = [], soltos = el('div', { hidden: true });
    if (aberto && p.livres) K.api('pacotesClientes.candidatos', { id: p.id }).then(function (r) {
      if (!r.atendimentos.length || !soltos.isConnected) return;
      soltos.className = 'recado alerta'; soltos.hidden = false;
      soltos.append(plural(r.atendimentos.length, 'atendimento deste cliente não usa', 'atendimentos deste cliente não usam') + ' o pacote. ', K.botao('Revisar', function () { j.fechar(); revisar(p.id, r, function () { recarregar(true); }); }));
    }).catch(function () { /* a sugestão é opcional */ });
    if (admin && p.situacao === 'ATIVO') botoes.push(K.botao('Mudar a validade', function () {
      j.fechar();
      K.editar({ titulo: 'Validade do pacote', rota: 'pacotesClientes.validade', acao: 'Salvar validade', feito: 'Validade salva.', valores: p, aoSalvar: function (n) { tabela.trocar(n); detalhes(n, tabela); }, campos: [{ nome: 'validade', rotulo: 'Válido até', tipo: 'data', ajuda: 'Em branco, o pacote não vence.' }] });
    }), K.botao('Cancelar pacote', function () {
      var gravar = K.gravador('pacotesClientes.cancelar'); j.fechar();
      var c = K.janela('Cancelar pacote', [el('p', {}, 'Pacote ' + p.pacoteNome + ' de ' + p.clienteNome + '. As sessões livres deixam de valer.' + (p.saldo.pago ? ' Já foram recebidos ' + dinheiro(p.saldo.pago) + ': se for devolver, registre o estorno depois.' : '')),
        K.formulario([{ nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 300 }], { acao: 'Cancelar pacote', enviar: function (d) { return gravar({ id: p.id, motivo: d.motivo }).then(function (n) { c.fechar(); K.aviso('Pacote cancelado.'); tabela.trocar(n); detalhes(n, tabela); }); } })]);
    }, 'perigo'));
    j = K.janela('Pacote ' + p.pacoteNome, [
      el('dl', { class: 'fichas' }, [['Cliente', p.clienteNome], ['Situação', el('span', { class: 'etiqueta ' + s[1] }, s[0])], p.motivo ? ['Motivo', p.motivo] : null, ['Compra', data(p.dataCompra)], ['Validade', p.validade ? 'Até ' + data(p.validade) : 'Sem validade'], p.observacoes ? ['Observações', p.observacoes] : null]
        .filter(Boolean).map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
      el('ul', { class: 'saldos' }, p.itens.map(function (i) {
        return el('li', {}, el('span', {}, el('strong', {}, i.servicoNome), el('small', {}, plural(i.livres, 'livre', 'livres') + ' de ' + i.quantidade + (i.marcadas ? ', ' + plural(i.marcadas, 'marcada', 'marcadas') : '') + (i.usadas ? ', ' + plural(i.usadas, 'usada', 'usadas') : ''))),
          aberto && i.livres ? K.botao('Agendar sessão', function () { marcar(i); }) : null);
      })),
      aberto && p.livres > 1 ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Agendar várias sessões', function () { j.fechar(); agendarVarias(p, function () { recarregar(true); }); }, 'principal')) : null,
      soltos,
      p.sessoes.length ? el('details', {}, el('summary', {}, plural(p.sessoes.length, 'sessão no histórico', 'sessões no histórico')), el('ul', {}, p.sessoes.map(function (x) {
        return el('li', {}, data(x.data) + ' às ' + x.horaInicio + ', ' + x.servicoNome + ', ' + SESSAO[x.situacao] + (x.situacao === 'FALTOU' ? (x.faltaDesconta ? ' (descontada)' : ' (não descontada)') : ''));
      }))) : null,
      K.pagamentos.quadro('PACOTES_CLIENTES', p.id, function () { recarregar(false); }),
      botoes.length ? el('div', { class: 'acoes' }, botoes) : null]);
  }

  function marcarSessao(p, item, feito) {
    var espera = K.janela('Agendar sessão', el('p', { role: 'status' }, 'Carregando…'));
    K.api('servicos.listar').then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var s = r.find(function (x) { return x.id === item.servicoId && x.ativo; });
      if (!s) return K.aviso(item.servicoNome + ' não está disponível para agendamento.', true);
      function horario(min) {
        var gravar = A.gravador('agenda.reservar');
        var j = K.janela(item.servicoNome + ' de ' + p.clienteNome, A.horarioComEncaixe({ servicoId: s.id, duracaoMin: min }, 'Agendar', function (d, h, encaixe) {
          return gravar({ servicoId: s.id, duracaoMin: min, data: d, hora: h, encaixe: encaixe, clienteId: p.clienteId, pacoteClienteId: p.id }).then(function (a) { j.fechar(); K.aviso('Sessão agendada para ' + data(a.data) + ' às ' + a.horaInicio + '.'); feito(); });
        }, hoje()));
      }
      if (s.opcoes.length === 1) return horario(s.opcoes[0].duracaoMin);
      var j2 = K.janela('Duração da sessão', el('div', { class: 'acoes', style: 'justify-content:flex-start' }, s.opcoes.map(function (o) { return K.botao(A.duracao(o.duracaoMin), function () { j2.fechar(); horario(o.duracaoMin); }); })));
    }).catch(function (e) { espera.fechar(); erro(e); });
  }

  /* ---------- Venda ---------- */
  function vender(tabela) {
    var espera = K.janela('Vender pacote', el('p', { role: 'status' }, 'Carregando clientes e pacotes…'));
    Promise.all([K.api('clientes.listar'), K.api('pacotes.listar')]).then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var porTexto = {}, tipos = r[1].filter(function (p) { return p.ativo; });
      if (!tipos.length) return K.aviso('Cadastre um pacote antes de vender.', true);
      if (!r[0].length) return K.aviso('Cadastre o cliente antes de vender.', true);
      r[0].forEach(function (c) { porTexto[c.nome + (c.whatsapp ? ', ' + K.formato.telefone(c.whatsapp) : ' (' + c.id + ')')] = c; });
      K.editar({ titulo: 'Vender pacote', rota: 'pacotesClientes.vender', acao: 'Vender pacote', feito: 'Pacote vendido.', valores: { dataCompra: hoje() }, aoSalvar: function (p) { tabela.trocar(p); detalhes(p, tabela); },
        preparar: function (d) {
          var c = porTexto[d.cliente];
          if (!c) { var e = new Error('Cliente: escolha um nome da lista.'); e.codigo = 'VALIDACAO'; throw e; }
          return { clienteId: c.id, pacoteId: d.pacoteId, dataCompra: d.dataCompra, validade: d.validade, observacoes: d.observacoes };
        }, campos: [
          { nome: 'cliente', rotulo: 'Cliente', obrigatorio: true, limite: 160, sugestoes: Object.keys(porTexto).sort(), ajuda: 'Escolha na lista. Cliente novo é cadastrado em Clientes.' },
          { nome: 'pacoteId', rotulo: 'Pacote', obrigatorio: true, opcoes: tipos.map(function (p) { return { valor: p.id, rotulo: p.nome + ', ' + dinheiro(p.preco) }; }) },
          { nome: 'dataCompra', rotulo: 'Data da compra', tipo: 'data', obrigatorio: true }, { nome: 'validade', rotulo: 'Validade', tipo: 'data', ajuda: 'Em branco, vale o prazo definido no pacote.' }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }] });
    }).catch(function (e) { espera.fechar(); erro(e); });
  }

  /* ---------- Tela ---------- */
  function tela(area) {
    var visita = area.dataset.visita, admin = K.pode('pacotes', 'TUDO'), vendidos = el('section', { 'data-visita': visita });
    area.append(K.topo('Pacotes', '', K.botao('Vender pacote', function () { vender(tabela); }, 'principal')), vendidos);
    var tabela = K.registros(vendidos, { buscar: function () { return K.api('pacotesClientes.listar'); }, ordenar: function (a, b) { return a.dataCompra + a.id < b.dataCompra + b.id ? 1 : -1; }, lista: {
      nome: ['pacote vendido', 'pacotes vendidos'], buscar: true, aoAbrir: function (p) { detalhes(p, tabela); }, vazio: { titulo: 'Nenhum pacote vendido', texto: 'Ao vender, o saldo de sessões e os pagamentos do cliente aparecem aqui.' }, colunas: [
        { rotulo: 'Cliente', valor: function (p) { return p.clienteNome; } }, { rotulo: 'Pacote', valor: function (p) { return p.pacoteNome; } },
        { rotulo: 'Sessões livres', valor: function (p) { return p.livres + ' de ' + p.itens.reduce(function (s, i) { return s + i.quantidade; }, 0); } }, { rotulo: 'Validade', valor: function (p) { return p.validade ? data(p.validade) : 'Sem validade'; } },
        { rotulo: 'Falta pagar', numero: true, valor: function (p) { return p.saldo.pendente ? dinheiro(p.saldo.pendente) : ''; } }, { rotulo: 'Situação', valor: function (p) { var s = ANDAMENTO[p.andamento]; return el('span', { class: 'etiqueta ' + s[1] }, s[0]); } }] } });
    if (!admin) return;

    var nomes = {}, servicos = [], tipos = el('section', { class: 'pilha', style: 'margin-top:2.5rem', 'data-visita': visita });
    function abrir(p) {
      var usados = (p ? p.itens : []).map(function (i) { return i.servicoId; }), opcoes = servicos.filter(function (s) { return s.ativo || usados.indexOf(s.id) >= 0; });
      if (!opcoes.length) return K.aviso('Cadastre um serviço antes de criar o pacote.', true);
      K.editar({ titulo: p ? p.nome : 'Novo pacote', rota: 'pacotes.salvar', acao: 'Salvar pacote', feito: 'Pacote salvo.', valores: p || { ativo: true, validadeDias: 0, ordem: 0, itens: [{ servicoId: opcoes[0].id, quantidade: 4 }] }, aoSalvar: function (r) { catalogo.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'descricao', rotulo: 'Descrição', tipo: 'area', limite: 500 },
        { nome: 'itens', rotulo: 'Sessões do pacote', tipo: 'linhas', acrescentar: 'Adicionar serviço', nova: function () { return { servicoId: opcoes[0].id, quantidade: 1 }; }, colunas: [{ nome: 'servicoId', rotulo: 'Serviço', opcoes: opcoes.map(function (s) { return { valor: s.id, rotulo: s.nome }; }) }, { nome: 'quantidade', rotulo: 'Sessões', tipo: 'inteiro' }] },
        { nome: 'preco', rotulo: 'Preço (R$)', tipo: 'numero', obrigatorio: true, ajuda: 'Mudar aqui não altera os pacotes já vendidos.' }, { nome: 'validadeDias', rotulo: 'Validade em dias', tipo: 'inteiro', obrigatorio: true, ajuda: 'Contados da compra. Use 0 para não vencer.' },
        { nome: 'ordem', rotulo: 'Ordem', tipo: 'inteiro', obrigatorio: true, ajuda: 'Os números menores aparecem primeiro.' }, { nome: 'ativo', rotulo: 'Disponível para venda', tipo: 'booleano' }] });
    }
    tipos.append(el('div', { class: 'topo', style: 'margin:0' }, el('h2', {}, 'Pacotes à venda'), K.botao('Novo pacote', function () { abrir(); })));
    area.append(tipos);
    var catalogo = K.registros(tipos, { buscar: function () { return Promise.all([K.api('pacotes.listar'), K.api('servicos.listar')]).then(function (r) { servicos = r[1]; servicos.forEach(function (s) { nomes[s.id] = s.nome; }); return r[0]; }); }, ordenar: function (a, b) { return a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: {
      nome: ['pacote', 'pacotes'], aoAbrir: abrir, vazio: { titulo: 'Nenhum pacote cadastrado', texto: 'Defina os serviços, a quantidade de sessões e o preço.' }, colunas: [
        { rotulo: 'Nome', valor: function (p) { return p.nome; } }, { rotulo: 'Sessões', valor: function (p) { return composicao(p.itens, nomes); } }, { rotulo: 'Validade', valor: function (p) { return p.validadeDias ? p.validadeDias + ' dias' : 'Não vence'; } },
        { rotulo: 'Preço', numero: true, valor: function (p) { return dinheiro(p.preco); } }, { rotulo: 'Venda', valor: function (p) { return el('span', { class: 'etiqueta ' + (p.ativo ? 'certo' : '') }, p.ativo ? 'Disponível' : 'Fora de venda'); } }] } });
  }
  K.modulo({ nome: 'pacotes', tabelas: { PACOTES: 'Pacotes', PACOTES_CLIENTES: 'Pacotes vendidos' }, acoes: { USAR_PACOTE: 'Usou o pacote', COBRAR_A_PARTE: 'Passou a cobrar à parte', TROCAR_PARA_PACOTE: 'Trocou o serviço e usou o pacote', MANTER_A_PARTE: 'Manteve fora do pacote' }, telas: [{ rota: 'pacotes', grupo: 'Atendimento', titulo: 'Pacotes', icone: 'pacote', mostrar: tela }] });
})();
