/* vendas.js — balcão. Leitor de código funciona como teclado: digita o código e manda Enter. A venda é guardada no aparelho e enviada em seguida: o balcão não espera o servidor, e sem internet ela sobe depois, sem duplicar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, CHAVE = 'khn.vendas.' + MARCA.id, memoria = [], semMemoria = false, enviando = null, aoMudarFila = null;
  function ler() { if (semMemoria) return memoria; try { return JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { return memoria; } }
  function guardar(l) { memoria = l; try { localStorage.setItem(CHAVE, JSON.stringify(l)); } catch (e) { semMemoria = true; } if (aoMudarFila) aoMudarFila(); }
  addEventListener('beforeunload', function (ev) { if (semMemoria && memoria.length) ev.preventDefault(); });

  /** Envia uma a uma, na ordem. Sem rede, para e tenta depois. Recusada pelo servidor fica à vista para a pessoa decidir. */
  function subir() {
    if (!K.ativo('vendas')) return Promise.resolve(0);
    if (enviando) return enviando;
    var feitas = 0;
    function proxima() {
      var v = ler().find(function (x) { return !x.erro; });
      if (!v) return Promise.resolve();
      return K.api('vendas.registrar', v.dados, v.id).then(function () { guardar(ler().filter(function (x) { return x.id !== v.id; })); feitas++; return proxima(); }, function (e) {
        if (['REDE', 'LOGIN', 'OCUPADO', 'INTERNO'].indexOf(e.codigo) >= 0 || /processado/.test(e.message)) { guardar(ler().map(function (x) { x.atrasada = true; return x; })); return; }
        guardar(ler().map(function (x) { if (x.id === v.id) x.erro = e.message; return x; })); return proxima();
      });
    }
    enviando = proxima().then(function () { enviando = null; return feitas; }, function (e) { enviando = null; throw e; });
    return enviando;
  }

  function tela(area) {
    var o = null, carrinho = [], desvio = 0, visita = area.dataset.visita, pode = K.pode('vendas', 'EDITAR'), admin = K.pode('vendas', 'TUDO'), gravarCaixa = K.gravador('vendas.abrirCaixa');
    if (!pode) return soLista(area);
    var topo = el('div'), lugar = el('div'), faixa = el('div'); area.append(topo, faixa, lugar);
    function aqui() { return area.dataset.visita === visita && area.isConnected; }
    aoMudarFila = function () { if (aqui()) mostrarFila(); };
    var tempo = setInterval(function () { if (!aqui()) return clearInterval(tempo); if (ler().length) tentarSubir(); }, 30000);
    function tentarSubir() { var tarde = ler().some(function (x) { return x.atrasada || x.erro; }); return subir().then(function (n) { if (n && tarde && aqui()) { K.aviso(n === 1 ? '1 venda guardada foi enviada.' : n + ' vendas guardadas foram enviadas.'); recarregar(); } }); }
    lugar.dataset.visita = visita;
    var recarregar = K.carregar(lugar, function () { return K.api('vendas.preparar'); }, function (r) { o = r; desvio = Date.parse(r.agora + 'Z') - Date.now(); carrinho = carrinho.filter(function (i) { return r.produtos.some(function (p) { return p.id === i.p.id; }); }); cabecalho(); mostrarFila(); return r.caixa ? balcao() : fechado(); });
    tentarSubir();
    function agora() { return new Date(Date.now() + desvio).toISOString().slice(0, 19); } // relógio do servidor, no fuso da empresa

    function cabecalho() {
      topo.replaceChildren(K.topo('Venda rápida', o.caixa ? 'Caixa aberto em ' + K.formato.dataHora(o.caixa.abertoEm) + '.' : '', el('div', { class: 'acoes' }, K.botao('Vendas do dia', vendasDoDia), o.caixa ? K.botao('Fechar o caixa', fecharCaixa) : null)));
    }
    function mostrarFila() {
      var f = ler(), presas = f.filter(function (x) { return x.erro; }); f = f.filter(function (x) { return x.erro || x.atrasada; }); // a que acabou de sair não aparece
      faixa.replaceChildren(); if (!f.length) return;
      faixa.append(el('div', { class: 'recado alerta fila-vendas', role: 'status' }, el('span', {}, (f.length === 1 ? '1 venda guardada neste aparelho.' : f.length + ' vendas guardadas neste aparelho.') + (semMemoria ? ' Não feche esta tela antes de enviar.' : presas.length ? ' O servidor recusou ' + presas.length + '.' : (f.length === 1 ? ' Sobe sozinha quando a internet voltar.' : ' Sobem sozinhas quando a internet voltar.'))),
        K.botao('Ver', function () {
          var j = K.janela('Vendas guardadas', [el('ul', { class: 'pagos' }, f.map(function (v) { return el('li', {}, el('span', {}, dinheiro(v.total) + ', ' + K.formato.dataHora(v.dados.quando), el('small', {}, v.erro ? 'Recusada: ' + v.erro : v.resumo)), v.erro ? K.botao('Tentar de novo', function () { guardar(ler().map(function (x) { if (x.id === v.id) delete x.erro; return x; })); j.fechar(); tentarSubir(); }, 'liso') : null,
            v.erro ? K.botao('Descartar', function () { K.confirmar('Descartar esta venda?', 'Ela não entra no sistema: ' + v.resumo + ', ' + dinheiro(v.total) + '.', 'Descartar', true).then(function (sim) { if (sim) { guardar(ler().filter(function (x) { return x.id !== v.id; })); j.fechar(); } }); }, 'liso') : null); })), el('div', { class: 'acoes' }, K.botao('Enviar agora', function (ev) { K.ocupar(ev.currentTarget, function () { return tentarSubir().then(function () { if (ler().length) K.aviso('Ainda não foi possível enviar todas.', true); else j.fechar(); }); }); }, 'principal'))]);
        }, 'liso')));
    }

    function fechado() {
      return el('div', { class: 'quadro painel' }, el('h2', {}, 'O caixa está fechado'), el('p', { class: 'vago' }, 'Conte o dinheiro que ficou para troco e abra o caixa para vender.'), K.formulario([{ nome: 'fundo', rotulo: 'Troco inicial', tipo: 'numero', ajuda: 'Só o dinheiro que está na gaveta agora.' }], { acao: 'Abrir o caixa', enviar: function (d) { return gravarCaixa(d).then(function () { K.aviso('Caixa aberto.'); recarregar(); }); } }));
    }

    function balcao() {
      var busca = el('input', { type: 'text', class: 'entrada', id: 'venda-busca', autocomplete: 'off', inputmode: 'search', enterkeyhint: 'done', oninput: achar, onkeydown: tecla }), achados = el('div', { class: 'achados' }), lista = el('div', { class: 'quadro' }), total = el('strong', { class: 'venda-total', role: 'status' }), receber = K.botao('Receber', pagar, 'principal');
      function sem(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }
      function pedido() { var m = /^(\d+(?:[.,]\d+)?)\s*[*x]\s*(.*)$/i.exec(busca.value.trim()); return m ? { q: K.lerNumero(m[1]), t: m[2] } : { q: 1, t: busca.value.trim() }; }
      function procurar(t) { var ps = sem(t).split(/\s+/).filter(Boolean); return ps.length ? o.produtos.filter(function (p) { var n = sem(p.nome + ' ' + p.codigo); return ps.every(function (x) { return n.indexOf(x) >= 0; }); }) : []; }
      function achar() {
        var x = pedido(), l = procurar(x.t).slice(0, 8);
        achados.replaceChildren.apply(achados, x.t && !l.length ? [el('p', { class: 'vago' }, 'Nada encontrado com "' + x.t + '".')] : l.map(function (p) { return el('button', { type: 'button', onclick: function () { por(p, pedido().q); } }, el('span', {}, p.nome, p.saldo !== null ? el('small', {}, 'Saldo ' + K.numero(p.saldo) + ' ' + p.unidade) : null), el('strong', {}, dinheiro(p.preco))); }));
      }
      function tecla(ev) {
        if (ev.key !== 'Enter') return; ev.preventDefault();
        if (!busca.value.trim()) { if (carrinho.length) pagar(); return; }
        lerCodigo(busca.value.trim(), true);
      }
      function lerCodigo(texto, daBusca) {
        var x = daBusca ? pedido() : { q: 1, t: texto }, exato = o.produtos.find(function (p) { return p.codigo && p.codigo.toLowerCase() === x.t.toLowerCase() || p.id === x.t; }), l = exato ? [exato] : procurar(x.t);
        if (l.length === 1) { por(l[0], x.q); return l[0].nome + ' na lista.'; }
        if (!l.length) { K.aviso('Código não encontrado: ' + x.t, true); busca.select(); return 'Código não encontrado: ' + x.t; }
      }
      function por(p, q) { var i = carrinho.find(function (c) { return c.p.id === p.id && c.preco === p.preco; }); if (i) i.q = arred(i.q + q); else carrinho.push({ p: p, q: arred(q), preco: p.preco }); busca.value = ''; achar(); desenhar(); if (matchMedia('(hover: hover)').matches) busca.focus(); }
      function arred(n) { return Math.round(n * 1000) / 1000; }
      function desenhar() {
        lista.replaceChildren(carrinho.length ? el('ul', { class: 'carrinho' }, carrinho.map(function (i) {
          return el('li', {}, el('span', { class: 'c-nome' }, i.p.nome, el('small', {}, dinheiro(i.preco) + ' por ' + i.p.unidade)), el('span', { class: 'c-quantos' }, K.botaoIcone('menos', 'Menos ' + i.p.nome, function () { i.q = arred(i.q - 1); if (i.q <= 0) carrinho.splice(carrinho.indexOf(i), 1); desenhar(); }),
            el('input', { class: 'entrada', inputmode: 'decimal', 'aria-label': 'Quantidade de ' + i.p.nome, value: K.numero(i.q), onchange: function (ev) { var n = arred(K.lerNumero(ev.target.value)); if (n > 0) i.q = n; else carrinho.splice(carrinho.indexOf(i), 1); desenhar(); } }), K.botaoIcone('novo', 'Mais ' + i.p.nome, function () { i.q = arred(i.q + 1); desenhar(); })), el('strong', {}, dinheiro(centavos(i.q * i.preco))));
        })) : el('div', { class: 'estado' }, el('p', {}, 'Leia o código ou escreva o nome do produto.')));
        total.textContent = dinheiro(soma()); receber.disabled = !carrinho.length;
      }
      function centavos(v) { return Math.round(v * 100 + 1e-6) / 100; }
      function soma() { return centavos(carrinho.reduce(function (s, i) { return s + centavos(i.q * i.preco); }, 0)); }

      function pagar() {
        var curto = !o.semSaldo && carrinho.find(function (i) { return i.p.saldo !== null && i.q > i.p.saldo; });
        if (curto) return K.aviso('Estoque insuficiente: ' + curto.p.nome + ', saldo de ' + K.numero(curto.p.saldo) + '.', true);
        var bruto = soma(), valor = el('strong', {}, dinheiro(bruto)), troco = el('p', { class: 'total', role: 'status' }), faltam = carrinho.filter(function (i) { return i.p.saldo !== null && i.q > i.p.saldo; }), formas = K.FORMAS.concat(o.fiado && o.clientes.length ? [{ valor: 'FIADO', rotulo: 'Fiado' }] : []);
        var f = K.formulario([{ nome: 'forma', rotulo: 'Forma de pagamento', tipo: 'proprio', criar: function () {
          var atual = 'DINHEIRO', caixa = el('div', { class: 'abas formas', role: 'group', 'aria-label': 'Forma de pagamento' }, formas.map(function (x) { return el('button', { type: 'button', 'aria-pressed': String(x.valor === atual), onclick: function (ev) { atual = x.valor; caixa.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); caixa.dispatchEvent(new Event('change', { bubbles: true })); } }, x.rotulo); }));
          return { elemento: caixa, ler: function () { return atual; } }; } },
          { nome: 'recebido', rotulo: 'Dinheiro recebido', tipo: 'numero', meia: true, quando: function (d) { return d.forma === 'DINHEIRO'; }, ajuda: 'Em branco: valor exato.' }, { nome: 'desconto', rotulo: 'Desconto (R$)', tipo: 'numero', meia: true },
          { nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', itens: o.clientes.map(function (c) { return { id: c.id, nome: c.nome, detalhe: K.formato.telefone(c.whatsapp) }; }) }, { nome: 'vencimento', rotulo: 'Vence em', tipo: 'data', meia: true, quando: function (d) { return d.forma === 'FIADO'; }, ajuda: 'Em branco: 30 dias.' }]
          .concat(o.equipe.length ? [{ nome: 'equipeId', rotulo: 'Quem vendeu', meia: true, opcoes: o.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : []), { acao: 'Concluir a venda', enviar: concluir });
        var j = K.janela('Receber', [el('p', { class: 'venda-valor' }, 'Total ', valor), faltam.length ? el('p', { class: 'recado alerta' }, 'Saldo menor que a venda: ' + faltam.map(function (i) { return i.p.nome; }).join(', ') + '.') : null, f]);
        f.querySelector('.acoes').before(troco); f.addEventListener('input', calcular); f.addEventListener('change', calcular); calcular(); f.campo('recebido').focus();
        function liquido() { return centavos(bruto - K.lerNumero(f.ler().desconto)); }
        function calcular(ev) { if (ev && ev.target.closest) { var c = ev.target.closest('[data-campo]'); if (c && c.dataset.campo !== 'forma') f.erro(c.dataset.campo, ''); } var d = f.ler(), t = liquido(), r = K.lerNumero(d.recebido) - t; valor.textContent = dinheiro(t); troco.textContent = d.forma === 'DINHEIRO' && d.recebido ? (r >= 0 ? 'Troco ' + dinheiro(r) : 'Faltam ' + dinheiro(-r)) : ''; }
        function erro(campo, m) { f.erro(campo, m); f.campo(campo).focus(); }
        function concluir(d) {
          var t = liquido();
          if (t < 0) return erro('desconto', 'Passa do total.');
          if (!admin && bruto && t < centavos(bruto * (1 - o.descontoMax / 100))) return erro('desconto', 'Passa do limite de ' + K.numero(o.descontoMax) + '%.');
          if (d.forma === 'FIADO' && !d.clienteId) return erro('clienteId', 'Escolha quem fica devendo.');
          if (d.forma === 'DINHEIRO' && d.recebido && K.lerNumero(d.recebido) < t) return erro('recebido', 'Falta dinheiro para fechar a venda.');
          var recebido = d.forma === 'DINHEIRO' && d.recebido ? K.lerNumero(d.recebido) : t, id = crypto.randomUUID ? crypto.randomUUID() : 'v-' + Date.now() + '-' + Math.random().toString(36).slice(2, 10);
          var dados = { itens: carrinho.map(function (i) { return { produtoId: i.p.id, quantidade: i.q, preco: i.preco }; }), desconto: K.lerNumero(d.desconto), forma: d.forma, recebido: recebido, clienteId: d.clienteId, vencimento: d.vencimento, equipeId: d.equipeId || '', quando: agora() };
          var cliente = (o.clientes.find(function (c) { return c.id === d.clienteId; }) || {}).nome || '', local = { id: '', data: dados.quando.slice(0, 10), hora: dados.quando.slice(11, 16), clienteNome: cliente, itens: carrinho.map(function (i) { return { descricao: i.p.nome, quantidade: i.q, unidade: i.p.unidade, preco: i.preco, total: centavos(i.q * i.preco) }; }), desconto: dados.desconto, total: t, forma: d.forma, troco: centavos(recebido - t) };
          guardar(ler().concat({ id: id, dados: dados, total: t, resumo: local.itens.map(function (i) { return K.numero(i.quantidade) + ' ' + i.descricao; }).join(', ') }));
          tentarSubir();
          carrinho.forEach(function (i) { if (i.p.saldo !== null) i.p.saldo = arred(i.p.saldo - i.q); }); o.caixa.vendas++; o.caixa.formas[d.forma] = centavos((o.caixa.formas[d.forma] || 0) + t);
          carrinho = []; j.fechar(); desenhar(); pronto(local);
        }
      }
      function pronto(v) {
        var j = K.janela('Venda concluída', [v.forma === 'DINHEIRO' && v.troco ? el('p', { class: 'troco' }, 'Troco ', el('strong', {}, dinheiro(v.troco))) : el('p', { class: 'troco' }, dinheiro(v.total) + ', ' + (v.forma === 'FIADO' ? 'fiado para ' + v.clienteNome : K.nomeForma(v.forma))),
          el('div', { class: 'acoes' }, K.botao('Imprimir comprovante', function () { comprovante(v); }), K.botao('Próxima venda', function () { j.fechar(); }, 'principal'))], { aoFechar: function () { if (aqui()) busca.focus(); } });
        j.elemento.querySelector('.principal').focus();
      }
      desenhar();
      setTimeout(function () { if (matchMedia('(hover: hover)').matches && busca.isConnected && !document.querySelector('dialog[open]')) busca.focus(); });
      return el('div', { class: 'balcao' }, el('section', { class: 'pilha' }, el('div', { class: 'campo' }, el('label', { for: 'venda-busca' }, 'Código ou nome'), el('div', { class: 'com-botao' }, busca, K.podeLer() ? K.botao('Câmera', function () { K.lerCamera('Ler o código', function (t) { return lerCodigo(t); }); }) : null), el('p', { class: 'ajuda' }, 'Para várias unidades: 3 * código.')), achados),
        el('section', { class: 'pilha' }, lista, el('div', { class: 'fecho' }, el('span', {}, 'Total', total), receber)));
    }

    function comprovante(v) {
      K.imprimir(el('div', { class: 'cupom' }, el('strong', {}, MARCA.nome), el('p', {}, 'Comprovante sem valor fiscal'), el('p', {}, K.formato.data(v.data) + ' ' + v.hora + (v.id ? ', ' + v.id : '')), v.clienteNome ? el('p', {}, v.clienteNome) : null, el('table', {}, v.itens.map(function (i) { return el('tr', {}, el('td', {}, K.numero(i.quantidade) + ' ' + i.unidade + ' ' + i.descricao), el('td', {}, dinheiro(i.total))); }), v.desconto ? el('tr', {}, el('td', {}, 'Desconto'), el('td', {}, '\u2212' + dinheiro(v.desconto))) : null, el('tr', { class: 'soma' }, el('td', {}, 'Total'), el('td', {}, dinheiro(v.total)))), el('p', {}, v.forma === 'FIADO' ? 'Fiado' : K.nomeForma(v.forma) + (v.troco ? '. Troco ' + dinheiro(v.troco) : ''))), '80mm auto', '3mm');
    }

    function vendasDoDia() { janelaDoDia(admin, comprovante, recarregar); }
    function fecharCaixa(ev) {
      K.ocupar(ev.currentTarget, function () { return tentarSubir().then(function () { if (ler().length) return K.aviso('Há vendas guardadas neste aparelho. Envie antes de fechar o caixa.', true); conferirCaixa(); }); });
    }
    function conferirCaixa() {
      K.detalhe('Fechar o caixa', function () { return K.api('vendas.preparar'); }, function (r, j) {
        var c = r.caixa; if (!c) { j.fechar(); recarregar(); return []; }
        var gravar = K.gravador('vendas.fecharCaixa');
        return [K.fichas([['Aberto em', K.formato.dataHora(c.abertoEm)], ['Vendas', String(c.vendas)]].concat(Object.keys(c.formas).map(function (k) { return [k === 'FIADO' ? 'Fiado' : K.nomeForma(k), dinheiro(c.formas[k])]; }), [['Troco inicial', dinheiro(c.fundo)], ['Dinheiro que deve estar na gaveta', el('strong', {}, dinheiro(c.esperado))]])),
          K.formulario([{ nome: 'contado', rotulo: 'Dinheiro contado', tipo: 'numero', obrigatorio: true }, { nome: 'observacao', rotulo: 'Observação', limite: 300, ajuda: 'Exemplo: retirada para pagar o fornecedor.' }], { acao: 'Fechar o caixa', enviar: function (d) { return gravar(d).then(function (x) { j.fechar(); recarregar(); K.janela('Caixa fechado', el('p', { class: 'troco' }, x.diferenca ? (x.diferenca > 0 ? 'Sobraram ' : 'Faltaram ') + dinheiro(Math.abs(x.diferenca)) : 'O dinheiro bateu certinho.')); }); } })];
      });
    }
  }

  function janelaDoDia(admin, comprovante, mudou) {
    var lugar = el('div'), n = 0, dia = el('input', { type: 'date', class: 'entrada', id: 'venda-dia', value: K.hoje(), onchange: function () { if (dia.value) ver(); } });
    K.janela('Vendas do dia', [el('div', { class: 'periodo' }, el('div', {}, el('label', { for: 'venda-dia' }, 'Dia'), dia)), admin ? K.botao('Fechamentos de caixa', fechamentos, 'liso') : null, lugar], { larga: true }); ver();
    function ver() {
      lugar.dataset.visita = 'dia-' + (++n); lugar.replaceChildren();
      K.carregar(lugar, function () { return K.api('vendas.listar', { data: dia.value }); }, function (r) {
        return el('div', {}, r.itens.length ? el('p', { class: 'total' }, dinheiro(r.total)) : null, K.lista({ itens: r.itens, nome: ['venda', 'vendas'], aoAbrir: abrir, vazio: { titulo: 'Nenhuma venda neste dia', texto: 'Escolha outra data.' }, colunas: [{ rotulo: 'Hora', valor: function (v) { return v.hora; } }, { rotulo: 'Itens', valor: function (v) { return v.itens.map(function (i) { return K.numero(i.quantidade) + ' ' + i.descricao; }).join(', '); } }, { rotulo: 'Pagamento', valor: function (v) { return v.forma === 'FIADO' ? 'Fiado, ' + v.clienteNome : K.nomeForma(v.forma); } }, { rotulo: 'Total', numero: true, valor: function (v) { return dinheiro(v.total); } }, { rotulo: 'Situação', valor: function (v) { return v.situacao === 'CANCELADA' ? K.etiqueta('Cancelada', 'erro') : v.semInternet ? K.etiqueta('Enviada depois') : ''; } }] }));
      });
    }
    function abrir(v) {
      var j = K.janela('Venda ' + v.id, [K.fichas([['Quando', K.formato.data(v.data) + ' às ' + v.hora], ['Cliente', v.clienteNome], ['Pagamento', v.forma === 'FIADO' ? 'Fiado' : K.nomeForma(v.forma)], ['Desconto', v.desconto ? dinheiro(v.desconto) : ''], ['Total', el('strong', {}, dinheiro(v.total))], ['Motivo do cancelamento', v.motivo]]), el('ul', { class: 'pagos' }, v.itens.map(function (i) { return el('li', {}, el('span', {}, i.descricao, el('small', {}, K.numero(i.quantidade) + ' ' + i.unidade + ' a ' + dinheiro(i.preco))), el('span', {}, dinheiro(i.total))); })),
        el('div', { class: 'acoes' }, comprovante ? K.botao('Imprimir comprovante', function () { comprovante(v); }) : null, admin && v.situacao === 'FEITA' ? K.botao('Cancelar a venda', function () { K.pedirMotivo({ titulo: 'Cancelar a venda?', texto: 'Os produtos voltam ao estoque e o recebimento é estornado.', rota: 'vendas.cancelar', dados: { id: v.id }, acao: 'Cancelar a venda', feito: function () { j.fechar(); ver(); if (mudou) mudou(); K.aviso('Venda cancelada.'); } }); }, 'perigo') : null)]);
    }
    function fechamentos() {
      K.detalhe('Fechamentos de caixa', function () { return K.api('vendas.caixas'); }, function (r) { return K.lista({ itens: r, nome: ['caixa', 'caixas'], vazio: { titulo: 'Nenhum caixa ainda', texto: 'Aparecem aqui depois do primeiro fechamento.' }, colunas: [{ rotulo: 'Aberto', valor: function (c) { return K.formato.dataHora(c.abertoEm); } }, { rotulo: 'Fechado', valor: function (c) { return c.fechadoEm ? K.formato.dataHora(c.fechadoEm) : 'Ainda aberto'; } }, { rotulo: 'Esperado', numero: true, valor: function (c) { return c.fechadoEm ? dinheiro(c.esperado) : ''; } }, { rotulo: 'Contado', numero: true, valor: function (c) { return c.fechadoEm ? dinheiro(c.contado) : ''; } }, { rotulo: 'Diferença', numero: true, valor: function (c) { return c.diferenca ? el('span', { class: c.diferenca < 0 ? 'estorno' : null }, (c.diferenca < 0 ? '\u2212' : '+') + dinheiro(Math.abs(c.diferenca))) : ''; } }, { rotulo: 'Observação', valor: function (c) { return c.observacao; } }] }); }, { larga: true });
    }
  }
  function soLista(area) { area.append(K.topo('Venda rápida', 'Sua permissão é só para consultar.', K.botao('Vendas do dia', function () { janelaDoDia(false); }, 'principal'))); }
  K.modulo({ nome: 'vendas', tabelas: { VENDAS: 'Vendas no balcão', VENDAS_CAIXA: 'Caixas' }, acoes: { FECHAR_CAIXA: 'Fechou o caixa' }, telas: [{ rota: 'vendas', grupo: 'Vendas', titulo: 'Venda rápida', icone: 'venda', mostrar: tela }] });
})();
