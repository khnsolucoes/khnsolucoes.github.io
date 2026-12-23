/* acompanhar.js — página do tutor: como foi cada visita, com tarefas, relato e fotos. */
(function () {
  'use strict';
  var K = KHN, el = K.el, data = K.formato.data;
  function hora(iso) { return (iso || '').slice(11, 16); }
  K.publica('acompanhar', function (corpo, token) {
    document.title = 'Acompanhar | ' + MARCA.nome;
    K.carregar(corpo, function () { return K.api('visitas.publico.ver', { token: token }); }, function (r) {
      var nomes = r.animais.map(function (a) { return a.nome; }), hosp = r.tipo === 'HOSPEDAGEM', feitas = r.visitas.filter(function (v) { return v.situacao === 'FEITA'; }).reverse(), prox = r.visitas.filter(function (v) { return v.situacao !== 'FEITA'; });
      function foto(id) { return K.api('visitas.publico.foto', { token: token, id: id }); }
      function relatorio(v, n) {
        var fotos = v.fotos.slice(); v.itens.forEach(function (i) { fotos = fotos.concat(i.fotos); });
        return el('article', { class: 'quadro relato' }, el('header', {}, el('h2', {}, data(v.data) + (hosp ? '' : ' às ' + hora(v.chegada))), hosp ? null : el('p', { class: 'vago' }, 'Das ' + hora(v.chegada) + ' às ' + hora(v.saida))), v.relato ? el('p', { class: 'relato-texto' }, v.relato) : null, fotos.length ? K.fotos(fotos.map(function (id) { return { id: id, ref: id }; }), { imagem: foto, auto: n === 0 }) : null,
          v.itens.length ? el('ul', { class: 'pagos' }, v.itens.filter(function (i) { return i.resposta; }).map(function (i) { return el('li', {}, el('span', {}, i.texto, i.obs ? el('small', {}, i.obs) : null), el('strong', { class: i.certo === false ? 'vago' : null }, i.resposta)); })) : null);
      }
      return el('div', { class: 'pilha' }, el('div', { class: 'acompanhar-topo' }, el('div', { class: 'acompanhar-fotos' }, r.animais.filter(function (a) { return a.foto; }).map(function (a) { return el('img', { src: a.foto, alt: 'Foto de ' + a.nome }); })), el('div', {}, el('h1', {}, nomes.length > 1 ? nomes.slice(0, -1).join(', ') + ' e ' + nomes[nomes.length - 1] : nomes[0]), el('p', { class: 'vago' }, (hosp ? 'Hospedagem de ' : 'Visitas de ') + data(r.de) + ' a ' + data(r.ate)))),
        feitas.length ? feitas.map(relatorio) : el('p', { class: 'recado neutro' }, 'Olá, ' + r.nome + '! Ainda não há ' + (hosp ? 'registro da hospedagem' : 'visita feita') + '. Os relatos e as fotos aparecem aqui.'),
        prox.length && !hosp ? el('section', { class: 'quadro relato' }, el('h2', {}, 'Próximas visitas'), el('ul', { class: 'pagos' }, prox.slice(0, 20).map(function (v) { return el('li', {}, el('span', {}, data(v.data) + ' às ' + v.hora), v.situacao === 'EM_ANDAMENTO' ? K.etiqueta('Acontecendo agora', 'alerta') : null); }))) : null);
    });
  });
})();
