
import React, { useState, useMemo } from 'react';
import { User, Role, SaleRecord } from '../types';
import { database } from '../db';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';

interface AdminDashboardProps {
  users: User[];
  setUsers: React.Dispatch<React.SetStateAction<User[]>>;
  sales: SaleRecord[];
}

const AdminDashboard: React.FC<AdminDashboardProps> = ({ users, setUsers, sales }) => {
  const [newName, setNewName] = useState('');
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<Role>('waiter');

  const topPerformers = useMemo(() => {
    const waiters = users.filter(u => u.role === 'waiter')
      .sort((a, b) => (b.stats.tablesServed || 0) - (a.stats.tablesServed || 0))
      .slice(0, 3);
    
    const cashiers = users.filter(u => u.role === 'cashier')
      .sort((a, b) => (b.stats.billsProcessed || 0) - (a.stats.billsProcessed || 0))
      .slice(0, 3);

    return { waiters, cashiers };
  }, [users]);

  const stats = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    const todaySales = sales.filter(s => s.date === today);
    const dailyIncome = todaySales.reduce((acc, curr) => acc + curr.total, 0);
    const monthlyIncome = sales.reduce((acc, curr) => acc + curr.total, 0);
    return { dailyIncome, monthlyIncome, totalOrders: sales.length };
  }, [sales]);

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName || !newUsername || !newPassword) return;

    const newUserBase = {
      name: newName,
      username: newUsername,
      password: newPassword,
      role: newRole,
      stats: { tablesServed: 0, billsProcessed: 0, dishesPrepared: 0 }
    };

    try {
      await database.addUser(newUserBase);
      // Real-time listener handles the state update
      setNewName('');
      setNewUsername('');
      setNewPassword('');
      alert('Xodim muvaffaqiyatli qo\'shildi!');
    } catch (err) {
      alert('Xatolik yuz berdi. Username takrorlanmaganligini tekshiring.');
    }
  };

  const handleDeleteUser = async (id: string) => {
    if (confirm('Haqiqatan ham bu xodimni o\'chirmoqchimisiz?')) {
      await database.deleteUser(id);
    }
  };

  const chartData = useMemo(() => {
    const groups: Record<string, number> = {};
    sales.forEach(s => {
      groups[s.date] = (groups[s.date] || 0) + s.total;
    });
    return Object.entries(groups).map(([date, amount]) => ({ 
      date: date.split('-').slice(1).join('/'), 
      amount 
    })).slice(-7);
  }, [sales]);

  return (
    <div className="space-y-6 md:space-y-8 animate-fadeIn pb-12">
      <header>
        <h2 className="text-2xl md:text-3xl font-black text-slate-900 tracking-tight italic uppercase">Admin Dashboard</h2>
        <p className="text-slate-500 font-bold text-sm tracking-wide">Bugungi holat va xodimlar boshqaruvi</p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center shrink-0">
            <i className="fa-solid fa-sack-dollar text-xl"></i>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Bugun</p>
            <p className="text-lg md:text-xl font-black text-slate-900 truncate">{stats.dailyIncome.toLocaleString()} UZS</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center shrink-0">
            <i className="fa-solid fa-chart-line text-xl"></i>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Oy jami</p>
            <p className="text-lg md:text-xl font-black text-slate-900 truncate">{stats.monthlyIncome.toLocaleString()} UZS</p>
          </div>
        </div>
        <div className="bg-white p-5 rounded-3xl shadow-sm border border-slate-100 flex items-center space-x-4">
          <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-2xl flex items-center justify-center shrink-0">
            <i className="fa-solid fa-ticket text-xl"></i>
          </div>
          <div className="min-w-0">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Sotuvlar</p>
            <p className="text-lg md:text-xl font-black text-slate-900 truncate">{stats.totalOrders} ta</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-slate-900 text-white p-6 rounded-3xl shadow-xl">
          <h3 className="text-lg font-black mb-6 flex items-center text-blue-400 uppercase italic">
             <i className="fa-solid fa-crown mr-3"></i> Top Afitsantlar
          </h3>
          <div className="space-y-4">
            {topPerformers.waiters.length > 0 ? topPerformers.waiters.map((w, idx) => (
              <div key={w.id} className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/10">
                <div className="flex items-center space-x-3">
                  <span className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-amber-400 text-slate-900' : 'bg-slate-800'}`}>
                    {idx + 1}
                  </span>
                  <p className="font-bold text-sm">{w.name}</p>
                </div>
                <span className="text-xs font-black text-blue-400 uppercase">{w.stats.tablesServed} Stol</span>
              </div>
            )) : <p className="text-slate-500 italic text-sm">Hali ma'lumot yo'q</p>}
          </div>
        </div>
        
        <div className="bg-emerald-900 text-white p-6 rounded-3xl shadow-xl">
          <h3 className="text-lg font-black mb-6 flex items-center text-emerald-400 uppercase italic">
             <i className="fa-solid fa-award mr-3"></i> Top Kassirlar
          </h3>
          <div className="space-y-4">
            {topPerformers.cashiers.length > 0 ? topPerformers.cashiers.map((c, idx) => (
              <div key={c.id} className="flex items-center justify-between p-3 bg-white/5 rounded-2xl border border-white/10">
                <div className="flex items-center space-x-3">
                  <span className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-black ${idx === 0 ? 'bg-amber-400 text-slate-900' : 'bg-slate-800'}`}>
                    {idx + 1}
                  </span>
                  <p className="font-bold text-sm">{c.name}</p>
                </div>
                <span className="text-xs font-black text-emerald-400 uppercase">{c.stats.billsProcessed} Chek</span>
              </div>
            )) : <p className="text-slate-500 italic text-sm">Hali ma'lumot yo'q</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 order-2 lg:order-1">
          <h3 className="text-lg font-black text-slate-900 mb-6 flex items-center uppercase italic">
            <i className="fa-solid fa-users-gear mr-3 text-blue-500"></i>
            Xodimlar Ro'yxati
          </h3>
          
          <div className="overflow-x-auto -mx-6 md:mx-0">
            <table className="w-full text-left min-w-[500px] md:min-w-0">
              <thead>
                <tr className="border-b border-slate-50">
                  <th className="pb-4 font-black text-[10px] text-slate-400 uppercase tracking-widest px-6 md:px-0">Xodim</th>
                  <th className="pb-4 font-black text-[10px] text-slate-400 uppercase tracking-widest">Vazifasi</th>
                  <th className="pb-4 font-black text-[10px] text-slate-400 uppercase tracking-widest">Natija</th>
                  <th className="pb-4 font-black text-[10px] text-slate-400 uppercase tracking-widest text-right px-6 md:px-0">Boshqaruv</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {users.map(u => (
                  <tr key={u.id} className="group hover:bg-slate-50/50 transition-colors">
                    <td className="py-4 px-6 md:px-0">
                      <p className="font-bold text-sm text-slate-900">{u.name}</p>
                      <p className="text-[10px] text-slate-400 font-bold uppercase tracking-tighter">@{u.username}</p>
                    </td>
                    <td className="py-4">
                      <span className={`text-[9px] font-black px-2 py-0.5 rounded-lg uppercase border ${
                        u.role === 'admin' ? 'bg-purple-50 text-purple-700 border-purple-100' :
                        u.role === 'waiter' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                        u.role === 'kitchen' ? 'bg-amber-50 text-amber-700 border-amber-100' :
                        'bg-emerald-50 text-emerald-700 border-emerald-100'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-4 font-black text-slate-600 text-xs">
                      {u.role === 'waiter' && <span className="text-blue-600">🪑 {u.stats.tablesServed || 0}</span>}
                      {u.role === 'cashier' && <span className="text-emerald-600">🧾 {u.stats.billsProcessed || 0}</span>}
                      {u.role === 'kitchen' && <span className="text-amber-600">🍳 {u.stats.dishesPrepared || 0}</span>}
                    </td>
                    <td className="py-4 text-right px-6 md:px-0">
                      {u.role !== 'admin' && (
                        <button 
                          onClick={() => handleDeleteUser(u.id)}
                          className="w-8 h-8 rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center ml-auto"
                        >
                          <i className="fa-solid fa-trash-can text-sm"></i>
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <form onSubmit={handleAddUser} className="mt-8 pt-8 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
               <h4 className="font-black text-slate-400 mb-4 text-[10px] uppercase tracking-widest italic">Yangi xodimni ro'yxatga olish</h4>
            </div>
            <input 
              className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none placeholder:font-medium" 
              placeholder="Ism sharif" 
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              required
            />
            <input 
              className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
              placeholder="Username" 
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              required
            />
            <input 
              className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none" 
              placeholder="Parol" 
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
            />
            <select 
              className="bg-slate-50 border border-slate-200 rounded-2xl px-4 py-3.5 text-sm font-bold focus:ring-2 focus:ring-blue-500 outline-none appearance-none cursor-pointer"
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as Role)}
            >
              <option value="waiter">Afitsant</option>
              <option value="kitchen">Oshxona</option>
              <option value="cashier">Kassir</option>
            </select>
            <button className="sm:col-span-2 bg-slate-900 hover:bg-slate-800 text-white font-black py-4 rounded-2xl transition-all shadow-xl active:scale-95 text-xs uppercase tracking-widest">
              Xodimni qo'shish
            </button>
          </form>
        </div>

        <div className="bg-white p-6 md:p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col order-1 lg:order-2">
          <h3 className="text-lg font-black text-slate-900 mb-8 flex items-center uppercase italic">
            <i className="fa-solid fa-chart-bar mr-3 text-emerald-500"></i>
            Haftalik Daromad
          </h3>
          <div className="flex-1 w-full min-h-[300px] md:min-h-[400px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 10, fontWeight: 700}} dx={-10} />
                <Tooltip 
                  cursor={{fill: '#f8fafc'}}
                  contentStyle={{borderRadius: '16px', border: 'none', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', padding: '12px'}}
                />
                <Bar dataKey="amount" radius={[10, 10, 0, 0]} barSize={28}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={index === chartData.length - 1 ? '#3b82f6' : '#cbd5e1'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
