/* prazos.js — prazos e compromissos; processos em etapas. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'], CADA = [[1, 'Todo mês'], [2, 'A cada 2 meses'], [3, 'A cada 3 meses'], [6, 'A cada 6 meses'], [12, 'Uma vez por ano']];
  function pode() { return K.pode('prazos', 'EDITAR'); }
  function pessoas(o) { return { nome: 'equipeId', rotulo: 'Responsável', meia: true, opcoes: o.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }; }
  function cliente(o, obrigatorio) { return { nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', obrigatorio: obrigatorio, itens: o.clientes.map(function (c) { return { id: c.id, nome: c.nome, detalhe: '' }; }) }; }
  function comOpcoes(fn) { return function (ev) { K.ocupar(ev && ev.currentTarget || el('button'), function () { return K.api('prazos.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function abas(itens, atual, mudar) { var a = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, itens.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x[0] === atual), onclick: function (ev) { a.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); mudar(x[0]); } }, x[1]); })); return a; }

  /* ---------- Prazos ---------- */
  function telaPrazos(area) {
    var visao = 'PENDENTES', visita = area.dataset.visita, n = 0, lugar = el('div');
    area.append(K.topo('Prazos', '', pode() ? K.botao('Novo prazo', comOpcoes(function (o) { formulario(o); }), 'principal') : null), abas([['PENDENTES', 'A fazer'], ['FEITOS', 'Feitos'], ['MODELOS', 'Que se repetem']], visao, function (v) { visao = v; ver(); }), lugar);
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      if (visao === 'MODELOS') return K.carregar(lugar, function () { return K.api('prazos.opcoes'); }, modelos);
      K.carregar(lugar, function () { return K.api('prazos.listar', { visao: visao }); }, function (r) {
        var hoje = K.hoje();
        return K.lista({ itens: r, nome: ['prazo', 'prazos'], buscar: true, aoAbrir: abrir, vazio: { titulo: visao === 'PENDENTES' ? 'Nada a fazer' : 'Nada feito no último mês', texto: visao === 'PENDENTES' ? 'O que se repete todo mês pode ser criado sozinho, em "Que se repetem".' : 'O que for marcado como feito aparece aqui.' }, colunas: [
          { rotulo: 'O que fazer', valor: function (p) { return p.titulo; } }, { rotulo: 'Cliente', valor: function (p) { return p.clienteNome; } }, { rotulo: 'Data', curto: true, valor: function (p) { return data(p.vencimento) + (p.hora ? ' ' + p.hora : ''); } }, { rotulo: 'Responsável', valor: function (p) { return p.equipeNome; } },
          { rotulo: 'Situação', valor: function (p) { return p.situacao === 'FEITO' ? K.etiqueta('Feito', 'certo') : p.situacao === 'DISPENSADO' ? K.etiqueta('Dispensado') : p.atrasado ? K.etiqueta('Atrasado', 'erro') : p.vencimento === hoje ? K.etiqueta('Hoje', 'alerta') : ''; } }].concat(visao === 'PENDENTES' && pode() ? [{ rotulo: 'Ação', valor: function (p) { return K.botao('Feito', K.executar('prazos.situacao', { id: p.id, para: 'FEITO' }, function () { K.aviso('Marcado como feito.'); ver(); }), 'liso'); } }] : []) });
      });
    }
    ver();
    function abrir(p) {
      var b = []; function ir(para, texto) { return K.executar('prazos.situacao', { id: p.id, para: para }, function () { j.fechar(); ver(); K.aviso(texto); }); }
      if (pode() && p.situacao === 'PENDENTE') b.push(K.botao('Marcar como feito', ir('FEITO', 'Marcado como feito.'), 'principal'), K.botao('Alterar', comOpcoes(function (o) { j.fechar(); formulario(o, p); })), K.botao('Dispensar', function () { K.pedirMotivo({ titulo: 'Dispensar o prazo?', texto: 'Ele sai da lista e não volta a ser criado para este período.', rota: 'prazos.situacao', dados: { id: p.id, para: 'DISPENSADO' }, acao: 'Dispensar', feito: function () { j.fechar(); ver(); K.aviso('Prazo dispensado.'); } }); }));
      if (pode() && p.situacao !== 'PENDENTE') b.push(K.botao('Reabrir', ir('PENDENTE', 'Prazo reaberto.')));
      var j = K.janela(p.titulo, [K.fichas([['Cliente', p.clienteNome], ['Data', data(p.vencimento) + (p.hora ? ' às ' + p.hora : '')], ['Responsável', p.equipeNome], ['Referência', p.referencia ? p.referencia.slice(5) + '/' + p.referencia.slice(0, 4) : ''], ['Feito', p.feitoEm ? K.formato.dataHora(p.feitoEm) + ', por ' + p.feitoPor : ''], ['Motivo', p.motivo], ['Observações', p.observacoes]]), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null]);
    }
    function formulario(o, p) {
      K.editar({ titulo: p ? 'Alterar prazo' : 'Novo prazo', rota: 'prazos.salvar', acao: 'Salvar prazo', feito: 'Prazo salvo.', valores: p || { vencimento: K.hoje() }, aoSalvar: ver, campos: [{ nome: 'titulo', rotulo: 'O que fazer', obrigatorio: true, limite: 160 }, { nome: 'vencimento', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'hora', rotulo: 'Hora', tipo: 'hora', meia: true }, cliente(o)].concat(o.equipe.length ? [pessoas(o)] : [], [{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }]) });
    }
    function modelos(o) {
      var nomes = {}; o.clientes.forEach(function (c) { nomes[c.id] = c.nome; });
      return el('div', {}, pode() ? el('div', { class: 'acoes', style: 'justify-content:flex-start;margin-bottom:1rem' }, K.botao('Novo prazo que se repete', function () { modelo(o); })) : null, K.lista({ itens: o.modelos, nome: ['modelo', 'modelos'], aoAbrir: pode() ? function (m) { modelo(o, m); } : null, vazio: { titulo: 'Nada se repete ainda', texto: 'Exemplo: guia de imposto, todo dia 20, para os clientes escolhidos.' }, colunas: [
        { rotulo: 'O que fazer', valor: function (m) { return m.titulo; } }, { rotulo: 'Quando', valor: function (m) { return 'Dia ' + m.dia + ', ' + CADA.find(function (c) { return c[0] === m.meses; })[1].toLowerCase(); } }, { rotulo: 'Para', valor: function (m) { return !m.clientes.length ? 'A própria empresa' : m.clientes.length === 1 ? nomes[m.clientes[0]] || '1 cliente' : m.clientes.length + ' clientes'; } }, { rotulo: 'Situação', valor: function (m) { return m.ativo ? K.etiqueta('Ativo', 'certo') : K.etiqueta('Desativado'); } }] }));
    }
    function modelo(o, m) {
      K.editar({ titulo: m ? m.titulo : 'Novo prazo que se repete', rota: 'prazos.modeloSalvar', acao: 'Salvar', feito: 'Salvo. Os próximos prazos já estão na lista.', valores: m || { dia: 20, meses: 1, mes: new Date().getMonth() + 1, ajuste: o.ajustes[1], ativo: true, clientes: [] }, aoSalvar: ver, preparar: function (d) { d.meses = Number(d.meses); if (m) d.id = m.id; return d; }, campos: [{ nome: 'titulo', rotulo: 'O que fazer', obrigatorio: true, limite: 160 }, { nome: 'dia', rotulo: 'Dia', tipo: 'inteiro', meia: true, obrigatorio: true }, { nome: 'meses', rotulo: 'Repete', meia: true, obrigatorio: true, opcoes: CADA.map(function (c) { return { valor: c[0], rotulo: c[1] }; }) },
        { nome: 'mes', rotulo: 'Primeiro mês', meia: true, obrigatorio: true, opcoes: MESES.map(function (x, n) { return { valor: n + 1, rotulo: x }; }), quando: function (d) { return d.meses !== '1'; } }, { nome: 'ajuste', rotulo: 'Se cair em dia sem expediente', obrigatorio: true, opcoes: o.ajustes.map(function (a) { return { valor: a, rotulo: a }; }) }].concat(o.equipe.length ? [pessoas(o)] : [], o.clientes.length ? [{ nome: 'clientes', rotulo: 'Para quais clientes', tipo: 'marcas', ajuda: 'Nenhum marcado: o prazo é da própria empresa.', opcoes: o.clientes.map(function (c) { return { valor: c.id, rotulo: c.nome }; }) }] : [], [{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }], m ? [{ nome: 'ativo', rotulo: 'Continuar criando', tipo: 'booleano' }] : []) });
    }
  }

  /* ---------- Processos ---------- */
  function telaProcessos(area) {
    var itens = [], filtro = 'ABERTO', lugar = el('div'), SIT = { ABERTO: ['Em andamento', 'alerta'], CONCLUIDO: ['Concluído', 'certo'], CANCELADO: ['Cancelado', ''] };
    function etiqueta(p) { return p.atrasado ? K.etiqueta('Fora do prazo', 'erro') : K.etiqueta(SIT[p.situacao][0], SIT[p.situacao][1]); }
    area.append(K.topo('Processos', '', pode() ? el('div', { class: 'acoes' }, K.botao('Tipos de processo', comOpcoes(tipos)), K.botao('Novo processo', comOpcoes(novo), 'principal')) : null), abas([['ABERTO', 'Em andamento'], ['CONCLUIDO', 'Concluídos'], ['CANCELADO', 'Cancelados']], filtro, function (v) { filtro = v; desenhar(); }));
    var atualizar = K.carregar(area, function () { return K.api('processos.listar'); }, function (r) { itens = r; desenhar(); return lugar; });
    function desenhar() {
      lugar.replaceChildren(K.lista({ itens: itens.filter(function (p) { return p.situacao === filtro; }), nome: ['processo', 'processos'], buscar: true, aoAbrir: abrir, vazio: { titulo: filtro === 'ABERTO' ? 'Nenhum processo em andamento' : 'Nada aqui', texto: filtro === 'ABERTO' ? 'Primeiro cadastre um tipo, com as etapas. Depois abra o processo de cada cliente.' : 'Os encerrados aparecem nesta lista.' }, colunas: [
        { rotulo: 'Processo', valor: function (p) { return p.titulo; } }, { rotulo: 'Cliente', valor: function (p) { return p.clienteNome; } }, { rotulo: 'Etapa atual', valor: function (p) { return el('span', {}, p.atual || 'Todas feitas', el('span', { class: 'vago' }, ' ' + p.feitas + ' de ' + p.total)); } }, { rotulo: 'Prazo', curto: true, valor: function (p) { return data(p.prazo); } }, { rotulo: 'Situação', valor: etiqueta }] }));
    }
    function trocar(p) { itens = itens.filter(function (x) { return x.id !== p.id; }).concat(p).sort(function (a, b) { return a.id < b.id ? 1 : -1; }); desenhar(); }
    function novo(o) {
      var ts = o.tipos.filter(function (t) { return t.ativo; });
      if (!ts.length) { K.aviso('Cadastre antes um tipo de processo, com as etapas.', true); return tipo(); }
      K.editar({ titulo: 'Novo processo', rota: 'processos.salvar', acao: 'Abrir processo', feito: 'Processo aberto.', valores: { inicio: K.hoje(), tipoId: ts[0].id }, aoSalvar: function (p) { trocar(p); abrir(p); }, campos: [{ nome: 'tipoId', rotulo: 'Tipo', obrigatorio: true, opcoes: ts.map(function (t) { return { valor: t.id, rotulo: t.nome }; }) }, { nome: 'titulo', rotulo: 'Título', limite: 160, ajuda: 'Em branco: o nome do tipo.' }].concat(comuns(o)) });
    }
    function comuns(o) { return [cliente(o), { nome: 'inicio', rotulo: 'Início', tipo: 'data', meia: true }, { nome: 'prazo', rotulo: 'Prazo', tipo: 'data', meia: true, ajuda: 'Em branco: o do tipo.' }].concat(o.equipe.length ? [pessoas(o)] : [], [{ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 2000 }]); }
    function abrir(p) {
      K.detalhe(p.titulo, function () { return Promise.resolve(p); }, function (p, j) {
        var aberto = p.situacao === 'ABERTO', b = []; function mudou(texto) { return function (n) { trocar(n); j.mostrar(n); if (texto) K.aviso(texto); }; }
        if (pode() && aberto && p.feitas === p.total) b.push(K.botao('Concluir o processo', K.executar('processos.situacao', { id: p.id, para: 'CONCLUIDO' }, mudou('Processo concluído.')), 'principal'));
        if (pode() && aberto) b.push(K.botao('Alterar', comOpcoes(function (o) { K.editar({ titulo: 'Alterar processo', rota: 'processos.salvar', acao: 'Salvar', feito: 'Processo salvo.', valores: p, aoSalvar: mudou(), campos: [{ nome: 'titulo', rotulo: 'Título', obrigatorio: true, limite: 160 }].concat(comuns(o)) }); })), K.botao('Cancelar processo', function () { K.pedirMotivo({ titulo: 'Cancelar o processo?', texto: 'O que já foi feito continua registrado.', rota: 'processos.situacao', dados: { id: p.id, para: 'CANCELADO' }, acao: 'Cancelar processo', feito: mudou('Processo cancelado.') }); }, 'perigo'));
        if (pode() && !aberto) b.push(K.botao('Reabrir', K.executar('processos.situacao', { id: p.id, para: 'ABERTO' }, mudou('Processo reaberto.'))));
        return [K.fichas([['Cliente', p.clienteNome], ['Início', data(p.inicio)], ['Prazo', data(p.prazo)], ['Responsável', p.equipeNome], ['Situação', etiqueta(p)], ['Motivo', p.motivo], ['Observações', p.observacoes]]), b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null,
          el('ol', { class: 'pagos passos' }, p.etapas.map(function (e, n) {
            var id = 'etapa-' + n, c = el('input', { type: 'checkbox', id: id, disabled: !pode() || !aberto, onchange: function () { c.disabled = true; K.api('processos.etapa', { id: p.id, etapa: n, feita: c.checked }, 'etapa-' + Date.now() + '-' + n).then(mudou()).catch(function (x) { c.disabled = false; c.checked = !c.checked; K.aviso(x.message, true); }); } }); c.checked = !!e.feitoEm;
            return el('li', {}, el('label', { class: 'marcar', for: id }, c, el('span', {}, e.nome, e.feitoEm ? el('small', {}, K.formato.dataHora(e.feitoEm) + ', ' + e.quem) : null, e.nota ? el('small', {}, e.nota) : null)), pode() && aberto ? K.botao(e.nota ? 'Mudar anotação' : 'Anotar', function () { K.editar({ titulo: e.nome, rota: 'processos.etapa', acao: 'Salvar anotação', feito: 'Anotação salva.', valores: e, aoSalvar: mudou(), preparar: function (d) { d.id = p.id; d.etapa = n; return d; }, campos: [{ nome: 'nota', rotulo: 'Anotação', tipo: 'area', limite: 300, ajuda: 'Protocolo, pendência, com quem falou.' }] }); }, 'liso') : null);
          }))];
      });
    }
    function tipos(o) {
      var j = K.janela('Tipos de processo', [o.tipos.length ? el('ul', { class: 'pagos' }, o.tipos.map(function (t) { return el('li', {}, el('span', {}, t.nome, el('small', {}, t.etapas.map(function (e) { return e.nome; }).join(', '))), t.ativo ? null : K.etiqueta('Desativado'), K.botao('Alterar', function () { j.fechar(); tipo(t); }, 'liso')); })) : el('p', { class: 'vago' }, 'Nenhum tipo ainda. Exemplo: abertura de empresa.'), K.botao('Novo tipo', function () { j.fechar(); tipo(); })]);
    }
    function tipo(t) { K.editar({ titulo: t ? t.nome : 'Novo tipo de processo', rota: 'processos.tipoSalvar', acao: 'Salvar tipo', feito: 'Tipo salvo.', aoSalvar: atualizar, valores: t || { ativo: true, dias: '', etapas: [{ nome: '' }] }, antes: t ? el('p', { class: 'vago' }, 'Os processos já abertos mantêm as etapas que tinham.') : null, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'dias', rotulo: 'Prazo em dias', tipo: 'inteiro', ajuda: 'Em branco: sem prazo padrão.' }, { nome: 'etapas', rotulo: 'Etapas', tipo: 'linhas', ordenar: true, acrescentar: 'Adicionar etapa', colunas: [{ nome: 'nome', rotulo: 'Etapa' }] }].concat(t ? [{ nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }] : []) }); }
  }
  K.modulo({ nome: 'prazos', tabelas: { PRAZOS: 'Prazos', PRAZOS_MODELOS: 'Prazos que se repetem', PROCESSOS: 'Processos', PROCESSOS_TIPOS: 'Tipos de processo' }, acoes: { DISPENSAR: 'Dispensou', REABRIR: 'Reabriu', ETAPA: 'Marcou etapa' }, telas: [{ rota: 'prazos', grupo: 'Gestão', titulo: 'Prazos', icone: 'prazo', mostrar: telaPrazos }, { rota: 'processos', grupo: 'Gestão', titulo: 'Processos', icone: 'processo', mostrar: telaProcessos }] });
})();
