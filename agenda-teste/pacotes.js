/* pacotes.js — pacotes vendidos, saldo de sessões e cadastro dos pacotes. */
(function () {
  'use strict';
  var K = KHN, A = K.agenda, el = K.el, dinheiro = K.formato.dinheiro, data = K.formato.data;
  var ANDAMENTO = { ATIVO: ['Ativo', 'certo'], CONCLUIDO: ['Concluído', ''], VENCIDO: ['Vencido', 'erro'], CANCELADO: ['Cancelado', ''] };
  var SESSAO = { CONFIRMADO: 'marcada', REALIZADO: 'realizada', FALTOU: 'faltou', CANCELADO: 'cancelada' };
  function hoje() { return new Date().toLocaleDateString('sv-SE', { timeZone: window.MARCA.fuso }); }
  function plural(n, um, varios) { return n + ' ' + (n === 1 ? um : varios); }
  function composicao(itens, nomes) { return itens.map(function (i) { return i.quantidade + ' de ' + (i.servicoNome || nomes[i.servicoId] || 'serviço removido'); }).join(', '); }
  function erro(e) { K.aviso(e.message, true); }
  function buscarUm(id) { return K.api('pacotesClientes.listar', { id: id }).then(function (r) { return r[0]; }); }

  /* ---------- Na janela do atendimento ---------- */
  K.parte('agenda.detalhes', function (a, janela) {
    if (a.situacao === 'CANCELADO' || a.situacao === 'REAGENDADO') return null;
    var vincular = K.gravador('pacotesClientes.vincular'), area = el('div', { class: 'acoes', style: 'justify-content:flex-start' });
    function mudar(id, texto) { return function (ev) { K.ocupar(ev.currentTarget, function () { return vincular({ agendamentoId: a.id, pacoteClienteId: id }).then(function () { janela.fechar(); K.aviso(texto); janela.atualizar(); }).catch(erro); }); }; }
    if (a.pacoteClienteId) area.append(K.botao('Cobrar à parte', mudar('', 'O atendimento saiu do pacote e passa a ser cobrado.')));
    else if (a.situacao !== 'FALTOU') K.api('pacotesClientes.disponiveis', { agendamentoId: a.id }).then(function (r) {
      r.forEach(function (p) { area.append(K.botao('Usar o pacote ' + p.pacoteNome + ' (' + plural(p.livres, 'sessão livre', 'sessões livres') + ')', mudar(p.id, 'O atendimento agora usa uma sessão do pacote.'))); });
    }).catch(function () { /* a sugestão é opcional: o atendimento continua aberto */ });
    return area;
  });

  /* ---------- Pacote vendido ---------- */
  function detalhes(p, tabela) {
    var admin = K.usuario().perfil === 'ADMIN', j;
    function recarregar(abrir) { return buscarUm(p.id).then(function (n) { tabela.trocar(n); if (abrir) detalhes(n, tabela); }).catch(erro); }
    function marcar(i) { j.fechar(); marcarSessao(p, i, function () { recarregar(true); }); }
    var s = ANDAMENTO[p.andamento], aberto = p.andamento === 'ATIVO', botoes = [];
    if (admin && p.situacao === 'ATIVO') botoes.push(K.botao('Mudar a validade', function () {
      j.fechar();
      K.editar({ titulo: 'Validade do pacote', rota: 'pacotesClientes.validade', acao: 'Salvar validade', feito: 'Validade salva.', valores: p, aoSalvar: function (n) { tabela.trocar(n); detalhes(n, tabela); }, campos: [{ nome: 'validade', rotulo: 'Válido até', tipo: 'data', ajuda: 'Em branco, o pacote não vence.' }] });
    }), K.botao('Cancelar pacote', function () {
      var gravar = K.gravador('pacotesClientes.cancelar'); j.fechar();
      var c = K.janela('Cancelar pacote', [el('p', {}, 'Pacote ' + p.pacoteNome + ' de ' + p.clienteNome + '. As sessões livres deixam de valer.' + (p.saldo.pago ? ' Já foram recebidos ' + dinheiro(p.saldo.pago) + ': se for devolver, registre o estorno depois.' : '')),
        K.formulario([{ nome: 'motivo', rotulo: 'Motivo', obrigatorio: true, limite: 300 }], { acao: 'Cancelar pacote', enviar: function (d) { return gravar({ id: p.id, motivo: d.motivo }).then(function (n) { c.fechar(); K.aviso('Pacote cancelado.'); tabela.trocar(n); detalhes(n, tabela); }); } })]);
    }, 'perigo'));
    j = K.janela('Pacote ' + p.pacoteNome, [
      el('dl', { class: 'fichas' }, [['Cliente', p.clienteNome], ['Situação', el('span', { class: 'etiqueta ' + s[1] }, s[0])], p.motivo ? ['Motivo', p.motivo] : null, ['Compra', data(p.dataCompra)], ['Validade', p.validade ? 'Até ' + data(p.validade) : 'Sem validade'], p.observacoes ? ['Observações', p.observacoes] : null]
        .filter(Boolean).map(function (x) { return [el('dt', {}, x[0]), el('dd', {}, x[1])]; })),
      el('ul', { class: 'saldos' }, p.itens.map(function (i) {
        return el('li', {}, el('span', {}, el('strong', {}, i.servicoNome), el('small', {}, plural(i.livres, 'livre', 'livres') + ' de ' + i.quantidade + (i.marcadas ? ', ' + plural(i.marcadas, 'marcada', 'marcadas') : '') + (i.usadas ? ', ' + plural(i.usadas, 'usada', 'usadas') : ''))),
          aberto && i.livres ? K.botao('Agendar sessão', function () { marcar(i); }) : null);
      })),
      p.sessoes.length ? el('details', {}, el('summary', {}, plural(p.sessoes.length, 'sessão no histórico', 'sessões no histórico')), el('ul', {}, p.sessoes.map(function (x) {
        return el('li', {}, data(x.data) + ' às ' + x.horaInicio + ', ' + x.servicoNome + ', ' + SESSAO[x.situacao] + (x.situacao === 'FALTOU' ? (x.faltaDesconta ? ' (descontada)' : ' (não descontada)') : ''));
      }))) : null,
      K.pagamentos.quadro('PACOTES_CLIENTES', p.id, function () { recarregar(false); }),
      botoes.length ? el('div', { class: 'acoes' }, botoes) : null]);
  }

  function marcarSessao(p, item, feito) {
    var espera = K.janela('Agendar sessão', el('p', { role: 'status' }, 'Carregando…'));
    K.api('servicos.listar').then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var s = r.find(function (x) { return x.id === item.servicoId && x.ativo; });
      if (!s) return K.aviso(item.servicoNome + ' não está disponível para agendamento.', true);
      function horario(min) {
        var gravar = A.gravador('agenda.reservar');
        var j = K.janela(item.servicoNome + ' de ' + p.clienteNome, A.horarioComEncaixe({ servicoId: s.id, duracaoMin: min }, 'Agendar', function (d, h, encaixe) {
          return gravar({ servicoId: s.id, duracaoMin: min, data: d, hora: h, encaixe: encaixe, clienteId: p.clienteId, pacoteClienteId: p.id }).then(function (a) { j.fechar(); K.aviso('Sessão agendada para ' + data(a.data) + ' às ' + a.horaInicio + '.'); feito(); });
        }, hoje()));
      }
      if (s.opcoes.length === 1) return horario(s.opcoes[0].duracaoMin);
      var j2 = K.janela('Duração da sessão', el('div', { class: 'acoes', style: 'justify-content:flex-start' }, s.opcoes.map(function (o) { return K.botao(A.duracao(o.duracaoMin), function () { j2.fechar(); horario(o.duracaoMin); }); })));
    }).catch(function (e) { espera.fechar(); erro(e); });
  }

  /* ---------- Venda ---------- */
  function vender(tabela) {
    var espera = K.janela('Vender pacote', el('p', { role: 'status' }, 'Carregando clientes e pacotes…'));
    Promise.all([K.api('clientes.listar'), K.api('pacotes.listar')]).then(function (r) {
      if (!espera.elemento.isConnected) return;
      espera.fechar();
      var porTexto = {}, tipos = r[1].filter(function (p) { return p.ativo; });
      if (!tipos.length) return K.aviso('Cadastre um pacote antes de vender.', true);
      if (!r[0].length) return K.aviso('Cadastre o cliente antes de vender.', true);
      r[0].forEach(function (c) { porTexto[c.nome + (c.whatsapp ? ', ' + K.formato.telefone(c.whatsapp) : ' (' + c.id + ')')] = c; });
      K.editar({ titulo: 'Vender pacote', rota: 'pacotesClientes.vender', acao: 'Vender pacote', feito: 'Pacote vendido.', valores: { dataCompra: hoje() }, aoSalvar: function (p) { tabela.trocar(p); detalhes(p, tabela); },
        preparar: function (d) {
          var c = porTexto[d.cliente];
          if (!c) { var e = new Error('Cliente: escolha um nome da lista.'); e.codigo = 'VALIDACAO'; throw e; }
          return { clienteId: c.id, pacoteId: d.pacoteId, dataCompra: d.dataCompra, validade: d.validade, observacoes: d.observacoes };
        }, campos: [
          { nome: 'cliente', rotulo: 'Cliente', obrigatorio: true, limite: 160, sugestoes: Object.keys(porTexto).sort(), ajuda: 'Escolha na lista. Cliente novo é cadastrado em Clientes.' },
          { nome: 'pacoteId', rotulo: 'Pacote', obrigatorio: true, opcoes: tipos.map(function (p) { return { valor: p.id, rotulo: p.nome + ', ' + dinheiro(p.preco) }; }) },
          { nome: 'dataCompra', rotulo: 'Data da compra', tipo: 'data', obrigatorio: true }, { nome: 'validade', rotulo: 'Validade', tipo: 'data', ajuda: 'Em branco, vale o prazo definido no pacote.' }, { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }] });
    }).catch(function (e) { espera.fechar(); erro(e); });
  }

  /* ---------- Tela ---------- */
  function tela(area) {
    var visita = area.dataset.visita, admin = K.usuario().perfil === 'ADMIN', vendidos = el('section', { 'data-visita': visita });
    area.append(K.topo('Pacotes', '', K.botao('Vender pacote', function () { vender(tabela); }, 'principal')), vendidos);
    var tabela = K.registros(vendidos, { buscar: function () { return K.api('pacotesClientes.listar'); }, ordenar: function (a, b) { return a.dataCompra + a.id < b.dataCompra + b.id ? 1 : -1; }, lista: {
      nome: ['pacote vendido', 'pacotes vendidos'], buscar: true, aoAbrir: function (p) { detalhes(p, tabela); }, vazio: { titulo: 'Nenhum pacote vendido', texto: 'Ao vender, o saldo de sessões e os pagamentos do cliente aparecem aqui.' }, colunas: [
        { rotulo: 'Cliente', valor: function (p) { return p.clienteNome; } }, { rotulo: 'Pacote', valor: function (p) { return p.pacoteNome; } },
        { rotulo: 'Sessões livres', valor: function (p) { return p.livres + ' de ' + p.itens.reduce(function (s, i) { return s + i.quantidade; }, 0); } }, { rotulo: 'Validade', valor: function (p) { return p.validade ? data(p.validade) : 'Sem validade'; } },
        { rotulo: 'Falta pagar', numero: true, valor: function (p) { return p.saldo.pendente ? dinheiro(p.saldo.pendente) : ''; } }, { rotulo: 'Situação', valor: function (p) { var s = ANDAMENTO[p.andamento]; return el('span', { class: 'etiqueta ' + s[1] }, s[0]); } }] } });
    if (!admin) return;

    var nomes = {}, servicos = [], tipos = el('section', { class: 'pilha', style: 'margin-top:2.5rem', 'data-visita': visita });
    function abrir(p) {
      var usados = (p ? p.itens : []).map(function (i) { return i.servicoId; }), opcoes = servicos.filter(function (s) { return s.ativo || usados.indexOf(s.id) >= 0; });
      if (!opcoes.length) return K.aviso('Cadastre um serviço antes de criar o pacote.', true);
      K.editar({ titulo: p ? p.nome : 'Novo pacote', rota: 'pacotes.salvar', acao: 'Salvar pacote', feito: 'Pacote salvo.', valores: p || { ativo: true, validadeDias: 0, ordem: 0, itens: [{ servicoId: opcoes[0].id, quantidade: 4 }] }, aoSalvar: function (r) { catalogo.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 100 }, { nome: 'descricao', rotulo: 'Descrição', tipo: 'area', limite: 500 },
        { nome: 'itens', rotulo: 'Sessões do pacote', tipo: 'linhas', acrescentar: 'Adicionar serviço', nova: function () { return { servicoId: opcoes[0].id, quantidade: 1 }; }, colunas: [{ nome: 'servicoId', rotulo: 'Serviço', opcoes: opcoes.map(function (s) { return { valor: s.id, rotulo: s.nome }; }) }, { nome: 'quantidade', rotulo: 'Sessões', tipo: 'inteiro' }] },
        { nome: 'preco', rotulo: 'Preço (R$)', tipo: 'numero', obrigatorio: true, ajuda: 'Mudar aqui não altera os pacotes já vendidos.' }, { nome: 'validadeDias', rotulo: 'Validade em dias', tipo: 'inteiro', obrigatorio: true, ajuda: 'Contados da compra. Use 0 para não vencer.' },
        { nome: 'ordem', rotulo: 'Ordem', tipo: 'inteiro', obrigatorio: true, ajuda: 'Os números menores aparecem primeiro.' }, { nome: 'ativo', rotulo: 'Disponível para venda', tipo: 'booleano' }] });
    }
    tipos.append(el('div', { class: 'topo', style: 'margin:0' }, el('h2', {}, 'Pacotes à venda'), K.botao('Novo pacote', function () { abrir(); })));
    area.append(tipos);
    var catalogo = K.registros(tipos, { buscar: function () { return Promise.all([K.api('pacotes.listar'), K.api('servicos.listar')]).then(function (r) { servicos = r[1]; servicos.forEach(function (s) { nomes[s.id] = s.nome; }); return r[0]; }); }, ordenar: function (a, b) { return a.ordem - b.ordem || a.nome.localeCompare(b.nome, 'pt-BR'); }, lista: {
      nome: ['pacote', 'pacotes'], aoAbrir: abrir, vazio: { titulo: 'Nenhum pacote cadastrado', texto: 'Defina os serviços, a quantidade de sessões e o preço.' }, colunas: [
        { rotulo: 'Nome', valor: function (p) { return p.nome; } }, { rotulo: 'Sessões', valor: function (p) { return composicao(p.itens, nomes); } }, { rotulo: 'Validade', valor: function (p) { return p.validadeDias ? p.validadeDias + ' dias' : 'Não vence'; } },
        { rotulo: 'Preço', numero: true, valor: function (p) { return dinheiro(p.preco); } }, { rotulo: 'Venda', valor: function (p) { return el('span', { class: 'etiqueta ' + (p.ativo ? 'certo' : '') }, p.ativo ? 'Disponível' : 'Fora de venda'); } }] } });
  }
  K.modulo({ nome: 'pacotes', tabelas: { PACOTES: 'Pacotes', PACOTES_CLIENTES: 'Pacotes vendidos' }, acoes: { USAR_PACOTE: 'Usou o pacote', COBRAR_A_PARTE: 'Passou a cobrar à parte' }, telas: [{ rota: 'pacotes', titulo: 'Pacotes', icone: 'pacote', mostrar: tela }] });
})();
