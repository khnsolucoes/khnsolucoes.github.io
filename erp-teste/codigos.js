/* codigos.js — QR Code, código de barras, leitura pela câmera e impressão. Sem biblioteca externa. */
(function () {
  'use strict';
  var K = KHN, el = K.el;

  /* ---------- QR Code (modo byte, correção M, versões 1 a 40; ISO/IEC 18004) ---------- */
  var ECC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28];
  var BLOCOS = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49];
  function brutos(v) { var r = (16 * v + 128) * v + 64; if (v >= 2) { var a = Math.floor(v / 7) + 2; r -= (25 * a - 10) * a - 55; if (v >= 7) r -= 36; } return r; }
  function capacidade(v) { return Math.floor(brutos(v) / 8) - ECC[v] * BLOCOS[v]; }
  function vezes(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z; }
  function correcao(dados, grau) {
    var g = [], raiz = 1, i, r; for (i = 0; i < grau; i++) g.push(i === grau - 1 ? 1 : 0);
    for (i = 0; i < grau; i++) { for (var j = 0; j < grau; j++) { g[j] = vezes(g[j], raiz); if (j + 1 < grau) g[j] ^= g[j + 1]; } raiz = vezes(raiz, 2); }
    r = g.map(function () { return 0; });
    dados.forEach(function (b) { var f = b ^ r.shift(); r.push(0); g.forEach(function (c, n) { r[n] ^= vezes(c, f); }); });
    return r;
  }
  function qrMatriz(texto) {
    var bytes = Array.from(new TextEncoder().encode(texto)), v = 1, i, x, y;
    while (v <= 40 && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > capacidade(v) * 8) v++;
    if (v > 40) throw new Error('Texto longo demais para um QR Code.');
    var bits = []; function por(n, q) { for (var k = q - 1; k >= 0; k--) bits.push((n >>> k) & 1); }
    por(4, 4); por(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { por(b, 8); });
    var total = capacidade(v) * 8; por(0, Math.min(4, total - bits.length)); por(0, (8 - bits.length % 8) % 8);
    for (var p = 0xEC; bits.length < total; p ^= 0xEC ^ 0x11) por(p, 8);
    var dados = []; for (i = 0; i < bits.length; i += 8) dados.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // Blocos com correção, depois intercalados.
    var nb = BLOCOS[v], ne = ECC[v], tudo = Math.floor(brutos(v) / 8), curtos = nb - tudo % nb, tam = Math.floor(tudo / nb), bl = [], pos = 0, saida = [];
    for (i = 0; i < nb; i++) { var d = dados.slice(pos, pos + tam - ne + (i < curtos ? 0 : 1)); pos += d.length; var c = correcao(d, ne); if (i < curtos) d.push(-1); bl.push(d.concat(c)); }
    for (i = 0; i < bl[0].length; i++) bl.forEach(function (b) { if (b[i] >= 0) saida.push(b[i]); });
    // Desenho
    var n = v * 4 + 17, m = [], fixo = [];
    for (y = 0; y < n; y++) { m.push(new Array(n).fill(false)); fixo.push(new Array(n).fill(false)); }
    function f(px, py, cor) { m[py][px] = !!cor; fixo[py][px] = true; }
    for (i = 0; i < n; i++) { f(6, i, i % 2 === 0); f(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (o) { for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) { var q = Math.max(Math.abs(dx), Math.abs(dy)), a = o[0] + dx, b = o[1] + dy; if (a >= 0 && a < n && b >= 0 && b < n) f(a, b, q !== 2 && q !== 4); } });
    var al = [6]; if (v === 1) al = []; else { var na = Math.floor(v / 7) + 2, passo = v === 32 ? 26 : Math.ceil((v * 4 + 4) / (na * 2 - 2)) * 2; for (var s = n - 7; al.length < na; s -= passo) al.splice(1, 0, s); }
    al.forEach(function (a, ia) { al.forEach(function (b, ib) { if ((ia === 0 && ib === 0) || (ia === 0 && ib === al.length - 1) || (ia === al.length - 1 && ib === 0)) return; for (var dy = -2; dy <= 2; dy++) for (var dx = -2; dx <= 2; dx++) f(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1); }); });
    function formato(mascara) {
      var r = mascara, k; for (k = 0; k < 10; k++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var b = (mascara << 10 | r) ^ 0x5412, bit = function (z) { return (b >>> z) & 1; };
      for (k = 0; k <= 5; k++) f(8, k, bit(k)); f(8, 7, bit(6)); f(8, 8, bit(7)); f(7, 8, bit(8)); for (k = 9; k < 15; k++) f(14 - k, 8, bit(k));
      for (k = 0; k < 8; k++) f(n - 1 - k, 8, bit(k)); for (k = 8; k < 15; k++) f(8, n - 15 + k, bit(k)); f(8, n - 8, 1);
    }
    formato(0);
    if (v >= 7) { var w = v; for (i = 0; i < 12; i++) w = (w << 1) ^ ((w >>> 11) * 0x1F25); w = v << 12 | w; for (i = 0; i < 18; i++) { var cor = (w >>> i) & 1, a1 = n - 11 + i % 3, b1 = Math.floor(i / 3); f(a1, b1, cor); f(b1, a1, cor); } }
    i = 0;
    for (var dir = n - 1; dir >= 1; dir -= 2) { if (dir === 6) dir = 5; for (var vert = 0; vert < n; vert++) for (var j = 0; j < 2; j++) { x = dir - j; y = ((dir + 1) & 2) === 0 ? n - 1 - vert : vert; if (!fixo[y][x] && i < saida.length * 8) { m[y][x] = !!((saida[i >>> 3] >>> (7 - (i & 7))) & 1); i++; } } }
    var MASC = [function (a, b) { return (a + b) % 2; }, function (a, b) { return b % 2; }, function (a) { return a % 3; }, function (a, b) { return (a + b) % 3; }, function (a, b) { return (Math.floor(a / 3) + Math.floor(b / 2)) % 2; }, function (a, b) { return a * b % 2 + a * b % 3; }, function (a, b) { return (a * b % 2 + a * b % 3) % 2; }, function (a, b) { return ((a + b) % 2 + a * b % 3) % 2; }];
    function mascarar(k) { for (var b = 0; b < n; b++) for (var a = 0; a < n; a++) if (!fixo[b][a] && MASC[k](a, b) === 0) m[b][a] = !m[b][a]; }
    function pena() {
      var r = 0, escuros = 0, a, b;
      for (var t = 0; t < 2; t++) for (b = 0; b < n; b++) {
        var corrida = 0, ant = null, linha = '';
        for (a = 0; a < n; a++) { var c2 = t ? m[a][b] : m[b][a]; linha += c2 ? 1 : 0; if (c2 === ant) { corrida++; if (corrida === 5) r += 3; else if (corrida > 5) r++; } else { ant = c2; corrida = 1; } }
        r += 40 * ((linha.match(/(?=10111010000)/g) || []).length + (linha.match(/(?=00001011101)/g) || []).length);
      }
      for (b = 0; b < n; b++) for (a = 0; a < n; a++) { if (m[b][a]) escuros++; if (a < n - 1 && b < n - 1 && m[b][a] === m[b][a + 1] && m[b][a] === m[b + 1][a] && m[b][a] === m[b + 1][a + 1]) r += 3; }
      return r + Math.floor(Math.abs(escuros * 20 - n * n * 10) / (n * n)) * 10;
    }
    var melhor = 0, menor = Infinity;
    for (i = 0; i < 8; i++) { mascarar(i); formato(i); var z = pena(); if (z < menor) { menor = z; melhor = i; } mascarar(i); }
    mascarar(melhor); formato(melhor);
    return m;
  }
  /** Elemento SVG com margem branca. Também funciona em qualquer tema: fundo sempre branco. */
  function svg(largura, altura, d, rotulo, extra) {
    var NS = 'http://www.w3.org/2000/svg', s = document.createElementNS(NS, 'svg'), f = document.createElementNS(NS, 'rect'), p = document.createElementNS(NS, 'path');
    s.setAttribute('viewBox', '0 0 ' + largura + ' ' + altura); s.setAttribute('role', 'img'); s.setAttribute('aria-label', rotulo); s.setAttribute('shape-rendering', 'crispEdges'); if (extra) s.setAttribute('preserveAspectRatio', extra);
    f.setAttribute('width', largura); f.setAttribute('height', altura); f.setAttribute('fill', '#fff'); p.setAttribute('d', d); p.setAttribute('fill', '#000'); s.append(f, p); return s;
  }
  function qr(texto, rotulo) {
    var m = qrMatriz(texto), d = '';
    m.forEach(function (l, y) { l.forEach(function (c, x) { if (c) d += 'M' + (x + 4) + ' ' + (y + 4) + 'h1v1h-1z'; }); });
    return svg(m.length + 8, m.length + 8, d, rotulo || 'QR Code');
  }

  /* ---------- Código de barras: EAN-13 quando o número é válido, senão Code 128 ---------- */
  var C128 = ('212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112').split(' ');
  function eanValido(s) { if (!/^\d{13}$/.test(s)) return false; var t = 0; for (var i = 0; i < 12; i++) t += +s[i] * (i % 2 ? 3 : 1); return (10 - t % 10) % 10 === +s[12]; }
  function barrasModulos(s) {
    if (eanValido(s)) {
      var L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'], P = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'][+s[0]];
      var inv = function (x) { return x.replace(/./g, function (b) { return b === '1' ? '0' : '1'; }); }, r = '101', i;
      for (i = 1; i < 7; i++) r += P[i - 1] === 'L' ? L[+s[i]] : inv(L[+s[i]]).split('').reverse().join('');
      r += '01010'; for (i = 7; i < 13; i++) r += inv(L[+s[i]]);
      return r + '101';
    }
    if (!/^[\x20-\x7e]{1,40}$/.test(s)) throw new Error('Código com letra acentuada ou longo demais para código de barras.');
    var v = /^(\d\d){2,}$/.test(s) ? [105].concat(s.match(/\d\d/g).map(Number)) : [104].concat(s.split('').map(function (c) { return c.charCodeAt(0) - 32; }));
    v.push(v.reduce(function (t, x, n) { return t + x * (n || 1); }, 0) % 103, 106);
    return v.map(function (x) { return C128[x].split('').map(function (l, n) { return (n % 2 ? '0' : '1').repeat(+l); }).join(''); }).join('');
  }
  function barras(texto) {
    var b = barrasModulos(texto), d = '', m = 10;
    for (var i = 0; i < b.length; i++) if (b[i] === '1') d += 'M' + (i + m) + ' 0h1v40h-1z';
    return svg(b.length + 2 * m, 40, d, 'Código de barras ' + texto, 'none');
  }

  /* ---------- Leitura pela câmera, onde o navegador oferece ---------- */
  function podeLer() { return 'BarcodeDetector' in window && !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia); }
  /** Abre a câmera e chama aoLer(texto) a cada código novo, até fechar a janela. */
  function lerCamera(titulo, aoLer) {
    var video = el('video', { playsinline: true, muted: true, style: 'width:100%;border-radius:.625rem;background:#000' }), recado = el('p', { role: 'status', class: 'vago' }, 'Aponte a câmera para o código.'), parado = false, fluxo = null, ultimo = '', quando = 0;
    K.janela(titulo, [video, recado], { aoFechar: function () { parado = true; if (fluxo) fluxo.getTracks().forEach(function (t) { t.stop(); }); } });
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }).then(function (f) {
      fluxo = f; if (parado) return f.getTracks().forEach(function (t) { t.stop(); });
      video.srcObject = f; video.play(); var leitor = new window.BarcodeDetector();
      (function ciclo() {
        if (parado) return;
        leitor.detect(video).then(function (r) { if (r[0] && (r[0].rawValue !== ultimo || Date.now() - quando > 3000)) { ultimo = r[0].rawValue; quando = Date.now(); return Promise.resolve(aoLer(ultimo)).then(function (m) { if (m) recado.textContent = m; }); } }).catch(function () { /* quadro ainda não disponível */ }).then(function () { setTimeout(ciclo, 200); });
      })();
    }).catch(function () { recado.textContent = 'Não foi possível abrir a câmera. Confira a permissão do navegador.'; });
  }

  /* ---------- Impressão de um trecho ---------- */
  /** margem: '0' para folhas de etiqueta. tamanho: 'A4', '80mm auto'… */
  function imprimir(conteudo, tamanho, margem) {
    var folha = el('div', { class: 'impressao' }, conteudo), estilo = el('style', {}, '@page { size: ' + (tamanho || 'A4') + '; margin: ' + (margem || '12mm') + '; }');
    document.head.append(estilo); document.body.append(folha); document.documentElement.classList.add('imprimindo');
    function limpar() { removeEventListener('afterprint', limpar); folha.remove(); estilo.remove(); document.documentElement.classList.remove('imprimindo'); }
    addEventListener('afterprint', limpar); setTimeout(function () { print(); }, 60);
  }
  function copiar(texto) {
    var feito = function () { K.aviso('Copiado.'); }, manual = function () { var j = K.janela('Copiar', [el('p', {}, 'Selecione e copie:'), el('textarea', { class: 'entrada', readonly: true, value: texto })]); j.elemento.querySelector('textarea').select(); };
    if (navigator.clipboard && isSecureContext) navigator.clipboard.writeText(texto).then(feito, manual); else manual();
  }

  Object.assign(K, { qr: qr, barras: barras, barrasModulos: barrasModulos, podeLer: podeLer, lerCamera: lerCamera, imprimir: imprimir, copiar: copiar });
})();
