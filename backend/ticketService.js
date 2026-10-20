const fs = require('fs');
const path = require('path');
const emailService = require('./emailService');
const auditService = require('./auditService');

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) {
    try { fs.mkdirSync(DATA_DIR, { recursive: true }); } catch (e) { /* ignore */ }
}

const TICKETS_FILE = path.join(DATA_DIR, 'chamados.json');

function readTicketsSafe() {
    try {
        if (fs.existsSync(TICKETS_FILE)) {
            const content = fs.readFileSync(TICKETS_FILE, 'utf8');
            return JSON.parse(content);
        }
    } catch (e) {
        console.warn('[ticketService] Erro ao ler chamados.json:', e.message);
    }
    return [];
}

function writeTicketsSafe(data) {
    try {
        fs.writeFileSync(TICKETS_FILE, JSON.stringify(data, null, 2), 'utf8');
    } catch (e) {
        console.warn('[ticketService] Erro ao salvar chamados.json:', e.message);
    }
}

// Gerar número de protocolo sequencial legível
function gerarProtocolo(contador = 1) {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const dia = String(hoje.getDate()).padStart(2, '0');
    const randomSuffix = Math.floor(1000 + Math.random() * 9000);
    return `CHM-${ano}${mes}${dia}-${randomSuffix}`;
}

// Configuração da API de Chamados da Intranet GH (Multi-App)
const INTRANET_API_URL = process.env.INTRANET_API_URL || 'https://intranet.ghlogistica.com.br/api/tickets/incoming';
const SOURCE_APP_NAME = 'GH Relatórios';

// Status válidos permitidos (conforme especificação)
const STATUS_VALIDOS = ['a_fazer', 'em_andamento', 'finalizado'];

// Enviar Chamado para o App Intranet via API
async function despacharParaIntranet(chamado) {
    // Regra estrita: O que estiver como resolvido não permitir enviar por api
    if (chamado.status === 'finalizado') {
        throw new Error(`O chamado ${chamado.protocolo} já está com status 'finalizado' (resolvido) e não pode ser reenviado para a API.`);
    }

    const payload = {
        sourceApp: SOURCE_APP_NAME,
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
            email: chamado.usuario_email || 'suporte@ghlogistica.com.br',
            phone: chamado.usuario_telefone || '',
            userId: chamado.usuario_id || chamado.usuario_email || 'GH-REL'
        },
        deviceInfo: chamado.navegador || 'Web Browser / GH Relatórios'
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
        const response = await fetch(INTRANET_API_URL, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'User-Agent': 'GH-Relatorios-Client/1.0'
            },
            body: JSON.stringify(payload),
            signal: controller.signal
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            const erroMsg = data.error || data.message || `Erro HTTP ${response.status} ao comunicar com a Intranet.`;
            throw new Error(erroMsg);
        }

        return {
            sucesso: true,
            intranetTicketId: data.intranetTicketId || null,
            originTicketNumber: data.originTicketNumber || chamado.protocolo,
            message: data.message || 'Chamado recebido com sucesso pela Intranet.',
            data
        };
    } finally {
        clearTimeout(timeout);
    }
}

// Criar Chamado (Automático ou Manual)
async function criarChamado(dados, db = null) {
    const todos = readTicketsSafe();
    const agora = new Date().toISOString();

    // Deduplicação inteligente de erros automáticos:
    // Se o mesmo erro (mesma mensagem + mesma tela) ocorreu nos últimos 30 segundos,
    // apenas incrementa o contador de ocorrências para evitar flood no banco e na caixa de e-mail.
    if (dados.origem === 'AUTOMATICO' && dados.mensagem) {
        const trintaSegundosAtras = new Date(Date.now() - 30 * 1000).toISOString();
        const existente = todos.find(c => 
            c.mensagem === dados.mensagem &&
            c.url_tela === dados.url_tela &&
            c.status !== 'finalizado' &&
            c.data_atualizacao >= trintaSegundosAtras
        );

        if (existente) {
            existente.ocorrencias = (existente.ocorrencias || 1) + 1;
            existente.data_atualizacao = agora;
            writeTicketsSafe(todos);
            return { ...existente, deduplicado: true };
        }
    }

    const protocolo = dados.protocolo || gerarProtocolo(todos.length + 1);

    const novoChamado = {
        id: 'chm_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6),
        protocolo,
        titulo: dados.titulo || `Falha capturada em ${dados.url_tela || 'sistema'}`,
        mensagem: dados.mensagem || '',
        stack: dados.stack || '',
        origem: dados.origem || 'AUTOMATICO', // 'AUTOMATICO' ou 'MANUAL'
        tipo_erro: dados.tipo_erro || 'RUNTIME_JAVASCRIPT',
        categoria: dados.categoria || 'Relatórios e Impressão',
        status: 'a_fazer', // Fila inicial
        prioridade: dados.prioridade || (dados.origem === 'AUTOMATICO' ? 'alta' : 'media'),
        usuario_email: dados.usuario_email || 'Não autenticado',
        usuario_nome: dados.usuario_nome || '',
        usuario_id: dados.usuario_id || '',
        usuario_telefone: dados.usuario_telefone || '',
        url_tela: dados.url_tela || '/',
        navegador: dados.navegador || '',
        ocorrencias: 1,
        observacoes: dados.observacoes || '',
        data_criacao: agora,
        data_atualizacao: agora,
        data_envio_intranet: null,
        intranet_ticket_id: null,
        intranet_status: 'PENDENTE_ENVIO',
        intranet_erro: null,
        intranet_resposta: null
    };

    // Tentar envio imediato por API para o app Intranet
    try {
        const resultadoEnvio = await despacharParaIntranet(novoChamado);
        if (resultadoEnvio && resultadoEnvio.sucesso) {
            novoChamado.data_envio_intranet = new Date().toISOString();
            novoChamado.intranet_ticket_id = resultadoEnvio.intranetTicketId;
            novoChamado.intranet_status = 'ENVIADO';
            novoChamado.intranet_resposta = resultadoEnvio.message;
            // Ao receber o ok do outro app como recebido, declara como concluído aqui no GH Relatórios:
            novoChamado.status = 'finalizado';
            console.log(`[ticketService] 🚀 Chamado ${novoChamado.protocolo} enviado com sucesso à Intranet (ID: ${novoChamado.intranet_ticket_id}) e concluído localmente.`);
        }
    } catch (errEnvio) {
        console.warn(`[ticketService] ⚠️ Chamado ${novoChamado.protocolo} registrado na fila local (Aguardando envio para Intranet):`, errEnvio.message);
        novoChamado.intranet_status = 'PENDENTE_ENVIO';
        novoChamado.intranet_erro = errEnvio.message;
        // Permanece como 'a_fazer' na fila local
    }

    // Salvar local
    todos.unshift(novoChamado);
    writeTicketsSafe(todos);

    // Salvar no Firestore se disponível
    if (db) {
        try {
            const ref = await db.collection('chamados').add(novoChamado);
            novoChamado.id = ref.id;
        } catch (e) {
            console.warn('[ticketService] Firestore indisponível para chamados, persistido localmente:', e.message);
        }
    }

    // 1. Auditoria
    try {
        const descricaoAudit = novoChamado.data_envio_intranet
            ? `Chamado ${novoChamado.protocolo} enviado à Central de Chamados Intranet (ID: ${novoChamado.intranet_ticket_id || 'N/A'}) e concluído localmente.`
            : `Chamado ${novoChamado.protocolo} aberto e colocado na fila local (${novoChamado.origem}): ${novoChamado.titulo}`;

        await auditService.registrarAcao({
            tipo_processo: novoChamado.data_envio_intranet ? 'ENVIO_CHAMADO_INTRANET' : 'ABERTURA_CHAMADO',
            descricao: descricaoAudit,
            usuario_email: novoChamado.usuario_email,
            detalhes: {
                protocolo: novoChamado.protocolo,
                origem: novoChamado.origem,
                prioridade: novoChamado.prioridade,
                url_tela: novoChamado.url_tela,
                data_envio_intranet: novoChamado.data_envio_intranet,
                intranet_ticket_id: novoChamado.intranet_ticket_id,
                intranet_status: novoChamado.intranet_status
            },
            status: 'sucesso'
        }, db);
    } catch (e) {
        // ignore
    }

    // 2. Disparo de E-mail automático para TI e destinatários configurados
    try {
        await emailService.dispararNotificacao('NOVO_CHAMADO', novoChamado, db);
        if (novoChamado.prioridade === 'critica') {
            await emailService.dispararNotificacao('ERRO_CRITICO', novoChamado, db);
        }
    } catch (errEmail) {
        console.error('[ticketService] Erro ao disparar e-mail de novo chamado:', errEmail.message);
    }

    return novoChamado;
}

// Listar Chamados com Filtros
async function listarChamados(filtros = {}, db = null) {
    let chamados = [];

    if (db) {
        try {
            const snap = await db.collection('chamados').orderBy('data_criacao', 'desc').get();
            if (!snap.empty) {
                chamados = snap.docs.map(d => ({ id: d.id, ...d.data() }));
            }
        } catch (e) {
            // fallback local
        }
    }

    if (chamados.length === 0) {
        chamados = readTicketsSafe();
    }

    const { status, prioridade, origem, busca, data_inicio, data_fim, usuario_email } = filtros;

    let resultado = chamados;

    if (status && status !== 'todos') {
        if (status === 'finalizado') {
            resultado = resultado.filter(c => c.status === 'finalizado' || Boolean(c.data_envio_intranet));
        } else if (status === 'a_fazer') {
            resultado = resultado.filter(c => c.status === 'a_fazer' && !c.data_envio_intranet);
        } else {
            resultado = resultado.filter(c => c.status === status && !c.data_envio_intranet);
        }
    }

    if (prioridade && prioridade !== 'todas') {
        resultado = resultado.filter(c => c.prioridade === prioridade);
    }

    if (origem && origem !== 'todas') {
        resultado = resultado.filter(c => c.origem === origem);
    }

    if (usuario_email && usuario_email !== 'todos') {
        resultado = resultado.filter(c => c.usuario_email && c.usuario_email.toLowerCase().includes(usuario_email.toLowerCase()));
    }

    if (data_inicio) {
        const dIni = new Date(data_inicio);
        resultado = resultado.filter(c => new Date(c.data_criacao) >= dIni);
    }

    if (data_fim) {
        const dFim = new Date(data_fim);
        dFim.setHours(23, 59, 59, 999);
        resultado = resultado.filter(c => new Date(c.data_criacao) <= dFim);
    }

    if (busca) {
        const b = busca.toLowerCase();
        resultado = resultado.filter(c => 
            (c.protocolo && c.protocolo.toLowerCase().includes(b)) ||
            (c.titulo && c.titulo.toLowerCase().includes(b)) ||
            (c.mensagem && c.mensagem.toLowerCase().includes(b)) ||
            (c.url_tela && c.url_tela.toLowerCase().includes(b)) ||
            (c.usuario_email && c.usuario_email.toLowerCase().includes(b))
        );
    }

    return resultado;
}

// Obter Resumo de Chamados por Status (KPIs)
async function obterResumoChamados(db = null) {
    const chamados = await listarChamados({}, db);

    const resumo = {
        total: chamados.length,
        a_fazer: 0,
        em_andamento: 0,
        finalizado: 0,
        automaticos: 0,
        manuais: 0,
        criticos: 0
    };

    chamados.forEach(c => {
        const isFinalizado = c.status === 'finalizado' || Boolean(c.data_envio_intranet);
        if (isFinalizado) {
            resumo.finalizado++;
        } else if (c.status === 'a_fazer') {
            resumo.a_fazer++;
        } else if (c.status === 'em_andamento') {
            resumo.em_andamento++;
        }

        if (c.origem === 'AUTOMATICO') resumo.automaticos++;
        else resumo.manuais++;

        if (c.prioridade === 'critica') resumo.criticos++;
    });

    resumo.pendentes_envio = chamados.filter(c => c.status !== 'finalizado').length;
    resumo.enviados_intranet = chamados.filter(c => Boolean(c.data_envio_intranet)).length;

    return resumo;
}

// Atualizar Chamado Individual
async function atualizarChamado(id, dados, usuarioEmail = '', db = null) {
    const todos = readTicketsSafe();
    const index = todos.findIndex(c => c.id === id);

    let chamadoExistente = index !== -1 ? todos[index] : null;
    let docRefFirestore = null;

    if (!chamadoExistente && db) {
        try {
            const docRef = db.collection('chamados').doc(id);
            const docSnap = await docRef.get();
            if (docSnap.exists) {
                chamadoExistente = { id: docSnap.id, ...docSnap.data() };
                docRefFirestore = docRef;
            } else {
                const querySnap = await db.collection('chamados').where('id', '==', id).limit(1).get();
                if (!querySnap.empty) {
                    docRefFirestore = querySnap.docs[0].ref;
                    chamadoExistente = { id: querySnap.docs[0].id, ...querySnap.docs[0].data() };
                }
            }
        } catch (e) {
            console.warn('[ticketService] Erro ao buscar chamado no Firestore:', e.message);
        }
    }

    if (!chamadoExistente) {
        throw new Error('Chamado não encontrado');
    }

    const statusAnterior = chamadoExistente.status;
    const agora = new Date().toISOString();
    const atualizado = {
        ...chamadoExistente,
        ...dados,
        data_atualizacao: agora
    };

    // Validação de status
    if (dados.status && !STATUS_VALIDOS.includes(dados.status)) {
        throw new Error(`Status inválido. Deve ser um de: ${STATUS_VALIDOS.join(', ')}`);
    }

    if (index !== -1) {
        todos[index] = atualizado;
        writeTicketsSafe(todos);
    }

    if (db) {
        try {
            if (docRefFirestore) {
                await docRefFirestore.set(atualizado, { merge: true });
            } else {
                await db.collection('chamados').doc(id).set(atualizado, { merge: true });
            }
        } catch (e) {
            console.warn('[ticketService] Erro ao salvar atualização no Firestore:', e.message);
        }
    }

    // Se o status mudou, registrar e disparar notificação
    if (dados.status && dados.status !== statusAnterior) {
        await auditService.registrarAcao({
            tipo_processo: 'ATUALIZACAO_CHAMADO',
            descricao: `Status do chamado ${atualizado.protocolo || id} alterado de '${statusAnterior}' para '${dados.status}'`,
            usuario_email: usuarioEmail || atualizado.usuario_email,
            detalhes: {
                id,
                protocolo: atualizado.protocolo,
                status_anterior: statusAnterior,
                status_novo: dados.status
            }
        }, db);

        // Notificação de e-mail de mudança de status
        try {
            await emailService.dispararNotificacao('CHAMADO_STATUS_ALTERADO', {
                ...atualizado,
                status_anterior: statusAnterior
            }, db);
        } catch (e) {
            // ignore
        }
    }

    return atualizado;
}

// Alterar Status em Lote de Múltiplos Chamados
async function alterarStatusEmLote(ids, novoStatus, usuarioEmail = '', db = null) {
    if (!Array.isArray(ids) || ids.length === 0) {
        throw new Error('Nenhum chamado informado para alteração em lote.');
    }

    if (!STATUS_VALIDOS.includes(novoStatus)) {
        throw new Error(`Status inválido: ${novoStatus}. Use: ${STATUS_VALIDOS.join(', ')}`);
    }

    const todos = readTicketsSafe();
    const agora = new Date().toISOString();
    const chamadosModificados = [];

    todos.forEach(c => {
        if (ids.includes(c.id)) {
            const statusAntigo = c.status;
            c.status = novoStatus;
            c.data_atualizacao = agora;
            chamadosModificados.push({ ...c, status_anterior: statusAntigo });
        }
    });

    writeTicketsSafe(todos);

    if (db) {
        try {
            const batch = db.batch();
            for (const id of ids) {
                const docRef = db.collection('chamados').doc(id);
                batch.set(docRef, {
                    status: novoStatus,
                    data_atualizacao: agora
                }, { merge: true });
            }
            await batch.commit();
        } catch (e) {
            console.warn('[ticketService] Erro ao atualizar lote no Firestore:', e.message);
        }
    }

    // Registrar ação em lote na Auditoria
    await auditService.registrarAcao({
        tipo_processo: 'ATUALIZACAO_CHAMADO_LOTE',
        descricao: `Alteração em lote: ${ids.length} chamado(s) atualizado(s) para status '${novoStatus}'`,
        usuario_email: usuarioEmail || 'Sistema',
        detalhes: {
            quantidade: ids.length,
            ids,
            novo_status: novoStatus
        }
    }, db);

    // Disparar notificação por e-mail para a equipe
    if (chamadosModificados.length > 0) {
        try {
            await emailService.dispararNotificacao('CHAMADO_STATUS_ALTERADO', {
                protocolo: `${chamadosModificados.length} chamados em lote`,
                titulo: `Atualização em lote para status '${novoStatus}'`,
                status: novoStatus,
                usuario_email: usuarioEmail,
                url_tela: '/chamados'
            }, db);
        } catch (e) {
            // ignore
        }
    }

    return {
        success: true,
        quantidade_atualizada: chamadosModificados.length,
        novo_status: novoStatus
    };
}

// Excluir Chamado
async function excluirChamado(id, usuarioEmail = '', db = null) {
    const todos = readTicketsSafe();
    const ticket = todos.find(c => c.id === id);
    const filtrados = todos.filter(c => c.id !== id);

    writeTicketsSafe(filtrados);

    if (db) {
        try {
            await db.collection('chamados').doc(id).delete();
        } catch (e) {
            // ignore
        }
    }

    if (ticket) {
        await auditService.registrarAcao({
            tipo_processo: 'EXCLUSAO_CHAMADO',
            descricao: `Chamado ${ticket.protocolo} excluído`,
            usuario_email: usuarioEmail,
            detalhes: { id, protocolo: ticket.protocolo }
        }, db);
    }

    return { success: true };
}

// Excluir Múltiplos Chamados em Lote
async function excluirEmLote(ids, usuarioEmail = '', db = null) {
    if (!Array.isArray(ids) || ids.length === 0) {
        throw new Error('Nenhum chamado informado para exclusão.');
    }

    const todos = readTicketsSafe();
    const filtrados = todos.filter(c => !ids.includes(c.id));
    writeTicketsSafe(filtrados);

    if (db) {
        try {
            const batch = db.batch();
            for (const id of ids) {
                batch.delete(db.collection('chamados').doc(id));
            }
            await batch.commit();
        } catch (e) {
            // ignore
        }
    }

    await auditService.registrarAcao({
        tipo_processo: 'EXCLUSAO_CHAMADO_LOTE',
        descricao: `Exclusão em lote de ${ids.length} chamado(s)`,
        usuario_email: usuarioEmail,
        detalhes: { ids, quantidade: ids.length }
    }, db);

    return { success: true, quantidade_excluida: ids.length };
}

// Enviar Chamado Individual para a Intranet
async function enviarChamadoIndividualParaIntranet(id, usuarioEmail = '', db = null) {
    const todos = readTicketsSafe();
    const index = todos.findIndex(c => c.id === id);

    if (index === -1) {
        throw new Error('Chamado não encontrado.');
    }

    const chamado = todos[index];

    // Regra estrita: O que estiver como resolvido não permitir enviar por api!
    if (chamado.status === 'finalizado') {
        throw new Error(`O chamado ${chamado.protocolo} já está com status 'finalizado' (resolvido) e não pode ser reenviado para a API.`);
    }

    const resultadoEnvio = await despacharParaIntranet(chamado);
    const agora = new Date().toISOString();

    chamado.data_envio_intranet = agora;
    chamado.intranet_ticket_id = resultadoEnvio.intranetTicketId;
    chamado.intranet_status = 'ENVIADO';
    chamado.intranet_resposta = resultadoEnvio.message;
    chamado.intranet_erro = null;
    // Ao receber o ok da Intranet, declara como concluído (finalizado) aqui no app
    chamado.status = 'finalizado';
    chamado.data_atualizacao = agora;

    todos[index] = chamado;
    writeTicketsSafe(todos);

    if (db) {
        try {
            await db.collection('chamados').doc(id).set(chamado, { merge: true });
        } catch (e) {
            // ignore
        }
    }

    // Auditoria
    await auditService.registrarAcao({
        tipo_processo: 'ENVIO_CHAMADO_INTRANET',
        descricao: `Chamado ${chamado.protocolo} enviado com sucesso à Central de Chamados Intranet (ID: ${chamado.intranet_ticket_id || 'N/A'}) e concluído localmente.`,
        usuario_email: usuarioEmail || chamado.usuario_email,
        detalhes: {
            id,
            protocolo: chamado.protocolo,
            intranet_ticket_id: chamado.intranet_ticket_id,
            data_envio_intranet: chamado.data_envio_intranet
        },
        status: 'sucesso'
    }, db);

    return chamado;
}

// Enviar Chamados da Fila para a Intranet (com suporte a lote de IDs ou todos os pendentes)
async function enviarFilaParaIntranet({ ids, usuario_email } = {}, db = null) {
    const todos = readTicketsSafe();

    // Filtra chamados alvo
    let chamadosAlvo = [];
    if (Array.isArray(ids) && ids.length > 0) {
        chamadosAlvo = todos.filter(c => ids.includes(c.id));
    } else {
        // Enviar todos os chamados pendentes da fila (que não estão finalizados)
        chamadosAlvo = todos.filter(c => c.status !== 'finalizado');
    }

    if (chamadosAlvo.length === 0) {
        return {
            success: true,
            total: 0,
            enviados: 0,
            falhas: 0,
            ignorados_resolvidos: 0,
            mensagem: 'Nenhum chamado pendente encontrado para envio na fila.'
        };
    }

    // Separar os já finalizados/resolvidos dos pendentes:
    // Regra: "o que estiver como resolvido não permitir enviar por api"
    const resolvidosIgnorados = chamadosAlvo.filter(c => c.status === 'finalizado');
    const pendentesParaEnviar = chamadosAlvo.filter(c => c.status !== 'finalizado');

    if (pendentesParaEnviar.length === 0) {
        return {
            success: false,
            total: chamadosAlvo.length,
            enviados: 0,
            falhas: 0,
            ignorados_resolvidos: resolvidosIgnorados.length,
            mensagem: `Os ${resolvidosIgnorados.length} chamado(s) selecionado(s) já estão com status 'finalizado' (resolvidos). Regra: chamados resolvidos não podem ser enviados por API.`
        };
    }

    let enviadosCount = 0;
    let falhasCount = 0;
    const detalhes = [];

    for (const chamado of pendentesParaEnviar) {
        try {
            const res = await despacharParaIntranet(chamado);
            const agora = new Date().toISOString();
            chamado.data_envio_intranet = agora;
            chamado.intranet_ticket_id = res.intranetTicketId;
            chamado.intranet_status = 'ENVIADO';
            chamado.intranet_resposta = res.message;
            chamado.intranet_erro = null;
            chamado.status = 'finalizado';
            chamado.data_atualizacao = agora;
            enviadosCount++;

            detalhes.push({
                id: chamado.id,
                protocolo: chamado.protocolo,
                sucesso: true,
                intranetTicketId: res.intranetTicketId
            });
        } catch (err) {
            chamado.intranet_status = 'ERRO_ENVIO';
            chamado.intranet_erro = err.message;
            chamado.data_atualizacao = new Date().toISOString();
            falhasCount++;

            detalhes.push({
                id: chamado.id,
                protocolo: chamado.protocolo,
                sucesso: false,
                erro: err.message
            });
        }
    }

    writeTicketsSafe(todos);

    if (db) {
        try {
            const batch = db.batch();
            for (const c of pendentesParaEnviar) {
                const docRef = db.collection('chamados').doc(c.id);
                batch.set(docRef, c, { merge: true });
            }
            await batch.commit();
        } catch (e) {
            console.warn('[ticketService] Erro ao sincronizar lote enviado no Firestore:', e.message);
        }
    }

    // Auditoria
    await auditService.registrarAcao({
        tipo_processo: 'ENVIO_FILA_CHAMADOS_INTRANET',
        descricao: `Envio de chamados em fila para Central de Chamados Intranet: ${enviadosCount} enviado(s) com sucesso, ${falhasCount} falha(s), ${resolvidosIgnorados.length} ignorado(s) por já estarem resolvidos.`,
        usuario_email: usuario_email || 'Sistema',
        detalhes: {
            total_processados: pendentesParaEnviar.length,
            enviados: enviadosCount,
            falhas: falhasCount,
            ignorados_resolvidos: resolvidosIgnorados.length,
            detalhes
        },
        status: falhasCount === 0 ? 'sucesso' : 'parcial'
    }, db);

    return {
        success: true,
        total: pendentesParaEnviar.length,
        enviados: enviadosCount,
        falhas: falhasCount,
        ignorados_resolvidos: resolvidosIgnorados.length,
        detalhes,
        mensagem: `${enviadosCount} chamado(s) enviado(s) com sucesso para a Central de Chamados Intranet e concluído(s) localmente.${resolvidosIgnorados.length > 0 ? ` (${resolvidosIgnorados.length} já resolvidos não foram reenviados).` : ''}${falhasCount > 0 ? ` (${falhasCount} com erro de conexão).` : ''}`
    };
}

module.exports = {
    criarChamado,
    listarChamados,
    obterResumoChamados,
    atualizarChamado,
    alterarStatusEmLote,
    excluirChamado,
    excluirEmLote,
    enviarChamadoIndividualParaIntranet,
    enviarFilaParaIntranet,
    STATUS_VALIDOS
};
