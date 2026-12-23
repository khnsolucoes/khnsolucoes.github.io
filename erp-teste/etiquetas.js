/* etiquetas.js — folhas de etiquetas em A4, com posição inicial para aproveitar a folha já usada. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  // Medidas em milímetros. Conferir sempre com a embalagem: as marcas variam alguns décimos.
  var FOLHAS = [{ nome: '3 colunas x 11 linhas', largura: 63.5, altura: 25.4, colunas: 3, linhas: 11, esquerda: 7.2, topo: 8.8, entreColunas: 2.5, entreLinhas: 0 }, { nome: '2 colunas x 7 linhas', largura: 99, altura: 38.1, colunas: 2, linhas: 7, esquerda: 4.7, topo: 15.1, entreColunas: 2.6, entreLinhas: 0 }, { nome: '5 colunas x 13 linhas', largura: 38.1, altura: 21.2, colunas: 5, linhas: 13, esquerda: 4.7, topo: 10.7, entreColunas: 2.5, entreLinhas: 0 }];
  var MEDIDAS = [['largura', 'Largura da etiqueta'], ['altura', 'Altura da etiqueta'], ['colunas', 'Colunas'], ['linhas', 'Linhas'], ['esquerda', 'Margem esquerda'], ['topo', 'Margem de cima'], ['entreColunas', 'Espaço entre colunas'], ['entreLinhas', 'Espaço entre linhas']];

  function etiqueta(i, op, f) {
    var codigo = null, letra = Math.max(6, Math.min(11, f.altura / 3.4));
    if (op.codigo === 'QR') codigo = el('div', { class: 'e-qr' }, K.qr(i.codigo));
    else if (op.codigo === 'BARRAS') { try { codigo = el('div', { class: 'e-barras' }, K.barras(i.codigo), el('small', {}, i.codigo)); } catch (e) { codigo = el('div', { class: 'e-qr' }, K.qr(i.codigo)); } }
    return el('div', { class: 'etq' + (op.codigo === 'QR' ? ' lado-a-lado' : ''), style: 'font-size:' + letra.toFixed(1) + 'pt' }, el('div', { class: 'e-texto' }, el('strong', {}, i.texto), op.detalhe && i.detalhe ? el('small', {}, i.detalhe) : null, op.preco && i.preco ? el('b', {}, K.formato.dinheiro(i.preco)) : null, op.codigo === 'QR' ? el('small', {}, i.codigo) : null), codigo);
  }
  function folhas(lista, op, f, inicio) {
    var por = f.colunas * f.linhas, casas = new Array(inicio - 1).fill(null).concat(lista), r = [];
    for (var n = 0; n < casas.length; n += por) r.push(el('div', { class: 'folha-etq' }, casas.slice(n, n + por).map(function (i, k) {
      var c = k % f.colunas, l = Math.floor(k / f.colunas); if (!i) return null;
      return el('div', { class: 'casa-etq', style: 'left:' + (f.esquerda + c * (f.largura + f.entreColunas)).toFixed(2) + 'mm;top:' + (f.topo + l * (f.altura + f.entreLinhas)).toFixed(2) + 'mm;width:' + f.largura + 'mm;height:' + f.altura + 'mm' }, etiqueta(i, op, f));
    })));
    return r;
  }

  function tela(area) {
    area.append(K.topo('Etiquetas'));
    K.carregar(area, function () { return K.api('etiquetas.listar'); }, function (r) {
      var f = r.folha || FOLHAS[0], quantas = {}, inicio = 1, op = { codigo: 'BARRAS', preco: true, detalhe: false }, lista = r.listas[0], previa = el('div', { class: 'previa-etq' }), itens = el('div'), casas = el('div'), nomeFolha = el('span'), conta = el('p', { role: 'status', class: 'vago' });
      if (!lista) return el('div', { class: 'quadro estado' }, el('h2', {}, 'Nada para etiquetar'), el('p', {}, 'Ative Produtos ou Retiradas e devoluções em Recursos.'));
      function escolhidos() { var l = []; r.listas.forEach(function (x) { x.itens.forEach(function (i) { for (var n = 0; n < (quantas[i.id] || 0); n++) l.push(i); }); }); return l; }
      function atualizar() {
        var l = escolhidos(), por = f.colunas * f.linhas; nomeFolha.textContent = f.nome + ', ' + K.numero(f.largura) + ' × ' + K.numero(f.altura) + ' mm';
        previa.replaceChildren(el('div', { class: 'uma-etq', style: 'width:' + f.largura + 'mm;height:' + f.altura + 'mm' }, etiqueta(l[0] || lista.itens[0] || { texto: 'Exemplo', detalhe: '', preco: 10, codigo: '123' }, op, f)));
        if (inicio > por) inicio = 1;
        casas.replaceChildren(el('div', { class: 'casas', role: 'group', 'aria-label': 'Primeira etiqueta livre na folha', style: 'grid-template-columns:repeat(' + f.colunas + ',1.75rem)' }, Array.apply(null, Array(por)).map(function (x, n) { return el('button', { type: 'button', 'aria-label': 'Começar na linha ' + (Math.floor(n / f.colunas) + 1) + ', coluna ' + (n % f.colunas + 1), 'aria-pressed': String(n + 1 === inicio), class: n + 1 >= inicio && n + 1 < inicio + l.length ? 'cheia' : null, onclick: function () { inicio = n + 1; atualizar(); } }); })));
        var fs = Math.ceil((inicio - 1 + l.length) / por); conta.textContent = l.length ? l.length + (l.length === 1 ? ' etiqueta em ' : ' etiquetas em ') + fs + (fs === 1 ? ' folha.' : ' folhas.') : 'Informe quantas etiquetas de cada item.'; imprimir.disabled = !l.length;
      }
      function mostrarItens() {
        itens.replaceChildren(K.lista({ itens: lista.itens, nome: ['item', 'itens'], buscar: true, vazio: { titulo: 'Nenhum item', texto: 'Cadastre em ' + lista.titulo + '.' }, colunas: [{ rotulo: 'Item', valor: function (i) { return i.texto; } }, { rotulo: 'Código', valor: function (i) { return i.codigo; } }, { rotulo: 'Etiquetas', valor: function (i) { return el('input', { class: 'entrada quantas', inputmode: 'numeric', 'aria-label': 'Etiquetas de ' + i.texto, value: quantas[i.id] || '', oninput: function (ev) { quantas[i.id] = Math.min(500, Math.max(0, parseInt(ev.target.value, 10) || 0)); atualizar(); } }); } }] }));
      }
      var imprimir = K.botao('Imprimir', function () { var l = escolhidos(); if (l.length > 1000) return K.aviso('Imprima até 1.000 etiquetas de cada vez.', true); K.imprimir(folhas(l, op, f, inicio), 'A4', '0'); }, 'principal');
      function marcar(chave, rotulo) { var e = el('input', { type: 'checkbox', onchange: function () { op[chave] = e.checked; atualizar(); } }); e.checked = op[chave]; return el('label', { class: 'marcar' }, e, rotulo); }
      var codigo = el('select', { class: 'entrada', id: 'etq-codigo', onchange: function () { op.codigo = codigo.value; atualizar(); } }, [['BARRAS', 'Código de barras'], ['QR', 'QR Code'], ['', 'Sem código']].map(function (x) { return el('option', { value: x[0] }, x[1]); }));
      var abas = r.listas.length > 1 ? el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, r.listas.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x === lista), onclick: function (ev) { lista = x; abas.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); mostrarItens(); atualizar(); } }, x.titulo); })) : null;
      mostrarItens(); atualizar();
      return el('div', { class: 'etiquetas-tela' }, el('section', {}, abas, itens), el('section', { class: 'quadro painel pilha' }, el('div', {}, conta, el('div', { class: 'acoes', style: 'justify-content:flex-start;margin:.5rem 0' }, imprimir), el('p', { class: 'ajuda' }, 'Na janela de impressão, use escala 100% e margens "nenhuma". Teste antes em papel comum.')), el('div', { class: 'campo' }, el('label', { for: 'etq-codigo' }, 'Código na etiqueta'), codigo), el('div', { class: 'marcas' }, marcar('preco', 'Preço'), marcar('detalhe', 'Detalhe')), el('div', {}, el('h3', {}, 'Modelo'), previa), el('div', {}, el('h3', {}, 'Folha'), el('p', {}, nomeFolha), K.pode('etiquetas', 'EDITAR') ? K.botao('Trocar a folha', trocarFolha, 'liso') : null),
        el('div', {}, el('h3', {}, 'Primeira etiqueta livre'), el('p', { class: 'ajuda' }, 'Folha já usada? Toque onde a impressão deve começar.'), casas)));

      function trocarFolha() {
        var campos = [{ nome: 'pronta', rotulo: 'Começar de', opcoes: FOLHAS.map(function (x, n) { return { valor: String(n), rotulo: x.nome }; }), aoMudar: function (v, fo) { var x = FOLHAS[v]; if (x) { MEDIDAS.forEach(function (m) { fo.por(m[0], K.numero(x[m[0]])); }); fo.por('nome', x.nome); } } }, { nome: 'nome', rotulo: 'Nome da folha', obrigatorio: true, limite: 40 }, { tipo: 'titulo', rotulo: 'Medidas em milímetros', ajuda: 'Estão na embalagem das etiquetas.' }];
        K.editar({ titulo: 'Folha de etiquetas', rota: 'etiquetas.folha', acao: 'Usar esta folha', feito: 'Folha salva.', valores: f, aoSalvar: function (n) { f = n; inicio = 1; atualizar(); }, preparar: function (d) { delete d.pronta; return d; }, campos: campos.concat(MEDIDAS.map(function (m) { return { nome: m[0], rotulo: m[1], tipo: m[0] === 'colunas' || m[0] === 'linhas' ? 'inteiro' : 'numero', meia: true, obrigatorio: true }; })) });
      }
    });
  }
  K.modulo({ nome: 'etiquetas', telas: [{ rota: 'etiquetas', grupo: 'Estoque', titulo: 'Etiquetas', icone: 'codigo', mostrar: tela }] });
})();
