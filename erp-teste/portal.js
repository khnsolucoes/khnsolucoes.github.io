/* portal.js — agendamento pelo cliente: serviço, dia e horário, dados e confirmação. Sem cadastro nem senha. */
(function () {
  'use strict';
  var K = KHN, A = K.agenda, el = K.el, M = window.MARCA;
  var catalogo, dias, reservar, S, corpo;
  function limpar() { S = { equipeId: '', servico: null, opcao: null, data: '', hora: '', cliente: {}, resultado: null }; dias = null; var gravar = K.gravador('agenda.publico.reservar'); reservar = function (d) { return gravar(d).then(function (r) { return r.concluir ? A.concluir(r) : r; }); }; }

  function dinheiro(v) { return v ? K.formato.dinheiro(v).replace(/,00$/, '') : 'Valor a combinar'; }
  function whatsapp(texto) { return M.contatos.whatsapp ? 'https://wa.me/' + M.contatos.whatsapp + (texto ? '?text=' + encodeURIComponent(texto) : '') : ''; }
  function externo(texto, href, classe) { return href ? el('a', { class: classe || 'link', href: href, target: '_blank', rel: 'noopener' }, texto) : null; }
  function resumo() { return S.servico.nome + ', ' + A.duracao(S.opcao.duracaoMin) + ', ' + dinheiro(S.opcao.preco); }

  /* O endereço guarda a etapa, para o botão Voltar do celular funcionar. */
  function ir(etapa) { if (K.endereco() === '#' + etapa) desenhar(); else K.mudarEndereco(etapa); }
  function etapaAtual() {
    var h = K.endereco().slice(1);
    if (h === 'pronto' && S.resultado) return 'pronto';
    if (S.resultado) limpar(); // voltou depois de confirmar: começa outra reserva
    if (h === 'dados' && S.hora) return h;
    if ((h === 'horario' || h === 'dados') && S.opcao) return 'horario';
    return '';
  }
  function desenhar() {
    if (K.paginaAtual() !== 'portal' || !catalogo) return;
    var e = etapaAtual();
    corpo.replaceChildren({ '': inicio, horario: horario, dados: dados, pronto: pronto }[e]());
    document.title = ({ horario: 'Dia e horário', dados: 'Seus dados', pronto: 'Horário reservado' }[e] || 'Agendar') + ' | ' + M.nome;
    scrollTo(0, 0); corpo.focus({ preventScroll: true });
  }

  function inicio() {
    var c = catalogo.configuracoes, mapa = M.contatos.endereco && 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(M.nome + ', ' + M.contatos.endereco);
    return el('div', { class: 'inicio' },
      el('section', { class: 'apresentacao' }, el('h1', {}, M.slogan || M.nome),
        c['agenda.avisoHorarios'] ? el('p', {}, c['agenda.avisoHorarios']) : null,
        M.contatos.endereco ? el('address', {}, M.contatos.endereco, el('br'), externo('Como chegar', mapa)) : null,
        externo('Falar no WhatsApp', whatsapp(), 'botao')),
      el('section', { class: 'servicos', 'aria-label': 'Serviços' }, catalogo.servicos.length ? catalogo.servicos.map(function (s) {
        return el('article', { class: 'servico' }, el('h2', {}, s.nome), s.descricao ? el('p', {}, s.descricao) : null,
          s.proximo ? el('div', { class: 'duracoes', role: 'group', 'aria-label': 'Durações de ' + s.nome }, s.opcoes.map(function (o) {
            return el('button', { type: 'button', onclick: function () { S.servico = s; S.equipeId = ''; S.opcao = o; S.data = S.hora = ''; dias = null; ir('horario'); } }, A.duracao(o.duracaoMin), el('span', {}, dinheiro(o.preco)));
          })) : null,
          el('p', { class: 'proximo' }, s.proximo ? 'Próximo horário: ' + A.extenso(s.proximo.data, { weekday: 'long', day: '2-digit', month: '2-digit' }) + ' às ' + s.proximo.hora : 'Sem horários livres no momento.'));
      }) : el('p', { class: 'estado' }, 'Nenhum serviço disponível para agendamento no momento.')), K.partes('portal.inicio', catalogo));
  }

  function voltar(texto, etapa) { return el('button', { type: 'button', class: 'botao liso voltar', onclick: function () { ir(etapa); } }, K.icone('voltar'), texto); }

  function horario() {
    var aviso = S.aviso; S.aviso = '';
    var continuar = K.botao('Escolha um horário', function () { if (S.hora) ir('dados'); }, 'principal');
    function marcar() { continuar.textContent = S.hora ? 'Continuar com ' + A.extenso(S.data, { day: '2-digit', month: '2-digit' }) + ' às ' + S.hora : 'Escolha um horário'; continuar.disabled = !S.hora; }
    S.hora = ''; marcar();
    var area = el('div', { 'data-visita': String(Date.now()) }), barra = el('div', { class: 'continuar', hidden: true }, continuar);
    var pros = S.servico.profissionais || [], quem = pros.length > 1 ? el('select', { class: 'entrada', id: 'quem', onchange: function () { S.equipeId = quem.value; dias = null; S.data = ''; desenhar(); var n = document.getElementById('quem'); if (n) n.focus(); } }, el('option', { value: '' }, 'Tanto faz'), pros.map(function (p) { return el('option', { value: p.id }, p.nome); })) : null;
    if (quem) quem.value = S.equipeId;
    K.carregar(area, function () {
      return dias ? Promise.resolve(dias) : K.api('agenda.publico.horarios', { servicoId: S.servico.id, duracaoMin: S.opcao.duracaoMin, equipeId: S.equipeId });
    }, function (r) {
      dias = r; barra.hidden = !r.some(function (d) { return d.horas.length; });
      return A.escolher(r, function (d, h) { S.data = d; S.hora = h; marcar(); }, { data: S.data });
    });
    return el('section', { class: 'etapa larga' }, voltar('Trocar o serviço', ''), el('header', {}, el('h1', {}, 'Escolha o dia e o horário'), el('p', {}, resumo())),
      aviso ? el('p', { class: 'recado alerta', role: 'alert' }, aviso) : null, quem ? el('div', { class: 'campo quem' }, el('label', { for: 'quem' }, 'Com quem'), quem) : null, area, barra);
  }

  function dados() {
    var robo = el('input', { class: 'armadilha', name: 'site', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });
    var f = K.formulario([
      { nome: 'nome', rotulo: 'Nome completo', obrigatorio: true, limite: 120 },
      { nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'telefone', obrigatorio: true, ajuda: 'Com DDD. É por ele que falamos sobre o seu horário.' },
      { nome: 'aceitaMensagens', rotulo: 'Quero receber lembretes pelo WhatsApp', tipo: 'booleano' }
    ], { valores: S.cliente, acao: 'Confirmar agendamento', enviar: function (d) {
      S.cliente = d;
      return reservar({ servicoId: S.servico.id, duracaoMin: S.opcao.duracaoMin, data: S.data, hora: S.hora, equipeId: S.equipeId, site: robo.value, cliente: d }).then(function (r) {
        S.resultado = r; catalogo.vencido = true; ir('pronto');
      }).catch(function (e) {
        if (e.codigo !== 'CONFLITO' || /processado/.test(e.message)) {
          if (/^Nome: /.test(e.message)) e.message = e.message.replace('Nome: ', 'Nome completo: ');
          throw e;
        }
        dias = null; S.aviso = e.message; ir('horario');
      });
    } });
    f.campo('nome').autocomplete = 'name'; f.campo('whatsapp').autocomplete = 'tel-national'; f.append(robo);
    return el('section', { class: 'etapa' }, voltar('Trocar o horário', 'horario'), el('header', {}, el('h1', {}, 'Seus dados'), el('p', {}, resumo()), el('p', {}, A.longa(S.data) + ' às ' + S.hora)), f,
      el('p', { class: 'ajuda' }, 'Usamos os seus dados só para o agendamento e o contato sobre ele. ', K.linkPrivacidade()));
  }

  function pronto() {
    var r = S.resultado, limpa = function (d, h) { return d.replace(/-/g, '') + 'T' + h.replace(':', '') + '00'; };
    var agenda = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(r.servicoNome + ', ' + M.nome) + '&dates=' + limpa(r.data, r.horaInicio) + '/' + limpa(r.data, r.horaFim) +
      '&ctz=' + encodeURIComponent(M.fuso) + '&details=' + encodeURIComponent('Protocolo ' + r.protocolo) + '&location=' + encodeURIComponent(M.contatos.endereco || '');
    return el('section', { class: 'etapa' }, el('header', {}, el('h1', {}, 'Horário reservado'), el('p', {}, r.clienteNome + ', esperamos você.')),
      el('div', { class: 'protocolo' }, 'Protocolo', el('strong', {}, r.protocolo)),
      el('dl', { class: 'fichas' }, [['Quando', A.longa(r.data) + ', das ' + r.horaInicio + ' às ' + r.horaFim], ['Serviço', r.servicoNome + ' (' + A.duracao(r.duracaoMin) + ')'], ['Com', r.profissional], ['Valor', dinheiro(r.valor)],
        ['Endereço', M.contatos.endereco], ['Lembretes', r.aceitaMensagens ? 'Pelo WhatsApp' : 'Não enviar']].filter(function (x) { return x[1]; }).map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
      catalogo.configuracoes['agenda.politica'] ? el('p', {}, catalogo.configuracoes['agenda.politica']) : null,
      el('div', { class: 'acoes', style: 'justify-content:flex-start' }, externo('Salvar na minha agenda', agenda, 'botao principal'), externo('Falar no WhatsApp', whatsapp('Olá! Fiz o agendamento ' + r.protocolo + '.'), 'botao'),
        K.botao('Agendar outro horário', function () { limpar(); K.mudarEndereco('', true); abrir(); }, 'liso')));
  }

  function abrir() {
    limpar();
    var app = document.getElementById('app'); app.className = 'portal';
    corpo = el('main', { class: 'portal-corpo', id: 'conteudo', tabindex: '-1' });
    app.replaceChildren.apply(app, [K.faixaDemo(), el('header', { class: 'portal-topo' }, K.marca()), corpo,
      el('footer', { class: 'portal-rodape' }, M.nome + (M.contatos.email ? ', ' + M.contatos.email : '') + '. ', K.linkPrivacidade())].filter(Boolean));
    corpo.dataset.visita = 'inicio'; catalogo = null;
    K.carregar(corpo, function () { return K.api('agenda.publico.catalogo').catch(function (e) { if (e.codigo === 'NAO_ENCONTRADO') K.irPainel(); throw e; }); /* agenda não ativada: só existe o painel */ }, function (r) { catalogo = r; setTimeout(desenhar); return el('span'); });
  }
  addEventListener('hashchange', function () {
    if (K.paginaAtual() !== 'portal') return;
    if (catalogo && catalogo.vencido && !/^#(pronto|horario|dados)$/.test(K.endereco())) return abrir(); // depois de reservar, busca os horários de novo
    desenhar();
  });
  K.portal(abrir, 'agenda');
})();
