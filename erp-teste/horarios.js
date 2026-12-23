/* horarios.js — datas por extenso e escolha de dia e horário, usados no portal e no painel. */
KHN.agenda = (function () {
  'use strict';
  var K = KHN, el = K.el;
  function utc(iso) { return new Date(iso + 'T12:00:00Z'); }
  function extenso(iso, op) { return utc(iso).toLocaleDateString('pt-BR', Object.assign({ timeZone: 'UTC' }, op)); }
  function somar(iso, n) { var d = utc(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function duracao(min) { var h = Math.floor(min / 60), m = min % 60; return (h ? h + ' h' : '') + (h && m ? ' ' : '') + (m ? m + ' min' : ''); }
  function longa(iso) { return extenso(iso, { weekday: 'long', day: 'numeric', month: 'long' }); }

  /**
   * dias: [{ data, horas, feriado }]. aoEscolher(data, hora) recebe hora vazia quando só o dia muda.
   * Começa no primeiro dia com horário (ou em op.data).
   */
  function escolher(dias, aoEscolher, op) {
    var porData = {}, livres = dias.filter(function (d) { porData[d.data] = d; return d.horas.length; });
    if (!livres.length) return el('p', { class: 'recado alerta' }, 'Não há horários livres no período.');
    var dia = op && op.data && porData[op.data] && porData[op.data].horas.length ? op.data : livres[0].data, hora = '';
    var mes = dia.slice(0, 7), primeiro = dias[0].data.slice(0, 7), ultimo = dias[dias.length - 1].data.slice(0, 7);
    var cal = el('div', { class: 'calendario' }), horas = el('div', { class: 'pilha', 'aria-live': 'polite' });

    function outroMes(n) { var d = utc(mes + '-01'); d.setUTCMonth(d.getUTCMonth() + n); mes = d.toISOString().slice(0, 7); desenharMes(); }
    function desenharMes() {
      var antes = K.botaoIcone('voltar', 'Mês anterior', function () { outroMes(-1); }), depois = K.botaoIcone('avancar', 'Próximo mês', function () { outroMes(1); });
      antes.disabled = mes <= primeiro; depois.disabled = mes >= ultimo;
      antes.style.visibility = antes.disabled ? 'hidden' : ''; depois.style.visibility = depois.disabled ? 'hidden' : '';
      var grade = el('div', { class: 'dias' }, ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'].map(function (x) { return el('span', { 'aria-hidden': 'true' }, x); }));
      for (var d = mes + '-01', i = 0; d.slice(0, 7) === mes; d = somar(d, 1), i++) {
        var info = porData[d], n = info ? info.horas.length : 0;
        var b = el('button', { type: 'button', 'data-dia': d, disabled: !n, 'aria-pressed': n ? String(d === dia) : null, onclick: trocarDia,
          'aria-label': longa(d) + (n ? ', ' + n + (n === 1 ? ' horário livre' : ' horários livres') : info && info.feriado ? ', feriado: ' + info.feriado : ', sem horários') }, String(+d.slice(8)));
        if (info && info.feriado) b.title = info.feriado;
        if (!i) b.style.gridColumnStart = utc(d).getUTCDay() + 1;
        grade.append(b);
      }
      cal.replaceChildren(el('div', { class: 'mes' }, antes, el('strong', { 'aria-live': 'polite' }, extenso(mes + '-01', { month: 'long', year: 'numeric' })), depois), grade);
    }
    function trocarDia(ev) {
      dia = ev.currentTarget.dataset.dia; hora = '';
      cal.querySelectorAll('[aria-pressed]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.dia === dia)); });
      desenharHoras(); aoEscolher(dia, '');
      var r = horas.getBoundingClientRect(); // no celular os horários ficam abaixo do calendário
      if (r.top > innerHeight * .6) horas.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    }
    function desenharHoras() {
      var turnos = [['Manhã', '00:00', '12:00'], ['Tarde', '12:00', '18:00'], ['Noite', '18:00', '24:00']];
      horas.replaceChildren.apply(horas, [el('h2', {}, longa(dia).replace(/^./, function (c) { return c.toUpperCase(); }))].concat(turnos.map(function (t) {
        var hs = porData[dia].horas.filter(function (h) { return h >= t[1] && h < t[2]; });
        return hs.length ? el('div', { class: 'turno' }, el('h3', {}, t[0]), el('div', { class: 'horas' }, hs.map(function (h) {
          return el('button', { type: 'button', 'aria-pressed': 'false', onclick: function (ev) {
            hora = h; horas.querySelectorAll('[aria-pressed]').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); });
            aoEscolher(dia, hora);
          } }, h);
        }))) : null;
      }).filter(Boolean)));
    }
    desenharMes(); desenharHoras();
    return el('div', { class: 'pilha escolha' }, cal, horas);
  }
  /** Copia para o Google Agenda etc. sem segurar a tela. Aceita um atendimento ou uma lista. Falha aqui é refeita pelo servidor. */
  function concluir(a) { K.api('agenda.publico.concluir', Array.isArray(a) ? { protocolos: a.map(function (x) { return x.protocolo; }) } : { protocolo: a.protocolo }).catch(function () { /* a rotina refaz */ }); return a; }
  return { concluir: concluir, escolher: escolher, extenso: extenso, longa: longa, somar: somar, duracao: duracao };
})();
