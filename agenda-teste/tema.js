/* tema.js — aplica o tema antes de desenhar a página, para não piscar. */
(function () {
  var t = '';
  try { t = localStorage.getItem('khn.tema') || ''; } catch (e) { /* navegador sem armazenamento */ }
  if (t === 'claro' || t === 'escuro') document.documentElement.setAttribute('data-tema', t);
})();
