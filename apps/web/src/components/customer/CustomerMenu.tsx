import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Bell, AlertCircle, Check, ShieldAlert, Heart, Plus, Receipt } from 'lucide-react';
import { Tenant, Category, MenuItem, Order } from '../../types';
import { formatCurrency } from '../../utils/formatters';
import { calculateDistanceMeters, getClientCoordinates } from '../../utils/geoloc';
import { useSocket } from '../../context/SocketContext';
import StoriesViewer from './StoriesViewer';
import CallWaiterDrawer from './CallWaiterDrawer';
import BillDrawer, { ConsumedItem } from './BillDrawer';
import ItemDetailModal from './ItemDetailModal';
import ModeToggle from './ModeToggle';

export const CustomerMenu: React.FC = () => {
  const { tenantSlug } = useParams<{ tenantSlug: string }>();
  const [searchParams] = useSearchParams();
  const sessionTokenFromUrl = searchParams.get('st');

  const { socket } = useSocket();

  const [tenant, setTenant] = useState<Tenant | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [storyHighlights, setStoryHighlights] = useState<MenuItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [tableLabel, setTableLabel] = useState<string>('Mesa 12');
  const [sessionId, setSessionId] = useState<string | null>(null);

  // Modo de visualização: 'list' (Lista) ou 'stories' (Destaques em Tela Cheia)
  const [viewMode, setViewMode] = useState<'list' | 'stories'>('list');

  // Modais e gavetas
  const [selectedItemForDetail, setSelectedItemForDetail] = useState<MenuItem | null>(null);
  const [isWaiterDrawerOpen, setIsWaiterDrawerOpen] = useState(false);
  const [isBillDrawerOpen, setIsBillDrawerOpen] = useState(false);

  // Consumo local da mesa e observações
  const [cartItems, setCartItems] = useState<Record<string, number>>({});
  const [cartItemNotes, setCartItemNotes] = useState<Record<string, string>>({});
  const [serverOrders, setServerOrders] = useState<Order[]>([]);
  const [sessionClosedAlert, setSessionClosedAlert] = useState<string | null>(null);

  // Curtidas da sessão (coração)
  const [likedItemIds, setLikedItemIds] = useState<Set<string>>(new Set());

  // Geofencing e Anti-Trote
  const [clientDistanceMeters, setClientDistanceMeters] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    async function fetchMenuAndSession() {
      setIsLoading(true);
      try {
        const slug = tenantSlug || 'trattoria-ribeiro';
        const menuRes = await fetch(`/api/public/menu/${slug}`);
        if (!menuRes.ok) {
          const fallbackRes = await fetch('/api/public/menu/trattoria-ribeiro');
          if (!fallbackRes.ok) throw new Error('Restaurante indisponível');
          const data = await fallbackRes.json();
          setTenant(data.tenant);
          setCategories(data.categories);
          setStoryHighlights(data.storyHighlights || []);
        } else {
          const data = await menuRes.json();
          setTenant(data.tenant);
          setCategories(data.categories);
          setStoryHighlights(data.storyHighlights || []);
        }

        const sessionHeaders: HeadersInit = {};
        if (sessionTokenFromUrl) {
          sessionHeaders['x-session-token'] = sessionTokenFromUrl;
        }

        const sessionRes = await fetch('/api/session/current', { headers: sessionHeaders });
        if (sessionRes.ok) {
          const sessionData = await sessionRes.json();
          setTableLabel(sessionData.table.label);
          setSessionId(sessionData.session.id);
          setServerOrders(sessionData.orders || []);
          if (sessionData.tenant) {
            setTenant((prev) => ({
              ...(prev || sessionData.tenant),
              ...sessionData.tenant,
            }));
          }
        } else {
          setTableLabel('Mesa 12');
        }
      } catch (err: any) {
        setErrorMessage(err.message || 'Erro ao carregar cardápio');
      } finally {
        setIsLoading(false);
      }
    }

    fetchMenuAndSession();
  }, [tenantSlug, sessionTokenFromUrl]);

  // Checagem de distância em relação ao restaurante
  useEffect(() => {
    async function checkLocation() {
      if (!tenant?.latitude || !tenant?.longitude) return;
      try {
        const coords = await getClientCoordinates();
        if (coords) {
          const dist = calculateDistanceMeters(
            coords.latitude,
            coords.longitude,
            tenant.latitude,
            tenant.longitude
          );
          setClientDistanceMeters(dist);
        }
      } catch (e) {
        console.warn('Geolocalização não acessível:', e);
      }
    }

    if (tenant?.latitude && tenant?.longitude) {
      checkLocation();
    }
  }, [tenant?.latitude, tenant?.longitude]);

  useEffect(() => {
    if (!socket || !sessionId) return;
    socket.emit('join:session', sessionId);

    socket.on('session:closed', (data: { message?: string }) => {
      setSessionClosedAlert(
        data.message || 'Sua conta foi finalizada com sucesso pelo restaurante. Volte sempre!'
      );
    });

    return () => {
      socket.emit('leave:session', sessionId);
      socket.off('session:closed');
    };
  }, [socket, sessionId]);

  // Adição direta com botão '+'
  const handleQuickAddToCart = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    setCartItems((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] || 0) + 1,
    }));
  };

  // Adição com quantidade e observações pela folha modal de detalhe
  const handleAddFromDetailModal = (item: MenuItem, quantity: number, notes?: string) => {
    setCartItems((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] || 0) + quantity,
    }));
    if (notes) {
      setCartItemNotes((prev) => ({
        ...prev,
        [item.id]: notes,
      }));
    }
  };

  const handleUpdateQuantity = (itemId: string, newQuantity: number) => {
    setCartItems((prev) => {
      const copy = { ...prev };
      if (newQuantity <= 0) {
        delete copy[itemId];
      } else {
        copy[itemId] = newQuantity;
      }
      return copy;
    });
  };

  // Curtida de prato (coração) com isolamento multi-tenant garantido no backend
  const handleLikeItem = async (itemId: string): Promise<number | undefined> => {
    try {
      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (sessionTokenFromUrl) headers['x-session-token'] = sessionTokenFromUrl;
      const res = await fetch(`/api/session/items/${itemId}/like`, {
        method: 'POST',
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        setLikedItemIds((prev) => new Set([...prev, itemId]));
        setCategories((prev) =>
          prev.map((cat) => ({
            ...cat,
            items: cat.items.map((it) =>
              it.id === itemId ? { ...it, likes_count: data.likesCount } : it
            ),
          }))
        );
        return data.likesCount;
      }
    } catch (err) {
      console.error('Erro ao curtir prato:', err);
    }
    return undefined;
  };

  const allMenuItems: MenuItem[] = categories.flatMap((c) => c.items);
  const menuMap = new Map(allMenuItems.map((i) => [i.id, i]));

  const consumedItems: ConsumedItem[] = [];

  serverOrders.forEach((order) => {
    order.items.forEach((oi) => {
      const existing = consumedItems.find((ci) => ci.id === oi.menu_item_id);
      if (existing) {
        existing.quantity += oi.quantity;
      } else {
        consumedItems.push({
          id: oi.menu_item_id,
          name: oi.menu_item.name,
          unitPriceCents: oi.unit_price_cents,
          quantity: oi.quantity,
          notes: oi.notes || undefined,
        });
      }
    });
  });

  Object.entries(cartItems).forEach(([itemId, qty]) => {
    const item = menuMap.get(itemId);
    if (!item) return;
    const existing = consumedItems.find((ci) => ci.id === itemId);
    if (existing) {
      existing.quantity += qty;
    } else {
      consumedItems.push({
        id: itemId,
        name: item.name,
        unitPriceCents: item.price_cents,
        quantity: qty,
        notes: cartItemNotes[itemId] || undefined,
      });
    }
  });

  const totalCartCount = consumedItems.reduce((acc, i) => acc + i.quantity, 0);
  const hasNewCartItems = Object.keys(cartItems).length > 0;
  const cartSubtotalCents = Object.entries(cartItems).reduce((acc, [id, qty]) => {
    const item = menuMap.get(id);
    return acc + (item ? item.price_cents * qty : 0);
  }, 0);

  const isDistant =
    Boolean(tenant?.latitude && tenant?.longitude) &&
    clientDistanceMeters !== null &&
    clientDistanceMeters > (tenant?.radius_meters || 100);

  const handleConfirmCallWaiter = async (reason?: string) => {
    try {
      const coords = await getClientCoordinates();
      if (coords && tenant?.latitude && tenant?.longitude) {
        const dist = calculateDistanceMeters(
          coords.latitude,
          coords.longitude,
          tenant.latitude,
          tenant.longitude
        );
        setClientDistanceMeters(dist);
      }

      const headers: HeadersInit = { 'Content-Type': 'application/json' };
      if (sessionTokenFromUrl) headers['x-session-token'] = sessionTokenFromUrl;

      const res = await fetch('/api/session/calls', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type: 'WAITER', reason, clientCoords: coords }),
      });

      const data = await res.json();
      if (!res.ok) {
        return {
          success: false,
          remainingSeconds: data.remainingSeconds,
          error: data.error,
          code: data.code,
        };
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message || 'Erro ao chamar atendimento' };
    }
  };

  const handleSendOrder = async () => {
    const itemsToSend = Object.entries(cartItems).map(([menuItemId, quantity]) => ({
      menuItemId,
      quantity,
      notes: cartItemNotes[menuItemId] || undefined,
    }));

    if (itemsToSend.length === 0) {
      return { success: false, error: 'Nenhum item selecionado no pedido' };
    }

    const coords = await getClientCoordinates();
    if (coords && tenant?.latitude && tenant?.longitude) {
      const dist = calculateDistanceMeters(
        coords.latitude,
        coords.longitude,
        tenant.latitude,
        tenant.longitude
      );
      setClientDistanceMeters(dist);
    }

    const headers: HeadersInit = { 'Content-Type': 'application/json' };
    if (sessionTokenFromUrl) headers['x-session-token'] = sessionTokenFromUrl;

    const res = await fetch('/api/session/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        items: itemsToSend,
        clientCoords: coords,
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Erro ao registrar pedido na cozinha');
    }

    setCartItems({});
    setCartItemNotes({});
    setServerOrders((prev) => [data.order, ...prev]);
    return { success: true, message: 'Pedido enviado à cozinha com sucesso!' };
  };

  const handleConfirmBill = async (data: {
    paymentMethod: 'CREDIT' | 'DEBIT' | 'PIX' | 'CASH';
    includeTip: boolean;
    estimatedTotalCents: number;
    clientCoords?: { latitude: number; longitude: number } | null;
  }) => {
    const coords = data.clientCoords || (await getClientCoordinates());
    const headers: HeadersInit = { 'Content-Type': 'application/json' };
    if (sessionTokenFromUrl) headers['x-session-token'] = sessionTokenFromUrl;

    // Se houver novos itens adicionados no carrinho que ainda não foram enviados para a cozinha, persiste antes
    if (Object.keys(cartItems).length > 0) {
      const itemsToSend = Object.entries(cartItems).map(([menuItemId, quantity]) => ({
        menuItemId,
        quantity,
        notes: cartItemNotes[menuItemId] || undefined,
      }));
      const orderRes = await fetch('/api/session/orders', {
        method: 'POST',
        headers,
        body: JSON.stringify({ items: itemsToSend, clientCoords: coords }),
      });
      const orderData = await orderRes.json();
      if (!orderRes.ok) {
        throw new Error(orderData.error || 'Erro ao registrar pedidos pendentes antes de fechar a conta');
      }
      setCartItems({});
      setCartItemNotes({});
      setServerOrders((prev) => [orderData.order, ...prev]);
    }

    const res = await fetch('/api/session/calls', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        type: 'BILL',
        paymentMethod: data.paymentMethod,
        includeTip: data.includeTip,
        estimatedTotalCents: data.estimatedTotalCents,
        clientCoords: coords,
      }),
    });

    const resData = await res.json();
    if (!res.ok) {
      throw new Error(resData.error || 'Erro ao pedir conta');
    }
    return { success: true, message: resData.message };
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-4 text-white">
        <div className="w-10 h-10 border-4 border-cta border-t-transparent rounded-full animate-spin mb-3" />
        <span className="text-xs font-semibold text-text-2">Carregando cardápio...</span>
      </div>
    );
  }

  if (errorMessage && !tenant) {
    return (
      <div className="min-h-screen bg-bg flex flex-col items-center justify-center p-6 text-center text-white">
        <AlertCircle size={44} className="text-cta mb-3" />
        <h2 className="text-lg font-black text-white">Cardápio Indisponível</h2>
        <p className="text-xs text-text-2 mt-1 max-w-xs">{errorMessage}</p>
      </div>
    );
  }

  const displayedCategories =
    selectedCategory === 'all'
      ? categories
      : categories.filter((c) => c.name === selectedCategory);

  const storyList = storyHighlights.length > 0 ? storyHighlights : allMenuItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-bg text-white pb-[calc(6rem+env(safe-area-inset-bottom,0px))] font-sans selection:bg-cta selection:text-white">
      <div className="max-w-md mx-auto relative flex flex-col">
        {/* =========================================================================
            1. HEADER APPLE DARK PREMIUM COM CONTROLES FLUTUANTES .glass
           ========================================================================= */}
        <header className="px-5 pt-[calc(1.25rem+env(safe-area-inset-top,0px))] pb-4 flex flex-col gap-3">
          {/* Linha superior: Pílula da Mesa com indicador NFC e ModeToggle (.glass) */}
          <div className="flex items-center justify-between gap-3">
            <div className="glass px-3.5 py-1.5 rounded-full flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="text-xs font-extrabold text-white tracking-wide">
                {tableLabel}
              </span>
              <span className="text-[10px] text-text-2 uppercase font-mono tracking-wider">
                • NFC
              </span>
            </div>

            {/* Alternador de Modo Lista vs Stories (.glass) */}
            <ModeToggle mode={viewMode} onToggle={(m) => setViewMode(m)} />
          </div>

          {/* Nome do Restaurante e Subtítulo */}
          <div className="flex flex-col mt-2">
            <h1 className="text-3xl font-black text-white tracking-tight leading-none font-display">
              {tenant?.name || 'Trattoria Ribeiro'}
            </h1>
            <span className="text-text-2 text-xs font-normal mt-1.5">
              {tenant?.subtitle || 'Cozinha autoral · 25 a 40 min'}
            </span>
          </div>
        </header>

        {/* =========================================================================
            ALERTA SÓLIDO DE GEOFENCING / ANTI-TROTE (--surface-2)
           ========================================================================= */}
        {isDistant && (
          <div className="mx-5 mb-3 p-4 rounded-3xl bg-surface-2 border border-amber-500/30 flex items-start gap-3 shadow-lg">
            <ShieldAlert size={22} className="text-amber-400 shrink-0 mt-0.5" />
            <div className="flex flex-col text-xs text-amber-200">
              <span className="font-extrabold text-amber-300 text-sm">
                Modo Consulta (Fora do Salão)
              </span>
              <span className="text-amber-200/90 mt-1 leading-relaxed">
                Você está a ~{clientDistanceMeters! >= 1000 ? `${(clientDistanceMeters! / 1000).toFixed(1)} km` : `${clientDistanceMeters} metros`} do salão.
                Pedidos e chamados de garçom só podem ser confirmados estando fisicamente na mesa do restaurante.
              </span>
            </div>
          </div>
        )}

        {/* =========================================================================
            2. CHIPS DE CATEGORIAS (.glass e .glass-active)
           ========================================================================= */}
        <nav
          aria-label="Categorias do cardápio"
          className="sticky top-0 z-30 bg-bg/95 px-5 py-3 border-b border-white/5"
        >
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
            {/* Pílula Todas */}
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`min-h-[44px] px-4 py-2 rounded-full text-xs font-bold transition-all duration-150 whitespace-nowrap active:scale-95 ${
                selectedCategory === 'all'
                  ? 'glass-active shadow-sm'
                  : 'glass text-white/85 hover:text-white'
              }`}
            >
              Cardápio Completo
            </button>

            {categories.map((cat) => {
              const isSelected = selectedCategory === cat.name;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`min-h-[44px] px-4 py-2 rounded-full text-xs font-bold transition-all duration-150 whitespace-nowrap active:scale-95 ${
                    isSelected
                      ? 'glass-active shadow-sm'
                      : 'glass text-white/85 hover:text-white'
                  }`}
                >
                  {cat.name}
                </button>
              );
            })}
          </div>
        </nav>

        {/* =========================================================================
            3. LISTA DE PRATOS (CARDS COM FOTOS LIMPAS E CONTROLES .glass)
           ========================================================================= */}
        <main className="px-5 pt-4 flex flex-col gap-6">
          {displayedCategories.map((category) => (
            <section key={category.id} className="flex flex-col gap-3">
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-text-2">
                {category.name}
              </h2>

              <div className="flex flex-col gap-3">
                {category.items.map((item) => {
                  const itemLikes = item.likes_count || 0;
                  const isItemLiked = likedItemIds.has(item.id);

                  return (
                    <article
                      key={item.id}
                      onClick={() => setSelectedItemForDetail(item)}
                      className="cursor-pointer bg-surface hover:bg-surface-2 border border-white/10 rounded-3xl p-3.5 flex gap-3.5 items-center transition active:scale-[0.99] group shadow-sm"
                    >
                      {/* Foto do prato sem desfoque (object-cover) */}
                      <div className="relative w-24 h-24 rounded-2xl overflow-hidden bg-surface-2 shrink-0">
                        <img
                          src={item.image_url}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition duration-200"
                        />
                      </div>

                      {/* Informações centrais */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between self-stretch py-0.5">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-bold text-white tracking-tight leading-snug">
                              {item.name}
                            </h3>
                            {item.is_best_seller && (
                              <span className="glass px-2 py-0.5 rounded-full text-[10px] font-black text-price uppercase tracking-wider">
                                Mais pedido
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-text-2 line-clamp-2 mt-1 leading-relaxed">
                            {item.description}
                          </p>
                        </div>

                        {/* Linha inferior com Pílula de Preço, Coração e AddButton (.glass) */}
                        <div className="flex items-center justify-between mt-2 pt-1">
                          <span className="glass px-2.5 py-1 rounded-full text-xs font-black text-price">
                            {formatCurrency(item.price_cents)}
                          </span>

                          <div className="flex items-center gap-1.5">
                            {/* Botão de Coração / Curtida (.glass) */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleLikeItem(item.id);
                              }}
                              aria-label={`Curtir ${item.name}`}
                              className={`glass min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center transition active:scale-90 ${
                                isItemLiked ? 'text-cta' : 'text-white/70 hover:text-white'
                              }`}
                            >
                              <Heart size={16} fill={isItemLiked ? 'currentColor' : 'none'} />
                              {itemLikes > 0 && (
                                <span className="text-[10px] font-bold ml-1">{itemLikes}</span>
                              )}
                            </button>

                            {/* Botão AddButton circular (+) em .glass */}
                            <button
                              type="button"
                              onClick={(e) => handleQuickAddToCart(e, item)}
                              aria-label={`Adicionar ${item.name} ao pedido`}
                              className="glass min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-white hover:text-price transition active:scale-90 shadow-sm"
                            >
                              <Plus size={18} />
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          ))}
        </main>

        {/* =========================================================================
            4. BARRA INFERIOR FLUTUANTE EM LIQUID GLASS (.glass)
           ========================================================================= */}
        <footer className="fixed bottom-4 inset-x-4 max-w-md mx-auto z-40">
          <div className="glass rounded-full p-2 flex items-center justify-between gap-2 shadow-apple-glass">
            {/* Chamar Garçom (.glass circular/pill) */}
            <button
              type="button"
              onClick={() => setIsWaiterDrawerOpen(true)}
              className="min-h-[48px] px-4 rounded-full glass hover:bg-white/15 text-white text-xs font-bold flex items-center gap-2 transition active:scale-95"
            >
              <Bell size={18} className="text-cta" />
              <span>Chamar Garçom</span>
            </button>

            {/* Pedir a Conta / Ver Pedido (CTA) */}
            <button
              type="button"
              onClick={() => setIsBillDrawerOpen(true)}
              className="flex-1 min-h-[48px] px-4 rounded-full bg-cta hover:bg-[#d42732] text-white text-xs font-black uppercase tracking-wider flex items-center justify-between shadow-lg transition active:scale-[0.98]"
            >
              <span className="flex items-center gap-2">
                <Receipt size={16} />
                <span>Pedir a conta</span>
              </span>
              {totalCartCount > 0 && (
                <span className="glass px-2.5 py-0.5 rounded-full text-[11px] font-black text-white">
                  {totalCartCount} {cartSubtotalCents > 0 ? `• ${formatCurrency(cartSubtotalCents)}` : ''}
                </span>
              )}
            </button>
          </div>
        </footer>

        {/* Stories em Tela Cheia */}
        <StoriesViewer
          isOpen={viewMode === 'stories'}
          stories={storyList}
          tableLabel={tableLabel}
          onClose={() => setViewMode('list')}
          onAddToCart={(item) => handleQuickAddToCart({ stopPropagation: () => {} } as any, item)}
          onOpenWaiter={() => setIsWaiterDrawerOpen(true)}
          onOpenBill={() => setIsBillDrawerOpen(true)}
          onLikeItem={handleLikeItem}
        />

        {/* Modal de Detalhes do Prato */}
        <ItemDetailModal
          item={selectedItemForDetail}
          isOpen={selectedItemForDetail !== null}
          onClose={() => setSelectedItemForDetail(null)}
          onAddToCart={handleAddFromDetailModal}
          onLikeItem={handleLikeItem}
          initialLiked={selectedItemForDetail ? likedItemIds.has(selectedItemForDetail.id) : false}
        />

        {/* Gaveta Chamar Garçom */}
        <CallWaiterDrawer
          isOpen={isWaiterDrawerOpen}
          tableLabel={tableLabel}
          onClose={() => setIsWaiterDrawerOpen(false)}
          onConfirmCall={handleConfirmCallWaiter}
        />

        {/* Gaveta Fechar Conta */}
        <BillDrawer
          isOpen={isBillDrawerOpen}
          tableLabel={tableLabel}
          items={consumedItems}
          hasNewCartItems={hasNewCartItems}
          onClose={() => setIsBillDrawerOpen(false)}
          onUpdateQuantity={handleUpdateQuantity}
          onConfirmBill={handleConfirmBill}
          onSendOrder={handleSendOrder}
        />

        {/* Alerta Sólido de Mesa Fechada (--surface-2) */}
        {sessionClosedAlert && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85">
            <div className="bg-surface-2 border border-white/10 p-6 rounded-3xl max-w-sm text-center shadow-2xl flex flex-col items-center text-white">
              <div className="w-14 h-14 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mb-3">
                <Check size={28} />
              </div>
              <h3 className="text-lg font-black text-white">Mesa Encerrada</h3>
              <p className="text-xs text-text-2 mt-1 leading-relaxed">{sessionClosedAlert}</p>
              <button
                type="button"
                onClick={() => window.location.reload()}
                className="mt-4 w-full min-h-[44px] py-3 rounded-2xl bg-cta hover:bg-[#d42732] text-white text-xs font-bold transition active:scale-95"
              >
                Nova Mesa NFC
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CustomerMenu;
