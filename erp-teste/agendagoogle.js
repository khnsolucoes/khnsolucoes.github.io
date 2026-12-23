/* agendagoogle.js — aviso na agenda quando algo não foi copiado para o Google Agenda. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  K.parte('agenda.topo', function () {
    if (!K.pode('agendagoogle', 'TUDO')) return null;
    var lugar = el('div'), copiar = K.gravador('agendagoogle.sincronizar');
    function mostrar(r) {
      lugar.replaceChildren();
      if (r.parada || r.erros) lugar.append(el('p', { class: 'recado alerta', style: 'margin-bottom:1rem' }, (r.parada ? 'Os atendimentos não estão sendo copiados' : r.erros === 1 ? '1 atendimento não foi copiado' : r.erros + ' atendimentos não foram copiados') + ' para o Google Agenda. ' + r.motivo + ' O sistema tenta de novo a cada 15 minutos. ',
        K.botao('Tentar agora', function (ev) { K.ocupar(ev.currentTarget, function () { return copiar({}).then(function (n) { mostrar(n); if (!n.erros && !n.parada) K.aviso('Google Agenda atualizado.'); }).catch(function (e) { K.aviso(e.message, true); }); }); })));
    }
    K.api('agendagoogle.situacao').then(mostrar).catch(function () { /* aviso opcional: a agenda funciona sem ele */ });
    return lugar;
  }, 'agendagoogle');
  K.modulo({ nome: 'agendagoogle', tabelas: { AGENDA_GOOGLE: 'Google Agenda' }, telas: [] });
})();
