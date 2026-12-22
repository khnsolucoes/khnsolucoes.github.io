/* KHN Soluções — demonstração do KHN Encomendas.
 * Servidor simulado no próprio navegador, com dados fictícios.
 * Os pedidos feitos ficam só nesta aba do navegador (para acompanhar o pedido);
 * nada é enviado a lugar nenhum. */
(function () {
  'use strict';
  var API_URL = 'demo:encomendas';
  var CHAVE = 'khn.demo.encomendas';
  window.APP_CONFIG = { apiUrl: API_URL };

  var CONFIG = {
    nome_negocio: 'Doceria Exemplo',
    responsavel: 'Demonstração KHN Encomendas',
    slogan: 'Doces e salgados para a sua festa',
    apresentacao: 'Esta é uma demonstração do KHN Encomendas com dados fictícios. Monte um pedido pelo cardápio ou peça um orçamento personalizado e acompanhe tudo pelo link.',
    cidade: 'Cidade Exemplo - RS',
    endereco: 'Rua das Flores, 200 - Centro',
    entrega_ativa: 'true',
    retirada_ativa: 'true',
    taxa_entrega_modo: 'FIXA',
    taxa_entrega_fixa: '10',
    sinal_percentual: '50',
    antecedencia_encomenda_dias: 7,
    politica_texto: 'Encomendas com 7 dias de antecedência e sinal de 50% para garantir a data. Produtos a pronta-entrega são pagos integralmente.',
    whatsapp: '',
    instagram: ''
  };
  var CARDAPIO = {
    categorias: { BOLOS: 'Bolos', DOCES: 'Doces', SALGADOS: 'Salgados', TORTAS: 'Tortas', KITS: 'Kits festa' },
    unidades_venda: { UN: { sufixo: 'un', divisor: 1 }, CENTO: { sufixo: 'cento', divisor: 100 }, KG: { sufixo: 'kg', divisor: 1 } },
    produtos: [
      { id: 'bolo-choc', nome: 'Bolo de chocolate', categoria: 'BOLOS', descricao: 'Massa de chocolate com recheio à escolha e cobertura de ganache.', foto_url: '', modo_venda: 'ENCOMENDA', disponivel: 0, unidade_venda: 'KG', qtd_minima: 1.5, multiplo: 0.5,
        tamanhos: [{ id: 'u', nome: 'Único', preco: 95 }], sabores: [{ id: 'brig', nome: 'Brigadeiro' }, { id: 'ninho', nome: 'Ninho com morango' }, { id: 'ddl', nome: 'Doce de leite' }], adicionais: [{ id: 'topo', nome: 'Topo personalizado', preco: 25 }] },
      { id: 'pote', nome: 'Bolo no pote', categoria: 'DOCES', descricao: 'Camadas de bolo e creme, pronto para levar.', foto_url: '', modo_venda: 'VITRINE', disponivel: 14, unidade_venda: 'UN', qtd_minima: 1, multiplo: 1,
        tamanhos: [{ id: 'u', nome: 'Único', preco: 12 }], sabores: [{ id: 'choc', nome: 'Chocolate' }, { id: 'ninho', nome: 'Ninho' }, { id: 'limao', nome: 'Limão' }], adicionais: [] },
      { id: 'brigadeiro', nome: 'Brigadeiro gourmet', categoria: 'DOCES', descricao: 'Brigadeiros enrolados à mão, em forminhas.', foto_url: '', modo_venda: 'ENCOMENDA', disponivel: 0, unidade_venda: 'CENTO', qtd_minima: 50, multiplo: 25,
        tamanhos: [{ id: 'u', nome: 'Único', preco: 190 }], sabores: [{ id: 'trad', nome: 'Tradicional' }, { id: 'branco', nome: 'Branco' }, { id: 'cafe', nome: 'Café' }], adicionais: [] },
      { id: 'finos', nome: 'Docinhos finos', categoria: 'DOCES', descricao: 'Camafeu, bombom de uva e trufas sortidas.', foto_url: '', modo_venda: 'ENCOMENDA', disponivel: 0, unidade_venda: 'CENTO', qtd_minima: 50, multiplo: 25,
        tamanhos: [{ id: 'u', nome: 'Único', preco: 260 }], sabores: [], adicionais: [] },
      { id: 'coxinha', nome: 'Coxinha', categoria: 'SALGADOS', descricao: 'Massa leve e recheio cremoso.', foto_url: '', modo_venda: 'ENCOMENDA', disponivel: 0, unidade_venda: 'CENTO', qtd_minima: 50, multiplo: 25,
        tamanhos: [{ id: 'u', nome: 'Único', preco: 110 }], sabores: [{ id: 'frango', nome: 'Frango' }, { id: 'catupiry', nome: 'Frango com requeijão' }], adicionais: [] },
      { id: 'pastel', nome: 'Mini pastel', categoria: 'SALGADOS', descricao: 'Carne, queijo ou pizza.', foto_url: '', modo_venda: 'ENCOMENDA', disponivel: 0, unidade_venda: 'CENTO', qtd_minima: 50, multiplo: 25,
        tamanhos: [{ id: 'u', nome: 'Único', preco: 100 }], sabores: [{ id: 'carne', nome: 'Carne' }, { id: 'queijo', nome: 'Queijo' }, { id: 'pizza', nome: 'Pizza' }], adicionais: [] },
      { id: 'torta-limao', nome: 'Torta de limão', categoria: 'TORTAS', descricao: 'Base crocante, creme de limão e merengue.', foto_url: '', modo_venda: 'CONSULTA', disponivel: 0, unidade_venda: 'UN', qtd_minima: 1, multiplo: 1,
        tamanhos: [{ id: 'p', nome: 'Pequena', descricao: '8 fatias', preco: 70 }, { id: 'g', nome: 'Grande', descricao: '16 fatias', preco: 120 }], sabores: [], adicionais: [] },
      { id: 'kit20', nome: 'Kit festa 20 pessoas', categoria: 'KITS', descricao: 'Bolo de 2 kg, 100 docinhos e 100 salgados.', foto_url: '', modo_venda: 'ENCOMENDA', disponivel: 0, unidade_venda: 'UN', qtd_minima: 1, multiplo: 1,
        tamanhos: [{ id: 'u', nome: 'Único', preco: 380 }], sabores: [], adicionais: [{ id: 'topo', nome: 'Topo personalizado', preco: 25 }] }
    ]
  };
  var STATUS = {
    AGUARDANDO_CONFIRMACAO: 'Aguardando confirmação',
    ORCAMENTO_ENVIADO: 'Orçamento enviado',
    AGUARDANDO_PAGAMENTO: 'Aguardando pagamento',
    RECUSADO: 'Orçamento recusado'
  };

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function erro(code, message) { return { ok: false, error: { code: code, message: message } }; }
  function prod(id) { return CARDAPIO.produtos.filter(function (p) { return p.id === id; })[0]; }
  function arred(v) { return Math.round(v * 100) / 100; }
  function ler() { try { return JSON.parse(sessionStorage.getItem(CHAVE) || '{}') || {}; } catch (e) { return {}; } }
  function gravar(db) { try { sessionStorage.setItem(CHAVE, JSON.stringify(db)); } catch (e) { /* sem armazenamento */ } }

  function precisaAntecedencia(itens) {
    return !itens.length || itens.some(function (it) { var p = prod(it.produto_id); return !p || p.modo_venda === 'ENCOMENDA'; });
  }
  function dias(tipo, itens) {
    var ante = tipo === 'PERSONALIZADO' || precisaAntecedencia(itens || []) ? CONFIG.antecedencia_encomenda_dias : 1;
    var out = [], base = new Date(); base.setHours(12, 0, 0, 0);
    for (var k = 0; k < 45; k++) {
      var d = new Date(base); d.setDate(base.getDate() + k);
      var data = iso(d), ok = true, motivo = '';
      if (d.getDay() === 1) { ok = false; motivo = 'Fechado às segundas'; }
      else if (k < ante) { ok = false; motivo = 'Antecedência mínima de ' + ante + (ante > 1 ? ' dias' : ' dia'); }
      out.push({ data: data, ok: ok, motivo: motivo });
    }
    return out;
  }
  function itemCalculado(it) {
    var p = prod(it.produto_id); if (!p) return null;
    var t = p.tamanhos.filter(function (x) { return x.id === it.tamanho_id; })[0] || p.tamanhos[0];
    var s = p.sabores.filter(function (x) { return x.id === it.sabor_id; })[0];
    var ads = p.adicionais.filter(function (a) { return (it.adicionais || []).indexOf(a.id) >= 0; });
    var q = Number(it.quantidade) || p.qtd_minima;
    var adv = ads.reduce(function (x, a) { return x + a.preco; }, 0) * (p.unidade_venda === 'UN' ? q : 1);
    return { livre: false, produto_nome: p.nome, tamanho_nome: t.nome, sabor_nome: s ? s.nome : '', adicionais: ads.map(function (a) { return { nome: a.nome }; }),
      quantidade: q, unidade_venda: p.unidade_venda, valor: arred(q / CARDAPIO.unidades_venda[p.unidade_venda].divisor * t.preco + adv), encomenda: p.modo_venda === 'ENCOMENDA' };
  }
  function visao(p) {
    var hoje = iso(new Date());
    var sub = p.itens.reduce(function (x, i) { return x + i.valor; }, 0);
    var taxa = p.entrega_tipo === 'ENTREGA' ? Number(CONFIG.taxa_entrega_fixa) : 0;
    var total = arred(sub + taxa);
    var pct = p.tipo === 'DIRETO' && !p.itens.some(function (i) { return i.encomenda; }) ? 100 : Number(CONFIG.sinal_percentual);
    return {
      numero: p.numero, nome_negocio: CONFIG.nome_negocio, status: p.status, status_nome: STATUS[p.status] || p.status,
      data_entrega: p.data_entrega, horario: p.horario, entrega_tipo: p.entrega_tipo, endereco_entrega: p.endereco_entrega,
      descricao: p.descricao || '', itens: p.itens, taxa_entrega: taxa, desconto: 0, total: total, pago: 0,
      valor_exigido: arred(total * pct / 100), sinal_percentual: pct,
      chave_pix: 'demonstracao@exemplo.com.br', pix_titular: 'Doceria Exemplo (chave fictícia)',
      politica: CONFIG.politica_texto, whatsapp: '',
      orcamento: p.orcamento ? { mensagem: p.orcamento.mensagem, validade: p.orcamento.validade, vencido: p.orcamento.validade < hoje } : null
    };
  }

  var ACOES = {
    'public.info': function () { return { config: CONFIG }; },
    'public.cardapio': function () { return CARDAPIO; },
    'public.dias': function (p) { return dias(p.tipo, p.itens); },
    'public.pedir': function (p) {
      var db = ler();
      db.req = db.req || {}; db.pedidos = db.pedidos || {};
      if (p.website) return erro('VALIDATION', 'Não foi possível enviar o pedido.');
      if (p.request_id && db.req[p.request_id]) return db.req[p.request_id];
      var c = p.cliente || {};
      if (String(c.nome || '').trim().length < 3) return erro('VALIDATION', 'Informe seu nome.');
      if (String(c.whatsapp || '').replace(/\D/g, '').length < 10) return erro('VALIDATION', 'Informe o WhatsApp com DDD.');
      if (!c.consentimento) return erro('VALIDATION', 'Marque a concordância com a política de privacidade.');
      if (p.entrega_tipo === 'ENTREGA' && String(p.endereco_entrega || '').trim().length < 5) return erro('VALIDATION', 'Informe o endereço da entrega.');
      var dia = dias(p.tipo, p.itens).filter(function (d) { return d.data === p.data_entrega; })[0];
      if (!dia || !dia.ok) return erro('VALIDATION', 'Escolha uma data disponível no calendário.');
      var pedido = { tipo: p.tipo, data_entrega: p.data_entrega, horario: p.horario || '', entrega_tipo: p.entrega_tipo || 'RETIRADA', endereco_entrega: p.endereco_entrega || '' };
      if (p.tipo === 'PERSONALIZADO') {
        if (String(p.descricao || '').trim().length < 10) return erro('VALIDATION', 'Descreva o que você deseja.');
        // Na demonstração, o orçamento já chega pronto para você ver a aprovação
        var val = new Date(); val.setDate(val.getDate() + 5);
        pedido.descricao = String(p.descricao).trim().slice(0, 500);
        pedido.itens = [
          { livre: true, descricao: 'Produção conforme a sua descrição', quantidade: 1, valor: 240 },
          { livre: true, descricao: 'Decoração temática', quantidade: 1, valor: 45 }
        ];
        pedido.status = 'ORCAMENTO_ENVIADO';
        pedido.orcamento = { mensagem: 'Olá! Preparamos o orçamento do seu pedido. Se estiver tudo certo, é só aprovar. (orçamento de demonstração)', validade: iso(val) };
      } else {
        if (!p.itens || !p.itens.length) return erro('VALIDATION', 'Seu pedido está vazio.');
        pedido.itens = p.itens.map(itemCalculado).filter(Boolean);
        // Na demonstração, a confirmação é imediata para você ver a etapa de pagamento
        pedido.status = 'AGUARDANDO_PAGAMENTO';
      }
      db.seq = (db.seq || 0) + 1;
      pedido.numero = 'DEMO-' + ('000' + db.seq).slice(-4);
      var token = Math.random().toString(36).slice(2, 10) + Math.random().toString(36).slice(2, 10);
      db.pedidos[token] = pedido;
      var r = { numero: pedido.numero, token: token, tipo: p.tipo, data_entrega: pedido.data_entrega };
      if (p.request_id) db.req[p.request_id] = r;
      gravar(db);
      return r;
    },
    'public.pedido': function (p) {
      var x = (ler().pedidos || {})[p.token];
      return x ? visao(x) : erro('NOT_FOUND', 'Pedido não encontrado. Na demonstração, os pedidos ficam só nesta aba do navegador.');
    },
    'public.responder': function (p) {
      var db = ler(), x = (db.pedidos || {})[p.token];
      if (!x) return erro('NOT_FOUND', 'Pedido não encontrado.');
      if (x.status !== 'ORCAMENTO_ENVIADO') return erro('VALIDATION', 'Este orçamento já foi respondido.');
      x.status = p.aprovar ? 'AGUARDANDO_PAGAMENTO' : 'RECUSADO';
      gravar(db);
      return visao(x);
    }
  };

  var fetchOriginal = window.fetch;
  window.fetch = function (url, opt) {
    if (url !== API_URL) return fetchOriginal.apply(this, arguments);
    var req = {};
    try { req = JSON.parse((opt && opt.body) || '{}'); } catch (e) { /* corpo inválido */ }
    var fn = ACOES[req.action], res;
    try {
      res = fn ? fn(req.payload || {}) : erro('NOT_AVAILABLE', 'Esta função não está disponível na demonstração.');
      if (!res || res.ok !== false) res = { ok: true, data: res };
    } catch (e) {
      res = erro('INTERNAL', 'Erro na demonstração: ' + e.message);
    }
    return new Promise(function (resolve) {
      setTimeout(function () {
        resolve(new Response(JSON.stringify(res), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }, 250 + Math.random() * 250);
    });
  };
})();
