'use client';

import React, { useState, useMemo } from 'react';
import { VerifiedGuestSession } from '../../types/floorplan';
import { useFloorPlanStore, TABLE_STATUS_COLORS } from '../../store/floorplan-store';
import { RESTAURANT_MENU_CATEGORIES, RESTAURANT_MENU_ITEMS } from '../../data/restaurant-menu';
import { MenuItem, OrderItem, TableOrder } from '../../types/menu';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  CheckCircle2,
  Bell,
  Receipt,
  Search,
  Sparkles,
  ArrowRight,
  Clock,
  ChevronLeft,
} from 'lucide-react';

interface GuestTableExperienceProps {
  session: VerifiedGuestSession;
  onClose?: () => void;
}

export const GuestTableExperience: React.FC<GuestTableExperienceProps> = ({ session, onClose }) => {
  const { table, restaurant } = session;
  const {
    venueName,
    currency,
    activeOrders,
    addOrderForTable,
    updateTableStatusOptimistic,
    addActivityEvent,
  } = useFloorPlanStore();

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [cart, setCart] = useState<{ [itemId: string]: number }>({});
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [orderNotes, setOrderNotes] = useState('');
  const [orderSubmitted, setOrderSubmitted] = useState(false);
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [billRequested, setBillRequested] = useState(false);

  if (!table) return null;

  const currentCurrency = currency || restaurant?.currency || 'KM';
  const displayVenueName = venueName || restaurant?.name || 'Gourmet Restoran';
  const tableOrders = activeOrders[table.id] || [];

  // Filter menu items
  const filteredItems = useMemo(() => {
    return RESTAURANT_MENU_ITEMS.filter((item) => {
      const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
      const matchesSearch =
        item.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.description.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  // Cart operations
  const addToCart = (item: MenuItem) => {
    setCart((prev) => ({
      ...prev,
      [item.id]: (prev[item.id] || 0) + 1,
    }));
  };

  const removeFromCart = (itemId: string) => {
    setCart((prev) => {
      const next = { ...prev };
      if (next[itemId] > 1) {
        next[itemId] -= 1;
      } else {
        delete next[itemId];
      }
      return next;
    });
  };

  const cartItemsList: OrderItem[] = useMemo(() => {
    return Object.entries(cart)
      .map(([itemId, quantity]) => {
        const item = RESTAURANT_MENU_ITEMS.find((m) => m.id === itemId);
        if (!item || quantity <= 0) return null;
        return { item, quantity };
      })
      .filter((x): x is OrderItem => x !== null);
  }, [cart]);

  const totalCartCount = useMemo(() => {
    return Object.values(cart).reduce((sum, count) => sum + count, 0);
  }, [cart]);

  const totalCartPrice = useMemo(() => {
    return cartItemsList.reduce((sum, orderItem) => sum + orderItem.item.price * orderItem.quantity, 0);
  }, [cartItemsList]);

  // Handle Order Submit
  const handleConfirmOrder = () => {
    if (cartItemsList.length === 0) return;

    const newOrder: TableOrder = {
      id: `ord-${Date.now().toString(36)}`,
      tableId: table.id,
      tableNumber: table.number,
      items: cartItemsList,
      totalAmount: totalCartPrice,
      notes: orderNotes.trim() || undefined,
      status: 'RECEIVED',
      createdAt: new Date().toISOString(),
    };

    addOrderForTable(table.id, newOrder);
    addActivityEvent({
      tableId: table.id,
      tableNumber: table.number,
      type: 'ORDER_PLACED',
      title: `Nova Narudžba (Sto ${table.number})`,
      description: `${cartItemsList.map((ci) => `${ci.quantity}x ${ci.item.name}`).join(', ')}${orderNotes ? ` • Napomena: ${orderNotes}` : ''}`,
      amount: totalCartPrice,
    });
    setCart({});
    setIsCartOpen(false);
    setOrderSubmitted(true);
  };

  // Call Waiter
  const handleCallWaiter = () => {
    setWaiterCalled(true);
    addActivityEvent({
      tableId: table.id,
      tableNumber: table.number,
      type: 'WAITER_CALLED',
      title: `Poziv Konobara (Sto ${table.number})`,
      description: `Gost za stolom ${table.number} poziva konobara za uslugu.`,
    });
    setTimeout(() => setWaiterCalled(false), 5000);
  };

  // Request Bill
  const handleRequestBill = () => {
    setBillRequested(true);
    updateTableStatusOptimistic(table.id, 'BILL_PENDING');
    const totalActive = tableOrders.reduce((sum, o) => sum + o.totalAmount, 0) + (totalCartCount > 0 ? totalCartPrice : 0);
    addActivityEvent({
      tableId: table.id,
      tableNumber: table.number,
      type: 'BILL_REQUESTED',
      title: `Zahtjev za Račun (Sto ${table.number})`,
      description: `Gost za stolom ${table.number} želi platiti račun.`,
      amount: totalActive > 0 ? totalActive : undefined,
    });
  };

  return (
    <div className="min-h-full bg-slate-950 text-slate-100 flex flex-col font-sans select-none relative pb-28">
      {/* Top Header */}
      <header className="sticky top-0 z-30 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-4 py-3 shadow-md">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[10px] uppercase font-bold tracking-wider text-sky-400 block font-mono">
              Digitalni Meni za Sto
            </span>
            <h1 className="text-base font-extrabold text-white tracking-tight leading-tight">
              {displayVenueName}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <span className="bg-sky-500/15 text-sky-300 border border-sky-500/30 font-mono font-bold text-xs px-2.5 py-1 rounded-full shadow-sm">
              Sto {table.number}
            </span>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Quick Quick Call Actions Bar */}
        <div className="mt-2.5 flex items-center gap-2 text-xs">
          <button
            type="button"
            onClick={handleCallWaiter}
            className={`flex-1 py-1.5 px-2 rounded-xl font-semibold border flex items-center justify-center gap-1.5 transition ${
              waiterCalled
                ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            <span>{waiterCalled ? 'Konobar pozvan!' : 'Pozovi Konobara'}</span>
          </button>

          <button
            type="button"
            onClick={handleRequestBill}
            className={`flex-1 py-1.5 px-2 rounded-xl font-semibold border flex items-center justify-center gap-1.5 transition ${
              billRequested
                ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                : 'bg-slate-800/80 border-slate-700/80 text-slate-300 hover:bg-slate-800'
            }`}
          >
            <Receipt className="w-3.5 h-3.5" />
            <span>{billRequested ? 'Račun zatražen' : 'Zatraži Račun'}</span>
          </button>
        </div>
      </header>

      {/* If Order Submitted Banner */}
      {orderSubmitted && (
        <div className="m-4 p-4 rounded-2xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 shadow-xl animate-fadeIn">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-emerald-400 flex-shrink-0 mt-0.5" />
            <div>
              <strong className="block text-sm text-white font-bold">
                Narudžba je poslana u kuhinju!
              </strong>
              <p className="text-xs text-emerald-300/90 mt-0.5 leading-snug">
                Vaša narudžba za <strong>Sto {table.number}</strong> je zaprimljena. Kuhinja i osoblje pripremaju vaša jela.
              </p>
              <button
                type="button"
                onClick={() => setOrderSubmitted(false)}
                className="mt-2 text-xs font-bold text-emerald-400 hover:underline"
              >
                + Dodaj još artikala u narudžbu
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Active Orders Summary if table has pending orders */}
      {tableOrders.length > 0 && !orderSubmitted && (
        <div className="mx-4 mt-3 p-3 bg-slate-900/90 rounded-2xl border border-sky-900/60 flex items-center justify-between text-xs font-mono">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-slate-300">
              Aktivna narudžba: <strong>{tableOrders.length} ticket(a)</strong>
            </span>
          </div>
          <span className="text-sky-400 font-bold">
            {tableOrders.reduce((sum, o) => sum + o.totalAmount, 0).toFixed(2)} {currentCurrency}
          </span>
        </div>
      )}

      {/* Search Input */}
      <div className="px-4 pt-3 pb-1">
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Pretraži jela, pića, deserte..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-sky-500"
          />
        </div>
      </div>

      {/* Category Pills Slider */}
      <div className="px-4 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar">
        {RESTAURANT_MENU_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition border ${
                isSelected
                  ? 'bg-sky-600 text-white border-sky-500 shadow-md shadow-sky-600/30'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Menu Item Cards List */}
      <div className="px-4 space-y-3 pt-2">
        {filteredItems.map((item) => {
          const qtyInCart = cart[item.id] || 0;

          return (
            <div
              key={item.id}
              className="bg-slate-900/90 border border-slate-800/90 rounded-2xl p-3.5 shadow-md flex items-start justify-between gap-3 transition hover:border-slate-700"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-800 flex items-center justify-center font-mono font-bold text-[10px] text-sky-400 flex-shrink-0 border border-slate-700 shadow-inner">
                {item.category.slice(0, 3).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <h3 className="text-sm font-bold text-white tracking-tight truncate">
                    {item.name}
                  </h3>
                  {item.isPopular && (
                    <span className="text-[9px] bg-amber-500/20 text-amber-300 border border-amber-500/30 px-1.5 py-0.2 rounded font-semibold">
                      Popularno
                    </span>
                  )}
                </div>

                <p className="text-[11px] text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                  {item.description}
                </p>

                <div className="mt-2 flex items-center justify-between">
                  <span className="text-sm font-extrabold text-sky-400 font-mono">
                    {item.price.toFixed(2)} {currentCurrency}
                  </span>

                  {/* Add / Modify Cart Controls */}
                  {qtyInCart > 0 ? (
                    <div className="flex items-center gap-2 bg-slate-950 border border-sky-500/40 px-2 py-1 rounded-xl">
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        className="w-5 h-5 rounded-md bg-slate-800 hover:bg-slate-700 text-white flex items-center justify-center text-xs font-bold"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="font-mono text-xs font-bold text-sky-300 min-w-[14px] text-center">
                        {qtyInCart}
                      </span>
                      <button
                        type="button"
                        onClick={() => addToCart(item)}
                        className="w-5 h-5 rounded-md bg-sky-600 hover:bg-sky-500 text-white flex items-center justify-center text-xs font-bold"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      className="px-3 py-1 bg-sky-600/20 hover:bg-sky-600 text-sky-300 hover:text-white border border-sky-500/40 rounded-xl text-xs font-bold transition flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Dodaj</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Cart Button (when items selected) */}
      {totalCartCount > 0 && (
        <div className="fixed bottom-4 left-4 right-4 z-40 max-w-sm mx-auto">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full py-3.5 px-5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl font-bold text-sm border border-blue-400/30 flex items-center justify-between transition-all active:scale-[0.98]"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-white text-slate-950 text-xs font-black flex items-center justify-center">
                {totalCartCount}
              </span>
              <span>Pogledaj Korpu</span>
            </div>
            <div className="flex items-center gap-2 font-mono">
              <span className="text-sky-200">
                {totalCartPrice.toFixed(2)} {currentCurrency}
              </span>
              <ArrowRight className="w-4 h-4" />
            </div>
          </button>
        </div>
      )}

      {/* Cart Drawer Modal */}
      {isCartOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md animate-fadeIn">
          <div className="bg-slate-900 border border-slate-800 rounded-t-3xl sm:rounded-3xl max-w-md w-full p-5 max-h-[90vh] flex flex-col shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-sky-400" />
                <h2 className="text-base font-extrabold text-white">
                  Vaša Narudžba &bull; Sto {table.number}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsCartOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            {/* Selected Items List */}
            <div className="flex-1 overflow-y-auto space-y-2 pr-1 my-2">
              {cartItemsList.map(({ item, quantity }) => (
                <div
                  key={item.id}
                  className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-xl">{item.emoji}</span>
                    <div>
                      <strong className="block text-white font-bold">{item.name}</strong>
                      <span className="text-sky-400 font-mono">
                        {(item.price * quantity).toFixed(2)} {currentCurrency}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => removeFromCart(item.id)}
                      className="w-6 h-6 bg-slate-800 hover:bg-slate-700 text-white rounded flex items-center justify-center font-bold"
                    >
                      -
                    </button>
                    <span className="font-mono text-xs font-bold text-white min-w-[14px] text-center">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => addToCart(item)}
                      className="w-6 h-6 bg-sky-600 hover:bg-sky-500 text-white rounded flex items-center justify-center font-bold"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Kitchen Notes */}
            <div className="my-3">
              <label className="block text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Posebne napomene za kuhinju (opcionalno):
              </label>
              <textarea
                value={orderNotes}
                onChange={(e) => setOrderNotes(e.target.value)}
                placeholder="npr. Bez luka, sok sa puno leda, jelo manje začinjeno..."
                rows={2}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-sky-500"
              />
            </div>

            {/* Total and Submit */}
            <div className="border-t border-slate-800 pt-3 space-y-3">
              <div className="flex items-center justify-between font-mono text-sm">
                <span className="text-slate-400">Ukupno za platiti:</span>
                <strong className="text-lg text-white">
                  {totalCartPrice.toFixed(2)} {currentCurrency}
                </strong>
              </div>

              <button
                type="button"
                onClick={handleConfirmOrder}
                className="w-full py-3.5 px-4 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-bold text-sm border border-emerald-500/50 flex items-center justify-center gap-2 transition"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>Pošalji Narudžbu za Sto {table.number}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
