import React, { useState, useEffect } from 'react';
import { X, Heart, Plus, Minus, Check } from 'lucide-react';
import { MenuItem } from '../../types';
import { formatCurrency } from '../../utils/formatters';

interface ItemDetailModalProps {
  item: MenuItem | null;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (item: MenuItem, quantity: number, notes?: string) => void;
  onLikeItem?: (itemId: string) => Promise<number | undefined>;
  initialLiked?: boolean;
}

export const ItemDetailModal: React.FC<ItemDetailModalProps> = ({
  item,
  isOpen,
  onClose,
  onAddToCart,
  onLikeItem,
  initialLiked = false,
}) => {
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');
  const [isLiked, setIsLiked] = useState<boolean>(initialLiked);
  const [likesCount, setLikesCount] = useState<number>(item?.likes_count || 0);
  const [isLiking, setIsLiking] = useState<boolean>(false);
  const [showAddedFeedback, setShowAddedFeedback] = useState<boolean>(false);

  useEffect(() => {
    if (item) {
      setQuantity(1);
      setNotes('');
      setIsLiked(initialLiked);
      setLikesCount(item.likes_count || 0);
    }
  }, [item, initialLiked]);

  if (!isOpen || !item) return null;

  const handleLike = async () => {
    if (isLiking || !onLikeItem) return;
    setIsLiking(true);
    setIsLiked((prev) => !prev);
    setLikesCount((prev) => (isLiked ? Math.max(0, prev - 1) : prev + 1));
    try {
      const newCount = await onLikeItem(item.id);
      if (typeof newCount === 'number') {
        setLikesCount(newCount);
      }
    } catch (e) {
      // Reverter em caso de falha
      setIsLiked((prev) => !prev);
    } finally {
      setIsLiking(false);
    }
  };

  const handleAdd = () => {
    onAddToCart(item, quantity, notes.trim() || undefined);
    setShowAddedFeedback(true);
    setTimeout(() => {
      setShowAddedFeedback(false);
      onClose();
    }, 600);
  };

  const totalPriceCents = item.price_cents * quantity;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-item-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 transition-opacity duration-150"
    >
      {/* Backdrop */}
      <div className="absolute inset-0" onClick={onClose} />

      {/* Folha Modal em Liquid Glass */}
      <div className="glass relative z-10 w-full max-w-lg max-h-[92vh] rounded-t-[32px] sm:rounded-[32px] overflow-hidden flex flex-col shadow-apple-glass text-white pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        {/* Foto do prato (sem desfoque) com controles flutuantes .glass */}
        <div className="relative w-full h-64 sm:h-72 shrink-0 bg-surface">
          <img
            src={item.image_url}
            alt={item.name}
            className="w-full h-full object-cover"
          />

          {/* Scrim escuro para contraste dos controles */}
          <div className="absolute inset-0 bg-gradient-to-t from-surface via-transparent to-black/40" />

          {/* Botões superiores flutuantes */}
          <div className="absolute top-4 inset-x-4 flex items-center justify-between z-10">
            {/* Botão de Fechar */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar detalhes"
              className="glass min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white/90 hover:text-white transition active:scale-95"
            >
              <X size={20} />
            </button>

            {/* Botão de Coração / Curtida */}
            <button
              type="button"
              onClick={handleLike}
              disabled={isLiking}
              aria-label="Curtir este prato"
              className={`glass min-h-[44px] px-3.5 rounded-full flex items-center gap-1.5 transition active:scale-95 ${
                isLiked ? 'text-cta' : 'text-white/80 hover:text-white'
              }`}
            >
              <Heart size={18} fill={isLiked ? 'currentColor' : 'none'} />
              <span className="text-xs font-bold">{likesCount}</span>
            </button>
          </div>

          {/* Pílula de preço sobre o scrim da foto */}
          <div className="absolute bottom-4 left-4 z-10 flex items-center gap-2">
            <span className="glass px-3.5 py-1.5 rounded-full text-sm font-extrabold text-price tracking-wide">
              {formatCurrency(item.price_cents)}
            </span>
            {item.is_best_seller && (
              <span className="glass px-3 py-1.5 rounded-full text-[11px] font-bold text-price uppercase tracking-wider">
                Mais Pedido
              </span>
            )}
          </div>
        </div>

        {/* Conteúdo rolável */}
        <div className="p-5 flex flex-col gap-4 overflow-y-auto no-scrollbar">
          <div>
            <h2 id="modal-item-title" className="text-2xl font-black text-white tracking-tight">
              {item.name}
            </h2>
            <p className="text-sm text-text-2 mt-1.5 leading-relaxed">
              {item.description}
            </p>
          </div>

          {/* Campo de Observações para a Cozinha */}
          <div className="flex flex-col gap-1.5 pt-2">
            <label htmlFor="item-notes" className="text-xs font-bold text-text-2 uppercase tracking-wider">
              Observações (opcional)
            </label>
            <textarea
              id="item-notes"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ex.: Sem cebola, molho à parte, bem passado..."
              rows={2}
              maxLength={200}
              className="w-full p-3 rounded-2xl bg-surface-2 border border-white/10 text-white placeholder-white/30 text-xs focus:outline-none focus:border-white/30 resize-none"
            />
          </div>

          {/* Controles de Quantidade e Botão Adicionar */}
          <div className="pt-2 flex items-center gap-3">
            {/* Seletor de quantidade com botões circulares .glass */}
            <div className="glass px-2 py-1 rounded-full flex items-center gap-2">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                aria-label="Diminuir quantidade"
                className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white/80 hover:text-white transition active:scale-95"
              >
                <Minus size={16} />
              </button>
              <span className="text-sm font-black text-white px-2 min-w-[20px] text-center">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                aria-label="Aumentar quantidade"
                className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white/80 hover:text-white transition active:scale-95"
              >
                <Plus size={16} />
              </button>
            </div>

            {/* Botão de Adicionar ao Pedido */}
            <button
              type="button"
              onClick={handleAdd}
              className="flex-1 min-h-[52px] px-5 rounded-2xl bg-cta hover:bg-[#d42732] text-white text-xs font-black uppercase tracking-wider flex items-center justify-between shadow-lg transition active:scale-[0.98]"
            >
              <span>{showAddedFeedback ? 'Adicionado!' : 'Adicionar ao Pedido'}</span>
              <span className="text-white/95 font-black text-sm">
                {showAddedFeedback ? <Check size={18} /> : formatCurrency(totalPriceCents)}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ItemDetailModal;
