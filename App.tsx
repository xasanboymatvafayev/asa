
import React, { useState, useEffect, useCallback } from 'react';
import { User, MenuItem, TableOrder, SaleRecord } from './types';
import { database, supabase } from './db';
import { DEFAULT_MENU } from './constants';
import Login from './components/Login';
import AdminDashboard from './components/AdminDashboard';
import WaiterDashboard from './components/WaiterDashboard';
import KitchenDashboard from './components/KitchenDashboard';
import CashierDashboard from './components/CashierDashboard';
import Settings from './components/Settings';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  
  const [users, setUsers] = useState<User[]>([]);
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [orders, setOrders] = useState<TableOrder[]>([]);
  const [sales, setSales] = useState<SaleRecord[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshData = useCallback(async () => {
    try {
      setError(null);
      const data = await database.getAllData();
      
      setUsers(data.users || []);
      // Agar bazada menu bo'sh bo'lsa, standart menuni ishlatamiz
      setMenu(data.menu && data.menu.length > 0 ? data.menu : DEFAULT_MENU);
      setOrders(data.orders || []);
      setSales(data.sales || []);
      
      // Auth persistence
      const savedAuth = localStorage.getItem('ROMS_AUTH_USER');
      if (savedAuth && !currentUser) {
        const parsed = JSON.parse(savedAuth);
        const user = (data.users || []).find(u => u.id === parsed.id);
        if (user) {
          setCurrentUser(user);
        } else {
          // Agar foydalanuvchi bazadan o'chirilgan bo'lsa
          localStorage.removeItem('ROMS_AUTH_USER');
        }
      }
    } catch (err: any) {
      console.error("Ma'lumotlarni yuklashda xatolik:", err);
      setError("Ma'lumotlar bazasiga ulanib bo'lmadi. Internetni va Supabase sozlamalarini tekshiring.");
    } finally {
      setIsLoading(false);
    }
  }, [currentUser]);

  useEffect(() => {
    refreshData();
    
    // REAL-TIME SUBSCRIPTION
    const channel = supabase
      .channel('schema-db-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'orders' }, refreshData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'order_items' }, refreshData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'users' }, refreshData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'sales' }, refreshData)
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [refreshData]);

  const handleLogin = (user: User) => {
    setCurrentUser(user);
    localStorage.setItem('ROMS_AUTH_USER', JSON.stringify(user));
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('ROMS_AUTH_USER');
  };

  const updateUsersState = async (updater: (prev: User[]) => User[]) => {
    const next = updater(users);
    setUsers(next);
    const changed = next.find((u, i) => users[i]?.id !== u.id || JSON.stringify(users[i]?.stats) !== JSON.stringify(u.stats));
    if (changed) await database.updateUser(changed);
  };

  if (isLoading) return (
    <div className="h-screen flex items-center justify-center bg-slate-900">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-white font-bold animate-pulse uppercase tracking-widest text-xs">Yuklanmoqda...</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="h-screen flex items-center justify-center bg-slate-50 p-6">
      <div className="max-w-md w-full bg-white p-8 rounded-3xl shadow-2xl border border-red-100 text-center">
        <div className="w-20 h-20 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
          <i className="fa-solid fa-triangle-exclamation text-3xl"></i>
        </div>
        <h2 className="text-2xl font-black text-slate-900 mb-2">Ulanishda xatolik!</h2>
        <p className="text-slate-500 text-sm mb-8 leading-relaxed">{error}</p>
        <button 
          onClick={() => { setIsLoading(true); refreshData(); }}
          className="w-full bg-slate-900 text-white font-bold py-4 rounded-2xl hover:bg-slate-800 transition-all"
        >
          Qayta urinish
        </button>
      </div>
    </div>
  );

  if (!currentUser) {
    return <Login onLogin={handleLogin} users={users} />;
  }

  return (
    <div className="flex flex-col md:flex-row h-screen bg-slate-50 overflow-hidden text-slate-900">
      {/* Mobile Top Bar */}
      <div className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center shadow-lg z-50">
        <h1 className="font-black tracking-tighter text-blue-400">ROMS PRO</h1>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2">
          <i className={`fa-solid ${isMobileMenuOpen ? 'fa-times' : 'fa-bars'} text-xl`}></i>
        </button>
      </div>

      {/* Sidebar */}
      <aside className={`
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        fixed md:relative w-64 h-full bg-slate-900 text-white flex flex-col shadow-2xl transition-transform duration-300 z-40
      `}>
        <div className="hidden md:block p-6 border-b border-slate-800">
          <h1 className="text-2xl font-black text-blue-400 tracking-tighter italic">ROMS PRO</h1>
          <p className="text-[10px] text-slate-500 uppercase font-bold tracking-[0.2em] mt-1">{currentUser.role} terminali</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2 mt-4 md:mt-0">
          <button onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }} 
            className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all ${activeTab === 'dashboard' ? 'bg-blue-600 shadow-lg text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <i className="fa-solid fa-desktop w-5 text-center"></i><span className="font-bold text-sm">Terminal</span>
          </button>
          <button onClick={() => { setActiveTab('settings'); setIsMobileMenuOpen(false); }} 
            className={`w-full flex items-center space-x-3 px-4 py-3.5 rounded-xl transition-all ${activeTab === 'settings' ? 'bg-blue-600 shadow-lg text-white' : 'text-slate-400 hover:bg-slate-800'}`}>
            <i className="fa-solid fa-user-gear w-5 text-center"></i><span className="font-bold text-sm">Sozlamalar</span>
          </button>
        </nav>

        <div className="p-4 border-t border-slate-800 bg-slate-950/50">
          <div className="mb-4 px-4 flex items-center space-x-3">
             <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center font-bold text-xs uppercase">{currentUser.name.charAt(0)}</div>
             <div className="overflow-hidden">
               <p className="text-xs font-bold truncate">{currentUser.name}</p>
               <p className="text-[9px] text-emerald-400 font-bold uppercase">Online</p>
             </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center justify-center space-x-2 bg-red-500/10 hover:bg-red-50 text-red-500 hover:text-white py-3 rounded-xl transition-all text-xs font-bold">
            <i className="fa-solid fa-power-off"></i><span>Chiqish</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto bg-slate-50 relative">
        <div className="p-4 md:p-8 max-w-7xl mx-auto">
          {activeTab === 'dashboard' && (
            <>
              {currentUser.role === 'admin' && <AdminDashboard users={users} setUsers={updateUsersState} sales={sales} />}
              {currentUser.role === 'waiter' && <WaiterDashboard currentUser={currentUser} orders={orders} setOrders={(fn: any) => {
                const next = typeof fn === 'function' ? fn(orders) : fn;
                const changedOrder = next.find((o: any, i: number) => JSON.stringify(orders[i]) !== JSON.stringify(o));
                if (changedOrder) database.createOrUpdateOrder(changedOrder);
                setOrders(next);
              }} menu={menu} users={users} setUsers={updateUsersState} />}
              {currentUser.role === 'kitchen' && <KitchenDashboard orders={orders} setOrders={setOrders} currentUser={currentUser} setUsers={updateUsersState} />}
              {currentUser.role === 'cashier' && <CashierDashboard orders={orders} setOrders={setOrders} sales={sales} setSales={setSales} currentUser={currentUser} setUsers={updateUsersState} />}
            </>
          )}
          {activeTab === 'settings' && <Settings user={currentUser} onUpdateUser={async (u) => { 
            await database.updateUser(u);
            setCurrentUser(u);
            localStorage.setItem('ROMS_AUTH_USER', JSON.stringify(u));
          }} />}
        </div>
      </main>
    </div>
  );
};

export default App;
