import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { reportarErroSistema } from '../../services/monitorService';
import { Button, Modal, Badge, Card, CardHeader, CardTitle, CardContent, Input } from '../ui';
import './ChamadosAdmin.css';

export default function ChamadosAdmin() {
  const { currentUser } = useAuth();

  const [chamados, setChamados] = useState([]);
  const [resumo, setResumo] = useState({ total: 0, a_fazer: 0, em_andamento: 0, finalizado: 0, automaticos: 0 });
  const [loading, setLoading] = useState(true);

  // Filtros
  const [filtroStatus, setFiltroStatus] = useState('todos');
  const [filtroOrigem, setFiltroOrigem] = useState('todas');
  const [filtroPrioridade, setFiltroPrioridade] = useState('todas');
  const [buscaTexto, setBuscaTexto] = useState('');

  // Seleção Múltipla para Lote
  const [selecionados, setSelecionados] = useState([]);

  // Modais
  const [modalDetalhes, setModalDetalhes] = useState(null);
  const [modalPrompt, setModalPrompt] = useState(false);
  const [promptGerado, setPromptGerado] = useState('');
  const [copiadoSucesso, setCopiadoSucesso] = useState(false);
  const [modalNovoManual, setModalNovoManual] = useState(false);
  const [formManual, setFormManual] = useState({
    titulo: '',
    mensagem: '',
    prioridade: 'media',
    categoria: 'Relatórios e Impressão'
  });
  const [enviandoFila, setEnviandoFila] = useState(false);

  useEffect(() => {
    carregarChamados();
  }, []);

// Configuração oficial da Central de Chamados da Intranet (Multi-App)
const INTRANET_API_URL = 'https://intranet.ghlogistica.com.br/api/tickets/incoming';
const APP_SOURCE_NAME = 'GH Relatórios';
const LOCAL_STORAGE_KEY_INTRANET = 'gh_relatorios_chamados_intranet_cache';

function getCacheIntranetLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY_INTRANET);
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}

function setCacheIntranetLocal(id, data) {
  try {
    const cache = getCacheIntranetLocal();
    cache[id] = { ...cache[id], ...data };
    localStorage.setItem(LOCAL_STORAGE_KEY_INTRANET, JSON.stringify(cache));
  } catch (e) {
    // ignore
  }
}

// Despachar Chamado diretamente para a API da Intranet
async function despacharParaIntranetDirect(chamado, usuarioAtual) {
  if (chamado.status === 'finalizado') {
    throw new Error(`O chamado ${chamado.protocolo} já está finalizado/resolvido e não pode ser reenviado por API.`);
  }

  const payload = {
    sourceApp: APP_SOURCE_NAME,
    originTicketNumber: chamado.protocolo,
    title: chamado.titulo || 'Chamado GH Relatórios',
    message: [
      chamado.mensagem || 'Sem descrição informada.',
      chamado.url_tela ? `Tela / Rota: ${chamado.url_tela}` : '',
      chamado.stack ? `Stack Trace:\n${chamado.stack}` : ''
    ].filter(Boolean).join('\n\n'),
    priority: chamado.prioridade || 'media',
    category: chamado.categoria || 'Relatórios e Impressão',
    returnToOrigin: false,
    originWebhookUrl: '',
    requester: {
      name: chamado.usuario_nome || (chamado.usuario_email && chamado.usuario_email.includes('@') ? chamado.usuario_email.split('@')[0] : 'Usuário GH Relatórios'),
      email: chamado.usuario_email || usuarioAtual?.email || 'suporte@ghlogistica.com.br',
      phone: '',
      userId: chamado.usuario_email || 'GH-REL'
    },
    deviceInfo: chamado.navegador || (typeof navigator !== 'undefined' ? navigator.userAgent : 'GH Relatórios Web')
  };

  const response = await fetch(INTRANET_API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const msg = data.error || data.message || `Erro HTTP ${response.status} ao comunicar com a Intranet.`;
    throw new Error(msg);
  }

  return {
    sucesso: true,
    intranetTicketId: data.intranetTicketId || null,
    originTicketNumber: data.originTicketNumber || chamado.protocolo,
    message: data.message || 'Chamado recebido com sucesso pela Intranet.'
  };
}

  const carregarChamados = async () => {
    setLoading(true);
    try {
      // Carrega o conjunto completo para permitir filtragem e cálculo de KPIs precisos e reativos
      const [resChamados, resResumo] = await Promise.all([
        fetch('/api/chamados'),
        fetch('/api/chamados/resumo')
      ]);

      const localCache = getCacheIntranetLocal();

      if (resChamados.ok) {
        let lista = await resChamados.json();
        // Mesclar com cache local para preservar dados da Intranet e status finalizado
        lista = lista.map(c => {
          if (localCache[c.id]) {
            return {
              ...c,
              ...localCache[c.id],
              status: localCache[c.id].data_envio_intranet ? 'finalizado' : c.status
            };
          }
          return c;
        });
        setChamados(lista);
      }

      if (resResumo.ok) {
        const resumoData = await resResumo.json();
        setResumo(resumoData);
      }
    } catch (err) {
      console.error('Erro ao carregar chamados:', err);
    }
    setLoading(false);
  };

  // Enviar chamados da fila para o App Intranet via API
  const handleEnviarFilaIntranet = async (ids = null) => {
    let chamadosAlvo = [];
    if (ids && ids.length > 0) {
      chamadosAlvo = chamados.filter(c => ids.includes(c.id));
    } else {
      chamadosAlvo = chamados.filter(c => c.status !== 'finalizado');
    }

    const pendentes = chamadosAlvo.filter(c => c.status !== 'finalizado');
    const resolvidos = chamadosAlvo.filter(c => c.status === 'finalizado');

    if (pendentes.length === 0) {
      alert('Os chamados selecionados já estão finalizados/resolvidos. Regra do sistema: Chamados resolvidos não podem ser reenviados por API.');
      return;
    }

    if (resolvidos.length > 0 && ids) {
      const confirmar = window.confirm(
        `Atenção: Dos ${ids.length} chamado(s) selecionado(s), ${resolvidos.length} já estão com status 'finalizado' e NÃO serão reenviados.\n\nDeseja enviar os ${pendentes.length} chamado(s) pendente(s) para a Central de Chamados Intranet via API?`
      );
      if (!confirmar) return;
    } else if (!ids) {
      const confirmar = window.confirm(
        `Deseja enviar todos os ${pendentes.length} chamado(s) pendente(s) da fila para a Central de Chamados Intranet via API?\n\nNome do App: GH Relatórios\nAo receber a confirmação de recebimento, os chamados serão declarados como concluídos aqui no app.`
      );
      if (!confirmar) return;
    }

    setEnviandoFila(true);
    let enviadosCount = 0;
    let falhasCount = 0;
    const novosEnviados = [];

    for (const c of pendentes) {
      try {
        const resIntranet = await despacharParaIntranetDirect(c, currentUser);
        const agora = new Date().toISOString();

        const updateData = {
          status: 'finalizado',
          data_envio_intranet: agora,
          intranet_ticket_id: resIntranet.intranetTicketId,
          intranet_status: 'ENVIADO',
          intranet_resposta: resIntranet.message,
          intranet_erro: null
        };

        setCacheIntranetLocal(c.id, updateData);

        // Notificar backend em background
        fetch(`/api/chamados/${c.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ...updateData,
            usuario_email: currentUser?.email || 'Administrador'
          })
        }).catch(() => {});

        novosEnviados.push({ id: c.id, ...updateData });
        enviadosCount++;
      } catch (err) {
        console.error(`Erro ao despachar chamado ${c.protocolo}:`, err);
        falhasCount++;
      }
    }

    // Atualiza estado local imediatamente
    setChamados(prev => prev.map(c => {
      const update = novosEnviados.find(u => u.id === c.id);
      return update ? { ...c, ...update } : c;
    }));

    setResumo(prev => ({
      ...prev,
      finalizado: (prev.finalizado || 0) + enviadosCount,
      a_fazer: Math.max(0, (prev.a_fazer || 0) - enviadosCount),
      pendentes_envio: Math.max(0, (prev.pendentes_envio || 0) - enviadosCount)
    }));

    setSelecionados([]);
    setEnviandoFila(false);

    alert(`🎉 ${enviadosCount} chamado(s) enviado(s) com sucesso para a Central de Chamados Intranet via API e concluído(s) localmente!${falhasCount > 0 ? ` (${falhasCount} falha(s))` : ''}`);

    setTimeout(carregarChamados, 600);
  };

  // Enviar Chamado Individual para o App Intranet via API
  const handleEnviarChamadoIndividual = async (chamado) => {
    if (chamado.status === 'finalizado') {
      alert(`O chamado ${chamado.protocolo} já está finalizado/resolvido. Regra: Chamados já resolvidos não podem ser reenviados por API.`);
      return;
    }

    setEnviandoFila(true);
    try {
      const resIntranet = await despacharParaIntranetDirect(chamado, currentUser);
      const agora = new Date().toISOString();

      const updateData = {
        status: 'finalizado',
        data_envio_intranet: agora,
        intranet_ticket_id: resIntranet.intranetTicketId,
        intranet_status: 'ENVIADO',
        intranet_resposta: resIntranet.message,
        intranet_erro: null
      };

      setCacheIntranetLocal(chamado.id, updateData);

      fetch(`/api/chamados/${chamado.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...updateData,
          usuario_email: currentUser?.email || 'Administrador'
        })
      }).catch(() => {});

      const chamadoAtualizado = { ...chamado, ...updateData };

      if (modalDetalhes && modalDetalhes.id === chamado.id) {
        setModalDetalhes(chamadoAtualizado);
      }

      setChamados(prev => prev.map(c => c.id === chamado.id ? chamadoAtualizado : c));
      setResumo(prev => ({
        ...prev,
        finalizado: (prev.finalizado || 0) + 1,
        a_fazer: Math.max(0, (prev.a_fazer || 0) - 1),
        pendentes_envio: Math.max(0, (prev.pendentes_envio || 0) - 1)
      }));

      alert(`🚀 Chamado ${chamado.protocolo} recebido com sucesso pela Central de Chamados Intranet (ID: ${resIntranet.intranetTicketId || 'OK'}) e declarado como concluído localmente!`);
    } catch (err) {
      console.error(err);
      alert(`Erro ao comunicar com a Intranet: ${err.message}`);
    } finally {
      setEnviandoFila(false);
    }
  };

  const handleBuscar = (e) => {
    e.preventDefault();
    carregarChamados();
  };

  // Seleção múltipla
  const handleToggleSelecionar = (id) => {
    setSelecionados(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const handleSelecionarTodos = () => {
    if (chamadosFiltrados.length > 0 && selecionados.length === chamadosFiltrados.length) {
      setSelecionados([]);
    } else {
      setSelecionados(chamadosFiltrados.map(c => c.id));
    }
  };

  // Alterar Status em Lote (Os 3 Status)
  const handleAlterarStatusLote = async (novoStatus) => {
    if (selecionados.length === 0) return;

    try {
      const res = await fetch('/api/chamados/em-lote/status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selecionados,
          status: novoStatus,
          usuario_email: currentUser?.email || 'Administrador'
        })
      });

      if (res.ok) {
        // Atualiza cache local para refletir alteração imediatamente
        selecionados.forEach(id => {
          if (novoStatus !== 'finalizado') {
            setCacheIntranetLocal(id, { status: novoStatus, data_envio_intranet: null });
          } else {
            setCacheIntranetLocal(id, { status: novoStatus });
          }
        });
        setSelecionados([]);
        carregarChamados();
      } else {
        const data = await res.json();
        alert(data.error || 'Erro ao alterar status em lote.');
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao alterar em lote.');
    }
  };

  // Excluir em Lote
  const handleExcluirLote = async () => {
    if (selecionados.length === 0) return;
    if (!window.confirm(`Tem certeza que deseja excluir ${selecionados.length} chamado(s)?`)) return;

    try {
      const res = await fetch('/api/chamados/em-lote/excluir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selecionados,
          usuario_email: currentUser?.email || 'Administrador'
        })
      });

      if (res.ok) {
        setSelecionados([]);
        carregarChamados();
      }
    } catch (err) {
      console.error(err);
      alert('Erro ao excluir em lote.');
    }
  };

  // Exportar Múltiplos Chamados em Modelo de Prompt para IA
  const handleAbrirModalPrompt = () => {
    const chamadosAlvo = chamados.filter(c => selecionados.includes(c.id));
    if (chamadosAlvo.length === 0) {
      alert('Selecione ao menos um chamado para exportar.');
      return;
    }

    const agora = new Date().toLocaleString('pt-BR');
    let textoPrompt = `# RELATÓRIO DE ERROS E CHAMADOS DO SISTEMA PARA RESOLUÇÃO\n\n`;
    textoPrompt += `**Aplicação**: GH Relatórios (Gerador e Impressão Operacional de Documentos)\n`;
    textoPrompt += `**Data da Extração**: ${agora}\n`;
    textoPrompt += `**Quantidade de Chamados Selecionados**: ${chamadosAlvo.length}\n`;
    textoPrompt += `**Solicitante**: ${currentUser?.email || 'Equipe TI GH'}\n\n`;
    textoPrompt += `------------------------------------------------------------\n\n`;

    chamadosAlvo.forEach((c, idx) => {
      const statusLabel = c.status === 'a_fazer' ? 'A Fazer' : (c.status === 'em_andamento' ? 'Em Andamento' : 'Finalizado');
      textoPrompt += `### Chamado #${idx + 1}: [${c.protocolo}] - ${c.titulo}\n`;
      textoPrompt += `- **Status Atual**: ${statusLabel}\n`;
      textoPrompt += `- **Origem**: ${c.origem} (Auto-monitoramento do Sistema)\n`;
      textoPrompt += `- **Tipo de Erro**: ${c.tipo_erro || 'RUNTIME_JAVASCRIPT'}\n`;
      textoPrompt += `- **Prioridade**: ${(c.prioridade || 'media').toUpperCase()}\n`;
      textoPrompt += `- **Tela / Rota**: ${c.url_tela || '/'}\n`;
      textoPrompt += `- **Usuário Afetado**: ${c.usuario_email || 'Não informado'}\n`;
      textoPrompt += `- **Data de Ocorrência**: ${c.data_criacao || ''}\n`;
      textoPrompt += `- **Ocorrências Detectadas**: ${c.ocorrencias || 1}x\n`;
      textoPrompt += `- **Navegador / Ambiente**: ${c.navegador || 'N/A'}\n\n`;
      textoPrompt += `**Mensagem de Erro:**\n> ${c.mensagem || 'Sem mensagem detalhada'}\n\n`;

      if (c.stack) {
        textoPrompt += `**Stack Trace do Erro:**\n\`\`\`\n${c.stack}\n\`\`\`\n\n`;
      }
      if (c.observacoes) {
        textoPrompt += `**Observações Anteriores:**\n> ${c.observacoes}\n\n`;
      }
      textoPrompt += `------------------------------------------------------------\n\n`;
    });

    textoPrompt += `## SOLICITAÇÃO PARA A IA (Instruções de Resolução):\n`;
    textoPrompt += `Por favor, atue como desenvolvedor sênior fullstack responsável pelo sistema GH Relatórios e realize o seguinte:\n`;
    textoPrompt += `1. **Diagnóstico da Causa Raiz**: Analise detalhadamente cada erro e stack trace listado acima, explicando a falha técnica exata.\n`;
    textoPrompt += `2. **Arquivos Afetados**: Identifique os arquivos específicos do frontend e/ou backend que precisam de intervenção.\n`;
    textoPrompt += `3. **Plano de Correção em Código**: Forneça as alterações de código exatas e definitivas necessárias para eliminar cada falha reportada.\n`;
    textoPrompt += `4. **Medidas Preventivas**: Recomende validações ou tratamentos defensivos adicionais para evitar reincidência.\n`;

    setPromptGerado(textoPrompt);
    setCopiadoSucesso(false);
    setModalPrompt(true);
  };

  const handleCopiarPrompt = () => {
    navigator.clipboard.writeText(promptGerado).then(() => {
      setCopiadoSucesso(true);
      setTimeout(() => setCopiadoSucesso(false), 3000);
    });
  };

  // Simular Erro para teste do Auto-Monitoramento
  const handleSimularErro = () => {
    try {
      // Dispara erro simulado através do monitorService
      reportarErroSistema({
        titulo: 'Teste de Auto-Monitoramento: Falha simulada de conexão ERP',
        mensagem: 'TypeError: Cannot read properties of undefined (reading "execQuery") at PrintOperacional.jsx:42',
        stack: 'TypeError: Cannot read properties of undefined (reading "execQuery")\n  at PrintOperacional.jsx:42:15\n  at commitHookEffectListMount (react-dom.development.js:23150)\n  at commitPassiveMountEffects (react-dom.development.js:23216)',
        tipo_erro: 'RUNTIME_JAVASCRIPT',
        prioridade: 'alta',
        origem: 'AUTOMATICO',
        url_tela: '/imprimir-teste'
      });
      alert('🧪 Erro simulado reportado com sucesso! O chamado foi criado e o e-mail de notificação disparado.');
      setTimeout(carregarChamados, 600);
    } catch (e) {
      console.error(e);
    }
  };

  // Criar Chamado Manual
  const handleSalvarManual = async (e) => {
    e.preventDefault();
    setEnviandoFila(true);
    try {
      const res = await fetch('/api/chamados', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...formManual,
          origem: 'MANUAL',
          usuario_email: currentUser?.email || 'Administrador',
          usuario_nome: currentUser?.displayName || '',
          url_tela: window.location.pathname
        })
      });

      if (res.ok) {
        const chamadoCriado = await res.json();
        setModalNovoManual(false);
        setFormManual({
          titulo: '',
          mensagem: '',
          prioridade: 'media',
          categoria: 'Relatórios e Impressão'
        });

        // Tentar envio imediato diretamente para a Central de Chamados Intranet
        try {
          const resIntranet = await despacharParaIntranetDirect(chamadoCriado, currentUser);
          const agora = new Date().toISOString();
          const updateData = {
            status: 'finalizado',
            data_envio_intranet: agora,
            intranet_ticket_id: resIntranet.intranetTicketId,
            intranet_status: 'ENVIADO',
            intranet_resposta: resIntranet.message
          };

          setCacheIntranetLocal(chamadoCriado.id, updateData);

          fetch(`/api/chamados/${chamadoCriado.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              ...updateData,
              usuario_email: currentUser?.email || 'Administrador'
            })
          }).catch(() => {});

          alert(`🚀 Chamado ${chamadoCriado.protocolo} registrado e recebido com sucesso pela Central de Chamados Intranet (ID: ${resIntranet.intranetTicketId})! Concluído localmente.`);
        } catch (errEnvio) {
          console.warn('Chamado mantido na fila local:', errEnvio.message);
          alert(`Chamado ${chamadoCriado.protocolo} registrado na fila local!`);
        }

        carregarChamados();
      } else {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || 'Erro ao criar chamado manual.');
      }
    } catch (err) {
      console.error(err);
      alert('Erro de conexão ao criar chamado manual.');
    } finally {
      setEnviandoFila(false);
    }
  };

  // Atualizar Status individualmente
  const handleAtualizarStatusIndividual = async (id, novoStatus) => {
    try {
      const res = await fetch(`/api/chamados/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: novoStatus,
          usuario_email: currentUser?.email || 'Administrador'
        })
      });

      if (res.ok) {
        const atualizado = await res.json();
        setModalDetalhes(atualizado);
        carregarChamados();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const formatarStatus = (st) => {
    if (st === 'a_fazer') return 'A Fazer';
    if (st === 'em_andamento') return 'Em Andamento';
    if (st === 'finalizado') return 'Finalizado';
    return st;
  };

  // KPIs baseados no conjunto completo sincronizado
  const pendentesTotal = useMemo(() => 
    chamados.filter(c => c.status === 'a_fazer' && !c.data_envio_intranet).length,
    [chamados]
  );
  const emAndamentoTotal = useMemo(() => 
    chamados.filter(c => c.status === 'em_andamento' && !c.data_envio_intranet).length,
    [chamados]
  );
  const finalizadosTotal = useMemo(() => 
    chamados.filter(c => c.status === 'finalizado' || Boolean(c.data_envio_intranet)).length,
    [chamados]
  );

  // Filtragem dinâmica e instantânea em memória
  const chamadosFiltrados = useMemo(() => {
    return chamados.filter(c => {
      // 1. Filtro de Status
      if (filtroStatus !== 'todos') {
        if (filtroStatus === 'finalizado') {
          const isFinalizado = c.status === 'finalizado' || Boolean(c.data_envio_intranet);
          if (!isFinalizado) return false;
        } else if (filtroStatus === 'a_fazer') {
          // Chamados enviados para a Intranet ou já finalizados NUNCA aparecem em 'A Fazer'
          if (c.status !== 'a_fazer' || Boolean(c.data_envio_intranet)) return false;
        } else if (filtroStatus === 'em_andamento') {
          if (c.status !== 'em_andamento' || Boolean(c.data_envio_intranet)) return false;
        } else {
          if (c.status !== filtroStatus) return false;
        }
      }

      // 2. Filtro de Origem
      if (filtroOrigem !== 'todas') {
        if (c.origem !== filtroOrigem) return false;
      }

      // 3. Filtro de Prioridade
      if (filtroPrioridade !== 'todas') {
        if (c.prioridade !== filtroPrioridade) return false;
      }

      // 4. Busca por Texto
      if (buscaTexto && buscaTexto.trim()) {
        const termo = buscaTexto.toLowerCase().trim();
        const textoBusca = [
          c.protocolo,
          c.titulo,
          c.mensagem,
          c.url_tela,
          c.usuario_nome,
          c.usuario_email,
          c.intranet_ticket_id
        ].filter(Boolean).join(' ').toLowerCase();

        if (!textoBusca.includes(termo)) return false;
      }

      return true;
    });
  }, [chamados, filtroStatus, filtroOrigem, filtroPrioridade, buscaTexto]);

  return (
    <div className="tickets-container">
      {/* Cabeçalho */}
      <div className="tickets-header">
        <div className="tickets-header-title">
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight text-zinc-900 dark:text-zinc-50">
            Chamados e Central de TI
          </h1>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 mt-1">
            Integração com a <strong>Central de Chamados Intranet (Multi-App)</strong>. Ao registrar ou enviar a fila, o chamado é encaminhado via API como <strong>GH Relatórios</strong> e concluído localmente após confirmação de recebimento.
          </p>
        </div>

        <div className="tickets-header-actions">
          <button
            onClick={() => handleEnviarFilaIntranet()}
            disabled={enviandoFila || (pendentesTotal === 0)}
            className="btn-intranet-queue-action"
            title={pendentesTotal === 0 ? 'Não há chamados pendentes para envio na fila.' : 'Enviar todos os chamados pendentes da fila para a Central de Chamados Intranet via API'}
          >
            {enviandoFila ? '⏳ Enviando fila...' : `📤 Enviar Fila para Intranet (${pendentesTotal})`}
          </button>
          <button
            onClick={handleSimularErro}
            className="btn-secondary-action"
            title="Dispara um erro controlado para demonstrar o auto-monitoramento, envio para Intranet e e-mail automático"
          >
            🧪 Testar Auto-Monitoramento
          </button>
          <button
            onClick={() => setModalNovoManual(true)}
            className="btn-primary-action"
          >
            + Abrir Chamado Manual
          </button>
        </div>
      </div>

      {/* Cartões dos 3 Status Principais */}
      <div className="tickets-kpi-grid">
        <div
          className={`ticket-kpi-card ${filtroStatus === 'todos' ? 'selected' : ''}`}
          onClick={() => setFiltroStatus('todos')}
        >
          <div className="ticket-kpi-icon icon-total">📋</div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#0f172a' }}>{chamados.length}</div>
            <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '500' }}>Total de Chamados</div>
          </div>
        </div>

        <div
          className={`ticket-kpi-card ${filtroStatus === 'a_fazer' ? 'selected' : ''}`}
          onClick={() => setFiltroStatus('a_fazer')}
        >
          <div className="ticket-kpi-icon icon-afazer">⏳</div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#b45309' }}>{pendentesTotal}</div>
            <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>1. Na Fila (Pendentes)</div>
          </div>
        </div>

        <div
          className={`ticket-kpi-card ${filtroStatus === 'em_andamento' ? 'selected' : ''}`}
          onClick={() => setFiltroStatus('em_andamento')}
        >
          <div className="ticket-kpi-icon icon-andamento">⚙️</div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#0369a1' }}>{emAndamentoTotal}</div>
            <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>2. Em Análise</div>
          </div>
        </div>

        <div
          className={`ticket-kpi-card ${filtroStatus === 'finalizado' ? 'selected' : ''}`}
          onClick={() => setFiltroStatus('finalizado')}
        >
          <div className="ticket-kpi-icon icon-finalizado">☁️</div>
          <div>
            <div style={{ fontSize: '24px', fontWeight: '700', color: '#15803d' }}>{finalizadosTotal}</div>
            <div style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>3. Concluídos / Intranet</div>
          </div>
        </div>
      </div>

      {/* Barra de Ações em Lote quando há seleção */}
      {selecionados.length > 0 && (
        <div className="bulk-actions-bar">
          <div className="bulk-count">
            <span>☑️ <strong>{selecionados.length}</strong> chamado(s) selecionado(s)</span>
            <button
              onClick={() => setSelecionados([])}
              style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', fontSize: '12px', textDecoration: 'underline' }}
            >
              Desmarcar
            </button>
          </div>

          <div className="bulk-buttons-group">
            {/* Botão de Envio para a Intranet (Apenas Pendentes) */}
            <button
              onClick={() => handleEnviarFilaIntranet(selecionados)}
              disabled={enviandoFila}
              className="btn-bulk-intranet"
              title="Envia apenas os chamados pendentes selecionados para a Intranet via API. Chamados já resolvidos são ignorados."
            >
              📤 Enviar Selecionados à Intranet
            </button>

            <span style={{ fontSize: '12px', color: '#cbd5e1', margin: '0 4px' }}>| Alterar status:</span>
            <button
              onClick={() => handleAlterarStatusLote('a_fazer')}
              className="btn-bulk-status btn-status-afazer"
            >
              &rarr; A Fazer
            </button>
            <button
              onClick={() => handleAlterarStatusLote('em_andamento')}
              className="btn-bulk-status btn-status-andamento"
            >
              &rarr; Em Andamento
            </button>
            <button
              onClick={() => handleAlterarStatusLote('finalizado')}
              className="btn-bulk-status btn-status-finalizado"
            >
              &rarr; Finalizado
            </button>

            {/* Exportar em Modelo de Prompt para IA */}
            <button
              onClick={handleAbrirModalPrompt}
              className="btn-bulk-prompt"
              title="Gera prompt completo com os erros para colar no chat com a IA"
            >
              🤖 Exportar em Modelo de Prompt
            </button>

            <button
              onClick={handleExcluirLote}
              className="btn-bulk-delete"
            >
              🗑️ Excluir
            </button>
          </div>
        </div>
      )}

      {/* Filtros */}
      <div className="tickets-filters-card">
        <form onSubmit={handleBuscar} className="tickets-filters-grid">
          <div className="audit-filter-group" style={{ gridColumn: 'span 2' }}>
            <label>Buscar por Texto</label>
            <input
              type="text"
              placeholder="Protocolo, título, mensagem de erro ou rota..."
              value={buscaTexto}
              onChange={e => setBuscaTexto(e.target.value)}
            />
          </div>

          <div className="audit-filter-group">
            <label>Status</label>
            <select value={filtroStatus} onChange={e => setFiltroStatus(e.target.value)}>
              <option value="todos">Todos os Status</option>
              <option value="a_fazer">A Fazer</option>
              <option value="em_andamento">Em Andamento</option>
              <option value="finalizado">Finalizado</option>
            </select>
          </div>

          <div className="audit-filter-group">
            <label>Origem</label>
            <select value={filtroOrigem} onChange={e => setFiltroOrigem(e.target.value)}>
              <option value="todas">Todas as Origens</option>
              <option value="AUTOMATICO">Automático (Sistema)</option>
              <option value="MANUAL">Manual (Usuário)</option>
            </select>
          </div>

          <div className="audit-filter-group">
            <label>Prioridade</label>
            <select value={filtroPrioridade} onChange={e => setFiltroPrioridade(e.target.value)}>
              <option value="todas">Todas</option>
              <option value="critica">Crítica</option>
              <option value="alta">Alta</option>
              <option value="media">Média</option>
              <option value="baixa">Baixa</option>
            </select>
          </div>

          <div className="audit-filter-actions">
            <button type="submit" className="btn-primary-action">
              🔍 Filtrar
            </button>
            <button
              type="button"
              onClick={() => { setBuscaTexto(''); setFiltroStatus('todos'); setFiltroOrigem('todas'); setFiltroPrioridade('todas'); }}
              className="btn-secondary-action"
            >
              Limpar
            </button>
          </div>
        </form>
      </div>

      {/* Tabela de Chamados */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#64748b' }}>
          <div style={{ fontSize: '28px', marginBottom: '12px' }}>⏳</div>
          <p>Carregando chamados...</p>
        </div>
      ) : (
        <div className="tickets-table-card">
          <table className="tickets-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input
                    type="checkbox"
                    checked={chamadosFiltrados.length > 0 && selecionados.length === chamadosFiltrados.length}
                    onChange={handleSelecionarTodos}
                    style={{ cursor: 'pointer' }}
                  />
                </th>
                <th>Protocolo</th>
                <th>Status</th>
                <th>Central Intranet</th>
                <th>Origem</th>
                <th>Título / Erro</th>
                <th>Tela / Rota</th>
                <th>Data</th>
                <th style={{ textAlign: 'right' }}>Ação</th>
              </tr>
            </thead>
            <tbody>
              {chamadosFiltrados.map(c => {
                const isSelected = selecionados.includes(c.id);
                return (
                  <tr key={c.id} className={isSelected ? 'row-selected' : ''}>
                    <td style={{ textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelecionar(c.id)}
                        style={{ cursor: 'pointer' }}
                      />
                    </td>
                    <td>
                      <span style={{ fontWeight: '700', fontFamily: 'monospace', color: '#09339e' }}>
                        {c.protocolo}
                      </span>
                      {c.ocorrencias > 1 && (
                        <span style={{ marginLeft: '6px', fontSize: '10px', background: '#fee2e2', color: '#dc2626', padding: '2px 6px', borderRadius: '4px', fontWeight: '700' }}>
                          {c.ocorrencias}x
                        </span>
                      )}
                    </td>
                    <td>
                      <span className={`badge-status badge-status-${c.status}`}>
                        {c.status === 'a_fazer' && '⏳ '}
                        {c.status === 'em_andamento' && '⚙️ '}
                        {c.status === 'finalizado' && '✅ '}
                        {formatarStatus(c.status)}
                      </span>
                    </td>
                    <td>
                      {c.data_envio_intranet ? (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                          <span className="badge-intranet-enviado" title={`Recebido pela Intranet em ${new Date(c.data_envio_intranet).toLocaleString('pt-BR')}`}>
                            ☁️ Enviado
                          </span>
                          <span style={{ fontSize: '11px', color: '#64748b' }}>
                            {new Date(c.data_envio_intranet).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                          </span>
                          {c.intranet_ticket_id && (
                            <span style={{ fontSize: '10px', color: '#0369a1', fontFamily: 'monospace' }}>
                              ID: {c.intranet_ticket_id.slice(0, 8)}...
                            </span>
                          )}
                        </div>
                      ) : c.status === 'finalizado' ? (
                        <span className="badge-intranet-resolvido" title="Chamado finalizado internamente">
                          🔒 Resolvido
                        </span>
                      ) : (
                        <span className="badge-intranet-pendente" title="Aguardando envio para a Intranet">
                          ⏳ Na Fila
                        </span>
                      )}
                    </td>
                    <td>
                      {c.origem === 'AUTOMATICO' ? (
                        <span className="badge-origem-auto">🤖 Auto</span>
                      ) : (
                        <span className="badge-origem-manual">👤 Manual</span>
                      )}
                    </td>
                    <td style={{ maxWidth: '300px' }}>
                      <div style={{ fontWeight: '600', color: '#0f172a', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {c.titulo}
                      </div>
                      <div style={{ fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {c.mensagem}
                      </div>
                    </td>
                    <td style={{ fontFamily: 'monospace', fontSize: '12px', color: '#475569' }}>
                      {c.url_tela || '/'}
                    </td>
                    <td style={{ fontSize: '12px', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {new Date(c.data_criacao).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}
                    </td>
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <button
                        onClick={() => setModalDetalhes(c)}
                        style={{
                          padding: '6px 12px',
                          background: '#09339e',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: '600',
                          cursor: 'pointer'
                        }}
                      >
                        Abrir
                      </button>
                      {c.status !== 'finalizado' && (
                        <button
                          onClick={() => handleEnviarChamadoIndividual(c)}
                          disabled={enviandoFila}
                          className="btn-row-enviar-api"
                          title="Enviar este chamado pendente para a Intranet via API"
                        >
                          📤 Enviar API
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}

              {chamadosFiltrados.length === 0 && (
                <tr>
                  <td colSpan="9" style={{ padding: '40px', textAlign: 'center', color: '#64748b' }}>
                    Nenhum chamado encontrado com os filtros atuais.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* MODAL 1: Exportar em Modelo de Prompt para IA */}
      <Modal
        isOpen={modalPrompt}
        onClose={() => setModalPrompt(false)}
        title="Modelo de Prompt para IA / Antigravity"
        description={`${selecionados.length} chamado(s) exportado(s) e formatado(s)`}
        size="lg"
        footer={
          <div className="flex w-full items-center justify-between">
            <div>
              {copiadoSucesso && (
                <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  ✅ Prompt copiado! Cole aqui no chat (Ctrl+V).
                </span>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                onClick={() => setModalPrompt(false)}
              >
                Fechar
              </Button>
              <Button
                variant="primary"
                onClick={handleCopiarPrompt}
              >
                📋 Copiar Prompt
              </Button>
            </div>
          </div>
        }
      >
        <p className="text-xs text-zinc-500 dark:text-zinc-400 mb-3">
          Copie o prompt estruturado abaixo e cole diretamente aqui na nossa conversa para que possamos analisar a causa raiz e corrigir os arquivos do código automaticamente:
        </p>
        <textarea
          readOnly
          value={promptGerado}
          className="prompt-textarea w-full font-mono text-xs rounded-lg p-3 bg-zinc-900 text-zinc-100"
          rows={12}
        />
      </Modal>

      {/* MODAL 2: Detalhes do Chamado Individual */}
      <Modal
        isOpen={!!modalDetalhes}
        onClose={() => setModalDetalhes(null)}
        title={modalDetalhes ? `${modalDetalhes.protocolo}: ${modalDetalhes.titulo}` : ''}
        size="lg"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalDetalhes(null)}
            >
              Fechar
            </Button>
            {modalDetalhes && (
              <Button
                variant="primary"
                onClick={() => {
                  setSelecionados([modalDetalhes.id]);
                  setModalDetalhes(null);
                  setTimeout(handleAbrirModalPrompt, 100);
                }}
              >
                🤖 Gerar Prompt deste Chamado
              </Button>
            )}
          </>
        }
      >
        {modalDetalhes && (
          <div className="space-y-4">
            <div className="flex items-center gap-2 p-3 bg-zinc-50 dark:bg-zinc-800/50 rounded-lg">
              <span className="text-xs font-semibold">Alterar Status:</span>
              <button
                type="button"
                onClick={() => handleAtualizarStatusIndividual(modalDetalhes.id, 'a_fazer')}
                className={`btn-bulk-status btn-status-afazer ${modalDetalhes.status === 'a_fazer' ? 'active' : ''}`}
                style={{ opacity: modalDetalhes.status === 'a_fazer' ? 1 : 0.4 }}
              >
                A Fazer
              </button>
              <button
                type="button"
                onClick={() => handleAtualizarStatusIndividual(modalDetalhes.id, 'em_andamento')}
                className={`btn-bulk-status btn-status-andamento ${modalDetalhes.status === 'em_andamento' ? 'active' : ''}`}
                style={{ opacity: modalDetalhes.status === 'em_andamento' ? 1 : 0.4 }}
              >
                Em Andamento
              </button>
              <button
                type="button"
                onClick={() => handleAtualizarStatusIndividual(modalDetalhes.id, 'finalizado')}
                className={`btn-bulk-status btn-status-finalizado ${modalDetalhes.status === 'finalizado' ? 'active' : ''}`}
                style={{ opacity: modalDetalhes.status === 'finalizado' ? 1 : 0.4 }}
              >
                Finalizado
              </button>
            </div>

            {/* Integração Central de Chamados (Intranet) */}
            <div className="p-3.5 bg-blue-50/60 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-900 rounded-lg space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-900 dark:text-blue-300 flex items-center gap-1.5">
                  🌐 Integração Central de Chamados (Intranet GH)
                </span>
                {modalDetalhes.data_envio_intranet ? (
                  <span className="badge-intranet-enviado">☁️ Recebido pela Intranet</span>
                ) : modalDetalhes.status === 'finalizado' ? (
                  <span className="badge-intranet-resolvido">🔒 Resolvido Localmente</span>
                ) : (
                  <span className="badge-intranet-pendente">⏳ Na Fila de Envio</span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs text-zinc-700 dark:text-zinc-300">
                <div>
                  <span className="text-zinc-500 block text-[11px]">Data de Envio:</span>
                  <span className="font-semibold">
                    {modalDetalhes.data_envio_intranet
                      ? new Date(modalDetalhes.data_envio_intranet).toLocaleString('pt-BR')
                      : 'Pendente (Ainda não enviado)'}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[11px]">ID na Central Intranet:</span>
                  <span className="font-mono font-semibold">
                    {modalDetalhes.intranet_ticket_id || 'Pendente'}
                  </span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[11px]">App de Origem:</span>
                  <span className="font-semibold">GH Relatórios</span>
                </div>
                <div>
                  <span className="text-zinc-500 block text-[11px]">Categoria:</span>
                  <span className="font-semibold">{modalDetalhes.categoria || 'Relatórios e Impressão'}</span>
                </div>
              </div>

              {modalDetalhes.intranet_erro && (
                <div className="text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 p-2 rounded">
                  <strong>Última falha de comunicação:</strong> {modalDetalhes.intranet_erro}
                </div>
              )}

              <div className="pt-2 border-t border-blue-100 dark:border-blue-900/40 flex items-center justify-between">
                {modalDetalhes.status !== 'finalizado' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={enviandoFila}
                    onClick={() => handleEnviarChamadoIndividual(modalDetalhes)}
                  >
                    {enviandoFila ? '⏳ Enviando...' : '📤 Enviar Chamado para Intranet Agora'}
                  </Button>
                ) : (
                  <p className="text-[11px] text-zinc-500 italic">
                    🔒 Chamado finalizado/resolvido. Regra: Chamados já resolvidos não podem ser reenviados por API.
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Origem:</span>
                <span className="font-semibold">{modalDetalhes.origem}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Prioridade:</span>
                <span className="font-semibold">{(modalDetalhes.prioridade || 'media').toUpperCase()}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Tela / URL:</span>
                <span className="font-mono">{modalDetalhes.url_tela || '/'}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Usuário:</span>
                <span>{modalDetalhes.usuario_email}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Data de Registro:</span>
                <span>{new Date(modalDetalhes.data_criacao).toLocaleString('pt-BR')}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-zinc-100 dark:border-zinc-800">
                <span className="text-zinc-500">Navegador:</span>
                <span className="text-zinc-400 truncate max-w-xs">{modalDetalhes.navegador}</span>
              </div>
            </div>

            <div>
              <label className="text-xs font-bold text-zinc-500 uppercase">Mensagem de Erro:</label>
              <div className="bg-red-50 dark:bg-red-950/30 border-l-4 border-red-500 p-3 rounded text-xs text-red-700 dark:text-red-300 mt-1">
                {modalDetalhes.mensagem || 'Sem mensagem adicional'}
              </div>
            </div>

            {modalDetalhes.stack && (
              <div>
                <label className="text-xs font-bold text-zinc-500 uppercase">Stack Trace:</label>
                <pre className="json-code-box max-h-40 overflow-auto text-xs p-3 rounded bg-zinc-900 text-zinc-100 mt-1">
                  {modalDetalhes.stack}
                </pre>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* MODAL 3: Novo Chamado Manual */}
      <Modal
        isOpen={modalNovoManual}
        onClose={() => setModalNovoManual(false)}
        title="Abrir Novo Chamado Manual"
        size="md"
        footer={
          <>
            <Button
              type="button"
              variant="secondary"
              onClick={() => setModalNovoManual(false)}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              form="form-novo-chamado-manual"
              variant="primary"
              disabled={enviandoFila}
            >
              {enviandoFila ? 'Enviando...' : 'Salvar e Enviar para Intranet'}
            </Button>
          </>
        }
      >
        <form id="form-novo-chamado-manual" onSubmit={handleSalvarManual} className="space-y-4">
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 p-3 rounded-lg text-xs text-blue-800 dark:text-blue-300">
            ℹ️ O chamado será registrado e enviado via API para a <strong>Central de Chamados Intranet</strong> com o identificador de app <strong>GH Relatórios</strong>. Ao ser recebido com sucesso pela Intranet, o chamado será automaticamente declarado como concluído localmente.
          </div>

          <Input
            label="Título do Chamado *"
            required
            placeholder="Ex: Falha ao carregar modelo de etiqueta Zebra"
            value={formManual.titulo}
            onChange={e => setFormManual({ ...formManual, titulo: e.target.value })}
          />

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Categoria
              </label>
              <select
                value={formManual.categoria}
                onChange={e => setFormManual({ ...formManual, categoria: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              >
                <option value="Relatórios e Impressão">Relatórios e Impressão</option>
                <option value="Operacional">Operacional</option>
                <option value="Fiscal">Fiscal</option>
                <option value="Sistema">Sistema</option>
                <option value="TI / Infraestrutura">TI / Infraestrutura</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                Prioridade
              </label>
              <select
                value={formManual.prioridade}
                onChange={e => setFormManual({ ...formManual, prioridade: e.target.value })}
                className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100"
              >
                <option value="baixa">Baixa</option>
                <option value="media">Média</option>
                <option value="alta">Alta</option>
                <option value="critica">Crítica (Notificação Emergencial)</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              Descrição / Detalhes do Problema *
            </label>
            <textarea
              required
              rows={4}
              placeholder="Descreva o que ocorreu, passos para reproduzir ou o que precisa ser ajustado..."
              value={formManual.mensagem}
              onChange={e => setFormManual({ ...formManual, mensagem: e.target.value })}
              className="w-full rounded-lg border border-zinc-300 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3.5 py-2 text-sm text-zinc-900 dark:text-zinc-100"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
