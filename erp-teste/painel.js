/* painel.js — telas da equipe: agenda, serviços e horários de atendimento. */
(function () {
  'use strict';
  var K = KHN, A = K.agenda, el = K.el;
  var SITUACAO = { CONFIRMADO: ['Confirmado', ''], REALIZADO: ['Realizado', 'certo'], FALTOU: ['Faltou', 'erro'], CANCELADO: ['Cancelado', ''], REAGENDADO: ['Reagendado', ''] };
  var DIAS = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  var diaAberto = '';
  function iso(d) { return d.toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }
  /** Gravação da agenda: o que puder ficar para depois é pedido em seguida. */
  function gravadorAgenda(acao) { var g = K.gravador(acao); return function (d) { return g(d).then(function (r) { return K.info().modulos.indexOf('agendagoogle') >= 0 ? A.concluir(r) : r; }); }; }
  A.gravador = gravadorAgenda;
  function curta(d) { return A.extenso(d, { day: '2-digit', month: '2-digit' }); }
  function quando(a) { return A.longa(a.data) + ', das ' + a.horaInicio + ' às ' + a.horaFim; }
  function domingo(d) { return A.somar(d, -new Date(d + 'T12:00:00Z').getUTCDay()); }

  /* ---------- Agenda ---------- */
  function telaAgenda(area) {
    var quem = '', hoje = iso(new Date()), semanas = {}, lugar = el('div', { 'data-visita': area.dataset.visita });
    if (!diaAberto) diaAberto = hoje;
    area.append(K.topo('Agenda', '', K.botao('Novo agendamento', function () { novo(diaAberto, abrirDia); }, 'principal')));
    K.partes('agenda.topo', { atualizar: function () { abrirDia(diaAberto, true); } }).forEach(function (e) { area.append(e); });
    area.append(lugar);

    function abrirDia(d, atualizar) {
      diaAberto = d;
      if (atualizar) semanas = {};
      var dom = domingo(d);
      if (semanas[dom]) return desenhar(semanas[dom]);
      lugar.replaceChildren();
      K.carregar(lugar, function () { return K.api('agenda.periodo', { de: dom, ate: A.somar(dom, 6) }); }, function (r) { semanas[dom] = r; return montar(r); });
    }
    function desenhar(r) { lugar.replaceChildren(montar(r)); }
    function montar(r) {
      hoje = r.hoje;
      var dom = domingo(diaAberto), doDia = r.agendamentos.filter(function (a) { return a.data === diaAberto && (!quem || a.equipeId === quem); });
      var bloqueios = r.bloqueios.filter(function (b) { return b.dataInicio <= diaAberto && b.dataFim >= diaAberto; });
      var ativos = doDia.filter(function (a) { return !fora(a); }).length;
      var linhas = bloqueios.map(function (b) {
        var de = b.dataInicio === diaAberto && b.horaInicio || '', ate = b.dataFim === diaAberto && b.horaFim || '';
        return { ordem: de || '00:00', e: el('div', { class: 'bloqueio' }, el('time', {}, de || (ate ? 'Até' : 'Dia todo')), el('span', { class: 'quem' }, b.motivo || 'Bloqueado'), el('small', {}, de && ate ? 'Bloqueado até ' + ate : ate ? 'Bloqueado até ' + ate : de ? 'Bloqueado o resto do dia' : 'Bloqueado')) };
      }).concat(doDia.map(function (a) {
        var s = SITUACAO[a.situacao];
        return { ordem: a.horaInicio, e: el('button', { type: 'button', class: fora(a) ? 'fora' : '', onclick: function () { detalhes(a, abrirDia, r.profissionais); } }, el('time', {}, a.horaInicio), el('span', { class: 'quem' }, a.clienteNome),
          a.situacao === 'CONFIRMADO' ? el('span') : el('span', { class: 'etiqueta ' + s[1] }, s[0]), el('small', {}, a.servicoNome + ', ' + A.duracao(a.duracaoMin) + (a.pacoteClienteId ? ', do pacote' : '') + (r.profissionais.length && !quem && a.equipeNome ? ', com ' + a.equipeNome : '') + (a.observacoes ? '. ' + a.observacoes : ''))) };
      })).sort(function (a, b) { return a.ordem < b.ordem ? -1 : a.ordem > b.ordem ? 1 : 0; });
      var falta = !r.temServico ? ['Cadastre os serviços', 'servicos'] : !r.temExpediente ? ['Defina os horários de atendimento', 'horarios'] : null;
      return el('div', {},
        falta ? el('p', { class: 'recado alerta', style: 'margin-bottom:1rem' }, 'O portal ainda não mostra horários. ', K.usuario().perfil === 'ADMIN' ? el('a', { href: '#/' + falta[1] }, falta[0]) : falta[0], ' para começar.') : null,
        el('div', { class: 'semana' }, K.botaoIcone('voltar', 'Semana anterior', function () { abrirDia(A.somar(diaAberto, -7)); }),
          el('ol', {}, [0, 1, 2, 3, 4, 5, 6].map(function (i) {
            var d = A.somar(dom, i), n = r.agendamentos.filter(function (a) { return a.data === d && !fora(a) && (!quem || a.equipeId === quem); }).length;
            return el('li', {}, el('button', { type: 'button', class: d === hoje ? 'hoje' : '', 'aria-pressed': String(d === diaAberto), 'aria-label': A.longa(d) + ', ' + (n === 1 ? '1 atendimento' : n + ' atendimentos'), onclick: function () { abrirDia(d); } },
              el('small', {}, A.extenso(d, { weekday: 'short' }).replace('.', '')), el('strong', {}, String(+d.slice(8))), el('small', {}, n ? String(n) : '\u00a0')));
          })), K.botaoIcone('avancar', 'Próxima semana', function () { abrirDia(A.somar(diaAberto, 7)); })),
        el('div', { class: 'dia-topo' }, el('h2', {}, A.longa(diaAberto).replace(/^./, function (c) { return c.toUpperCase(); }) + (diaAberto === hoje ? ' (hoje)' : '')),
          el('div', { class: 'acoes' }, r.profissionais.length ? escolhaDeQuem(r) : null, diaAberto !== hoje ? K.botao('Hoje', function () { abrirDia(hoje); }) : null,
            el('input', { type: 'date', class: 'entrada', 'aria-label': 'Ir para a data', value: diaAberto, onchange: function (ev) { if (ev.target.value) abrirDia(ev.target.value); } }))),
        r.feriados[diaAberto] ? el('p', { class: 'recado alerta', style: 'margin-bottom:.75rem' }, 'Feriado: ' + r.feriados[diaAberto] + '.') : null,
        linhas.length ? el('div', { class: 'quadro' }, el('ol', { class: 'dia' }, linhas.map(function (l) { return el('li', {}, l.e); })))
          : el('div', { class: 'quadro estado' }, el('h2', {}, 'Nenhum atendimento neste dia'), el('p', {}, 'Os horários reservados pelo portal aparecem aqui.')),
        el('p', { class: 'contagem', role: 'status' }, ativos === 1 ? '1 atendimento' : ativos + ' atendimentos'));
    }
    function escolhaDeQuem(r) {
      var s = el('select', { class: 'entrada', 'aria-label': 'Mostrar a agenda de', onchange: function (ev) { quem = ev.target.value; desenhar(r); } }, el('option', { value: '' }, 'Todos'), r.profissionais.map(function (p) { return el('option', { value: p.id }, p.nome); }));
      s.value = quem; return s;
    }
    abrirDia(diaAberto);
  }
  function fora(a) { return a.situacao === 'CANCELADO' || a.situacao === 'REAGENDADO'; }

  /** Escolha de horário livre, com a opção de encaixe em qualquer horário. confirmar(data, hora, encaixe) → Promise. */
  function horarioComEncaixe(pedido, acao, confirmar, dataInicial, profissionais) {
    var data = '', hora = '', recado = el('p', { class: 'recado', role: 'alert', hidden: true });
    var dia = el('input', { type: 'date', class: 'entrada', id: 'enc-data', value: dataInicial }), hor = el('input', { type: 'time', class: 'entrada', id: 'enc-hora' });
    var livre = el('input', { type: 'checkbox', onchange: function () { manual.hidden = !livre.checked; lista.hidden = livre.checked; } });
    var manual = el('div', { class: 'linha', hidden: true }, el('div', {}, el('label', { for: 'enc-data' }, 'Data'), dia), el('div', {}, el('label', { for: 'enc-hora' }, 'Horário'), hor));
    var lista = el('div', { 'data-visita': 'x' });
    function buscar() { data = hora = ''; lista.replaceChildren(); lista.dataset.visita = String(Math.random()); K.carregar(lista, function () { return K.api('agenda.horarios', pedido); }, function (r) { return A.escolher(r, function (d, h) { data = d; hora = h; }, { data: dataInicial }); }); }
    // Agenda por profissional: escolher alguém mostra só os horários dessa pessoa.
    var pros = (profissionais || []).filter(function (p) { return !p.servicos.length || p.servicos.indexOf(pedido.servicoId) >= 0; }), sel = null;
    if (pros.length) { sel = el('select', { class: 'entrada', id: 'enc-quem', onchange: function () { pedido.equipeId = sel.value; buscar(); } }, el('option', { value: '' }, 'Quem estiver livre'), pros.map(function (p) { return el('option', { value: p.id }, p.nome); })); sel.value = pedido.equipeId || ''; if (!sel.value) pedido.equipeId = ''; }
    buscar();
    return [sel ? el('div', { class: 'campo' }, el('label', { for: 'enc-quem' }, 'Profissional'), sel) : null, lista, el('label', { class: 'marcar' }, livre, 'Encaixar em outro horário'), manual, recado, el('div', { class: 'acoes' }, K.botao(acao, function (ev) {
      var d = livre.checked ? dia.value : data, h = livre.checked ? hor.value : hora;
      recado.hidden = !!(d && h);
      if (!d || !h) { recado.textContent = 'Escolha o dia e o horário.'; return; }
      K.ocupar(ev.currentTarget, function () { return confirmar(d, h, livre.checked, sel ? sel.value : undefined).catch(function (e) { recado.textContent = e.message; recado.hidden = false; recado.scrollIntoView({ block: 'nearest' }); }); });
    }, 'principal'))];
  }

  A.horarioComEncaixe = horarioComEncaixe;

  function novo(dia, abrirDia) {
    var espera = K.janela('Novo agendamento', el('p', { role: 'status' }, 'Carregando clientes e serviços…'));
    Promise.all([K.api('clientes.listar'), K.api('servicos.listar'), A.profissionais()]).then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var servicos = r[1].filter(function (s) { return s.ativo; }), porTexto = {}, opcoes = [];
      if (!servicos.length) return K.aviso('Cadastre um serviço antes de agendar.', true);
      r[0].forEach(function (c) { porTexto[c.nome + (c.whatsapp ? ', ' + K.formato.telefone(c.whatsapp) : ' (' + c.id + ')')] = c; });
      servicos.forEach(function (s) { s.opcoes.forEach(function (o) { opcoes.push({ valor: s.id + ':' + o.duracaoMin, rotulo: s.nome + ', ' + A.duracao(o.duracaoMin) + ', ' + (s.soPacote ? 'só em pacote' : K.formato.dinheiro(o.preco)) }); }); });
      var f = K.formulario([
        { nome: 'cliente', rotulo: 'Cliente', obrigatorio: true, limite: 160, sugestoes: Object.keys(porTexto).sort(), ajuda: 'Escolha na lista ou digite o nome de um cliente novo.' },
        { nome: 'whatsapp', rotulo: 'WhatsApp do cliente novo', tipo: 'telefone', obrigatorio: false },
        { nome: 'servico', rotulo: 'Serviço', obrigatorio: true, opcoes: opcoes },
        { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }
      ], { acao: 'Escolher o horário', enviar: function (d) {
        var c = porTexto[d.cliente];
        if (!c && !d.whatsapp) { var e = new Error('WhatsApp do cliente novo: preencha para cadastrar ' + d.cliente + '.'); e.codigo = 'VALIDACAO'; throw e; }
        var gravar = gravadorAgenda('agenda.reservar'), p = d.servico.split(':'), pedido = { servicoId: p[0], duracaoMin: Number(p[1]), de: dia };
        j.fechar();
        var j2 = K.janela('Horário para ' + (c ? c.nome : d.cliente), horarioComEncaixe(pedido, 'Agendar', function (data, hora, encaixe, quem) {
          return gravar({ servicoId: pedido.servicoId, duracaoMin: pedido.duracaoMin, data: data, hora: hora, encaixe: encaixe, equipeId: quem, observacoes: d.observacoes, clienteId: c ? c.id : '', cliente: c ? null : { nome: d.cliente, whatsapp: d.whatsapp } })
            .then(function (a) { j2.fechar(); K.aviso('Agendado para ' + curta(a.data) + ' às ' + a.horaInicio + '.' + (a.equipeNome ? ' Com ' + a.equipeNome + '.' : '') + (a.pacoteClienteId ? ' Usa uma sessão do pacote.' : '')); abrirDia(a.data, true); });
        }, dia, r[2]));
      } });
      var zap = f.querySelector('[data-campo=whatsapp]'), campo = f.campo('cliente');
      function mostrarZap() { zap.hidden = !campo.value.trim() || !!porTexto[campo.value.trim()]; }
      campo.addEventListener('input', mostrarZap); mostrarZap();
      var j = K.janela('Novo agendamento', f);
    }).catch(function (e) { espera.fechar(); K.aviso(e.message, true); });
  }

  /** Quem atende, na agenda separada por profissional; lista vazia na agenda única. */
  A.profissionais = function () { return K.ajuste('agenda.porProfissional') && K.ativo('equipe') ? K.api('agenda.profissionais') : Promise.resolve([]); };

  function trocarProfissional(a, pros, abrirDia) {
    K.editar({ titulo: 'Trocar o profissional', rota: 'agenda.profissional', acao: 'Trocar', feito: 'Profissional trocado.', valores: { equipeId: a.equipeId }, preparar: function (d) { d.id = a.id; return d; }, aoSalvar: function () { if (K.ativo('agendagoogle')) A.concluir(a); abrirDia(a.data, true); },
      campos: [{ nome: 'equipeId', rotulo: 'Profissional', obrigatorio: true, opcoes: pros.map(function (p) { return { valor: p.id, rotulo: p.nome }; }), ajuda: 'O dia e o horário não mudam.' }] });
  }

  function detalhes(a, abrirDia, profissionais) {
    var situar = gravadorAgenda('agenda.situacao'), anotar = K.gravador('agenda.observacoes'), passado = a.data <= iso(new Date()), j;
    function mudar(situacao, texto, desconta) { return function (ev) { K.ocupar(ev.currentTarget, function () { return situar({ id: a.id, situacao: situacao, desconta: desconta }).then(function () { j.fechar(); K.aviso(texto); abrirDia(a.data, true); }).catch(function (e) { K.aviso(e.message, true); }); }); }; }
    function faltaNoPacote() {
      j.fechar();
      j = K.janela('A falta desconta uma sessão?', [el('p', {}, a.clienteNome + ' faltou a uma sessão do pacote. Se descontar, a sessão é perdida; se não, ela volta para o saldo.'),
        el('div', { class: 'acoes' }, K.botao('Não descontar', mudar('FALTOU', 'Falta registrada. A sessão voltou para o pacote.', false)), K.botao('Descontar a sessão', mudar('FALTOU', 'Falta registrada e sessão descontada.', true), 'principal'))]);
    }
    var botoes = [];
    if (a.situacao === 'CONFIRMADO') {
      if (passado) botoes.push(K.botao('Realizado', mudar('REALIZADO', 'Atendimento marcado como realizado.'), 'principal'), K.botao('Faltou', a.pacoteClienteId ? faltaNoPacote : mudar('FALTOU', 'Falta registrada.')));
      botoes.push(K.botao('Reagendar', function () { j.fechar(); reagendar(a, abrirDia, profissionais); }), K.botao('Cancelar atendimento', function () { j.fechar(); cancelar(a, abrirDia); }, 'perigo'));
    } else if (!fora(a)) botoes.push(K.botao('Voltar para confirmado', mudar('CONFIRMADO', 'Situação desfeita.')));
    var habilitados = (profissionais || []).filter(function (p) { return !p.servicos.length || p.servicos.indexOf(a.servicoId) >= 0; });
    if (habilitados.length && (a.situacao === 'CONFIRMADO' || a.situacao === 'REALIZADO')) botoes.push(K.botao('Trocar o profissional', function () { j.fechar(); trocarProfissional(a, habilitados, abrirDia); }));
    j = K.janela(a.clienteNome, [
      el('dl', { class: 'fichas' }, [['Quando', quando(a)], ['Serviço', a.servicoNome + ' (' + A.duracao(a.duracaoMin) + ')'], a.equipeNome ? ['Profissional', a.equipeNome] : null, ['Valor', a.pacoteClienteId ? 'Incluído no pacote' : K.formato.dinheiro(a.valor)], ['Situação', SITUACAO[a.situacao][0] + (a.motivo ? ': ' + a.motivo : '') + (a.pacoteClienteId && a.situacao === 'FALTOU' ? (a.faltaDesconta ? ', com desconto da sessão' : ', sem desconto da sessão') : '')],
        ['WhatsApp', a.clienteWhatsapp ? el('a', { class: 'link', href: 'https://wa.me/' + a.clienteWhatsapp, target: '_blank', rel: 'noopener' }, K.formato.telefone(a.clienteWhatsapp)) : 'Não informado'], ['Lembretes', a.aceitaMensagens ? 'Autorizados' : 'Não autorizados'],
        ['Protocolo', a.protocolo], ['Origem', a.origem === 'PORTAL' ? 'Portal' : 'Painel']].filter(Boolean).map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
      botoes.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, botoes) : null,
      K.partes('agenda.detalhes', a, { fechar: function () { j.fechar(); }, atualizar: function () { abrirDia(a.data, true); } }),
      K.formulario([{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }], { valores: a, acao: 'Salvar observações', enviar: function (d) { return anotar({ id: a.id, observacoes: d.observacoes }).then(function (r) { Object.assign(a, r); K.aviso('Observações salvas.'); abrirDia(a.data); }); } })]);
  }

  function reagendar(a, abrirDia, profissionais) {
    var gravar = gravadorAgenda('agenda.reagendar');
    var j = K.janela('Reagendar ' + a.clienteNome, [el('p', { class: 'vago' }, 'Hoje marcado para ' + quando(a) + '.')].concat(horarioComEncaixe({ servicoId: a.servicoId, duracaoMin: a.duracaoMin, ignorar: a.id, equipeId: a.equipeId }, 'Reagendar', function (data, hora, encaixe, quem) {
      return gravar({ id: a.id, data: data, hora: hora, encaixe: encaixe, equipeId: quem }).then(function (n) { j.fechar(); K.aviso('Reagendado para ' + curta(n.data) + ' às ' + n.horaInicio + '.'); abrirDia(n.data, true); });
    }, a.data, profissionais)));
  }
  function cancelar(a, abrirDia) {
    var gravar = gravadorAgenda('agenda.cancelar');
    var j = K.janela('Cancelar atendimento', [el('p', {}, a.clienteNome + ', ' + quando(a) + '. O horário volta a ficar livre.'),
      K.formulario([{ nome: 'motivo', rotulo: 'Motivo', limite: 300 }], { acao: 'Cancelar atendimento', enviar: function (d) { return gravar({ id: a.id, motivo: d.motivo }).then(function () { j.fechar(); K.aviso('Atendimento cancelado.'); abrirDia(a.data, true); }); } })]);
  }

  /* ---------- Serviços ---------- */
  function telaServicos(area) {
    var materiais = [];
    if (K.ativo('produtos')) K.api('produtos.listar').then(function (r) { materiais = r.itens.filter(function (p) { return p.tipo !== 'SERVICO' && !p.composicao.length && p.ativo; }).map(function (p) { return { valor: p.id, rotulo: p.nome + ' (' + p.unidade + ')' }; }); }).catch(function () { /* sem acesso a produtos: o serviço é editado sem os materiais */ });
    function abrir(s) {
      K.editar({ titulo: s ? s.nome : 'Novo serviço', rota: 'servicos.salvar', acao: 'Salvar serviço', feito: 'Serviço salvo.', valores: s || { ativo: true, intervaloMin: 0, ordem: 0, opcoes: [{ duracaoMin: 60, preco: '' }] }, aoSalvar: function (r) { tabela.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'descricao', rotulo: 'Descrição', tipo: 'area', limite: 500, ajuda: 'Aparece para o cliente no portal.' },
        { nome: 'opcoes', rotulo: 'Durações e preços', tipo: 'linhas', acrescentar: 'Adicionar duração', colunas: [{ nome: 'duracaoMin', rotulo: 'Minutos', tipo: 'inteiro' }, { nome: 'preco', rotulo: 'Preço (R$)', tipo: 'numero' }] },
        { nome: 'intervaloMin', rotulo: 'Intervalo depois do atendimento', tipo: 'inteiro', obrigatorio: true, ajuda: 'Em minutos, para arrumar o espaço antes do próximo.' }, { nome: 'ordem', rotulo: 'Ordem', tipo: 'inteiro', obrigatorio: true, ajuda: 'Os números menores aparecem primeiro.' },
        { nome: 'ativo', rotulo: 'Disponível para agendamento', tipo: 'booleano' }]
        .concat(materiais.length ? [{ nome: 'materiais', rotulo: 'Produtos usados em cada atendimento', tipo: 'linhas', acrescentar: 'Adicionar produto', ajuda: 'Saem do estoque quando o atendimento é marcado como realizado.', nova: function () { return { produtoId: materiais[0].valor, quantidade: '' }; }, colunas: [{ nome: 'produtoId', rotulo: 'Produto', opcoes: materiais }, { nome: 'quantidade', rotulo: 'Quantidade', tipo: 'numero' }] }] : [])
        .concat(K.info().modulos.indexOf('pacotes') >= 0 ? [{ nome: 'soPacote', rotulo: 'Só em pacote', tipo: 'booleano', ajuda: 'Não aparece no portal. A equipe agenda para quem tem sessão livre no pacote.' }] : []) });
    }
    var criar = function () { abrir(); };
    area.append(K.topo('Serviços', '', K.botao('Novo serviço', criar, 'principal')));
    var tabela = K.registros(area, { buscar: function () { return K.api('servicos.listar'); }, ordenar: function (a, b) { return a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: {
      nome: ['serviço', 'serviços'], aoAbrir: abrir, vazio: { titulo: 'Nenhum serviço cadastrado', texto: 'Cadastre o que o cliente pode agendar, com duração e preço.', acao: { texto: 'Cadastrar serviço', fn: criar } }, colunas: [
        { rotulo: 'Nome', valor: function (s) { return s.nome; } }, { rotulo: 'Durações e preços', valor: function (s) { return s.opcoes.map(function (o) { return A.duracao(o.duracaoMin) + ' por ' + K.formato.dinheiro(o.preco); }).join('; '); } },
        { rotulo: 'Portal', valor: function (s) { return el('span', { class: 'etiqueta ' + (s.ativo && !s.soPacote ? 'certo' : '') }, !s.ativo ? 'Oculto' : s.soPacote ? 'Só em pacote' : 'Disponível'); } }] } });
  }

  /* ---------- Horários ---------- */
  function periodo(b) {
    var umDia = b.dataInicio === b.dataFim;
    if (!b.horaInicio && !b.horaFim) return umDia ? curta(b.dataInicio) + ', dia todo' : curta(b.dataInicio) + ' a ' + curta(b.dataFim);
    if (umDia) return curta(b.dataInicio) + (b.horaInicio ? ', das ' + b.horaInicio : ', do início do dia') + (b.horaFim ? ' às ' + b.horaFim : ' ao fim do dia');
    return curta(b.dataInicio) + (b.horaInicio ? ' às ' + b.horaInicio : '') + ' até ' + curta(b.dataFim) + (b.horaFim ? ' às ' + b.horaFim : '');
  }
  function telaHorarios(area) {
    var admin = K.pode('agenda', 'TUDO'), salvar = K.gravador('expediente.salvar'), hoje = iso(new Date());
    function bloquear(b) {
      var remover = K.gravador('bloqueios.excluir');
      K.editar({ titulo: b ? 'Bloqueio' : 'Bloquear horários', rota: 'bloqueios.salvar', acao: 'Salvar bloqueio', feito: 'Bloqueio salvo.', valores: b, aoSalvar: function (r) {
        tabela.trocar(r);
        if (r.conflitos.length) K.janela('Há atendimentos neste período', [el('p', {}, 'Eles continuam marcados. Reagende ou cancele pela agenda:'), el('ul', {}, r.conflitos.map(function (c) { return el('li', {}, c.clienteNome + ', ' + curta(c.data) + ' às ' + c.horaInicio); }))]);
      }, campos: [{ nome: 'dataInicio', rotulo: 'Primeiro dia', tipo: 'data', obrigatorio: true }, { nome: 'dataFim', rotulo: 'Último dia', tipo: 'data', ajuda: 'Deixe em branco para um dia só.' },
        { nome: 'horaInicio', rotulo: 'Das', tipo: 'hora', ajuda: 'Sem horários, o dia inteiro fica bloqueado.' }, { nome: 'horaFim', rotulo: 'Até as', tipo: 'hora' }, { nome: 'motivo', rotulo: 'Motivo', limite: 300, ajuda: 'Só a equipe vê.' }],
      extra: b ? [{ texto: 'Desbloquear', classe: 'perigo', acao: function (fechar, bt) { K.ocupar(bt, function () { return remover({ id: b.id }).then(function () { fechar(); tabela.retirar(b.id); K.aviso('Horários liberados.'); }).catch(function (e) { K.aviso(e.message, true); }); }); } }] : [] });
    }
    area.append(K.topo('Horários', '', K.botao('Bloquear horários', function () { bloquear(); }, 'principal')));
    var semana = el('section', { class: 'pilha', style: 'margin-bottom:2.5rem', 'data-visita': area.dataset.visita }), folgas = el('section', { class: 'pilha', 'data-visita': area.dataset.visita }, el('h2', {}, 'Bloqueios e folgas'));
    area.append(folgas, semana); semana.style.marginTop = '2.5rem';
    if (!admin) semana.append(el('h2', {}, 'Horários de atendimento'));
    K.carregar(semana, function () { return K.api('expediente.obter'); }, function (faixas) {
      if (!admin) return faixas.length ? el('ul', {}, faixas.map(function (f) { return el('li', {}, DIAS[f.dia] + ', das ' + f.inicio + ' às ' + f.fim); })) : el('p', { class: 'vago' }, 'Ainda não definidos.');
      return el('div', { class: 'quadro painel' }, K.formulario([{ nome: 'faixas', rotulo: 'Horários de atendimento', tipo: 'linhas', acrescentar: 'Adicionar faixa', ajuda: 'Para o intervalo do almoço, use duas faixas no mesmo dia. O último início é opcional: limita a hora em que um atendimento pode começar.',
        nova: function (u) { return u ? { dia: (Number(u.dia) + 1) % 7, inicio: u.inicio, fim: u.fim, ultimoInicio: u.ultimoInicio } : { dia: 1, inicio: '09:00', fim: '18:00' }; },
        colunas: [{ nome: 'dia', rotulo: 'Dia', opcoes: DIAS.map(function (d, i) { return { valor: i, rotulo: d }; }) }, { nome: 'inicio', rotulo: 'Das', tipo: 'hora' }, { nome: 'fim', rotulo: 'Até as', tipo: 'hora' }, { nome: 'ultimoInicio', rotulo: 'Último início', tipo: 'hora' }] }],
      { valores: { faixas: faixas }, acao: 'Salvar horários', enviar: function (d) { return salvar(d).then(function () { K.aviso('Horários salvos.'); }); } }));
    });
    var tabela = K.registros(folgas, { buscar: function () { return K.api('bloqueios.listar').then(function (r) { return r.filter(function (b) { return b.dataFim >= hoje; }); }); }, ordenar: function (a, b) { return a.dataInicio < b.dataInicio ? -1 : 1; }, lista: {
      nome: ['bloqueio', 'bloqueios'], aoAbrir: bloquear, vazio: { titulo: 'Nenhum bloqueio', texto: 'Folgas, férias e compromissos entram aqui e somem do portal.' },
      colunas: [{ rotulo: 'Período', valor: periodo }, { rotulo: 'Motivo', valor: function (b) { return b.motivo; } }] } });
  }

  K.modulo({ nome: 'agenda', tabelas: { SERVICOS: 'Serviços', EXPEDIENTE: 'Horários de atendimento', BLOQUEIOS: 'Bloqueios', AGENDAMENTOS: 'Agendamentos' }, acoes: { TROCAR_PROFISSIONAL: 'Trocou o profissional', REAGENDAR: 'Reagendou', CANCELAR: 'Cancelou', SITUACAO: 'Mudou a situação' }, telas: [
    { rota: 'agenda', grupo: 'Atendimento', titulo: 'Agenda', icone: 'agenda', primeira: true, mostrar: telaAgenda },
    { rota: 'servicos', grupo: 'Atendimento', titulo: 'Serviços', icone: 'servico', perfis: ['ADMIN'], mostrar: telaServicos },
    { rota: 'horarios', grupo: 'Atendimento', titulo: 'Horários', icone: 'relogio', mostrar: telaHorarios }] });
})();
