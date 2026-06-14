import React from 'react';
import { useWingStore } from '../store';
import { 
  Home, 
  Search, 
  MessageSquare, 
  Bell, 
  Bookmark, 
  User, 
  LogOut, 
  Zap, 
  ChevronRight 
} from 'lucide-react';

export default function Sidebar() {
  const { 
    activeTab, 
    setActiveTab, 
    currentUser, 
    setCurrentUser, 
    notifications, 
    rooms 
  } = useWingStore();

  const handleLogout = async () => {
    if (!currentUser) return;
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
    } catch (e) {
      console.error("Logout REST failure", e);
    }
    setCurrentUser(null);
    setActiveTab('timeline');
  };

  const unreadNotifications = notifications.filter(n => !n.is_read).length;
  
  // Calculate unread chat messages
  let unreadMessages = 0;
  if (currentUser) {
    rooms.forEach(r => {
      r.messages.forEach(m => {
        if (m.sender?.id !== currentUser.id && !m.is_seen) {
          unreadMessages++;
        }
      });
    });
  }

  const menuItems = [
    { id: 'timeline', label: 'Fil d\'actualités', icon: Home, badge: 0 },
    { id: 'search', label: 'Rechercher', icon: Search, badge: 0 },
    { id: 'inbox', label: 'Messages', icon: MessageSquare, badge: unreadMessages },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    { id: 'bookmarks', label: 'Saved Signets', icon: Bookmark, badge: 0 },
    { id: 'profile', label: 'Mon Profil', icon: User, badge: 0 },
  ];

  return (
    <aside className="lg:w-72 md:w-20 w-full shrink-0 flex flex-col md:h-[calc(100vh-2rem)] md:sticky md:top-4 bg-white md:border border-slate-100 md:rounded-3xl p-4 md:py-6 shadow-sm justify-between">
      {/* Brand logo */}
      <div className="flex items-center gap-3 px-3 mb-8 justify-center lg:justify-start">
        <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-indigo-800 flex items-center justify-center text-white font-black text-xl tracking-tight shadow-md shadow-indigo-500/15">
          W
        </div>
        <div className="hidden lg:block leading-none">
          <span className="text-lg font-black tracking-tight text-slate-800">Wing</span>
          <span className="block text-[9px] text-slate-400 font-extrabold uppercase tracking-widest mt-0.5">Who ?</span>
        </div>
      </div>

      {/* Navigation menu */}
      <nav className="flex flex-row md:flex-col justify-around md:justify-start gap-1 pb-2 md:pb-0 overflow-x-auto w-full">
        {menuItems.map(item => {
          const IconComponent = item.icon;
          const isActive = activeTab === item.id || (item.id === 'profile' && activeTab === 'bookmarks');
          
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex items-center gap-3.5 px-3 py-3 md:py-3.5 rounded-2xl font-bold text-xs transition-all relative cursor-pointer outline-none border-0 ${
                isActive 
                  ? 'bg-slate-50 text-indigo-700 shadow-sm' 
                  : 'bg-transparent text-slate-500 hover:text-slate-900 hover:bg-slate-50/50'
              }`}
            >
              <div className="relative">
                <IconComponent className={`w-5 h-5 ${isActive ? 'stroke-[2.5px] scale-105' : 'stroke-[2px]'}`} />
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-1.5 min-w-[15px] h-[15px] rounded-full bg-indigo-600 text-white font-extrabold text-[8px] flex items-center justify-center px-1 border border-white">
                    {item.badge}
                  </span>
                )}
              </div>
              <span className="hidden lg:block tracking-wide">{item.label}</span>
              {isActive && <div className="hidden lg:block w-1 h-3 rounded bg-indigo-600 absolute right-3" />}
            </button>
          );
        })}
      </nav>

      {/* Footer current user avatar & trigger */}
      {currentUser && (
        <div className="hidden md:flex flex-col gap-4 mt-8 pt-4 border-t border-slate-50">
          <div className="flex items-center gap-3 p-1.5 lg:bg-slate-50/60 lg:rounded-2xl">
            <img 
              src={currentUser.profile_pic} 
              alt={currentUser.name} 
              className="w-10 h-10 rounded-xl object-cover border border-slate-100"
              referrerPolicy="no-referrer"
            />
            <div className="hidden lg:block min-w-0 flex-1 leading-none">
              <span className="text-xs font-black text-slate-800 block truncate">{currentUser.name}</span>
              <span className="text-[10px] text-slate-400 font-semibold truncate block mt-0.5">@{currentUser.username}</span>
            </div>
            {/* Verification tick */}
            {currentUser.is_email_verified && (
              <span className="text-emerald-500 hidden lg:block mr-1 text-xs" title="Profil vérifié">✓</span>
            )}
          </div>

          <button
            onClick={handleLogout}
            className="flex items-center gap-3.5 px-3 py-3.5 rounded-2xl font-bold text-xs text-rose-500 hover:bg-rose-50/30 transition-all cursor-pointer bg-transparent border-0"
          >
            <LogOut className="w-5 h-5 stroke-[2px]" />
            <span className="hidden lg:block text-left">Déconnexion</span>
          </button>
        </div>
      )}
    </aside>
  );
}
