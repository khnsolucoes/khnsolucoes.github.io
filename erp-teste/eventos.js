/* eventos.js — eventos, lista de presença e ata. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function tela(area) {
    var pode = K.pode('eventos', 'EDITAR');
    area.append(K.topo('Eventos', '', pode ? K.botao('Novo evento', function () { formulario(); }, 'principal') : null));
    var atualizar = K.carregar(area, function () { return K.api('eventos.listar'); }, function (r) {
      var hoje = K.hoje();
      return K.lista({ itens: r, nome: ['evento', 'eventos'], buscar: true, aoAbrir: function (e) { abrir(e.id); }, vazio: { titulo: 'Nenhum evento', texto: 'Reuniões, assembleias, cursos: com lista de presença e ata.', acao: pode ? { texto: 'Novo evento', fn: function () { formulario(); } } : null }, colunas: [{ rotulo: 'Evento', valor: function (e) { return e.titulo; } }, { rotulo: 'Data', curto: true, valor: function (e) { return data(e.data) + (e.hora ? ' ' + e.hora : ''); } }, { rotulo: 'Local', valor: function (e) { return e.local; } }, { rotulo: 'Presentes', numero: true, valor: function (e) { return e.inscritos ? e.presentes + ' de ' + e.inscritos : ''; } }, { rotulo: 'Situação', valor: function (e) { return e.situacao === 'CANCELADO' ? K.etiqueta('Cancelado', 'erro') : e.data === hoje ? K.etiqueta('Hoje', 'alerta') : e.data > hoje ? K.etiqueta('Marcado') : ''; } }] });
    });
    function formulario(e, feito) {
      K.editar({ titulo: e ? 'Alterar evento' : 'Novo evento', rota: 'eventos.salvar', acao: 'Salvar evento', feito: 'Evento salvo.', valores: e ? Object.assign({}, e, { vagas: e.vagas || '' }) : { data: K.hoje() }, aoSalvar: function (n) { atualizar(); if (feito) feito(n); else abrir(n.id); }, preparar: function (d) { if (e) d.id = e.id; return d; }, campos: [{ nome: 'titulo', rotulo: 'Título', obrigatorio: true, limite: 160 }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'hora', rotulo: 'Hora', tipo: 'hora', meia: true }, { nome: 'local', rotulo: 'Local', limite: 160 }, { nome: 'vagas', rotulo: 'Vagas', tipo: 'inteiro', ajuda: 'Em branco: sem limite.' }, { nome: 'descricao', rotulo: 'Descrição', tipo: 'area', limite: 2000 }] });
    }
    function abrir(id) {
      K.detalhe('Evento', function () { return K.api('eventos.obter', { id: id }); }, function (e, j) {
        var ativo = e.situacao !== 'CANCELADO', b = []; function mudou(texto) { return function (n) { j.mostrar(n); atualizar(); if (texto) K.aviso(texto); }; }
        function pdf(assinar) { return function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('eventos.pdf', { id: e.id, assinar: assinar }).then(K.baixar).catch(function (x) { K.aviso(x.message, true); }); }); }; }
        if (pode && ativo) b.push(K.botao('Alterar', function () { formulario(e, mudou()); }), K.botao(e.ata ? 'Alterar a ata' : 'Escrever a ata', function () { K.editar({ titulo: 'Ata', larga: true, rota: 'eventos.ata', acao: 'Salvar a ata', feito: 'Ata salva.', valores: e, aoSalvar: mudou(), preparar: function (d) { d.id = e.id; return d; }, campos: [{ nome: 'ata', rotulo: 'Texto', tipo: 'area', limite: 20000, ajuda: 'A lista de presentes entra sozinha no fim do PDF.' }] }); }));
        if (e.ata) b.push(K.botao('Baixar a ata', pdf(false))); if (e.pessoas.length) b.push(K.botao('Lista para assinar', pdf(true)));
        if (pode && ativo) b.push(K.botao('Cancelar evento', function () { K.pedirMotivo({ titulo: 'Cancelar o evento?', texto: 'Ele continua na lista, marcado como cancelado.', rota: 'eventos.cancelar', dados: { id: e.id }, acao: 'Cancelar evento', feito: mudou('Evento cancelado.') }); }, 'perigo'));
        var nomes = {}, campo = el('input', { type: 'text', class: 'entrada', id: 'evento-nome', list: 'evento-nomes', autocomplete: 'off', onkeydown: function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); incluir(el('button')); } } });
        e.cadastro.forEach(function (c) { if (!e.pessoas.some(function (p) { return p.clienteId === c.id; })) nomes[c.nome] = c.id; });
        /** Aceita nome do cadastro, convidado ou a leitura do QR Code por um leitor USB. */
        function incluir(botao) {
          var v = campo.value.trim(); if (!v) return campo.focus();
          if (/[0-9a-f]{32}\/?$/.test(v)) return K.ocupar(botao, function () { return ler(v); });
          K.executar('eventos.presenca', Object.assign({ eventoId: e.id, situacao: e.data <= K.hoje() ? 'PRESENTE' : 'INSCRITO' }, nomes[v] ? { clienteId: nomes[v] } : { nome: v }), function (n) { mudou()(n); var c = document.getElementById('evento-nome'); if (c) c.focus(); })({ currentTarget: botao });
        }
        function ler(codigo) { return K.api('eventos.lerCarteirinha', { eventoId: e.id, codigo: codigo }, 'leitura-' + Date.now()).then(function (r) { mudou()(r.evento); e = r.evento; var m = r.nome + (r.repetida ? ' já estava na lista.' : ': presença marcada.'); K.aviso(m); return m; }).catch(function (x) { K.aviso(x.message, true); return x.message; }); }
        return [el('h3', { class: 'titulo-evento' }, e.titulo), K.fichas([['Quando', data(e.data) + (e.hora ? ' às ' + e.hora : '')], ['Local', e.local], ['Vagas', e.vagas ? e.pessoas.length + ' de ' + e.vagas + ' preenchidas' : ''], ['Descrição', e.descricao], ['Motivo do cancelamento', e.motivo]]), el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b),
          el('section', { class: 'secao pilha' }, el('h3', {}, 'Presença: ' + e.presentes + ' de ' + e.pessoas.length), pode && ativo ? el('div', { class: 'campo' }, el('label', { for: 'evento-nome' }, e.leitor ? 'Nome ou QR Code da carteirinha' : 'Nome'), el('div', { class: 'com-botao' }, campo, K.botao('Incluir', function (ev) { incluir(ev.currentTarget); }), e.leitor && K.podeLer() ? K.botao('Câmera', function () { K.lerCamera('Ler carteirinhas', ler); }) : null), el('datalist', { id: 'evento-nomes' }, Object.keys(nomes).map(function (n) { return el('option', { value: n }); }))) : null,
            e.pessoas.length ? el('ul', { class: 'pagos' }, e.pessoas.map(function (p) { var c = el('input', { type: 'checkbox', disabled: !pode || !ativo, onchange: function () { c.disabled = true; K.api('eventos.presenca', { presencaId: p.id, situacao: c.checked ? 'PRESENTE' : 'INSCRITO' }, 'presenca-' + Date.now()).then(mudou()).catch(function (x) { c.disabled = false; c.checked = !c.checked; K.aviso(x.message, true); }); } }); c.checked = p.presente;
              return el('li', {}, el('label', { class: 'marcar' }, c, el('span', {}, p.nome, p.presente ? el('small', {}, 'Às ' + p.em.slice(11, 16) + (p.como === 'QR Code' ? ', pelo QR Code' : '')) : p.clienteId ? null : el('small', {}, 'Convidado'))), pode && ativo ? K.botaoIcone('fechar', 'Retirar ' + p.nome, K.executar('eventos.presenca', { presencaId: p.id, situacao: 'RETIRADO' }, mudou())) : null); })) : el('p', { class: 'vago' }, 'Ninguém na lista ainda.'))];
      }, { larga: true });
    }
  }
  K.modulo({ nome: 'eventos', tabelas: { EVENTOS: 'Eventos', EVENTOS_PRESENCAS: 'Presenças' }, acoes: { ATA: 'Escreveu a ata' }, telas: [{ rota: 'eventos', grupo: 'Atendimento', titulo: 'Eventos', icone: 'evento', mostrar: tela }] });
})();
