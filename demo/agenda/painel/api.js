/* KHN Soluções — demonstração do painel do KHN Agenda.
 * Servidor simulado no próprio navegador, com dados fictícios.
 * Nada é enviado a lugar nenhum; ao recarregar a página, tudo volta ao início. */
(function () {
  'use strict';
  var API_URL = 'demo:agenda-painel';
  window.APP_CONFIG = { apiUrl: API_URL };
  // Entra direto na demonstração (sem login real)
  try { sessionStorage.setItem('khn.demo.sessao', JSON.stringify({ idToken: 'demo', refreshToken: 'demo', exp: Date.now() + 864e5 })); } catch (e) { /* sem storage */ }

  /* ---------- utilidades ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hoje() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  function addDias(s, n) { var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function diaSemana(s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).getUTCDay(); }
  function min(t) { return +t.slice(0, 2) * 60 + +t.slice(3, 5); }
  function hhmm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function agoraIso() { var d = new Date(); return hoje() + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':00'; }
  var seq = 100;
  function novoId(p) { return p + (++seq); }
  function protocolo() { var l = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', c = ''; for (var i = 0; i < 5; i++) c += l.charAt(Math.floor(Math.random() * l.length)); return 'DEMO-' + c; }
  function erro(code, message) { return { ok: false, error: { code: code, message: message } }; }
  function soDigitos(v) { return String(v || '').replace(/\D/g, ''); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  var HOJE = hoje();

  /* ---------- dados fictícios ---------- */
  var ME = { id: 'u1', nome: 'Ana Demonstração', email: 'demo@khnsolucoes.com.br', perfil: 'ADMIN' };
  var CONFIG = {
    nome_profissional: 'Studio Exemplo', titulo_profissional: 'Massoterapia', slogan: 'Cuidado que transforma o seu dia.',
    apresentacao: 'Esta é uma demonstração do KHN Agenda com dados fictícios.', aviso_atendimento: 'Demonstração · dados fictícios',
    aviso_horarios: 'Segunda a sexta, das 9h às 18h · sábado, das 9h às 13h.', endereco: 'Rua das Flores, 100 - Centro, Cidade Exemplo - RS',
    maps_url: '', whatsapp_estudio: '', instagram: 'studioexemplo.demo', frase_servicos: 'Escolha o cuidado ideal para você.',
    frase_pacotes: 'Mais bem-estar para o seu dia a dia.', politica_cancelamento: 'Precisa remarcar? Avise com pelo menos 24 horas de antecedência.',
    lembrete_d1_hora: '18:00', lembrete_d0_horas_antes: 2,
    msg_d1: 'Olá, {nome}! Lembrando do seu atendimento amanhã ({dia_semana}, {data}) às {hora}: {servico}. Até lá!',
    msg_d0: 'Oi, {nome}! Hoje às {hora} tem {servico}. Te espero!',
    msg_confirmacao: 'Olá, {nome}! Seu agendamento está confirmado: {servico} em {data} às {hora}. Protocolo {protocolo}.',
    antecedencia_min_horas: 2, antecedencia_max_dias: 60, passo_agenda_min: 30
  };
  var SERVICOS = [
    { id: 'relax', nome: 'Massagem relaxante', icone: 'lotus', descricao: 'Movimentos suaves para aliviar o estresse e as tensões do dia.', intervalo_min: 10, ordem: 1, somente_pacote: false, ativo: true,
      opcoes: [{ id: 'relax30', duracao_min: 30, preco: 70, ativo: true }, { id: 'relax60', duracao_min: 60, preco: 120, ativo: true }] },
    { id: 'terap', nome: 'Massagem terapêutica', icone: 'corpo', descricao: 'Foco nas regiões com dor e contraturas musculares.', intervalo_min: 10, ordem: 2, somente_pacote: false, ativo: true,
      opcoes: [{ id: 'terap50', duracao_min: 50, preco: 110, ativo: true }, { id: 'terap80', duracao_min: 80, preco: 160, ativo: true }] },
    { id: 'dren', nome: 'Drenagem linfática', icone: 'gota', descricao: 'Ajuda a reduzir o inchaço e a retenção de líquidos.', intervalo_min: 10, ordem: 3, somente_pacote: false, ativo: true,
      opcoes: [{ id: 'dren60', duracao_min: 60, preco: 130, ativo: true }] },
    { id: 'pedras', nome: 'Pedras quentes', icone: 'pedras', descricao: 'Calor das pedras somado à massagem para relaxar profundamente.', intervalo_min: 15, ordem: 4, somente_pacote: false, ativo: true,
      opcoes: [{ id: 'pedras60', duracao_min: 60, preco: 140, ativo: true }] },
    { id: 'auri', nome: 'Auriculoterapia', icone: 'orelha', descricao: 'Estímulo de pontos da orelha para equilíbrio e bem-estar.', intervalo_min: 5, ordem: 5, somente_pacote: false, ativo: true,
      opcoes: [{ id: 'auri30', duracao_min: 30, preco: 60, ativo: true }] }
  ];
  var PACOTES = [
    { id: 'pk1', nome: 'Pacote Relax', descricao: '4 massagens relaxantes de 60 min', preco: 420, icone: 'lotus', ordem: 1, ativo: true, validade_dias: 90, itens: [{ servico_id: 'relax', servico_nome: 'Massagem relaxante', quantidade: 4 }] },
    { id: 'pk2', nome: 'Pacote Leveza', descricao: '8 sessões de drenagem linfática', preco: 960, icone: 'gota', ordem: 2, ativo: true, validade_dias: 120, itens: [{ servico_id: 'dren', servico_nome: 'Drenagem linfática', quantidade: 8 }] }
  ];
  var EXPEDIENTE = [1, 2, 3, 4, 5].map(function (d) { return { dia_semana: d, inicio: '09:00', fim: '18:00', ultimo_inicio: '' }; })
    .concat([{ dia_semana: 6, inicio: '09:00', fim: '13:00', ultimo_inicio: '' }]);
  var NOMES = ['Mariana Alves', 'Fernanda Costa', 'Juliana Rocha', 'Patrícia Lima', 'Camila Souza', 'Beatriz Martins', 'Luana Ferreira', 'Renata Gomes',
    'Aline Ribeiro', 'Débora Castro', 'Carla Mendes', 'Sabrina Teixeira', 'Tatiane Barbosa', 'Vanessa Duarte', 'Gabriela Nunes', 'Larissa Pires'];
  var CLIENTES = NOMES.map(function (n, i) {
    return { id: 'c' + (i + 1), nome: n, whatsapp: '5551998' + pad(10 + i) + pad(20 + i) + pad(i), telefone: '', observacoes: i === 2 ? 'Prefere horários pela manhã.' : '',
      aceita_lembretes: i % 5 !== 4, ativo: i !== 15, origem: i % 3 ? 'PUBLICO' : 'PAINEL', consentimento_em: addDias(HOJE, -60 - i * 3) + 'T10:00:00', criado_em: addDias(HOJE, -60 - i * 3) };
  });
  var AGEND = [], PAGAMENTOS = [], BLOQUEIOS = [], LEMBRETES = [], AUDIT = [];
  var USUARIOS = [ME, { id: 'u2', nome: 'Bruna Secretária', email: 'secretaria@exemplo.com.br', perfil: 'SECRETARIA', ativo: true, vinculado: true, ultimo_acesso: addDias(HOJE, -1) + 'T09:12:00' }];
  ME.ativo = true; ME.vinculado = true; ME.ultimo_acesso = HOJE + 'T08:30:00';

  function opcao(id) {
    for (var i = 0; i < SERVICOS.length; i++) for (var j = 0; j < SERVICOS[i].opcoes.length; j++)
      if (SERVICOS[i].opcoes[j].id === id) return { s: SERVICOS[i], o: SERVICOS[i].opcoes[j] };
    return null;
  }
  function cliente(id) { return CLIENTES.filter(function (c) { return c.id === id; })[0]; }
  function agend(id) { return AGEND.filter(function (a) { return a.id === id; })[0]; }
  function log(acao, detalhes) { AUDIT.unshift({ quando: agoraIso(), usuario: ME.email, acao: acao, detalhes: detalhes || null }); }

  function criarAgendamento(c, op, data, hora, extra) {
    var a = {
      id: novoId('a'), protocolo: protocolo(), cliente_id: c.id, cliente_nome: c.nome, cliente_whatsapp: c.whatsapp,
      opcao_id: op.o.id, servico_id: op.s.id, servico_nome: op.s.nome, duracao_min: op.o.duracao_min, valor: op.o.preco,
      data: data, hora_inicio: hora, hora_fim: hhmm(min(hora) + op.o.duracao_min), status: 'CONFIRMADO', origem: 'PAINEL', criado_por: ME.email,
      aceita_lembretes: c.aceita_lembretes, observacoes: '', motivo_cancelamento: '', pacote_cliente_id: '', falta_consome: false, criado_em: agoraIso()
    };
    if (extra) for (var k in extra) a[k] = extra[k];
    AGEND.push(a);
    gerarLembretes(a);
    return a;
  }
  function gerarLembretes(a) {
    LEMBRETES = LEMBRETES.filter(function (l) { return !(l.agendamento_id === a.id && l.status === 'PENDENTE'); });
    if (a.status !== 'CONFIRMADO' || !a.aceita_lembretes) return;
    var txt = CONFIG.msg_d1.replace('{nome}', a.cliente_nome.split(' ')[0]).replace('{dia_semana}', ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'][diaSemana(a.data)])
      .replace('{data}', a.data.slice(8, 10) + '/' + a.data.slice(5, 7)).replace('{hora}', a.hora_inicio).replace('{servico}', a.servico_nome);
    LEMBRETES.push({ id: novoId('l'), agendamento_id: a.id, tipo: 'D1', status: 'PENDENTE', programado_para: addDias(a.data, -1) + 'T' + CONFIG.lembrete_d1_hora,
      mensagem: txt, telefone: a.cliente_whatsapp, erro: '', enviado_em: '', enviado_por: '' });
  }

  // Agenda fictícia: 3 semanas para trás e 3 para frente
  (function semear() {
    var horarios = [['09:00', 'relax60'], ['10:30', 'terap50'], ['13:30', 'dren60'], ['15:00', 'auri30'], ['16:00', 'pedras60'], ['17:00', 'relax30']];
    for (var k = -21; k <= 21; k++) {
      var data = addDias(HOJE, k), wd = diaSemana(data);
      if (wd === 0) continue;
      horarios.forEach(function (h, j) {
        if (wd === 6 && min(h[0]) >= min('13:00')) return;
        var semente = (k * 7 + j * 3 + 50) % 10;
        if (semente < 4) return;
        var c = CLIENTES[(Math.abs(k) * 3 + j * 5) % 15], op = opcao(h[1]);
        var a = criarAgendamento(c, op, data, h[0], { origem: j % 2 ? 'PUBLICO' : 'PAINEL', criado_por: j % 2 ? '' : ME.email });
        if (k < 0) {
          a.status = semente === 4 ? 'FALTOU' : semente === 5 ? 'CANCELADO' : 'CONCLUIDO';
          if (a.status === 'CANCELADO') a.motivo_cancelamento = 'Cliente pediu para remarcar';
          if (a.status === 'CONCLUIDO' && semente !== 6) PAGAMENTOS.push({ id: novoId('p'), agendamento_id: a.id, pacote_cliente_id: '', tipo: 'PAGAMENTO',
            forma: ['PIX', 'DINHEIRO', 'DEBITO', 'CREDITO'][(j + Math.abs(k)) % 4], valor: a.valor, data: data, observacao: '' });
          gerarLembretes(a);
          if (a.aceita_lembretes && a.status !== 'CANCELADO') LEMBRETES.push({ id: novoId('l'), agendamento_id: a.id, tipo: 'D1', status: 'ENVIADO', programado_para: addDias(data, -1) + 'T18:00',
            mensagem: 'Olá, ' + c.nome.split(' ')[0] + '! Lembrando do seu atendimento amanhã às ' + a.hora_inicio + '.', telefone: c.whatsapp, erro: '',
            enviado_em: addDias(data, -1) + 'T18:04:00', enviado_por: 'secretaria@exemplo.com.br' });
        }
      });
    }
    BLOQUEIOS.push({ id: 'b1', tipo: 'FOLGA', data_inicio: addDias(HOJE, 10), data_fim: addDias(HOJE, 10), hora_inicio: '', hora_fim: '', motivo: 'Curso de atualização' });
    BLOQUEIOS.push({ id: 'b2', tipo: 'BLOQUEIO', data_inicio: addDias(HOJE, 2), data_fim: addDias(HOJE, 2), hora_inicio: '12:00', hora_fim: '13:30', motivo: 'Almoço com fornecedor' });
    var f = LEMBRETES.filter(function (l) { return l.status === 'PENDENTE'; })[0];
    if (f) { f.status = 'FALHA'; f.erro = 'Número sem WhatsApp (exemplo de falha).'; }
    log('LOGIN', { email: ME.email });
  })();

  /* ---------- regras ---------- */
  function ativo(a) { return a.status === 'CONFIRMADO' || a.status === 'CONCLUIDO' || a.status === 'FALTOU'; }
  function pagosDe(filtro) {
    return PAGAMENTOS.filter(filtro).reduce(function (s, p) { return s + (p.tipo === 'ESTORNO' ? -p.valor : p.valor); }, 0);
  }
  function saldo(a) {
    var valor = a.pacote_cliente_id || a.status === 'CANCELADO' || a.status === 'REAGENDADO' ? 0 : a.valor;
    var pago = pagosDe(function (p) { return p.agendamento_id === a.id; });
    return { valor: valor, pago: pago, pendente: Math.max(0, valor - pago), credito: Math.max(0, pago - valor) };
  }
  function vencido(a) { return a.status === 'CONCLUIDO' || ((a.status === 'CONFIRMADO' || a.status === 'FALTOU') && a.data < HOJE); }
  function item(a) {
    var x = copia(a), s = saldo(a);
    x.pendente = vencido(a) && a.status !== 'FALTOU' ? s.pendente : 0;
    x.saldo = x.pendente;
    return x;
  }
  function expedienteDe(data) { return EXPEDIENTE.filter(function (x) { return x.dia_semana === diaSemana(data); }); }
  function livres(data, dur, ignorar) {
    var out = [], agora = new Date(), minAgora = agora.getHours() * 60 + agora.getMinutes() + CONFIG.antecedencia_min_horas * 60;
    expedienteDe(data).forEach(function (f) {
      for (var t = min(f.inicio); t + dur <= min(f.fim); t += +CONFIG.passo_agenda_min || 30) {
        if (data < HOJE || (data === HOJE && t < minAgora)) continue;
        if (conflito(data, t, t + dur, ignorar)) continue;
        out.push(hhmm(t));
      }
    });
    return out;
  }
  function conflito(data, ini, fim, ignorar) {
    var ag = AGEND.some(function (a) {
      if (a.id === ignorar || a.data !== data || a.status !== 'CONFIRMADO') return false;
      var op = opcao(a.opcao_id), inter = op ? op.s.intervalo_min || 0 : 0;
      return ini < min(a.hora_fim) + inter && fim > min(a.hora_inicio);
    });
    if (ag) return 'Esse horário conflita com outro agendamento.';
    var bl = BLOQUEIOS.some(function (b) {
      if (b.data_inicio > data || b.data_fim < data) return false;
      var bi = b.data_inicio === data && b.hora_inicio ? min(b.hora_inicio) : 0, bf = b.data_fim === data && b.hora_fim ? min(b.hora_fim) : 1440;
      return ini < bf && fim > bi;
    });
    return bl ? 'Esse horário está bloqueado na agenda.' : '';
  }
  function validarHorario(data, hora, dur, forcar, ignorar) {
    if (!data || !/^\d\d:\d\d$/.test(hora || '')) return 'Escolha a data e o horário.';
    var ini = min(hora), fim = ini + dur;
    var ag = AGEND.some(function (a) { return a.id !== ignorar && a.data === data && a.status === 'CONFIRMADO' && ini < min(a.hora_fim) && fim > min(a.hora_inicio); });
    if (ag) return { code: 'CONFLICT', message: 'Esse horário conflita com outro agendamento.' };
    if (!forcar && livres(data, dur, ignorar).indexOf(hora) < 0) return { code: 'CONFLICT', message: 'Horário indisponível. Escolha outro ou marque o encaixe.' };
    return '';
  }

  /* ---------- ações ---------- */
  var INDISPONIVEL = 'Na demonstração esta função não está disponível. Ela funciona na versão completa do sistema.';
  var ACOES = {
    'public.authConfig': function () {
      return { configured: true, apiKey: 'demo', endpoints: { signIn: 'demo:auth?op=login&key=', refresh: 'demo:auth?op=refresh&key=', reset: 'demo:auth?op=reset&key=' } };
    },
    'admin.me': function () { return ME; },
    'dashboard.get': function () {
      var ini = addDias(HOJE, -((diaSemana(HOJE) + 6) % 7)), fim = addDias(ini, 6);
      var pend = AGEND.filter(function (a) { return item(a).pendente > 0; });
      var mes = HOJE.slice(0, 7);
      return {
        hoje: HOJE, calendar_pendentes: 0, pacote_fora: [], pacotes_a_agendar: [],
        agendamentos_hoje: AGEND.filter(function (a) { return a.data === HOJE && a.status !== 'REAGENDADO'; }).sort(porHora).map(item),
        semana: { total: AGEND.filter(function (a) { return a.data >= ini && a.data <= fim && ativo(a); }).length },
        clientes: CLIENTES.filter(function (c) { return c.ativo; }).length,
        lembretes_pendentes: LEMBRETES.filter(function (l) { return l.status === 'PENDENTE' && l.programado_para.slice(0, 10) <= HOJE; }).length,
        pagamentos_pendentes: { quantidade: pend.length, valor: pend.reduce(function (s, a) { return s + item(a).pendente; }, 0) },
        pacotes_ativos: 0,
        cancelamentos_mes: AGEND.filter(function (a) { return a.data.slice(0, 7) === mes && a.status === 'CANCELADO'; }).length,
        faltas_mes: AGEND.filter(function (a) { return a.data.slice(0, 7) === mes && a.status === 'FALTOU'; }).length,
        proximos: AGEND.filter(function (a) { return a.data > HOJE && a.status === 'CONFIRMADO'; }).sort(porDataHora).slice(0, 8).map(item)
      };
    },
    'agenda.list': function (p) {
      return {
        agendamentos: AGEND.filter(function (a) { return a.data >= p.de && a.data <= p.ate; }).sort(porDataHora).map(item),
        bloqueios: BLOQUEIOS.filter(function (b) { return b.data_fim >= p.de && b.data_inicio <= p.ate; }),
        expediente: EXPEDIENTE, feriados: []
      };
    },
    'agenda.slots': function (p) {
      var op = opcao(p.opcao_id); if (!op) return erro('VALIDATION', 'Serviço não encontrado.');
      return livres(p.data, op.o.duracao_min, p.ignore_id);
    },
    'agenda.book': function (p) {
      var op = opcao(p.opcao_id); if (!op) return erro('VALIDATION', 'Serviço não encontrado.');
      var c;
      if (p.cliente_id) c = cliente(p.cliente_id);
      else if (p.cliente) {
        var nome = String(p.cliente.nome || '').trim(), wa = soDigitos(p.cliente.whatsapp);
        if (nome.split(/\s+/).length < 2) return erro('VALIDATION', 'Informe o nome completo da cliente.');
        if (wa.length < 10) return erro('VALIDATION', 'Informe o WhatsApp com DDD.');
        c = { id: novoId('c'), nome: nome, whatsapp: '55' + wa, telefone: '', observacoes: '', aceita_lembretes: !!p.cliente.aceita_lembretes, ativo: true, origem: 'PAINEL',
          consentimento_em: p.cliente.aceita_lembretes ? agoraIso() : '', criado_em: HOJE };
        CLIENTES.push(c);
      }
      if (!c) return erro('VALIDATION', 'Selecione ou cadastre a cliente.');
      var e = validarHorario(p.data, p.hora, op.o.duracao_min, p.forcar);
      if (e) return typeof e === 'string' ? erro('VALIDATION', e) : erro(e.code, e.message);
      var a = criarAgendamento(c, op, p.data, p.hora, { observacoes: p.observacoes || '' });
      log('AGENDAMENTO_CRIADO', { protocolo: a.protocolo });
      return item(a);
    },
    'agenda.status': function (p) {
      var a = agend(p.id); if (!a) return erro('NOT_FOUND', 'Agendamento não encontrado.');
      a.status = p.status; if (p.falta_consome !== undefined) a.falta_consome = !!p.falta_consome;
      gerarLembretes(a); log('STATUS', { protocolo: a.protocolo, status: p.status });
      return item(a);
    },
    'agenda.cancel': function (p) {
      var a = agend(p.id); if (!a) return erro('NOT_FOUND', 'Agendamento não encontrado.');
      var pago = saldo(a).pago;
      a.status = 'CANCELADO'; a.motivo_cancelamento = p.motivo || ''; gerarLembretes(a);
      log('CANCELAMENTO', { protocolo: a.protocolo });
      return { agendamento: item(a), financeiro: { credito: pago } };
    },
    'agenda.reschedule': function (p) {
      var a = agend(p.id); if (!a) return erro('NOT_FOUND', 'Agendamento não encontrado.');
      var e = validarHorario(p.data, p.hora, a.duracao_min, p.forcar, a.id);
      if (e) return typeof e === 'string' ? erro('VALIDATION', e) : erro(e.code, e.message);
      a.data = p.data; a.hora_inicio = p.hora; a.hora_fim = hhmm(min(p.hora) + a.duracao_min); gerarLembretes(a);
      log('REAGENDAMENTO', { protocolo: a.protocolo, data: p.data, hora: p.hora });
      return item(a);
    },
    'agenda.notes': function (p) { var a = agend(p.id); if (a) a.observacoes = String(p.observacoes || ''); return { ok: true }; },
    'blocks.create': function (p) {
      if (!p.data_inicio || !p.data_fim || p.data_fim < p.data_inicio) return erro('VALIDATION', 'Confira as datas do bloqueio.');
      var b = { id: novoId('b'), tipo: p.tipo, data_inicio: p.data_inicio, data_fim: p.data_fim, hora_inicio: p.hora_inicio || '', hora_fim: p.hora_fim || '', motivo: p.motivo || '' };
      BLOQUEIOS.push(b);
      var conflitos = AGEND.filter(function (a) {
        if (a.status !== 'CONFIRMADO' || a.data < b.data_inicio || a.data > b.data_fim) return false;
        var bi = a.data === b.data_inicio && b.hora_inicio ? min(b.hora_inicio) : 0, bf = a.data === b.data_fim && b.hora_fim ? min(b.hora_fim) : 1440;
        return min(a.hora_inicio) < bf && min(a.hora_fim) > bi;
      }).map(item);
      return { bloqueio: b, conflitos: conflitos };
    },
    'blocks.remove': function (p) { BLOQUEIOS = BLOQUEIOS.filter(function (b) { return b.id !== p.id; }); return { ok: true }; },
    'clients.list': function (p) {
      var q = String(p.q || '').toLowerCase(), qd = soDigitos(p.q);
      return CLIENTES.filter(function (c) { return !q || c.nome.toLowerCase().indexOf(q) >= 0 || (qd.length >= 3 && c.whatsapp.indexOf(qd) >= 0); })
        .sort(function (a, b) { return a.nome.localeCompare(b.nome); })
        .map(function (c) {
          var hist = AGEND.filter(function (a) { return a.cliente_id === c.id; });
          var feitos = hist.filter(function (a) { return a.status === 'CONCLUIDO'; }).map(function (a) { return a.data; }).sort();
          var x = copia(c); x.total_atendimentos = feitos.length; x.ultima_visita = feitos[feitos.length - 1] || ''; return x;
        });
    },
    'clients.get': function (p) {
      var c = cliente(p.id); if (!c) return erro('NOT_FOUND', 'Cliente não encontrada.');
      return { cliente: copia(c), pacotes: [], historico: AGEND.filter(function (a) { return a.cliente_id === c.id; }).sort(porDataHora).reverse().map(item) };
    },
    'clients.byWhatsapp': function (p) {
      var d = soDigitos(p.whatsapp);
      return CLIENTES.filter(function (c) { return c.whatsapp.slice(-d.length) === d; })[0] || null;
    },
    'clients.save': function (p) {
      var nome = String(p.nome || '').trim(), wa = soDigitos(p.whatsapp);
      if (nome.split(/\s+/).length < 2) return erro('VALIDATION', 'Informe o nome completo.');
      if (wa.length < 10) return erro('VALIDATION', 'Informe o WhatsApp com DDD.');
      var c = p.id ? cliente(p.id) : null;
      if (!c) { c = { id: novoId('c'), origem: 'PAINEL', criado_em: HOJE, consentimento_em: '' }; CLIENTES.push(c); }
      c.nome = nome; c.whatsapp = wa.length <= 11 ? '55' + wa : wa; c.telefone = soDigitos(p.telefone); c.observacoes = p.observacoes || '';
      if (p.aceita_lembretes && !c.aceita_lembretes) c.consentimento_em = agoraIso();
      c.aceita_lembretes = !!p.aceita_lembretes; c.ativo = p.ativo !== false;
      return copia(c);
    },
    'services.list': function () { return copia(SERVICOS); },
    'services.save': function (p) {
      if (!String(p.nome || '').trim()) return erro('VALIDATION', 'Informe o nome do serviço.');
      var s = p.id ? SERVICOS.filter(function (x) { return x.id === p.id; })[0] : null;
      if (!s) { s = { id: novoId('s'), opcoes: [] }; SERVICOS.push(s); }
      ['nome', 'descricao', 'intervalo_min', 'ordem', 'icone', 'somente_pacote', 'ativo'].forEach(function (k) { s[k] = p[k]; });
      var novas = (p.opcoes || []).filter(function (o) { return o.duracao_min > 0; }).map(function (o) { return { id: o.id || novoId('o'), duracao_min: o.duracao_min, preco: o.preco, ativo: true }; });
      s.opcoes.forEach(function (o) { if (!novas.some(function (n) { return n.id === o.id; })) { o.ativo = false; novas.push(o); } });
      s.opcoes = novas;
      return copia(s);
    },
    'packages.list': function () { return copia(PACOTES); },
    'packages.save': function () { return erro('NOT_AVAILABLE', INDISPONIVEL); },
    'availability.get': function () { return copia(EXPEDIENTE); },
    'availability.save': function (p) { EXPEDIENTE = (p.faixas || []).filter(function (f) { return f.inicio && f.fim; }); return copia(EXPEDIENTE); },
    'config.get': function () { return copia(CONFIG); },
    'config.save': function (p) { for (var k in p) CONFIG[k] = p[k]; return copia(CONFIG); },
    'payments.byAppointment': function (p) {
      var a = agend(p.agendamento_id); if (!a) return erro('NOT_FOUND', 'Agendamento não encontrado.');
      return { agendamento: item(a), saldo: saldo(a), pacote: null, pacotes_disponiveis: [],
        itens: PAGAMENTOS.filter(function (x) { return x.agendamento_id === a.id; }) };
    },
    'payments.register': function (p) {
      if (p.pacote_cliente_id) return erro('NOT_AVAILABLE', INDISPONIVEL);
      var a = agend(p.agendamento_id); if (!a) return erro('NOT_FOUND', 'Agendamento não encontrado.');
      var v = Math.round(Number(p.valor) * 100) / 100;
      if (!(v > 0)) return erro('VALIDATION', 'Informe o valor.');
      if (v > saldo(a).pendente + 0.001) return erro('VALIDATION', 'O valor é maior que o pendente.');
      PAGAMENTOS.push({ id: novoId('p'), agendamento_id: a.id, pacote_cliente_id: '', tipo: 'PAGAMENTO', forma: p.forma, valor: v, data: p.data || HOJE, observacao: p.observacao || '' });
      log('PAGAMENTO', { protocolo: a.protocolo, valor: v });
      return { saldo: saldo(a) };
    },
    'payments.refund': function (p) {
      var pg = PAGAMENTOS.filter(function (x) { return x.id === p.pagamento_id; })[0]; if (!pg) return erro('NOT_FOUND', 'Pagamento não encontrado.');
      var v = Math.round(Number(p.valor) * 100) / 100;
      if (!(v > 0) || v > pg.valor) return erro('VALIDATION', 'Valor do estorno inválido.');
      PAGAMENTOS.push({ id: novoId('p'), agendamento_id: pg.agendamento_id, pacote_cliente_id: '', tipo: 'ESTORNO', forma: pg.forma, valor: v, data: HOJE, observacao: p.motivo || '' });
      return { ok: true };
    },
    'payments.pending': function () { return AGEND.filter(function (a) { return item(a).pendente > 0; }).sort(porDataHora).map(item); },
    'payments.list': function (p) {
      var itens = PAGAMENTOS.filter(function (x) { return x.data >= p.de && x.data <= p.ate; }).map(function (x) {
        var a = agend(x.agendamento_id) || {}, y = copia(x); y.cliente_nome = a.cliente_nome || ''; y.servico_nome = a.servico_nome || ''; return y;
      }).sort(function (a, b) { return b.data.localeCompare(a.data); });
      var por = {}, total = 0;
      itens.forEach(function (x) { var v = x.tipo === 'ESTORNO' ? -x.valor : x.valor; por[x.forma] = (por[x.forma] || 0) + v; total += v; });
      return { itens: itens, total: total, por_forma: por };
    },
    'cpackages.list': function () { return []; },
    'cpackages.pending': function () { return []; },
    'cpackages.eligible': function () { return []; },
    'cpackages.candidates': function () { return []; },
    'whatsapp.canal': function () { return { canal: 'ASSISTIDO' }; },
    'whatsapp.confirmation': function (p) {
      var a = agend(p.id); if (!a) return erro('NOT_FOUND', 'Agendamento não encontrado.');
      var txt = 'Olá, ' + a.cliente_nome.split(' ')[0] + '! Seu agendamento está confirmado: ' + a.servico_nome + ' em ' + a.data.slice(8, 10) + '/' + a.data.slice(5, 7) + ' às ' + a.hora_inicio + '. (mensagem de demonstração)';
      return { link: 'https://wa.me/?text=' + encodeURIComponent(txt) };
    },
    'reminders.list': function (p) {
      var amanha = addDias(HOJE, 1);
      var l = LEMBRETES.filter(function (x) {
        var dia = x.programado_para.slice(0, 10), a = agend(x.agendamento_id);
        switch (p.filtro) {
          case 'amanha': return x.status === 'PENDENTE' && a && a.data === amanha;
          case 'hoje': return x.status === 'PENDENTE' && a && a.data === HOJE;
          case 'pendentes': return x.status === 'PENDENTE' && dia <= HOJE;
          case 'falhas': return x.status === 'FALHA';
          case 'enviados': return x.status === 'ENVIADO' && dia >= addDias(HOJE, -7);
          default: return x.status !== 'PENDENTE';
        }
      });
      return l.map(function (x) { var y = copia(x); y.agendamento = item(agend(x.agendamento_id)); return y; })
        .sort(function (a, b) { return a.programado_para.localeCompare(b.programado_para); });
    },
    'reminders.sent': function (p) {
      var l = LEMBRETES.filter(function (x) { return x.id === p.id; })[0]; if (!l) return erro('NOT_FOUND', 'Lembrete não encontrado.');
      l.status = 'ENVIADO'; l.erro = ''; l.enviado_em = agoraIso(); l.enviado_por = ME.email; return { ok: true };
    },
    'reminders.failed': function (p) {
      var l = LEMBRETES.filter(function (x) { return x.id === p.id; })[0]; if (!l) return erro('NOT_FOUND', 'Lembrete não encontrado.');
      l.status = 'FALHA'; l.erro = p.erro || 'Falha no envio.'; return { ok: true };
    },
    'reports.period': function (p) {
      var l = AGEND.filter(function (a) { return a.data >= p.de && a.data <= p.ate && a.status !== 'REAGENDADO'; });
      var st = { CONFIRMADO: 0, CONCLUIDO: 0, CANCELADO: 0, FALTOU: 0 };
      l.forEach(function (a) { st[a.status] = (st[a.status] || 0) + 1; });
      var total = l.length || 0, pct = function (n) { return total ? Math.round(n / total * 100) : 0; };
      var svc = {};
      l.filter(ativo).forEach(function (a) { var s = svc[a.servico_nome] = svc[a.servico_nome] || { servico: a.servico_nome, quantidade: 0, valor: 0 }; s.quantidade++; s.valor += a.valor; });
      var pg = ACOES['payments.list'](p);
      var ids = {}; l.forEach(function (a) { ids[a.cliente_id] = 1; });
      var novos = Object.keys(ids).filter(function (id) { var c = cliente(id); return c && c.criado_em >= p.de; }).length;
      return {
        total: total, por_status: st, taxa_cancelamento: pct(st.CANCELADO), taxa_falta: pct(st.FALTOU),
        clientes: { novos: novos, recorrentes: Object.keys(ids).length - novos }, pacotes: { vendidos: 0, valor: 0, sessoes: 0 },
        valores: { previsto: l.filter(ativo).reduce(function (s, a) { return s + a.valor; }, 0), recebido: pg.total, por_forma: pg.por_forma },
        servicos: Object.keys(svc).map(function (k) { return svc[k]; }).sort(function (a, b) { return b.quantidade - a.quantidade; })
      };
    },
    'users.list': function () { return copia(USUARIOS); },
    'users.create': function () { return erro('NOT_AVAILABLE', INDISPONIVEL); },
    'users.update': function () { return erro('NOT_AVAILABLE', INDISPONIVEL); },
    'audit.list': function () { return copia(AUDIT.slice(0, 200)); }
  };
  ['cpackages.sell', 'cpackages.attach', 'cpackages.link', 'cpackages.keepOutside', 'cpackages.update', 'cpackages.cancel', 'cpackages.bookBatch'].forEach(function (k) {
    ACOES[k] = function () { return erro('NOT_AVAILABLE', 'Pacotes por cliente estão disponíveis na versão completa do sistema.'); };
  });
  function porHora(a, b) { return a.hora_inicio.localeCompare(b.hora_inicio); }
  function porDataHora(a, b) { return (a.data + a.hora_inicio).localeCompare(b.data + b.hora_inicio); }

  /* ---------- interceptação ---------- */
  function resposta(obj, status) {
    return new Promise(function (resolve) {
      setTimeout(function () { resolve(new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json' } })); }, 200 + Math.random() * 250);
    });
  }
  var fetchOriginal = window.fetch;
  window.fetch = function (url, opt) {
    url = String(url);
    if (url.indexOf('demo:auth') === 0) {   // login simulado: qualquer e-mail e senha entram
      return resposta({ idToken: 'demo', refreshToken: 'demo', expiresIn: '86400', id_token: 'demo', refresh_token: 'demo', expires_in: '86400' });
    }
    if (url !== API_URL) return fetchOriginal.apply(this, arguments);
    var req = {};
    try { req = JSON.parse((opt && opt.body) || '{}'); } catch (e) { /* corpo inválido */ }
    var fn = ACOES[req.action], res;
    try {
      res = fn ? fn(req.payload || {}) : erro('NOT_AVAILABLE', INDISPONIVEL);
      if (!res || res.ok !== false) res = { ok: true, data: res === undefined ? null : res };
    } catch (e) {
      res = erro('INTERNAL', 'Erro na demonstração: ' + e.message);
    }
    return resposta(res);
  };
})();
