/* visitas.js — o dia de quem cuida: rota, chegada, tarefas, fotos e saída. Funciona sem internet depois de aberta. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, fila = K.fila('campo'), locais = {};
  var SIT = { MARCADA: ['A fazer', ''], EM_ANDAMENTO: ['Em andamento', 'alerta'], FEITA: ['Feita', 'certo'], CANCELADA: ['Cancelada', ''] };
  function etiqueta(v) { return K.etiqueta(SIT[v.situacao][0], SIT[v.situacao][1]); }
  function pode() { return K.pode('visitas', 'EDITAR'); }
  function hora(iso) { return (iso || '').slice(11, 16); }
  function nomes(l) { var n = l.map(function (a) { return a.nome; }); return n.length > 1 ? n.slice(0, -1).join(', ') + ' e ' + n[n.length - 1] : n[0] || ''; }
  function mapa(destino) { return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destino); }
  function externo(texto, href, classe) { return el('a', { class: 'botao ' + (classe || ''), href: href, target: '_blank', rel: 'noopener' }, texto); }
  function diaDaSemana(iso) { return new Date(iso + 'T12:00:00Z').toLocaleDateString('pt-BR', { weekday: 'long', timeZone: 'UTC' }); }
  function somar(iso, n) { return new Date(Date.parse(iso) + n * 864e5).toISOString().slice(0, 10); }

  /** O que está na fila muda o que a tela mostra: chegada e saída valem na hora em que a pessoa tocou. */
  function comFila(v) {
    fila.itens().forEach(function (x) {
      if (x.dados.id !== v.id) return;
      if (x.rota === 'visitas.chegada' && v.situacao === 'MARCADA') { v.situacao = 'EM_ANDAMENTO'; v.chegada = x.dados.quando; v.semServidor = true; }
      if (x.rota === 'visitas.relatar') v.relato = x.dados.relato;
      if (x.rota === 'visitas.foto') { locais[x.dados.ref] = 'data:image/jpeg;base64,' + x.dados.base64; if (!(v.fotos || []).some(function (f) { return f.ref === x.dados.ref; })) v.fotos = (v.fotos || []).concat({ ref: x.dados.ref }); }
      if (x.rota === 'visitas.saida' && v.situacao === 'EM_ANDAMENTO') { v.situacao = 'FEITA'; v.saida = x.dados.quando; v.relato = x.dados.relato; v.semServidor = true; }
    });
    return v;
  }

  /**
   * Ficha de uma visita ou de um dia de hospedagem, na própria tela. op: { voltar() }.
   */
  function abrir(area, id, op) {
    var visita = area.dataset.visita, n = 0, lugar = el('div', { tabindex: '-1' }); area.replaceChildren(lugar); scrollTo(0, 0); buscar();
    function buscar(pronta) { lugar.replaceChildren(); lugar.dataset.visita = visita + 'v' + (++n); K.carregar(lugar, function () { return pronta ? Promise.resolve(pronta) : K.api('visitas.obter', { id: id }); }, function (v) { return montar(comFila(v)); }); lugar.focus({ preventScroll: true }); }
    function aqui() { return area.contains(lugar) && lugar.isConnected; }
    function montar(v) {
      var hosp = v.tipo === 'HOSPEDAGEM', andando = v.situacao === 'EM_ANDAMENTO', edita = pode(), ck = v.checklist && andando && edita && K.checklist ? K.checklist.preencher(v.checklist) : null;
      var acoes = el('div', { class: 'acoes' }), relato, fotos = (v.fotos || []).slice(), lugarFotos = el('div');
      function chegar() { fila.por('visitas.chegada', { id: v.id, quando: K.momento() }, { aoEnviar: function (r) { if (aqui()) buscar(r); } }); var x = comFila(Object.assign({}, v)); buscar(x); }
      function pintar() { lugarFotos.replaceChildren(fotos.length ? K.fotos(fotos.map(function (f) { return { id: f.id, ref: f.ref, local: locais[f.ref] }; }), { imagem: function (i) { return K.api('visitas.imagem', { id: i }); }, auto: v.situacao === 'FEITA', tirar: andando && edita ? function (ref) { fotos = fotos.filter(function (f) { return f.ref !== ref; }); fila.por('visitas.fotoTirar', { id: v.id, ref: ref }); pintar(); } : null }) : ''); }
      function guardarRelato() { fila.por('visitas.relatar', { id: v.id, relato: relato.value.trim() }, { junta: 'relato|' + v.id }); }
      function terminar() {
        if (ck && ck.mostrarFalta()) return;
        fila.por('visitas.saida', { id: v.id, quando: K.momento(), relato: relato.value.trim() }, { aoEnviar: function (r) { if (aqui()) buscar(r); K.aviso(hosp ? 'Registro do dia fechado.' : 'Visita encerrada.'); } });
        fila.enviar().then(function () { if (fila.pendentes().faltam && aqui()) { buscar(Object.assign({}, v)); K.aviso('Guardado no aparelho. Vai sozinho quando houver internet.'); } });
      }
      pintar();
      if (edita && v.situacao === 'MARCADA' && v.data <= K.hoje()) acoes.append(K.botao(hosp ? 'Começar o registro do dia' : 'Cheguei', chegar, 'principal'));
      if (andando) {
        relato = el('textarea', { class: 'entrada', id: 'relato-' + v.id, maxlength: 1500, rows: 4, onchange: guardarRelato, disabled: !edita }); relato.value = v.relato || '';
        if (edita) acoes.append(K.botao(hosp ? 'Fechar o dia' : 'Terminei', terminar, 'principal'));
      }
      if (v.situacao === 'FEITA' && !v.semServidor && v.link) {
        var link = K.linkPublico(v.link), texto = v.mensagem.replace('{link}', link);
        acoes.append(K.botao('Ver como o tutor', function () { K.verPublico(v.link); })); acoes.append(K.botao('Copiar mensagem', function () { K.copiar(texto); })); if (v.whatsapp) acoes.append(externo('Avisar o tutor', K.whatsapp(v.whatsapp, texto), 'principal'));
      }
      function quadro(t, filhos) { return el('section', { class: 'quadro ck-secao' }, t ? el('h2', {}, t) : null, filhos); }
      return el('div', { class: 'pilha ck-tela' }, el('div', {}, K.botao('Voltar', op.voltar, 'liso'), K.topo(nomes(v.animais), v.clienteNome + ', ' + data(v.data) + (hosp ? ', ' + v.espacoNome : ' às ' + v.hora), etiqueta(v))), K.faixaFila(fila), v.situacao === 'MARCADA' && acoes.firstChild ? acoes : null,
        quadro('', [K.fichas([[hosp ? '' : 'Endereço', hosp ? '' : v.endereco], ['Duração', hosp || !v.duracaoMin ? '' : v.duracaoMin + ' minutos'], ['Cuidador', v.equipeNome], ['Chave', v.chave === 'RECEBIDA' ? 'Está com a gente' : v.chave === 'DEVOLVIDA' ? 'Já devolvida' : ''], ['Acesso à casa', hosp ? '' : v.acesso], ['Observações', v.observacoes], [hosp ? 'Início' : 'Chegada', hora(v.chegada)], [hosp ? 'Fim' : 'Saída', hora(v.saida)], ['Motivo', v.motivo]]),
          el('div', { class: 'acoes', style: 'justify-content:flex-start' }, !hosp && v.mapa ? externo('Abrir no mapa', mapa(v.mapa)) : null, v.whatsapp ? externo('WhatsApp do tutor', K.whatsapp(v.whatsapp)) : null)]),
        v.fichas.map(function (a) { var x = K.animal.rotina(a); return el('details', { class: 'quadro ck-secao ficha-animal', open: v.situacao !== 'FEITA' && v.fichas.length === 1 }, el('summary', {}, K.animal.retrato(a), el('span', {}, el('strong', {}, a.nome), el('small', {}, K.animal.descricao(a)), (a.remediosHoje || []).length ? el('small', { class: 'cuidado' }, 'Remédio: ' + a.remediosHoje.map(function (r) { return r.nome + ', ' + r.horarios; }).join('; ')) : null, a.saude ? el('small', { class: 'cuidado' }, 'Tem observação de saúde') : null)), x.children.length ? x : el('p', { class: 'vago' }, 'Ficha sem orientações. Complete em Animais.')); }),
        andando && v.semServidor && K.ativo('checklist') ? el('p', { class: 'recado neutro' }, 'A lista de tarefas aparece assim que a chegada for enviada.') : null, ck ? ck.elemento : v.checklist && K.checklist ? K.checklist.mostrar(v.checklist) : null,
        andando ? quadro('Para o tutor', [el('div', { class: 'campo' }, el('label', { for: 'relato-' + v.id }, 'Como foi'), relato), lugarFotos, edita ? el('div', {}, K.botaoFoto('Tirar foto', function (u) { if (fotos.length >= 10) return K.aviso('Até 10 fotos por visita.', true); var ref = crypto.randomUUID ? crypto.randomUUID() : 'v' + Date.now() + Math.random().toString(36).slice(2, 8); locais[ref] = u; fotos.push({ ref: ref }); fila.por('visitas.foto', { id: v.id, ref: ref, base64: u.slice(u.indexOf(',') + 1) }); pintar(); })) : null]) : v.situacao === 'FEITA' && (v.relato || fotos.length) ? quadro('Para o tutor', [v.relato ? el('p', { class: 'texto-livre' }, v.relato) : null, lugarFotos]) : null, v.situacao === 'MARCADA' ? null : acoes);
    }
  }
  K.visita = { abrir: abrir, etiqueta: etiqueta, nomes: nomes, SIT: SIT };

  function tela(area) {
    var dia = K.hoje(), quem = '', visita = area.dataset.visita, n = 0; lista();
    function lista() {
      var campo = el('input', { type: 'date', class: 'entrada', id: 'vis-dia', value: dia, onchange: function () { if (campo.value) { dia = campo.value; ver(); } } }), titulo = el('h2', { class: 'dia-nome', role: 'status' }), lugar = el('div'), filtro = el('div');
      function ir(x) { dia = x; campo.value = x; ver(); }
      area.dataset.visita = visita; area.replaceChildren(K.topo('Visitas'), K.faixaFila(fila), el('div', { class: 'periodo dia-barra' }, el('div', {}, el('label', { for: 'vis-dia' }, 'Dia'), campo), el('div', { class: 'acoes periodo-atalhos' }, K.botao('Anterior', function () { ir(somar(dia, -1)); }), K.botao('Hoje', function () { ir(K.hoje()); }), K.botao('Próximo', function () { ir(somar(dia, 1)); })), filtro), titulo, lugar); ver();
      function ver() {
        titulo.textContent = (dia === K.hoje() ? 'Hoje, ' : '') + diaDaSemana(dia); lugar.replaceChildren(); lugar.dataset.visita = visita + 'd' + (++n);
        K.carregar(lugar, function () { return K.api('visitas.dia', { data: dia, equipeId: quem }); }, function (r) {
          if (r.equipe.length && !filtro.firstChild) { var s = el('select', { class: 'entrada', id: 'vis-quem', onchange: function () { quem = s.value; ver(); } }, el('option', { value: '' }, 'Todos'), r.equipe.map(function (e) { return el('option', { value: e.id }, e.nome); })); s.value = quem; filtro.append(el('label', { for: 'vis-quem' }, 'Cuidador'), s); }
          if (r.semLigacao) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Seu usuário não está ligado à Equipe'), el('p', {}, 'Peça a quem administra para colocar na sua ficha, em Equipe, o mesmo e-mail que você usa para entrar.'));
          if (!r.itens.length) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Nenhuma visita neste dia'), el('p', {}, r.soMinhas ? 'Aparecem aqui as visitas marcadas para você.' : 'As visitas são criadas quando uma reserva é confirmada.'));
          var itens = r.itens.map(comFila), faltam = itens.filter(function (v) { return v.situacao === 'MARCADA' && v.mapa; });
          return el('div', { class: 'pilha' }, faltam.length > 1 ? el('div', {}, externo('Ver a rota no mapa', 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(faltam[faltam.length - 1].mapa) + '&waypoints=' + encodeURIComponent(faltam.slice(0, -1).slice(0, 9).map(function (v) { return v.mapa; }).join('|')))) : null, el('ol', { class: 'visitas-dia' }, itens.map(function (v) {
            return el('li', { class: 'quadro visita ' + v.situacao.toLowerCase() }, el('div', { class: 'visita-hora' }, el('strong', {}, v.hora), el('small', {}, v.duracaoMin + ' min')), el('div', { class: 'visita-corpo' }, el('button', { type: 'button', class: 'abrir', onclick: function () { abrir(area, v.id, { voltar: lista }); } }, nomes(v.animais)), el('p', { class: 'vago' }, v.clienteNome + (v.equipeNome ? ', com ' + v.equipeNome : '')), v.endereco ? el('p', {}, v.endereco) : null, v.motivo ? el('p', { class: 'vago' }, v.motivo) : null),
              el('div', { class: 'visita-lado' }, etiqueta(v), v.chegada ? el('small', { class: 'vago' }, hora(v.chegada) + (v.saida ? ' a ' + hora(v.saida) : '')) : null), v.situacao === 'MARCADA' && v.mapa ? externo('Mapa', mapa(v.mapa), 'liso') : null);
          })));
        });
      }
    }
  }
  K.modulo({ nome: 'visitas', tabelas: { VISITAS: 'Visitas', RESERVAS: 'Reservas' }, acoes: { CHEGAR: 'Chegou', SAIR: 'Saiu', RELATAR: 'Relatou', ENTRAR: 'Deu entrada', CHAVE: 'Mudou a chave', ENCERRAR: 'Encerrou' }, telas: [{ rota: 'visitas', grupo: 'Atendimento', titulo: 'Visitas', icone: 'mapa', mostrar: tela }] });
})();
