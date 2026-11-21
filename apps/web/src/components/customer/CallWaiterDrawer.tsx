import React, { useState, useEffect } from 'react';
import { X, Bell, Loader2 } from 'lucide-react';

interface CallWaiterDrawerProps {
  isOpen: boolean;
  tableLabel: string;
  onClose: () => void;
  onConfirmCall: (
    reason?: string
  ) => Promise<{ success: boolean; remainingSeconds?: number; error?: string; code?: string }>;
}

export const CallWaiterDrawer: React.FC<CallWaiterDrawerProps> = ({
  isOpen,
  tableLabel,
  onClose,
  onConfirmCall,
}) => {
  const [selectedReason, setSelectedReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cooldown, setCooldown] = useState<number>(0);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  const reasons = [
    'Fazer pedido ao garçom',
    'Guardanapos / Talheres',
    'Molhos / Bebidas',
    'Dúvidas sobre o cardápio',
  ];

  useEffect(() => {
    if (cooldown <= 0) return;
    const interval = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [cooldown]);

  const handleConfirm = async () => {
    if (cooldown > 0 || isSubmitting) return;

    setIsSubmitting(true);
    setFeedbackMessage(null);

    try {
      const res = await onConfirmCall(selectedReason || undefined);
      if (res.success) {
        setFeedbackMessage('Garçom chamado! Já estamos a caminho da sua mesa.');
        setCooldown(60);
        setTimeout(() => {
          onClose();
          setFeedbackMessage(null);
          setSelectedReason('');
        }, 1600);
      } else if (res.remainingSeconds) {
        setCooldown(res.remainingSeconds);
        setFeedbackMessage(`Aguarde ${res.remainingSeconds}s antes de chamar novamente.`);
      } else if (res.error) {
        setFeedbackMessage(res.error);
      }
    } catch (e: any) {
      setFeedbackMessage(e.message || 'Erro ao chamar atendimento');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="call-waiter-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 transition-all duration-150"
    >
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Folha Modal em Liquid Glass */}
      <div className="glass relative z-10 w-full max-w-md rounded-t-[32px] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-apple-glass flex flex-col gap-4 text-white">
        {/* Indicador visual de arraste */}
        <div className="w-10 h-1 bg-white/30 rounded-full mx-auto" />

        {/* Top Header: Mesa e Botão Fechar */}
        <div className="flex items-center justify-between">
          <span className="glass px-3 py-1 rounded-full text-xs font-bold text-white/90">
            {tableLabel}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="glass min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white/80 hover:text-white transition active:scale-95"
          >
            <X size={18} />
          </button>
        </div>

        {/* Título */}
        <div>
          <h2 id="call-waiter-title" className="text-xl font-black text-white tracking-tight flex items-center gap-2">
            <Bell size={20} className="text-cta" />
            <span>Chamar Atendimento</span>
          </h2>
          <p className="text-xs text-text-2 mt-0.5">
            Selecione um motivo rápido (opcional) para agilizar:
          </p>
        </div>

        {/* Opções táteis com alvos mínimos de 44px */}
        <div className="flex flex-col gap-2">
          {reasons.map((r) => {
            const isSelected = selectedReason === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => setSelectedReason(isSelected ? '' : r)}
                className={`min-h-[48px] py-3 px-4 rounded-2xl text-xs font-bold text-left transition active:scale-[0.99] border ${
                  isSelected
                    ? 'glass-active shadow-sm'
                    : 'glass text-white/85 hover:text-white'
                }`}
              >
                {r}
              </button>
            );
          })}
        </div>

        {/* Toasts são sólidos (--surface-2) */}
        {feedbackMessage && (
          <div
            role="alert"
            className={`p-3.5 rounded-2xl text-xs font-bold text-center leading-relaxed bg-surface-2 border ${
              feedbackMessage.includes('Erro') || feedbackMessage.includes('Aguarde') || feedbackMessage.includes('Bloqueio')
                ? 'border-cta/40 text-rose-300'
                : 'border-success/40 text-emerald-300'
            }`}
          >
            {feedbackMessage}
          </div>
        )}

        {/* Botão de Confirmação */}
        <button
          type="button"
          onClick={handleConfirm}
          disabled={cooldown > 0 || isSubmitting}
          className={`w-full min-h-[50px] py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider transition active:scale-[0.98] ${
            cooldown > 0
              ? 'bg-surface-2 text-white/40 cursor-not-allowed border border-white/10'
              : 'bg-cta hover:bg-[#d42732] text-white shadow-lg'
          }`}
        >
          {isSubmitting ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 size={16} className="animate-spin" /> Chamando Garçom...
            </span>
          ) : cooldown > 0 ? (
            `Aguarde (${cooldown}s)`
          ) : (
            'Confirmar Chamado'
          )}
        </button>
      </div>
    </div>
  );
};

export default CallWaiterDrawer;
