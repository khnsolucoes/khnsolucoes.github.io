/* indicadores.js — como a empresa vai, com comparação justa entre períodos do mesmo tamanho. */
(function () {
  'use strict';
  var K = KHN, el = K.el, MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  function casas(v, n) { return v.toLocaleString('pt-BR', { maximumFractionDigits: n }); }
  function valor(v, tipo) {
    if (v === null || v === undefined) return 'Sem dados';
    if (tipo === 'dinheiro') return K.formato.dinheiro(v);
    return tipo === 'porcento' ? casas(v, 1) + '%' : tipo === 'dias' ? casas(v, 1) + (Math.abs(v) === 1 ? ' dia' : ' dias') : casas(v, 2);
  }
  /** Rótulo curto para o gráfico: 12.400 vira 12,4 mil. */
  function curto(v) { var a = Math.abs(v), s = v < 0 ? '-' : ''; return s + (a >= 1e6 ? casas(a / 1e6, 1) + ' mi' : a >= 1e4 ? casas(a / 1e3, 0) + ' mil' : a >= 1e3 ? casas(a / 1e3, 1) + ' mil' : casas(a, 0)); }
  function mudanca(i) {
    if (i.agora) return el('p', { class: 'mudanca' }, 'Neste momento');
    if (i.antes === null || i.antes === undefined || i.valor === null) return el('p', { class: 'mudanca' }, 'Sem dados para comparar');
    var dif = i.valor - i.antes, antes = ' (era ' + valor(i.antes, i.tipo) + ')';
    if (Math.abs(dif) < 0.005) return el('p', { class: 'mudanca' }, i.valor ? 'Igual ao período anterior' : 'Nada nos dois períodos');
    var bom = i.melhor ? (dif > 0) === (i.melhor === 'mais') ? 'bom' : 'ruim' : '', p = i.antes > 0 ? Math.abs(dif) / i.antes * 100 : 0;
    var quanto = i.tipo === 'porcento' ? casas(Math.abs(dif), 1) + (Math.abs(dif) < 2 ? ' ponto ' : ' pontos ') : i.tipo === 'dias' || !p || p > 999 ? valor(Math.abs(dif), i.tipo) + ' ' : casas(p, p < 10 ? 1 : 0) + '% ';
    return el('p', { class: 'mudanca' }, el('strong', { class: bom }, el('span', { class: 'seta ' + (dif > 0 ? 'sobe' : 'desce'), 'aria-hidden': 'true' }), quanto + (dif > 0 ? 'a mais' : 'a menos')), antes);
  }
  function cartao(i) {
    return el('div', { class: 'indicador' }, el('dt', {}, el('a', { href: '#/' + i.rota }, i.nome)), el('dd', { class: i.valor === null ? 'sem' : i.grave ? 'grave' : null }, valor(i.valor, i.tipo)), el('dd', { class: 'nota' }, mudanca(i), i.explica ? el('p', { class: 'ajuda' }, i.explica) : null));
  }
  function mes(m, longo) { var n = +m.slice(5, 7) - 1; return longo ? MESES[n] + ' de ' + m.slice(0, 4) : MESES[n]; }

  /** Colunas por mês a partir de uma linha de zero; negativo desce. Todo valor está escrito, então não há eixo. */
  function grafico(g) {
    var max = Math.max.apply(null, g.pontos.map(function (p) { return p[1]; }).concat(0)), min = Math.min.apply(null, g.pontos.map(function (p) { return p[1]; }).concat(0)), faixa = max - min || 1, ALTURA = 8;
    return el('figure', { class: 'grafico' }, el('figcaption', {}, g.titulo), el('ol', { class: 'colunas' }, g.pontos.map(function (p) {
      var cima = el('span', { class: 'cima' }), baixo = el('span', { class: 'baixo' }), barra = el('span', { class: 'coluna' }), v = el('span', { class: 'rotulo', 'aria-hidden': 'true' }, curto(p[1]));
      cima.style.height = max / faixa * ALTURA + 1.5 + 'rem'; baixo.style.height = min < 0 ? -min / faixa * ALTURA + 1.5 + 'rem' : '0'; barra.style.height = Math.abs(p[1]) / faixa * ALTURA + 'rem';
      por(p[1] < 0 ? baixo : cima, p[1] < 0 ? [barra, v] : [v, barra]);
      return el('li', { tabindex: '0', 'aria-label': mes(p[0], true) + ': ' + valor(p[1], g.tipo) }, cima, baixo, el('span', { class: 'mes', 'aria-hidden': 'true' }, mes(p[0])), el('span', { class: 'dica', 'aria-hidden': 'true' }, valor(p[1], g.tipo)));
    })));
  }
  function por(e, l) { l.forEach(function (x) { e.append(x); }); }
  function ranking(l) {
    var max = l.linhas.length ? l.linhas[0][1] : 1;
    return el('div', { class: 'ranking' }, el('h3', {}, l.titulo), el('ol', {}, l.linhas.map(function (x) { var b = el('span', { class: 'faixa', 'aria-hidden': 'true' }); b.style.width = Math.max(1, x[1] / max * 100) + '%'; return el('li', {}, el('span', { class: 'nome' }, x[0]), el('span', { class: 'quanto' }, valor(x[1], l.tipo)), b); })));
  }
  function bloco(b) {
    var listas = (b.listas || []).filter(function (l) { return l.linhas.length; }), g = b.graficos || [];
    return el('section', { class: 'pilha bloco-ind' }, el('h2', {}, K.termo(b.titulo)), el('div', { class: 'quadro painel' }, el('dl', { class: 'indicadores' }, b.itens.map(cartao)), g.length ? el('div', { class: 'graficos' }, g.map(grafico)) : null, listas.map(ranking)));
  }
  function data(iso) { return iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4); }
  function frase(r) { return data(r.de) + ' a ' + data(r.ate) + ', comparado com ' + data(r.antesDe) + ' a ' + data(r.antesAte) + '.'; }

  function tela(area) {
    var visita = area.dataset.visita, pedido = 0, lugar = el('div'), quais = [['MES', 'Este mês'], ['MES_PASSADO', 'Mês passado'], ['DIAS_90', '90 dias'], ['ANO', 'Este ano']];
    var botoes = quais.map(function (q) { return el('button', { type: 'button', onclick: function () { ver(q[0]); } }, q[1]); });
    function ver(qual) {
      botoes.forEach(function (b, i) { b.setAttribute('aria-pressed', String(quais[i][0] === qual)); });
      lugar.replaceChildren(); lugar.dataset.visita = visita + '-' + (++pedido);
      K.carregar(lugar, function () { return K.api('indicadores.obter', { periodo: qual }); }, function (r) {
        return el('div', { class: 'relatorios' }, el('p', { class: 'vago' }, frase(r)), r.blocos.length ? r.blocos.map(bloco) : el('div', { class: 'quadro estado' }, el('h2', {}, 'Nenhum indicador ainda'), el('p', {}, 'Eles aparecem conforme os recursos ligados.')));
      });
    }
    area.append(K.topo('Indicadores'), el('div', { class: 'escolha-periodo', role: 'group', 'aria-label': 'Período' }, botoes), lugar);
    ver('MES');
  }
  /** Bloco da primeira tela, só para administrador. */
  K.destaques = function (area) {
    var lugar = el('section', { class: 'pilha destaques' }); lugar.dataset.visita = area.dataset.visita; area.append(lugar);
    K.api('indicadores.destaques').then(function (r) {
      if (!lugar.isConnected || !r.itens.length) return;
      por(lugar, [el('div', { class: 'secao-topo' }, el('h2', {}, 'Este mês'), el('a', { href: '#/indicadores' }, 'Ver todos os indicadores')), el('dl', { class: 'indicadores quadro painel' }, r.itens.map(cartao))]);
    }).catch(function (e) { if (!e.codigo) console.error(e); }); // o resto da tela não depende disto
  };
  K.modulo({ nome: 'inicio', telas: [{ rota: 'indicadores', titulo: 'Indicadores', icone: 'indicadores', perfis: ['ADMIN'], mostrar: tela }] });
})();
