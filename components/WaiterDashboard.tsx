
import React, { useState, useMemo } from 'react';
import { User, MenuItem, TableOrder, OrderItem, OrderItemStatus } from '../types';
import { TABLES_COUNT } from '../constants';

interface WaiterDashboardProps {
  currentUser: User;
  orders: TableOrder[];
  setOrders: React.Dispatch<React.SetStateAction<TableOrder[]>>;
  menu: MenuItem[];
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
}

const WaiterDashboard: React.FC<WaiterDashboardProps> = ({ currentUser, orders, setOrders, menu, users, setUsers }) => {
  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [showMenuOnMobile, setShowMenuOnMobile] = useState(false);

  const tableStatuses = useMemo(() => {
    const statuses: Record<number, 'empty' | 'occupied' | 'billing'> = {};
    for (let i = 1; i <= TABLES_COUNT; i++) {
      const order = orders.find(o => o.tableId === i && o.status !== 'paid');
      if (!order) statuses[i] = 'empty';
      else if (order.status === 'billing') statuses[i] = 'billing';
      else statuses[i] = 'occupied';
    }
    return statuses;
  }, [orders]);

  const currentOrder = useMemo(() => {
    return orders.find(o => o.tableId === selectedTable && o.status !== 'paid');
  }, [orders, selectedTable]);

  const handleAddToOrder = (menuItem: MenuItem) => {
    if (!selectedTable) return;

    setOrders(prev => {
      const activeOrderIdx = prev.findIndex(o => o.tableId === selectedTable && o.status === 'active');
      
      if (activeOrderIdx === -1) {
        const newOrder: TableOrder = {
          tableId: selectedTable,
          waiterId: currentUser.id,
          startTime: Date.now(),
          status: 'active',
          items: [{
            id: Date.now().toString() + Math.random(),
            menuItemId: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            qty: 1,
            status: 'pending',
            timestamp: Date.now()
          }]
        };
        return [...prev, newOrder];
      } else {
        const updatedOrders = [...prev];
        const existingOrder = { ...updatedOrders[activeOrderIdx] };
        const updatedItems = [...existingOrder.items];
        const sameItemIdx = updatedItems.findIndex(i => i.menuItemId === menuItem.id && i.status === 'pending');
        
        if (sameItemIdx > -1) {
          updatedItems[sameItemIdx] = { ...updatedItems[sameItemIdx], qty: updatedItems[sameItemIdx].qty + 1 };
        } else {
          updatedItems.push({
            id: Date.now().toString() + Math.random(),
            menuItemId: menuItem.id,
            name: menuItem.name,
            price: menuItem.price,
            qty: 1,
            status: 'pending',
            timestamp: Date.now()
          });
        }
        existingOrder.items = updatedItems;
        updatedOrders[activeOrderIdx] = existingOrder;
        return updatedOrders;
      }
    });
  };

  const handleSendToKitchen = () => {
    if (!currentOrder) return;
    const hasPending = currentOrder.items.some(i => i.status === 'pending');
    if (!hasPending) {
      alert("Yangi qo'shilgan taomlar yo'q!");
      return;
    }
    setOrders(prev => prev.map(o => {
      if (o.tableId === selectedTable && o.status === 'active') {
        const items = o.items.map(i => i.status === 'pending' ? { ...i, status: 'preparing' as OrderItemStatus } : i);
        return { ...o, items };
      }
      return o;
    }));
    alert('Buyurtma oshxonaga yuborildi!');
  };

  const handleSendToCashier = () => {
    if (!currentOrder) return;
    const allServed = currentOrder.items.every(i => i.status === 'served' || i.status === 'ready');
    if (!allServed && !confirm("Ba'zi taomlar hali yetkazilmagan. Shunda ham stolni yopamizmi?")) return;

    if (confirm('Hisobni kassaga yuborishni tasdiqlaysizmi?')) {
      setOrders(prev => prev.map(o => {
        if (o.tableId === selectedTable && o.status === 'active') {
          return { ...o, status: 'billing' as const };
        }
        return o;
      }));
      
      setUsers(prev => prev.map(u => {
        if (u.id === currentUser.id) {
          return { ...u, stats: { ...u.stats, tablesServed: (u.stats.tablesServed || 0) + 1 } };
        }
        return u;
      }));
      setSelectedTable(null);
    }
  };

  const filteredMenu = menu.filter(m => m.name.toLowerCase().includes(searchTerm.toLowerCase()));

  return (
    <div className="flex flex-col h-full space-y-4 md:space-y-6 animate-fadeIn pb-12">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900 uppercase italic tracking-tighter">Terminal</h2>
          <p className="text-slate-500 font-bold text-xs uppercase tracking-widest mt-1">
            {selectedTable ? `Stol #${selectedTable}` : 'Stol tanlang'} • {currentUser.name}
          </p>
        </div>
        {selectedTable && (
           <button 
             onClick={() => setShowMenuOnMobile(!showMenuOnMobile)}
             className="md:hidden bg-blue-600 text-white font-bold py-3 rounded-2xl flex items-center justify-center space-x-2"
           >
             <i className={`fa-solid ${showMenuOnMobile ? 'fa-list-check' : 'fa-plus-circle'}`}></i>
             <span>{showMenuOnMobile ? 'Buyurtmani ko\'rish' : 'Menu qo\'shish'}</span>
           </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 md:gap-8 flex-1 overflow-hidden min-h-0">
        {/* Tables Sidebar */}
        <div className={`${selectedTable && 'hidden md:block'} md:col-span-4 bg-white p-4 md:p-6 rounded-3xl shadow-sm border border-slate-100 overflow-auto`}>
          <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-3 gap-3">
            {Array.from({ length: TABLES_COUNT }).map((_, i) => {
              const tableId = i + 1;
              const status = tableStatuses[tableId];
              return (
                <button
                  key={tableId}
                  onClick={() => setSelectedTable(tableId)}
                  className={`aspect-square rounded-2xl border-2 flex flex-col items-center justify-center transition-all ${
                    selectedTable === tableId ? 'border-blue-600 ring-4 ring-blue-50 bg-blue-50 text-blue-600' : 
                    status === 'occupied' ? 'bg-amber-50 border-amber-100 text-amber-700' :
                    status === 'billing' ? 'bg-red-50 border-red-200 text-red-700 animate-pulse' :
                    'bg-slate-50 border-slate-100 text-slate-400 hover:border-slate-200'
                  }`}
                >
                  <span className="text-[10px] font-black uppercase mb-1">{tableId}</span>
                  <i className={`fa-solid ${status === 'empty' ? 'fa-chair' : 'fa-utensils'} text-sm md:text-lg`}></i>
                </button>
              );
            })}
          </div>
        </div>

        {/* Order & Menu View */}
        <div className={`${!selectedTable && 'hidden md:flex'} md:col-span-8 flex flex-col h-full overflow-hidden bg-white rounded-3xl shadow-sm border border-slate-100`}>
          <div className="flex flex-1 overflow-hidden relative">
            {/* Items View */}
            <div className={`
              ${showMenuOnMobile ? 'hidden md:flex' : 'flex'}
              flex-col w-full md:w-1/2 border-r border-slate-100 h-full
            `}>
              <div className="p-4 bg-slate-900 text-white flex justify-between items-center shrink-0">
                <span className="font-black text-sm uppercase tracking-widest italic">Stol #{selectedTable}</span>
                <button onClick={() => setSelectedTable(null)} className="p-2 -mr-2"><i className="fa-solid fa-times"></i></button>
              </div>
              <div className="flex-1 overflow-auto p-4 space-y-3">
                {currentOrder?.items.length ? currentOrder.items.map(item => (
                  <div key={item.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 flex justify-between items-center group">
                    <div>
                      <p className="text-sm font-black text-slate-800 uppercase tracking-tight leading-none">{item.name}</p>
                      <div className="flex items-center gap-2 mt-2">
                         <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-lg uppercase border ${
                            item.status === 'ready' ? 'bg-emerald-500 text-white border-emerald-400 animate-bounce' :
                            item.status === 'preparing' ? 'bg-amber-400 text-white border-amber-300' :
                            item.status === 'served' ? 'bg-blue-500 text-white border-blue-400' :
                            'bg-slate-200 text-slate-500 border-slate-300'
                          }`}>
                            {item.status}
                          </span>
                          <span className="text-[10px] text-slate-400 font-bold tracking-widest">{item.qty} ta</span>
                      </div>
                    </div>
                    <p className="font-black text-slate-900 text-sm">{(item.price * item.qty).toLocaleString()}</p>
                  </div>
                )) : (
                  <div className="h-full flex flex-col items-center justify-center opacity-30 italic text-slate-400 text-sm">
                    <i className="fa-solid fa-cart-shopping text-3xl mb-2"></i>
                    Taom qo'shing...
                  </div>
                )}
              </div>
              <div className="p-4 bg-slate-900 text-white space-y-3 shrink-0">
                <div className="flex justify-between items-end">
                  <span className="text-[10px] font-black uppercase text-slate-500">Umumiy hisob:</span>
                  <span className="text-xl font-black italic">{currentOrder?.items.reduce((acc, curr) => acc + (curr.price * curr.qty), 0).toLocaleString() || 0} UZS</span>
                </div>
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <button onClick={handleSendToKitchen} className="bg-amber-500 text-white py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-amber-500/20 active:scale-95">Oshxonaga</button>
                  <button onClick={handleSendToCashier} className="bg-emerald-500 text-white py-3.5 rounded-2xl font-black text-[10px] uppercase tracking-widest shadow-lg shadow-emerald-500/20 active:scale-95">Kassaga</button>
                </div>
              </div>
            </div>

            {/* Menu View */}
            <div className={`
              ${showMenuOnMobile ? 'flex' : 'hidden md:flex'}
              flex-col w-full md:w-1/2 bg-slate-50 h-full
            `}>
              <div className="p-4 shrink-0">
                <div className="relative">
                  <input 
                    placeholder="Menu qidirish..." 
                    className="w-full pl-10 pr-4 py-3 bg-white rounded-2xl border-none shadow-sm text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  <i className="fa-solid fa-search absolute left-4 top-1/2 -translate-y-1/2 text-slate-300 text-sm"></i>
                </div>
              </div>
              <div className="flex-1 overflow-auto px-4 pb-4 space-y-2">
                {filteredMenu.map(m => (
                  <button 
                    key={m.id}
                    onClick={() => handleAddToOrder(m)}
                    className="w-full p-4 bg-white rounded-2xl shadow-sm hover:shadow-md transition-all text-left flex justify-between items-center group active:scale-95 border-2 border-transparent hover:border-blue-100"
                  >
                    <div>
                      <p className="text-[8px] text-blue-500 font-black uppercase tracking-[0.2em] mb-1">{m.category}</p>
                      <p className="font-black text-slate-800 uppercase tracking-tight leading-none text-sm">{m.name}</p>
                    </div>
                    <p className="font-black text-slate-900 text-xs bg-slate-50 px-3 py-1.5 rounded-xl">{m.price.toLocaleString()}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default WaiterDashboard;
