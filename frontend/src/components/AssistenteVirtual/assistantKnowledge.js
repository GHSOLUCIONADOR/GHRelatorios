/**
 * Base de Conhecimento, Catálogo de Instruções Guiadas e Motor de IA Interna
 * do GHRelatórios.
 *
 * A IA funciona 100% localmente, aprende com o contexto atual da tela (DOM/rotas),
 * respeita as permissões do usuário e responde de forma humanizada e simples.
 */

export const GUIDED_TOURS = [
  {
    id: 'boas-vindas',
    category: 'Geral',
    title: 'Boas-vindas ao GHRelatórios',
    description: 'Conheça os principais recursos do sistema, o menu lateral e como pedir ajuda sempre que precisar.',
    requiredPermission: null,
    isWelcome: true,
    steps: [
      {
        title: 'Menu Lateral de Navegação',
        route: '/',
        selector: '[data-tour="sidebar-nav"]',
        actionText: 'Explore as opções no menu azul à esquerda para alternar entre as áreas do sistema.',
        explanationText: 'Aqui ficam todas as telas que o seu perfil tem permissão para acessar, como Impressão Operacional, Modelos, Cadastros e Monitoramento.'
      },
      {
        title: 'Área Principal de Trabalho',
        route: '/',
        selector: '[data-tour="main-content"]',
        actionText: 'É nesta área central que você preenche dados, visualiza modelos e gera suas etiquetas ou relatórios.',
        explanationText: 'Sempre que você clicar em um item do menu lateral, o conteúdo correspondente será exibido aqui de forma rápida.'
      },
      {
        title: 'Seu Perfil e Saída Segura',
        route: '/',
        selector: '[data-tour="user-profile"]',
        actionText: 'Confira seu nome e perfil de acesso no rodapé do menu. Para encerrar a sessão, clique em "Sair da Conta".',
        explanationText: 'Seu perfil define quais telas e categorias de modelos você pode visualizar no sistema.'
      },
      {
        title: 'Sua Assistente Virtual',
        route: '/',
        selector: '[data-tour="assistant-fab"]',
        actionText: 'Clique neste botão azul com estrelinhas sempre que tiver alguma dúvida ou quiser refazer um guia.',
        explanationText: 'Eu estou sempre por aqui! Posso responder perguntas em linguagem simples e iniciar instruções guiadas passo a passo na tela.'
      }
    ]
  },
  {
    id: 'impressao-operacional',
    category: 'Operação',
    title: 'Como Gerar e Imprimir Etiquetas ou Relatórios',
    description: 'Aprenda a escolher um modelo, preencher os parâmetros e gerar o documento para impressão.',
    requiredPermission: 'print',
    steps: [
      {
        title: 'Acessar Impressão Operacional',
        route: '/',
        selector: '[data-tour="nav-print"]',
        actionText: 'No menu lateral, clique em "Impressão Operacional".',
        explanationText: 'Esta é a tela usada no dia a dia para emitir etiquetas Zebra e relatórios em PDF rapidamente.'
      },
      {
        title: 'Selecionar Categoria e Modelo',
        route: '/',
        selector: '[data-tour="main-content"]',
        actionText: 'Escolha primeiro a categoria desejada (opcional) e depois selecione o modelo de etiqueta ou relatório na lista.',
        explanationText: 'Os modelos são organizados por categoria para facilitar a busca e mostrar apenas o que faz parte da sua rotina.'
      },
      {
        title: 'Preencher Dados e Gerar',
        route: '/',
        selector: '[data-tour="main-content"]',
        actionText: 'Preencha os campos solicitados (como número do pedido, lote ou código) e clique no botão para gerar ou imprimir.',
        explanationText: 'O sistema busca automaticamente os dados no ERP quando configurado e monta o documento pronto para impressão.'
      }
    ]
  },
  {
    id: 'dashboard-templates',
    category: 'Modelos',
    title: 'Gerenciar Modelos no Dashboard',
    description: 'Veja como listar, editar, clonar ou excluir modelos de etiquetas e relatórios existentes.',
    requiredPermission: 'admin',
    steps: [
      {
        title: 'Abrir Dashboard de Templates',
        route: '/admin',
        selector: '[data-tour="nav-admin"]',
        actionText: 'No menu lateral, na seção Administração, clique em "Dashboard de Templates".',
        explanationText: 'Aqui você enxerga todos os modelos cadastrados no sistema em formato de cartões.'
      },
      {
        title: 'Editar, Clonar ou Excluir',
        route: '/admin',
        selector: '[data-tour="main-content"]',
        actionText: 'Em cada cartão de modelo, use os botões de ação para editar o layout, criar uma cópia (clonar) ou remover.',
        explanationText: 'Clonar um modelo é ótimo quando você quer criar uma versão parecida sem precisar começar do zero.'
      }
    ]
  },
  {
    id: 'novo-modelo',
    category: 'Modelos',
    title: 'Criar um Novo Modelo no Editor',
    description: 'Entenda como montar um novo layout de etiqueta ou relatório usando o editor visual.',
    requiredPermission: 'editor',
    steps: [
      {
        title: 'Acessar Novo Modelo',
        route: '/editor',
        selector: '[data-tour="nav-editor"]',
        actionText: 'No menu lateral, clique em "Novo Modelo".',
        explanationText: 'O Editor Visual permite desenhar etiquetas e relatórios arrastando textos, códigos de barras, QR Codes e imagens.'
      },
      {
        title: 'Configurar Campos e Salvar',
        route: '/editor',
        selector: '[data-tour="main-content"]',
        actionText: 'Defina o nome, categoria, tamanho da página, monte os elementos no canvas e clique em Salvar.',
        explanationText: 'Assim que salvo, o modelo já fica disponível na tela de Impressão Operacional para os usuários autorizados.'
      }
    ]
  },
  {
    id: 'conexoes-erp',
    category: 'Integrações',
    title: 'Configurar Conexões com o ERP',
    description: 'Saiba onde cadastrar e testar conexões com bancos de dados externos.',
    requiredPermission: 'conexoes',
    steps: [
      {
        title: 'Acessar Conexões ERP',
        route: '/conexoes',
        selector: '[data-tour="nav-conexoes"]',
        actionText: 'No menu lateral, clique em "Conexões ERP".',
        explanationText: 'As conexões permitem que os modelos consultem dados em tempo real diretamente do banco de dados da empresa.'
      },
      {
        title: 'Gerenciar Credenciais',
        route: '/conexoes',
        selector: '[data-tour="main-content"]',
        actionText: 'Cadastre servidor, banco e credenciais ou teste uma conexão já existente nesta tela.',
        explanationText: 'Manter a conexão testada garante que as etiquetas sejam preenchidas automaticamente sem erros.'
      }
    ]
  },
  {
    id: 'categorias',
    category: 'Cadastros',
    title: 'Organizar Categorias de Modelos',
    description: 'Crie categorias para agrupar etiquetas e relatórios por setor ou processo.',
    requiredPermission: 'categorias',
    steps: [
      {
        title: 'Acessar Categorias',
        route: '/categorias',
        selector: '[data-tour="nav-categorias"]',
        actionText: 'No menu lateral, clique em "Categorias".',
        explanationText: 'As categorias ajudam a separar os modelos (ex: Expedição, Recebimento, Qualidade) e controlar quem pode vê-los.'
      },
      {
        title: 'Cadastrar ou Editar Categorias',
        route: '/categorias',
        selector: '[data-tour="main-content"]',
        actionText: 'Use o formulário na tela para criar novas categorias ou atualizar as existentes.',
        explanationText: 'Depois de criar uma categoria, você pode vinculá-la aos modelos e aos perfis de acesso.'
      }
    ]
  },
  {
    id: 'perfis-acesso',
    category: 'Segurança',
    title: 'Configurar Perfis de Acesso',
    description: 'Defina quais telas e categorias cada grupo de usuários pode visualizar.',
    requiredPermission: 'perfis',
    steps: [
      {
        title: 'Acessar Perfis de Acesso',
        route: '/perfis',
        selector: '[data-tour="nav-perfis"]',
        actionText: 'No menu lateral, clique em "Perfis de Acesso".',
        explanationText: 'Os perfis controlam a segurança do sistema, liberando apenas as telas necessárias para cada função.'
      },
      {
        title: 'Definir Permissões',
        route: '/perfis',
        selector: '[data-tour="main-content"]',
        actionText: 'Crie um perfil ou edite um existente marcando as telas e categorias permitidas e salve.',
        explanationText: 'Assim, operadores veem apenas a tela de impressão enquanto administradores gerenciam todo o sistema.'
      }
    ]
  },
  {
    id: 'usuarios',
    category: 'Segurança',
    title: 'Cadastrar e Gerenciar Usuários',
    description: 'Aprenda a convidar novos colaboradores e definir o perfil de cada um.',
    requiredPermission: 'usuarios',
    steps: [
      {
        title: 'Acessar Usuários',
        route: '/usuarios',
        selector: '[data-tour="nav-usuarios"]',
        actionText: 'No menu lateral, clique em "Usuários".',
        explanationText: 'Apenas e-mails cadastrados nesta lista conseguem entrar no sistema com a conta Google.'
      },
      {
        title: 'Adicionar ou Alterar Perfil',
        route: '/usuarios',
        selector: '[data-tour="main-content"]',
        actionText: 'Informe o e-mail corporativo do colaborador, selecione o perfil de acesso e salve.',
        explanationText: 'Se um usuário tentar entrar sem estar cadastrado aqui, o acesso é bloqueado automaticamente por segurança.'
      }
    ]
  },
  {
    id: 'identidade-visual',
    category: 'Personalização',
    title: 'Personalizar Identidade Visual',
    description: 'Altere o logotipo e o nome exibido no cabeçalho e menu do aplicativo.',
    requiredPermission: 'branding',
    steps: [
      {
        title: 'Acessar Identidade Visual',
        route: '/identidade',
        selector: '[data-tour="nav-branding"]',
        actionText: 'No menu lateral, clique em "Identidade Visual".',
        explanationText: 'Aqui você personaliza a marca exibida no sistema para deixá-lo com a cara da empresa.'
      },
      {
        title: 'Atualizar Logo e Nome',
        route: '/identidade',
        selector: '[data-tour="main-content"]',
        actionText: 'Faça upload ou informe a URL do logo, ajuste o nome do app e clique em salvar.',
        explanationText: 'As alterações são aplicadas imediatamente no menu lateral e na tela de login.'
      }
    ]
  },
  {
    id: 'chamados-ti',
    category: 'Suporte & TI',
    title: 'Abrir e Acompanhar Chamados de TI',
    description: 'Veja como registrar problemas técnicos ou solicitações para a equipe de TI.',
    requiredPermission: 'chamados',
    steps: [
      {
        title: 'Acessar Chamados e TI',
        route: '/chamados',
        selector: '[data-tour="nav-chamados"]',
        actionText: 'No menu lateral, em Monitoramento & TI, clique em "Chamados e TI".',
        explanationText: 'Este é o canal oficial para reportar erros, pedir novos modelos ou solicitar suporte técnico.'
      },
      {
        title: 'Registrar ou Consultar Chamados',
        route: '/chamados',
        selector: '[data-tour="main-content"]',
        actionText: 'Visualize os chamados abertos, filtre por status ou registre uma nova solicitação.',
        explanationText: 'Você pode acompanhar todo o andamento até a resolução pela equipe de TI.'
      }
    ]
  },
  {
    id: 'auditoria',
    category: 'Monitoramento',
    title: 'Consultar Auditoria e Indicadores',
    description: 'Acompanhe histórico de logins, impressões e ações realizadas no sistema.',
    requiredPermission: 'auditoria',
    steps: [
      {
        title: 'Acessar Auditoria & Indicadores',
        route: '/auditoria',
        selector: '[data-tour="nav-auditoria"]',
        actionText: 'No menu lateral, clique em "Auditoria & Indicadores".',
        explanationText: 'Aqui ficam registrados os logs de uso do sistema para rastreabilidade e indicadores de operação.'
      },
      {
        title: 'Analisar Registros',
        route: '/auditoria',
        selector: '[data-tour="main-content"]',
        actionText: 'Use os filtros de data, usuário ou processo para localizar rapidamente qualquer evento.',
        explanationText: 'Ideal para verificar quem imprimiu determinado documento ou acompanhou alterações de modelos.'
      }
    ]
  },
  {
    id: 'config-emails',
    category: 'Integrações',
    title: 'Configurar E-mails e Alertas',
    description: 'Configure remetentes e destinatários para notificações automáticas do sistema.',
    requiredPermission: 'emails',
    steps: [
      {
        title: 'Acessar Configuração E-mails',
        route: '/emails',
        selector: '[data-tour="nav-emails"]',
        actionText: 'No menu lateral, clique em "Configuração E-mails".',
        explanationText: 'Esta área controla como o sistema envia alertas automáticos por e-mail.'
      },
      {
        title: 'Ajustar Configurações',
        route: '/emails',
        selector: '[data-tour="main-content"]',
        actionText: 'Revise os endereços cadastrados, faça ajustes necessários e salve as alterações.',
        explanationText: 'Com os e-mails configurados corretamente, a equipe recebe avisos importantes sem atrasos.'
      }
    ]
  }
];

export const QUICK_SUGGESTIONS = [
  { text: 'Em que o GHRelatórios pode me ajudar?', permission: null },
  { text: 'Como faço para imprimir uma etiqueta ou relatório?', permission: 'print' },
  { text: 'Como criar ou editar um modelo?', permission: 'editor' },
  { text: 'Como clonar um modelo existente?', permission: 'admin' },
  { text: 'Como cadastrar um novo usuário?', permission: 'usuarios' },
  { text: 'Como abrir um chamado de TI?', permission: 'chamados' },
  { text: 'Quero refazer a instrução guiada de boas-vindas', permission: null }
];

const KNOWLEDGE_BASE = [
  {
    id: 'sobre-app',
    keywords: ['o que e', 'ajudar', 'serve', 'funciona', 'ghrelatorios', 'sistema', 'aplicativo', 'app', 'comecar', 'inicio'],
    tourId: 'boas-vindas',
    answer: () =>
      'O **GHRelatórios** é o sistema corporativo para **gerar e imprimir etiquetas e relatórios** de forma rápida e padronizada.\n\n' +
      'Com ele você pode:\n' +
      '• **Imprimir etiquetas e relatórios** na tela de *Impressão Operacional*;\n' +
      '• **Criar e editar modelos** visuais (para quem tem permissão de administração);\n' +
      '• **Consultar dados automaticamente** integrados ao ERP;\n' +
      '• **Acompanhar chamados e auditoria** com segurança.\n\n' +
      'Se quiser, posso fazer um passeio guiado pela tela com você agora mesmo!'
  },
  {
    id: 'impressao',
    keywords: ['imprimir', 'impressao', 'etiqueta', 'relatorio', 'pdf', 'gerar', 'documento', 'zebra', 'operacional', 'parametro', 'campo'],
    tourId: 'impressao-operacional',
    answer: () =>
      'Para imprimir uma etiqueta ou relatório é bem simples:\n\n' +
      '1. Acesse **Impressão Operacional** no menu lateral esquerdo;\n' +
      '2. Se quiser, filtre por uma **Categoria** para achar mais rápido;\n' +
      '3. Escolha o **Modelo** desejado na lista;\n' +
      '4. Preencha os campos pedidos (como pedido, lote ou código) e clique no botão de **Gerar / Imprimir**.\n\n' +
      'Se algum campo precisar de preenchimento manual, o sistema abrirá uma janelinha pedindo essa informação antes de gerar o documento.'
  },
  {
    id: 'dashboard-modelos',
    keywords: ['dashboard', 'template', 'templates', 'clonar', 'copiar', 'copia', 'excluir', 'apagar', 'deletar', 'gerenciar modelo', 'editar modelo'],
    tourId: 'dashboard-templates',
    answer: () =>
      'No **Dashboard de Templates** você gerencia todos os modelos do sistema:\n\n' +
      '• **Editar:** abre o modelo no editor visual para ajustar textos, posições ou campos;\n' +
      '• **Clonar:** cria uma cópia pronta do modelo para você modificar sem perder o original;\n' +
      '• **Excluir:** remove um modelo que não é mais utilizado.\n\n' +
      'Basta clicar em **Dashboard de Templates** no menu lateral (seção Administração).'
  },
  {
    id: 'novo-modelo',
    keywords: ['criar modelo', 'novo modelo', 'editor', 'layout', 'desenhar', 'codigo de barras', 'qrcode', 'canvas'],
    tourId: 'novo-modelo',
    answer: () =>
      'Para criar um novo modelo de etiqueta ou relatório:\n\n' +
      '1. Clique em **Novo Modelo** no menu lateral;\n' +
      '2. Dê um nome ao modelo, escolha a categoria e o tamanho da página/etiqueta;\n' +
      '3. Adicione textos, campos dinâmicos, códigos de barras ou imagens no editor;\n' +
      '4. Clique em **Salvar**.\n\n' +
      'Depois de salvo, ele já aparece automaticamente na tela de *Impressão Operacional*.'
  },
  {
    id: 'conexoes',
    keywords: ['conexao', 'conexoes', 'erp', 'banco', 'sql', 'dados', 'integracao', 'servidor'],
    tourId: 'conexoes-erp',
    answer: () =>
      'A tela **Conexões ERP** serve para conectar o GHRelatórios ao banco de dados da empresa.\n\n' +
      'Assim, quando alguém digita um número de pedido ou nota na impressão, o sistema busca todas as informações automaticamente sem precisar digitar tudo na mão.'
  },
  {
    id: 'categorias',
    keywords: ['categoria', 'categorias', 'agrupar', 'organizar', 'pasta', 'setor'],
    tourId: 'categorias',
    answer: () =>
      'As **Categorias** funcionam como pastas para organizar os modelos por setor ou tipo de processo (por exemplo: *Expedição*, *Recebimento*, *Qualidade*).\n\n' +
      'Além de facilitar a busca, elas também servem para definir quais modelos cada perfil de usuário pode visualizar.'
  },
  {
    id: 'perfis',
    keywords: ['perfil', 'perfis', 'permissao', 'permissoes', 'acesso', 'rbac', 'liberar tela', 'bloquear'],
    tourId: 'perfis-acesso',
    answer: () =>
      'Em **Perfis de Acesso** você define o que cada grupo de colaboradores pode fazer no sistema.\n\n' +
      'Você marca exatamente quais **telas** e quais **categorias de modelos** aquele perfil pode enxergar. Depois, basta vincular esse perfil aos usuários na tela de *Usuários*.'
  },
  {
    id: 'usuarios',
    keywords: ['usuario', 'usuarios', 'colaborador', 'convidar', 'cadastrar pessoa', 'login', 'entrar', 'acesso negado', 'google', 'senha'],
    tourId: 'usuarios',
    answer: () =>
      'O acesso ao GHRelatórios é feito com a **conta Google corporativa** (não precisa criar uma senha separada).\n\n' +
      'Para liberar uma nova pessoa:\n' +
      '1. Acesse **Usuários** no menu lateral;\n' +
      '2. Cadastre o e-mail corporativo da pessoa;\n' +
      '3. Escolha o **Perfil de Acesso** adequado e salve.\n\n' +
      'Se alguém vir a mensagem de *Acesso negado*, significa que o e-mail ainda não foi cadastrado nessa tela.'
  },
  {
    id: 'identidade',
    keywords: ['logo', 'logotipo', 'identidade', 'visual', 'cor', 'marca', 'aparencia', 'nome do app'],
    tourId: 'identidade-visual',
    answer: () =>
      'Na tela **Identidade Visual** você pode personalizar o logotipo e o nome exibido no menu lateral e na tela de login do aplicativo.\n\n' +
      'Assim que você salva, a mudança já aparece para todos.'
  },
  {
    id: 'chamados',
    keywords: ['chamado', 'chamados', 'ti', 'suporte', 'erro', 'bug', 'problema', 'nao funciona', 'travou', 'ajuda tecnica'],
    tourId: 'chamados-ti',
    answer: () =>
      'Se você encontrou algum erro, precisa de um novo modelo ou quer ajuda da equipe técnica, use a tela **Chamados e TI** no menu lateral.\n\n' +
      'Lá você registra sua solicitação com os detalhes e acompanha o andamento até ser resolvido.'
  },
  {
    id: 'auditoria',
    keywords: ['auditoria', 'log', 'logs', 'historico', 'indicador', 'indicadores', 'quem imprimiu', 'monitoramento'],
    tourId: 'auditoria',
    answer: () =>
      'Em **Auditoria & Indicadores** você acompanha tudo o que aconteceu no sistema: logins, logouts, impressões e alterações.\n\n' +
      'É muito útil para conferir histórico de uso e indicadores da operação.'
  },
  {
    id: 'emails',
    keywords: ['email', 'emails', 'e-mail', 'alerta', 'notificacao', 'smtp', 'disparar'],
    tourId: 'config-emails',
    answer: () =>
      'Na tela **Configuração E-mails** você gerencia os endereços e regras de envio de notificações automáticas do sistema.'
  },
  {
    id: 'instalar-pwa',
    keywords: ['instalar', 'pwa', 'atalho', 'celular', 'area de trabalho', 'aplicativo no computador'],
    tourId: null,
    answer: () =>
      'Você pode instalar o **GHRelatórios** como um aplicativo no seu computador ou celular!\n\n' +
      'Quando disponível, aparece um botão de **Instalar App** no rodapé do menu lateral esquerdo (ou no ícone de instalação na barra de endereço do navegador). Assim você abre o sistema direto da área de trabalho.'
  }
];

const SYNONYMS = {
  etiquetas: 'etiqueta',
  relatorios: 'relatorio',
  modelos: 'modelo',
  usuarios: 'usuario',
  chamados: 'chamado',
  perfis: 'perfil',
  categorias: 'categoria',
  conexoes: 'conexao',
  emails: 'email',
  imprimir: 'impressao',
  imprimo: 'impressao',
  copiar: 'clonar',
  duplicar: 'clonar',
  apagar: 'excluir',
  remover: 'excluir',
  deletar: 'excluir',
  tutorial: 'guia',
  tutoriais: 'guia',
  passo: 'guia',
  ensina: 'guia',
  ensinar: 'guia',
  refazer: 'guia',
  rever: 'guia',
  apresentacao: 'boas-vindas'
};

function normalizeText(str = '') {
  return str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(str = '') {
  const norm = normalizeText(str);
  if (!norm) return [];
  return norm.split(' ').map(w => SYNONYMS[w] || w);
}

/**
 * Lê dinamicamente o estado atual do app no DOM para a IA "enxergar"
 * em qual tela o usuário está e quais botões/títulos existem ali.
 */
export function scanLiveAppContext(pathname) {
  try {
    const main = document.querySelector('[data-tour="main-content"]') || document.querySelector('main');
    const headings = main
      ? Array.from(main.querySelectorAll('h1, h2, h3'))
          .map(el => el.textContent?.trim())
          .filter(Boolean)
          .slice(0, 4)
      : [];

    const buttons = main
      ? Array.from(main.querySelectorAll('button'))
          .map(el => el.textContent?.trim())
          .filter(t => t && t.length > 2 && t.length < 40)
          .slice(0, 8)
      : [];

    const navLinks = Array.from(document.querySelectorAll('[data-tour="sidebar-nav"] a'))
      .map(el => ({ label: el.textContent?.trim(), href: el.getAttribute('href') }))
      .filter(x => x.label);

    return { pathname, headings, buttons, navLinks };
  } catch {
    return { pathname, headings: [], buttons: [], navLinks: [] };
  }
}

/**
 * Salva tópicos consultados localmente para a assistente aprender as dúvidas mais frequentes.
 */
function recordLearning(question, matchedId) {
  try {
    const key = 'gh_assistant_memory';
    const current = JSON.parse(localStorage.getItem(key) || '[]');
    current.push({
      q: question.slice(0, 140),
      topic: matchedId || 'desconhecido',
      at: Date.now()
    });
    localStorage.setItem(key, JSON.stringify(current.slice(-40)));
  } catch {
    // ignora erro de storage
  }
}

export function getAccessibleTours(userProfile) {
  const isAdmin = Boolean(userProfile?.isAdmin);
  const telas = userProfile?.telas_acesso || [];
  return GUIDED_TOURS.filter(tour => {
    if (!tour.requiredPermission) return true;
    return isAdmin || telas.includes(tour.requiredPermission);
  });
}

/**
 * Motor principal de resposta humanizada da Assistente Virtual.
 */
export function generateAssistantReply(rawQuestion, { pathname = '/', userProfile, userName = '' } = {}) {
  const firstName = userName ? userName.trim().split(' ')[0] : '';
  const norm = normalizeText(rawQuestion);
  const tokens = tokenize(rawQuestion);
  const accessibleTours = getAccessibleTours(userProfile);
  const accessibleTourIds = new Set(accessibleTours.map(t => t.id));
  const liveCtx = scanLiveAppContext(pathname);

  // 1. Saudações
  if (/^(oi|ola|bom dia|boa tarde|boa noite|e ai|hey|hello)\b/.test(norm) && tokens.length <= 4) {
    return {
      text: `Olá${firstName ? `, ${firstName}` : ''}! Tudo bem? 😊\n\nSou a Assistente Virtual do **GHRelatórios**. Pode me perguntar qualquer dúvida sobre o sistema com suas próprias palavras, ou me pedir para iniciar uma **instrução guiada** passo a passo na tela!`,
      suggestedTourId: null
    };
  }

  // 2. Agradecimentos / despedidas
  if (/\b(obrigado|obrigada|valeu|agradeco|perfeito|entendi|tchau|ate mais)\b/.test(norm) && tokens.length <= 6) {
    return {
      text: `Por nada${firstName ? `, ${firstName}` : ''}! Fico muito feliz em ajudar. 💙\n\nSempre que precisar de alguma orientação ou quiser rever um guia na tela, é só me chamar por aqui!`,
      suggestedTourId: null
    };
  }

  // 3. Pergunta sobre a tela atual ("onde estou", "o que faz essa tela", "aqui")
  if (/\b(onde estou|essa tela|esta tela|tela atual|o que faz aqui|para que serve isso)\b/.test(norm)) {
    const tourForCurrentRoute = accessibleTours.find(
      t => !t.isWelcome && t.steps.some(s => s.route === pathname)
    );
    const titleInfo = liveCtx.headings[0] ? `**${liveCtx.headings[0]}**` : `a rota \`${pathname}\``;
    const actionsHint =
      liveCtx.buttons.length > 0
        ? `\n\nNesta tela eu consigo ver ações como: ${liveCtx.buttons.slice(0, 4).map(b => `**${b}**`).join(', ')}.`
        : '';

    recordLearning(rawQuestion, 'tela-atual');
    return {
      text:
        `Você está agora em ${titleInfo}.${actionsHint}\n\n` +
        (tourForCurrentRoute
          ? `Posso te mostrar passo a passo como usar esta tela com a instrução guiada **"${tourForCurrentRoute.title}"**!`
          : 'Se quiser saber como fazer alguma tarefa específica por aqui, é só me contar o que você precisa.'),
      suggestedTourId: tourForCurrentRoute?.id || null
    };
  }

  // 4. Pedido explícito de instrução guiada / refazer tour
  const wantsTour = /\b(guia|guiada|guiado|boas-vindas|boas vindas|apresentacao|tour|me mostra|mostrar na tela)\b/.test(norm) || tokens.includes('guia');

  // Pontua cada item da base de conhecimento
  let bestMatch = null;
  let bestScore = 0;

  for (const item of KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of item.keywords) {
      const kwNorm = normalizeText(kw);
      if (norm.includes(kwNorm)) {
        score += kwNorm.includes(' ') ? 4 : 2.5;
      } else {
        const kwTokens = tokenize(kwNorm);
        const overlap = kwTokens.filter(t => tokens.includes(t)).length;
        if (overlap > 0) score += overlap * 1.5;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = item;
    }
  }

  // Se pediu explicitamente para refazer um guia
  if (wantsTour) {
    if (bestMatch && bestMatch.tourId && accessibleTourIds.has(bestMatch.tourId)) {
      const tour = accessibleTours.find(t => t.id === bestMatch.tourId);
      recordLearning(rawQuestion, `tour:${tour.id}`);
      return {
        text: `Com certeza! Preparei a instrução guiada **"${tour.title}"** para você.\n\nClique no botão laranja abaixo que eu vou destacar na tela exatamente onde você precisa clicar, passo a passo!`,
        suggestedTourId: tour.id
      };
    }

    // Se pediu guia mas não especificou qual, oferece o de boas-vindas ou orienta para a aba
    recordLearning(rawQuestion, 'tour:geral');
    return {
      text:
        'Claro! Você pode refazer qualquer instrução guiada clicando na aba **Instruções Guiadas** aqui em cima e escolhendo o processo que deseja aprender.\n\n' +
        'Se quiser começar pela apresentação geral do aplicativo, é só clicar no botão abaixo:',
      suggestedTourId: 'boas-vindas'
    };
  }

  // 5. Resposta da base de conhecimento com boa confiança
  if (bestMatch && bestScore >= 2) {
    recordLearning(rawQuestion, bestMatch.id);
    const validTourId =
      bestMatch.tourId && accessibleTourIds.has(bestMatch.tourId) ? bestMatch.tourId : null;

    return {
      text: bestMatch.answer(),
      suggestedTourId: validTourId
    };
  }

  // 6. Busca dinâmica nos itens do menu visíveis (auto-aprendizado da estrutura do app)
  const matchedNav = liveCtx.navLinks.find(link => {
    const labelTokens = tokenize(link.label);
    return labelTokens.some(t => t.length > 3 && tokens.includes(t));
  });

  if (matchedNav) {
    const relatedTour = accessibleTours.find(t => t.steps.some(s => s.route === matchedNav.href));
    recordLearning(rawQuestion, `nav:${matchedNav.href}`);
    return {
      text:
        `Encontrei no menu do aplicativo a opção **${matchedNav.label}**!\n\n` +
        'Você pode acessá-la diretamente pelo menu azul na lateral esquerda. ' +
        (relatedTour
          ? 'Se quiser, posso iniciar o guia na tela para te mostrar como funciona.'
          : 'Me diga o que você precisa fazer lá que eu te ajudo!'),
      suggestedTourId: relatedTour?.id || null
    };
  }

  // 7. Fallback humanizado e acolhedor
  recordLearning(rawQuestion, 'fallback');
  const screenHint = liveCtx.headings[0] ? ` (vejo que você está em **${liveCtx.headings[0]}**)` : '';
  return {
    text:
      `Entendi sua pergunta, mas ainda estou aprendendo sobre esse detalhe específico${screenHint}. 🤔\n\n` +
      'Você pode tentar me perguntar de outra forma — por exemplo:\n' +
      '• *"Como imprimir uma etiqueta?"*\n' +
      '• *"Como criar ou clonar um modelo?"*\n' +
      '• *"Como cadastrar um usuário?"*\n\n' +
      'Ou, se preferir, clique na aba **Instruções Guiadas** acima para ver todos os tutoriais interativos passo a passo!',
    suggestedTourId: null
  };
}
