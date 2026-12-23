/* campo.js — KHN Base. Trabalho fora do escritório: gravações que esperam a internet, foto reduzida e assinatura na tela. */
(function () {
  'use strict';
  var K = KHN, el = K.el, filas = {};

  /**
   * Fila de gravações. Guarda no aparelho, envia na ordem e, sem internet, tenta de novo sozinha. Cada envio tem identificador: não duplica.
   * por(rota, dados, { junta, unir(antes, novo), aoEnviar(resposta) }): com junta, o que ainda não saiu com a mesma chave é unido em um envio só.
   * ouvir(fn) avisa a cada mudança e devolve como parar. pendentes() → { faltam, erros: [{ id, erro }] }. enviar() → Promise.
   */
  K.fila = function (nome) {
    if (filas[nome]) return filas[nome];
    var CHAVE = 'khn.fila.' + MARCA.id + '.' + nome, memoria = null, cabe = true, enviando = null, saindo = '', espera = null, ouvintes = [], retornos = {};
    function ler() { if (memoria) return memoria; try { memoria = JSON.parse(localStorage.getItem(CHAVE)) || []; } catch (e) { memoria = []; } return memoria; }
    function guardar(l) {
      memoria = l;
      try { if (l.length) localStorage.setItem(CHAVE, JSON.stringify(l)); else localStorage.removeItem(CHAVE); cabe = true; } catch (e) { cabe = false; }
      ouvintes.forEach(function (fn) { fn(); });
    }
    function eu() { return (K.usuario() || {}).email || ''; }
    function minhas() { return ler().filter(function (x) { return x.de === eu(); }); } // aparelho dividido: cada um envia só o seu
    function tirar(id) { guardar(ler().filter(function (x) { return x.id !== id; })); delete retornos[id]; }
    function agendar(ms) { clearTimeout(espera); espera = setTimeout(f.enviar, ms); }
    var f = {
      por: function (rota, dados, op) {
        op = op || {};
        var l = ler().slice(), i = op.junta ? l.findIndex(function (x) { return x.junta === op.junta && x.de === eu() && x.id !== saindo && !x.erro; }) : -1, id = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2, 12);
        if (i >= 0) { l[i] = { id: id, de: eu(), rota: rota, dados: op.unir ? op.unir(l[i].dados, dados) : dados, junta: op.junta }; } else l.push({ id: id, de: eu(), rota: rota, dados: dados, junta: op.junta || '' });
        if (op.aoEnviar) retornos[id] = op.aoEnviar;
        guardar(l); agendar(op.junta ? 900 : 0);
      },
      pendentes: function () { var m = minhas(); return { faltam: m.filter(function (x) { return !x.erro; }).length, erros: m.filter(function (x) { return x.erro; }), soNaMemoria: !cabe }; },
      itens: function () { return minhas().filter(function (x) { return !x.erro; }); },
      descartar: tirar,
      ouvir: function (fn) { ouvintes.push(fn); return function () { ouvintes = ouvintes.filter(function (x) { return x !== fn; }); }; },
      enviar: function () {
        if (enviando) return enviando;
        clearTimeout(espera);
        function proxima() {
          var x = eu() && minhas().find(function (y) { return !y.erro; });
          if (!x) return Promise.resolve();
          saindo = x.id;
          return K.api(x.rota, x.dados, x.id).then(function (r) { var fn = retornos[x.id]; tirar(x.id); if (fn) fn(r); return proxima(); }, function (e) {
            if (['REDE', 'LOGIN', 'OCUPADO', 'INTERNO', 'INDISPONIVEL'].indexOf(e.codigo) >= 0 || /processado/.test(e.message)) { agendar(15000); return; }
            guardar(ler().map(function (y) { return y.id === x.id ? Object.assign({}, y, { erro: e.message }) : y; })); return proxima();
          });
        }
        enviando = proxima().then(function () { saindo = ''; enviando = null; ouvintes.forEach(function (fn) { fn(); }); });
        return enviando;
      }
    };
    addEventListener('online', function () { f.enviar(); });
    addEventListener('beforeunload', function (ev) { if (!cabe && minhas().length) ev.preventDefault(); });
    filas[nome] = f; return f;
  };

  /** Faixa que diz se tudo já foi enviado. */
  K.faixaFila = function (fila) {
    var faixa = el('div', { role: 'status' });
    function ver() {
      if (!faixa.isConnected && faixa.dataset.vista) return parar();
      var p = fila.pendentes(); faixa.dataset.vista = '1';
      faixa.replaceChildren.apply(faixa, [p.faltam ? el('p', { class: 'recado alerta' }, (p.faltam === 1 ? '1 registro ainda não enviado. ' : p.faltam + ' registros ainda não enviados. ') + (p.soNaMemoria ? 'Não feche esta tela até a internet voltar.' : 'Vai sozinho quando houver internet.')) : null].concat(p.erros.map(function (x) {
        return el('p', { class: 'recado' }, 'Não foi aceito: ' + x.erro + ' ', K.botao('Entendi', function () { fila.descartar(x.id); }, 'liso'));
      })).filter(Boolean));
    }
    var parar = fila.ouvir(ver); ver(); delete faixa.dataset.vista; setTimeout(function () { faixa.dataset.vista = '1'; });
    return faixa;
  };

  /** Foto da câmera ou da galeria, reduzida. lado: maior lado em pixels; quadrada: corta no centro; maximo: tamanho do texto. → 'data:image/jpeg;base64,…' */
  K.reduzirFoto = function (arquivo, op) {
    op = op || {};
    return new Promise(function (sim, nao) {
      function falha() { var e = new Error('Foto: envie uma imagem JPG ou PNG.'); e.codigo = 'VALIDACAO'; nao(e); }
      if (!/^image\//.test(arquivo.type)) return falha();
      var l = new FileReader(); l.onerror = falha;
      l.onload = function () {
        var i = new Image(); i.onerror = falha;
        i.onload = function () {
          var lado = op.lado || 1280, c = document.createElement('canvas'), e, x;
          if (op.quadrada) { c.width = c.height = lado; e = Math.max(lado / i.width, lado / i.height); } else { e = Math.min(1, lado / Math.max(i.width, i.height)); c.width = Math.round(i.width * e); c.height = Math.round(i.height * e); }
          x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, (c.width - i.width * e) / 2, (c.height - i.height * e) / 2, i.width * e, i.height * e);
          var q = 0.8, r; do { r = c.toDataURL('image/jpeg', q); q -= 0.1; } while (r.length > (op.maximo || 420000) && q > 0.25);
          sim(r);
        };
        i.src = l.result;
      };
      l.readAsDataURL(arquivo);
    });
  };

  /** Botão que abre a câmera ou a galeria e devolve a foto já reduzida. */
  K.botaoFoto = function (texto, aoTirar, op) {
    var e = el('input', { type: 'file', accept: 'image/*', class: 'so-leitor', tabindex: '-1', 'aria-hidden': 'true' });
    e.addEventListener('change', function () { var a = e.files[0]; e.value = ''; if (a) K.reduzirFoto(a, op).then(aoTirar).catch(function (x) { K.aviso(x.message, true); }); });
    return el('span', { class: 'botao-foto' }, e, K.botao(texto, function () { e.click(); }, op && op.classe));
  };

  /**
   * Miniaturas. lista: [{ id, ref, local (dataURL de foto que ainda não subiu) }]. op: { imagem(id) → Promise({ tipo, base64 }), tirar(ref), auto: carrega sem clicar, nome }.
   */
  K.fotos = function (lista, op) {
    var guardadas = K.fotos.guardadas = K.fotos.guardadas || {}, vez = Promise.resolve();
    return el('div', { class: 'fotos' }, lista.map(function (f, n) {
      var nome = (op.nome || 'Foto') + ' ' + (n + 1), corpo = el('div', { class: 'foto' });
      function mostrar(src) { var b = el('button', { type: 'button', 'aria-label': 'Ampliar ' + nome.toLowerCase(), onclick: function () { K.janela(nome, el('img', { src: src, alt: nome, class: 'foto-grande' }), { larga: true }); } }, el('img', { src: src, alt: nome })); corpo.replaceChildren(b); if (op.tirar) corpo.append(tirar()); }
      function tirar() { return el('button', { type: 'button', class: 'tirar', 'aria-label': 'Tirar ' + nome.toLowerCase(), onclick: function () { op.tirar(f.ref); } }, K.icone('fechar')); }
      function buscar() { return op.imagem(f.id).then(function (a) { mostrar(guardadas[f.id] = 'data:' + a.tipo + ';base64,' + a.base64); }).catch(function (e) { K.aviso(e.message, true); }); }
      var src = f.local || guardadas[f.id];
      if (src) mostrar(src); else { var v = el('button', { type: 'button', onclick: function () { v.disabled = true; buscar().then(function () { v.disabled = false; }); } }, 'Ver ' + nome.toLowerCase()); corpo.append(v); if (op.tirar) corpo.append(tirar()); if (op.auto) vez = vez.then(buscar); }
      return corpo;
    }));
  };

  /** Assinatura com o dedo ou o mouse. aoSalvar(dataURL png) */
  K.assinar = function (titulo, aoSalvar) {
    var c = el('canvas', { class: 'assinatura', width: 900, height: 360, role: 'img', 'aria-label': 'Área para assinar com o dedo ou o mouse' }), x = c.getContext('2d'), riscou = false, desenhando = false;
    function limpar() { x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = '#111'; x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; riscou = false; }
    function ponto(ev) { var r = c.getBoundingClientRect(); return [(ev.clientX - r.left) * c.width / r.width, (ev.clientY - r.top) * c.height / r.height]; }
    c.addEventListener('pointerdown', function (ev) { desenhando = true; c.setPointerCapture(ev.pointerId); var p = ponto(ev); x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + 0.1, p[1]); x.stroke(); });
    c.addEventListener('pointermove', function (ev) { if (!desenhando) return; var p = ponto(ev); x.lineTo(p[0], p[1]); x.stroke(); riscou = true; });
    ['pointerup', 'pointercancel'].forEach(function (n) { c.addEventListener(n, function () { desenhando = false; }); });
    limpar();
    var j = K.janela(titulo, [c, el('div', { class: 'acoes' }, K.botao('Limpar', limpar), K.botao('Usar assinatura', function () { if (!riscou) return K.aviso('Assine dentro do quadro.', true); j.fechar(); aoSalvar(c.toDataURL('image/png')); }, 'principal'))]);
  };

  K.momento = function () { return new Date().toLocaleString('sv-SE', { timeZone: MARCA.fuso }).replace(' ', 'T'); };
})();
