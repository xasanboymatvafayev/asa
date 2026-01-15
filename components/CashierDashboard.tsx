
import React, { useState, useMemo } from 'react';
import { TableOrder, SaleRecord, User } from '../types';
import { database } from '../db';

interface CashierDashboardProps {
  orders: TableOrder[];
  setOrders: React.Dispatch<React.SetStateAction<TableOrder[]>>;
  sales: SaleRecord[];
  setSales: React.Dispatch<React.SetStateAction<SaleRecord[]>>;
  currentUser: User;
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
}

const CashierDashboard: React.FC<CashierDashboardProps> = ({ orders, setOrders, sales, setSales, currentUser, setUsers }) => {
  const [selectedReceiptOrder, setSelectedReceiptOrder] = useState<TableOrder | null>(null);

  const billingOrders = useMemo(() => {
    return orders.filter(o => o.status === 'billing');
  }, [orders]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = sales.filter(s => s.date === today);
    const income = todaySales.reduce((acc, curr) => acc + Number(curr.total), 0);
    return { count: todaySales.length, income };
  }, [sales]);

  const handleCloseOrder = async (order: TableOrder) => {
    const total = order.items.reduce((acc, curr) => acc + (curr.price * curr.qty), 0);
    const newSale: SaleRecord = {
      id: Date.now().toString(),
      date: new Date().toISOString().split('T')[0],
      tableId: order.tableId,
      total,
      items: order.items,
      waiterId: order.waiterId,
      cashierId: currentUser.id
    };

    await database.finalizeOrder(order, newSale);
    
    setUsers(prev => prev.map(u => {
      if (u.id === currentUser.id) {
        return { ...u, stats: { ...u.stats, billsProcessed: (u.stats.billsProcessed || 0) + 1 } };
      }
      return u;
    }));

    setSelectedReceiptOrder(order);
  };

  return (
    <div className="space-y-8 animate-fadeIn pb-12">
      <header>
        <h2 className="text-3xl font-black text-slate-900 italic tracking-tighter uppercase">Kassa Terminali</h2>
        <p className="text-slate-500 font-bold text-xs uppercase tracking-widest">Bugungi moliyaviy hisobot</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900 p-8 rounded-[40px] shadow-2xl flex items-center justify-between overflow-hidden relative">
          <div className="relative z-10">
            <p className="text-blue-400 font-black text-[10px] uppercase tracking-[0.3em] mb-2">Kassa Jami</p>
            <h3 className="text-4xl font-black text-white italic">{stats.income.toLocaleString()} <span className="text-sm">UZS</span></h3>
          </div>
          <i className="fa-solid fa-vault text-8xl text-white/5 absolute -right-4 -bottom-4 rotate-12"></i>
        </div>
        <div className="bg-emerald-600 p-8 rounded-[40px] shadow-2xl flex items-center justify-between overflow-hidden relative">
          <div className="relative z-10">
            <p className="text-emerald-100 font-black text-[10px] uppercase tracking-[0.3em] mb-2">Yopilgan Stollar</p>
            <h3 className="text-4xl font-black text-white italic">{stats.count} <span className="text-sm">ta</span></h3>
          </div>
          <i className="fa-solid fa-receipt text-8xl text-white/5 absolute -right-4 -bottom-4 -rotate-12"></i>
        </div>
      </div>

      <div className="bg-white p-6 md:p-8 rounded-[40px] shadow-sm border border-slate-100">
        <h3 className="text-xl font-black text-slate-900 mb-8 flex items-center uppercase italic">
          <i className="fa-solid fa-clock-rotate-left mr-3 text-emerald-500"></i> Navbatdagi To'lovlar
        </h3>

        {billingOrders.length === 0 ? (
          <div className="py-20 text-center text-slate-300">
            <i className="fa-solid fa-circle-check text-5xl mb-4 opacity-20"></i>
            <p className="font-bold italic">Hozirda kutilayotgan hisoblar yo'q</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {billingOrders.map(order => {
              const total = order.items.reduce((acc, curr) => acc + (curr.price * curr.qty), 0);
              return (
                <div key={order.tableId} className="bg-slate-50 p-6 rounded-3xl border border-slate-200 hover:border-emerald-500 transition-all group">
                  <div className="flex justify-between items-center mb-6">
                    <div className="bg-slate-900 text-white w-14 h-14 rounded-2xl flex flex-col items-center justify-center font-black">
                      <span className="text-[8px] opacity-60 uppercase">Stol</span>
                      <span className="text-xl leading-none">{order.tableId}</span>
                    </div>
                    <div className="text-right">
                       <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</p>
                       <span className="text-[10px] bg-red-100 text-red-600 px-2 py-0.5 rounded-full font-black uppercase">To'lov</span>
                    </div>
                  </div>
                  <div className="space-y-1 mb-6">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Jami Summa</p>
                    <p className="text-2xl font-black text-slate-900 italic">{total.toLocaleString()} UZS</p>
                  </div>
                  <button onClick={() => handleCloseOrder(order)} className="w-full bg-emerald-600 text-white font-black py-4 rounded-2xl transition-all shadow-xl shadow-emerald-600/20 active:scale-95 text-xs uppercase tracking-widest italic">To'lovni qabul qilish</button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Receipt Modal */}
      {selectedReceiptOrder && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md flex items-center justify-center p-6 z-[60]">
          <div className="bg-white p-8 rounded-[40px] shadow-2xl w-full max-w-sm animate-fadeIn">
            <div className="text-center border-b-2 border-dashed border-slate-100 pb-6 mb-6">
              <h3 className="font-black text-3xl tracking-tighter italic text-blue-600">ROMS PRO</h3>
              <p className="text-[10px] text-slate-400 font-black uppercase tracking-[0.3em] mt-2">Xarid Cheki</p>
            </div>
            <div className="flex justify-between text-[10px] font-black text-slate-500 mb-6 uppercase tracking-widest">
              <span>Stol: {selectedReceiptOrder.tableId}</span>
              <span>{new Date().toLocaleDateString()}</span>
            </div>
            <div className="space-y-4 mb-8">
              {selectedReceiptOrder.items.map((item, idx) => (
                <div key={idx} className="flex justify-between text-xs font-bold">
                  <span className="text-slate-600 italic">{item.qty}x {item.name}</span>
                  <span className="text-slate-900">{(item.price * item.qty).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <div className="border-t-2 border-dashed border-slate-100 pt-6 space-y-2 mb-8">
              <div className="flex justify-between text-2xl font-black tracking-tighter italic">
                <span>JAMI:</span>
                <span>{selectedReceiptOrder.items.reduce((acc, curr) => acc + (curr.price * curr.qty), 0).toLocaleString()} <span className="text-sm">UZS</span></span>
              </div>
              <p className="text-[9px] text-center text-slate-400 font-bold uppercase tracking-[0.2em] pt-4 italic">Xarid uchun rahmat!</p>
            </div>
            <button onClick={() => setSelectedReceiptOrder(null)} className="w-full bg-slate-900 text-white font-black py-4 rounded-2xl hover:bg-slate-800 transition-all text-xs uppercase tracking-widest">Yopish</button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CashierDashboard;
