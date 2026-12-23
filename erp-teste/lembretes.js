/* lembretes.js — mensagens prontas para a equipe enviar pelo WhatsApp. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  var TIPO = { VESPERA: 'Véspera', HOJE: 'Hoje' };
  function link(whatsapp, mensagem, texto) { return el('a', { class: 'botao principal', href: 'https://wa.me/' + whatsapp + '?text=' + encodeURIComponent(mensagem), target: '_blank', rel: 'noopener' }, texto || 'Abrir no WhatsApp'); }
  function previa(m) { return el('blockquote', { class: 'mensagem' }, m); }

  K.parte('agenda.detalhes', function (a) {
    var agora = new Date().toLocaleString('sv-SE', { timeZone: window.MARCA.fuso }).slice(0, 16);
    if (a.situacao !== 'CONFIRMADO' || !a.clienteWhatsapp || a.data + ' ' + a.horaInicio <= agora) return null;
    return el('div', { class: 'acoes', style: 'justify-content:flex-start' }, K.botao('Enviar confirmação', function (ev) {
      K.ocupar(ev.currentTarget, function () {
        return K.api('lembretes.confirmacao', { id: a.id }).then(function (r) { K.janela('Confirmação para ' + a.clienteNome, [previa(r.mensagem), el('div', { class: 'acoes' }, link(r.whatsapp, r.mensagem))]); }).catch(function (e) { K.aviso(e.message, true); });
      });
    }));
  }, 'lembretes');

  function tela(area) {
    var visita = area.dataset.visita, pendentes = el('section', { class: 'pilha', 'data-visita': visita }), feitos = el('section', { class: 'pilha', style: 'margin-top:2.5rem' });
    area.append(K.topo('Lembretes', 'O sistema prepara a mensagem na hora certa. Você envia pelo WhatsApp e registra o envio aqui.'), pendentes, feitos);
    function abrir(l) {
      var registrar = K.gravador('lembretes.registrar');
      function feito(situacao, texto) { return function (ev) { K.ocupar(ev.currentTarget, function () { return registrar({ id: l.id, tipo: l.tipo, situacao: situacao }).then(function () { j.fechar(); K.aviso(texto); ver(); }).catch(function (e) { K.aviso(e.message, true); }); }); }; }
      var j = K.janela('Lembrete para ' + l.clienteNome, [el('p', { class: 'vago' }, l.servicoNome + ', ' + data(l.data) + ' às ' + l.horaInicio + '.'), previa(l.mensagem), el('div', { class: 'acoes', style: 'justify-content:flex-start' }, link(l.whatsapp, l.mensagem)),
        el('p', { class: 'vago' }, 'Depois de enviar, volte aqui e registre:'), el('div', { class: 'acoes' }, K.botao('Não vou enviar', feito('DISPENSADO', 'Lembrete dispensado.')), K.botao('Já enviei', feito('ENVIADO', 'Envio registrado.')))]);
    }
    function ver() {
      pendentes.replaceChildren(el('h2', {}, 'Para enviar agora')); feitos.replaceChildren();
      K.carregar(pendentes, function () { return K.api('lembretes.listar'); }, function (r) {
        feitos.replaceChildren(el('h2', {}, 'Últimos registros'), K.lista({ itens: r.feitos, nome: ['registro', 'registros'], vazio: { titulo: 'Nada registrado ainda', texto: 'Os lembretes enviados ou dispensados ficam aqui.' }, colunas: [
          { rotulo: 'Cliente', valor: function (l) { return l.clienteNome; } }, { rotulo: 'Atendimento', valor: function (l) { return l.atendimento; } }, { rotulo: 'Lembrete', valor: function (l) { return TIPO[l.tipo]; } }, { rotulo: 'Registrado em', valor: function (l) { return K.formato.dataHora(l.criadoEm); } },
          { rotulo: 'Situação', valor: function (l) { return el('span', { class: 'etiqueta ' + (l.situacao === 'ENVIADO' ? 'certo' : '') }, l.situacao === 'ENVIADO' ? 'Enviado' : 'Dispensado'); } }] }));
        return K.lista({ itens: r.pendentes, nome: ['lembrete', 'lembretes'], aoAbrir: abrir, vazio: { titulo: 'Nenhum lembrete para enviar', texto: 'Aparecem aqui os atendimentos de quem autorizou receber mensagens.' }, colunas: [
          { rotulo: 'Cliente', valor: function (l) { return l.clienteNome; } }, { rotulo: 'Horário', valor: function (l) { return data(l.data) + ' às ' + l.horaInicio; } }, { rotulo: 'Serviço', valor: function (l) { return l.servicoNome; } }, { rotulo: 'Lembrete', valor: function (l) { return TIPO[l.tipo]; } }] });
      });
    }
    ver();
  }
  K.modulo({ nome: 'lembretes', tabelas: { LEMBRETES: 'Lembretes' }, telas: [{ rota: 'lembretes', grupo: 'Atendimento', titulo: 'Lembretes', icone: 'mensagem', mostrar: tela }] });
})();
