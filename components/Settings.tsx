
import React, { useState } from 'react';
import { User } from '../types';

interface SettingsProps {
  user: User;
  onUpdateUser: (updated: User) => void;
}

const Settings: React.FC<SettingsProps> = ({ user, onUpdateUser }) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [success, setSuccess] = useState(false);

  const handleUpdatePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      alert('Parollar bir xil emas!');
      return;
    }
    onUpdateUser({ ...user, password });
    setSuccess(true);
    setPassword('');
    setConfirmPassword('');
    setTimeout(() => setSuccess(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fadeIn">
      <header>
        <h2 className="text-3xl font-extrabold text-slate-900">Profil Sozlamalari</h2>
        <p className="text-slate-500 font-medium">Shaxsiy ma'lumotlarni boshqarish</p>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {/* User Stats Card */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
            <div className="w-24 h-24 bg-blue-600 text-white rounded-3xl flex items-center justify-center text-3xl font-black mb-4 shadow-lg shadow-blue-500/30">
              {user.name.charAt(0)}
            </div>
            <h3 className="text-xl font-black text-slate-900 leading-tight">{user.name}</h3>
            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest mb-6">@{user.username}</p>
            
            <div className="w-full pt-6 border-t border-slate-50 space-y-4">
              {user.role === 'waiter' && (
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-tighter">Xizmat ko'rsatilgan:</span>
                  <span className="text-lg font-black text-blue-600">{user.stats.tablesServed || 0} stol</span>
                </div>
              )}
              {user.role === 'cashier' && (
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-tighter">Cheklar soni:</span>
                  <span className="text-lg font-black text-emerald-600">{user.stats.billsProcessed || 0}</span>
                </div>
              )}
              {user.role === 'kitchen' && (
                <div className="flex justify-between items-center bg-slate-50 p-4 rounded-2xl">
                  <span className="text-xs font-bold text-slate-500 uppercase tracking-tighter">Taomlar:</span>
                  <span className="text-lg font-black text-amber-600">{user.stats.dishesPrepared || 0} ta</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Password Form */}
        <div className="md:col-span-2">
          <div className="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
            <h3 className="text-xl font-bold text-slate-900 mb-6 flex items-center">
              <i className="fa-solid fa-shield-halved mr-3 text-blue-500"></i>
              Xavfsizlik
            </h3>

            {success && (
              <div className="bg-emerald-50 border-l-4 border-emerald-500 p-4 mb-6 text-emerald-700 text-sm font-bold flex items-center animate-bounce">
                <i className="fa-solid fa-circle-check mr-2 text-lg"></i>
                Parol muvaffaqiyatli o'zgartirildi!
              </div>
            )}

            <form onSubmit={handleUpdatePassword} className="space-y-6">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Yangi Parol</label>
                <input 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-medium"
                  placeholder="••••••••"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2 ml-1">Parolni tasdiqlang</label>
                <input 
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full px-5 py-4 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 focus:bg-white transition-all font-medium"
                  placeholder="••••••••"
                  required
                />
              </div>
              <button 
                type="submit"
                className="bg-slate-900 hover:bg-slate-800 text-white font-bold py-4 px-8 rounded-2xl transition-all shadow-xl shadow-slate-900/10 active:scale-95 flex items-center"
              >
                Saqlash
                <i className="fa-solid fa-arrow-right ml-3"></i>
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
