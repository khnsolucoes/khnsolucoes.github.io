/* clientes.js — cadastro de clientes; no modo completo, também fornecedores, documento, endereço e contatos. */
(function () {
  'use strict';
  var K = window.KHN, el = K.el;
  var PAPEIS = [{ valor: 'CLIENTE', rotulo: 'Cliente' }, { valor: 'FORNECEDOR', rotulo: 'Fornecedor' }];
  var UFS = 'AC AL AM AP BA CE DF ES GO MA MG MS MT PA PB PE PI PR RJ RN RO RR RS SC SE SP TO'.split(' ').map(function (u) { return { valor: u, rotulo: u }; });
  function completo() { return K.ajuste('clientes.completo'); }
  function documento(v) {
    if ((v || '').length === 11) return v.replace(/^(.{3})(.{3})(.{3})(.{2})$/, '$1.$2.$3-$4');
    return (v || '').length === 14 ? v.replace(/^(.{2})(.{3})(.{3})(.{4})(.{2})$/, '$1.$2.$3/$4-$5') : v || '';
  }

  /** Campos do endereço, com busca pelo CEP. Usados também pela equipe. */
  function endereco() {
    return [
      { nome: 'cep', rotulo: 'CEP', meia: true, limite: 9, aoMudar: function (v, f) {
        if (v.replace(/\D/g, '').length !== 8) return;
        K.api('clientes.cep', { cep: v }).then(function (r) { ['logradouro', 'bairro', 'cidade', 'uf'].forEach(function (k) { if (r[k]) f.por(k, r[k]); }); f.erro('cep', ''); f.campo('numero').focus(); }).catch(function (e) { f.erro('cep', e.message.replace(/^CEP: /, '')); });
      } },
      { nome: 'uf', rotulo: 'UF', meia: true, opcoes: UFS }, { nome: 'logradouro', rotulo: 'Rua', limite: 160 }, { nome: 'numero', rotulo: 'Número', meia: true, limite: 20 }, { nome: 'complemento', rotulo: 'Complemento', meia: true, limite: 80 },
      { nome: 'bairro', rotulo: 'Bairro', meia: true, limite: 80 }, { nome: 'cidade', rotulo: 'Cidade', meia: true, limite: 80 }];
  }

  function campos() {
    var c = [{ nome: 'nome', rotulo: 'Nome', obrigatorio: true, limite: 120 }];
    if (completo()) c.push({ nome: 'papeis', rotulo: 'Esta pessoa ou empresa é', tipo: 'marcas', opcoes: PAPEIS }, { nome: 'documento', rotulo: 'CPF ou CNPJ', limite: 20, ajuda: 'Com um CNPJ, o sistema busca a razão social e o endereço.', aoMudar: buscarCnpj }, { nome: 'razaoSocial', rotulo: 'Razão social', limite: 160, quando: function (d) { return d.documento.replace(/[^0-9A-Za-z]/g, '').length > 11; } },
      { nome: 'inscricaoEstadual', rotulo: 'Inscrição estadual', limite: 30, quando: function (d) { return d.documento.replace(/[^0-9A-Za-z]/g, '').length > 11; } });
    c.push({ nome: 'whatsapp', rotulo: 'WhatsApp', tipo: 'telefone', ajuda: 'Com DDD.', meia: completo() }, { nome: 'email', rotulo: 'E-mail', tipo: 'email', limite: 200, meia: completo() }, { nome: 'aceitaMensagens', rotulo: 'Autorizou receber mensagens', tipo: 'booleano' });
    if (completo()) c = c.concat([{ tipo: 'titulo', rotulo: 'Endereço' }], endereco(), [{ tipo: 'titulo', rotulo: 'Mais informações' },
      { nome: 'contatos', rotulo: 'Outros contatos', tipo: 'linhas', acrescentar: 'Adicionar contato', colunas: [{ nome: 'nome', rotulo: 'Nome' }, { nome: 'funcao', rotulo: 'Função' }, { nome: 'telefone', rotulo: 'Telefone' }] }]);
    return c.concat({ nome: 'observacoes', rotulo: 'Observações', tipo: 'area', limite: 1000 });
  }

  /** Só completa o que está vazio. */
  function buscarCnpj(v, f) {
    if (v.replace(/[^0-9A-Za-z]/g, '').length !== 14) return;
    K.api('clientes.cnpj', { cnpj: v }).then(function (r) {
      var d = f.ler();
      ['nome', 'razaoSocial', 'email', 'cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'uf'].forEach(function (k) { if (!d[k] && r[k]) f.por(k, r[k]); });
      if (!d.whatsapp && /^55\d{2}9/.test(r.telefone)) f.por('whatsapp', K.formato.telefone(r.telefone));
      f.erro('documento', r.situacao && !/ATIVA/i.test(r.situacao) ? 'Situação na Receita: ' + r.situacao.toLowerCase() + '.' : '');
    }).catch(function (e) { f.erro('documento', e.message.replace(/^CNPJ: /, '')); });
  }

  function abrir(tabela, c) {
    var excluir = K.gravador('clientes.excluir'), valores = c ? Object.assign({}, c, { documento: documento(c.documento), contatos: (c.contatos || []).map(function (x) { return Object.assign({}, x, { telefone: K.formato.telefone(x.telefone) }); }) }) : { papeis: ['CLIENTE'] };
    K.editar({
      titulo: c ? c.nome : 'Novo cadastro', campos: campos(), valores: valores, rota: 'clientes.salvar', acao: completo() ? 'Salvar cadastro' : 'Salvar cliente', feito: completo() ? 'Cadastro salvo.' : 'Cliente salvo.', aoSalvar: tabela.trocar,
      extra: c && K.pode('clientes', 'TUDO') ? [{ texto: 'Excluir', classe: 'perigo', acao: function (fechar, botao) {
        K.confirmar('Excluir ' + c.nome + '?', 'O cadastro sai da lista. O histórico é mantido.', completo() ? 'Excluir cadastro' : 'Excluir cliente', true).then(function (sim) {
          if (!sim) return;
          K.ocupar(botao, function () {
            return excluir({ id: c.id }).then(function () { fechar(); K.aviso(completo() ? 'Cadastro excluído.' : 'Cliente excluído.'); tabela.retirar(c.id); }).catch(function (e) { K.aviso(e.message, true); });
          });
        });
      } }] : []
    });
  }

  function tela(area) {
    var novo = function () { abrir(tabela); };
    area.append(K.topo(K.termo('Clientes'), completo() ? 'Clientes e fornecedores em um cadastro só.' : '', K.pode('clientes', 'EDITAR') ? K.botao(completo() ? 'Novo cadastro' : 'Novo cliente', novo, 'principal') : null));
    var colunas = [
      { rotulo: 'Nome', valor: function (c) { return c.nome; }, busca: function (c) { return c.nome + ' ' + c.razaoSocial; } },
      { rotulo: 'WhatsApp', valor: function (c) { return c.whatsapp ? el('a', { href: K.whatsapp(c.whatsapp), target: '_blank', rel: 'noopener' }, K.formato.telefone(c.whatsapp)) : ''; }, busca: function (c) { return c.whatsapp + ' ' + K.formato.telefone(c.whatsapp); } }];
    if (completo()) colunas.push({ rotulo: 'CPF ou CNPJ', curto: true, valor: function (c) { return documento(c.documento); }, busca: function (c) { return c.documento + ' ' + documento(c.documento); } }, { rotulo: 'Cidade', valor: function (c) { return c.cidade; } },
      { rotulo: 'Papel', valor: function (c) { return c.papeis.map(function (p) { return { CLIENTE: 'Cliente', FORNECEDOR: 'Fornecedor', EQUIPE: 'Equipe' }[p]; }).join(', '); } });
    else colunas.push({ rotulo: 'E-mail', valor: function (c) { return c.email; } });
    var tabela = K.registros(area, {
      buscar: function () { return K.api('clientes.listar'); },
      ordenar: function (a, b) { return a.nome.localeCompare(b.nome, 'pt-BR'); },
      lista: {
        nome: completo() ? ['cadastro', 'cadastros'] : ['cliente', 'clientes'], buscar: true, aoAbrir: K.pode('clientes', 'EDITAR') ? function (c) { abrir(tabela, c); } : null,
        vazio: { titulo: completo() ? 'Nenhum cadastro' : 'Nenhum cliente cadastrado', texto: 'Cadastre o primeiro para começar.', acao: { texto: completo() ? 'Novo cadastro' : 'Cadastrar cliente', fn: novo } }, colunas: colunas }
    });
  }
  K.cadastro = { endereco: endereco, documento: documento };
  K.modulo({ nome: 'clientes', tabelas: { CLIENTES: 'Clientes' }, telas: [{ rota: 'clientes', grupo: 'Cadastros', titulo: 'Clientes', icone: 'pessoas', mostrar: tela }] });
})();
