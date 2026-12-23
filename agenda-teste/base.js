/**
 * base.js — KHN Base: login, navegação, comunicação com o servidor e componentes.
 * Todo texto vindo de dados entra como texto, nunca como HTML.
 *
 * Um módulo acrescenta telas com KHN.modulo({ nome, tabelas: { TABELA: 'Nome' }, telas: [{ rota, titulo, icone, perfis, mostrar }] }).
 * mostrar(area) recebe o elemento da página e pode devolver uma Promise.
 * KHN.parte(lugar, fn) acrescenta um trecho à tela de outro módulo, que o desenha com KHN.partes(lugar, ...).
 */
window.KHN = (function () {
  'use strict';
  var CFG = window.APP_CONFIG || {}, MARCA = window.MARCA;
  var info = null, usuario = null, telas = [], visita = 0;
  var TABELAS = { USUARIOS: 'Usuários', ARQUIVOS: 'Arquivos', CONFIGURACOES: 'Configurações', SISTEMA: 'Sistema' };
  function nomeTabela(t) { return TABELAS[t] || t.charAt(0) + t.slice(1).toLowerCase().replace(/_/g, ' '); }

  /* ---------- Elementos ---------- */
  function el(nome, atributos) {
    var e = document.createElement(nome);
    Object.keys(atributos || {}).forEach(function (k) {
      var v = atributos[k];
      if (v === undefined || v === null || v === false) return;
      if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
      else if (k === 'value') e.value = v;
      else e.setAttribute(k, v === true ? '' : v);
    });
    por(e, Array.prototype.slice.call(arguments, 2));
    return e;
  }
  function por(e, filhos) {
    filhos.forEach(function (f) {
      if (Array.isArray(f)) por(e, f);
      else if (f !== undefined && f !== null && f !== false) e.append(f);
    });
    return e;
  }
  var ICONES = {
    pessoas: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7ZM2.5 20c.3-3.6 2.9-5.5 6.5-5.5s6.2 1.9 6.5 5.500M16 4.300a3.5 3.5 0 0 1 0 6.400M18 14.900c2 .7 3.3 2.4 3.5 5.1',
    pessoa: 'M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM4 20.500c.5-4 3.6-6 8-6s7.5 2 8 6',
    chave: 'M14.5 14a5.5 5.5 0 1 0-5.1-3.400L3 17v4h4v-2.500h2.500V16l2.1-2.100c.9.1 1.9.1 2.9.1ZM16 8h.01',
    ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM9 19.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z',
    historico: 'M3.5 12a8.5 8.5 0 1 0 2.7-6.200L3.5 8.300M3.5 3.500v4.800h4.800M12 7.500V12l3 2',
    copia: 'M4 6.500C4 4.8 7.6 3.5 12 3.500s8 1.3 8 3-3.6 3-8 3-8-1.3-8-3ZM4 6.500v11c0 1.7 3.6 3 8 3s8-1.3 8-3v-11M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    relogio: 'M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 7.500V12l3 2', lista: 'M8.5 6.500H20M8.5 12H20M8.5 17.500H20M4.5 6.500h.01M4.5 12h.01M4.5 17.500h.01',
    voltar: 'm14.5 6-6 6 6 6', avancar: 'm9.5 6 6 6-6 6',
    mais: 'M5 12h.01M12 12h.01M19 12h.01', fechar: 'M6 6l12 12M18 6 6 18', novo: 'M12 5v14M5 12h14',
    agenda: 'M4 9.500h16M7.5 3v3.500M16.5 3v3.500M5.5 5h13A1.5 1.5 0 0 1 20 6.500v12a1.5 1.5 0 0 1-1.5 1.500h-13A1.5 1.5 0 0 1 4 18.500v-12A1.5 1.5 0 0 1 5.5 5Z',
    dinheiro: 'M3 6.500h18v11H3zM12 14.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM6 12h.01M18 12h.01',
    pacote: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8',
    mensagem: 'M4 5h16v11H9.500L5 20v-4H4z', grafico: 'M4 20h16M7.500 20v-6M12 20V5M16.500 20v-10',
    arquivo: 'M6 3.500h8l4.5 4.500v12.500H6zM14 3.500V8h4.5', painel: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
    ver: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 14.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z'
  };
  function icone(nome) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg'), p = document.createElementNS(ns, 'path');
    if (!ICONES[nome]) throw new Error('Ícone desconhecido: ' + nome);
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('class', 'icone'); s.setAttribute('aria-hidden', 'true');
    p.setAttribute('d', ICONES[nome]); s.append(p);
    return s;
  }
  function botao(texto, acao, classe) { return el('button', { type: 'button', class: 'botao ' + (classe || ''), onclick: acao }, texto); }
  function botaoIcone(nome, rotulo, acao) { return el('button', { type: 'button', class: 'botao so-icone', 'aria-label': rotulo, title: rotulo, onclick: acao }, icone(nome)); }

  /** Impede o segundo clique enquanto a ação não termina. */
  function ocupar(b, fn) {
    if (b.getAttribute('aria-disabled') === 'true') return Promise.resolve();
    b.setAttribute('aria-disabled', 'true');
    return Promise.resolve().then(fn).finally(function () { b.removeAttribute('aria-disabled'); });
  }

  /* ---------- Formatos ---------- */
  var formato = {
    data: function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v || ''); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; },
    dataHora: function (v) { var h = /T(\d{2}:\d{2})/.exec(v || ''); return formato.data(v) + (h ? ' às ' + h[1] : ''); },
    telefone: function (v) { var m = /^55(\d{2})(\d{4,5})(\d{4})$/.exec(v || ''); return m ? '(' + m[1] + ') ' + m[2] + '-' + m[3] : v || ''; },
    dinheiro: function (v) { return v === null || v === undefined || v === '' ? '' : Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }); }
  };

  /* ---------- Memória do navegador (pode não existir) ---------- */
  function guardar(chave, v) { try { if (v === null) sessionStorage.removeItem(chave); else sessionStorage.setItem(chave, JSON.stringify(v)); } catch (e) { /* segue só em memória */ } }
  function recuperar(chave) { try { return JSON.parse(sessionStorage.getItem(chave)); } catch (e) { return null; } }

  /* ---------- Servidor ---------- */
  function falha(codigo, mensagem) { var e = new Error(mensagem); e.codigo = codigo; return e; }
  var SEM_REDE = 'Sem resposta do servidor. Confira a internet e tente novamente.';

  function buscarJson(url, opcoes) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 45000);
    return fetch(url, Object.assign({ signal: c.signal }, opcoes)).then(function (r) {
      return r.json().then(function (j) { return { status: r.status, corpo: j }; });
    }).catch(function () { throw falha('REDE', SEM_REDE); }).finally(function () { clearTimeout(t); });
  }
  function enviar(corpo) {
    if (CFG.enviar) return CFG.enviar(corpo);
    if (!CFG.api) return Promise.reject(falha('CONFIG', 'Endereço do servidor não configurado.'));
    return buscarJson(CFG.api, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(corpo), redirect: 'follow' })
      .then(function (r) { return r.corpo; });
  }
  function resultado(r) {
    if (r && r.ok) return r.dados;
    var e = r && r.erro || {};
    throw falha(e.codigo || 'INTERNO', e.mensagem || 'Não foi possível concluir a operação.');
  }

  /** Sessão vencida abre o login por cima da tela e depois repete a chamada: nada do que foi digitado se perde. */
  function api(acao, dados, idPedido) {
    function tentar() { return sessao.token().then(function (t) { return enviar({ acao: acao, dados: dados || {}, token: t, idPedido: idPedido }); }).then(resultado); }
    return tentar().catch(function (e) {
      if (e.codigo !== 'LOGIN') throw e;
      return sessao.renovar(e.message).then(tentar);
    });
  }

  /** Gravação com identificação: repetir o mesmo envio depois de uma falha de rede não duplica o registro. */
  function gravador(acao) {
    var conteudo = null, id = null;
    return function (dados) {
      var c = JSON.stringify(dados || {});
      if (c !== conteudo) { conteudo = c; id = crypto.randomUUID ? crypto.randomUUID() : Date.now() + '-' + Math.random().toString(36).slice(2, 12); }
      return api(acao, dados, id).then(function (r) { conteudo = null; return r; });
    };
  }

  /* ---------- Login ---------- */
  var sessao = (function () {
    var atual = recuperar('khn.sessao'), pendente = null, renovando = null;
    function definir(s) { atual = s; guardar('khn.sessao', s); }
    function firebase(caminho, corpo) {
      return buscarJson(caminho + encodeURIComponent(info.login.apiKey), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) });
    }
    var FB = 'https://identitytoolkit.googleapis.com/v1/accounts:';

    function atualizarFirebase() {
      if (!renovando) renovando = firebase('https://securetoken.googleapis.com/v1/token?key=', { grant_type: 'refresh_token', refresh_token: atual.renova }).then(function (r) {
        if (r.status !== 200) { definir(null); throw falha('LOGIN', 'Sessão expirada. Entre novamente.'); }
        definir({ token: r.corpo.id_token, renova: r.corpo.refresh_token, ate: Date.now() + r.corpo.expires_in * 1000 });
      }).finally(function () { renovando = null; });
      return renovando;
    }

    function formularioFirebase(pronto) {
      var senha = el('input', { class: 'entrada', id: 'login-senha', type: 'password', autocomplete: 'current-password', required: true });
      var email = el('input', { class: 'entrada', id: 'login-email', type: 'email', autocomplete: 'username', required: true });
      var recado = el('p', { class: 'recado', role: 'alert', hidden: true });
      function mostrar(m) { recado.textContent = m; recado.hidden = false; }
      var entrar = el('button', { class: 'botao principal', type: 'submit' }, 'Entrar');
      return el('form', { novalidate: true, onsubmit: function (ev) {
        ev.preventDefault();
        if (!email.value.trim() || !senha.value) return mostrar('Preencha o e-mail e a senha.');
        ocupar(entrar, function () {
          return firebase(FB + 'signInWithPassword?key=', { email: email.value.trim(), password: senha.value, returnSecureToken: true }).then(function (r) {
            if (r.status !== 200) {
              var m = r.corpo.error && r.corpo.error.message || '';
              return mostrar(/TOO_MANY/.test(m) ? 'Muitas tentativas. Aguarde alguns minutos.' : 'E-mail ou senha incorretos.');
            }
            pronto({ token: r.corpo.idToken, renova: r.corpo.refreshToken, ate: Date.now() + r.corpo.expiresIn * 1000 });
          }).catch(function (e) { mostrar(e.message); });
        });
      } }, recado,
      el('div', { class: 'campo' }, el('label', { for: 'login-email' }, 'E-mail'), email),
      el('div', { class: 'campo' }, el('label', { for: 'login-senha' }, 'Senha'), el('div', { class: 'senha' }, senha,
        botaoIcone('ver', 'Mostrar ou ocultar a senha', function () { senha.type = senha.type === 'password' ? 'text' : 'password'; }))),
      entrar,
      el('button', { type: 'button', class: 'botao liso', onclick: function (ev) {
        if (!email.value.trim()) return mostrar('Preencha o e-mail para receber o link de nova senha.');
        ocupar(ev.currentTarget, function () {
          return firebase(FB + 'sendOobCode?key=', { requestType: 'PASSWORD_RESET', email: email.value.trim() })
            .then(function () { mostrar('Se o e-mail estiver cadastrado, o link de nova senha chega em instantes.'); }).catch(function (e) { mostrar(e.message); });
        });
      } }, 'Esqueci a senha'));
    }

    function botaoGoogle(pronto) {
      var lugar = el('div', { style: 'color-scheme:light' }, el('p', { class: 'vago' }, 'Carregando o login do Google…')); // sem isto o botão ganha fundo branco no tema escuro
      function falhou() { lugar.replaceChildren(el('p', { class: 'recado', role: 'alert' }, 'O login do Google não carregou. Confira a internet e recarregue a página.')); }
      function desenhar() {
        google.accounts.id.initialize({ client_id: info.login.clientId, callback: function (r) {
          pronto({ token: r.credential, ate: Date.now() + 3600000 });
        } });
        lugar.replaceChildren();
        google.accounts.id.renderButton(lugar, { theme: 'outline', size: 'large', text: 'signin_with', locale: 'pt-BR', width: 280 });
      }
      if (window.google && google.accounts) desenhar();
      else document.head.append(el('script', { src: 'https://accounts.google.com/gsi/client', async: true, onload: desenhar, onerror: falhou }));
      return lugar;
    }

    function abrir(motivo) {
      if (pendente) return pendente;
      pendente = new Promise(function (resolver) {
        var d = el('dialog', { tabindex: '-1', autofocus: true, class: 'entrar' + (usuario ? '' : ' cheia'), 'aria-label': 'Entrar em ' + MARCA.nome });
        function pronto(s) { definir(s); d.close(); d.remove(); pendente = null; resolver(); }
        var configurado = CFG.entrar || info.login.clientId || info.login.apiKey;
        d.append(el('div', { class: 'janela-corpo' }, marca('h1'),
          motivo ? el('p', { class: 'recado alerta', role: 'alert' }, motivo) : MARCA.slogan ? el('p', { class: 'vago' }, MARCA.slogan) : null,
          !configurado ? el('p', { class: 'recado', role: 'alert' }, 'O login ainda não foi configurado neste sistema.')
            : CFG.entrar ? botao('Entrar na demonstração', function () { pronto(CFG.entrar()); }, 'principal largo')
              : info.login.tipo === 'google' ? botaoGoogle(pronto) : formularioFirebase(pronto),
          linkPrivacidade()));
        d.addEventListener('cancel', function (ev) { ev.preventDefault(); });
        document.body.append(d); d.showModal();
      });
      return pendente;
    }
    return {
      existe: function () { return !!atual; },
      token: function () {
        if (!atual) return Promise.resolve('');
        if (atual.renova && atual.ate - Date.now() < 60000) return atualizarFirebase().then(function () { return atual.token; });
        return Promise.resolve(atual.token);
      },
      entrar: abrir,
      renovar: function (motivo) {
        var antes = usuario; definir(null);
        return abrir(motivo).then(function () {
          if (!antes) return;
          return sessao.token().then(function (t) { return enviar({ acao: 'sessao.obter', dados: {}, token: t }); }).then(resultado)
            .then(function (u) { if (u.email !== antes.email) location.reload(); });
        });
      },
      sair: function () { definir(null); if (window.google && google.accounts) google.accounts.id.disableAutoSelect(); location.hash = ''; location.reload(); }
    };
  })();

  function linkPrivacidade() { return CFG.enviar ? null : el('a', { class: 'link', href: (document.documentElement.dataset.raiz || '') + 'privacidade.html', target: '_blank', rel: 'noopener' }, 'Privacidade'); }

  function marca(nivel) {
    return el(nivel || 'div', { class: 'marca' },
      MARCA.logo ? el('img', { src: MARCA.logo, alt: '' }) : el('span', { class: 'sigla', 'aria-hidden': 'true' }, MARCA.nomeCurto.charAt(0).toUpperCase()),
      MARCA.nome);
  }

  /* ---------- Avisos e janelas ---------- */
  function aviso(texto, erro) {
    var area = document.getElementById('avisos'), a = el('div', { class: 'aviso' + (erro ? ' erro' : '') }, texto);
    // A janela aberta fica acima da página inteira; o aviso precisa subir junto.
    if (area.showPopover) { area.popover = 'manual'; if (area.matches(':popover-open')) area.hidePopover(); area.showPopover(); }
    area.replaceChildren(a);
    setTimeout(function () { a.remove(); if (!area.children.length && area.showPopover && area.matches(':popover-open')) area.hidePopover(); }, erro ? 8000 : 4000);
  }

  /** opcoes.podeFechar() → false ou Promise(false) mantém a janela aberta. */
  function janela(titulo, corpo, opcoes) {
    var op = opcoes || {}, idTitulo = 'janela-' + (++visita), volta = document.activeElement;
    var d = el('dialog', { 'aria-labelledby': idTitulo });
    function fechar() { d.close(); }
    function tentarFechar() { Promise.resolve(op.podeFechar ? op.podeFechar() : true).then(function (sim) { if (sim !== false) fechar(); }); }
    d.append(el('div', { class: 'janela-topo' }, el('h2', { id: idTitulo }, titulo), botaoIcone('fechar', 'Fechar', tentarFechar)), el('div', { class: 'janela-corpo pilha' }, corpo));
    d.addEventListener('cancel', function (ev) { ev.preventDefault(); tentarFechar(); });
    d.addEventListener('close', function () { d.remove(); if (volta && volta.isConnected && document.activeElement === document.body) volta.focus(); if (op.aoFechar) op.aoFechar(); });
    document.body.append(d); d.showModal();
    var primeiro = d.querySelector('.janela-corpo .entrada, .janela-corpo input');
    if (primeiro && matchMedia('(hover: hover)').matches) primeiro.focus();
    return { fechar: fechar, elemento: d };
  }
  function confirmar(titulo, texto, acao, perigo) {
    return new Promise(function (resolver) {
      var sim = false, j = janela(titulo, [el('p', {}, texto), el('div', { class: 'acoes' },
        botao('Cancelar', function () { j.fechar(); }), botao(acao, function () { sim = true; j.fechar(); }, perigo ? 'perigo' : 'principal'))], { aoFechar: function () { resolver(sim); } });
    });
  }

  /* ---------- Formulário ---------- */
  /**
   * campos: [{ nome, rotulo, tipo, obrigatorio, ajuda, opcoes: [{ valor, rotulo }], sugestoes: [texto], limite }]
   * tipo 'linhas' é uma lista repetível: { colunas: [campos], nova: valores iniciais, acrescentar: 'Adicionar …' }.
   * op: { valores, acao: 'Salvar cliente', enviar(dados) → Promise, extra: [botões à esquerda] }
   */
  function formulario(campos, op) {
    var itens = {}, recado = el('p', { class: 'recado', role: 'alert', hidden: true }), prefixo = 'f' + (++visita) + '-';
    var salvar = el('button', { type: 'submit', class: 'botao principal' }, op.acao || 'Salvar');
    var TIPOS = { email: 'email', telefone: 'tel', data: 'date', hora: 'time' };
    var linhas = campos.map(function (c) {
      var v = op.valores && op.valores[c.nome], id = prefixo + c.nome, entrada, erro = el('p', { class: 'problema', id: id + '-erro', hidden: true });
      if (c.tipo === 'linhas') {
        var bloco = linhasRepetidas(c, v || [], id);
        itens[c.nome] = { c: c, e: bloco.elemento, erro: erro, ler: bloco.ler };
        return el('fieldset', { class: 'campo' }, el('legend', {}, c.rotulo), c.ajuda ? el('p', { class: 'ajuda' }, c.ajuda) : null, bloco.elemento, erro);
      }
      if (v === undefined || v === null) v = c.tipo === 'booleano' ? false : '';
      if (c.tipo === 'booleano') {
        entrada = el('input', { type: 'checkbox', id: id }); entrada.checked = !!v;
        itens[c.nome] = { c: c, e: entrada, erro: erro };
        return el('div', { class: 'campo' }, el('label', { class: 'marcar' }, entrada, c.rotulo), c.ajuda ? el('p', { class: 'ajuda' }, c.ajuda) : null, erro);
      }
      if (c.tipo === 'telefone') v = formato.telefone(v);
      if (c.tipo === 'numero') v = String(v).replace('.', ',');
      var comum = { class: 'entrada', id: id, 'aria-describedby': id + '-ajuda ' + id + '-erro', maxlength: c.limite, 'aria-required': c.obrigatorio ? 'true' : null };
      if (c.opcoes) {
        entrada = el('select', comum, c.obrigatorio && v !== '' ? null : el('option', { value: '' }, 'Escolha'), c.opcoes.map(function (o) { return el('option', { value: o.valor }, o.rotulo); }));
        entrada.value = v;
      } else if (c.tipo === 'area') entrada = el('textarea', Object.assign({ value: v }, comum));
      else entrada = el('input', Object.assign({ type: TIPOS[c.tipo] || 'text', inputmode: c.tipo === 'inteiro' ? 'numeric' : c.tipo === 'numero' ? 'decimal' : null, value: v }, comum));
      if (c.sugestoes) entrada.setAttribute('list', id + '-lista');
      itens[c.nome] = { c: c, e: entrada, erro: erro };
      return el('div', { class: 'campo', 'data-campo': c.nome }, el('label', { for: id }, c.rotulo, c.obrigatorio ? null : el('span', { class: 'opcional' }, ' (opcional)')), entrada,
        c.sugestoes ? el('datalist', { id: id + '-lista' }, c.sugestoes.map(function (x) { return el('option', { value: x }); })) : null,
        c.ajuda ? el('p', { class: 'ajuda', id: id + '-ajuda' }, c.ajuda) : null, erro);
    });
    function ler() { var d = {}; Object.keys(itens).forEach(function (k) { var i = itens[k]; d[k] = i.ler ? i.ler() : i.c.tipo === 'booleano' ? i.e.checked : i.e.value.trim(); }); return d; }
    function marcar(i, m) { i.erro.textContent = m; i.erro.hidden = !m; i.e.setAttribute('aria-invalid', m ? 'true' : 'false'); }
    function limpar() { recado.hidden = true; Object.keys(itens).forEach(function (k) { marcar(itens[k], ''); }); }
    /** O servidor responde "Rótulo: problema"; assim o erro aparece no campo certo. */
    function mostrarErro(e) {
      var alvo = Object.keys(itens).map(function (k) { return itens[k]; }).find(function (i) { return e.codigo === 'VALIDACAO' && e.message.indexOf(i.c.rotulo + ': ') === 0; });
      if (alvo) { var m = e.message.slice(alvo.c.rotulo.length + 2); marcar(alvo, m.charAt(0).toUpperCase() + m.slice(1)); alvo.e.focus(); }
      else { recado.textContent = e.message; recado.hidden = false; recado.scrollIntoView({ block: 'nearest' }); }
    }
    var f = el('form', { novalidate: true, onsubmit: function (ev) {
      ev.preventDefault(); limpar();
      var d = ler(), vazio = null;
      Object.keys(itens).forEach(function (k) { if (itens[k].c.obrigatorio && d[k] === '') { marcar(itens[k], 'Preenchimento obrigatório.'); vazio = vazio || itens[k]; } });
      if (vazio) return vazio.e.focus();
      ocupar(salvar, function () { return Promise.resolve(d).then(op.enviar).then(function () { inicial = JSON.stringify(d); }).catch(mostrarErro); });
    } }, recado, linhas, el('div', { class: 'acoes' }, el('div', { class: 'esquerda acoes' }, op.extra || null), salvar));
    var inicial = JSON.stringify(ler());
    f.alterado = function () { return JSON.stringify(ler()) !== inicial; };
    f.ler = ler; f.campo = function (nome) { return itens[nome].e; };
    return f;
  }

  /** Lista repetível dentro do formulário (durações e preços, faixas de horário…). */
  function linhasRepetidas(c, valores, id) {
    var corpo = el('div', { class: 'linhas' }), n = 0, TIPOS = { hora: 'time', data: 'date' };
    function linha(v) {
      n++;
      var l = el('div', { class: 'linha', role: 'group', 'aria-label': c.rotulo }, c.colunas.map(function (k) {
        var x = v[k.nome], atr = { class: 'entrada', id: id + '-' + n + '-' + k.nome, 'data-nome': k.nome };
        if (x === undefined || x === null) x = '';
        if (k.tipo === 'numero') x = String(x).replace('.', ',');
        var e = k.opcoes ? el('select', atr, k.opcoes.map(function (o) { return el('option', { value: o.valor }, o.rotulo); }))
          : el('input', Object.assign({ type: TIPOS[k.tipo] || 'text', inputmode: k.tipo === 'inteiro' ? 'numeric' : k.tipo === 'numero' ? 'decimal' : null }, atr));
        e.value = x;
        return el('div', {}, el('label', { for: atr.id }, k.rotulo), e);
      }), botaoIcone('fechar', 'Remover', function () { l.remove(); }));
      return l;
    }
    valores.forEach(function (v) { corpo.append(linha(v)); });
    var bloco = el('div', { tabindex: '-1' }, corpo, botao(c.acrescentar || 'Adicionar', function () {
      var ultima = corpo.lastElementChild, l = linha(c.nova ? c.nova(ultima && lerLinha(ultima)) : {});
      corpo.append(l); l.querySelector('.entrada').focus();
    }, 'liso'));
    function lerLinha(l) { var d = {}; l.querySelectorAll('[data-nome]').forEach(function (e) { d[e.dataset.nome] = e.value.trim(); }); return d; }
    return { elemento: bloco, ler: function () { return Array.prototype.map.call(corpo.children, lerLinha); } };
  }

  /** Janela com formulário: grava, avisa, fecha e protege o que ainda não foi salvo. op.preparar(d) monta o que vai ao servidor. */
  function editar(op) {
    var gravar = gravador(op.rota), j;
    var f = formulario(op.campos, { valores: op.valores, acao: op.acao, extra: (op.extra || []).map(function (x) { return botao(x.texto, function (ev) { x.acao(function () { j.fechar(); }, ev.currentTarget); }, x.classe); }),
      enviar: function (d) {
        return gravar(op.preparar ? op.preparar(d) : Object.assign(op.valores && op.valores.id ? { id: op.valores.id } : {}, d)).then(function (r) {
          j.fechar(); aviso(op.feito || 'Alterações salvas.'); return op.aoSalvar && op.aoSalvar(r);
        });
      } });
    j = janela(op.titulo, f, { podeFechar: function () { return f.alterado() ? confirmar('Descartar o que foi digitado?', 'As alterações ainda não foram salvas.', 'Descartar', true) : true; } });
  }

  /* ---------- Listas ---------- */
  function semAcento(s) { return String(s === undefined || s === null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); }

  /**
   * op: { colunas: [{ rotulo, valor(item) → texto ou elemento, busca(item)?, numero? }], itens, nome: ['cliente', 'clientes'],
   *       buscar: true, aoAbrir(item), vazio: { titulo, texto, acao: { texto, fn } } }
   * A primeira coluna identifica o registro e abre os detalhes. Mostra 100 por vez.
   */
  function lista(op) {
    var LOTE = 100, limite = LOTE, estado = op.estado || {}, termo = estado.termo || '', corpo = el('tbody'), rodape = el('p', { class: 'contagem', role: 'status' }), resto = el('div'), area = el('div');
    if (!op.itens.length) {
      var v = op.vazio;
      return el('div', { class: 'quadro estado' }, el('h2', {}, v.titulo), el('p', {}, v.texto), v.acao ? botao(v.acao.texto, v.acao.fn, 'principal') : null);
    }
    var indice = op.itens.map(function (i) {
      return semAcento(op.colunas.map(function (c) { var t = c.busca ? c.busca(i) : c.valor(i); return typeof t === 'object' && t ? t.textContent : t; }).join(' '));
    });
    function desenhar() {
      var partes = semAcento(termo).split(/\s+/).filter(Boolean);
      var achados = op.itens.filter(function (i, n) { return partes.every(function (p) { return indice[n].indexOf(p) >= 0; }); });
      corpo.replaceChildren.apply(corpo, achados.slice(0, limite).map(function (item) {
        return el('tr', {}, op.colunas.map(function (c, n) {
          var v = c.valor(item), branco = v === '' || v === null || v === undefined;
          return el('td', { 'data-rotulo': c.rotulo, class: (c.numero ? 'numero ' : '') + (c.curto ? 'curto ' : '') + (branco ? 'em-branco' : '') },
            n === 0 && op.aoAbrir ? el('button', { type: 'button', class: 'abrir', 'data-id': item.id, onclick: function () { op.aoAbrir(item); } }, v) : v);
        }));
      }));
      if (!achados.length) corpo.replaceChildren(el('tr', {}, el('td', { colspan: op.colunas.length, class: 'vago' }, 'Nada encontrado para "' + termo + '".')));
      rodape.textContent = achados.length + ' ' + op.nome[achados.length === 1 ? 0 : 1] + (achados.length > limite ? ', mostrando ' + limite : '');
      resto.replaceChildren.apply(resto, achados.length > limite ? [botao('Mostrar mais', function () { limite += LOTE; desenhar(); })] : []);
    }
    desenhar();
    if (op.buscar) area.append(el('div', { class: 'filtro' }, el('input', { type: 'search', class: 'entrada', placeholder: 'Buscar', 'aria-label': 'Buscar ' + op.nome[1], value: termo, oninput: function (ev) { termo = estado.termo = ev.target.value.trim(); limite = LOTE; desenhar(); } })));
    return por(area, [el('div', { class: 'quadro' }, el('table', {}, el('thead', {}, el('tr', {}, op.colunas.map(function (c) { return el('th', { scope: 'col', class: c.numero ? 'numero' : null }, c.rotulo); }))), corpo)), rodape, resto]);
  }

  function topo(titulo, texto, acao) {
    return el('div', { class: 'topo' }, el('div', {}, el('h1', {}, titulo), texto ? el('p', {}, texto) : null), acao || null);
  }

  /** Busca e desenha, com espera e erro recuperável. Resposta que chega depois da troca de tela é ignorada. */
  function carregar(area, buscar, desenhar) {
    var minha = area.dataset.visita;
    var lugar = el('div', {}, el('div', { class: 'quadro', role: 'status', 'aria-label': 'Carregando' }, el('div', { class: 'espera' }), el('div', { class: 'espera' }), el('div', { class: 'espera' })));
    area.append(lugar);
    function ir() {
      return Promise.resolve().then(buscar).then(function (r) { if (area.dataset.visita === minha) lugar.replaceChildren(desenhar(r)); }).catch(function (e) {
        if (!e.codigo) console.error(e);
        if (area.dataset.visita === minha) lugar.replaceChildren(el('div', { class: 'quadro estado' }, el('h2', {}, 'Não foi possível carregar'), el('p', {}, e.codigo ? e.message : 'Ocorreu um erro ao montar esta tela.'), botao('Tentar novamente', ir)));
      });
    }
    ir();
    return ir;
  }

  /**
   * Lista que se atualiza com a resposta da gravação, sem buscar tudo de novo no servidor.
   * op: { buscar() → Promise(itens), ordenar(a, b)?, lista: opções de lista() sem itens }
   * Devolve { trocar(item), retirar(id) }. A busca digitada é mantida.
   */
  function registros(area, op) {
    var itens = [], estado = {}, lugar = el('div');
    function desenhar(id) {
      if (op.ordenar) itens.sort(op.ordenar);
      lugar.replaceChildren(lista(Object.assign({}, op.lista, { itens: itens, estado: estado })));
      var linha = id && Array.prototype.find.call(lugar.querySelectorAll('.abrir'), function (b) { return b.dataset.id === id; });
      if (linha) linha.focus({ preventScroll: true });
    }
    carregar(area, op.buscar, function (r) { itens = r.slice(); desenhar(); return lugar; });
    return {
      trocar: function (item) { itens = itens.filter(function (x) { return x.id !== item.id; }).concat(item); desenhar(item.id); },
      retirar: function (id) { itens = itens.filter(function (x) { return x.id !== id; }); desenhar(); }
    };
  }

  /* ---------- Navegação ---------- */
  function permitidas() { return telas.filter(function (t) { return !t.perfis || usuario.perfil === 'ADMIN' || t.perfis.indexOf(usuario.perfil) >= 0; }); }
  function rotaAtual() { return location.hash.replace(/^#\/?/, '').split('?')[0]; }
  function ligacao(t) { return el('a', { href: '#/' + t.rota, 'data-rota': t.rota }, icone(t.icone), el('span', {}, t.titulo)); }
  var paginas = {}; // painel e, quando existe, o portal público
  function paginaAtual() { return document.documentElement.dataset.pagina || 'painel'; }
  function abrirPagina(nome) {
    document.documentElement.dataset.pagina = nome;
    history.replaceState(null, '', location.pathname + location.search);
    document.getElementById('app').replaceChildren();
    paginas[nome]();
  }
  function faixaDemo() {
    if (!CFG.enviar) return null;
    var outra = paginaAtual() === 'portal' ? 'painel' : 'portal';
    return el('div', { class: 'faixa-demo' }, 'Demonstração com dados fictícios. Tudo volta ao início ao recarregar a página. ',
      paginas[outra] ? el('button', { type: 'button', onclick: function () { abrirPagina(outra); } }, outra === 'painel' ? 'Ver o painel da equipe' : 'Ver como cliente') : null);
  }

  function montarEstrutura() {
    var ts = permitidas(), dia = ts.filter(function (t) { return !t.sistema; }), sis = ts.filter(function (t) { return t.sistema; });
    // Até 5 posições no celular: se não couber tudo, a última abre o restante.
    var naBarra = ts.length <= 5 ? ts : dia.slice(0, 4), resto = ts.filter(function (t) { return naBarra.indexOf(t) < 0; });
    var app = document.getElementById('app'); app.className = 'com-menu';
    app.replaceChildren(por(document.createDocumentFragment(), [faixaDemo(), el('div', { class: 'estrutura' },
      el('nav', { class: 'menu', 'aria-label': 'Menu principal' }, marca(), dia.map(ligacao), el('div', { class: 'separa' }, sis.map(ligacao))),
      el('main', { class: 'conteudo', id: 'conteudo', tabindex: '-1' }),
      el('nav', { class: 'barra', 'aria-label': 'Menu principal' }, naBarra.map(ligacao), resto.length ? el('button', { type: 'button', 'data-resto': resto.map(function (t) { return t.rota; }).join(' '), 'aria-haspopup': 'dialog', onclick: function () {
        var j = janela('Mais opções', el('nav', { class: 'mais', 'aria-label': 'Mais opções' }, resto.map(ligacao)));
        marcarAtual(); j.elemento.addEventListener('click', function (ev) { if (ev.target.closest('a')) j.fechar(); });
      } }, icone('mais'), el('span', {}, 'Mais')) : null))]));
  }
  function marcarAtual() {
    var r = rotaAtual();
    document.querySelectorAll('[data-rota]').forEach(function (a) { if (a.dataset.rota === r) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.querySelectorAll('[data-resto]').forEach(function (b) { if (b.dataset.resto.split(' ').indexOf(r) >= 0) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
  }
  function navegar(ev) {
    if (paginaAtual() !== 'painel' || !usuario) return;
    var ts = permitidas(), t = ts.find(function (x) { return x.rota === rotaAtual(); });
    if (!t) { history.replaceState(null, '', '#/' + ts[0].rota); t = ts[0]; }
    document.querySelectorAll('dialog[open]:not(.entrar)').forEach(function (d) { d.close(); });
    var area = document.getElementById('conteudo');
    area.dataset.visita = String(++visita); area.replaceChildren();
    document.title = t.titulo + ' | ' + MARCA.nome;
    marcarAtual(); scrollTo(0, 0);
    if (ev) area.focus({ preventScroll: true });
    t.mostrar(area);
  }

  /* ---------- Telas da Base ---------- */
  var nomePerfil = function (p) { return { ADMIN: 'Administrador', OPERADOR: 'Operador' }[p] || p.charAt(0) + p.slice(1).toLowerCase(); };
  function recarregar() { navegar(); }

  function telaUsuarios(area) {
    var opcoes = null, tabela;
    function abrir(u) {
      editar({ titulo: u ? 'Editar usuário' : 'Novo usuário', rota: 'usuarios.salvar', acao: 'Salvar usuário', feito: 'Usuário salvo.', valores: u || { ativo: true }, aoSalvar: function (r) { tabela.trocar(r); }, campos: [
        { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 },
        { nome: 'email', rotulo: 'E-mail', tipo: 'email', obrigatorio: true, ajuda: info.login.tipo === 'google' ? 'O mesmo e-mail da conta Google da pessoa.' : 'O mesmo e-mail cadastrado no login.' },
        { nome: 'perfil', rotulo: 'Perfil', obrigatorio: true, opcoes: opcoes.perfis.map(function (p) { return { valor: p, rotulo: nomePerfil(p) }; }) },
        { nome: 'ativo', rotulo: 'Pode entrar no sistema', tipo: 'booleano' }] });
    }
    area.append(topo('Usuários', 'Quem pode entrar no sistema e o que cada pessoa pode fazer.', botao('Novo usuário', function () { if (opcoes) abrir(); }, 'principal')));
    tabela = registros(area, {
      buscar: function () { return Promise.all([api('usuarios.listar'), api('sistema.opcoes')]).then(function (r) { opcoes = r[1]; return r[0]; }); },
      ordenar: function (a, b) { return a.id < b.id ? -1 : 1; },
      lista: { nome: ['usuário', 'usuários'], buscar: true, aoAbrir: abrir, vazio: { titulo: 'Nenhum usuário', texto: '' }, colunas: [
        { rotulo: 'Nome', valor: function (u) { return u.nome; } }, { rotulo: 'E-mail', valor: function (u) { return u.email; } },
        { rotulo: 'Perfil', valor: function (u) { return u.proprietario ? 'Administrador (conta principal)' : nomePerfil(u.perfil); } },
        { rotulo: 'Acesso', valor: function (u) { return el('span', { class: 'etiqueta ' + (u.ativo ? 'certo' : 'erro') }, u.ativo ? 'Liberado' : 'Bloqueado'); } }] }
    });
  }

  function telaConfiguracoes(area) {
    var gravar = gravador('config.salvar');
    area.append(topo('Configurações'));
    carregar(area, function () { return api('sistema.opcoes'); }, function (o) {
      var valores = {};
      var campos = o.configuracoes.map(function (c) {
        valores[c.chave] = c.valor;
        return { nome: c.chave, rotulo: c.rotulo, tipo: c.tipo === 'texto' && (!c.limite || c.limite > 200) ? 'area' : c.tipo, limite: c.limite, obrigatorio: c.obrigatoria || ['inteiro', 'numero', 'hora'].indexOf(c.tipo) >= 0,
          ajuda: c.ajuda || (c.min !== null && c.max !== null ? 'De ' + c.min + ' a ' + c.max + '.' : ''), opcoes: c.opcoes && c.opcoes.map(function (x) { return { valor: x, rotulo: x }; }) };
      });
      return el('div', { class: 'quadro painel' }, formulario(campos, { valores: valores, acao: 'Salvar configurações', enviar: function (d) { return gravar(d).then(function () { aviso('Configurações salvas.'); }); } }));
    });
  }

  var ACOES = { INCLUIR: 'Incluiu', ALTERAR: 'Alterou', EXCLUIR: 'Excluiu', RESTAURAR: 'Restaurou', BACKUP: 'Fez backup', RESTAURAR_BACKUP: 'Restaurou backup', INSTALAR: 'Instalou', ROTINA: 'Rotina automática', VINCULAR_LOGIN: 'Primeiro acesso' };
  function telaHistorico(area) {
    function mostrarValor(v) { return v === '' || v === null || v === undefined ? 'vazio' : v === true ? 'sim' : v === false ? 'não' : typeof v === 'object' ? JSON.stringify(v) : String(v); }
    function detalhe(a) {
      var d = a.detalhes || {}, linhas = d.antes || d.depois
        ? Object.keys(d.depois || {}).filter(function (k) { return d.antes || (d.depois[k] !== '' && d.depois[k] !== null); }).map(function (k) { return [k, (d.antes ? mostrarValor(d.antes[k]) + ' passou para ' : '') + mostrarValor(d.depois[k])]; })
        : Object.keys(d).map(function (k) { return [k, mostrarValor(d[k])]; });
      janela((ACOES[a.acao] || a.acao) + ' em ' + formato.dataHora(a.quando), [el('p', { class: 'vago' }, a.usuario),
        linhas.length ? el('dl', { class: 'fichas' }, linhas.map(function (l) { return [el('dt', {}, l[0]), el('dd', {}, l[1])]; })) : el('p', {}, 'Sem detalhes.')]);
    }
    area.append(topo('Histórico', 'As últimas 200 ações registradas, da mais recente para a mais antiga.'));
    carregar(area, function () { return api('auditoria.listar'); }, function (r) {
      return lista({ itens: r, nome: ['registro', 'registros'], buscar: true, aoAbrir: detalhe, vazio: { titulo: 'Nada registrado ainda', texto: 'As ações feitas no sistema aparecem aqui.' }, colunas: [
        { rotulo: 'Ação', valor: function (a) { return (ACOES[a.acao] || a.acao) + (a.resultado === 'ok' ? '' : ' (falhou)'); } }, { rotulo: 'Onde', valor: function (a) { return nomeTabela(a.entidade); } },
        { rotulo: 'Registro', valor: function (a) { return a.idRegistro; } }, { rotulo: 'Quem', valor: function (a) { return a.usuario; } }, { rotulo: 'Quando', curto: true, valor: function (a) { return formato.dataHora(a.quando); } }] });
    });
  }

  function telaBackups(area) {
    var fazer = gravador('backups.executar'), restaurar = gravador('backups.restaurar');
    var quando = function (b) { return new Date(b.criadoEm).toLocaleString('pt-BR', { timeZone: MARCA.fuso, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', ' às'); };
    var tipo = function (b) { return { DIARIO: 'Automático', MANUAL: 'Manual', SEGURANCA: 'Antes de restaurar' }[b.nome.split(' ')[0]] || b.nome; };
    function abrir(b) {
      var espera = janela('Backup de ' + quando(b), el('p', { role: 'status' }, 'Conferindo o conteúdo…'));
      gravador('backups.restaurar')({ id: b.id }).then(function (p) {
        espera.fechar();
        var j = janela('Backup de ' + quando(b), [el('p', {}, 'Restaurar troca os dados atuais pelos deste backup. O estado atual é salvo antes, e dá para voltar a ele.'),
          el('div', { class: 'quadro' }, el('table', {}, el('thead', {}, el('tr', {}, ['Dados', 'Agora', 'No backup'].map(function (t, n) { return el('th', { scope: 'col', class: n ? 'numero' : null }, t); }))),
            el('tbody', {}, p.tabelas.map(function (t) { return el('tr', {}, el('td', {}, nomeTabela(t.tabela)), el('td', { class: 'numero', 'data-rotulo': 'Agora' }, String(t.atual)), el('td', { class: 'numero', 'data-rotulo': 'No backup' }, String(t.backup))); })))),
          el('div', { class: 'acoes' }, botao('Cancelar', function () { j.fechar(); }), botao('Restaurar este backup', function (ev) {
            ocupar(ev.currentTarget, function () {
              return confirmar('Restaurar os dados?', 'Tudo o que foi feito depois de ' + quando(b) + ' sai do sistema. O estado atual fica guardado em um novo backup.', 'Restaurar', true).then(function (sim) {
                if (!sim) return;
                return restaurar({ id: b.id, confirmar: true }).then(function () { j.fechar(); aviso('Backup restaurado.'); recarregar(); }).catch(function (e) { aviso(e.message, true); });
              });
            });
          }, 'perigo'))]);
      }).catch(function (e) { espera.fechar(); aviso(e.message, true); });
    }
    area.append(topo('Backups', 'Uma cópia automática é feita todo dia, de madrugada. Os arquivos anexados não entram na cópia.', botao('Fazer backup agora', function (ev) {
      ocupar(ev.currentTarget, function () { return fazer({}).then(function (r) { aviso(r.aviso || 'Backup concluído.', !!r.aviso); recarregar(); }).catch(function (e) { aviso(e.message, true); }); });
    }, 'principal')));
    carregar(area, function () { return api('backups.listar'); }, function (r) {
      return lista({ itens: r, nome: ['backup', 'backups'], aoAbrir: abrir, vazio: { titulo: 'Nenhum backup ainda', texto: 'O primeiro é feito na próxima madrugada, ou agora pelo botão acima.' }, colunas: [
        { rotulo: 'Data', valor: quando }, { rotulo: 'Tipo', valor: tipo }, { rotulo: 'Tamanho', numero: true, valor: function (b) { return b.tamanho < 1048576 ? Math.max(1, Math.round(b.tamanho / 1024)) + ' KB' : (b.tamanho / 1048576).toFixed(1).replace('.', ',') + ' MB'; } }] });
    });
  }

  function telaConta(area) {
    var tema = 'auto'; try { tema = localStorage.getItem('khn.tema') || 'auto'; } catch (e) { /* sem armazenamento */ }
    var escolha = el('select', { class: 'entrada', id: 'tema', onchange: function (ev) {
      var v = ev.target.value; if (v === 'auto') document.documentElement.removeAttribute('data-tema'); else document.documentElement.setAttribute('data-tema', v);
      try { if (v === 'auto') localStorage.removeItem('khn.tema'); else localStorage.setItem('khn.tema', v); } catch (e) { /* vale só nesta visita */ }
    } }, [['auto', 'Igual ao do aparelho'], ['claro', 'Claro'], ['escuro', 'Escuro']].map(function (o) { return el('option', { value: o[0] }, o[1]); }));
    escolha.value = tema;
    area.append(topo('Minha conta'), el('div', { class: 'quadro painel pilha' },
      el('dl', { class: 'fichas' }, el('dt', {}, 'Nome'), el('dd', {}, usuario.nome), el('dt', {}, 'E-mail'), el('dd', {}, usuario.email), el('dt', {}, 'Perfil'), el('dd', {}, nomePerfil(usuario.perfil))),
      el('div', { class: 'campo' }, el('label', { for: 'tema' }, 'Aparência'), escolha),
      el('div', { class: 'acoes' }, el('span', { class: 'esquerda' }, linkPrivacidade()), botao('Sair', sessao.sair))));
  }

  function modulo(m) {
    Object.assign(TABELAS, m.tabelas); Object.assign(ACOES, m.acoes); // acoes: nome no histórico das ações próprias do módulo
    m.telas.forEach(function (t) {
      if (telas.some(function (x) { return x.rota === t.rota; })) throw new Error('Tela repetida: ' + t.rota);
      if (t.primeira) telas.unshift(t); else telas.push(t); // a primeira tela é a que abre depois do login
    });
  }

  function iniciar() {
    modulo({ nome: 'base', telas: [
      { rota: 'usuarios', titulo: 'Usuários', icone: 'chave', perfis: ['ADMIN'], sistema: true, mostrar: telaUsuarios },
      { rota: 'configuracoes', titulo: 'Configurações', icone: 'ajustes', perfis: ['ADMIN'], sistema: true, mostrar: telaConfiguracoes },
      { rota: 'historico', titulo: 'Histórico', icone: 'historico', perfis: ['ADMIN'], sistema: true, mostrar: telaHistorico },
      { rota: 'backups', titulo: 'Backups', icone: 'copia', perfis: ['ADMIN'], sistema: true, mostrar: telaBackups },
      { rota: 'conta', titulo: 'Minha conta', icone: 'pessoa', sistema: true, mostrar: telaConta }] });
    addEventListener('hashchange', navegar);
    document.querySelector('.pular').addEventListener('click', function (ev) { // sem mexer no endereço, que guarda a tela atual
      ev.preventDefault(); var c = document.getElementById('conteudo'); if (c) c.focus();
    });
    paginas.painel = partir;
    paginas[paginaAtual()]();
  }
  function partir() {
    var app = document.getElementById('app');
    app.className = '';
    enviar({ acao: 'publico.info' }).then(resultado).then(function (i) {
      info = i;
      return sessao.existe() ? null : sessao.entrar();
    }).then(function () { return api('sessao.obter'); }).then(function (u) {
      usuario = u; montarEstrutura(); navegar();
    }).catch(function (e) {
      if (!e.codigo) console.error(e);
      app.replaceChildren(el('div', { class: 'estado', style: 'padding-top:25vh' }, el('h1', {}, e.codigo === 'SEM_PERMISSAO' ? 'Acesso não liberado' : 'Não foi possível abrir o sistema'), el('p', {}, e.codigo ? e.message : 'Recarregue a página para tentar de novo.'),
        e.codigo === 'SEM_PERMISSAO' ? botao('Entrar com outra conta', sessao.sair, 'principal') : botao('Tentar novamente', function () { app.replaceChildren(el('p', { class: 'partida', role: 'status' }, 'Abrindo…')); partir(); }, 'principal')));
    });
  }
  var trechos = {};
  function parte(lugar, fn) { (trechos[lugar] = trechos[lugar] || []).push(fn); }
  function partes(lugar) { var a = Array.prototype.slice.call(arguments, 1); return (trechos[lugar] || []).map(function (fn) { return fn.apply(null, a); }).filter(Boolean); }
  document.addEventListener('DOMContentLoaded', iniciar);

  return { el: el, icone: icone, botao: botao, ocupar: ocupar, formato: formato, api: api, gravador: gravador, aviso: aviso, janela: janela, confirmar: confirmar,
    formulario: formulario, editar: editar, lista: lista, registros: registros, topo: topo, carregar: carregar, recarregar: recarregar, modulo: modulo, parte: parte, partes: partes, marca: marca, botaoIcone: botaoIcone, linkPrivacidade: linkPrivacidade, faixaDemo: faixaDemo,
    portal: function (abrir) { paginas.portal = abrir; }, paginaAtual: paginaAtual, usuario: function () { return usuario; }, info: function () { return info; } };
})();
