/* KHN Soluções — demonstração do painel do KHN Encomendas.
 * Servidor simulado no próprio navegador, com dados fictícios.
 * Nada é enviado a lugar nenhum; ao recarregar a página, tudo volta ao início. */
(function () {
  'use strict';
  var API_URL = 'demo:encomendas-painel';
  var EMAIL = 'demo@khnsolucoes.com.br';
  window.APP_CONFIG = { apiUrl: API_URL };
  // Entra direto na demonstração (login de teste, sem Google)
  try { sessionStorage.setItem('khn.demo.sessao.encomendas', JSON.stringify({ idToken: 'demo', email: EMAIL })); } catch (e) { /* sem storage */ }

  /* ---------- utilidades ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function hoje() { return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  function addDias(s, n) { var d = new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
  function diaSemana(s) { return new Date(Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10))).getUTCDay(); }
  function agoraIso() { var d = new Date(); return hoje() + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':00'; }
  function arred(v) { return Math.round((Number(v) || 0) * 100) / 100; }
  function numero(v) { return Number(String(v == null ? '' : v).replace(',', '.')) || 0; }
  function soDigitos(v) { return String(v || '').replace(/\D/g, ''); }
  function copia(o) { return JSON.parse(JSON.stringify(o)); }
  function erro(code, message) { return { ok: false, error: { code: code, message: message } }; }
  var seq = 100;
  function novoId(p) { return p + (++seq); }
  var HOJE = hoje();
  var INDISPONIVEL = 'Na demonstração esta função não está disponível. Ela funciona na versão completa do sistema.';

  /* ---------- cadastros ---------- */
  var ME = { id: 'u1', nome: 'Ana Demonstração', email: EMAIL, perfil: 'ADMIN', perfil_nome: 'Administradora' };
  var CONFIG = {
    nome_negocio: 'Doceria Exemplo', responsavel: 'Ana Demonstração', slogan: 'Doces e salgados para a sua festa',
    apresentacao: 'Esta é uma demonstração do KHN Encomendas com dados fictícios.', cidade: 'Cidade Exemplo - RS', endereco: 'Rua das Flores, 200 - Centro',
    maps_url: '', whatsapp: '5551999990000', instagram: 'doceriaexemplo.demo', email_contato: 'contato@exemplo.com.br',
    entrega_ativa: 'true', retirada_ativa: 'true', taxa_entrega_modo: 'FIXA', taxa_entrega_fixa: '10', taxa_entrega_km: '2', taxa_entrega_minima: '8',
    sinal_percentual: '50', devolucao_sinal_percentual: '50', antecedencia_encomenda_dias: '7', orcamento_validade_dias: '7',
    politica_cancelamento: 'Encomendas são confirmadas com sinal de {sinal}%. Em cancelamentos com mais de 48 h, devolvemos {devolucao}% do sinal.',
    chave_pix: 'demonstracao@exemplo.com.br', pix_titular: 'Doceria Exemplo',
    taxa_debito_percentual: '1,99', taxa_credito_percentual: '4,99', taxa_credito_2x_percentual: '6,5',
    valor_hora_mao_obra: '25', custos_fixos_percentual: '10', gas_energia_percentual: '5', lucro_alvo_percentual: '40',
    msg_confirmacao: 'Olá, {nome}! Seu pedido {numero} está confirmado para {data}.', msg_orcamento: 'Olá, {nome}! Segue o orçamento do pedido {numero}: {total}.',
    msg_pagamento: 'Olá, {nome}! Para confirmar o pedido {numero}, o sinal é de {valor}. Pix: {pix}.', msg_pronto: 'Olá, {nome}! Seu pedido {numero} está pronto.',
    msg_lembrete: 'Olá, {nome}! Lembrando do seu pedido {numero} amanhã.', etiqueta_frase: 'Feito com carinho',
    capacidade_dia: '{"pedidos":6}', datas_bloqueadas: ''
  };
  var PMETA = {
    categorias: { BOLOS: 'Bolos', DOCES: 'Doces', SALGADOS: 'Salgados', TORTAS: 'Tortas', KITS: 'Kits festa' },
    modos: { ENCOMENDA: 'Sob encomenda', VITRINE: 'Pronta-entrega (vitrine)', CONSULTA: 'Sob consulta' },
    unidades_venda: { UN: { nome: 'unidade', sufixo: 'un', divisor: 1 }, CENTO: { nome: 'cento', sufixo: 'cento', divisor: 100 }, KG: { nome: 'quilo', sufixo: 'kg', divisor: 1 } }
  };
  var META = {
    categorias_receita: { MASSA: 'Massa', RECHEIO: 'Recheio', COBERTURA: 'Cobertura', SALGADO: 'Salgado', DOCE: 'Doce' },
    categorias_insumo: { INGREDIENTE: 'Ingrediente', EMBALAGEM: 'Embalagem' },
    unidades: { g: { nome: 'g', base: 'g' }, kg: { nome: 'kg', base: 'g' }, ml: { nome: 'ml', base: 'ml' }, L: { nome: 'L', base: 'ml' }, un: { nome: 'un', base: 'un' } },
    unidades_insumo: ['g', 'kg', 'ml', 'L', 'un']
  };
  var OMETA = {
    status: { SOLICITADO: 'Aguardando orçamento', AGUARDANDO_CONFIRMACAO: 'Aguardando confirmação', ORCAMENTO_ENVIADO: 'Orçamento enviado', AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
      CONFIRMADO: 'Confirmado', EM_PRODUCAO: 'Em produção', PRONTO: 'Pronto', ENTREGUE: 'Entregue', CANCELADO: 'Cancelado', RECUSADO: 'Orçamento recusado' },
    formas: { PIX: 'Pix', DINHEIRO: 'Dinheiro', CARTAO_DEBITO: 'Cartão de débito', CARTAO_CREDITO: 'Cartão de crédito', TRANSFERENCIA: 'Transferência' }
  };
  function produto(id, nome, cat, desc, modo, un, min, mult, tamanhos, sabores, adicionais, custoPct, estoque) {
    return { id: id, nome: nome, categoria: cat, descricao: desc, foto_url: '', modo_venda: modo, estoque: estoque || 0, unidade_venda: un, qtd_minima: min, multiplo: mult,
      exibir_site: true, destaque: false, ordem: 0, ativo: true, observacoes: '',
      tamanhos: tamanhos.map(function (t) { return { id: t[0], nome: t[1], preco: t[2], descricao: t[3] || '', composicao: [] }; }),
      sabores: (sabores || []).map(function (s) { return { id: s[0], nome: s[1], ativo: true }; }),
      adicionais: (adicionais || []).map(function (a) { return { id: a[0], nome: a[1], preco: a[2], ativo: true }; }),
      custo_pct: custoPct };
  }
  var PRODUTOS = [
    produto('bolo-choc', 'Bolo de chocolate', 'BOLOS', 'Massa de chocolate com recheio à escolha e cobertura de ganache.', 'ENCOMENDA', 'KG', 1.5, 0.5, [['u', 'Único', 95]],
      [['brig', 'Brigadeiro'], ['ninho', 'Ninho com morango'], ['ddl', 'Doce de leite']], [['topo', 'Topo personalizado', 25]], 0.42),
    produto('pote', 'Bolo no pote', 'DOCES', 'Camadas de bolo e creme, pronto para levar.', 'VITRINE', 'UN', 1, 1, [['u', 'Único', 12]], [['choc', 'Chocolate'], ['ninho', 'Ninho'], ['limao', 'Limão']], [], 0.38, 14),
    produto('brigadeiro', 'Brigadeiro gourmet', 'DOCES', 'Brigadeiros enrolados à mão, em forminhas.', 'ENCOMENDA', 'CENTO', 50, 25, [['u', 'Único', 190]], [['trad', 'Tradicional'], ['branco', 'Branco'], ['cafe', 'Café']], [], 0.35),
    produto('finos', 'Docinhos finos', 'DOCES', 'Camafeu, bombom de uva e trufas sortidas.', 'ENCOMENDA', 'CENTO', 50, 25, [['u', 'Único', 260]], [], [], 0.4),
    produto('coxinha', 'Coxinha', 'SALGADOS', 'Massa leve e recheio cremoso.', 'ENCOMENDA', 'CENTO', 50, 25, [['u', 'Único', 110]], [['frango', 'Frango'], ['catupiry', 'Frango com requeijão']], [], 0.45),
    produto('pastel', 'Mini pastel', 'SALGADOS', 'Carne, queijo ou pizza.', 'ENCOMENDA', 'CENTO', 50, 25, [['u', 'Único', 100]], [['carne', 'Carne'], ['queijo', 'Queijo'], ['pizza', 'Pizza']], [], 0.66),
    produto('torta-limao', 'Torta de limão', 'TORTAS', 'Base crocante, creme de limão e merengue.', 'CONSULTA', 'UN', 1, 1, [['p', 'Pequena', 70, '8 fatias'], ['g', 'Grande', 120, '16 fatias']], [], [], 0.4),
    produto('kit20', 'Kit festa 20 pessoas', 'KITS', 'Bolo de 2 kg, 100 docinhos e 100 salgados.', 'ENCOMENDA', 'UN', 1, 1, [['u', 'Único', 380]], [], [['topo', 'Topo personalizado', 25]], 0.48)
  ];
  var RECEITAS = [
    ['r1', 'Massa de chocolate', 'MASSA', 2, 'kg', 38.4], ['r2', 'Recheio de brigadeiro', 'RECHEIO', 1.2, 'kg', 31.9], ['r3', 'Ganache meio amargo', 'COBERTURA', 0.8, 'kg', 29.5],
    ['r4', 'Massa de coxinha', 'SALGADO', 100, 'un', 22.7], ['r5', 'Brigadeiro tradicional', 'DOCE', 100, 'un', 41.2], ['r6', 'Creme de limão', 'RECHEIO', 1, 'kg', 18.6]
  ].map(function (r) { return { id: r[0], nome: r[1], categoria: r[2], rendimento_qtd: r[3], rendimento_unidade: r[4], ativo: true,
    custo: { total: r[5], unitario: arred(r[5] / r[3] * 10000) / 10000, avisos: [], preco_sugerido: arred(r[5] / r[3] * 1.8) } }; });
  var INSUMOS = [
    ['i1', 'Chocolate meio amargo', 'INGREDIENTE', 1, 'kg', 54.9, 'g'], ['i2', 'Leite condensado', 'INGREDIENTE', 395, 'g', 7.49, 'g'], ['i3', 'Farinha de trigo', 'INGREDIENTE', 5, 'kg', 24.9, 'g'],
    ['i4', 'Creme de leite', 'INGREDIENTE', 200, 'g', 3.99, 'g'], ['i5', 'Ovos', 'INGREDIENTE', 30, 'un', 21.9, 'un'], ['i6', 'Forminha nº 4', 'EMBALAGEM', 100, 'un', 9.9, 'un'],
    ['i7', 'Caixa para bolo 2 kg', 'EMBALAGEM', 10, 'un', 38, 'un']
  ].map(function (i) {
    var fator = i[4] === 'kg' ? 1000 : 1;
    return { id: i[0], nome: i[1], categoria: i[2], qtd_compra: i[3], unidade_compra: i[4], preco_compra: i[5], unidade_base: i[6], custo_base: i[5] / (i[3] * fator), marca: '', ativo: true };
  });
  var NOMES = ['Mariana Alves', 'Fernanda Costa', 'Juliana Rocha', 'Patrícia Lima', 'Camila Souza', 'Beatriz Martins', 'Luana Ferreira', 'Renata Gomes', 'Aline Ribeiro', 'Débora Castro', 'Carla Mendes', 'Sabrina Teixeira'];
  var CLIENTES = NOMES.map(function (n, i) {
    return { id: 'c' + (i + 1), nome: n, whatsapp: '5551998' + pad(30 + i) + pad(40 + i) + pad(i), email: '', endereco: i % 3 ? 'Rua Exemplo, ' + (100 + i * 10) + ' - Bairro Demonstração' : '',
      observacoes: i === 4 ? 'Prefere menos açúcar.' : '', criado_em: addDias(HOJE, -90 + i) };
  });
  var PEDIDOS = [], AUDIT = [];
  var USUARIOS = [{ id: 'u1', nome: ME.nome, email: EMAIL, perfil: 'ADMIN', perfil_nome: 'Administradora', ativo: true, ultimo_acesso: HOJE + 'T08:30:00' },
    { id: 'u2', nome: 'Bruno Ajudante', email: 'ajudante@exemplo.com.br', perfil: 'OPERADOR', perfil_nome: 'Produção', ativo: true, ultimo_acesso: addDias(HOJE, -2) + 'T14:10:00' }];

  function prod(id) { return PRODUTOS.filter(function (p) { return p.id === id; })[0]; }
  function cliente(id) { return CLIENTES.filter(function (c) { return c.id === id; })[0]; }
  function pedido(id) { return PEDIDOS.filter(function (p) { return p.id === id; })[0]; }
  function log(acao, det) { AUDIT.unshift({ quando: agoraIso(), usuario: EMAIL, acao: acao, detalhes: det || null }); }

  /* ---------- cálculo de itens e totais ---------- */
  function montarItem(it) {
    if (it.livre) {
      var q = numero(it.quantidade) || 1, vu = numero(it.valor_unit);
      if (!String(it.descricao || '').trim()) return null;
      return { livre: true, descricao: String(it.descricao).trim(), quantidade: q, valor_unit: vu, valor: arred(q * vu), custo: 0 };
    }
    var p = prod(it.produto_id); if (!p) return null;
    var t = p.tamanhos.filter(function (x) { return x.id === it.tamanho_id; })[0] || p.tamanhos[0];
    var s = p.sabores.filter(function (x) { return x.id === it.sabor_id; })[0];
    var ads = (it.adicionais || []).map(function (a) { var id = a.id || a; return p.adicionais.filter(function (x) { return x.id === id; })[0]; }).filter(Boolean);
    var qtd = numero(it.quantidade) || p.qtd_minima;
    var div = PMETA.unidades_venda[p.unidade_venda].divisor;
    var base = t.preco * qtd / div, extra = ads.reduce(function (sum, a) { return sum + a.preco; }, 0);
    var valor = arred(base + extra);
    return { produto_id: p.id, produto_nome: p.nome, tamanho_id: t.id, tamanho_nome: t.nome, sabor_id: s ? s.id : '', sabor_nome: s ? s.nome : '',
      adicionais: ads.map(function (a) { return { id: a.id, nome: a.nome, preco: a.preco }; }), quantidade: qtd, unidade_venda: p.unidade_venda,
      valor_unit: arred(t.preco / div), valor: valor, custo: arred(base * p.custo_pct), observacao: it.observacao || '', categoria: p.categoria };
  }
  function recalcular(p) {
    p.subtotal = arred((p.itens || []).reduce(function (s, i) { return s + i.valor; }, 0));
    var taxa = p.entrega_tipo === 'ENTREGA' ? (p.taxa_entrega === null ? 0 : p.taxa_entrega) : 0;
    p.total = arred(Math.max(0, p.subtotal + taxa - (p.desconto || 0)));
    p.custo_total = arred((p.itens || []).reduce(function (s, i) { return s + (i.custo || 0); }, 0));
    p.pago = arred((p.pagamentos || []).filter(function (x) { return !x.estornado; }).reduce(function (s, x) { return s + (x.tipo === 'DEVOLUCAO' ? -x.valor : x.valor); }, 0));
    p.falta_pagar = arred(Math.max(0, p.total - p.pago));
    p.valor_exigido = arred(p.total * p.sinal_percentual / 100);
    p.devolucao_sugerida = arred(Math.min(p.pago, p.valor_exigido * numero(CONFIG.devolucao_sinal_percentual) / 100) + Math.max(0, p.pago - p.valor_exigido));
    p.status_nome = OMETA.status[p.status];
    p.orcamento_vencido = p.status === 'ORCAMENTO_ENVIADO' && p.orcamento && p.orcamento.validade < HOJE;
    return p;
  }
  function historico(p, para, nota) { p.historico.push({ quando: agoraIso(), para: para, nota: nota || '', por: EMAIL }); }
  function mudar(p, para, nota) { p.status = para; historico(p, para, nota); recalcular(p); log('PEDIDO_STATUS', { numero: p.numero, status: para }); return copia(p); }
  var numeroSeq = 230;
  function novoPedido(c, dados) {
    var p = {
      id: novoId('p'), numero: '#' + (++numeroSeq), tipo: dados.tipo || 'DIRETO', origem: dados.origem || 'PAINEL', status: dados.status || 'AGUARDANDO_PAGAMENTO',
      cliente_id: c.id, cliente_nome: c.nome, cliente_whatsapp: c.whatsapp, data_entrega: dados.data_entrega, horario: dados.horario || '',
      entrega_tipo: dados.entrega_tipo || 'RETIRADA', endereco_entrega: dados.entrega_tipo === 'ENTREGA' ? dados.endereco_entrega || c.endereco : '',
      itens: [], taxa_entrega: dados.entrega_tipo === 'ENTREGA' ? numero(CONFIG.taxa_entrega_fixa) : null, desconto: 0, sinal_percentual: numero(CONFIG.sinal_percentual),
      descricao: dados.descricao || '', fotos_ref: [], observacoes_cliente: dados.observacoes_cliente || '', observacoes_internas: dados.observacoes_internas || '',
      motivo_cancelamento: '', pagamentos: [], historico: [], orcamento: null, calendar_sync: 'OK', lembrete_enviado_em: '', criado_em: dados.criado_em || agoraIso()
    };
    p.itens = (dados.itens || []).map(montarItem).filter(Boolean);
    historico(p, p.status, p.origem === 'SITE' ? 'pedido feito pelo site' : 'pedido registrado no painel');
    PEDIDOS.push(recalcular(p));
    return p;
  }
  function pagar(p, valor, forma, data, tipo) {
    var cartao = forma.indexOf('CARTAO') === 0 && tipo !== 'DEVOLUCAO';
    var taxa = forma === 'CARTAO_DEBITO' ? numero(CONFIG.taxa_debito_percentual) : forma === 'CARTAO_CREDITO' ? numero(CONFIG.taxa_credito_percentual) : 0;
    var acres = cartao ? arred(valor * taxa / 100) : 0;
    p.pagamentos.push({ id: novoId('g'), pedido_id: p.id, tipo: tipo || 'PAGAMENTO', forma: forma, parcelas: 1, valor: arred(valor), valor_cobrado: arred(valor + acres), acrescimo: acres,
      data: data || HOJE, observacao: '', estornado: false, estorno_motivo: '' });
    recalcular(p);
  }

  // Pedidos fictícios: 3 semanas para trás e 2 para frente
  (function semear() {
    var modelos = [
      [{ produto_id: 'bolo-choc', sabor_id: 'brig', quantidade: 2, adicionais: ['topo'] }, { produto_id: 'brigadeiro', sabor_id: 'trad', quantidade: 100 }],
      [{ produto_id: 'coxinha', sabor_id: 'frango', quantidade: 100 }, { produto_id: 'pastel', sabor_id: 'queijo', quantidade: 50 }],
      [{ produto_id: 'kit20', quantidade: 1 }],
      [{ produto_id: 'torta-limao', tamanho_id: 'g', quantidade: 1 }, { produto_id: 'finos', quantidade: 50 }],
      [{ produto_id: 'pote', sabor_id: 'ninho', quantidade: 6 }],
      [{ produto_id: 'bolo-choc', sabor_id: 'ninho', quantidade: 1.5 }]
    ];
    var formas = ['PIX', 'PIX', 'DINHEIRO', 'CARTAO_CREDITO', 'CARTAO_DEBITO'];
    var plano = [
      [-20, 'ENTREGUE'], [-18, 'ENTREGUE'], [-15, 'ENTREGUE'], [-13, 'CANCELADO'], [-12, 'ENTREGUE'], [-10, 'ENTREGUE'], [-8, 'ENTREGUE'], [-6, 'ENTREGUE'],
      [-4, 'ENTREGUE'], [-3, 'ENTREGUE'], [-1, 'ENTREGUE'], [0, 'PRONTO'], [0, 'EM_PRODUCAO'], [1, 'CONFIRMADO'], [1, 'EM_PRODUCAO'], [2, 'CONFIRMADO'],
      [4, 'AGUARDANDO_PAGAMENTO'], [6, 'CONFIRMADO'], [8, 'AGUARDANDO_CONFIRMACAO'], [9, 'ORCAMENTO_ENVIADO'], [11, 'SOLICITADO'], [12, 'AGUARDANDO_PAGAMENTO'], [14, 'CONFIRMADO']
    ];
    plano.forEach(function (x, k) {
      var data = addDias(HOJE, x[0]); if (diaSemana(data) === 1) data = addDias(data, 1);
      var c = CLIENTES[k % CLIENTES.length], ent = k % 3 === 0 ? 'ENTREGA' : 'RETIRADA';
      var pers = x[1] === 'SOLICITADO' || x[1] === 'ORCAMENTO_ENVIADO';
      var p = novoPedido(c, { tipo: pers ? 'PERSONALIZADO' : 'DIRETO', origem: k % 2 ? 'SITE' : 'PAINEL', status: 'AGUARDANDO_CONFIRMACAO', data_entrega: data,
        horario: ['10:00', '14:30', '16:00', '18:00'][k % 4], entrega_tipo: ent, endereco_entrega: c.endereco || 'Av. Demonstração, 500',
        itens: x[1] === 'SOLICITADO' ? [] : modelos[k % modelos.length], criado_em: addDias(data, -9) + 'T10:00:00',
        descricao: pers ? 'Bolo de aniversário tema jardim, 3 kg, com 100 docinhos personalizados.' : '' });
      if (pers) p.observacoes_cliente = 'Festa infantil para 40 pessoas.';
      if (x[1] === 'ORCAMENTO_ENVIADO') { p.orcamento = { versao: 1, validade: addDias(HOJE, 5), mensagem: '' }; }
      var pagos = ['CONFIRMADO', 'EM_PRODUCAO', 'PRONTO', 'ENTREGUE', 'CANCELADO'];
      if (pagos.indexOf(x[1]) >= 0) {
        pagar(p, x[1] === 'ENTREGUE' && k % 4 ? p.total : p.valor_exigido, formas[k % formas.length], addDias(data, -7));
        if (x[1] === 'ENTREGUE' && k % 4 === 0) pagar(p, p.falta_pagar, 'PIX', data);
      }
      p.status = x[1]; historico(p, x[1], x[1] === 'CANCELADO' ? 'cliente desistiu' : '');
      if (x[1] === 'CANCELADO') p.motivo_cancelamento = 'Cliente desistiu da festa.';
      recalcular(p);
    });
    log('LOGIN', { email: EMAIL });
  })();

  /* ---------- consultas ---------- */
  var GRUPOS = { novos: ['SOLICITADO', 'AGUARDANDO_CONFIRMACAO'], orcamentos: ['ORCAMENTO_ENVIADO'], receber: ['AGUARDANDO_PAGAMENTO'],
    producao: ['CONFIRMADO', 'EM_PRODUCAO', 'PRONTO'], concluidos: ['ENTREGUE'], cancelados: ['CANCELADO', 'RECUSADO'] };
  var VENDA = ['CONFIRMADO', 'EM_PRODUCAO', 'PRONTO', 'ENTREGUE'];
  function ordenar(l) { return l.sort(function (a, b) { return (a.data_entrega + a.horario).localeCompare(b.data_entrega + b.horario); }); }
  function periodo(de, ate) { return PEDIDOS.filter(function (p) { return p.data_entrega >= de && p.data_entrega <= ate; }); }
  function relatorio(de, ate) {
    var l = periodo(de, ate).filter(function (p) { return VENDA.indexOf(p.status) >= 0; });
    var itens = 0, desconto = 0, custo = 0, entrega = 0, total = 0, prods = {}, cats = {};
    l.forEach(function (p) {
      total += p.total; desconto += p.desconto || 0; custo += p.custo_total; entrega += p.entrega_tipo === 'ENTREGA' ? p.taxa_entrega || 0 : 0;
      p.itens.forEach(function (i) {
        itens += i.valor;
        var nome = i.livre ? i.descricao : i.produto_nome;
        var x = prods[nome] = prods[nome] || { produto: nome, quantidade: 0, unidade: i.livre ? '' : (i.unidade_venda === 'KG' ? 'kg' : 'un'), pedidos: 0, valor: 0 };
        x.quantidade += i.quantidade; x.pedidos++; x.valor = arred(x.valor + i.valor);
        var cn = i.livre ? 'Itens avulsos' : PMETA.categorias[i.categoria] || 'Outros';
        cats[cn] = arred((cats[cn] || 0) + i.valor);
      });
    });
    var pgs = PEDIDOS.reduce(function (acc, p) { return acc.concat(p.pagamentos.filter(function (x) { return !x.estornado && x.data >= de && x.data <= ate; })); }, []);
    var formas = {};
    pgs.forEach(function (x) {
      var f = formas[x.forma] = formas[x.forma] || { nome: OMETA.formas[x.forma], lancamentos: 0, valor: 0, cobrado: 0 };
      var s = x.tipo === 'DEVOLUCAO' ? -1 : 1; f.lancamentos++; f.valor = arred(f.valor + s * x.valor); f.cobrado = arred(f.cobrado + s * x.valor_cobrado);
    });
    var lucro = arred(itens - desconto - custo);
    return {
      vendas: { total: arred(total), pedidos: l.length, ticket_medio: l.length ? arred(total / l.length) : 0, lucro_estimado: lucro, margem_pct: itens ? Math.round(lucro / itens * 1000) / 10 : null,
        itens: arred(itens), desconto: arred(desconto), custo: arred(custo), entrega: arred(entrega), sem_custo: 0 },
      recebimentos: { liquido: arred(pgs.reduce(function (s, x) { return s + (x.tipo === 'DEVOLUCAO' ? -x.valor : x.valor); }, 0)),
        devolvido: arred(pgs.filter(function (x) { return x.tipo === 'DEVOLUCAO'; }).reduce(function (s, x) { return s + x.valor; }, 0)),
        taxas_cartao: arred(pgs.reduce(function (s, x) { return s + (x.acrescimo || 0); }, 0)) },
      formas: Object.keys(formas).map(function (k) { return formas[k]; }),
      produtos: Object.keys(prods).map(function (k) { return prods[k]; }).sort(function (a, b) { return b.valor - a.valor; }),
      categorias: Object.keys(cats).map(function (k) { return { nome: k, valor: cats[k] }; }).sort(function (a, b) { return b.valor - a.valor; })
    };
  }
  function custosProduto(p) {
    var alvo = numero(CONFIG.lucro_alvo_percentual);
    var ts = p.tamanhos.map(function (t) {
      var custo = arred(t.preco * p.custo_pct), lucro = Math.round((t.preco - custo) / t.preco * 1000) / 10;
      return { nome: t.nome, preco: t.preco, custo: custo, lucro_pct: lucro };
    });
    return { tamanhos: ts, abaixo: ts.some(function (t) { return t.lucro_pct < alvo; }), sem_custo: false, lucro_alvo_pct: alvo };
  }
  function cliPedido(c) { return c ? copia(c) : null; }

  /* ---------- ações ---------- */
  var ACOES = {
    'public.authConfig': function () { return { fakeUrl: 'demo:auth-encomendas', configured: true }; },
    'admin.me': function () { return ME; },
    'config.get': function () { return copia(CONFIG); },
    'config.save': function (p) { for (var k in p) CONFIG[k] = typeof p[k] === 'object' ? JSON.stringify(p[k]) : p[k]; return copia(CONFIG); },
    'pedidos.meta': function () { return OMETA; },
    'produtos.meta': function () { return PMETA; },
    'receitas.meta': function () { return META; },
    'produtos.alertas': function () {
      return PRODUTOS.filter(function (p) { return p.ativo && custosProduto(p).abaixo; }).map(function (p) { return { id: p.id, nome: p.nome, tamanhos: custosProduto(p).tamanhos }; });
    },
    'produtos.list': function (p) {
      return PRODUTOS.filter(function (x) { return x.ativo || (p && p.todos); }).map(function (x) { var y = copia(x); y.custos = custosProduto(x); return y; });
    },
    'receitas.list': function () { return copia(RECEITAS); },
    'insumos.list': function () { return copia(INSUMOS); },
    'pedidos.list': function (p) {
      var contagem = {};
      Object.keys(GRUPOS).forEach(function (g) { contagem[g] = PEDIDOS.filter(function (x) { return GRUPOS[g].indexOf(x.status) >= 0; }).length; });
      var q = String(p.busca || '').toLowerCase().trim();
      var l = PEDIDOS.filter(function (x) {
        if (q) return x.numero.toLowerCase().indexOf(q) >= 0 || x.cliente_nome.toLowerCase().indexOf(q) >= 0;
        return (GRUPOS[p.grupo] || GRUPOS.novos).indexOf(x.status) >= 0;
      });
      l = ordenar(l); if (p.grupo === 'concluidos' || p.grupo === 'cancelados') l.reverse();
      return { contagem: contagem, pedidos: copia(l) };
    },
    'pedidos.get': function (p) { var x = pedido(p.id); return x ? copia(recalcular(x)) : erro('NOT_FOUND', 'Pedido não encontrado.'); },
    'pedidos.confirmar': function (p) { var x = pedido(p.id); return x ? mudar(x, x.valor_exigido > 0 ? 'AGUARDANDO_PAGAMENTO' : 'CONFIRMADO', 'pedido conferido') : erro('NOT_FOUND', 'Pedido não encontrado.'); },
    'pedidos.resposta': function (p) {
      var x = pedido(p.id); if (!x) return erro('NOT_FOUND', 'Pedido não encontrado.');
      return p.aprovar ? mudar(x, 'AGUARDANDO_PAGAMENTO', 'orçamento aprovado') : mudar(x, 'RECUSADO', p.motivo || 'orçamento recusado');
    },
    'pedidos.semPagamento': function (p) { var x = pedido(p.id); return x ? mudar(x, 'CONFIRMADO', 'liberado sem pagamento: ' + (p.motivo || '')) : erro('NOT_FOUND', 'Pedido não encontrado.'); },
    'pedidos.avancar': function (p) { var x = pedido(p.id); return x ? mudar(x, p.para) : erro('NOT_FOUND', 'Pedido não encontrado.'); },
    'pedidos.cancelar': function (p) {
      var x = pedido(p.id); if (!x) return erro('NOT_FOUND', 'Pedido não encontrado.');
      x.motivo_cancelamento = p.motivo || ''; return mudar(x, 'CANCELADO', p.motivo);
    },
    'pedidos.orcamento': function (p) {
      var x = pedido(p.id); if (!x) return erro('NOT_FOUND', 'Pedido não encontrado.');
      var itens = (p.itens || []).map(montarItem).filter(Boolean);
      if (!itens.length) return erro('VALIDATION', 'Inclua pelo menos um item no orçamento.');
      x.itens = itens; x.desconto = numero(p.desconto);
      if (x.entrega_tipo === 'ENTREGA') x.taxa_entrega = p.taxa_entrega === '' || p.taxa_entrega === undefined ? null : numero(p.taxa_entrega);
      x.orcamento = { versao: (x.orcamento ? x.orcamento.versao : 0) + 1, validade: addDias(HOJE, numero(p.validade_dias) || 7), mensagem: p.mensagem || '' };
      return mudar(x, 'ORCAMENTO_ENVIADO', 'orçamento v' + x.orcamento.versao);
    },
    'pedidos.editar': function (p) {
      var x = pedido(p.id); if (!x) return erro('NOT_FOUND', 'Pedido não encontrado.');
      if (!p.data_entrega) return erro('VALIDATION', 'Informe a data.');
      x.data_entrega = p.data_entrega; x.horario = p.horario || ''; x.entrega_tipo = p.entrega_tipo; x.endereco_entrega = p.entrega_tipo === 'ENTREGA' ? p.endereco_entrega : '';
      if (p.entrega_tipo === 'ENTREGA') x.taxa_entrega = p.taxa_entrega === '' || p.taxa_entrega === undefined ? null : numero(p.taxa_entrega);
      x.desconto = numero(p.desconto); x.observacoes_internas = p.observacoes_internas || '';
      if (p.itens) { var it = p.itens.map(montarItem).filter(Boolean); if (it.length) x.itens = it; }
      historico(x, x.status, 'pedido editado'); return copia(recalcular(x));
    },
    'pedidos.criar': function (p) {
      var c = p.cliente_id ? cliente(p.cliente_id) : null;
      if (!c) {
        var nome = String(p.cliente && p.cliente.nome || '').trim(), wa = soDigitos(p.cliente && p.cliente.whatsapp);
        if (nome.length < 3) return erro('VALIDATION', 'Informe o nome do cliente.');
        if (wa.length < 10) return erro('VALIDATION', 'Informe o WhatsApp com DDD.');
        c = { id: novoId('c'), nome: nome, whatsapp: '55' + wa, email: '', endereco: p.endereco_entrega || '', observacoes: '', criado_em: HOJE };
        CLIENTES.push(c);
      }
      if (!p.data_entrega) return erro('VALIDATION', 'Informe a data de entrega.');
      if (p.tipo === 'DIRETO' && !(p.itens || []).map(montarItem).filter(Boolean).length) return erro('VALIDATION', 'Inclua pelo menos um produto.');
      if (p.tipo === 'PERSONALIZADO' && !String(p.descricao || '').trim()) return erro('VALIDATION', 'Descreva o pedido.');
      var x = novoPedido(c, { tipo: p.tipo, origem: 'PAINEL', status: p.tipo === 'PERSONALIZADO' ? 'SOLICITADO' : 'AGUARDANDO_PAGAMENTO', data_entrega: p.data_entrega, horario: p.horario,
        entrega_tipo: p.entrega_tipo, endereco_entrega: p.endereco_entrega, itens: p.itens, descricao: p.descricao, observacoes_internas: p.observacoes_internas });
      log('PEDIDO_CRIADO', { numero: x.numero });
      return copia(x);
    },
    'pedidos.mensagem': function (p) {
      var x = pedido(p.id); if (!x) return erro('NOT_FOUND', 'Pedido não encontrado.');
      var primeiro = x.cliente_nome.split(' ')[0], data = x.data_entrega.slice(8, 10) + '/' + x.data_entrega.slice(5, 7);
      var txt = {
        confirmacao: 'Olá, ' + primeiro + '! Recebemos o seu pedido ' + x.numero + ' para ' + data + '. Total: R$ ' + x.total.toFixed(2).replace('.', ',') + '.',
        orcamento: 'Olá, ' + primeiro + '! Segue o orçamento do pedido ' + x.numero + ': R$ ' + x.total.toFixed(2).replace('.', ',') + '.',
        pagamento: 'Olá, ' + primeiro + '! Para confirmar o pedido ' + x.numero + ', o sinal é de R$ ' + x.valor_exigido.toFixed(2).replace('.', ',') + '. Pix: ' + CONFIG.chave_pix + ' (fictício).',
        pronto: 'Olá, ' + primeiro + '! O seu pedido ' + x.numero + ' está pronto.',
        lembrete: 'Olá, ' + primeiro + '! Lembrando do seu pedido ' + x.numero + ' para ' + data + (x.horario ? ' às ' + x.horario : '') + '.'
      }[p.tipo] || 'Olá, ' + primeiro + '!';
      txt += ' (mensagem de demonstração)';
      return { texto: txt, whatsapp: '', link: 'https://wa.me/?text=' + encodeURIComponent(txt) };
    },
    'pagamentos.simular': function (p) {
      var v = numero(p.valor);
      var f = function (pct, parc) { var a = arred(v * pct / 100); return { taxa_percentual: pct, acrescimo: a, valor_cobrado: arred(v + a), parcela: arred((v + a) / parc) }; };
      return { debito: f(numero(CONFIG.taxa_debito_percentual), 1), credito: f(numero(CONFIG.taxa_credito_percentual), 1), credito_2x: f(numero(CONFIG.taxa_credito_2x_percentual), 2) };
    },
    'pagamentos.registrar': function (p) {
      var x = pedido(p.pedido_id); if (!x) return erro('NOT_FOUND', 'Pedido não encontrado.');
      var v = numero(p.valor); if (!(v > 0)) return erro('VALIDATION', 'Informe o valor.');
      if (p.tipo !== 'DEVOLUCAO' && v > x.falta_pagar + 0.001) return erro('VALIDATION', 'O valor é maior que o saldo do pedido (R$ ' + x.falta_pagar.toFixed(2).replace('.', ',') + ').');
      pagar(x, v, p.forma, p.data, p.tipo);
      var ultimo = x.pagamentos[x.pagamentos.length - 1]; ultimo.observacao = p.observacao || ''; ultimo.parcelas = Number(p.parcelas) || 1;
      if (x.status === 'AGUARDANDO_PAGAMENTO' && x.pago + 0.001 >= x.valor_exigido) { x.status = 'CONFIRMADO'; historico(x, 'CONFIRMADO', 'sinal recebido'); }
      log('PAGAMENTO', { numero: x.numero, valor: v });
      return copia(recalcular(x));
    },
    'pagamentos.estornar': function (p) {
      for (var i = 0; i < PEDIDOS.length; i++) {
        var g = PEDIDOS[i].pagamentos.filter(function (x) { return x.id === p.id; })[0];
        if (g) { g.estornado = true; g.estorno_motivo = p.motivo || ''; return copia(recalcular(PEDIDOS[i])); }
      }
      return erro('NOT_FOUND', 'Lançamento não encontrado.');
    },
    'pagamentos.list': function (p) {
      var out = [];
      PEDIDOS.forEach(function (x) { x.pagamentos.forEach(function (g) { if (g.data >= p.de && g.data <= p.ate) { var y = copia(g); y.cliente_nome = x.cliente_nome; y.numero = x.numero; out.push(y); } }); });
      return out.sort(function (a, b) { return b.data.localeCompare(a.data); });
    },
    'relatorios.periodo': function (p) { return relatorio(p.de, p.ate); },
    'relatorios.receber': function () {
      var l = PEDIDOS.filter(function (x) { return ['AGUARDANDO_PAGAMENTO', 'CONFIRMADO', 'EM_PRODUCAO', 'PRONTO', 'ENTREGUE'].indexOf(x.status) >= 0 && x.falta_pagar > 0; });
      var itens = ordenar(l).map(function (x) { return { id: x.id, cliente_nome: x.cliente_nome, numero: x.numero, data_entrega: x.data_entrega, status_nome: x.status_nome, pago: x.pago, total: x.total, falta: x.falta_pagar, atrasado: x.data_entrega < HOJE }; });
      return { total: arred(itens.reduce(function (s, x) { return s + x.falta; }, 0)), atrasado: arred(itens.filter(function (x) { return x.atrasado; }).reduce(function (s, x) { return s + x.falta; }, 0)), pedidos: itens };
    },
    'agenda.periodo': function (p) {
      var dias = {}, d = p.de;
      while (d <= p.ate) { dias[d] = []; d = addDias(d, 1); }
      periodo(p.de, p.ate).filter(function (x) { return ['AGUARDANDO_PAGAMENTO', 'CONFIRMADO', 'EM_PRODUCAO', 'PRONTO', 'ENTREGUE'].indexOf(x.status) >= 0; })
        .forEach(function (x) { dias[x.data_entrega].push(copia(x)); });
      Object.keys(dias).forEach(function (k) { dias[k].sort(function (a, b) { return a.horario.localeCompare(b.horario); }); });
      return { hoje: HOJE, dias: dias, folgas: Object.keys(dias).filter(function (k) { return diaSemana(k) === 1; }) };
    },
    'agenda.sincronizar': function () { return { processados: 0 }; },
    'pedidos.dias': function () {
      var out = [], ante = numero(CONFIG.antecedencia_encomenda_dias);
      for (var k = 0; k < 45; k++) {
        var d = addDias(HOJE, k), ok = true, motivo = '';
        if (diaSemana(d) === 1) { ok = false; motivo = 'Fechado às segundas'; } else if (k < ante) { ok = false; motivo = 'Antecedência mínima de ' + ante + ' dias'; }
        out.push({ data: d, ok: ok, motivo: motivo });
      }
      return out;
    },
    'producao.lista': function (p) {
      var st = ['CONFIRMADO', 'EM_PRODUCAO'].concat(p.incluir_aguardando ? ['AGUARDANDO_PAGAMENTO'] : []);
      var l = periodo(p.de, p.ate).filter(function (x) { return st.indexOf(x.status) >= 0; });
      var prods = {}, avulsos = [];
      l.forEach(function (x) {
        x.itens.forEach(function (i) {
          if (i.livre) return avulsos.push({ quantidade: i.quantidade, descricao: i.descricao, cliente: x.cliente_nome, numero: x.numero });
          var k = i.produto_id + '|' + i.tamanho_id + '|' + i.sabor_id;
          var y = prods[k] = prods[k] || { produto: i.produto_nome, tamanho: i.tamanho_nome, sabor: i.sabor_nome, adicionais: [], pedidos: [], quantidade: 0, unidade: i.unidade_venda === 'KG' ? 'kg' : 'un' };
          y.quantidade += i.quantidade; y.pedidos.push(x.numero);
          i.adicionais.forEach(function (a) { if (y.adicionais.indexOf(a.nome) < 0) y.adicionais.push(a.nome); });
        });
      });
      var fator = l.length || 0;
      return { de: p.de, ate: p.ate, pedidos: l.length, produtos: Object.keys(prods).map(function (k) { return prods[k]; }), avulsos: avulsos, sem_composicao: [],
        receitas: fator ? [{ receita: 'Massa de chocolate', quantidade: 1.5 * fator, unidade: 'kg', vezes: 0.75 * fator }, { receita: 'Brigadeiro tradicional', quantidade: 60 * fator, unidade: 'un', vezes: 0.6 * fator }] : [],
        insumos: fator ? [{ insumo: 'Chocolate meio amargo', categoria: 'INGREDIENTE', quantidade: 420 * fator, unidade_base: 'g', custo: arred(23.06 * fator) },
          { insumo: 'Leite condensado', categoria: 'INGREDIENTE', quantidade: 790 * fator, unidade_base: 'g', custo: arred(14.98 * fator) },
          { insumo: 'Forminha nº 4', categoria: 'EMBALAGEM', quantidade: 60 * fator, unidade_base: 'un', custo: arred(5.94 * fator) }] : [],
        custo_insumos: arred(43.98 * fator) };
    },
    'lembretes.list': function (p) {
      var data = p && p.data || addDias(HOJE, 1);
      return ordenar(PEDIDOS.filter(function (x) { return x.data_entrega === data && ['AGUARDANDO_PAGAMENTO', 'CONFIRMADO', 'EM_PRODUCAO', 'PRONTO'].indexOf(x.status) >= 0; })).map(copia);
    },
    'lembretes.enviado': function (p) { var x = pedido(p.id); if (x) x.lembrete_enviado_em = p.desfazer ? '' : agoraIso(); return { ok: true }; },
    'clientes.list': function (p) {
      var q = String(p && p.busca || '').toLowerCase().trim(), qd = soDigitos(q);
      return CLIENTES.filter(function (c) { return !q || c.nome.toLowerCase().indexOf(q) >= 0 || (qd.length >= 3 && c.whatsapp.indexOf(qd) >= 0); })
        .map(function (c) {
          var ps = PEDIDOS.filter(function (x) { return x.cliente_id === c.id; });
          var y = copia(c); y.pedidos = ps.length; y.ultimo_pedido = ps.map(function (x) { return x.criado_em; }).sort().pop() || ''; return y;
        }).sort(function (a, b) { return a.nome.localeCompare(b.nome); });
    },
    'clientes.get': function (p) {
      var c = cliente(p.id); if (!c) return erro('NOT_FOUND', 'Cliente não encontrado.');
      var y = copia(c); y.pedidos = copia(PEDIDOS.filter(function (x) { return x.cliente_id === c.id; })).reverse(); return y;
    },
    'clientes.byWhatsapp': function (p) { var d = soDigitos(p.whatsapp); if (d.length < 10) return null; return cliPedido(CLIENTES.filter(function (c) { return c.whatsapp.slice(-d.length) === d; })[0]); },
    'clientes.save': function (p) {
      var nome = String(p.nome || '').trim(), wa = soDigitos(p.whatsapp);
      if (nome.length < 3) return erro('VALIDATION', 'Informe o nome.');
      if (wa.length < 10) return erro('VALIDATION', 'Informe o WhatsApp com DDD.');
      var c = p.id ? cliente(p.id) : null;
      if (!c) { c = { id: novoId('c'), criado_em: HOJE }; CLIENTES.push(c); }
      c.nome = nome; c.whatsapp = wa.length <= 11 ? '55' + wa : wa; c.email = p.email || ''; c.endereco = p.endereco || ''; c.observacoes = p.observacoes || '';
      return copia(c);
    },
    'users.list': function () { return copia(USUARIOS); },
    'audit.list': function () { return copia(AUDIT.slice(0, 200)); }
  };
  ['produtos.save', 'produtos.preview', 'produtos.foto', 'produtos.fotoArte', 'produtos.fotoRemover', 'produtos.ativo', 'produtos.estoque', 'receitas.save', 'receitas.preview',
    'receitas.get', 'receitas.duplicar', 'receitas.ativo', 'insumos.save', 'insumos.ativo', 'users.create', 'users.update', 'pedidos.fotoRef'].forEach(function (k) {
    if (!ACOES[k]) ACOES[k] = function () { return erro('NOT_AVAILABLE', INDISPONIVEL); };
  });

  /* ---------- interceptação ---------- */
  function resposta(obj) {
    return new Promise(function (resolve) {
      setTimeout(function () { resolve(new Response(JSON.stringify(obj), { status: 200, headers: { 'Content-Type': 'application/json' } })); }, 200 + Math.random() * 250);
    });
  }
  var fetchOriginal = window.fetch;
  window.fetch = function (url, opt) {
    url = String(url);
    if (url.indexOf('demo:auth-encomendas') === 0) return resposta({ idToken: 'demo', email: EMAIL });
    if (url !== API_URL) return fetchOriginal.apply(this, arguments);
    var req = {};
    try { req = JSON.parse((opt && opt.body) || '{}'); } catch (e) { /* corpo inválido */ }
    var fn = ACOES[req.action], res;
    try {
      res = fn ? fn(req.payload || {}) : erro('NOT_AVAILABLE', INDISPONIVEL);
      if (!res || res.ok !== false) res = { ok: true, data: res === undefined ? null : res };
    } catch (e) {
      res = erro('INTERNAL', 'Erro na demonstração: ' + e.message);
    }
    return resposta(res);
  };
})();
