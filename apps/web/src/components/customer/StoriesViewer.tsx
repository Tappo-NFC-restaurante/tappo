import React, { useState, useEffect } from 'react';
import { MenuItem } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { ChevronLeft, Bell, Receipt, Plus, Check, Heart } from 'lucide-react';

interface StoriesViewerProps {
  stories: MenuItem[];
  tableLabel?: string;
  isOpen: boolean;
  onClose: () => void;
  onAddToCart: (item: MenuItem) => void;
  onOpenWaiter?: () => void;
  onOpenBill?: () => void;
  onLikeItem?: (itemId: string) => Promise<number | undefined>;
}

export const StoriesViewer: React.FC<StoriesViewerProps> = ({
  stories,
  tableLabel = 'Mesa',
  isOpen,
  onClose,
  onAddToCart,
  onOpenWaiter,
  onOpenBill,
  onLikeItem,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [added, setAdded] = useState(false);
  const [isLiked, setIsLiked] = useState(false);

  const STORY_DURATION_MS = 5000;
  const currentStory = stories[currentIndex] || stories[0];

  useEffect(() => {
    if (!isOpen || stories.length === 0 || isPaused) return;

    const interval = 50;
    const step = (interval / STORY_DURATION_MS) * 100;

    const timer = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          if (currentIndex < stories.length - 1) {
            setCurrentIndex((idx) => idx + 1);
            return 0;
          } else {
            onClose();
            return 0;
          }
        }
        return prev + step;
      });
    }, interval);

    return () => clearInterval(timer);
  }, [isOpen, currentIndex, isPaused, stories.length, onClose]);

  const handleNext = () => {
    if (currentIndex < stories.length - 1) {
      setCurrentIndex((idx) => idx + 1);
      setProgress(0);
    } else {
      onClose();
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((idx) => idx - 1);
      setProgress(0);
    }
  };

  const handleAdd = () => {
    onAddToCart(currentStory);
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  };

  const handleLike = async () => {
    if (!onLikeItem || !currentStory) return;
    setIsLiked((prev) => !prev);
    try {
      await onLikeItem(currentStory.id);
    } catch (e) {
      setIsLiked((prev) => !prev);
    }
  };

  if (!isOpen || !currentStory) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Destaques do cardápio em tela cheia"
      className="fixed inset-0 z-50 bg-black flex items-center justify-center select-none overflow-hidden"
      onTouchStart={() => setIsPaused(true)}
      onTouchEnd={() => setIsPaused(false)}
      onMouseDown={() => setIsPaused(true)}
      onMouseUp={() => setIsPaused(false)}
    >
      <div className="relative w-full h-full max-w-md mx-auto flex flex-col justify-between overflow-hidden shadow-2xl">
        {/* Foto do prato em tela cheia (sem desfoque) */}
        <div className="absolute inset-0 z-0 bg-surface">
          <img
            src={currentStory.image_url}
            alt={currentStory.name}
            className="w-full h-full object-cover"
          />
          {/* Scrim escuro para contraste dos textos e controles */}
          <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-transparent to-black/85" />
        </div>

        {/* Top Header: Barras de Progresso e Pílulas de Controle .glass */}
        <div className="relative z-20 p-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] flex flex-col gap-3">
          {/* Barras de progresso segmentadas */}
          <div className="flex gap-1.5 w-full">
            {stories.map((st, idx) => {
              let fillWidth = '0%';
              if (idx < currentIndex) fillWidth = '100%';
              else if (idx === currentIndex) fillWidth = `${progress}%`;

              return (
                <div
                  key={st.id || idx}
                  className="h-1 flex-1 bg-white/25 rounded-full overflow-hidden"
                >
                  <div
                    className="h-full bg-price transition-all duration-75 ease-linear rounded-full"
                    style={{ width: fillWidth }}
                  />
                </div>
              );
            })}
          </div>

          {/* Linha superior: Controles Flutuantes em .glass */}
          <div className="flex items-center justify-between gap-2 mt-1">
            {/* Voltar para o Cardápio */}
            <button
              type="button"
              onClick={onClose}
              aria-label="Voltar para o cardápio"
              className="glass min-h-[44px] px-3.5 rounded-full text-xs font-bold text-white flex items-center gap-1 transition active:scale-95"
            >
              <ChevronLeft size={16} />
              <span>Cardápio</span>
            </button>

            {/* Pílulas de Mesa, Garçom e Conta */}
            <div className="flex items-center gap-1.5">
              <span className="glass min-h-[44px] px-3 rounded-full text-xs font-bold text-white/90 flex items-center">
                {tableLabel}
              </span>

              {onOpenWaiter && (
                <button
                  type="button"
                  onClick={onOpenWaiter}
                  aria-label="Chamar garçom"
                  className="glass min-h-[44px] min-w-[44px] rounded-full text-white/90 hover:text-white flex items-center justify-center transition active:scale-95"
                  title="Chamar Garçom"
                >
                  <Bell size={16} />
                </button>
              )}

              {onOpenBill && (
                <button
                  type="button"
                  onClick={onOpenBill}
                  aria-label="Pedir a conta"
                  className="glass min-h-[44px] px-3.5 rounded-full text-xs font-bold text-white flex items-center gap-1.5 transition active:scale-95"
                >
                  <Receipt size={16} />
                  <span>Conta</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Zonas de toque laterais para avançar/voltar stories */}
        <div className="absolute inset-0 z-10 flex">
          <div className="w-1/3 h-full cursor-pointer" onClick={handlePrev} />
          <div className="w-2/3 h-full cursor-pointer" onClick={handleNext} />
        </div>

        {/* Conteúdo Inferior: Scrim escuro, Tipografia Premium, Preço e Botões */}
        <div className="relative z-20 p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] flex flex-col items-start text-left">
          {/* Badge de Destaque .glass */}
          <div className="glass px-3 py-1 rounded-full mb-2 flex items-center gap-2">
            <span className="text-[10px] font-black text-price uppercase tracking-wider">
              {currentStory.is_best_seller ? 'Mais pedido da casa' : 'Destaque da casa'}
            </span>
            {currentStory.category?.name && (
              <span className="text-[10px] font-bold text-white/60 uppercase tracking-wider">
                • {currentStory.category.name}
              </span>
            )}
          </div>

          {/* Nome Grande do Prato */}
          <h2 className="text-3xl font-black text-white tracking-tight leading-tight mb-1.5">
            {currentStory.name}
          </h2>

          {/* Descrição */}
          <p className="text-xs text-text-2 leading-relaxed max-w-sm mb-3">
            {currentStory.description}
          </p>

          {/* Linha de Preço e Ações */}
          <div className="w-full flex items-center justify-between gap-3 pt-1">
            {/* Pílula de Preço .glass */}
            <div className="glass px-4 py-2.5 rounded-full flex items-center gap-2">
              <span className="text-lg font-black text-price">
                {formatCurrency(currentStory.price_cents)}
              </span>
            </div>

            {/* Ações da base: Coração e Adicionar */}
            <div className="flex items-center gap-2 flex-1 justify-end">
              {onLikeItem && (
                <button
                  type="button"
                  onClick={handleLike}
                  aria-label="Curtir prato"
                  className={`glass min-h-[48px] min-w-[48px] rounded-full flex items-center justify-center transition active:scale-95 ${
                    isLiked ? 'text-cta' : 'text-white/80 hover:text-white'
                  }`}
                >
                  <Heart size={20} fill={isLiked ? 'currentColor' : 'none'} />
                </button>
              )}

              <button
                type="button"
                onClick={handleAdd}
                className="min-h-[48px] px-6 rounded-full bg-cta hover:bg-[#d42732] text-white text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition active:scale-95"
              >
                {added ? (
                  <>
                    <Check size={16} /> Adicionado
                  </>
                ) : (
                  <>
                    <Plus size={16} /> Adicionar
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StoriesViewer;
