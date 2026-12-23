/* orcamentos.js — do orçamento à entrega. */
(function () {
  'use strict';
  var K = KHN, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var SIT = { RASCUNHO: ['Rascunho', ''], ENVIADO: ['Enviado', 'alerta'], VENCIDO: ['Vencido', 'erro'], APROVADO: ['Aprovado', 'certo'], CONCLUIDO: ['Concluído', 'certo'], RECUSADO: ['Recusado', ''], CANCELADO: ['Cancelado', ''] };
  var FILTROS = [['andamento', 'Em andamento', ['RASCUNHO', 'ENVIADO', 'VENCIDO', 'APROVADO']], ['concluidos', 'Concluídos', ['CONCLUIDO']], ['encerrados', 'Recusados e cancelados', ['RECUSADO', 'CANCELADO']]];
  function etiqueta(s) { return K.etiqueta(SIT[s][0], SIT[s][1]); }
  function situacao(o) { return o.aceito && o.situacao === 'ENVIADO' || o.aceitoEm && o.situacao === 'ENVIADO' ? K.etiqueta('Aceito pelo cliente', 'certo') : etiqueta(o.situacao); }
  function primeiroNome(n) { return n.split(' ')[0]; }

  function tela(area) {
    var pode = K.pode('orcamentos', 'EDITAR'), itens = [], filtro = FILTROS[0], estado = {}, lugar = el('div');
    var escolha = el('div', { class: 'abas', role: 'group', 'aria-label': 'Mostrar' }, FILTROS.map(function (f) { return el('button', { type: 'button', 'aria-pressed': String(f === filtro), onclick: function (ev) { filtro = f; escolha.querySelectorAll('button').forEach(function (b) { b.setAttribute('aria-pressed', String(b === ev.currentTarget)); }); desenhar(); } }, f[1]); }));
    area.append(K.topo('Orçamentos', '', pode ? K.botao('Novo orçamento', novo, 'principal') : null), escolha);
    function desenhar() {
      lugar.replaceChildren(K.lista({ itens: itens.filter(function (o) { return filtro[2].indexOf(o.situacao) >= 0; }), estado: estado, nome: ['orçamento', 'orçamentos'], buscar: true, aoAbrir: function (o) { abrir(o.id); },
        vazio: { titulo: filtro === FILTROS[0] ? 'Nenhum orçamento em andamento' : 'Nada aqui', texto: filtro === FILTROS[0] ? 'Monte o primeiro e baixe o PDF para enviar.' : 'Os orçamentos ' + filtro[1].toLowerCase() + ' aparecem nesta lista.', acao: pode && filtro === FILTROS[0] ? { texto: 'Novo orçamento', fn: novo } : null }, colunas: [
          { rotulo: 'Cliente', valor: function (o) { return o.clienteNome; } }, { rotulo: 'Orçamento', valor: function (o) { return o.id + (o.titulo ? ', ' + o.titulo : ''); } }, { rotulo: 'Data', curto: true, valor: function (o) { return data(o.data); } }, { rotulo: 'Entrega', curto: true, valor: function (o) { return data(o.entrega); } },
          { rotulo: 'Total', numero: true, valor: function (o) { return dinheiro(o.total); } }, { rotulo: 'Situação', valor: situacao }] }));
    }
    function trocar(o) { itens = itens.filter(function (x) { return x.id !== o.id; }); itens.unshift(o); itens.sort(function (a, b) { return a.id < b.id ? 1 : -1; }); desenhar(); }
    K.carregar(area, function () { return K.api('orcamentos.listar'); }, function (r) { itens = r; desenhar(); return lugar; });
    function novo(ev) { opcoes(ev.currentTarget, function (o) { formulario(o); }); }
    function opcoes(b, fn) { K.ocupar(b, function () { return K.api('orcamentos.opcoes').then(fn).catch(function (e) { K.aviso(e.message, true); }); }); }

    function abrir(id) {
      K.detalhe('Orçamento ' + id, function () { return K.api('orcamentos.obter', { id: id }); }, function (o, j) {
        var b = [], c = o.condicao || {}, aberto = ['RASCUNHO', 'ENVIADO', 'VENCIDO'].indexOf(o.situacao) >= 0;
        function mudou(texto) { return function (n) { trocar(n); j.mostrar(n); K.aviso(texto); }; }
        function ir(para, texto) { return K.executar('orcamentos.situacao', { id: o.id, para: para }, mudou(texto)); }
        function confirmando(titulo, texto, acao, para, feito) { return function (ev) { var alvo = ev.currentTarget; K.confirmar(titulo, texto, acao).then(function (sim) { if (sim) ir(para, feito)({ currentTarget: alvo }); }); }; }
        if (pode && aberto) b.push(K.botao('Aprovar', confirmando('Aprovar o orçamento?', K.ativo('financeiro') ? 'Depois de aprovado, ele não pode ser alterado. A conta a receber é gerada conforme as configurações.' : 'Depois de aprovado, ele não pode ser alterado.', 'Aprovar', 'APROVADO', 'Orçamento aprovado.'), 'principal'));
        if (pode && o.situacao === 'APROVADO') b.push(K.botao('Concluir a entrega', confirmando('Concluir a entrega?', 'O que o tipo de operação prevê para a entrega é lançado agora.', 'Concluir', 'CONCLUIDO', 'Entrega concluída.'), 'principal'));
        b.push(K.botao('Baixar o PDF', function (ev) { K.ocupar(ev.currentTarget, function () { return K.api('orcamentos.pdf', { id: o.id }).then(K.baixar).catch(function (e) { K.aviso(e.message, true); }); }); }));
        if (o.clienteWhatsapp && aberto) b.push(el('a', { class: 'botao', target: '_blank', rel: 'noopener', href: K.whatsapp(o.clienteWhatsapp, 'Olá, ' + primeiroNome(o.clienteNome) + '! Segue o orçamento ' + o.id + (o.titulo ? ' (' + o.titulo + ')' : '') + ', no total de ' + dinheiro(o.total) + (o.validade ? ', válido até ' + data(o.validade) : '') + '.') }, 'Abrir no WhatsApp'));
        if (pode && ['RASCUNHO', 'ENVIADO'].indexOf(o.situacao) >= 0) b.push(K.botao('Link para aprovar', K.executar('orcamentos.gerarLink', { id: o.id }, function (n) { trocar(n); j.mostrar(n); link(n); })));
        if (pode && o.situacao === 'RASCUNHO') b.push(K.botao('Marcar como enviado', ir('ENVIADO', 'Marcado como enviado.')));
        if (pode && aberto) b.push(K.botao('Alterar', function (ev) { opcoes(ev.currentTarget, function (x) { formulario(x, o, function (n) { j.mostrar(n); }); }); }), K.botao('Cliente recusou', function () { K.pedirMotivo({ titulo: 'Cliente recusou', texto: 'O motivo ajuda a entender por que as vendas não fecham.', rota: 'orcamentos.situacao', dados: { id: o.id, para: 'RECUSADO' }, acao: 'Registrar recusa', feito: mudou('Recusa registrada.') }); }));
        if (pode && o.situacao === 'RECUSADO') b.push(K.botao('Reabrir', ir('RASCUNHO', 'Orçamento reaberto.')));
        if (pode) b.push(K.botao('Copiar para um novo', function (ev) { opcoes(ev.currentTarget, function (x) { j.fechar(); formulario(x, Object.assign({}, o, { id: '', data: '', validade: x.validade, entrega: '', condicao: Object.assign({}, c, { primeiro: '' }) })); }); }));
        if (K.pode('orcamentos', 'TUDO') && ['APROVADO', 'CONCLUIDO'].indexOf(o.situacao) >= 0) b.push(K.botao('Cancelar orçamento', function () { K.pedirMotivo({ titulo: 'Cancelar o orçamento?', texto: 'As contas a receber, a baixa no estoque e a comissão são desfeitas.', rota: 'orcamentos.cancelar', dados: { id: o.id }, acao: 'Cancelar orçamento', feito: mudou('Orçamento cancelado.') }); }, 'perigo'));
        var resto = o.total - (c.entrada || 0);
        return [K.fichas([['Cliente', o.clienteNome], ['Título', o.titulo], ['Situação', situacao(o)], ['Aceite', o.aceitoEm ? o.aceitoPor + ', em ' + K.formato.dataHora(o.aceitoEm) : ''], ['Data', data(o.data)], ['Válido até', data(o.validade)], ['Entrega', data(o.entrega)], ['Responsável', o.equipeNome], ['Operação', o.operacao.nome], ['Motivo', o.motivo]]),
          el('div', { class: 'acoes', style: 'justify-content:flex-start' }, b), K.partes('orcamento.detalhes', o, j), K.tabelaItens(o.itens),
          K.fichas([['Acréscimo', o.acrescimo ? dinheiro(o.acrescimo) : ''], ['Desconto', o.desconto ? dinheiro(o.desconto) : ''], ['Total', el('strong', {}, dinheiro(o.total))], ['Pagamento', (c.entrada ? 'Entrada de ' + dinheiro(c.entrada) + (resto > 0 ? ' e ' : '') : '') + (resto > 0 ? (c.parcelas > 1 ? c.parcelas + ' parcelas' : c.entrada ? 'o restante' : 'À vista') + (c.primeiro ? (c.parcelas > 1 ? ', a primeira em ' : ' em ') + data(c.primeiro) : '') : '')],
            K.pode('produtos', 'EDITAR') && o.custo ? ['Margem sobre os itens', dinheiro(o.margem) + ' (sem mão de obra e despesas)'] : null, ['Observações', o.observacoes]])];
      }, { larga: true });
    }

    function link(o) {
      var url = K.linkPublico('orcamento/' + o.token);
      K.janela('Link do orçamento ' + o.id, [el('p', {}, 'O cliente abre no celular, sem senha, vê os itens e responde se aceita.'), el('p', { class: 'copiavel' }, url), el('div', { class: 'acoes', style: 'justify-content:flex-start' },
        o.clienteWhatsapp ? el('a', { class: 'botao principal', target: '_blank', rel: 'noopener', href: K.whatsapp(o.clienteWhatsapp, 'Olá, ' + primeiroNome(o.clienteNome) + '! Segue o seu orçamento, no total de ' + dinheiro(o.total) + '. Veja os itens e responda por aqui: ' + url) }, 'Enviar pelo WhatsApp') : null,
        K.botao('Copiar o link', function () { K.copiar(url); }), K.botao('Ver como o cliente', function () { K.verPublico('orcamento/' + o.token); }))]);
    }

    function formulario(x, o, feito) {
      if (!x.clientes.length) return K.aviso('Cadastre o cliente antes, em ' + K.termo('Clientes') + '.', true);
      var total = el('strong', {}, dinheiro(0)), itens = 0, efeito = el('p', { class: 'ajuda' }), c = o && o.condicao || {}, alterar = o && o.id;
      function op(d) { return x.operacoes.find(function (y) { return y.codigo === d.operacao; }) || {}; }
      var valores = o ? { clienteId: o.clienteId, titulo: o.titulo, operacao: o.operacao.codigo, equipeId: o.equipeId, itens: o.itens, acrescimo: o.acrescimo || '', desconto: o.desconto || '', entrada: c.entrada || '', parcelas: c.parcelas || 1, primeiro: c.primeiro, validade: o.validade, entrega: o.entrega, observacoes: o.observacoes } : { operacao: x.operacoes[0].codigo, parcelas: 1, validade: x.validade };
      if (!x.operacoes.some(function (y) { return y.codigo === valores.operacao; })) valores.operacao = x.operacoes[0].codigo;
      K.editar({ titulo: alterar ? 'Alterar ' + o.id : 'Novo orçamento', larga: true, rota: 'orcamentos.salvar', acao: 'Salvar orçamento', feito: 'Orçamento salvo.', valores: valores, aoSalvar: function (n) { trocar(n); if (feito) feito(n); else abrir(n.id); }, preparar: function (d) {
        var r = alterar ? { id: o.id, data: o.data } : {}; ['clienteId', 'titulo', 'operacao', 'equipeId', 'itens', 'acrescimo', 'desconto', 'validade', 'entrega', 'observacoes'].forEach(function (k) { r[k] = d[k] || ''; });
        r.condicao = { entrada: d.entrada, parcelas: d.parcelas, primeiro: d.primeiro };
        return r;
      }, campos: [{ nome: 'clienteId', rotulo: 'Cliente', tipo: 'busca', obrigatorio: true, itens: x.clientes.map(function (p) { return { id: p.id, nome: p.nome, detalhe: K.formato.telefone(p.whatsapp) }; }) }, { nome: 'titulo', rotulo: 'Título', limite: 120, ajuda: 'Exemplo: armário da cozinha.' },
        K.camposItens({ produtos: x.produtos, unidades: x.unidades, livre: true, medidas: K.ajuste('orcamentos.medidas'), preco: function (p) { return p.preco; }, rotuloPreco: K.ajuste('orcamentos.medidas') ? 'Valor (un ou m²)' : 'Valor', aoMudar: function (t) { itens = t; somar(); } }),
        { nome: 'acrescimo', rotulo: 'Acréscimo', tipo: 'numero', meia: true, ajuda: 'Frete, instalação.' }, { nome: 'desconto', rotulo: 'Desconto', tipo: 'numero', meia: true },
        { nome: 'resumo', rotulo: 'Total', tipo: 'proprio', criar: function () { return { elemento: el('p', { class: 'total' }, total), ler: function () { return ''; } }; } },
        { tipo: 'titulo', rotulo: 'Pagamento' }, { nome: 'entrada', rotulo: 'Entrada', tipo: 'numero', meia: true }, { nome: 'parcelas', rotulo: 'Parcelas do restante', tipo: 'inteiro', meia: true, obrigatorio: true }, { nome: 'primeiro', rotulo: 'Primeiro vencimento', tipo: 'data', meia: true, ajuda: 'Em branco: no dia da aprovação.' },
        { tipo: 'titulo', rotulo: 'Mais informações' }, { nome: 'validade', rotulo: 'Válido até', tipo: 'data', meia: true }, { nome: 'entrega', rotulo: 'Previsão de entrega', tipo: 'data', meia: true }].concat(x.equipe.length ? [{ nome: 'equipeId', rotulo: 'Responsável', meia: true, opcoes: x.equipe.map(function (e) { return { valor: e.id, rotulo: e.nome }; }) }] : [],
        [{ nome: 'operacao', rotulo: 'Operação', meia: true, obrigatorio: true, opcoes: x.operacoes.map(function (y) { return { valor: y.codigo, rotulo: y.nome }; }) }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1500, ajuda: 'Aparecem no PDF.' }]) });
      var f = total.closest('form'); f.addEventListener('input', somar); f.addEventListener('change', somar); f.querySelector('.acoes').before(efeito); somar();
      function somar() {
        if (!total.isConnected) return;
        var d = total.closest('form').ler(); total.textContent = dinheiro(itens + K.lerNumero(d.acrescimo) - K.lerNumero(d.desconto)); efeito.textContent = 'Ao ser aprovado e entregue: ' + K.efeitosOperacao(op(d), x.efeitos).toLowerCase() + '.';
      }
    }
  }
  K.modulo({ nome: 'orcamentos', tabelas: { ORCAMENTOS: 'Orçamentos' }, acoes: { APROVAR: 'Aprovou', CONCLUIR: 'Concluiu' }, telas: [{ rota: 'orcamentos', grupo: 'Vendas', titulo: 'Orçamentos', icone: 'orcamento', mostrar: tela }] });
})();
