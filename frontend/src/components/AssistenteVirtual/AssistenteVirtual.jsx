import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import { Sparkles, X, Send, Compass } from 'lucide-react';
import {
  QUICK_SUGGESTIONS,
  getAccessibleTours,
  generateAssistantReply
} from './assistantKnowledge';
import GuidedTourOverlay from './GuidedTourOverlay';

/**
 * Renderiza formatação simples (**negrito** e *itálico*) nas mensagens da assistente.
 */
function FormattedMessage({ text }) {
  const lines = text.split('\n');
  return (
    <div className="space-y-1.5 text-[13.5px] leading-relaxed">
      {lines.map((line, idx) => {
        if (!line.trim()) return <div key={idx} className="h-1" />;
        const parts = line.split(/(\*\*[^*]+\*\*|\*[^*]+\*)/g);
        return (
          <p key={idx}>
            {parts.map((part, i) => {
              if (part.startsWith('**') && part.endsWith('**')) {
                return (
                  <strong key={i} className="font-semibold text-zinc-900">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              if (part.startsWith('*') && part.endsWith('*')) {
                return (
                  <em key={i} className="italic text-zinc-700">
                    {part.slice(1, -1)}
                  </em>
                );
              }
              return <React.Fragment key={i}>{part}</React.Fragment>;
            })}
          </p>
        );
      })}
    </div>
  );
}

export default function AssistenteVirtual({ currentUser, userProfile }) {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('chat'); // 'chat' | 'guides'
  const [selectedCategory, setSelectedCategory] = useState('Todos');
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [activeTour, setActiveTour] = useState(null);

  const messagesEndRef = useRef(null);

  const userName = currentUser?.displayName || currentUser?.nome || currentUser?.email || '';
  const firstName = userName ? userName.split(' ')[0] : '';

  const [messages, setMessages] = useState([
    {
      id: 'welcome-msg',
      sender: 'ai',
      text: `Olá${firstName ? `, ${firstName}` : ''}! Sou a Assistente Virtual do **GHRelatórios**.\n\nPode tirar qualquer dúvida sobre o sistema comigo ou pedir para iniciar uma instrução guiada na tela.`
    }
  ]);

  const accessibleTours = useMemo(() => getAccessibleTours(userProfile), [userProfile]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(accessibleTours.map((t) => t.category)));
    return ['Todos', ...unique];
  }, [accessibleTours]);

  const filteredTours = useMemo(() => {
    if (selectedCategory === 'Todos') return accessibleTours;
    return accessibleTours.filter((t) => t.category === selectedCategory);
  }, [accessibleTours, selectedCategory]);

  const visibleSuggestions = useMemo(() => {
    const isAdmin = Boolean(userProfile?.isAdmin);
    const telas = userProfile?.telas_acesso || [];
    return QUICK_SUGGESTIONS.filter(
      (s) => !s.permission || isAdmin || telas.includes(s.permission)
    );
  }, [userProfile]);

  // Auto-apresentação no primeiro login do usuário
  useEffect(() => {
    if (!currentUser || !userProfile) return;
    const userKey = currentUser.uid || currentUser.email || 'default';
    const storageKey = `gh_onboarding_done_${userKey}`;

    if (!localStorage.getItem(storageKey)) {
      const welcomeTour = accessibleTours.find((t) => t.isWelcome);
      if (welcomeTour) {
        const timer = setTimeout(() => {
          setActiveTour(welcomeTour);
        }, 700);
        return () => clearTimeout(timer);
      }
    }
  }, [currentUser, userProfile, accessibleTours]);

  // Rola o chat para a última mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, isOpen, activeTab]);

  const markOnboardingDone = () => {
    if (!currentUser) return;
    const userKey = currentUser.uid || currentUser.email || 'default';
    localStorage.setItem(`gh_onboarding_done_${userKey}`, 'true');
  };

  const handleStartTour = (tourOrId) => {
    const tour =
      typeof tourOrId === 'string'
        ? accessibleTours.find((t) => t.id === tourOrId)
        : tourOrId;
    if (!tour) return;
    setIsOpen(false);
    setActiveTour(tour);
  };

  const handleCloseTour = () => {
    if (activeTour?.isWelcome) markOnboardingDone();
    setActiveTour(null);
  };

  const handleCompleteTour = (tour) => {
    if (tour?.isWelcome) markOnboardingDone();
    setActiveTour(null);
  };

  const sendQuestion = (questionText) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: trimmed
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputValue('');
    setIsTyping(true);

    setTimeout(() => {
      const reply = generateAssistantReply(trimmed, {
        pathname: location.pathname,
        userProfile,
        userName
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ai',
          text: reply.text,
          suggestedTourId: reply.suggestedTourId
        }
      ]);
      setIsTyping(false);
    }, 380);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendQuestion(inputValue);
  };

  return (
    <>
      {/* Overlay de Instrução Guiada na Tela */}
      {activeTour && (
        <GuidedTourOverlay
          tour={activeTour}
          onClose={handleCloseTour}
          onComplete={handleCompleteTour}
        />
      )}

      {/* Janela Flutuante da Assistente Virtual */}
      {isOpen && (
        <div
          className="fixed bottom-24 right-5 z-50 flex w-[385px] max-w-[calc(100vw-2rem)] h-[590px] max-h-[calc(100vh-7.5rem)] flex-col overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-2xl"
          role="dialog"
          aria-label="Assistente Virtual GHRelatórios"
        >
          {/* Cabeçalho Azul Corporativo */}
          <div className="flex items-center justify-between bg-[#002972] px-4 py-3.5 text-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/20">
                <Sparkles className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-sm font-bold leading-tight">Assistente GHRelatórios</h2>
                <p className="text-[11px] text-white/80">Online • Guia Interativo &amp; Dúvidas</p>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              aria-label="Fechar assistente"
              className="rounded-lg p-1.5 text-white/80 hover:bg-white/15 hover:text-white transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Abas: Chat de Dúvidas | Instruções Guiadas */}
          <div className="grid grid-cols-2 gap-1 border-b border-zinc-200 bg-zinc-50 p-1.5 shrink-0">
            <button
              onClick={() => setActiveTab('chat')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                activeTab === 'chat'
                  ? 'bg-white text-[#002972] shadow-sm border border-zinc-200/80'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              Chat de Dúvidas
            </button>
            <button
              onClick={() => setActiveTab('guides')}
              className={`flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-all ${
                activeTab === 'guides'
                  ? 'bg-white text-amber-600 shadow-sm border border-zinc-200/80'
                  : 'text-zinc-600 hover:text-zinc-900'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              Instruções Guiadas
              <span className="rounded-full bg-amber-100 px-1.5 py-0.5 text-[10px] font-extrabold text-amber-700">
                {accessibleTours.length}
              </span>
            </button>
          </div>

          {/* CONTEÚDO DA ABA 1: CHAT DE DÚVIDAS */}
          {activeTab === 'chat' && (
            <>
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-white">
                {messages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-2.5 ${
                      msg.sender === 'user' ? 'justify-end' : 'justify-start'
                    }`}
                  >
                    {msg.sender === 'ai' && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 border border-zinc-200 text-[10px] font-extrabold text-[#002972]">
                        AI
                      </div>
                    )}

                    <div
                      className={`max-w-[82%] rounded-2xl px-3.5 py-2.5 ${
                        msg.sender === 'user'
                          ? 'bg-[#002972] text-white rounded-br-sm text-[13.5px]'
                          : 'bg-zinc-100 text-zinc-800 rounded-tl-sm border border-zinc-200/60'
                      }`}
                    >
                      {msg.sender === 'ai' ? (
                        <>
                          <FormattedMessage text={msg.text} />
                          {msg.suggestedTourId && (
                            <button
                              onClick={() => handleStartTour(msg.suggestedTourId)}
                              className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-3 py-2 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400 active:scale-[0.98] transition-all"
                            >
                              <Compass className="h-3.5 w-3.5" />
                              Iniciar Guia na Tela
                            </button>
                          )}
                        </>
                      ) : (
                        <p className="leading-relaxed">{msg.text}</p>
                      )}
                    </div>
                  </div>
                ))}

                {/* Sugestões rápidas no início da conversa */}
                {messages.length === 1 && (
                  <div className="pt-1 flex flex-wrap gap-2">
                    {visibleSuggestions.map((sug, idx) => (
                      <button
                        key={idx}
                        onClick={() => sendQuestion(sug.text)}
                        className="rounded-full border border-zinc-200 bg-white px-3 py-1.5 text-left text-xs font-medium text-zinc-700 shadow-xs hover:border-[#002972]/40 hover:bg-blue-50/50 hover:text-[#002972] transition-all"
                      >
                        {sug.text}
                      </button>
                    ))}
                  </div>
                )}

                {isTyping && (
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-100 border border-zinc-200 text-[10px] font-extrabold text-[#002972]">
                      AI
                    </div>
                    <div className="rounded-2xl bg-zinc-100 px-3.5 py-2 text-xs text-zinc-500">
                      Pensando na melhor resposta...
                    </div>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Barra de Entrada do Chat */}
              <form
                onSubmit={handleSubmit}
                className="flex items-center gap-2 border-t border-zinc-200 bg-white p-3 shrink-0"
              >
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="Pergunte sobre qualquer processo ou ferramenta..."
                  className="flex-1 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 py-2.5 text-xs text-zinc-800 placeholder:text-zinc-400 focus:border-[#002972] focus:bg-white focus:outline-none transition-all"
                />
                <button
                  type="submit"
                  disabled={!inputValue.trim() || isTyping}
                  aria-label="Enviar pergunta"
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#002972] text-white shadow-sm hover:bg-[#003594] disabled:opacity-40 active:scale-95 transition-all"
                >
                  <Send className="h-4 w-4" />
                </button>
              </form>
            </>
          )}

          {/* CONTEÚDO DA ABA 2: INSTRUÇÕES GUIADAS */}
          {activeTab === 'guides' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-zinc-50/60">
              {/* Banner explicativo âmbar */}
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3.5">
                <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800 mb-1">
                  <Compass className="h-4 w-4 text-amber-600" />
                  Instruções Guiadas na Prática:
                </div>
                <p className="text-xs text-amber-900/85 leading-relaxed">
                  Ao escolher um guia abaixo, a assistente colocará{' '}
                  <strong className="font-bold">círculos luminosos ao redor de onde você deve clicar</strong> e
                  explicará passo a passo de forma simples e leiga.
                </p>
              </div>

              {/* Filtros de Categoria */}
              <div className="flex flex-wrap gap-1.5">
                {categories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition-all ${
                      selectedCategory === cat
                        ? 'bg-amber-500 text-white shadow-xs'
                        : 'bg-zinc-200/70 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {/* Lista de Cartões de Guias */}
              <div className="space-y-3">
                {filteredTours.map((tour) => (
                  <div
                    key={tour.id}
                    className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-xs hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-amber-700 border border-amber-200/70">
                        {tour.category}
                      </span>
                      <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600 shrink-0">
                        {tour.steps.length} passos
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-[#002972] mb-1 leading-snug">
                      {tour.title}
                    </h3>
                    <p className="text-xs text-zinc-600 leading-relaxed mb-3">
                      {tour.description}
                    </p>

                    <button
                      onClick={() => handleStartTour(tour)}
                      className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-amber-600 active:scale-[0.98] transition-all"
                    >
                      <Compass className="h-4 w-4" />
                      Iniciar Guia na Tela
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Botão Flutuante (FAB) no canto inferior direito */}
      <button
        data-tour="assistant-fab"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? 'Fechar Assistente Virtual' : 'Abrir Assistente Virtual'}
        title="Assistente Virtual e Instruções Guiadas"
        className="fixed bottom-5 right-5 z-50 flex h-14 w-14 items-center justify-center rounded-full bg-[#002972] text-white shadow-xl ring-4 ring-white/80 hover:bg-[#003594] hover:scale-105 active:scale-95 transition-all"
      >
        {isOpen ? <X className="h-6 w-6" /> : <Sparkles className="h-6 w-6" />}
      </button>
    </>
  );
}
