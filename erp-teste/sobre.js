/* sobre.js — KHN Base. O que é o sistema, o que está ligado e quanto da capacidade está em uso. */
(function () {
  'use strict';
  var K = KHN, el = K.el;
  function numero(v) { return v.toLocaleString('pt-BR'); }
  function tamanho(b) {
    if (b < 1024 * 1024) return numero(Math.ceil(b / 1024)) + ' KB';
    return b < 1073741824 ? (b / 1048576).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' MB' : (b / 1073741824).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' GB';
  }
  function quando(iso, comHora) { return new Date(/Z$|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + '-03:00').toLocaleString('pt-BR', Object.assign({ timeZone: window.MARCA.fuso, day: '2-digit', month: '2-digit', year: 'numeric' }, comHora ? { hour: '2-digit', minute: '2-digit' } : {})); }

  /** Barra de capacidade: o texto diz tudo; a barra só mostra. */
  function medidor(nome, usado, limite, formato, explica) {
    var p = Math.min(100, usado / limite * 100), nivel = p >= 95 ? 'cheio' : p >= 80 ? 'alto' : '', b = el('span', { class: 'preenchido' });
    b.style.width = Math.max(p, usado ? 0.75 : 0) + '%';
    return el('div', { class: 'medidor ' + nivel }, el('h3', {}, nome),
      el('p', { class: 'livre' }, el('strong', {}, formato(Math.max(0, limite - usado))), ' livres'),
      el('div', { class: 'trilho', 'aria-hidden': 'true' }, b),
      el('p', { class: 'ajuda' }, formato(usado) + ' em uso de ' + formato(limite) + ' (' + (p < 0.1 && usado ? 'menos de 0,1' : p.toLocaleString('pt-BR', { maximumFractionDigits: 1 })) + '%).', nivel ? el('strong', { class: 'nivel' }, nivel === 'cheio' ? ' Quase sem espaço.' : ' Atenção: passou de 80%.') : null, explica ? ' ' + explica : null));
  }
  function ficha(pares) { return el('dl', { class: 'fichas' }, pares.filter(function (p) { return p && p[1]; }).map(function (p) { return [el('dt', {}, p[0]), el('dd', {}, p[1])]; })); }
  function secao(titulo, conteudo) { return el('section', { class: 'pilha' }, el('h2', {}, titulo), conteudo); }

  function capacidade(u) {
    var medidores = [
      u.drive && (u.drive.limite ? medidor('Espaço no Google Drive', u.drive.usado, u.drive.limite, tamanho, 'Conta tudo o que há nesta conta Google, inclusive e-mails e fotos.') : el('div', { class: 'medidor' }, el('h3', {}, 'Espaço no Google Drive'), el('p', { class: 'livre' }, el('strong', {}, tamanho(u.drive.usado)), ' em uso'), el('p', { class: 'ajuda' }, 'O Google não informou limite para esta conta.'))),
      u.banco && medidor('Planilha de dados', u.banco.celulas, u.banco.limite, function (n) { return n < 1e6 ? numero(n) + ' células' : (n / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mi de células'; }, 'Conta também as linhas em branco. Uma planilha muito cheia fica lenta antes de chegar ao limite.')
    ].filter(Boolean);
    var nomes = u.banco ? Object.keys(u.banco.registros).filter(function (t) { return u.banco.registros[t]; }).sort(function (a, b) { return u.banco.registros[b] - u.banco.registros[a]; }) : [], total = nomes.reduce(function (s, t) { return s + u.banco.registros[t]; }, 0);
    return el('div', { class: 'pilha' },
      medidores.length ? el('div', { class: 'quadro painel medidores' }, medidores) : el('p', { class: 'recado alerta' }, 'O Google não respondeu sobre o espaço agora. Abra esta tela de novo daqui a pouco.'),
      el('dl', { class: 'numeros quadro painel' }, [
        u.banco && ['Registros gravados', numero(total)], u.arquivos && ['Arquivos anexados', numero(u.arquivos.quantidade), tamanho(u.arquivos.tamanho)], u.usuarios !== null && ['Usuários ativos', numero(u.usuarios)], u.emails !== null && ['E-mails que ainda pode enviar hoje', numero(u.emails)]
      ].filter(Boolean).map(function (n) { return el('div', {}, el('dt', {}, n[0]), el('dd', {}, n[1], n[2] ? el('small', {}, n[2]) : null)); })),
      nomes.length ? el('details', { class: 'quadro painel' }, el('summary', {}, 'Registros por área'), el('p', { class: 'ajuda' }, 'Inclui os excluídos, que ficam guardados para poder voltar.'), K.lista({ itens: nomes, nome: ['área', 'áreas'], colunas: [{ rotulo: 'Área', valor: function (t) { return K.nomeTabela(t); } }, { rotulo: 'Registros', numero: true, valor: function (t) { return numero(u.banco.registros[t]); } }] })) : null);
  }
  function situacao(u, ms) {
    var b = u.backups, velho = b && (!b.ultimo || Date.now() - Date.parse(b.ultimo) > 2 * 864e5);
    function linha(nome, bom, texto) { return el('li', {}, el('span', { class: 'etiqueta ' + (bom ? 'certo' : 'alerta') }, bom ? 'Em dia' : 'Verificar'), el('strong', {}, nome), el('span', { class: 'ajuda' }, texto)); }
    return el('ul', { class: 'quadro situacao' },
      b ? linha('Backup', !velho, b.ultimo ? 'Último em ' + quando(b.ultimo, true) + '. ' + (b.quantidade === 1 ? '1 guardado.' : b.quantidade + ' guardados.') : 'Nenhum feito ainda. O primeiro sai na próxima madrugada, ou agora em Backups.') : null,
      (u.rotinas || []).map(function (r) { return linha(r.nome + ' automático'.slice(0, r.nome === 'Backup' ? 11 : 0), r.ligada, r.ligada ? r.quando + '.' : 'A rotina não está agendada no Google. Fale com o suporte.'); }),
      linha('Resposta do servidor', ms < 5000, (ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' segundo' + (ms >= 2000 ? 's' : '') + ' nesta consulta.'));
  }

  K.sobre = function (area) {
    var adm = K.usuario().perfil === 'ADMIN', inicio = Date.now(), ms = 0, sup = window.MARCA.suporte || {};
    area.append(K.topo('Sobre'));
    K.carregar(area, function () { return K.api('sistema.sobre').then(function (r) { ms = Date.now() - inicio; return r; }); }, function (s) {
      var uso = el('div', { class: 'pilha-larga' }); uso.dataset.visita = area.dataset.visita;
      if (adm) K.carregar(uso, function () { return K.api('sistema.uso'); }, function (u) { return el('div', { class: 'pilha-larga' }, secao('Capacidade', capacidade(u)), secao('Funcionamento', situacao(u, ms))); });
      return el('div', { class: 'pilha-larga sobre' },
        el('div', { class: 'quadro painel' }, ficha([['Sistema', s.sistema], ['Versão', s.base + (s.atualizadoEm ? ', instalada em ' + quando(s.atualizadoEm) : '')], ['Ramo', s.ramo], ['Desenvolvido por', sup.nome || 'KHN Soluções'],
          ['Suporte', sup.whatsapp || sup.email ? [sup.whatsapp ? K.formato.telefone(sup.whatsapp) : null, sup.whatsapp && sup.email ? ', ' : null, sup.email || null] : null]])),
        adm ? uso : null,
        secao('Recursos ligados', el('div', { class: 'quadro painel' }, el('ul', { class: 'recursos' }, s.recursos.map(function (r) { return el('li', {}, el('strong', {}, K.termo(r.titulo)), el('p', { class: 'ajuda' }, r.descricao)); })), adm ? el('p', {}, el('a', { href: '#/recursos' }, s.recursos.length + ' de ' + s.instalados + ' recursos ligados. Ver todos')) : null)),
        secao('Especificações', el('div', { class: 'quadro painel' }, ficha([
          ['Onde ficam os dados', s.planilha ? 'Em uma planilha do Google, na conta da empresa. Os anexos ficam no Google Drive da mesma conta.' : 'No banco de dados contratado pela empresa.'],
          ['Entrada', s.login === 'google' ? 'Conta Google cadastrada em Usuários. O sistema não guarda senhas.' : 'E-mail e senha cadastrados em Usuários. O sistema não guarda senhas.'],
          ['Backup', 'Todo dia, de madrugada. Ficam guardados os últimos ' + s.backupManter + '. Os anexos não entram na cópia.'],
          ['Anexos', 'PDF, JPG e PNG, até ' + s.limiteArquivo / 1048576 + ' MB cada.'],
          ['Histórico', 'Cada gravação registra quem fez, o quê e quando.'],
          ['Aparelhos', 'Computador, tablet e celular, pelo navegador atualizado. Não precisa instalar.'],
          ['Internet', 'Necessária para usar o sistema.' + (s.recursos.some(function (r) { return /^(Checklist|Visitas)/.test(r.titulo); }) ? ' Checklists e visitas já abertos continuam sem ela e enviam depois.' : '')]
        ])))
      );
    });
  };
})();
