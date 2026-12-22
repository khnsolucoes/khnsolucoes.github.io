/* KHN Soluções — demonstração do KHN Agenda.
 * Servidor simulado no próprio navegador, com dados fictícios.
 * Nada é enviado a lugar nenhum; ao recarregar a página, tudo volta ao início. */
(function () {
  'use strict';
  var API_URL = 'demo:agenda';
  window.APP_CONFIG = { apiUrl: API_URL };

  var CONFIG = {
    nome_profissional: 'Studio Exemplo',
    titulo_profissional: 'Massoterapia',
    slogan: 'Cuidado que transforma o seu dia.',
    apresentacao: 'Esta é uma demonstração do KHN Agenda com dados fictícios. Escolha um atendimento, uma data e um horário e veja como a cliente agenda sozinha.',
    aviso_atendimento: 'Demonstração · dados fictícios',
    aviso_horarios: 'Segunda a sexta, das 9h às 18h · sábado, das 9h às 13h.',
    frase_servicos: 'Escolha o cuidado ideal para você.',
    frase_pacotes: 'Mais bem-estar para o seu dia a dia.',
    endereco: 'Rua das Flores, 100 - Centro, Cidade Exemplo - RS',
    maps_url: '',
    whatsapp_estudio: '',
    instagram: 'studioexemplo.demo'
  };
  var SERVICOS = [
    { id: 'relax', nome: 'Massagem relaxante', icone: 'lotus', descricao: 'Movimentos suaves para aliviar o estresse e as tensões do dia.', opcoes: [{ id: 'relax30', duracao_min: 30, preco: 70 }, { id: 'relax60', duracao_min: 60, preco: 120 }] },
    { id: 'terap', nome: 'Massagem terapêutica', icone: 'corpo', descricao: 'Foco nas regiões com dor e contraturas musculares.', opcoes: [{ id: 'terap50', duracao_min: 50, preco: 110 }, { id: 'terap80', duracao_min: 80, preco: 160 }] },
    { id: 'dren', nome: 'Drenagem linfática', icone: 'gota', descricao: 'Ajuda a reduzir o inchaço e a retenção de líquidos.', opcoes: [{ id: 'dren60', duracao_min: 60, preco: 130 }] },
    { id: 'pedras', nome: 'Pedras quentes', icone: 'pedras', descricao: 'Calor das pedras somado à massagem para relaxar profundamente.', opcoes: [{ id: 'pedras60', duracao_min: 60, preco: 140 }] },
    { id: 'auri', nome: 'Auriculoterapia', icone: 'orelha', descricao: 'Estímulo de pontos da orelha para equilíbrio e bem-estar.', opcoes: [{ id: 'auri30', duracao_min: 30, preco: 60 }] }
  ];
  var PACOTES = [
    { nome: 'Pacote Relax', icone: 'lotus', descricao: '4 massagens relaxantes de 60 min', preco: 420 },
    { nome: 'Pacote Leveza', icone: 'gota', descricao: '8 sessões de drenagem linfática', preco: 960 },
    { nome: 'Pacote Equilíbrio', icone: 'orelha', descricao: '4 sessões de auriculoterapia + 1 massagem', preco: 340 }
  ];
  var POLITICA = 'Precisa remarcar? Avise com pelo menos 24 horas de antecedência.';

  function opcao(id) {
    for (var i = 0; i < SERVICOS.length; i++) for (var j = 0; j < SERVICOS[i].opcoes.length; j++)
      if (SERVICOS[i].opcoes[j].id === id) return { s: SERVICOS[i], o: SERVICOS[i].opcoes[j] };
    return null;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function min(hhmm) { var p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  function hhmm(m) { return pad(Math.floor(m / 60)) + ':' + pad(m % 60); }
  function expediente(data) {
    var wd = new Date(data + 'T12:00:00').getDay();
    if (wd === 0) return null;
    return wd === 6 ? [min('09:00'), min('13:00')] : [min('09:00'), min('18:00')];
  }

  // Agenda já ocupada (fictícia), para os horários parecerem reais
  var OCUPADOS = {};
  (function semear() {
    var base = new Date(); base.setHours(12, 0, 0, 0);
    for (var k = 0; k < 31; k++) {
      var d = new Date(base); d.setDate(base.getDate() + k);
      var data = iso(d), exp = expediente(data);
      if (!exp) continue;
      var lista = OCUPADOS[data] = [];
      var seed = (d.getDate() * 7 + d.getMonth() * 3) % 5;
      var marcados = [['09:00', 60], ['10:30', 50], ['14:00', 60], ['15:30', 30], ['16:30', 80]];
      for (var j = 0; j < marcados.length; j++) {
        if ((j + seed) % 3 === 0) continue;
        var ini = min(marcados[j][0]);
        if (ini + marcados[j][1] <= exp[1]) lista.push([ini, ini + marcados[j][1]]);
      }
      if (k === 0) lista.push([exp[0], exp[1]]); // hoje lotado
    }
  })();

  function livres(data, dur) {
    var exp = expediente(data);
    if (!exp) return [];
    var agora = new Date(), hoje = iso(agora), minAgora = agora.getHours() * 60 + agora.getMinutes() + 120;
    var oc = OCUPADOS[data] || [], out = [];
    for (var t = exp[0]; t + dur <= exp[1]; t += 30) {
      if (data === hoje && t < minAgora) continue;
      var choca = oc.some(function (b) { return t < b[1] && t + dur + 10 > b[0]; });
      if (!choca) out.push(hhmm(t));
    }
    return out;
  }

  var protocolos = {};
  function erro(code, message) { return { ok: false, error: { code: code, message: message } }; }

  var ACOES = {
    'public.info': function () { return { config: CONFIG, servicos: SERVICOS, pacotes: PACOTES }; },
    'public.days': function (p) {
      var x = opcao(p.opcao_id); if (!x) return erro('VALIDATION', 'Atendimento não encontrado.');
      var out = [], base = new Date(); base.setHours(12, 0, 0, 0);
      for (var k = 0; k < Math.min(+p.dias || 31, 60); k++) {
        var d = new Date(base); d.setDate(base.getDate() + k);
        var data = iso(d); out.push({ data: data, livres: livres(data, x.o.duracao_min).length });
      }
      return out;
    },
    'public.slots': function (p) {
      var x = opcao(p.opcao_id); if (!x) return erro('VALIDATION', 'Atendimento não encontrado.');
      return livres(p.data, x.o.duracao_min);
    },
    'public.book': function (p) {
      if (p.site) return erro('VALIDATION', 'Não foi possível agendar.');
      if (p.request_id && protocolos[p.request_id]) return protocolos[p.request_id];
      var x = opcao(p.opcao_id); if (!x) return erro('VALIDATION', 'Atendimento não encontrado.');
      var c = p.cliente || {};
      if (!c.nome || String(c.nome).trim().split(/\s+/).length < 2) return erro('VALIDATION', 'Informe seu nome completo.');
      if (String(c.whatsapp || '').replace(/\D/g, '').length !== 11) return erro('VALIDATION', 'Informe o WhatsApp com DDD (11 dígitos).');
      if (livres(p.data, x.o.duracao_min).indexOf(p.hora) < 0) return erro('CONFLICT', 'Esse horário acabou de ser ocupado. Escolha outro.');
      var ini = min(p.hora), fim = ini + x.o.duracao_min;
      (OCUPADOS[p.data] = OCUPADOS[p.data] || []).push([ini, fim]);
      var letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', cod = '';
      for (var i = 0; i < 5; i++) cod += letras.charAt(Math.floor(Math.random() * letras.length));
      var r = {
        protocolo: 'DEMO-' + cod, data: p.data, hora_inicio: p.hora, hora_fim: hhmm(fim),
        servico_nome: x.s.nome, duracao_min: x.o.duracao_min, cliente_nome: String(c.nome).trim(),
        valor: x.o.preco, pacote: false, endereco: CONFIG.endereco, aceita_lembretes: !!c.aceita_lembretes,
        politica_cancelamento: POLITICA, whatsapp_estudio: ''
      };
      if (p.request_id) protocolos[p.request_id] = r;
      return r;
    }
  };

  var fetchOriginal = window.fetch;
  window.fetch = function (url, opt) {
    if (url !== API_URL) return fetchOriginal.apply(this, arguments);
    var req = {};
    try { req = JSON.parse((opt && opt.body) || '{}'); } catch (e) { /* corpo inválido */ }
    var fn = ACOES[req.action], res;
    try {
      res = fn ? fn(req.payload || {}) : erro('NOT_AVAILABLE', 'Esta função não está disponível na demonstração.');
      if (!res || res.ok !== false) res = { ok: true, data: res };
    } catch (e) {
      res = erro('INTERNAL', 'Erro na demonstração: ' + e.message);
    }
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve(new Response(JSON.stringify(res), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }, 250 + Math.random() * 250);
    });
  };
})();
