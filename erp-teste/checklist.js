/* checklist.js — preencher no celular, inclusive sem internet; modelos e pendências. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, fila = K.fila('campo');
  var RESP = { SIM: 'Conforme', NAO: 'Não conforme', NA: 'Não se aplica' }, SEMANA = ['Domingo', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado'];
  function pode() { return K.pode('checklist', 'EDITAR'); }
  function admin() { return K.pode('checklist', 'TUDO'); }
  function vazio(v) { return v === undefined || v === null || v === ''; }
  function ruim(i, r) { return !!r && !vazio(r.v) && (i.tipo === 'CONFORME' ? r.v === 'NAO' : i.tipo === 'NUMERO' && (typeof i.min === 'number' && r.v < i.min || typeof i.max === 'number' && r.v > i.max)); }
  function respondido(i, r) { return !!r && (i.tipo === 'FOTO' || i.tipo === 'ASSINATURA' ? (r.fotos || []).length > 0 : !vazio(r.v)); }
  function texto(i, r) { return !respondido(i, r) ? '' : i.tipo === 'CONFORME' ? RESP[r.v] : i.tipo === 'SIM_NAO' ? r.v === 'SIM' ? 'Sim' : 'Não' : i.tipo === 'NUMERO' ? K.numero(r.v) + (i.unidade ? ' ' + i.unidade : '') : i.tipo === 'DATA' ? data(r.v) : i.tipo === 'FOTO' || i.tipo === 'ASSINATURA' ? '' : r.v; }
  function limite(i) { return typeof i.min === 'number' && typeof i.max === 'number' ? 'de ' + K.numero(i.min) + ' a ' + K.numero(i.max) : typeof i.min === 'number' ? 'a partir de ' + K.numero(i.min) : typeof i.max === 'number' ? 'até ' + K.numero(i.max) : ''; }
  function imagem(id) { return K.api('checklists.imagem', { id: id }); }
  function visiveis(itens, resp) { var por = {}; itens.forEach(function (i) { por[i.id] = i; }); function v(i) { return !i.seItem || !!por[i.seItem] && v(por[i.seItem]) && (resp[i.seItem] || {}).v === i.seValor; } return itens.filter(v); }
  function nota(c) { return typeof c.nota === 'number' ? K.numero(c.nota) + '%' : ''; }
  function secoes(itens, fazer) { // agrupa perguntas seguidas da mesma parte
    var r = [], atual = null; itens.forEach(function (i) { if (!atual || atual.nome !== i.secao) r.push(atual = { nome: i.secao, itens: [] }); atual.itens.push(i); }); return r.map(fazer);
  }

  /** Perguntas para preencher. c: checklist do servidor. Devolve { elemento, falta() → pergunta ou null, ruins() }. */
  function preencher(c, aoMudar) {
    var resp = JSON.parse(JSON.stringify(c.respostas || {})), partes = {}, progresso = el('p', { class: 'vago', role: 'status' }), locais = preencher.locais = preencher.locais || {};
    fila.itens().forEach(function (x) { // o que ainda está no aparelho vale mais do que o servidor
      if (x.dados.id !== c.id) return;
      if (x.rota === 'checklists.responder') Object.keys(x.dados.respostas).forEach(function (k) { var r = resp[k] = resp[k] || {}, n = x.dados.respostas[k]; if (n.v !== undefined) r.v = n.v; if (n.obs !== undefined) r.obs = n.obs; });
      if (x.rota === 'checklists.foto') { locais[x.dados.ref] = 'data:' + x.dados.tipo + ';base64,' + x.dados.base64; var f = resp[x.dados.itemId] = resp[x.dados.itemId] || {}; if (!(f.fotos || []).some(function (y) { return y.ref === x.dados.ref; })) f.fotos = (f.fotos || []).concat({ ref: x.dados.ref }); }
    });
    function mudar(i, n) {
      var r = resp[i.id] = resp[i.id] || {}, d = {}; Object.assign(r, n); d[i.id] = n;
      if (i.tipo === 'NUMERO' && n.v !== undefined && n.v !== '') r.v = K.lerNumero(n.v);
      fila.por('checklists.responder', { id: c.id, respostas: d }, { junta: 'r|' + c.id, unir: function (antes, novo) { var t = Object.assign({}, antes.respostas); Object.keys(novo.respostas).forEach(function (k) { t[k] = Object.assign({}, t[k], novo.respostas[k]); }); return { id: c.id, respostas: t }; } });
      atualizar();
    }
    function foto(i, url) {
      var tipo = url.slice(5, url.indexOf(';')), ref = (crypto.randomUUID ? crypto.randomUUID() : 'f' + Date.now() + Math.random().toString(36).slice(2, 9)), r = resp[i.id] = resp[i.id] || {}; locais[ref] = url;
      r.fotos = (i.tipo === 'ASSINATURA' ? [] : r.fotos || []).concat({ ref: ref }); fila.por('checklists.foto', { id: c.id, itemId: i.id, ref: ref, tipo: tipo, base64: url.slice(url.indexOf(',') + 1) }); partes[i.id].fotos(); atualizar();
    }
    function semFoto(i, ref) { var r = resp[i.id]; r.fotos = r.fotos.filter(function (f) { return f.ref !== ref; }); fila.por('checklists.fotoTirar', { id: c.id, itemId: i.id, ref: ref }); partes[i.id].fotos(); atualizar(); }
    function pergunta(i) {
      var nome = 'ck-' + c.id + '-' + i.id, r = resp[i.id] || {}, controle = null, avisos = el('p', { class: 'problema', role: 'status' }), lugar = el('div'), obs = el('textarea', { class: 'entrada', maxlength: 500, 'aria-label': 'Observação de ' + i.texto, hidden: !r.obs, onchange: function () { mudar(i, { obs: obs.value.trim() }); } });
      obs.value = r.obs || '';
      function escolha(ops) { return el('div', { class: 'ck-opcoes', role: 'radiogroup', 'aria-label': i.texto }, ops.map(function (o) { var e = el('input', { type: 'radio', name: nome, value: o[0], onchange: function () { mudar(i, { v: o[0] }); } }); e.checked = r.v === o[0]; return el('label', { class: 'ck-' + (i.tipo === 'CONFORME' ? o[0].toLowerCase() : 'op') }, e, el('span', {}, o[1])); })); }
      function entrada(tipo, x) { var e = el(tipo === 'area' ? 'textarea' : 'input', Object.assign({ class: 'entrada', 'aria-label': i.texto, onchange: function () { mudar(i, { v: e.value.trim() }); } }, tipo === 'area' ? { maxlength: 1000 } : { type: tipo }, x)); e.value = vazio(r.v) ? '' : i.tipo === 'NUMERO' ? String(r.v).replace('.', ',') : r.v; return e; }
      if (i.tipo === 'CONFORME') controle = escolha([['SIM', 'Conforme'], ['NAO', 'Não conforme'], ['NA', 'Não se aplica']]);
      else if (i.tipo === 'SIM_NAO') controle = escolha([['SIM', 'Sim'], ['NAO', 'Não']]);
      else if (i.tipo === 'ESCOLHA') controle = escolha(i.opcoes.map(function (o) { return [o, o]; }));
      else if (i.tipo === 'NUMERO') controle = el('div', { class: 'ck-numero' }, entrada('text', { inputmode: 'decimal' }), i.unidade ? el('span', {}, i.unidade) : null, limite(i) ? el('span', { class: 'vago' }, limite(i)) : null);
      else if (i.tipo === 'DATA') controle = entrada('date'); else if (i.tipo === 'TEXTO') controle = entrada('area');
      var acoes = el('div', { class: 'ck-acoes' }, i.tipo === 'ASSINATURA' ? K.botao('Assinar', function () { K.assinar(i.texto, function (u) { foto(i, u); }); }) : K.botaoFoto(i.tipo === 'FOTO' ? 'Tirar foto' : 'Foto', function (u) { foto(i, u); }, { classe: i.tipo === 'FOTO' ? '' : 'liso' }), i.tipo === 'TEXTO' ? null : K.botao('Observação', function () { obs.hidden = false; obs.focus(); }, 'liso'));
      var e = el('fieldset', { class: 'ck-item', 'data-item': i.id, tabindex: '-1' }, el('legend', {}, i.texto, i.obrigatoria ? null : el('span', { class: 'opcional' }, ' (opcional)')), i.ajuda ? el('p', { class: 'ajuda' }, i.ajuda) : null, controle, avisos, lugar, obs, acoes);
      partes[i.id] = { e: e, aviso: avisos, fotos: function () { var l = (resp[i.id] || {}).fotos || []; lugar.replaceChildren(l.length ? K.fotos(l.map(function (f) { return { id: f.id, ref: f.ref, local: locais[f.ref] }; }), { imagem: imagem, tirar: function (ref) { semFoto(i, ref); }, nome: i.tipo === 'ASSINATURA' ? 'Assinatura' : 'Foto' }) : ''); } };
      partes[i.id].fotos(); return e;
    }
    function falta() {
      return visiveis(c.itens, resp).filter(function (i) { var r = resp[i.id], tem = respondido(i, r), f = i.foto === 'SEMPRE' && (tem || i.obrigatoria) || i.foto === 'SE_NAO' && ruim(i, r); return i.obrigatoria && !tem || f && !((r || {}).fotos || []).length; })[0] || null;
    }
    function atualizar() {
      var v = visiveis(c.itens, resp), feitos = v.filter(function (i) { return respondido(i, resp[i.id]); }).length;
      c.itens.forEach(function (i) { var p = partes[i.id], r = resp[i.id]; p.e.hidden = v.indexOf(i) < 0; p.aviso.textContent = i.tipo === 'NUMERO' && ruim(i, r) ? 'Fora do limite, ' + limite(i) + '.' : i.foto === 'SE_NAO' && ruim(i, r) && !(r.fotos || []).length ? 'Tire uma foto do que não está conforme.' : ''; });
      area.querySelectorAll('.ck-secao').forEach(function (s) { s.hidden = !Array.prototype.some.call(s.querySelectorAll('.ck-item'), function (x) { return !x.hidden; }); });
      progresso.textContent = feitos + ' de ' + v.length + ' respondidas'; if (aoMudar) aoMudar();
    }
    var area = el('div', { class: 'pilha' }, progresso, secoes(c.itens, function (s) { return el('section', { class: 'quadro ck-secao' }, s.nome ? el('h2', {}, s.nome) : null, s.itens.map(pergunta)); }));
    atualizar();
    return { elemento: area, falta: falta, ruins: function () { return visiveis(c.itens, resp).filter(function (i) { return ruim(i, resp[i.id]); }).map(function (i) { return { itemId: i.id, oQue: (i.texto + (resp[i.id].obs ? ': ' + resp[i.id].obs : '')).slice(0, 300) }; }); },
      mostrarFalta: function () { var i = falta(); if (!i) return false; var p = partes[i.id]; if (!p.aviso.textContent) p.aviso.textContent = respondido(i, resp[i.id]) ? 'Falta a foto.' : 'Falta responder.'; p.e.scrollIntoView({ block: 'center' }); p.e.focus({ preventScroll: true }); return true; } };
  }

  /** Só leitura. itens e respostas do servidor. */
  function mostrar(c) {
    return el('div', { class: 'pilha' }, secoes(visiveis(c.itens, c.respostas), function (s) { return el('section', { class: 'quadro ck-secao' }, s.nome ? el('h2', {}, s.nome) : null, el('ul', { class: 'pagos com-margem' }, s.itens.map(function (i) {
      var r = c.respostas[i.id], t = texto(i, r); return el('li', { class: 'ck-lida' }, el('span', {}, i.texto, r && r.obs ? el('small', {}, r.obs) : null, r && (r.fotos || []).length ? K.fotos(r.fotos, { imagem: imagem, nome: i.tipo === 'ASSINATURA' ? 'Assinatura' : 'Foto' }) : null), ruim(i, r) ? K.etiqueta(t, 'erro') : el('span', {}, t || (respondido(i, r) ? '' : el('span', { class: 'vago' }, 'Sem resposta')))); }))); }));
  }
  K.checklist = { preencher: preencher, mostrar: mostrar, nota: nota };

  function abas(itens, atual, mudar) { var a = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, itens.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x[0] === atual), onclick: function (ev) { a.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); mudar(x[0]); } }, x[1]); })); return a; }
  function comOpcoes(rota, fn) { return function (ev) { K.ocupar(ev && ev.currentTarget || el('button'), function () { return K.api(rota).then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function responsavel(o, nome) { return o.equipe.length ? [{ nome: 'equipeId', rotulo: nome || 'Responsável', meia: true, opcoes: o.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : []; }

  /* ---------- Fazer ---------- */
  function telaChecklists(area) {
    var visao = 'ABERTOS', visita = area.dataset.visita, n = 0, corpo = el('div'); area.append(corpo); lista();
    function lugar() { corpo.replaceChildren(); corpo.dataset.visita = visita + '-' + (++n); return corpo; }
    function lista() {
      var dentro = el('div'), aqui = lugar(); aqui.append(K.topo('Checklists', '', pode() ? K.botao('Começar checklist', comOpcoes('checklists.opcoes', comecar), 'principal') : null), K.faixaFila(fila), abas([['ABERTOS', 'A fazer'], ['FEITOS', 'Feitos']], visao, function (v) { visao = v; ver(); }), dentro); ver();
      function ver() {
        dentro.replaceChildren(); dentro.dataset.visita = aqui.dataset.visita + visao + (++n); var hoje = K.hoje(), feitos = visao === 'FEITOS';
        K.carregar(dentro, function () { return K.api('checklists.listar', { visao: visao }); }, function (r) {
          return K.lista({ itens: r, nome: ['checklist', 'checklists'], buscar: true, aoAbrir: function (c) { abrir(c.id); }, vazio: { titulo: feitos ? 'Nada concluído no último mês' : 'Nada a fazer', texto: feitos ? 'O que for concluído aparece aqui.' : admin() ? 'Crie um modelo em Modelos de checklist. O que se repete aparece aqui sozinho.' : 'Quando houver um checklist para fazer, ele aparece aqui.' }, colunas: [
            { rotulo: 'Checklist', valor: function (c) { return c.nome; } }, { rotulo: 'Sobre', valor: function (c) { return [c.assunto, c.clienteNome].filter(Boolean).join(', '); } }, { rotulo: 'Data', curto: true, valor: function (c) { return data(feitos ? c.fim : c.previsto); } }, { rotulo: feitos ? 'Feito por' : 'Responsável', valor: function (c) { return feitos ? c.feitoPor : c.equipeNome; } },
            feitos ? { rotulo: 'Nota', numero: true, valor: nota } : { rotulo: 'Respostas', numero: true, valor: function (c) { return c.feitos + ' de ' + c.total; } }, { rotulo: 'Situação', valor: function (c) { return feitos ? c.ruins ? K.etiqueta(c.ruins === 1 ? '1 não conforme' : c.ruins + ' não conformes', 'alerta') : K.etiqueta('Tudo certo', 'certo') : c.atrasado ? K.etiqueta('Atrasado', 'erro') : c.previsto === hoje ? K.etiqueta('Hoje', 'alerta') : ''; } }] });
        });
      }
    }
    function comecar(o) {
      var ms = o.modelos.filter(function (m) { return !m.uso; });
      if (!ms.length) return K.aviso(admin() ? 'Crie antes um modelo, em Modelos de checklist.' : 'Ainda não há modelo de checklist. Fale com quem administra.', true);
      K.editar({ titulo: 'Começar checklist', rota: 'checklists.iniciar', acao: 'Começar', feito: 'Checklist aberto.', valores: { modeloId: ms[0].id, previsto: K.hoje() }, aoSalvar: function (c) { abrir(c.id, c); }, campos: [{ nome: 'modeloId', rotulo: 'Checklist', obrigatorio: true, opcoes: ms.map(function (m) { return { valor: m.id, rotulo: m.nome }; }) }, { nome: 'assunto', rotulo: 'Sobre o quê', limite: 120, ajuda: 'Exemplo: Ordem 12, carro branco, sala 3.' }, { nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', itens: o.clientes.map(function (c) { return { id: c.id, nome: c.nome, detalhe: '' }; }) }, { nome: 'previsto', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }].concat(responsavel(o)) });
    }
    function abrir(id, pronto) { K.carregar(lugar(), function () { return pronto ? Promise.resolve(pronto) : K.api('checklists.obter', { id: id }); }, tela); scrollTo(0, 0); }
    function tela(c) {
      var aberto = c.situacao === 'ABERTO', edita = aberto && pode(), p = edita ? preencher(c) : null;
      function encerrar(para, titulo, texto, acao) { return K.botao(acao, function () { K.pedirMotivo({ titulo: titulo, texto: texto, rota: 'checklists.encerrar', dados: { id: c.id, para: para }, acao: acao, feito: function (r) { if (para === 'ABERTO') abrir(c.id, r); else lista(); K.aviso(para === 'ABERTO' ? 'Checklist reaberto.' : 'Checklist cancelado.'); } }); }, para === 'ABERTO' ? '' : 'perigo'); }
      return el('div', { class: 'pilha ck-tela' }, el('div', {}, K.botao('Voltar', lista, 'liso'), K.topo(c.nome, [c.assunto, c.clienteNome, aberto ? data(c.previsto) : 'Concluído em ' + K.formato.dataHora(c.fim) + ' por ' + c.feitoPor].filter(Boolean).join(', '))),
        aberto ? null : el('dl', { class: 'numeros quadro painel' }, el('div', {}, el('dt', {}, 'Nota'), el('dd', {}, nota(c) || 'Sem nota')), el('div', {}, el('dt', {}, 'Não conformes'), el('dd', {}, String(c.ruins || 0)))),
        edita ? K.faixaFila(fila) : null, p ? p.elemento : mostrar(c), !aberto && c.pendencias.length ? el('section', { class: 'quadro ck-secao' }, el('h2', {}, 'Pendências'), el('ul', { class: 'pagos com-margem' }, c.pendencias.map(function (x) { return el('li', {}, el('span', {}, x.oQue, el('small', {}, [x.equipeNome, data(x.prazo)].filter(Boolean).join(', '))), etiquetaPendencia(x)); }))) : null,
        el('div', { class: 'acoes' }, el('div', { class: 'esquerda acoes' }, admin() ? aberto ? encerrar('CANCELADO', 'Cancelar o checklist?', 'Ele sai da lista. O que foi respondido continua guardado.', 'Cancelar checklist') : c.entidade ? null : encerrar('ABERTO', 'Reabrir o checklist?', 'As pendências já criadas continuam como estão.', 'Reabrir') : null), K.botao('Baixar PDF', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('checklists.pdf', { id: c.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }), edita ? K.botao('Concluir', function (ev) { concluir(c, p, ev.currentTarget); }, 'principal') : null));
    }
    function concluir(c, p, botao) {
      if (p.mostrarFalta()) return;
      var ruins = p.ruins(), gravar = K.gravador('checklists.concluir');
      function ir(pend) { return fila.enviar().then(function () { var f = fila.pendentes(); if (f.faltam || f.erros.length) throw new Error(f.erros.length ? 'Uma resposta não foi aceita. Veja o aviso no alto.' : 'Sem internet. As respostas estão guardadas no aparelho; conclua quando ela voltar.'); return gravar({ id: c.id, pendencias: pend }); }).then(function (r) { K.aviso('Checklist concluído.'); abrir(c.id, r); }); }
      if (!ruins.length) return K.ocupar(botao, function () { return ir([]).catch(function (e) { K.aviso(e.message, true); }); });
      comOpcoes('checklists.opcoes', function (o) {
        var padrao = new Date(Date.parse(K.hoje()) + o.prazoDias * 864e5).toISOString().slice(0, 10), linhas = ruins.map(function (x, k) {
          var cria = el('input', { type: 'checkbox', id: 'pd-' + k }), oQue = el('input', { class: 'entrada', value: x.oQue, maxlength: 300, 'aria-label': 'O que resolver' }), quem = el('select', { class: 'entrada', 'aria-label': 'Responsável' }, el('option', { value: '' }, 'Sem responsável'), o.equipe.map(function (e) { return el('option', { value: e.id }, e.nome); })), prazo = el('input', { type: 'date', class: 'entrada', value: padrao, 'aria-label': 'Prazo' }); cria.checked = true;
          return { e: el('fieldset', { class: 'secao pilha' }, el('label', { class: 'marcar', for: 'pd-' + k }, cria, 'Criar pendência'), oQue, el('div', { class: 'linha' }, o.equipe.length ? el('div', {}, quem) : null, el('div', {}, prazo))), ler: function () { return cria.checked ? { itemId: x.itemId, oQue: oQue.value.trim(), equipeId: quem.value, prazo: prazo.value } : null; } };
        });
        var j = K.janela('O que não está conforme', [el('p', { class: 'vago' }, 'Cada item vira uma pendência para ser resolvida até o prazo.'), linhas.map(function (l) { return l.e; }), el('div', { class: 'acoes' }, K.botao('Concluir checklist', function (ev) { K.ocupar(ev.currentTarget, function () { return ir(linhas.map(function (l) { return l.ler(); }).filter(Boolean)).then(j.fechar).catch(function (e) { K.aviso(e.message, true); }); }); }, 'principal'))]);
      })();
    }
  }

  /* ---------- Pendências ---------- */
  function etiquetaPendencia(p) { return p.atrasada ? K.etiqueta('Fora do prazo', 'erro') : { ABERTA: K.etiqueta('Aberta', 'alerta'), RESOLVIDA: K.ajuste('checklist.conferir') ? K.etiqueta('Para conferir', 'alerta') : K.etiqueta('Resolvida', 'certo'), CONFERIDA: K.etiqueta('Conferida', 'certo'), CANCELADA: K.etiqueta('Cancelada') }[p.situacao]; }
  function telaPendencias(area) {
    var visao = 'ABERTAS', visita = area.dataset.visita, n = 0, lugar = el('div');
    area.append(K.topo('Pendências', 'O que precisa ser resolvido, com responsável e prazo.', pode() ? K.botao('Nova pendência', comOpcoes('checklists.opcoes', function (o) { formulario(o); }), 'principal') : null), abas([['ABERTAS', 'Em aberto'], ['FEITAS', 'Resolvidas']], visao, function (v) { visao = v; ver(); }), lugar); ver();
    function ver() {
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++n);
      K.carregar(lugar, function () { return K.api('pendencias.listar', { visao: visao }); }, function (r) { return K.lista({ itens: r, nome: ['pendência', 'pendências'], buscar: true, aoAbrir: abrir, vazio: { titulo: visao === 'ABERTAS' ? 'Nenhuma pendência' : 'Nada resolvido ainda', texto: visao === 'ABERTAS' ? 'O que não estiver conforme em um checklist aparece aqui.' : 'As pendências resolvidas ficam nesta lista.' }, colunas: [{ rotulo: 'O que resolver', valor: function (p) { return p.oQue; } }, { rotulo: 'Origem', valor: function (p) { return p.assunto; } }, { rotulo: 'Responsável', valor: function (p) { return p.equipeNome; } }, { rotulo: 'Prazo', curto: true, valor: function (p) { return data(p.prazo); } }, { rotulo: 'Situação', valor: etiquetaPendencia }] }); });
    }
    function formulario(o, p) { K.editar({ titulo: p ? 'Alterar pendência' : 'Nova pendência', rota: 'pendencias.salvar', acao: 'Salvar pendência', feito: 'Pendência salva.', valores: p || { prazo: new Date(Date.parse(K.hoje()) + o.prazoDias * 864e5).toISOString().slice(0, 10) }, aoSalvar: ver, campos: [{ nome: 'oQue', rotulo: 'O que resolver', tipo: 'area', obrigatorio: true, limite: 300 }, { nome: 'prazo', rotulo: 'Prazo', tipo: 'data', meia: true, obrigatorio: true }].concat(responsavel(o)) }); }
    function abrir(p) {
      var b = [], j;
      function motivo(para, titulo, texto, acao) { return K.botao(acao, function () { K.pedirMotivo({ titulo: titulo, texto: texto, rota: 'pendencias.conferir', dados: { id: p.id, para: para }, acao: acao, feito: function () { j.fechar(); ver(); K.aviso('Pendência atualizada.'); } }); }, para === 'CANCELADA' ? 'perigo' : ''); }
      if (pode() && p.situacao === 'ABERTA') b.push(K.botao('Resolver', function () { resolver(p, function () { j.fechar(); ver(); }); }, 'principal'), K.botao('Alterar', comOpcoes('checklists.opcoes', function (o) { j.fechar(); formulario(o, p); })));
      if (admin()) { if (p.situacao === 'ABERTA') b.push(motivo('CANCELADA', 'Cancelar a pendência?', 'Ela sai da lista sem ser resolvida.', 'Cancelar pendência')); else { if (p.situacao === 'RESOLVIDA' && K.ajuste('checklist.conferir')) b.push(K.botao('Está certo', K.executar('pendencias.conferir', { id: p.id, para: 'CONFERIDA' }, function () { j.fechar(); ver(); K.aviso('Pendência conferida.'); }), 'principal')); b.push(motivo('ABERTA', 'Devolver a pendência?', 'Ela volta para a lista do que falta resolver.', 'Devolver')); } }
      j = K.janela('Pendência', [el('p', {}, el('strong', {}, p.oQue)), K.fichas([['Situação', etiquetaPendencia(p)], ['Origem', p.assunto], ['Responsável', p.equipeNome], ['Prazo', data(p.prazo)], ['O que foi feito', p.solucao], ['Resolvida', p.resolvidoEm ? K.formato.dataHora(p.resolvidoEm) + ', por ' + p.resolvidoPor : ''], ['Motivo', p.motivo]]), (p.fotos || []).length ? K.fotos(p.fotos, { imagem: function (id) { return K.api('pendencias.imagem', { id: id }); }, auto: true }) : null, b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null]);
    }
    function resolver(p, feito) {
      var fotos = [], lugarFotos = el('div'), bt = K.botaoFoto('Tirar foto', function (u) { if (fotos.length >= 3) return K.aviso('Até 3 fotos.', true); fotos.push({ ref: 'p' + Date.now() + Math.random().toString(36).slice(2, 8), local: u }); desenhar(); });
      function desenhar() { lugarFotos.replaceChildren(fotos.length ? K.fotos(fotos, { tirar: function (ref) { fotos = fotos.filter(function (f) { return f.ref !== ref; }); desenhar(); } }) : ''); }
      K.editar({ titulo: 'Resolver pendência', antes: el('p', {}, p.oQue), rota: 'pendencias.resolver', acao: 'Marcar como resolvida', feito: 'Pendência resolvida.', aoSalvar: feito, preparar: function (d) { return { id: p.id, solucao: d.solucao, fotos: fotos.map(function (f) { return { ref: f.ref, base64: f.local.slice(f.local.indexOf(',') + 1) }; }) }; }, campos: [{ nome: 'solucao', rotulo: 'O que foi feito', tipo: 'area', obrigatorio: true, limite: 500 }, { nome: 'fotos', rotulo: 'Foto da solução', tipo: 'proprio', criar: function () { return { elemento: el('div', { class: 'pilha', tabindex: '-1' }, lugarFotos, el('div', {}, bt)), ler: function () { return fotos.length; } }; } }] });
    }
  }

  /* ---------- Modelos ---------- */
  function quando(m) { var r = m.repetir || {}; return r.cada === 'DIA' ? 'Todos os dias' : r.cada === 'SEMANA' ? r.dias.map(function (d) { return SEMANA[d]; }).join(', ') : r.cada === 'MES' ? 'Todo dia ' + r.dia : ''; }
  function telaModelos(area) {
    var o = null, atualizar;
    area.append(K.topo('Modelos de checklist', 'As perguntas de cada conferência da empresa.', K.botao('Novo modelo', function () { if (o) editor(); }, 'principal')));
    atualizar = K.carregar(area, function () { return K.api('checklists.modelos'); }, function (r) { o = r; var usos = {}; r.usos.forEach(function (u) { usos[u.valor] = u.rotulo; });
      return K.lista({ itens: r.modelos, nome: ['modelo', 'modelos'], aoAbrir: editor, vazio: { titulo: 'Nenhum modelo', texto: 'Exemplo: abertura da loja, limpeza da cozinha, entrega do serviço.', acao: { texto: 'Novo modelo', fn: function () { editor(); } } }, colunas: [{ rotulo: 'Modelo', valor: function (m) { return m.nome; } }, { rotulo: 'Perguntas', numero: true, valor: function (m) { return String(m.itens.length); } }, { rotulo: 'Quando', valor: function (m) { return m.uso ? usos[m.uso] || 'Recurso desligado' : quando(m) || 'Quando precisar'; } }, { rotulo: 'Situação', valor: function (m) { return m.ativo ? K.etiqueta('Ativo', 'certo') : K.etiqueta('Desativado'); } }] }); });
    function opcoes(x) { return Object.keys(x).map(function (k) { return { valor: k, rotulo: x[k] }; }); }
    function editor(m) {
      var r = m && m.repetir || {}, itens = m ? JSON.parse(JSON.stringify(m.itens)) : [];
      K.editar({ titulo: m ? m.nome : 'Novo modelo', larga: true, rota: 'checklists.modeloSalvar', acao: 'Salvar modelo', feito: 'Modelo salvo.', aoSalvar: atualizar, antes: m ? el('p', { class: 'vago' }, 'Checklists que já começaram mantêm as perguntas que tinham.') : null, valores: m ? { nome: m.nome, descricao: m.descricao, uso: m.uso, cada: r.cada || 'NUNCA', dias: (r.dias || []).map(String), dia: r.dia, equipeId: m.equipeId, ativo: m.ativo, itens: itens } : { cada: 'NUNCA', ativo: true, dia: 1 },
        preparar: function (d) { return { id: m && m.id, nome: d.nome, descricao: d.descricao, uso: d.uso || '', equipeId: d.equipeId, ativo: d.ativo, itens: d.itens, repetir: { cada: d.uso ? 'NUNCA' : d.cada, dias: d.dias.map(Number), dia: d.dia } }; },
        campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'descricao', rotulo: 'Para que serve', limite: 300 }, { nome: 'itens', rotulo: 'Perguntas', tipo: 'proprio', criar: function () { return perguntas(itens); } }].concat(o.usos.length ? [{ nome: 'uso', rotulo: 'Usar sozinho em', opcoes: o.usos, ajuda: 'Em branco: começa pela tela Checklists ou pela repetição.' }] : [], [{ nome: 'cada', rotulo: 'Repetição', meia: true, obrigatorio: true, opcoes: opcoes(o.cada), quando: function (d) { return !d.uso; } }, { nome: 'dia', rotulo: 'Dia do mês', tipo: 'inteiro', meia: true, obrigatorio: true, quando: function (d) { return !d.uso && d.cada === 'MES'; } }, { nome: 'dias', rotulo: 'Dias da semana', tipo: 'marcas', opcoes: SEMANA.map(function (s, n) { return { valor: String(n), rotulo: s }; }), quando: function (d) { return !d.uso && d.cada === 'SEMANA'; } }], responsavel(o), [{ nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }]) });
    }
    function perguntas(itens) {
      var corpo = el('ol', { class: 'ck-perguntas' });
      function desenhar() {
        corpo.replaceChildren.apply(corpo, itens.map(function (i, n) {
          return el('li', {}, el('span', {}, i.texto, el('small', {}, [i.secao, o.tipos[i.tipo], i.obrigatoria ? 'obrigatória' : '', i.foto && i.foto !== 'NUNCA' ? 'foto exigida' : '', i.seItem ? 'com condição' : '', i.interno ? 'interna' : ''].filter(Boolean).join(', '))), el('span', { class: 'lado' }, n ? K.botaoIcone('subir', 'Mover para cima: ' + i.texto, function () { if (i.seItem === itens[n - 1].id) return K.aviso('Esta pergunta depende da anterior.', true); itens.splice(n - 1, 0, itens.splice(n, 1)[0]); desenhar(); }) : null, K.botao('Alterar', function () { pergunta(i); }, 'liso'), K.botaoIcone('fechar', 'Remover: ' + i.texto, function () { if (itens.some(function (x) { return x.seItem === i.id; })) return K.aviso('Outra pergunta depende desta. Mude a condição dela antes.', true); itens.splice(n, 1); desenhar(); })));
        }));
      }
      function valores(i) { return !i ? [] : i.tipo === 'CONFORME' ? opcoes(RESP) : i.tipo === 'SIM_NAO' ? [{ valor: 'SIM', rotulo: 'Sim' }, { valor: 'NAO', rotulo: 'Não' }] : i.tipo === 'ESCOLHA' ? i.opcoes.map(function (x) { return { valor: x, rotulo: x }; }) : []; }
      function pergunta(i) {
        var n = i ? itens.indexOf(i) : itens.length, pais = itens.slice(0, n).filter(function (x) { return valores(x).length; }), conds = [], ultima = itens[itens.length - 1], j;
        pais.forEach(function (p) { valores(p).forEach(function (v) { conds.push({ valor: p.id + '|' + v.valor, rotulo: p.texto + ': ' + v.rotulo }); }); });
        function tipo() { var t = Array.prototype.slice.call(arguments); return function (d) { return t.indexOf(d.tipo) >= 0; }; }
        var f = K.formulario([{ nome: 'texto', rotulo: 'Pergunta', obrigatorio: true, limite: 200 }, { nome: 'tipo', rotulo: 'Resposta', meia: true, obrigatorio: true, opcoes: opcoes(o.tipos) }, { nome: 'secao', rotulo: 'Parte', meia: true, limite: 60, sugestoes: itens.map(function (x) { return x.secao; }).filter(function (s, k, a) { return s && a.indexOf(s) === k; }), ajuda: 'Junta as perguntas de um mesmo assunto.' }, { nome: 'opcoes', rotulo: 'Opções', obrigatorio: true, quando: tipo('ESCOLHA'), ajuda: 'Separe por vírgula.' }, { nome: 'min', rotulo: 'Mínimo aceito', tipo: 'numero', meia: true, quando: tipo('NUMERO') }, { nome: 'max', rotulo: 'Máximo aceito', tipo: 'numero', meia: true, quando: tipo('NUMERO') }, { nome: 'unidade', rotulo: 'Unidade', meia: true, limite: 15, quando: tipo('NUMERO') },
          { nome: 'peso', rotulo: 'Peso na nota', tipo: 'inteiro', meia: true, quando: tipo('CONFORME', 'NUMERO'), ajuda: 'De 0 a 10.' }, { nome: 'foto', rotulo: 'Foto', meia: true, obrigatorio: true, opcoes: opcoes(o.fotos), quando: function (d) { return d.tipo !== 'FOTO' && d.tipo !== 'ASSINATURA'; } }, { nome: 'condicao', rotulo: 'Só aparece se', opcoes: conds, quando: function () { return conds.length > 0; }, ajuda: 'Em branco: aparece sempre.' }, { nome: 'ajuda', rotulo: 'Orientação para quem preenche', limite: 300 }, { nome: 'obrigatoria', rotulo: 'Resposta obrigatória', tipo: 'booleano', meia: true }, { nome: 'interno', rotulo: 'Interna: o cliente não vê', tipo: 'booleano', meia: true }],
          { valores: i ? Object.assign({}, i, { opcoes: (i.opcoes || []).join(', '), condicao: i.seItem ? i.seItem + '|' + i.seValor : '', foto: i.foto || 'NUNCA' }) : { tipo: 'CONFORME', secao: ultima ? ultima.secao : '', peso: 1, foto: 'NUNCA', obrigatoria: true }, acao: i ? 'Aplicar' : 'Adicionar pergunta', enviar: function (d) {
            var c = d.condicao ? d.condicao.split('|') : [], x = { id: i ? i.id : Math.random().toString(36).slice(2, 10).padEnd(8, '0'), texto: d.texto, tipo: d.tipo, secao: d.secao, ajuda: d.ajuda, obrigatoria: d.obrigatoria, interno: d.interno, foto: d.foto, peso: d.peso, unidade: d.unidade, min: d.min === '' ? null : K.lerNumero(d.min), max: d.max === '' ? null : K.lerNumero(d.max), opcoes: d.opcoes.split(',').map(function (s) { return s.trim(); }).filter(Boolean), seItem: c[0] || '', seValor: c.slice(1).join('|') };
            if (i) itens[n] = x; else itens.push(x); desenhar(); j.fechar();
          } });
        j = K.janela(i ? 'Alterar pergunta' : 'Nova pergunta', f);
      }
      desenhar();
      return { elemento: el('div', { tabindex: '-1' }, corpo, K.botao('Adicionar pergunta', function () { pergunta(); }, 'liso')), ler: function () { return itens.slice(); } };
    }
  }

  K.modulo({ nome: 'checklist', tabelas: { CHECKLIST_MODELOS: 'Modelos de checklist', CHECKLISTS: 'Checklists', CHECKLIST_PENDENCIAS: 'Pendências' }, acoes: { RESPONDER: 'Respondeu', FOTO: 'Enviou foto', TIRAR_FOTO: 'Tirou foto', RESOLVER: 'Resolveu', CONFERIR: 'Conferiu', DEVOLVER: 'Devolveu' }, telas: [
    { rota: 'checklists', grupo: 'Conferência', titulo: 'Checklists', icone: 'conferir', mostrar: telaChecklists }, { rota: 'pendencias', grupo: 'Conferência', titulo: 'Pendências', icone: 'pendencia', mostrar: telaPendencias }, { rota: 'checklist-modelos', grupo: 'Conferência', titulo: 'Modelos de checklist', icone: 'modelo', perfis: ['ADMIN'], mostrar: telaModelos }] });
})();
