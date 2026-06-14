import React, { useState, useEffect, useRef } from 'react';
import { useWingStore } from '../store';
import { 
  Send, 
  Check, 
  CheckCheck, 
  Circle, 
  Users, 
  UserPlus, 
  Search, 
  ShieldCheck, 
  ArrowLeft 
} from 'lucide-react';

interface MessengerProps {
  socketRef: React.MutableRefObject<WebSocket | null>;
}

export default function Messenger({ socketRef }: MessengerProps) {
  const { 
    currentUser, 
    rooms, 
    users, 
    selectedRoomId, 
    setSelectedRoomId, 
    typingStatus, 
    isTypingLocal, 
    setIsTypingLocal, 
    fetchData,
    showToast 
  } = useWingStore();

  const [messageText, setMessageText] = useState('');
  const [creationSearch, setCreationSearch] = useState('');
  const [showCreationModal, setShowCreationModal] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<any>(null);

  const activeRoom = rooms.find(r => r.id === selectedRoomId);
  
  // Set messages as seen when room opens
  useEffect(() => {
    if (activeRoom && currentUser && socketRef.current?.readyState === WebSocket.OPEN) {
      socketRef.current.send(JSON.stringify({
        type: "read_room",
        roomId: activeRoom.id,
        userId: currentUser.id
      }));
    }
    scrollToBottom();
  }, [selectedRoomId, activeRoom?.messages?.length]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser || !activeRoom || !messageText.trim()) return;

    if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
      // Send real time over WS
      socketRef.current.send(JSON.stringify({
        type: "send_message",
        roomId: activeRoom.id,
        senderId: currentUser.id,
        content: messageText
      }));

      // Cancel typing state
      socketRef.current.send(JSON.stringify({
        type: "typing",
        roomId: activeRoom.id,
        userId: currentUser.id,
        username: currentUser.username,
        isTyping: false
      }));
    }

    setMessageText('');
  };

  const handleTypingKeydown = () => {
    if (!currentUser || !activeRoom) return;
    
    if (!isTypingLocal && socketRef.current?.readyState === WebSocket.OPEN) {
      setIsTypingLocal(true);
      socketRef.current.send(JSON.stringify({
        type: "typing",
        roomId: activeRoom.id,
        userId: currentUser.id,
        username: currentUser.username,
        isTyping: true
      }));
    }

    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
    
    typingTimeoutRef.current = setTimeout(() => {
      setIsTypingLocal(false);
      if (socketRef.current?.readyState === WebSocket.OPEN) {
        socketRef.current.send(JSON.stringify({
          type: "typing",
          roomId: activeRoom.id,
          userId: currentUser.id,
          username: currentUser.username,
          isTyping: false
        }));
      }
    }, 2000);
  };

  const startNewChat = async (targetUserId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: currentUser.id, 
          participants: [currentUser.id, targetUserId] 
        })
      });
      if (res.ok) {
        const roomData = await res.json();
        showToast("Discussion créée ✅", "Discutez en temps réel avec chiffrement simulé.", "success");
        setShowCreationModal(false);
        setCreationSearch('');
        await fetchData();
        setSelectedRoomId(roomData.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const getPartnerUser = (room: typeof rooms[0]) => {
    if (!currentUser) return null;
    return room.participants.find(p => p.id !== currentUser.id) || null;
  };

  // Filter contacts to start a discussion
  const availableUsersToChat = users.filter(u => {
    if (!currentUser) return false;
    if (u.id === currentUser.id) return false;
    
    // Check if we already have a private discussion
    const alreadyExists = rooms.some(r => r.participants.some(p => p.id === u.id));
    if (alreadyExists) return false;

    // Search query matches
    if (creationSearch) {
      return u.name.toLowerCase().includes(creationSearch.toLowerCase()) || 
             u.username.toLowerCase().includes(creationSearch.toLowerCase());
    }
    return true;
  });

  return (
    <div className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm h-[680px] flex">
      {/* Rooms List - Left Column */}
      <div className={`w-full md:w-80 border-r border-slate-50 flex flex-col h-full bg-slate-50/20 ${selectedRoomId ? 'hidden md:flex' : 'flex'}`}>
        
        {/* Inbox header / Contact actions */}
        <div className="p-4 border-b border-slate-50/80 bg-white flex items-center justify-between">
          <div className="leading-none text-left">
            <h2 className="font-black text-sm text-slate-800 tracking-tight">Messagerie</h2>
            <span className="text-[10px] text-zinc-400 font-bold uppercase tracking-wider mt-0.5 mt-1 block">Temps réel</span>
          </div>
          <button 
            onClick={() => setShowCreationModal(true)}
            className="w-8 h-8 rounded-xl bg-indigo-50 border-0 flex items-center justify-center text-indigo-600 hover:bg-indigo-100 transition-colors cursor-pointer"
            title="Démarrer un chat"
          >
            <UserPlus className="w-4 h-4" />
          </button>
        </div>

        {/* Existing active chat lines list */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {rooms.length === 0 ? (
            <div className="p-6 text-center text-slate-400 font-semibold text-xs mt-12">
              <span className="block mb-2">Pas encore de discussion.</span>
              <button 
                onClick={() => setShowCreationModal(true)}
                className="text-xs font-bold text-indigo-600 underline cursor-pointer bg-transparent border-0"
              >
                Créer une discussion 🚀
              </button>
            </div>
          ) : (
            rooms.map(room => {
              const partner = getPartnerUser(room);
              if (!partner) return null;

              const isSelected = room.id === selectedRoomId;
              const hasTyping = typingStatus[room.id]?.isTyping;
              const lastMsg = room.messages[room.messages.length - 1];

              // Unread messages logic
              const unreadCount = room.messages.filter(m => currentUser && m.sender?.id !== currentUser.id && !m.is_seen).length;

              return (
                <button
                  key={room.id}
                  onClick={() => setSelectedRoomId(room.id)}
                  className={`w-full text-left p-3 rounded-2xl transition-all border-0 flex items-center gap-3 cursor-pointer ${
                    isSelected ? 'bg-indigo-600 text-white shadow-md' : 'bg-transparent hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <div className="relative shrink-0">
                    <img
                      src={partner.profile_pic}
                      alt={partner.name}
                      className="w-11 h-11 rounded-xl object-cover border border-slate-100 bg-white"
                      referrerPolicy="no-referrer"
                    />
                    {partner.is_online ? (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 border-2 border-white" />
                    ) : (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-slate-400 border-2 border-white" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 leading-tight">
                    <div className="flex items-center justify-between mb-0.5">
                      <span className={`font-black text-xs truncate ${isSelected ? 'text-white' : 'text-slate-800'}`}>
                        {partner.name}
                      </span>
                      {lastMsg && (
                        <span className={`text-[9px] font-bold ${isSelected ? 'text-white/60' : 'text-slate-450'}`}>
                          {new Date(lastMsg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      )}
                    </div>

                    {hasTyping ? (
                      <span className={`text-[11px] font-bold italic block mt-0.5 animate-pulse ${isSelected ? 'text-indigo-200' : 'text-indigo-600'}`}>
                        Écrit un message...
                      </span>
                    ) : (
                      <p className={`text-[11px] font-semibold truncate block mt-0.5 ${isSelected ? 'text-indigo-100' : 'text-slate-400'}`}>
                        {lastMsg ? lastMsg.content : 'Pas encore de contenu.'}
                      </p>
                    )}
                  </div>

                  {unreadCount > 0 && (
                    <span className={`h-5 min-w-[20px] rounded-full text-[10px] font-black tracking-tight flex items-center justify-center px-1 shrink-0 ${
                      isSelected ? 'bg-white text-indigo-700' : 'bg-indigo-600 text-white'
                    }`}>
                      {unreadCount}
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Active Conversation Layout - Right Column */}
      <div className={`flex-1 flex flex-col h-full bg-slate-50/5 relative ${!selectedRoomId ? 'hidden md:flex' : 'flex'}`}>
        {activeRoom ? (
          <>
            {/* Conversation header */}
            {(() => {
              const partner = getPartnerUser(activeRoom);
              const isPartnerOnline = partner?.is_online;
              const hasTyping = typingStatus[activeRoom.id]?.isTyping;

              return (
                <div className="p-4 border-b border-slate-50 bg-white flex items-center justify-between z-10 shrink-0">
                  <div className="flex items-center gap-3">
                    {/* Return on mobile button */}
                    <button
                      onClick={() => setSelectedRoomId(null)}
                      className="md:hidden p-1 bg-transparent hover:bg-slate-100 text-slate-500 rounded-lg cursor-pointer border-0 mr-1"
                    >
                      <ArrowLeft className="w-5 h-5" />
                    </button>

                    {partner && (
                      <div className="relative shrink-0">
                        <img 
                          src={partner.profile_pic} 
                          alt={partner.name} 
                          className="w-10 h-10 rounded-xl object-cover bg-slate-100 border border-slate-50"
                          referrerPolicy="no-referrer"
                        />
                        <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white ${isPartnerOnline ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                      </div>
                    )}
                    
                    <div className="text-left leading-none">
                      <span className="font-extrabold text-xs text-slate-800 block truncate max-w-[150px] sm:max-w-[300px]">
                        {partner?.name || 'Inconnu'}
                      </span>
                      {hasTyping ? (
                        <span className="text-[10px] font-extrabold italic text-indigo-600 block mt-1 animate-pulse">Écrit un message...</span>
                      ) : (
                        <span className="text-[10px] text-slate-400 font-semibold block mt-1">
                          {isPartnerOnline ? 'En ligne' : 'Hors ligne'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-[10px] text-emerald-600 font-extrabold bg-emerald-50 border border-emerald-100 px-3 py-1.5 rounded-xl uppercase flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Chiffré
                  </div>
                </div>
              );
            })()}

            {/* Messages box list scrolling pane */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 flex flex-col">
              {activeRoom.messages.length === 0 ? (
                <div className="m-auto text-center text-slate-400 font-semibold text-xs bg-white border border-slate-100/50 p-6 rounded-3xl max-w-xs">
                  Aucun échange pour le moment. Saluez votre contact avec un premier message !
                </div>
              ) : (
                activeRoom.messages.map(msg => {
                  const isMe = currentUser && msg.sender?.id === currentUser.id;
                  
                  return (
                    <div 
                      key={msg.id} 
                      className={`max-w-[75%] rounded-2xl px-4 py-2.5 text-xs text-left leading-relaxed relative flex flex-col gap-0.5 shadow-sm ${
                        isMe 
                          ? 'ml-auto bg-indigo-600 text-white rounded-br-none' 
                          : 'mr-auto bg-white text-slate-700 border border-slate-100 rounded-bl-none'
                      }`}
                    >
                      {/* Body Content */}
                      <span className="font-medium whitespace-pre-wrap">{msg.content}</span>

                      {/* Info footer with time and ticks verification */}
                      <div className="flex items-center justify-end gap-1 text-[8px] font-bold opacity-75 self-end mt-1">
                        <span>
                          {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                        
                        {isMe && (
                          msg.is_seen ? (
                            <CheckCheck className="w-3 h-3 text-cyan-300 stroke-[2.5px]" />
                          ) : (
                            <Check className="w-3 h-3 text-white/70 stroke-[2px]" />
                          )
                        )}
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Send keyboard section */}
            <form onSubmit={handleSendMessage} className="p-4 bg-white border-t border-slate-50 flex items-center gap-2 shrink-0">
              <input
                type="text"
                value={messageText}
                onChange={(e) => {
                  setMessageText(e.target.value);
                  handleTypingKeydown();
                }}
                placeholder="Rédiger votre message..."
                className="flex-1 text-xs font-semibold bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-400"
              />
              <button
                type="submit"
                disabled={!messageText.trim()}
                className="p-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white rounded-2xl transition-all border-0 shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </>
        ) : (
          <div className="m-auto text-center text-slate-400 font-bold text-xs p-6">
            <Users className="w-12 h-12 m-auto text-slate-200 mb-2.5" />
            Veuillez sélectionner une discussion pour commencer à communiquer.
          </div>
        )}
      </div>

      {/* Creation discussion popup/modal */}
      {showCreationModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-slate-100 rounded-3xl p-5 w-full max-w-sm flex flex-col text-slate-700">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-widest">Nouveau Chat</h3>
              <button 
                onClick={() => {
                  setShowCreationModal(false);
                  setCreationSearch('');
                }}
                className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer bg-transparent border-0 font-bold"
              >
                Fermer
              </button>
            </div>

            <div className="relative mb-4">
              <input
                type="text"
                value={creationSearch}
                onChange={(e) => setCreationSearch(e.target.value)}
                placeholder="Pseudonyme, nom complet..."
                className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl pl-9 pr-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 placeholder:text-slate-400"
              />
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            </div>

            <div className="space-y-2 overflow-y-auto max-h-[220px] flex-1">
              {availableUsersToChat.length === 0 ? (
                <p className="text-center text-slate-400 font-bold text-xs py-10">Aucun contact disponible pour démarrer.</p>
              ) : (
                availableUsersToChat.map(user => (
                  <button
                    key={user.id}
                    onClick={() => startNewChat(user.id)}
                    className="w-full text-left p-2.5 rounded-xl hover:bg-slate-50 transition-all border-0 flex items-center gap-3 cursor-pointer bg-white"
                  >
                    <img 
                      src={user.profile_pic} 
                      alt={user.name} 
                      className="w-9 h-9 rounded-lg object-cover bg-slate-100 border border-slate-50"
                      referrerPolicy="no-referrer"
                    />
                    <div className="leading-none text-left">
                      <span className="font-black text-xs text-slate-800 block">{user.name}</span>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-1">@{user.username}</span>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
