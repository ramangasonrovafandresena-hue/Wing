import React, { useState } from 'react';
import { useWingStore } from '../store';
import { Search, UserPlus, UserCheck, Flame, Hash, FileText, ChevronRight, MessageCircle, Heart, Share2, Compass } from 'lucide-react';

export default function SearchUsers() {
  const { 
    users, 
    posts,
    currentUser, 
    fetchData, 
    showToast, 
    setActiveTab, 
    setSelectedOtherUserId 
  } = useWingStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchTab, setSearchTab] = useState<'users' | 'posts' | 'hashtags'>('users');

  // Handle following toggling from search list
  const handleFollowToggle = async (targetId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/users/${targetId}/follow`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        const data = await res.json();
        showToast(
          data.isFollowing ? "Abonnement activé 🚀" : "Désabonnement",
          data.isFollowing ? "Vous suivez désormais cet utilisateur." : "Vous ne suivez plus cet utilisateur.",
          "info"
        );
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  // 1. Users Filter
  const filteredUsers = users.filter(user => {
    if (currentUser && user.id === currentUser.id) return false;
    
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return user.name.toLowerCase().includes(query) || 
           user.username.toLowerCase().includes(query);
  });

  // 2. Posts Filter
  const filteredPosts = posts.filter(post => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase().trim();
    return post.caption.toLowerCase().includes(query) ||
           post.profile?.username?.toLowerCase().includes(query) ||
           post.profile?.name?.toLowerCase().includes(query);
  });

  // 3. Hashtags extractor & matchers
  const getHashtags = () => {
    const map: { [tag: string]: number } = {};
    posts.forEach(post => {
      const tags = post.caption.match(/#[a-zA-Z0-9_\u00C0-\u00FF]+/g);
      if (tags) {
        tags.forEach(t => {
          const lower = t.toLowerCase();
          map[lower] = (map[lower] || 0) + 1;
        });
      }
    });

    return Object.entries(map)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count);
  };

  const hashtagsList = getHashtags();
  
  const filteredHashtags = hashtagsList.filter(item => {
    if (!searchQuery.trim()) return true;
    return item.tag.toLowerCase().includes(searchQuery.toLowerCase().trim());
  });

  const viewUserProfile = (userId: string) => {
    setSelectedOtherUserId(userId);
    setActiveTab('other_profile');
  };

  const handleHashtagClick = (tag: string) => {
    setSearchQuery(tag);
    setSearchTab('posts');
    showToast("Filtre activé 🏷️", `Recherche des publications contenant ${tag}`, "info");
  };

  return (
    <div className="space-y-6">
      {/* Top Search Card and Tab selectors */}
      <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4">
        <h2 className="font-extrabold text-sm text-slate-800 uppercase tracking-widest leading-none text-left">Explorer Wing</h2>
        
        {/* Search input bar */}
        <div className="relative">
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              searchTab === 'users' 
                ? "Rechercher des membres (ex: Alex, Lisa...)" 
                : searchTab === 'posts' 
                ? "Rechercher un mot clé, une légende ou un hashtag..." 
                : "Rechercher un hashtag (ex: #nature, #riviera...)"
            }
            className="w-full text-xs font-semibold bg-slate-50 border border-slate-100 rounded-2xl pl-11 pr-4 py-3.5 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-400"
          />
          <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
        </div>

        {/* Tab switchers controls */}
        <div className="flex gap-2 border-t border-slate-50 pt-3.5">
          <button
            onClick={() => setSearchTab('users')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs cursor-pointer border-0 transition-all ${
              searchTab === 'users' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' 
                : 'bg-slate-50 hover:bg-slate-100/80 text-slate-500'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            Créateurs
          </button>
          <button
            onClick={() => setSearchTab('posts')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs cursor-pointer border-0 transition-all ${
              searchTab === 'posts' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' 
                : 'bg-slate-50 hover:bg-slate-100/80 text-slate-500'
            }`}
          >
            <FileText className="w-3.5 h-3.5" />
            Publications
          </button>
          <button
            onClick={() => setSearchTab('hashtags')}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs cursor-pointer border-0 transition-all ${
              searchTab === 'hashtags' 
                ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/10' 
                : 'bg-slate-50 hover:bg-slate-100/80 text-slate-500'
            }`}
          >
            <Hash className="w-3.5 h-3.5" />
            Hashtags
          </button>
        </div>
      </div>

      {/* Primary Results Block */}

      {/* Tab: Users */}
      {searchTab === 'users' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredUsers.length === 0 ? (
            <div className="col-span-full bg-white border border-slate-100 rounded-3xl p-12 text-center text-slate-400 font-semibold text-xs leading-normal">
              Aucun créateur ne correspond à votre recherche.
            </div>
          ) : (
            filteredUsers.map(user => {
              const isFollowing = currentUser && currentUser.following?.includes(user.id);

              return (
                <div key={user.id} className="bg-white border border-slate-100/80 rounded-3xl p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between items-center text-center gap-4">
                  
                  {/* Avatar & Identifiers details */}
                  <div className="space-y-2.5">
                    <div className="relative w-18 h-18 mx-auto">
                      <img
                        src={user.profile_pic}
                        alt={user.name}
                        onClick={() => viewUserProfile(user.id)}
                        className="w-full h-full rounded-2xl object-cover ring-4 ring-slate-50 border border-white cursor-pointer"
                        referrerPolicy="no-referrer"
                      />
                      {user.is_online ? (
                        <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-emerald-500 rounded-full border-4 border-white" />
                      ) : (
                        <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 bg-slate-400 rounded-full border-4 border-white" />
                      )}
                    </div>

                    <div className="leading-none">
                      <button
                        onClick={() => viewUserProfile(user.id)}
                        className="font-black text-slate-800 text-sm block hover:underline cursor-pointer bg-transparent border-0 mx-auto"
                      >
                        {user.name}
                      </button>
                      <span className="text-[10px] text-slate-450 font-extrabold uppercase tracking-wider block mt-1">@{user.username}</span>
                    </div>

                    <p className="text-[11px] text-slate-500 font-semibold line-clamp-2 max-w-[200px] mx-auto min-h-[32px] leading-relaxed">
                      {user.bio || "Aucune biographie rédigée."}
                    </p>
                  </div>

                  {/* Followers brief indicators */}
                  <div className="flex gap-4 border-t border-b border-slate-50 py-2.5 w-full justify-center">
                    <div className="leading-tight">
                      <span className="block font-black text-xs text-slate-800">{user.followers?.length || 0}</span>
                      <span className="text-[9px] font-extrabold uppercase text-slate-400">Abonnés</span>
                    </div>
                    <div className="leading-tight border-l border-slate-100 pl-4">
                      <span className="block font-black text-xs text-slate-800">{user.following?.length || 0}</span>
                      <span className="text-[9px] font-extrabold uppercase text-slate-400">Abonnements</span>
                    </div>
                  </div>

                  {/* Follow CTA button */}
                  {currentUser && (
                    <button
                      onClick={() => handleFollowToggle(user.id)}
                      className={`w-full py-2.5 rounded-xl font-bold text-xs transition-colors cursor-pointer border-0 flex items-center justify-center gap-1.5 ${
                        isFollowing
                          ? 'bg-slate-100 hover:bg-slate-200 text-slate-705'
                          : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm'
                      }`}
                    >
                      {isFollowing ? (
                        <>
                          <UserCheck className="w-3.5 h-3.5" />
                          Abonné(e)
                        </>
                      ) : (
                        <>
                          <UserPlus className="w-3.5 h-3.5" />
                          Suivre
                        </>
                      )}
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Tab: Publications matched */}
      {searchTab === 'posts' && (
        <div className="space-y-4">
          {filteredPosts.length === 0 ? (
            <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center text-slate-400 font-semibold text-xs leading-normal">
              Aucune publication ne correspond à votre recherche.
            </div>
          ) : (
            filteredPosts.map(post => (
              <div 
                key={post.id} 
                className="bg-white border border-slate-100 rounded-3xl p-4 shadow-sm hover:shadow-md transition-all flex items-start gap-4 cursor-pointer text-left"
                onClick={() => viewUserProfile(post.profile?.id || '')}
              >
                {/* Micro post picture preview if any */}
                {post.pic && (
                  <div className="w-20 h-20 shrink-0 rounded-2xl overflow-hidden bg-slate-100 border border-slate-50/50">
                    <img 
                      src={post.pic} 
                      alt="Aperçu post" 
                      className="w-full h-full object-cover" 
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}
                
                {/* Summary information details */}
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="flex justify-between items-center leading-none">
                    <div className="flex items-center gap-2">
                      <img 
                        src={post.profile?.profile_pic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'} 
                        alt={post.profile?.username || 'user'} 
                        className="w-5 h-5 rounded-md object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <span className="font-extrabold text-[11px] text-slate-800">@{post.profile?.username || 'user'}</span>
                    </div>
                    <span className="text-[9px] font-semibold text-slate-400">{new Date(post.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                  </div>

                  <p className="text-xs text-slate-600 font-semibold line-clamp-2 leading-relaxed">
                    {post.caption}
                  </p>

                  {/* Micro stats indicators */}
                  <div className="flex items-center gap-3.5 text-[10px] text-slate-400 font-bold pt-1 border-t border-slate-50/50">
                    <span className="flex items-center gap-1"><Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500/20" />{post.likes?.length || 0}</span>
                    <span className="flex items-center gap-1"><MessageCircle className="w-3.5 h-3.5 text-indigo-500" />{post.comments?.length || 0}</span>
                    <span className="flex items-center gap-1"><Share2 className="w-3.5 h-3.5 text-teal-500" />{post.shares?.length || 0}</span>
                  </div>
                </div>

                <div className="flex items-center self-center text-slate-350 shrink-0">
                  <ChevronRight className="w-5 h-5" />
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab: Trending and matched tags */}
      {searchTab === 'hashtags' && (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm space-y-4">
          <div className="flex items-center gap-1.5 border-b border-slate-50 pb-3">
            <Flame className="w-4 h-4 text-orange-500 fill-orange-500/30" />
            <span className="font-extrabold text-[11px] text-slate-800 uppercase tracking-wider">Hashtags du moment sur Wing</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {filteredHashtags.length === 0 ? (
              <p className="col-span-full py-10 text-center text-slate-400 font-semibold text-xs leading-normal">Aucun hashtag ne correspond à votre saisie.</p>
            ) : (
              filteredHashtags.map(item => (
                <button
                  key={item.tag}
                  onClick={() => handleHashtagClick(item.tag)}
                  className="bg-slate-50/80 hover:bg-slate-50 border border-slate-100 rounded-2xl p-4 text-center cursor-pointer transition-all hover:scale-[1.02] flex flex-col items-center justify-center gap-1.5 group"
                >
                  <div className="w-8 h-8 rounded-xl bg-orange-50 border border-orange-100/30 flex items-center justify-center text-orange-600 group-hover:bg-orange-600 group-hover:text-white transition-colors shrink-0">
                    <Hash className="w-4 h-4" />
                  </div>
                  <div className="leading-tight">
                    <span className="font-black text-slate-800 text-xs block group-hover:text-indigo-600 transition-colors">{item.tag}</span>
                    <span className="text-[10px] text-slate-400 font-extrabold block mt-0.5">{item.count} {item.count > 1 ? 'posts' : 'post'}</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      )}

    </div>
  );
}
