/* financeiro.js — caixa e bancos, contas a receber e contas a pagar. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { ABERTO: ['Em aberto', ''], PARCIAL: ['Pago em parte', 'alerta'], ATRASADO: ['Atrasado', 'erro'], PAGO: ['Pago', 'certo'], CANCELADO: ['Cancelado', ''] };
  var TIPO_CONTA = [{ valor: 'CAIXA', rotulo: 'Caixa' }, { valor: 'BANCO', rotulo: 'Banco' }, { valor: 'CARTAO', rotulo: 'Maquininha ou cartão' }];
  function pode() { return K.pode('financeiro', 'EDITAR'); }
  function admin() { return K.pode('financeiro', 'TUDO'); }
  function etiqueta(s) { return K.etiqueta(SIT[s][0], SIT[s][1]); }
  function parcela(t) { return t.parcelas > 1 ? ' (' + t.parcela + '/' + t.parcelas + ')' : ''; }
  function mes(n) { var h = K.hoje(), a = new Date(Date.UTC(+h.slice(0, 4), +h.slice(5, 7) - 1 + n, 1)), b = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth() + 1, 0)); return [a.toISOString().slice(0, 10), b.toISOString().slice(0, 10)]; }
  function valor(v) { return el('span', { class: v < 0 ? 'estorno' : null }, v < 0 ? '\u2212' + dinheiro(-v) : dinheiro(v)); }
  /** Abre um formulário que depende das contas e categorias atuais. */
  function comOpcoes(fn) { return function (ev) { var b = ev && ev.currentTarget || el('button'); K.ocupar(b, function () { return K.api('financeiro.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }; }
  function contas(o) { return o.contas.filter(function (c) { return c.ativo; }).map(function (c) { return { valor: c.id, rotulo: c.nome }; }); }
  function categorias(o, tipo) { return o.categorias.filter(function (c) { return c.ativo && c.tipo === tipo; }).map(function (c) { return c.nome; }); }
  function periodo(id, inicial, aoMudar) {
    var de = el('input', { type: 'date', class: 'entrada', id: id + '-de', value: inicial[0], onchange: mudou }), ate = el('input', { type: 'date', class: 'entrada', id: id + '-ate', value: inicial[1], onchange: mudou });
    function mudou() { if (de.value && ate.value) aoMudar(); }
    return { elemento: el('div', { class: 'periodo' }, el('div', {}, el('label', { for: id + '-de' }, 'De'), de), el('div', {}, el('label', { for: id + '-ate' }, 'Até'), ate)), ler: function () { return { de: de.value, ate: ate.value }; } };
  }

  /* ---------- Contas a receber e a pagar ---------- */
  function telaTitulos(tipo) {
    var receber = tipo === 'RECEBER', VISOES = [['ABERTOS', 'Em aberto'], ['PAGOS', receber ? 'Recebidas' : 'Pagas'], ['CANCELADOS', 'Canceladas']];
    return function (area) {
      var visao = 'ABERTOS', visita = area.dataset.visita, pedido = 0, lugar = el('div'), p = periodo('tit', mes(0), ver);
      var abas = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, VISOES.map(function (v) { return el('button', { type: 'button', 'aria-pressed': String(v[0] === visao), onclick: function (ev) { visao = v[0]; abas.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); ver(); } }, v[1]); }));
      var nova = comOpcoes(function (o) { editar(o, null, ver); });
      area.append(K.topo(receber ? 'Contas a receber' : 'Contas a pagar', '', pode() ? K.botao(receber ? 'Nova conta a receber' : 'Nova conta a pagar', nova, 'principal') : null), abas, p.elemento, lugar);
      function ver() {
        p.elemento.hidden = visao === 'ABERTOS'; lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++pedido);
        K.carregar(lugar, function () { return K.api('financeiro.titulos', Object.assign({ tipo: tipo, visao: visao }, p.ler())); }, function (r) {
          return el('div', {}, r.itens.length ? el('p', { class: 'total' }, dinheiro(r.total), r.atrasado ? el('small', { class: 'estorno' }, dinheiro(r.atrasado) + ' em atraso') : null) : null,
            r.outros ? el('p', { class: 'recado neutro' }, 'Há mais ' + dinheiro(r.outros.total) + ' de atendimentos e pacotes a receber em ', el('a', { href: '#/pagamentos' }, 'Pagamentos'), '.') : null,
            K.lista({ itens: r.itens, nome: ['conta', 'contas'], buscar: true, aoAbrir: function (t) { abrir(t, ver); }, vazio: { titulo: visao === 'ABERTOS' ? 'Nenhuma conta em aberto' : 'Nada no período', texto: visao === 'ABERTOS' ? (receber ? 'O que os clientes devem aparece aqui.' : 'O que a empresa tem a pagar aparece aqui.') : 'Escolha outras datas.' }, colunas: [
              { rotulo: 'Descrição', valor: function (t) { return t.descricao + parcela(t); } }, { rotulo: receber ? 'De quem' : 'Para quem', valor: function (t) { return t.pessoaNome; } }, { rotulo: visao === 'PAGOS' ? 'Pago em' : 'Vencimento', curto: true, valor: function (t) { return data(visao === 'PAGOS' ? t.ultimoPagamento : t.vencimento); } },
              { rotulo: 'Valor', numero: true, valor: function (t) { return dinheiro(visao === 'ABERTOS' ? t.saldo : t.valor); } }, { rotulo: 'Situação', valor: function (t) { return etiqueta(t.situacao); } }] }));
        });
      }
      ver();

      function editar(o, t, feito) {
        var origem = t && t.origemId;
        K.editar({ titulo: t ? 'Alterar conta' : receber ? 'Nova conta a receber' : 'Nova conta a pagar', rota: 'financeiro.tituloSalvar', acao: 'Salvar conta', feito: 'Conta salva.', aoSalvar: function (r) { feito(r[0]); }, valores: t || { repetir: 'NAO', vezes: 2, vencimento: K.hoje() }, preparar: function (d) {
          d.tipo = tipo; if (t) d.id = t.id; if (origem) { d.descricao = t.descricao; d.valor = t.valor; } return d;
        }, campos: (origem ? [] : [{ nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, limite: 160 }, { nome: 'pessoaId', livre: 'pessoaNome', rotulo: receber ? 'De quem' : 'Para quem', tipo: 'busca', itens: o.pessoas }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }]).concat([
          { nome: 'vencimento', rotulo: 'Vencimento', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'categoria', rotulo: 'Categoria', limite: 60, sugestoes: categorias(o, receber ? 'RECEITA' : 'DESPESA'), ajuda: 'Escolha na lista ou escreva uma nova.' }], t ? [] : [
          { nome: 'repetir', rotulo: 'Repetição', meia: true, obrigatorio: true, opcoes: [{ valor: 'NAO', rotulo: 'Uma vez só' }, { valor: 'PARCELAR', rotulo: 'Parcelar este valor' }, { valor: 'MENSAL', rotulo: 'Repetir todo mês' }] }, { nome: 'vezes', rotulo: 'Quantas vezes', tipo: 'inteiro', meia: true, obrigatorio: true, quando: function (d) { return d.repetir !== 'NAO'; } }],
          [{ nome: 'observacao', rotulo: 'Observação', limite: 500 }]) });
      }

      function abrir(t, aoMudar) {
        K.detalhe(t.descricao + parcela(t), function () { return K.api('financeiro.titulo', { id: t.id }); }, function (r, j) {
          var b = [];
          function mudou(n) { j.mostrar(n); aoMudar(); }
          if (pode() && r.saldo) b.push(K.botao(receber ? 'Registrar recebimento' : 'Registrar pagamento', comOpcoes(function (o) { baixar(o, r, mudou); }), 'principal'));
          if (receber && r.saldo) b.push(K.botao('Cobrar', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('financeiro.cobrar', { id: r.id }).then(function (c) { cobrar(r, c, mudou); }).catch(function (e) { K.aviso(e.message, true); }); }); }));
          if (pode() && !r.cancelado) b.push(K.botao('Alterar', comOpcoes(function (o) { editar(o, r, mudou); })));
          if (admin() && !r.cancelado && !r.pago && !r.origemId) b.push(K.botao('Cancelar conta', function () {
            K.pedirMotivo({ titulo: 'Cancelar a conta?', texto: 'Ela sai das contas em aberto e fica em Canceladas.', rota: 'financeiro.cancelar', dados: { id: r.id }, acao: 'Cancelar conta', campos: r.seguintes ? [{ nome: 'seguintes', rotulo: 'Cancelar também as próximas (' + r.seguintes + ')', tipo: 'booleano' }] : [], feito: function () { j.fechar(); aoMudar(); K.aviso('Conta cancelada.'); } });
          }, 'perigo'));
          return [K.fichas([[receber ? 'De quem' : 'Para quem', r.pessoaNome], ['Vencimento', data(r.vencimento)], ['Valor', dinheiro(r.valor)], r.pago ? [receber ? 'Recebido' : 'Pago', dinheiro(r.pago)] : null, r.saldo ? ['Falta', el('strong', {}, dinheiro(r.saldo))] : null, ['Situação', etiqueta(r.situacao)], ['Categoria', r.categoria], ['Origem', r.origemId], ['Última cobrança', r.saldo ? data(r.cobradoEm) : ''], ['Observação', r.observacao], ['Motivo', r.motivo]]),
            b.length ? el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b) : null,
            r.lancamentos.length ? el('ul', { class: 'pagos' }, r.lancamentos.map(function (l) {
              return el('li', {}, el('span', {}, (l.estorno ? 'Estorno de ' : '') + dinheiro(l.valor), el('small', {}, data(l.data) + ', ' + K.nomeForma(l.forma) + ', ' + l.conta + (l.juros ? '. Juros: ' + dinheiro(l.juros) : '') + (l.desconto ? '. Desconto: ' + dinheiro(l.desconto) : '')),
                l.anexos.map(function (a) { return K.botao('Ver ' + a.nome, function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('financeiro.anexo', { id: a.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }, 'liso'); })),
                pode() && !l.estorno && !l.estornado ? K.botao('Anexar comprovante', function () { anexar(l, mudou); }, 'liso') : null,
                admin() && !l.estorno && !l.estornado ? K.botao('Estornar', function () { estornar(l.id, function () { K.api('financeiro.titulo', { id: r.id }).then(mudou); }); }, 'liso') : null);
            })) : null];
        });
      }

      function cobrar(t, c, feito) {
        var texto = el('textarea', { class: 'entrada', id: 'cobranca-texto', rows: 9, value: c.texto }), envio = c.whatsapp ? el('a', { class: 'botao principal', target: '_blank', rel: 'noopener', onclick: function () { envio.href = K.whatsapp(c.whatsapp, texto.value); } }, 'Abrir no WhatsApp') : null;
        if (envio) envio.href = K.whatsapp(c.whatsapp, c.texto);
        var j = K.janela('Cobrar ' + (t.pessoaNome || t.descricao), [c.cobradoEm ? el('p', { class: 'recado neutro' }, 'Já cobrado em ' + data(c.cobradoEm) + '.') : null, el('div', { class: 'campo' }, el('label', { for: 'cobranca-texto' }, 'Mensagem'), texto),
          c.pix ? el('div', { class: 'cobranca-pix' }, el('div', { class: 'codigo-qr' }, K.qr(c.pix, 'QR Code do Pix')), el('div', { class: 'pilha' }, el('p', {}, 'O cliente também pode pagar por este QR Code. O pagamento não é percebido pelo sistema: registre o recebimento quando o dinheiro entrar.'), K.botao('Copiar o código Pix', function () { K.copiar(c.pix); }))) : el('p', { class: 'ajuda' }, 'Preencha a chave Pix em Configurações para a mensagem levar o código copia e cola.'),
          el('div', { class: 'acoes' }, K.botao('Copiar a mensagem', function () { K.copiar(texto.value); }), pode() ? K.botao('Marcar como cobrado', K.executar('financeiro.cobrado', { id: t.id }, function (n) { j.fechar(); feito(n); K.aviso('Cobrança anotada.'); })) : null, envio)]);
      }
      function anexar(l, feito) {
        K.editar({ titulo: 'Anexar comprovante', rota: 'financeiro.anexar', acao: 'Anexar', feito: 'Comprovante anexado.', aoSalvar: feito, campos: [K.campoArquivo({ nome: 'arquivo', rotulo: 'Arquivo', obrigatorio: true })], preparar: function (d) { return K.lerArquivo(d.arquivo).then(function (a) { a.id = l.id; return a; }); } });
      }

      function baixar(o, t, feito) {
        K.editar({ titulo: receber ? 'Registrar recebimento' : 'Registrar pagamento', antes: el('p', { class: 'vago' }, t.descricao + parcela(t) + '. Falta ' + dinheiro(t.saldo) + '.'), rota: 'financeiro.baixar', acao: 'Registrar', feito: receber ? 'Recebimento registrado.' : 'Pagamento registrado.', aoSalvar: feito, valores: { valor: t.saldo.toFixed(2), data: K.hoje() }, preparar: function (d) { d.id = t.id; return d; }, campos: [
          { nome: 'valor', rotulo: receber ? 'Valor recebido' : 'Valor pago', tipo: 'numero', meia: true, obrigatorio: true, ajuda: 'Pode ser só uma parte.' }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS },
          { nome: 'contaId', rotulo: 'Conta', meia: true, opcoes: contas(o), ajuda: 'Em branco: a conta que recebe esta forma.' }, { nome: 'juros', rotulo: 'Juros e multa', tipo: 'numero', meia: true, ajuda: 'Já dentro do valor.' }, { nome: 'desconto', rotulo: 'Desconto', tipo: 'numero', meia: true }] });
      }
    };
  }
  function estornar(id, feito) {
    K.pedirMotivo({ titulo: 'Estornar o lançamento?', texto: 'O lançamento continua no histórico e o contrário dele é registrado hoje.', rota: 'financeiro.estornar', dados: { id: id }, acao: 'Estornar', feito: function () { K.aviso('Estorno registrado.'); feito(); } });
  }

  /* ---------- Caixa e bancos ---------- */
  function telaCaixa(area) {
    var resumo = el('div', { 'data-visita': area.dataset.visita });
    area.append(K.topo('Caixa e bancos', '', pode() ? el('div', { class: 'acoes' }, K.botao('Lançar entrada', lancar('ENTRADA')), K.botao('Lançar saída', lancar('SAIDA')), K.botao('Transferir', transferir)) : null), resumo);
    function tudo() {
      resumo.replaceChildren();
      K.carregar(resumo, function () { return K.api('financeiro.resumo'); }, function (r) {
        return el('div', { class: 'relatorios-caixa' }, el('section', { class: 'pilha' }, el('dl', { class: 'numeros quadro painel' }, el('div', {}, el('dt', {}, 'Saldo total'), el('dd', {}, valor(r.saldo))), r.contas.map(function (c) { return el('div', {}, el('dt', {}, c.nome), el('dd', {}, valor(c.saldo))); })),
          el('div', { class: 'acoes', style: 'justify-content:flex-start' }, r.contas.map(function (c) { return K.botao('Extrato: ' + c.nome, function () { extrato(c); }, 'liso'); }), admin() ? K.botao('Contas e categorias', comOpcoes(cadastros), 'liso') : null)),
          el('section', { class: 'pilha' }, el('h2', {}, 'O que vem pela frente'), K.lista({ itens: r.faixas, nome: ['período', 'períodos'], colunas: [{ rotulo: 'Quando', valor: function (f) { return f.rotulo; } }, { rotulo: 'A receber', numero: true, valor: function (f) { return f.receber ? dinheiro(f.receber) : ''; } }, { rotulo: 'A pagar', numero: true, valor: function (f) { return f.pagar ? dinheiro(f.pagar) : ''; } }, { rotulo: 'Saldo previsto', numero: true, valor: function (f) { return valor(f.previsto); } }] })));
      });
    }
    tudo();
    function lancar(tipo) {
      return comOpcoes(function (o) {
        K.editar({ titulo: tipo === 'ENTRADA' ? 'Lançar entrada' : 'Lançar saída', antes: el('p', { class: 'vago' }, 'Para o que já foi ' + (tipo === 'ENTRADA' ? 'recebido' : 'pago') + '. O que ainda vai vencer entra em ' + (tipo === 'ENTRADA' ? 'Contas a receber.' : 'Contas a pagar.')), rota: 'financeiro.lancar', acao: 'Lançar', feito: 'Lançamento feito.', aoSalvar: tudo, valores: { data: K.hoje() }, preparar: function (d) { d.tipo = tipo; return d; }, campos: [
          { nome: 'descricao', rotulo: 'Descrição', obrigatorio: true, limite: 160 }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }, { nome: 'forma', rotulo: 'Forma', meia: true, obrigatorio: true, opcoes: K.FORMAS }, { nome: 'contaId', rotulo: 'Conta', meia: true, opcoes: contas(o), ajuda: 'Em branco: a conta que recebe esta forma.' },
          { nome: 'categoria', rotulo: 'Categoria', limite: 60, sugestoes: categorias(o, tipo === 'ENTRADA' ? 'RECEITA' : 'DESPESA') }, { nome: 'pessoaId', livre: 'pessoaNome', rotulo: tipo === 'ENTRADA' ? 'De quem' : 'Para quem', tipo: 'busca', itens: o.pessoas }] });
      });
    }
    function transferir(ev) {
      comOpcoes(function (o) {
        if (contas(o).length < 2) return K.aviso('Cadastre outra conta antes, em Contas e categorias.', true);
        K.editar({ titulo: 'Transferir entre contas', rota: 'financeiro.transferir', acao: 'Transferir', feito: 'Transferência registrada.', aoSalvar: tudo, valores: { data: K.hoje() }, campos: [{ nome: 'de', rotulo: 'De', meia: true, obrigatorio: true, opcoes: contas(o) }, { nome: 'para', rotulo: 'Para', meia: true, obrigatorio: true, opcoes: contas(o) }, { nome: 'valor', rotulo: 'Valor', tipo: 'numero', meia: true, obrigatorio: true }, { nome: 'data', rotulo: 'Data', tipo: 'data', meia: true, obrigatorio: true }] });
      })(ev);
    }
    function extrato(c) {
      var lugar = el('div'), n = 0, p = periodo('ext', mes(0), ver);
      K.janela('Extrato: ' + c.nome, [p.elemento, lugar], { larga: true }); ver();
      function ver() {
        lugar.replaceChildren(); lugar.dataset.visita = String(++n);
        K.carregar(lugar, function () { return K.api('financeiro.extrato', Object.assign({ contaId: c.id }, p.ler())); }, function (r) {
          return el('div', { class: 'pilha' }, K.fichas([['Saldo anterior', valor(r.anterior)], ['Saldo no fim', el('strong', {}, valor(r.saldo))]]), K.lista({ itens: r.itens, nome: ['lançamento', 'lançamentos'], vazio: { titulo: 'Nenhum lançamento no período', texto: 'Escolha outras datas.' }, colunas: [
            { rotulo: 'Data', curto: true, valor: function (l) { return data(l.data); } }, { rotulo: 'Descrição', valor: function (l) { return el('span', {}, l.descricao, l.pessoaNome ? el('span', { class: 'vago' }, ' ' + l.pessoaNome) : null); } }, { rotulo: 'Valor', numero: true, valor: function (l) { return valor(l.valor); } }, { rotulo: 'Saldo', numero: true, valor: function (l) { return valor(l.saldo); } }].concat(admin() ? [
              { rotulo: 'Ação', valor: function (l) { return l.podeEstornar ? K.botao('Estornar', function () { estornar(l.id, function () { ver(); tudo(); }); }, 'liso') : ''; } }] : []) }));
        });
      }
    }
    function cadastros(o) {
      var j = K.janela('Contas e categorias', [el('h3', {}, 'Contas'), linhas(o.contas, conta, 'Nova conta'), el('h3', {}, 'Categorias'), linhas(o.categorias, categoria, 'Nova categoria')]);
      function linhas(l, fn, novo) { return el('div', {}, el('ul', { class: 'pagos' }, l.map(function (x) { return el('li', {}, el('span', {}, x.nome, el('small', {}, x.tipo === 'RECEITA' ? 'Entrada' : x.tipo === 'DESPESA' ? 'Saída' : (x.formas || []).map(K.nomeForma).join(', '))), x.ativo ? null : K.etiqueta('Desativada'), K.botao('Alterar', function () { fn(x); }, 'liso')); })), K.botao(novo, function () { fn(); }, 'liso')); }
      function salvo() { j.fechar(); tudo(); comOpcoes(cadastros)(); }
      function conta(c) { K.editar({ titulo: c ? c.nome : 'Nova conta', rota: 'financeiro.contaSalvar', acao: 'Salvar conta', feito: 'Conta salva.', aoSalvar: salvo, valores: c || { tipo: 'BANCO', saldoInicial: '0', ativo: true }, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 60 }, { nome: 'tipo', rotulo: 'Tipo', meia: true, obrigatorio: true, opcoes: TIPO_CONTA }, { nome: 'saldoInicial', rotulo: 'Saldo inicial', tipo: 'numero', meia: true, ajuda: 'O que havia na conta quando começou a usar o sistema.' }, { nome: 'formas', rotulo: 'Recebe e paga por', tipo: 'marcas', opcoes: K.FORMAS, ajuda: 'Cada forma cai em uma conta só.' }, { nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }] }); }
      function categoria(c) { K.editar({ titulo: c ? c.nome : 'Nova categoria', rota: 'financeiro.categoriaSalvar', acao: 'Salvar categoria', feito: 'Categoria salva.', aoSalvar: salvo, valores: c || { ativo: true }, preparar: function (d) { if (c) { d.id = c.id; d.tipo = c.tipo; } return d; }, campos: [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 60 }].concat(c ? [] : [{ nome: 'tipo', rotulo: 'Tipo', obrigatorio: true, opcoes: [{ valor: 'RECEITA', rotulo: 'Entrada' }, { valor: 'DESPESA', rotulo: 'Saída' }] }], [{ nome: 'ativo', rotulo: 'Em uso', tipo: 'booleano' }]) }); }
    }
  }
  K.modulo({ nome: 'financeiro', tabelas: { FIN_CONTAS: 'Contas', FIN_CATEGORIAS: 'Categorias', TITULOS: 'Contas a pagar e receber', FIN_LANCAMENTOS: 'Lançamentos' }, telas: [
    { rota: 'financeiro', grupo: 'Financeiro', titulo: 'Caixa e bancos', icone: 'dinheiro', mostrar: telaCaixa }, { rota: 'receber', grupo: 'Financeiro', titulo: 'A receber', icone: 'entra', mostrar: telaTitulos('RECEBER') }, { rota: 'pagar', grupo: 'Financeiro', titulo: 'A pagar', icone: 'sai', mostrar: telaTitulos('PAGAR') }] });
})();
