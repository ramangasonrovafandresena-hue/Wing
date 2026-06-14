import React, { useState } from 'react';
import { useWingStore } from '../store';
import { 
  User, 
  Settings, 
  FileText, 
  Bookmark, 
  Grid, 
  X, 
  Check, 
  ArrowLeft,
  Mail,
  ShieldCheck,
  PowerOff
} from 'lucide-react';

interface UserProfileProps {
  isMe: boolean; // True if displaying current user, false if displaying another user
}

export default function UserProfile({ isMe }: UserProfileProps) {
  const { 
    currentUser, 
    setCurrentUser,
    users, 
    selectedOtherUserId, 
    posts, 
    setActiveTab, 
    fetchData,
    showToast 
  } = useWingStore();

  // Modal editing inputs
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [editPic, setEditPic] = useState('');

  // Tab filter: "posts" or "bookmarks"
  const [profileTab, setProfileTab] = useState<'posts' | 'bookmarks'>('posts');

  const activeUserId = isMe ? (currentUser?.id || '') : (selectedOtherUserId || '');
  const profileUser = users.find(u => u.id === activeUserId);

  if (!profileUser) {
    return (
      <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center text-slate-500 font-bold text-xs">
        Utilisateur non identifié.
      </div>
    );
  }

  // Find posts belonging to this profile
  const userPosts = posts.filter(post => post.profile?.id === profileUser.id);
  
  // Find bookmarked posts
  const bookmarkedPosts = posts.filter(post => {
    return profileUser.bookmarks?.includes(post.id);
  });

  const displayedPosts = profileTab === 'bookmarks' ? bookmarkedPosts : userPosts;

  const handleOpenEdit = () => {
    setEditName(profileUser.name);
    setEditBio(profileUser.bio);
    setEditPic(profileUser.profile_pic);
    setEditing(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    try {
      const res = await fetch('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          name: editName,
          bio: editBio,
          profile_pic: editPic
        })
      });

      if (res.ok) {
        const updated = await res.json();
        setCurrentUser(updated);
        showToast("Profil mis à jour ✨", "Vos modifications ont été enregistrées avec succès.", "success");
        setEditing(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const startPrivateChat = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          userId: currentUser.id, 
          participants: [currentUser.id, profileUser.id] 
        })
      });
      if (res.ok) {
        const roomData = await res.json();
        // Set active in-app chat
        useWingStore.setState({ selectedRoomId: roomData.id });
        setActiveTab('inbox');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleFollowToggle = async () => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/users/${profileUser.id}/follow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(
          data.isFollowing ? "Abonnement activé 🚀" : "Désabonnement",
          data.isFollowing ? `Vous suivez maintenant @${profileUser.username}` : `Désabonné de @${profileUser.username}`,
          "info"
        );
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const isFollowing = currentUser && currentUser.following?.includes(profileUser.id);

  return (
    <div className="space-y-6">
      {/* Profile Header Block */}
      <div className="bg-white border border-slate-100 rounded-3xl p-6 shadow-sm relative">
        {!isMe && (
          <button
            onClick={() => setActiveTab('timeline')}
            className="absolute top-6 left-6 flex items-center gap-1 bg-slate-50 hover:bg-slate-100/90 text-xs font-bold text-slate-600 rounded-xl px-3 py-1.5 transition-all border-0 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Retour
          </button>
        )}

        <div className="flex flex-col items-center justify-center text-center mt-4">
          {/* Avatar Picture with presence indicator circle */}
          <div className="relative w-24 h-24 mb-4 select-none">
            <img 
              src={profileUser.profile_pic} 
              alt={profileUser.name} 
              className="w-full h-full rounded-3xl object-cover ring-4 ring-slate-100 border border-white bg-slate-100"
              referrerPolicy="no-referrer"
            />
            {profileUser.is_online ? (
              <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-emerald-500 rounded-full border-4 border-white animate-pulse" title="En ligne" />
            ) : (
              <span className="absolute -bottom-1 -right-1 w-5 h-5 bg-slate-450 rounded-full border-4 border-white" title="Hors-ligne" />
            )}
          </div>

          <div className="leading-none mb-2">
            <h1 className="font-black text-slate-800 text-lg flex items-center justify-center gap-1.5">
              {profileUser.name}
              {profileUser.is_email_verified && (
                <span title="Compte certifié">
                  <ShieldCheck className = "w-5 h-5 text-indigo-600"/>
                </span>
              )}
            </h1>
            <span className="text-[11px] text-zinc-400 font-bold uppercase tracking-widest mt-1 block">@{profileUser.username}</span>
          </div>

          {profileUser.email && (
            <div className="text-[10px] text-zinc-400 font-semibold mb-3 flex items-center justify-center gap-1 select-all hover:text-zinc-600">
              <Mail className="w-3 h-3" />
              {profileUser.email}
            </div>
          )}

          <p className="text-xs text-slate-600 font-medium max-w-sm leading-relaxed mb-5">
            {profileUser.bio || "Aucune biographie rédigée."}
          </p>

          {/* Followers count row bar */}
          <div className="flex bg-slate-50/50 border border-slate-100/80 rounded-2xl items-center divide-x divide-slate-100 py-3 w-80 mb-6 shrink-0 shadow-inner">
            <div className="flex-1 flex flex-col justify-center items-center leading-tight">
              <span className="font-extrabold text-slate-800 text-sm">{profileUser.followers?.length || 0}</span>
              <span className="text-[9px] font-extrabold uppercase text-slate-400">Abonnés</span>
            </div>
            <div className="flex-1 flex flex-col justify-center items-center leading-tight">
              <span className="font-extrabold text-slate-800 text-sm">{profileUser.following?.length || 0}</span>
              <span className="text-[9px] font-extrabold uppercase text-slate-400">Abonnements</span>
            </div>
            <div className="flex-1 flex flex-col justify-center items-center leading-tight">
              <span className="font-extrabold text-slate-800 text-sm">{userPosts.length}</span>
              <span className="text-[9px] font-extrabold uppercase text-slate-400">Posts</span>
            </div>
          </div>

          {/* Profile Actions Triggers */}
          <div className="flex gap-2">
            {isMe ? (
              <button
                onClick={handleOpenEdit}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl px-4 py-2.5 transition-all border-0 cursor-pointer flex items-center gap-1.5"
              >
                <Settings className="w-4 h-4" />
                Détails du compte
              </button>
            ) : (
              currentUser && (
                <>
                  <button
                    onClick={handleFollowToggle}
                    className={`font-semibold text-xs rounded-xl px-5 py-2.5 transition-all border-0 cursor-pointer ${
                      isFollowing 
                        ? 'bg-slate-150 text-slate-600 hover:bg-slate-200' 
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-md shadow-indigo-600/10'
                    }`}
                  >
                    {isFollowing ? 'Abonné(e) ✓' : 'Suivre'}
                  </button>
                  <button
                    onClick={startPrivateChat}
                    className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-xs rounded-xl px-5 py-2.5 transition-all border-0 cursor-pointer"
                  >
                    Contacter par message
                  </button>
                </>
              )
            )}
          </div>
        </div>
      </div>

      {/* Grid Tabs Selection: My posts vs Bookmarked items (Only visible for current profile) */}
      <div className="flex border-b border-slate-100 bg-white/50 backdrop-blur-sm p-1.5 rounded-2xl border border-slate-100 flex items-center gap-1 shrink-0 select-none">
        <button
          onClick={() => setProfileTab('posts')}
          className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-black uppercase rounded-xl transition-all border-0 cursor-pointer ${
            profileTab === 'posts' 
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' 
              : 'bg-transparent text-slate-400 hover:text-slate-700'
          }`}
        >
          <Grid className="w-4 h-4" />
          Nouveautés ({userPosts.length})
        </button>

        {isMe && (
          <button
            onClick={() => setProfileTab('bookmarks')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-black uppercase rounded-xl transition-all border-0 cursor-pointer ${
              profileTab === 'bookmarks' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' 
                : 'bg-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            <Bookmark className="w-4 h-4" />
            Signets ({bookmarkedPosts.length})
          </button>
        )}
      </div>

      {/* Profile grid content display */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {displayedPosts.length === 0 ? (
          <div className="col-span-full bg-white border border-slate-100 rounded-3xl p-12 text-center text-slate-400 font-bold text-xs">
            {profileTab === 'bookmarks' ? "Aucun signet enregistré." : "Aucune publication rédigée."}
          </div>
        ) : (
          displayedPosts.map(post => (
            <div 
              key={post.id} 
              onClick={() => setActiveTab('timeline')}
              className="aspect-square bg-slate-900 border border-slate-100/50 rounded-2xl overflow-hidden relative group cursor-pointer"
            >
              {post.pic ? (
                <img 
                  src={post.pic} 
                  alt="Publication" 
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex items-center bg-indigo-50/50 p-4 text-center leading-normal text-[11px] font-black italic text-indigo-800">
                  {post.caption}
                </div>
              )}
              {/* Info hover detail */}
              <div className="absolute inset-0 bg-black/40 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3 text-xs font-black">
                <span>❤️ {post.likes?.length || 0}</span>
                <span>💬 {post.comments?.length || 0}</span>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Modal Profile Editor overlay popup */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4">
          <form onSubmit={handleSaveProfile} className="bg-white border border-slate-100 rounded-3xl p-6 w-full max-w-sm flex flex-col text-slate-700">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-extrabold text-xs text-slate-800 uppercase tracking-widest">Éditer le Profil</h3>
              <button 
                type="button" 
                onClick={() => setEditing(false)}
                className="text-xs text-slate-400 hover:text-slate-700 cursor-pointer bg-transparent border-0 font-bold"
              >
                Fermer
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="space-y-1 text-left">
                <label className="text-[10px] text-zinc-400 font-extrabold uppercase">Prénom et Nom</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
                />
              </div>

              <div className="space-y-1 text-left">
                <label className="text-[10px] text-zinc-400 font-extrabold uppercase">Biographie</label>
                <textarea
                  value={editBio}
                  onChange={(e) => setEditBio(e.target.value)}
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl p-3 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800 resize-none h-16"
                />
              </div>

              <div className="space-y-1 text-left">
                <label className="text-[10px] text-zinc-400 font-extrabold uppercase">URL de Profil (Avatar)</label>
                <input
                  type="url"
                  value={editPic}
                  onChange={(e) => setEditPic(e.target.value)}
                  className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-800"
                />
              </div>
            </div>

            <button
              type="submit"
              className="mt-6 w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs transition-colors shadow-lg shadow-indigo-600/10 cursor-pointer border-0"
            >
              Enregistrer les modifications
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
