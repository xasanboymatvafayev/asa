
import React, { useEffect, useRef, useState, useMemo } from 'react';
import { TableOrder, OrderItem, User } from '../types';
import { NOTIFICATION_SOUND } from '../constants';
import { database } from '../db';

interface KitchenDashboardProps {
  orders: TableOrder[];
  setOrders: React.Dispatch<React.SetStateAction<TableOrder[]>>;
  currentUser: User;
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
}

const KitchenDashboard: React.FC<KitchenDashboardProps> = ({ orders, setOrders, currentUser, setUsers }) => {
  const [prevOrderCount, setPrevOrderCount] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const activeKitchenItems = useMemo(() => {
    return orders
      .filter(o => o.status === 'active')
      .flatMap(o => o.items.filter(i => i.status === 'preparing' || i.status === 'ready').map(i => ({ ...i, tableId: o.tableId })));
  }, [orders]);

  useEffect(() => {
    if (activeKitchenItems.length > prevOrderCount) {
      if (!audioRef.current) audioRef.current = new Audio(NOTIFICATION_SOUND);
      audioRef.current.play().catch(e => console.log('Audio error:', e));
    }
    setPrevOrderCount(activeKitchenItems.length);
  }, [activeKitchenItems.length, prevOrderCount]);

  const handleMarkReady = async (tableId: number, itemId: string) => {
    await database.markItemStatus(tableId, itemId, 'ready');
    
    setUsers(prev => prev.map(u => {
      if (u.id === currentUser.id) {
        return { ...u, stats: { ...u.stats, dishesPrepared: (u.stats.dishesPrepared || 0) + 1 } };
      }
      return u;
    }));
  };

  const handleMarkServed = async (tableId: number, itemId: string) => {
    await database.markItemStatus(tableId, itemId, 'served');
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      <header className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-3xl font-black text-slate-900 italic tracking-tighter uppercase">Oshxona</h2>
          <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">Buyurtmalar navbati</p>
        </div>
        <div className="bg-amber-100 px-6 py-3 rounded-2xl flex items-center space-x-3 border border-amber-200">
          <i className="fa-solid fa-fire-burner text-amber-600 animate-pulse"></i>
          <span className="text-amber-800 font-black text-sm uppercase">Faol: {activeKitchenItems.filter(i => i.status === 'preparing').length} ta</span>
        </div>
      </header>

      {activeKitchenItems.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-32 bg-white rounded-3xl border border-slate-100 shadow-sm">
          <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-6">
            <i className="fa-solid fa-mug-hot text-4xl text-slate-300"></i>
          </div>
          <h3 className="text-xl font-bold text-slate-400">Yangi buyurtmalar kutilmoqda...</h3>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {activeKitchenItems.map((item, idx) => (
            <div key={item.id + idx} className={`p-6 rounded-3xl shadow-sm border-2 transition-all ${
                item.status === 'ready' ? 'bg-emerald-50 border-emerald-200 opacity-60' : 'bg-white border-slate-100 shadow-xl'
              }`}>
              <div className="flex justify-between items-start mb-4">
                <span className="bg-slate-900 text-white px-3 py-1 rounded-lg text-[10px] font-black uppercase tracking-widest">Stol {item.tableId}</span>
                <span className="text-[10px] text-slate-400 font-bold">{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              <h4 className="text-lg font-black text-slate-900 leading-tight mb-2 uppercase">{item.name}</h4>
              <div className="flex items-center space-x-2 mb-6">
                <span className="text-blue-600 font-black text-2xl">x{item.qty}</span>
                <span className="text-slate-400 text-[10px] font-black uppercase tracking-widest">• Miqdor</span>
              </div>
              {item.status === 'preparing' ? (
                <button onClick={() => handleMarkReady(item.tableId, item.id)} className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl transition-all shadow-lg active:scale-95 text-xs uppercase tracking-widest italic">Tayyor bo'ldi</button>
              ) : (
                <button onClick={() => handleMarkServed(item.tableId, item.id)} className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl transition-all shadow-lg active:scale-95 text-xs uppercase tracking-widest italic">Topshirildi</button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default KitchenDashboard;
