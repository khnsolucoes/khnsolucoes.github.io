/* clientes.js — tela do módulo de clientes. */
(function () {
  'use strict';
  var K = window.KHN;
  var CAMPOS = [
    { nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 },
    { nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'telefone', ajuda: 'Com DDD.' },
    { nome: 'email', rotulo: 'E-mail', tipo: 'email', limite: 200 },
    { nome: 'aceitaMensagens', rotulo: 'Autorizou receber mensagens', tipo: 'booleano' },
    { nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 }
  ];

  function abrir(tabela, c) {
    var excluir = K.gravador('clientes.excluir');
    K.editar({
      titulo: c ? c.nome : 'Novo cliente', campos: CAMPOS, valores: c, rota: 'clientes.salvar', acao: 'Salvar cliente', feito: 'Cliente salvo.', aoSalvar: tabela.trocar,
      extra: c && K.usuario().perfil === 'ADMIN' ? [{ texto: 'Excluir', classe: 'perigo', acao: function (fechar, botao) {
        K.confirmar('Excluir ' + c.nome + '?', 'O cadastro sai da lista. O histórico é mantido.', 'Excluir cliente', true).then(function (sim) {
          if (!sim) return;
          K.ocupar(botao, function () {
            return excluir({ id: c.id }).then(function () { fechar(); K.aviso('Cliente excluído.'); tabela.retirar(c.id); }).catch(function (e) { K.aviso(e.message, true); });
          });
        });
      } }] : []
    });
  }

  K.modulo({ nome: 'clientes', tabelas: { CLIENTES: 'Clientes' }, telas: [{ rota: 'clientes', titulo: 'Clientes', icone: 'pessoas', mostrar: function (area) {
    var novo = function () { abrir(tabela); };
    area.append(K.topo('Clientes', '', K.botao('Novo cliente', novo, 'principal')));
    var tabela = K.registros(area, {
      buscar: function () { return K.api('clientes.listar'); },
      ordenar: function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); },
      lista: {
        nome: ['cliente', 'clientes'], buscar: true, aoAbrir: function (c) { abrir(tabela, c); },
        vazio: { titulo: 'Nenhum cliente cadastrado', texto: 'Cadastre o primeiro para começar.', acao: { texto: 'Cadastrar cliente', fn: novo } },
        colunas: [
          { rotulo: 'Nome', valor: function (c) { return c.nome; } },
          { rotulo: 'WhatsApp', valor: function (c) { return c.whatsapp ? K.el('a', { href: 'https://wa.me/' + c.whatsapp, target: '_blank', rel: 'noopener' }, K.formato.telefone(c.whatsapp)) : ''; }, busca: function (c) { return c.whatsapp + ' ' + K.formato.telefone(c.whatsapp); } },
          { rotulo: 'E-mail', valor: function (c) { return c.email; } }
        ]
      }
    });
  } }] });
})();
