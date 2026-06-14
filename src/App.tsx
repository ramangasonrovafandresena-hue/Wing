import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Lock, 
  User, 
  Mail, 
  Sparkles, 
  ChevronRight,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';

import { useWingStore } from './store';
import Sidebar from './components/Sidebar';
import StoriesPanel from './components/StoriesPanel';
import Timeline from './components/Timeline';
import Messenger from './components/Messenger';
import SearchUsers from './components/SearchUsers';
import NotificationsPanel from './components/NotificationsPanel';
import UserProfile from './components/UserProfile';
import EmailVerificationModal from './components/EmailVerificationModal';
import DjangoTrackerWidget from './components/DjangoTrackerWidget';

export default function App() {
  const { 
    currentUser, 
    setCurrentUser, 
    fetchData, 
    activeTab, 
    setActiveTab,
    selectedRoomId,
    activeToast,
    clearToast,
    showToast,
    setRooms,
    setUsers,
    setNotifications,
    setTypingStatus
  } = useWingStore();

  // Mode validation
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [formUsername, setFormUsername] = useState('');
  const [formPassword, setFormPassword] = useState('');
  const [formName, setFormName] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(false);

  // WebSocket Ref
  const wsRef = useRef<WebSocket | null>(null);

  // Synchronize dynamic updates
  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 12000);
    return () => clearInterval(interval);
  }, [currentUser?.id]);

  // WebSocket initialization
  useEffect(() => {
    if (!currentUser) {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    const host = window.location.host;
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${host}`;

    const connectWebSocket = () => {
      console.log("Setting up WebSocket client on:", wsUrl);
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        ws.send(JSON.stringify({
          type: "join",
          userId: currentUser.id
        }));
      };

      ws.onmessage = (event) => {
        try {
          const payload = JSON.parse(event.data);

          switch (payload.type) {
            case "new_message": {
              const { roomId, message, room } = payload;
              const currentRooms = useWingStore.getState().rooms;
              const index = currentRooms.findIndex(r => r.id === roomId);
              const updated = [...currentRooms];
              if (index !== -1) {
                if (!updated[index].messages.some(m => m.id === message.id)) {
                  updated[index] = {
                    ...updated[index],
                    messages: [...updated[index].messages, message]
                  };
                }
              } else {
                updated.unshift(room);
              }
              setRooms(updated);

              // Push notifications
              if (message.sender?.id !== currentUser.id) {
                if (useWingStore.getState().activeTab !== 'inbox' || useWingStore.getState().selectedRoomId !== roomId) {
                  showToast(
                    "Messages de @" + (message.sender?.username || 'user'),
                    message.content,
                    "message"
                  );
                }
              }
              break;
            }

            case "typing_status": {
              const { roomId, username, isTyping } = payload;
              setTypingStatus(roomId, username, isTyping);
              break;
            }

            case "messages_seen": {
              const { roomId } = payload;
              const currentRooms = useWingStore.getState().rooms;
              const updatedRooms = currentRooms.map(room => {
                if (room.id === roomId) {
                  return {
                    ...room,
                    messages: room.messages.map(m => ({ ...m, is_seen: true }))
                  };
                }
                return room;
              });
              setRooms(updatedRooms);
              break;
            }

            case "user_status_changed": {
              const { userId, isOnline } = payload;
              const currentUsers = useWingStore.getState().users;
              const updatedUsers = currentUsers.map(user => {
                if (user.id === userId) {
                  return { ...user, is_online: isOnline, last_seen: new Date().toISOString() };
                }
                return user;
              });
              setUsers(updatedUsers);
              break;
            }

            case "notification_update": {
              // Pull recent alerts
              fetch(`/api/notifications?userId=${currentUser.id}`)
                .then(res => res.json())
                .then(data => {
                  setNotifications(data);
                  const newest = data[0];
                  if (newest && !newest.is_read) {
                    showToast(
                      "Interaction",
                      `Nouvelle notification de la part de @${newest.fromUsername}`,
                      "alert"
                    );
                  }
                });
              break;
            }

            default:
              break;
          }
        } catch (e) {
          console.error("Socket error processing frame", e);
        }
      };

      ws.onclose = () => {
        console.warn("WebSocket stream halted. Reconnecting in 4 seconds...");
        setTimeout(() => {
          if (currentUser) connectWebSocket();
        }, 4000);
      };

      ws.onerror = (err) => {
        console.error("WebSocket client exception", err);
      };
    };

    connectWebSocket();

    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [currentUser?.id]);

  // Auth Handling
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setLoading(true);

    const body = authMode === 'login'
      ? { username: formUsername, password: formPassword }
      : { username: formUsername, password: formPassword, name: formName, email: formEmail || undefined };

    const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';

    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      });

      const data = await res.json();
      setLoading(false);

      if (res.ok) {
        setCurrentUser(data);
        showToast(
          authMode === 'login' ? "Connexion réussie ✨" : "Inscription validée 🎉",
          authMode === 'login' ? `Ravi de vous revoir @${data.username} !` : "Bienvenue parmi l'élite de Wing !",
          "success"
        );
      } else {
        setAuthError(data.error || "Une erreur est survenue lors de l'authentification.");
      }
    } catch (err) {
      setLoading(false);
      setAuthError("Impossible de contacter la base de données de sécurité.");
    }
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6 select-none relative overflow-hidden font-sans">
        
        {/* Colorful visual backdrop layout accents */}
        <div className="absolute top-0 left-0 w-96 h-96 bg-indigo-200/40 rounded-full blur-3xl -translate-x-12 -translate-y-12" />
        <div className="absolute bottom-0 right-0 w-96 h-96 bg-purple-200/30 rounded-full blur-3xl translate-x-12 translate-y-12" />

        <div className="w-full max-w-md bg-white border border-slate-100/80 rounded-[32px] p-6 sm:p-8 shadow-xl relative z-10 transition-all flex flex-col justify-between">
          <div className="space-y-6">
            
            {/* Brand Logo Header */}
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-600 via-indigo-700 to-indigo-800 flex items-center justify-center text-white font-black text-2xl tracking-tight shadow-lg shadow-indigo-600/15 mx-auto">
                W
              </div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight">Wing Social</h1>
              <p className="text-xs text-slate-400 font-semibold max-w-[270px] mx-auto leading-relaxed">
                Rejoignez le réseau d'élite combinant flux d'images haute finition et salons instantanés.
              </p>
            </div>

            {/* Error alerts */}
            {authError && (
              <div className="bg-rose-50 border border-rose-100 text-rose-600 text-[11px] font-bold px-3.5 py-3 rounded-2xl flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{authError}</span>
              </div>
            )}

            {/* Entry Form */}
            <form onSubmit={handleAuthSubmit} className="space-y-3.5">
              {authMode === 'register' && (
                <>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={formName}
                      onChange={(e) => setFormName(e.target.value)}
                      placeholder="Votre nom complet"
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-2xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-405"
                    />
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  </div>

                  <div className="relative">
                    <input
                      type="email"
                      required
                      value={formEmail}
                      onChange={(e) => setFormEmail(e.target.value)}
                      placeholder="Adresse e-mail sécurisée"
                      className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-2xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-405"
                    />
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  </div>
                </>
              )}

              <div className="relative">
                <input
                  type="text"
                  required
                  value={formUsername}
                  onChange={(e) => setFormUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                  placeholder="Pseudonyme de profil"
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-2xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-405"
                />
                <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>

              <div className="relative">
                <input
                  type="password"
                  required
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder="Mot de passe confidentiel"
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-2xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-405"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-2xl font-black text-xs transition-colors shadow-lg shadow-indigo-600/10 cursor-pointer border-0 flex items-center justify-center gap-1.5"
              >
                {loading ? 'Traitement en cours...' : authMode === 'login' ? 'Se connecter' : "Créer mon compte"}
                <ChevronRight className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Toggle login vs register mode */}
          <div className="text-center pt-6 border-t border-slate-100 mt-6 md:mt-8">
            <button
              onClick={() => {
                setAuthMode(authMode === 'login' ? 'register' : 'login');
                setAuthError('');
              }}
              className="text-xs font-extrabold text-indigo-600 hover:text-indigo-800 transition-colors uppercase tracking-wider cursor-pointer bg-transparent border-0"
            >
              {authMode === 'login' ? "Pas encore de compte de membre? S'inscrire" : "Déjà membre de confiance? Se connecter"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans text-slate-600 pb-12">
      
      {/* Container limits */}
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 pt-4 space-y-4">
        
        {/* High responsiveness row */}
        <div className="flex flex-col md:flex-row gap-6 items-start relative">
          
          {/* Main navigation sidebar */}
          <Sidebar />

          {/* Core content stream panel */}
          <main className="flex-1 w-full space-y-4 min-w-0">
            {/* Email verification bar for unverified newcomers */}
            <EmailVerificationModal />

            {/* Stories panel in feeds */}
            {(activeTab === 'timeline' || activeTab === 'profile') && (
              <StoriesPanel />
            )}

            {/* Inner view matching routers */}
            {activeTab === 'timeline' && <Timeline />}
            {activeTab === 'search' && <SearchUsers />}
            {activeTab === 'inbox' && <Messenger socketRef={wsRef} />}
            {activeTab === 'notifications' && <NotificationsPanel />}
            {activeTab === 'profile' && <UserProfile isMe={true} />}
            {activeTab === 'bookmarks' && <UserProfile isMe={true} />}
            {activeTab === 'other_profile' && <UserProfile isMe={false} />}
          </main>

          {/* Django trackers details on Right Sidebar */}
          <div className="w-full lg:w-96 shrink-0 space-y-4 hidden lg:block sticky top-4">
            <DjangoTrackerWidget />
          </div>
        </div>
      </div>

      {/* Floating active Toast alerts */}
      <AnimatePresence>
        {activeToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            onClick={clearToast}
            className="fixed bottom-6 right-6 z-50 max-w-sm bg-slate-900 border border-slate-800 text-white p-4 rounded-3xl shadow-2xl flex gap-3 cursor-pointer items-center select-none"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600/20 border border-indigo-600/30 flex items-center justify-center text-indigo-400 shrink-0 select-none">
              <Sparkles className="w-4 h-4 animate-spin-slow" />
            </div>
            <div className="leading-tight text-left min-w-0">
              <span className="font-extrabold text-[11px] block text-indigo-400 uppercase tracking-widest">{activeToast.title}</span>
              <p className="text-xs text-slate-200 block truncate max-w-[200px] font-semibold mt-1">{activeToast.message}</p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
