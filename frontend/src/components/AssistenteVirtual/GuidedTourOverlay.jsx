import React, { useEffect, useState, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Sparkles, X, ArrowLeft, ArrowRight, Check, Info, MousePointerClick } from 'lucide-react';

/**
 * Overlay interativo de Instrução Guiada na Tela.
 * Destaca o elemento-alvo com um halo luminoso âmbar, badge "CLIQUE AQUI!"
 * e um cartão explicativo passo a passo em linguagem simples.
 */
export default function GuidedTourOverlay({ tour, onClose, onComplete }) {
  const [stepIndex, setStepIndex] = useState(0);
  const [targetRect, setTargetRect] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();

  const steps = tour?.steps || [];
  const currentStep = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  // Reinicia o índice quando trocar de tour
  useEffect(() => {
    setStepIndex(0);
  }, [tour?.id]);

  // Navega automaticamente para a rota do passo se necessário
  useEffect(() => {
    if (!currentStep?.route) return;
    if (location.pathname !== currentStep.route) {
      navigate(currentStep.route);
    }
  }, [currentStep?.route, location.pathname, navigate]);

  const measureTarget = useCallback(() => {
    if (!currentStep?.selector) {
      setTargetRect(null);
      return;
    }

    const el = document.querySelector(currentStep.selector);
    if (!el) {
      setTargetRect(null);
      return;
    }

    const rect = el.getBoundingClientRect();
    // Ignora elementos ocultos (ex: sidebar desktop em tela mobile)
    if (rect.width === 0 && rect.height === 0) {
      setTargetRect(null);
      return;
    }

    // Garante que o elemento esteja visível na tela
    el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });

    const padding = 6;
    setTargetRect({
      top: Math.max(8, rect.top - padding),
      left: Math.max(8, rect.left - padding),
      width: rect.width + padding * 2,
      height: rect.height + padding * 2
    });
  }, [currentStep?.selector]);

  useEffect(() => {
    if (!tour) return;

    // Mede imediatamente e novamente após transição de rota/scroll
    measureTarget();
    const t1 = setTimeout(measureTarget, 180);
    const t2 = setTimeout(measureTarget, 450);

    window.addEventListener('resize', measureTarget);
    window.addEventListener('scroll', measureTarget, true);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener('resize', measureTarget);
      window.removeEventListener('scroll', measureTarget, true);
    };
  }, [tour, stepIndex, location.pathname, measureTarget]);

  // Permite fechar com ESC
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  if (!tour || !currentStep) return null;

  const handleNext = () => {
    if (isLastStep) {
      onComplete?.(tour);
    } else {
      setStepIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    if (stepIndex > 0) {
      setStepIndex((prev) => prev - 1);
    }
  };

  // Calcula posição inteligente do cartão explicativo para nunca cortar fora da tela
  const getCardStyle = () => {
    const cardWidth = Math.min(380, window.innerWidth - 32);
    const cardHeight = 310;
    const margin = 16;

    if (!targetRect) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        width: `${cardWidth}px`
      };
    }

    const spaceBelow = window.innerHeight - (targetRect.top + targetRect.height);
    const spaceRight = window.innerWidth - (targetRect.left + targetRect.width);
    const spaceLeft = targetRect.left;

    // 1. Tenta posicionar abaixo do elemento
    if (spaceBelow >= cardHeight + margin) {
      const left = Math.min(
        Math.max(margin, targetRect.left),
        window.innerWidth - cardWidth - margin
      );
      return {
        top: `${targetRect.top + targetRect.height + 14}px`,
        left: `${left}px`,
        width: `${cardWidth}px`
      };
    }

    // 2. Tenta posicionar à direita do elemento (ótimo para itens da sidebar)
    if (spaceRight >= cardWidth + margin) {
      const top = Math.min(
        Math.max(margin, targetRect.top),
        window.innerHeight - cardHeight - margin
      );
      return {
        top: `${top}px`,
        left: `${targetRect.left + targetRect.width + 16}px`,
        width: `${cardWidth}px`
      };
    }

    // 3. Tenta posicionar à esquerda do elemento (ótimo para o botão da assistente)
    if (spaceLeft >= cardWidth + margin) {
      const top = Math.min(
        Math.max(margin, targetRect.top - 120),
        window.innerHeight - cardHeight - margin
      );
      return {
        top: `${top}px`,
        left: `${targetRect.left - cardWidth - 16}px`,
        width: `${cardWidth}px`
      };
    }

    // 4. Fallback centralizado
    return {
      top: '50%',
      left: '50%',
      transform: 'translate(-50%, -50%)',
      width: `${cardWidth}px`
    };
  };

  return (
    <div className="fixed inset-0 z-[100] pointer-events-auto" role="dialog" aria-modal="true">
      {/* Backdrop escuro quando não há elemento-alvo visível */}
      {!targetRect && (
        <div
          className="fixed inset-0 bg-slate-900/65 backdrop-blur-[2px] transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Recorte luminoso (spotlight) ao redor do elemento-alvo */}
      {targetRect && (
        <>
          <div
            className="fixed rounded-2xl pointer-events-none transition-all duration-300 ease-out ring-4 ring-amber-400 shadow-[0_0_0_9999px_rgba(15,23,42,0.62),0_0_28px_rgba(245,158,11,0.85)]"
            style={{
              top: `${targetRect.top}px`,
              left: `${targetRect.left}px`,
              width: `${targetRect.width}px`,
              height: `${targetRect.height}px`
            }}
          />

          {/* Badge flutuante "CLIQUE AQUI!" */}
          <div
            className="fixed z-[102] pointer-events-none transition-all duration-300 ease-out"
            style={{
              top: `${Math.max(10, targetRect.top - 36)}px`,
              left: `${Math.min(
                window.innerWidth - 150,
                Math.max(12, targetRect.left + targetRect.width / 2 - 66)
              )}px`
            }}
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wide text-slate-950 shadow-lg animate-bounce">
              <MousePointerClick className="h-3.5 w-3.5" />
              CLIQUE AQUI!
            </div>
          </div>
        </>
      )}

      {/* Cartão explicativo da Instrução Guiada */}
      <div
        className="fixed z-[103] rounded-2xl border-2 border-amber-400 bg-white p-5 shadow-2xl transition-all duration-300 ease-out"
        style={getCardStyle()}
      >
        {/* Cabeçalho */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500 border border-amber-200">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-0.5">
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-600">
                  INSTRUÇÃO GUIADA
                </span>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-semibold text-zinc-600">
                  {stepIndex + 1} de {steps.length}
                </span>
              </div>
              <h3 className="text-base font-bold text-zinc-900 leading-snug">
                {currentStep.title}
              </h3>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Fechar guia"
            className="rounded-lg p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Caixa 1: O QUE FAZER AGORA */}
        <div className="mb-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-amber-700 mb-1">
            <MousePointerClick className="h-3.5 w-3.5" />
            O QUE FAZER AGORA:
          </div>
          <p className="text-sm font-semibold text-zinc-800 leading-relaxed">
            {currentStep.actionText}
          </p>
        </div>

        {/* Caixa 2: COMO FUNCIONA E O QUE FAZ */}
        <div className="mb-4 rounded-xl border border-zinc-200 bg-zinc-50 p-3.5">
          <div className="flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wide text-slate-600 mb-1">
            <Info className="h-3.5 w-3.5 text-[#002972]" />
            COMO FUNCIONA E O QUE FAZ:
          </div>
          <p className="text-xs text-zinc-600 leading-relaxed">
            {currentStep.explanationText}
          </p>
        </div>

        {/* Rodapé de Navegação */}
        <div className="flex items-center justify-between pt-2 border-t border-zinc-100">
          <button
            onClick={handlePrev}
            disabled={stepIndex === 0}
            className="inline-flex items-center gap-1 text-xs font-semibold text-zinc-500 hover:text-zinc-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Voltar
          </button>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="text-xs font-semibold text-zinc-500 hover:text-zinc-800 transition-colors"
            >
              Pular Guia
            </button>

            <button
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-sm hover:bg-amber-400 active:scale-95 transition-all"
            >
              {isLastStep ? (
                <>
                  Concluir
                  <Check className="h-3.5 w-3.5" />
                </>
              ) : (
                <>
                  Próximo Passo
                  <ArrowRight className="h-3.5 w-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
