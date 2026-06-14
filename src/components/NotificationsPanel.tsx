import React, { useEffect } from 'react';
import { useWingStore } from '../store';
import { Heart, MessageSquare, UserPlus, MessageCircle, MailCheck } from 'lucide-react';

export default function NotificationsPanel() {
  const { notifications, currentUser, fetchData, showToast } = useWingStore();

  useEffect(() => {
    // Automatically mark all local notifications as read when opening pane
    if (currentUser) {
      fetch(`/api/notifications/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      })
        .then(res => {
          if (res.ok) fetchData();
        })
        .catch(err => console.error(err));
    }
  }, []);

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'LIKE_POST':
        return (
          <div className="w-10 h-10 rounded-xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0">
            <Heart className="w-5 h-5 fill-current" />
          </div>
        );
      case 'COMMENT_POST':
        return (
          <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
            <MessageCircle className="w-5 h-5" />
          </div>
        );
      case 'FOLLOW':
        return (
          <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
            <UserPlus className="w-5 h-5" />
          </div>
        );
      default:
        return (
          <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500 shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
        );
    }
  };

  const getNotificationLabel = (type: string) => {
    switch (type) {
      case 'LIKE_POST':
        return "a aimé votre publication";
      case 'COMMENT_POST':
        return "a commenté votre publication";
      case 'FOLLOW':
        return "a commencé à vous suivre";
      default:
        return "vous a envoyé un message";
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm flex items-center justify-between">
        <div className="leading-none text-left">
          <h2 className="font-extrabold text-sm text-slate-800 uppercase tracking-widest">Activité récente</h2>
          <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-1 block">Alertes de profil</span>
        </div>
        <div className="w-8 h-8 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400">
          <MailCheck className="w-4 h-4" />
        </div>
      </div>

      <div className="space-y-3">
        {notifications.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center text-slate-400 font-semibold text-xs leading-normal">
            Vous n'avez pas de notification pour le moment.
          </div>
        ) : (
          notifications.map(notif => (
            <div 
              key={notif.id} 
              className={`bg-white border border-slate-100/80 rounded-2xl p-4 flex items-center justify-between gap-4 shadow-sm transition-all ${
                !notif.is_read ? 'ring-2 ring-indigo-600/10 bg-indigo-50/5' : ''
              }`}
            >
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                {getNotificationIcon(notif.type)}
                
                <div className="text-left leading-normal flex-1 min-w-0">
                  <span className="font-bold text-xs text-slate-800 break-words block sm:inline">@{notif.fromUsername}</span>
                  <span className="text-slate-500 text-xs font-semibold sm:ml-1.5">{getNotificationLabel(notif.type)}</span>
                  
                  {notif.postCaption && (
                    <blockquote className="text-[11px] font-semibold text-slate-400 italic line-clamp-1 border-l-2 border-slate-100 pl-2 mt-1 min-w-0">
                      "{notif.postCaption}"
                    </blockquote>
                  )}
                  {notif.messageContent && (
                    <blockquote className="text-[11px] font-semibold text-slate-400 italic line-clamp-1 border-l-2 border-slate-100 pl-2 mt-1 min-w-0">
                      "{notif.messageContent}"
                    </blockquote>
                  )}
                </div>
              </div>

              <div className="text-[9px] font-bold text-slate-350 shrink-0">
                {new Date(notif.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
