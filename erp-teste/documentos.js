/* documentos.js — modelos, preenchimento, emissão em PDF e via assinada. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  var SITUACAO = { RASCUNHO: ['Rascunho', 'alerta'], EMITIDO: ['Emitido', ''], ASSINADO: ['Assinado', 'certo'], CANCELADO: ['Cancelado', 'erro'] };
  var LIMITE = 10 * 1024 * 1024, TEXTO_MAX = 30000;
  function erro(e) { K.aviso(e.message, true); }
  function etiqueta(x) { var s = SITUACAO[x.situacao]; return el('span', { class: 'etiqueta ' + s[1] }, s[0]); }
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }
  function resumo(x) { return { id: x.id, titulo: x.titulo, clienteId: x.clienteId, clienteNome: x.clienteNome, data: x.data, situacao: x.situacao }; }

  /** As mesmas regras do PDF: "# " título, "## " subtítulo, "---" linha; linha em branco separa parágrafos. */
  function folha(texto) {
    var partes = [], p = [];
    function trecho(l) { return l.split(/(\[A PREENCHER[^\]]*\])/).map(function (t) { return /^\[A PREENCHER/.test(t) ? el('mark', {}, t) : t; }); }
    function fechar() { if (p.length) partes.push(el('p', {}, p.map(function (l, i) { return [i ? el('br') : null, trecho(l)]; }))); p = []; }
    texto.replace(/\r/g, '').split('\n').forEach(function (l) {
      var m = /^(##?) +(.+)$/.exec(l);
      if (m) { fechar(); partes.push(el(m[1] === '#' ? 'h3' : 'h4', {}, trecho(m[2]))); }
      else if (/^-{3,}\s*$/.test(l)) { fechar(); partes.push(el('hr')); }
      else if (l.trim()) p.push(l); else fechar();
    });
    fechar();
    return el('div', { class: 'folha', tabindex: '0', role: 'document', 'aria-label': 'Texto do documento' }, partes);
  }

  function baixar(id, assinado) {
    return function (ev) {
      K.ocupar(ev.currentTarget, function () {
        return K.api('documentos.arquivo', { id: id, assinado: !!assinado }).then(function (a) {
          var bytes = Uint8Array.from(atob(a.base64), function (c) { return c.charCodeAt(0); }), url = URL.createObjectURL(new Blob([bytes], { type: a.tipo }));
          var link = el('a', { href: url, download: a.nome, hidden: true }); document.body.append(link); link.click(); link.remove();
          setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        }).catch(erro);
      });
    };
  }

  /* ---------- Documento ---------- */
  function abrir(id, tabela) {
    var espera = K.janela('Documento', el('p', { role: 'status' }, 'Carregando…'));
    return K.api('documentos.obter', { id: id }).then(function (x) { if (!espera.elemento.isConnected) return; espera.fechar(); mostrar(x, tabela); }).catch(function (e) { espera.fechar(); erro(e); });
  }
  function mostrar(x, tabela) {
    var admin = K.pode('documentos', 'TUDO'), botoes = [], j;
    function mudou(n, texto) { n.clienteWhatsapp = x.clienteWhatsapp; tabela.trocar(resumo(n)); K.aviso(texto); j.fechar(); mostrar(n, tabela); }
    if (x.situacao === 'RASCUNHO') {
      var emitir = K.gravador('documentos.emitir'), excluir = K.gravador('documentos.excluir');
      botoes.push(K.botao('Emitir', function (ev) {
        var b = ev.currentTarget;
        K.confirmar('Emitir o documento?', 'O PDF é gerado e o texto não poderá mais ser alterado. Confira antes de emitir.', 'Emitir').then(function (sim) { if (sim) K.ocupar(b, function () { return emitir({ id: x.id }).then(function (n) { mudou(n, 'Documento emitido.'); }).catch(erro); }); });
      }, 'principal'), K.botao('Editar o texto', function () { j.fechar(); editarTexto(x, tabela); }), K.botao('Excluir rascunho', function (ev) {
        var b = ev.currentTarget;
        K.confirmar('Excluir o rascunho?', x.titulo + ', de ' + x.clienteNome + '.', 'Excluir', true).then(function (sim) { if (sim) K.ocupar(b, function () { return excluir({ id: x.id }).then(function () { j.fechar(); tabela.retirar(x.id); K.aviso('Rascunho excluído.'); }).catch(erro); }); });
      }, 'perigo'));
      if (x.pendentes.length) botoes[0].disabled = true;
    } else {
      botoes.push(K.botao('Baixar o PDF', baixar(x.id), x.assinadoId ? '' : 'principal'));
      if (x.assinadoId) botoes.unshift(K.botao('Baixar a via assinada', baixar(x.id, true), 'principal'));
      if (x.situacao !== 'CANCELADO') {
        if (x.clienteWhatsapp) botoes.push(el('a', { class: 'botao', target: '_blank', rel: 'noopener', href: 'https://wa.me/' + x.clienteWhatsapp + '?text=' + encodeURIComponent('Olá, ' + x.clienteNome.split(' ')[0] + '! Segue o documento "' + x.titulo + '", ' + x.id + '. ' + window.MARCA.nome) }, 'Abrir no WhatsApp'));
        botoes.push(K.botao(x.assinadoId ? 'Trocar a via assinada' : 'Anexar a via assinada', function () { j.fechar(); anexar(x, tabela, mudou); }));
        if (admin) botoes.push(K.botao('Cancelar documento', function () {
          var gravar = K.gravador('documentos.cancelar'); j.fechar();
          var c = K.janela('Cancelar documento', [el('p', {}, x.titulo + ', de ' + x.clienteNome + '. O registro e os arquivos continuam guardados.'), K.formulario([{ nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 300 }], { acao: 'Cancelar documento', enviar: function (d) { return gravar({ id: x.id, motivo: d.motivo }).then(function (n) { c.fechar(); mudou(n, 'Documento cancelado.'); }); } })]);
        }, 'perigo'));
      }
    }
    j = K.janela(x.titulo, [
      el('dl', { class: 'fichas' }, [['Cliente', x.clienteNome], ['Número', x.id], ['Data', data(x.data)], ['Situação', etiqueta(x)], x.motivo ? ['Motivo', x.motivo] : null].filter(Boolean).map(function (f) { return [el('dt', {}, f[0]), el('dd', {}, f[1])]; })),
      x.pendentes.length ? el('p', { class: 'recado alerta' }, 'Falta preencher: ' + x.pendentes.join(', ') + '. Complete no texto para poder emitir.') : null,
      el('div', { class: 'acoes', style: 'justify-content:flex-start' }, botoes),
      x.situacao !== 'RASCUNHO' && x.situacao !== 'CANCELADO' && x.clienteWhatsapp ? el('p', { class: 'ajuda' }, 'O WhatsApp abre com a mensagem pronta; anexe o PDF baixado na conversa.') : null,
      folha(x.texto)]);
  }

  function editarTexto(x, tabela) {
    var j, gravar = K.gravador('documentos.salvar'), f = K.formulario([{ nome: 'titulo', rotulo: 'Título', obrigatorio: true, limite: 150 }, campoTexto()], { valores: x, acao: 'Salvar rascunho', enviar: function (d) {
      return gravar(Object.assign(x.id ? { id: x.id } : { clienteId: x.clienteId, modeloId: x.modeloId, data: x.data, campos: x.campos }, d)).then(function (n) { n.clienteWhatsapp = x.clienteWhatsapp; tabela.trocar(resumo(n)); j.fechar(); K.aviso('Rascunho salvo.'); return x.id ? mostrar(n, tabela) : abrir(n.id, tabela); });
    } });
    j = K.janela(x.id ? 'Editar o texto' : 'Conferir o texto', [x.pendentes && x.pendentes.length ? el('p', { class: 'recado alerta' }, 'Falta preencher: ' + x.pendentes.join(', ') + '. Procure por [A PREENCHER] no texto.') : null, f],
      { podeFechar: function () { return !x.id || f.alterado() ? K.confirmar('Descartar o que foi feito?', 'O rascunho ainda não foi salvo.', 'Descartar', true) : true; } });
  }
  function campoTexto(ajuda) { return { nome: 'texto', rotulo: 'Texto', tipo: 'area', obrigatorio: true, limite: TEXTO_MAX, ajuda: (ajuda ? ajuda + ' ' : '') + 'Comece a linha com # para título e ## para subtítulo. Uma linha com --- faz um traço.' }; }

  function anexar(x, tabela, mudou) {
    var gravar = K.gravador('documentos.anexarAssinado'), recado = el('p', { class: 'recado', role: 'alert', hidden: true }), campo = el('input', { type: 'file', class: 'entrada', id: 'doc-assinado', accept: 'application/pdf,image/png,image/jpeg' });
    function falhou(t) { recado.textContent = t; recado.hidden = false; }
    var j = K.janela('Via assinada', [el('p', {}, x.titulo + ', de ' + x.clienteNome + '. ' + (x.assinadoId ? 'O arquivo novo passa a valer no lugar do atual.' : 'Envie o documento digitalizado ou com assinatura eletrônica.')),
      el('div', { class: 'campo' }, el('label', { for: 'doc-assinado' }, 'Arquivo'), campo, el('p', { class: 'ajuda' }, 'PDF, JPG ou PNG, com até 10 MB.')), recado,
      el('div', { class: 'acoes' }, K.botao('Anexar', function (ev) {
        var a = campo.files[0]; recado.hidden = true;
        if (!a) return falhou('Escolha o arquivo.');
        if (['application/pdf', 'image/png', 'image/jpeg'].indexOf(a.type) < 0) return falhou('Use um arquivo PDF, JPG ou PNG.');
        if (a.size > LIMITE) return falhou('O arquivo tem mais de 10 MB. Digitalize com qualidade menor.');
        K.ocupar(ev.currentTarget, function () {
          return new Promise(function (ok, nao) { var l = new FileReader(); l.onload = function () { ok(l.result.slice(l.result.indexOf(',') + 1)); }; l.onerror = function () { nao(new Error('Não foi possível ler o arquivo.')); }; l.readAsDataURL(a); })
            .then(function (b64) { return gravar({ id: x.id, tipo: a.type, base64: b64 }); }).then(function (n) { j.fechar(); mudou(n, 'Via assinada anexada.'); }).catch(function (e) { falhou(e.message); });
        });
      }, 'principal'))]);
  }

  /* ---------- Novo: cliente e modelo, depois o que falta, depois o texto ---------- */
  function novo(tabela) {
    var espera = K.janela('Novo documento', el('p', { role: 'status' }, 'Carregando clientes e modelos…'));
    Promise.all([K.api('clientes.listar'), K.api('modelosDocumento.listar')]).then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var modelos = r[1].filter(function (m) { return m.ativo; }), porTexto = {};
      if (!modelos.length) return K.aviso('Cadastre um modelo antes de criar o documento.', true);
      if (!r[0].length) return K.aviso('Cadastre o cliente antes de criar o documento.', true);
      r[0].forEach(function (c) { porTexto[c.nome + (c.whatsapp ? ', ' + K.formato.telefone(c.whatsapp) : ' (' + c.id + ')')] = c; });
      var j = K.janela('Novo documento', K.formulario([
        { nome: 'cliente', rotulo: 'Cliente', obrigatorio: true, limite: 160, sugestoes: Object.keys(porTexto).sort(), ajuda: 'Escolha na lista. Cliente novo é cadastrado em Clientes.' },
        { nome: 'modeloId', rotulo: 'Modelo', obrigatorio: true, opcoes: modelos.map(function (m) { return { valor: m.id, rotulo: m.nome }; }) }, { nome: 'data', rotulo: 'Data do documento', tipo: 'data', obrigatorio: true }
      ], { valores: { data: hoje(), modeloId: modelos.length === 1 ? modelos[0].id : '' }, acao: 'Continuar', enviar: function (d) {
        var c = porTexto[d.cliente], e;
        if (!c) { e = new Error('Cliente: escolha um nome da lista.'); e.codigo = 'VALIDACAO'; throw e; }
        var pedido = { clienteId: c.id, modeloId: d.modeloId, data: d.data };
        return K.api('documentos.preparar', pedido).then(function (p) { return p.campos.length ? (j.fechar(), perguntar(pedido, p, tabela)) : montar(pedido, {}, tabela).then(j.fechar); });
      } }));
    }).catch(function (e) { espera.fechar(); erro(e); });
  }
  function perguntar(pedido, p, tabela) {
    var valores = {}, campos = p.campos.map(function (c, i) { valores['c' + i] = c.valor; return { nome: 'c' + i, rotulo: c.rotulo, limite: 2000 }; });
    var j = K.janela(p.titulo + ' para ' + p.clienteNome, [el('p', { class: 'vago' }, 'O que ficar em branco aparece marcado no texto, para completar depois.'), K.formulario(campos, { valores: valores, acao: 'Montar o texto', enviar: function (d) {
      var v = {}; p.campos.forEach(function (c, i) { v[c.chave] = d['c' + i]; });
      return montar(pedido, v, tabela).then(j.fechar);
    } })]);
  }
  function montar(pedido, campos, tabela) {
    return K.api('documentos.montar', Object.assign({ campos: campos }, pedido)).then(function (m) { editarTexto(Object.assign({ campos: campos, titulo: m.titulo, texto: m.texto, pendentes: m.pendentes }, pedido), tabela); });
  }

  /* ---------- Tela ---------- */
  function tela(area) {
    var visita = area.dataset.visita, lista = el('section', { 'data-visita': visita });
    area.append(K.topo('Documentos', '', K.botao('Novo documento', function () { novo(tabela); }, 'principal')), lista);
    var tabela = K.registros(lista, { buscar: function () { return K.api('documentos.listar'); }, ordenar: function (a, b) { return a.data + a.id < b.data + b.id ? 1 : -1; }, lista: {
      nome: ['documento', 'documentos'], buscar: true, aoAbrir: function (x) { abrir(x.id, tabela); }, vazio: { titulo: 'Nenhum documento', texto: 'Escolha um cliente e um modelo: o sistema preenche os dados que já conhece.' }, colunas: [
        { rotulo: 'Cliente', valor: function (x) { return x.clienteNome; } }, { rotulo: 'Documento', valor: function (x) { return x.titulo; } }, { rotulo: 'Número', valor: function (x) { return x.id; } }, { rotulo: 'Data', valor: function (x) { return data(x.data); } }, { rotulo: 'Situação', valor: etiqueta }] } });
    if (K.usuario().perfil !== 'ADMIN') return;
    var modelos = el('section', { class: 'pilha', style: 'margin-top:2.5rem', 'data-visita': visita });
    function abrirModelo(m) {
      K.editar({ titulo: m ? m.nome : 'Novo modelo', rota: 'modelosDocumento.salvar', acao: 'Salvar modelo', feito: 'Modelo salvo.', valores: m || { ativo: true, ordem: 0 }, aoSalvar: function (r) { catalogo.trocar(r); }, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 },
        campoTexto('Entre chaves, o sistema preenche: {nome} {whatsapp} {email} {empresa} {endereco_empresa} {cidade} {data} {data_extenso} {numero}. Qualquer outro nome, como {valor} ou {CPF do cliente}, é perguntado na hora; os que terminam com "do cliente" ficam lembrados. Contratos devem ser revisados por um advogado antes do uso.'),
        { nome: 'ordem', rotulo: 'Ordem', tipo: 'inteiro', obrigatorio: true, ajuda: 'Os números menores aparecem primeiro.' }, { nome: 'ativo', rotulo: 'Disponível para uso', tipo: 'booleano' }] });
    }
    modelos.append(el('div', { class: 'topo', style: 'margin:0' }, el('h2', {}, 'Modelos'), K.botao('Novo modelo', function () { abrirModelo(); })));
    area.append(modelos);
    var catalogo = K.registros(modelos, { buscar: function () { return K.api('modelosDocumento.listar'); }, ordenar: function (a, b) { return a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: { nome: ['modelo', 'modelos'], aoAbrir: abrirModelo, vazio: { titulo: 'Nenhum modelo cadastrado', texto: 'Escreva o texto uma vez e use com qualquer cliente: recibo, declaração, contrato.' }, colunas: [
      { rotulo: 'Nome', valor: function (m) { return m.nome; } }, { rotulo: 'Versão', valor: function (m) { return String(m.versao); } }, { rotulo: 'Uso', valor: function (m) { return el('span', { class: 'etiqueta ' + (m.ativo ? 'certo' : '') }, m.ativo ? 'Disponível' : 'Fora de uso'); } }] } });
  }
  K.modulo({ nome: 'documentos', tabelas: { DOCUMENTOS: 'Documentos', MODELOS_DOCUMENTO: 'Modelos de documento' }, acoes: { EMITIR: 'Emitiu', ASSINAR: 'Anexou a via assinada' }, telas: [{ rota: 'documentos', grupo: 'Cadastros', titulo: 'Documentos', icone: 'arquivo', mostrar: tela }] });
})();
