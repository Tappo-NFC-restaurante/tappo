import React, { useState } from 'react';
import { X, CreditCard, Banknote, QrCode, Minus, Plus, Loader2 } from 'lucide-react';
import { formatCurrency } from '../../utils/formatters';
import { getClientCoordinates } from '../../utils/geoloc';

export interface ConsumedItem {
  id: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
  notes?: string;
}

interface BillDrawerProps {
  isOpen: boolean;
  tableLabel: string;
  items: ConsumedItem[];
  hasNewCartItems?: boolean;
  onClose: () => void;
  onUpdateQuantity: (itemId: string, newQuantity: number) => void;
  onConfirmBill: (data: {
    paymentMethod: 'CREDIT' | 'DEBIT' | 'PIX' | 'CASH';
    includeTip: boolean;
    estimatedTotalCents: number;
    clientCoords?: { latitude: number; longitude: number } | null;
  }) => Promise<{ success: boolean; message?: string }>;
  onSendOrder?: () => Promise<{ success: boolean; message?: string }>;
}

export const BillDrawer: React.FC<BillDrawerProps> = ({
  isOpen,
  tableLabel,
  items,
  hasNewCartItems = false,
  onClose,
  onUpdateQuantity,
  onConfirmBill,
  onSendOrder,
}) => {
  const [includeTip, setIncludeTip] = useState(true);
  const [selectedMethod, setSelectedMethod] = useState<'CREDIT' | 'DEBIT' | 'PIX' | 'CASH'>('PIX');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const subtotalCents = items.reduce(
    (acc, item) => acc + item.unitPriceCents * item.quantity,
    0
  );
  const tipCents = includeTip ? Math.round(subtotalCents * 0.1) : 0;
  const totalCents = subtotalCents + tipCents;

  const paymentMethods: Array<{
    id: 'CREDIT' | 'DEBIT' | 'PIX' | 'CASH';
    label: string;
    icon: React.ReactNode;
  }> = [
    { id: 'PIX', label: 'Pix', icon: <QrCode size={18} /> },
    { id: 'CREDIT', label: 'Crédito', icon: <CreditCard size={18} /> },
    { id: 'DEBIT', label: 'Débito', icon: <CreditCard size={18} /> },
    { id: 'CASH', label: 'Dinheiro', icon: <Banknote size={18} /> },
  ];

  const handleSendOrderClick = async () => {
    if (!onSendOrder || isSubmittingOrder) return;
    setIsSubmittingOrder(true);
    setFeedback(null);
    try {
      const res = await onSendOrder();
      if (res.success) {
        setFeedback(res.message || 'Pedido enviado à cozinha com sucesso!');
        setTimeout(() => {
          setFeedback(null);
        }, 3000);
      }
    } catch (e: any) {
      setFeedback(e.message || 'Erro ao enviar pedido à cozinha');
    } finally {
      setIsSubmittingOrder(false);
    }
  };

  const handleConfirm = async () => {
    if (items.length === 0 || isSubmitting) return;

    setIsSubmitting(true);
    setFeedback(null);

    try {
      const coords = await getClientCoordinates();
      const res = await onConfirmBill({
        paymentMethod: selectedMethod,
        includeTip,
        estimatedTotalCents: totalCents,
        clientCoords: coords,
      });

      if (res.success) {
        setFeedback(res.message || 'Conta pedida! O garçom já está trazendo a maquininha.');
        setTimeout(() => {
          onClose();
          setFeedback(null);
        }, 2200);
      }
    } catch (e: any) {
      setFeedback(e.message || 'Erro ao pedir conta');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="bill-drawer-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/80 transition-all duration-150"
    >
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Folha Modal em Liquid Glass */}
      <div className="glass relative z-10 w-full max-w-md max-h-[92vh] rounded-t-[32px] p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] shadow-apple-glass flex flex-col gap-4 overflow-y-auto no-scrollbar text-white">
        {/* Indicador visual de arraste */}
        <div className="w-10 h-1 bg-white/30 rounded-full mx-auto" />

        {/* Top Header */}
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
        <h2 id="bill-drawer-title" className="text-xl font-black text-white tracking-tight">
          Conta da Mesa
        </h2>

        {/* Lista de Consumo */}
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-2">
            Consumo da Mesa
          </span>

          {items.length === 0 ? (
            <div className="p-4 rounded-2xl bg-surface-2 border border-white/10 text-center text-xs text-text-2">
              Nenhum item consumido ainda nesta mesa.
            </div>
          ) : (
            <div className="flex flex-col gap-2 bg-surface-2/90 p-3.5 rounded-2xl border border-white/10">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between py-2 border-b border-white/10 last:border-0"
                >
                  <div className="flex flex-col flex-1 min-w-0 pr-2">
                    <span className="text-xs font-bold text-white truncate">{item.name}</span>
                    <span className="text-[11px] text-text-2">
                      {formatCurrency(item.unitPriceCents)} cada
                    </span>
                    {item.notes && (
                      <span className="text-[10px] text-text-2/80 italic truncate mt-0.5">
                        Obs: {item.notes}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="glass px-1.5 py-0.5 rounded-full flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, Math.max(0, item.quantity - 1))}
                        aria-label="Diminuir quantidade"
                        className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white/70 hover:text-white transition active:scale-90"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="text-xs font-bold text-white px-1 min-w-[16px] text-center">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                        aria-label="Aumentar quantidade"
                        className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white/70 hover:text-white transition active:scale-90"
                      >
                        <Plus size={14} />
                      </button>
                    </div>

                    <span className="text-xs font-black text-price min-w-[65px] text-right">
                      {formatCurrency(item.unitPriceCents * item.quantity)}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Totais & Gorjeta sugerida */}
        <div className="flex flex-col gap-2 bg-surface-2/90 p-4 rounded-2xl border border-white/10">
          <div className="flex justify-between text-xs text-text-2">
            <span>Subtotal</span>
            <span className="font-semibold text-white">
              {formatCurrency(subtotalCents)}
            </span>
          </div>

          <label className="flex items-center justify-between text-xs text-text-2 cursor-pointer select-none py-1.5 border-t border-white/10 mt-1">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={includeTip}
                onChange={(e) => setIncludeTip(e.target.checked)}
                className="w-4 h-4 rounded text-cta bg-surface border-white/20"
              />
              <span>Gorjeta de 10% do garçom</span>
            </div>
            <span className="font-semibold text-text-2">
              {formatCurrency(tipCents)}
            </span>
          </label>

          <div className="flex justify-between items-baseline pt-2 border-t border-white/10 mt-1">
            <span className="text-sm font-black text-white">Total a Pagar</span>
            <span className="text-xl font-black text-price tracking-tight">
              {formatCurrency(totalCents)}
            </span>
          </div>
        </div>

        {/* Forma de Pagamento */}
        <div className="flex flex-col gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-text-2">
            Forma de Pagamento
          </span>

          <div className="grid grid-cols-4 gap-2">
            {paymentMethods.map((pm) => {
              const isSelected = selectedMethod === pm.id;
              return (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setSelectedMethod(pm.id)}
                  className={`min-h-[52px] flex flex-col items-center justify-center gap-1 py-2.5 px-1 rounded-2xl text-[11px] font-bold transition active:scale-95 ${
                    isSelected
                      ? 'glass-active shadow-sm'
                      : 'glass text-white/80 hover:text-white'
                  }`}
                >
                  <span>{pm.icon}</span>
                  <span>{pm.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Toasts são sólidos (--surface-2) */}
        {feedback && (
          <div
            role="alert"
            className={`p-3.5 rounded-2xl text-xs font-bold text-center leading-relaxed bg-surface-2 border ${
              feedback.includes('Erro') ||
              feedback.includes('Bloqueio') ||
              feedback.includes('fora') ||
              feedback.includes('Aguarde')
                ? 'border-cta/40 text-rose-300'
                : 'border-success/40 text-emerald-300'
            }`}
          >
            {feedback}
          </div>
        )}

        <div className="flex flex-col gap-2.5 pt-1">
          {/* Botão de Enviar Pedido para a Cozinha */}
          {hasNewCartItems && onSendOrder && (
            <button
              type="button"
              onClick={handleSendOrderClick}
              disabled={isSubmitting || isSubmittingOrder}
              className="w-full min-h-[50px] py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider glass text-white hover:bg-white/15 transition active:scale-95 flex items-center justify-center gap-2"
            >
              {isSubmittingOrder ? (
                <span className="flex items-center gap-2">
                  <Loader2 size={16} className="animate-spin" /> Enviando Pedido...
                </span>
              ) : (
                <span>🍳 Enviar Pedido para a Cozinha</span>
              )}
            </button>
          )}

          {/* Botão de Pedir Conta */}
          <button
            type="button"
            onClick={handleConfirm}
            disabled={items.length === 0 || isSubmitting || isSubmittingOrder}
            className={`w-full min-h-[50px] py-3.5 rounded-2xl text-xs font-black uppercase tracking-wider transition active:scale-[0.98] ${
              items.length === 0
                ? 'bg-surface-2 text-white/40 cursor-not-allowed border border-white/10'
                : 'bg-cta hover:bg-[#d42732] text-white shadow-lg'
            }`}
          >
            {isSubmitting ? (
              <span className="flex items-center justify-center gap-2">
                <Loader2 size={16} className="animate-spin" /> Solicitando Garçom...
              </span>
            ) : (
              `Pedir a Conta • ${paymentMethods.find((p) => p.id === selectedMethod)?.label}`
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BillDrawer;
