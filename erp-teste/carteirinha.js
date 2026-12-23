/* carteirinha.js — emissão, foto, impressão e segunda via. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data, SIT = { ATIVA: ['Válida', 'certo'], VENCIDA: ['Vencida', 'erro'], SUSPENSA: ['Suspensa', 'alerta'], CANCELADA: ['Cancelada', ''] };
  function etiqueta(c) { return K.etiqueta(SIT[c.situacao][0], SIT[c.situacao][1]); }
  function cartao(c) { return K.cartao({ titulo: K.ajuste('carteirinha.titulo'), nome: c.clienteNome, numero: c.numero, categoria: c.categoria, validade: c.validade, foto: c.foto }, K.linkPublico('carteirinha/' + c.token)); }
  /** Recorta no formato 3x4 e reduz, para caber no cadastro. */
  function reduzir(a) {
    return K.lerArquivo(a).then(function (l) { return new Promise(function (ok, nao) { // data: e não blob:, que a política do site bloqueia
      var i = new Image(); i.onerror = function () { nao(erro('Foto: envie uma imagem JPG ou PNG.')); };
      i.onload = function () { var c = document.createElement('canvas'), e = Math.max(210 / i.width, 280 / i.height); c.width = 210; c.height = 280; var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, 210, 280); x.drawImage(i, (210 - i.width * e) / 2, (280 - i.height * e) / 3, i.width * e, i.height * e); var q = 0.85, r; do { r = c.toDataURL('image/jpeg', q); q -= 0.1; } while (r.length > 38000 && q > 0.2); ok(r); }; i.src = 'data:' + l.tipo + ';base64,' + l.base64;
    }); });
  }
  function erro(m) { var e = new Error(m); e.codigo = 'VALIDACAO'; return e; }
  function campos(nova, o) { return (nova ? [{ nome: 'clienteId', rotulo: 'Pessoa', tipo: 'busca', obrigatorio: true, itens: o.pessoas.map(function (p) { return { id: p.id, nome: p.nome, detalhe: K.formato.telefone(p.whatsapp) }; }) }] : []).concat([{ nome: 'categoria', rotulo: 'Categoria', limite: 40, meia: true, sugestoes: o.categorias, ajuda: 'Efetivo, dependente, honorário.' }, { nome: 'validade', rotulo: 'Válida até', tipo: 'data', meia: true, obrigatorio: !nova, ajuda: nova ? 'Em branco: ' + o.meses + ' meses.' : '' }], nova ? [{ nome: 'numero', rotulo: 'Número', tipo: 'inteiro', ajuda: 'Em branco: o próximo.' }] : [], [K.campoArquivo({ nome: 'arquivo', rotulo: 'Foto', tipos: ['image/jpeg', 'image/png'], ajuda: 'O sistema recorta no formato 3x4.' })]); }
  function comFoto(id) { return function (d) { var a = d.arquivo; delete d.arquivo; if (id) d.id = id; return a ? reduzir(a).then(function (f) { d.foto = f; return d; }) : d; }; }

  function tela(area) {
    var o = null, lugar = el('div'), pode = K.pode('carteirinha', 'EDITAR');
    area.append(K.topo(K.termo('Carteirinhas'), '', el('div', { class: 'acoes' }, K.botao('Imprimir várias', varias), pode ? K.botao('Emitir carteirinha', nova, 'principal') : null)));
    var atualizar = K.carregar(area, function () { return K.api('carteirinhas.listar'); }, function (r) { o = r; o.categorias = r.itens.map(function (c) { return c.categoria; }).filter(function (c, i, a) { return c && a.indexOf(c) === i; }); desenhar(); return lugar; });
    function desenhar() { lugar.replaceChildren(K.lista({ itens: o.itens, nome: ['carteirinha', 'carteirinhas'], buscar: true, aoAbrir: function (c) { abrir(c.id); }, vazio: { titulo: 'Nenhuma carteirinha', texto: 'Emita a primeira para alguém do cadastro.', acao: pode ? { texto: 'Emitir carteirinha', fn: nova } : null }, colunas: [{ rotulo: 'Nome', valor: function (c) { return c.clienteNome; } }, { rotulo: 'Número', numero: true, valor: function (c) { return String(c.numero); } }, { rotulo: 'Categoria', valor: function (c) { return c.categoria; } }, { rotulo: 'Válida até', curto: true, valor: function (c) { return data(c.validade); } }, { rotulo: 'Situação', valor: etiqueta }] })); }
    function nova() { if (!o) return; if (!o.pessoas.length) return K.aviso('Cadastre a pessoa antes, em ' + K.termo('Clientes') + '.', true); K.editar({ titulo: 'Emitir carteirinha', rota: 'carteirinhas.emitir', acao: 'Emitir', feito: 'Carteirinha emitida.', campos: campos(true, o), preparar: comFoto(), aoSalvar: function (c) { atualizar(); abrir(c.id); } }); }
    function abrir(id) {
      K.detalhe('Carteirinha', function () { return K.api('carteirinhas.obter', { id: id }); }, function (c, j) {
        var b = [], url = K.linkPublico('carteirinha/' + c.token), viva = c.situacao !== 'CANCELADA'; function mudou(texto) { return function (n) { j.mostrar(n); atualizar(); K.aviso(texto); }; }
        if (viva) b.push(K.botao('Imprimir', function () { K.imprimir(cartao(c)); }, 'principal'), K.botao('Copiar o link', function () { K.copiar(url); }), K.botao('Ver a conferência', function () { K.verPublico('carteirinha/' + c.token); }));
        if (pode && viva) b.push(K.botao('Alterar', function () { K.editar({ titulo: 'Alterar carteirinha', rota: 'carteirinhas.alterar', acao: 'Salvar', feito: 'Carteirinha salva.', valores: { categoria: c.categoria, validade: c.validade }, campos: campos(false, o), preparar: comFoto(c.id), aoSalvar: mudou('Carteirinha salva.') }); }));
        if (pode && (c.situacao === 'ATIVA' || c.situacao === 'VENCIDA')) b.push(K.botao('Renovar', K.executar('carteirinhas.renovar', { id: c.id }, mudou('Validade renovada.'))), K.botao('Segunda via', function () { K.confirmar('Emitir a segunda via?', 'O QR Code anterior deixa de valer.', 'Emitir segunda via').then(function (s) { if (s) K.executar('carteirinhas.renovar', { id: c.id, novaVia: true }, mudou('Segunda via emitida.'))({ currentTarget: el('button') }); }); }), K.botao('Suspender', motivo('SUSPENSA', 'Suspender a carteirinha?', 'Suspender')));
        if (pode && c.situacao === 'SUSPENSA') b.push(K.botao('Liberar', K.executar('carteirinhas.situacao', { id: c.id, para: 'ATIVA' }, mudou('Carteirinha liberada.')), 'principal'));
        if (pode && viva) b.push(K.botao('Cancelar carteirinha', motivo('CANCELADA', 'Cancelar a carteirinha?', 'Cancelar carteirinha'), 'perigo'));
        function motivo(para, t, acao) { return function () { K.pedirMotivo({ titulo: t, texto: 'Quem ler o QR Code vê que ela não vale.', rota: 'carteirinhas.situacao', dados: { id: c.id, para: para }, acao: acao, feito: mudou('Situação atualizada.') }); }; }
        return [cartao(c), K.fichas([['Situação', etiqueta(c)], ['Emitida em', data(c.emitida)], ['Via', c.via > 1 ? String(c.via) + 'ª' : ''], ['Motivo', c.motivo]]), el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b)];
      });
    }
    function varias(ev) {
      var l = o ? o.itens.filter(function (c) { return c.situacao === 'ATIVA'; }) : []; if (!l.length) return K.aviso('Nenhuma carteirinha válida para imprimir.', true);
      K.janela('Imprimir várias', K.formulario([{ nome: 'ids', rotulo: 'Quais', tipo: 'marcas', opcoes: l.map(function (c) { return { valor: c.id, rotulo: c.clienteNome }; }) }], { valores: { ids: [] }, acao: 'Imprimir', enviar: function (d) {
        if (!d.ids.length || d.ids.length > 30) throw erro('Quais: marque de 1 a 30.');
        return Promise.all(d.ids.map(function (id) { return K.api('carteirinhas.obter', { id: id }); })).then(function (cs) { K.imprimir(el('div', { class: 'folha-cartoes' }, cs.map(cartao)), 'A4', '14mm'); });
      } }));
    }
  }
  K.modulo({ nome: 'carteirinha', tabelas: { CARTEIRINHAS: 'Carteirinhas' }, acoes: { SEGUNDA_VIA: 'Emitiu segunda via', RENOVAR: 'Renovou' }, telas: [{ rota: 'carteirinhas', grupo: 'Cadastros', titulo: 'Carteirinhas', icone: 'carteirinha', mostrar: tela }] });
})();
