/* inventario.js — contagem e conferência do estoque. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { ABERTO: ['Em andamento', 'alerta'], FECHADO: ['Fechado', 'certo'], CANCELADO: ['Cancelado', ''] };
  function sem(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
  function sinal(v, f) { return v ? el('span', { class: v < 0 ? 'estorno' : null }, (v < 0 ? '\u2212' : '+') + f(Math.abs(v))) : f(0); }
  function abas(rotulo, itens, atual, mudar) { var a = el('div', { class: 'abas', role: 'group', 'aria-label': rotulo }, itens.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x[0] === atual), onclick: function (ev) { a.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); mudar(x[0]); } }, x[1]); })); return a; }
  /** Aceita soma: 12+5 (o mesmo item em dois lugares). null quando não é número. */
  function quanto(t) { t = String(t).replace(/\s/g, ''); if (!/^\d+([.,]\d{1,3})?(\+\d+([.,]\d{1,3})?)*$/.test(t)) return null; return Math.round(t.split('+').reduce(function (s, x) { return s + Number(x.replace(',', '.')); }, 0) * 1000) / 1000; }
  function pdf(id, folha) { return function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('inventarios.pdf', { id: id, folha: folha }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }; }

  function tela(area) {
    var admin = K.pode('estoque', 'TUDO'), visita = area.dataset.visita;
    listar();
    function limpar() { area.replaceChildren(); area.dataset.visita = visita = visita.split('.')[0] + '.' + Date.now(); }
    function listar() {
      var o = null; limpar();
      area.append(K.topo('Inventários', '', admin ? K.botao('Abrir inventário', novo, 'principal') : null));
      K.carregar(area, function () { return K.api('inventarios.listar'); }, function (r) {
        o = r;
        return K.lista({ itens: r.itens, nome: ['inventário', 'inventários'], aoAbrir: function (i) { abrir(i.id); }, vazio: { titulo: 'Nenhum inventário', texto: admin ? 'Conte tudo de uma vez ou uma parte por semana. A empresa não precisa parar.' : 'Quando um administrador abrir um inventário, ele aparece aqui para você contar.', acao: admin ? { texto: 'Abrir inventário', fn: novo } : null }, colunas: [
          { rotulo: 'Inventário', valor: function (i) { return i.nome; } }, { rotulo: 'Aberto em', curto: true, valor: function (i) { return data(i.abertoEm); } }, { rotulo: 'Contados', numero: true, valor: function (i) { return i.contados + ' de ' + i.total; } }]
          .concat(admin ? [{ rotulo: 'Faltas', numero: true, valor: function (i) { return i.resumo && i.resumo.valorFaltas ? dinheiro(i.resumo.valorFaltas) : ''; } }, { rotulo: 'Sobras', numero: true, valor: function (i) { return i.resumo && i.resumo.valorSobras ? dinheiro(i.resumo.valorSobras) : ''; } }] : [], [{ rotulo: 'Situação', valor: function (i) { return K.etiqueta(SIT[i.situacao][0], SIT[i.situacao][1]); } }]) });
      });
      function novo() {
        if (!o) return;
        if (!o.produtos.length) return K.aviso('Nenhum item controla estoque. Marque isso no cadastro do produto ou material.', true);
        K.editar({ titulo: 'Abrir inventário', rota: 'inventarios.abrir', acao: 'Abrir inventário', feito: 'Inventário aberto.', valores: { escopo: 'TUDO', cego: o.cega, categorias: [], produtos: [] }, aoSalvar: function (i) { mostrar(i); }, campos: [{ nome: 'nome', rotulo: 'Nome', limite: 100, ajuda: 'Em branco: Inventário de ' + data(K.hoje()) + '.' },
          { nome: 'escopo', rotulo: 'O que contar', obrigatorio: true, opcoes: [{ valor: 'TUDO', rotulo: 'Todo o estoque (' + o.produtos.length + ')' }, { valor: 'CATEGORIAS', rotulo: 'Algumas categorias' }, { valor: 'ITENS', rotulo: 'Itens escolhidos' }] },
          { nome: 'categorias', rotulo: 'Categorias', tipo: 'marcas', quando: function (d) { return d.escopo === 'CATEGORIAS'; }, opcoes: o.categorias.map(function (c) { return { valor: c.nome, rotulo: (c.nome || 'Sem categoria') + ' (' + c.itens + ')' }; }) },
          { nome: 'produtos', rotulo: 'Itens', tipo: 'marcas', quando: function (d) { return d.escopo === 'ITENS'; }, opcoes: o.produtos.map(function (p) { return { valor: p.id, rotulo: p.nome }; }) },
          { nome: 'cego', rotulo: 'Às cegas: quem conta não vê o saldo do sistema', tipo: 'booleano' }] });
      }
    }
    function abrir(id) { limpar(); area.append(voltar()); K.carregar(area, function () { return K.api('inventarios.obter', { id: id }); }, function (i) { mostrar(i); return el('span'); }); }
    function voltar() { return K.botao('Voltar para os inventários', listar, 'liso'); }

    function mostrar(i) {
      limpar();
      var aberto = i.situacao === 'ABERTO', visao = aberto && K.pode('estoque', 'EDITAR') ? 'CONTAR' : 'CONFERIR', lugar = el('div'), botoes = el('div', { class: 'acoes' }), outros = el('div', { class: 'acoes', style: 'justify-content:flex-start;margin-top:1.5rem' }), contagem = null, minha = visita;
      function motivo(t, texto, acao, feito) { return function () { K.pedirMotivo({ titulo: t, texto: texto, rota: 'inventarios.cancelar', dados: { id: i.id }, acao: acao, feito: function (n) { K.aviso(feito); mostrar(n); } }); }; }
      if (aberto) outros.append(K.botao('Folha para contar no papel', pdf(i.id, true)));
      if (admin && aberto) { outros.append(K.botao('Descartar inventário', motivo('Descartar o inventário?', 'As contagens ficam registradas, mas nenhum saldo muda.', 'Descartar', 'Inventário descartado.'), 'perigo')); botoes.append(K.botao('Fechar inventário', fechar, 'principal')); }
      if (admin && i.situacao === 'FECHADO') { outros.append(K.botao('Desfazer o fechamento', motivo('Desfazer o fechamento?', 'O sistema lança o contrário de cada acerto deste inventário.', 'Desfazer', 'Fechamento desfeito.'), 'perigo')); botoes.append(K.botao('Baixar o resultado', pdf(i.id, false), 'principal')); }
      area.append(voltar(), K.topo(i.nome, (aberto ? 'Aberto' : SIT[i.situacao][0]) + ' em ' + K.formato.dataHora(aberto || !i.fechadoEm ? i.abertoEm : i.fechadoEm) + (i.situacao === 'CANCELADO' ? '. Motivo: ' + i.motivo : '') + '.', botoes));
      if (aberto && admin) area.append(abas('Mostrar', [['CONTAR', 'Contar'], ['CONFERIR', 'Conferir as diferenças']], visao, function (v) { visao = v; if (contagem) contagem.enviar().then(desenhar, desenhar); else desenhar(); }));
      area.append(lugar, outros); desenhar();
      function aqui() { return visita === minha && lugar.isConnected; }
      function desenhar() { if (!aqui()) return; if (visao === 'CONTAR') { contagem = contar(); lugar.replaceChildren(contagem.elemento); } else { contagem = null; lugar.replaceChildren(conferir()); } }

      /* ---------- Contar ---------- */
      function contar() {
        var CHAVE = 'khn.inventario.' + MARCA.id + '.' + i.id, fila = {}, enviando = null, tempo = null, filtro = 'TODOS', limite = 150, linhas = {}, deLeitura = false;
        try { fila = JSON.parse(localStorage.getItem(CHAVE)) || {}; } catch (e) { /* sem armazenamento: só em memória */ }
        Object.keys(fila).forEach(function (id) { if (!i.itens.some(function (x) { return x.id === id; })) delete fila[id]; });
        var estado = el('p', { class: 'vago', role: 'status' }), corpo = el('ul', { class: 'contagem-lista' }), mais = K.botao('Mostrar mais itens', function () { limite += 150; pintar(); }, 'liso'), progresso = el('strong');
        var busca = el('input', { type: 'text', class: 'entrada', id: 'inv-busca', autocomplete: 'off', enterkeyhint: 'next', oninput: function () { limite = 150; pintar(); }, onkeydown: function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); if (busca.value.trim()) ler(busca.value.trim()); } } });
        function guardar() { try { if (Object.keys(fila).length) localStorage.setItem(CHAVE, JSON.stringify(fila)); else localStorage.removeItem(CHAVE); } catch (e) { /* segue em memória */ } }
        function contado(x) { return fila[x.id] !== undefined ? fila[x.id] : x.contado; }
        function resumo() {
          var n = i.itens.filter(function (x) { return contado(x) !== null; }).length, f = Object.keys(fila).length; progresso.textContent = n + ' de ' + i.itens.length + ' contados';
          estado.textContent = enviando ? 'Salvando…' : f ? (f === 1 ? '1 contagem ainda não salva.' : f + ' contagens ainda não salvas.') : n ? 'Tudo salvo.' : 'Escreva a quantidade de cada item. Salva sozinho.';
        }
        function enviar() {
          clearTimeout(tempo); if (enviando) return enviando.then(enviar);
          var ids = Object.keys(fila).slice(0, 100); if (!ids.length) { resumo(); return Promise.resolve(); }
          var foi = {}; ids.forEach(function (id) { foi[id] = fila[id]; });
          enviando = K.gravador('inventarios.contar')({ id: i.id, contagens: ids.map(function (id) { return { produtoId: id, quantidade: foi[id] }; }) }).then(function (n) {
            ids.forEach(function (id) { if (fila[id] === foi[id]) delete fila[id]; }); guardar(); enviando = null; i = n;
            if (!aqui()) return; Object.keys(linhas).forEach(function (id) { linhas[id].item = i.itens.find(function (x) { return x.id === id; }); linhas[id].situar(); }); resumo();
            if (Object.keys(fila).length) return enviar();
          }, function (e) { enviando = null; guardar(); if (aqui()) { resumo(); K.aviso(e.codigo === 'REDE' ? 'Sem resposta do servidor. As contagens ficam neste aparelho e são enviadas na próxima.' : e.message, true); } throw e; });
          resumo(); return enviando;
        }
        function agendar() { clearTimeout(tempo); tempo = setTimeout(function () { enviar().catch(function () { if (aqui()) tempo = setTimeout(function () { enviar().catch(function () {}); }, 20000); }); }, 2500); }
        function ler(t) {
          var c = t.toLowerCase(), ach = i.itens.filter(function (x) { return x.codigo && x.codigo.toLowerCase() === c || x.id.toLowerCase() === c; }), v = visiveis(); if (!ach.length && v.length === 1) ach = v;
          if (!ach.length) { if (!v.length) K.aviso('Este item não faz parte do inventário: ' + t, true); busca.select(); return 'Não faz parte do inventário: ' + t; }
          busca.value = ''; filtro = 'TODOS'; pintar(ach[0].id); deLeitura = true; linhas[ach[0].id].campo.focus(); linhas[ach[0].id].campo.select(); return ach[0].nome;
        }
        function visiveis() {
          var ps = sem(busca.value).split(/\s+/).filter(Boolean);
          return i.itens.filter(function (x) { if (filtro === 'FALTAM' && contado(x) !== null) return false; if (filtro === 'DENOVO' && !x.recontar) return false; var n = sem(x.nome + ' ' + x.codigo + ' ' + x.categoria); return ps.every(function (p) { return n.indexOf(p) >= 0; }); });
        }
        function linha(x) {
          var l = { item: x }, rotulo = el('span', { class: 'lado' }), erro = el('small', { class: 'erro-campo', role: 'alert' }), q = contado(x);
          l.campo = el('input', { class: 'entrada', inputmode: 'text', autocomplete: 'off', enterkeyhint: 'next', 'aria-label': 'Quantidade de ' + x.nome, value: q === null ? '' : K.numero(q), onchange: aceitar, onkeydown: function (ev) {
            if (ev.key !== 'Enter') return; ev.preventDefault(); if (!aceitar()) return;
            if (deLeitura) { deLeitura = false; busca.focus(); return; }
            var prox = l.elemento.nextElementSibling; if (prox) prox.querySelector('input').focus(); else l.campo.blur();
          } });
          function aceitar() {
            var t = l.campo.value.trim(), v = quanto(t), atual = contado(l.item);
            if (!t) { if (atual !== null) l.campo.value = K.numero(atual); erro.textContent = ''; return true; } // vazio não apaga contagem; zero se escreve
            if (v === null) { erro.textContent = 'Use só número, como 12 ou 12,5. Para somar: 12+5.'; return false; }
            erro.textContent = ''; l.campo.value = K.numero(v);
            if (v !== atual || l.item.recontar) { fila[l.item.id] = v; guardar(); l.situar(); resumo(); agendar(); }
            return true;
          }
          l.situar = function () { var pend = fila[l.item.id] !== undefined; rotulo.replaceChildren(l.item.recontar && !pend ? K.etiqueta('Contar de novo', 'alerta') : pend ? el('small', { class: 'vago' }, 'A salvar') : l.item.contado !== null ? K.etiqueta('Contado', 'certo') : ''); if (l.item.recontar && !pend && document.activeElement !== l.campo) l.campo.value = ''; };
          l.elemento = el('li', {}, el('span', { class: 'c-nome' }, x.nome, el('small', {}, [x.codigo, x.categoria, !i.cego && x.sistema !== undefined && x.sistema !== null ? 'Sistema: ' + K.numero(x.sistema) + ' ' + x.unidade : ''].filter(Boolean).join(', ')), erro), rotulo, el('span', { class: 'c-campo' }, l.campo, el('span', {}, x.unidade)));
          l.situar(); return l;
        }
        function pintar(garantir) {
          var v = visiveis(), corte = v.slice(0, limite); if (garantir && !corte.some(function (x) { return x.id === garantir; })) corte = v.filter(function (x) { return x.id === garantir; }).concat(corte);
          linhas = {}; corpo.replaceChildren.apply(corpo, corte.map(function (x) { var l = linhas[x.id] = linha(x); return l.elemento; }));
          if (!v.length) corpo.append(el('li', {}, el('span', { class: 'vago' }, filtro === 'FALTAM' ? 'Todos os itens já foram contados.' : filtro === 'DENOVO' ? 'Nenhum item para contar de novo.' : 'Nada encontrado.')));
          mais.hidden = v.length <= limite; resumo();
        }
        pintar(); if (Object.keys(fila).length) agendar();
        return { enviar: enviar, elemento: el('div', { class: 'pilha' }, el('div', { class: 'campo' }, el('label', { for: 'inv-busca' }, 'Código ou nome'), el('div', { class: 'com-botao' }, busca, K.podeLer() ? K.botao('Câmera', function () { K.lerCamera('Ler o item', function (t) { var m = ler(t); return m; }); }) : null)),
          abas('Itens', [['TODOS', 'Todos'], ['FALTAM', 'Faltam contar'], ['DENOVO', 'Contar de novo']], filtro, function (f) { filtro = f; limite = 150; pintar(); }), el('div', { class: 'progresso-contagem' }, progresso, estado), el('div', { class: 'quadro' }, corpo), mais) };
      }

      /* ---------- Conferir ---------- */
      function conferir() {
        if (!admin && i.cego) return el('p', { class: 'vago' }, 'Contagem encerrada. O resultado fica com quem administra o estoque.');
        var so = 'DIF', area2 = el('div'), cont = i.itens.filter(function (x) { return x.contado !== null; }), f = 0, s = 0;
        cont.forEach(function (x) { if (x.valor < 0) f -= x.valor; else s += x.valor || 0; }); var r = i.resumo;
        var numeros = [['Contados', cont.length + ' de ' + i.itens.length], ['Sem diferença', String(cont.filter(function (x) { return !x.diferenca; }).length)]].concat(admin ? [['Faltas', dinheiro(r ? r.valorFaltas : f)], ['Sobras', dinheiro(r ? r.valorSobras : s)]] : []);
        if (r && r.zerados) numeros.push(['Zerados sem contar', String(r.zerados)]);
        function pintar() {
          var l = i.itens.filter(function (x) { return so === 'DIF' ? x.contado !== null && (x.diferenca || x.recontar) : so === 'FALTAM' ? x.contado === null : x.contado !== null; }).sort(function (a, b) { return Math.abs(b.valor || 0) - Math.abs(a.valor || 0); });
          area2.replaceChildren(K.lista({ itens: l, nome: ['item', 'itens'], buscar: true, aoAbrir: admin ? historico : null, vazio: so === 'DIF' ? { titulo: cont.length ? 'Nenhuma diferença' : 'Nada contado ainda', texto: cont.length ? 'O que foi contado bate com o sistema.' : 'As diferenças aparecem aqui conforme a contagem é salva.' } : { titulo: 'Nenhum item', texto: so === 'FALTAM' ? 'Todos foram contados.' : 'Nada foi contado ainda.' }, colunas: [
            { rotulo: 'Item', valor: function (x) { return x.nome; }, busca: function (x) { return x.nome + ' ' + x.codigo; } }, { rotulo: 'Sistema', numero: true, valor: function (x) { return x.sistema === null || x.sistema === undefined ? '' : K.numero(x.sistema) + ' ' + x.unidade; } }, { rotulo: 'Contado', numero: true, valor: function (x) { return x.contado === null ? '' : K.numero(x.contado); } }, { rotulo: 'Diferença', numero: true, valor: function (x) { return x.contado === null ? '' : sinal(x.diferenca, K.numero); } }]
            .concat(admin ? [{ rotulo: 'Valor', numero: true, valor: function (x) { return x.valor ? sinal(x.valor, dinheiro) : ''; } }] : [], aberto && admin && so !== 'FALTAM' ? [{ rotulo: 'Conferência', valor: function (x) { return x.recontar ? K.etiqueta('Contar de novo', 'alerta') : K.botao('Contar de novo', K.executar('inventarios.recontar', { id: i.id, produtos: [x.id] }, function (n) { i = n; desenhar(); K.aviso('Pedido enviado para a contagem.'); }), 'liso'); } }] : []) }));
        }
        pintar();
        return el('div', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, numeros.map(function (n) { return el('div', {}, el('dt', {}, n[0]), el('dd', {}, n[1])); })), abas('Itens', [['DIF', 'Com diferença'], ['TODOS', 'Todos os contados'], ['FALTAM', 'Não contados']], so, function (v) { so = v; pintar(); }), area2);
      }
      function historico(x) { K.janela(x.nome, x.historico && x.historico.length ? el('ul', { class: 'pagos' }, x.historico.map(function (h) { return el('li', {}, el('span', {}, 'Contou ' + K.numero(h.quantidade) + ' ' + x.unidade, el('small', {}, h.quem + ', ' + K.formato.dataHora(h.em))), el('span', {}, 'Sistema: ' + K.numero(h.sistema))); })) : el('p', { class: 'vago' }, 'Ainda não foi contado.')); }

      function fechar(ev) {
        K.ocupar(ev.currentTarget, function () {
          return (contagem ? contagem.enviar() : Promise.resolve()).then(function () { return K.api('inventarios.obter', { id: i.id }); }).then(function (n) {
            i = n; var cont = i.itens.filter(function (x) { return x.contado !== null; }), de = i.itens.filter(function (x) { return x.recontar; }).length, faltam = i.itens.length - cont.length, dif = cont.filter(function (x) { return x.diferenca; });
            if (!cont.length) return K.aviso('Nenhum item foi contado.', true);
            if (de) return K.aviso(de === 1 ? 'Falta contar de novo 1 item.' : 'Falta contar de novo ' + de + ' itens.', true);
            var saldo = dif.reduce(function (s, x) { return s + x.valor; }, 0);
            K.editar({ titulo: 'Fechar inventário', rota: 'inventarios.fechar', acao: 'Fechar e acertar os saldos', feito: 'Inventário fechado e saldos acertados.', valores: { naoContados: 'MANTER' }, preparar: function (d) { d.id = i.id; return d; }, aoSalvar: mostrar,
              antes: el('p', {}, cont.length + ' de ' + i.itens.length + ' itens contados. ' + (dif.length ? (dif.length === 1 ? '1 item tem diferença' : dif.length + ' itens têm diferença') + ', no valor de ' + (saldo < 0 ? '\u2212' : '') + dinheiro(Math.abs(saldo)) + ' pelo custo.' : 'Nenhuma diferença.')),
              campos: (faltam ? [{ nome: 'naoContados', rotulo: faltam === 1 ? '1 item não contado' : faltam + ' itens não contados', obrigatorio: true, opcoes: [{ valor: 'MANTER', rotulo: 'Manter o saldo do sistema' }, { valor: 'ZERAR', rotulo: 'Zerar o saldo' }], ajuda: 'Zere só se procurou e não achou.' }] : []).concat([{ nome: 'observacao', rotulo: 'Observação', tipo: 'area', limite: 500 }]) });
          }).catch(function (e) { K.aviso(e.message, true); });
        });
      }
    }
  }

  K.estoque = { sinal: sinal, abas: abas };
  K.modulo({ nome: 'estoque', tabelas: { INVENTARIOS: 'Inventários', INVENTARIOS_CONTAGENS: 'Contagens de inventário' }, acoes: { FECHAR_INVENTARIO: 'Fechou o inventário', RECONTAR: 'Contou de novo', PEDIR_RECONTAGEM: 'Pediu nova contagem' }, telas: [{ rota: 'inventarios', grupo: 'Estoque', titulo: 'Inventários', icone: 'inventario', mostrar: tela }] });
})();
