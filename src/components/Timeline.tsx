import React, { useState } from 'react';
import { useWingStore } from '../store';
import { 
  Heart, 
  MessageCircle, 
  Bookmark, 
  Send, 
  Image, 
  TrendingUp, 
  Sparkles, 
  Trash2, 
  Clock,
  Check,
  Share2
} from 'lucide-react';

export default function Timeline() {
  const { 
    posts, 
    currentUser, 
    toggleBookmark, 
    fetchData, 
    showToast, 
    users, 
    setActiveTab, 
    setSelectedOtherUserId 
  } = useWingStore();

  const [feedFilter, setFeedFilter] = useState<'recent' | 'ranked' | 'trending'>('recent');
  const [newCaption, setNewCaption] = useState('');
  const [newPic, setNewPic] = useState('');
  const [commentInputs, setCommentInputs] = useState<{ [postId: string]: string }>({});
  const [composing, setComposing] = useState(false);

  // Suggestions list for ultra-optimized imagery loading
  const suggestions = [
    { name: 'Riviera', url: 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80' },
    { name: 'Montagnes', url: 'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80' },
    { name: 'Tokyo Neon', url: 'https://images.unsplash.com/photo-1503899036084-c55cdd92da26?w=800&auto=format&fit=crop&q=80' },
    { name: 'Workspace', url: 'https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&auto=format&fit=crop&q=80' },
  ];

  // Sorting based on selection and mathematical formulas
  const sortedPosts = [...posts].sort((a, b) => {
    if (feedFilter === 'ranked') {
      // score = (likes * 1.0 + comments * 2.0 + bookmarks * 1.5) * recency_decay * follow_weight
      const likesA = a.likes?.length || 0;
      const commentsA = a.comments?.length || 0;
      const bookmarksA = users.filter(u => u.bookmarks?.includes(a.id)).length;
      const ageA = (Date.now() - new Date(a.created_at).getTime()) / (1000 * 3600);
      const recencyDecayA = Math.max(0.01, 1 / (1 + ageA * 0.05));
      const isFollowingA = currentUser && a.profile?.id && currentUser.following?.includes(a.profile.id);
      const followWeightA = isFollowingA ? 1.5 : (currentUser && a.profile?.id === currentUser.id ? 1.2 : 1.0);
      const scoreA = (likesA * 1.0 + commentsA * 2.0 + bookmarksA * 1.5) * recencyDecayA * followWeightA;

      const likesB = b.likes?.length || 0;
      const commentsB = b.comments?.length || 0;
      const bookmarksB = users.filter(u => u.bookmarks?.includes(b.id)).length;
      const ageB = (Date.now() - new Date(b.created_at).getTime()) / (1000 * 3600);
      const recencyDecayB = Math.max(0.01, 1 / (1 + ageB * 0.05));
      const isFollowingB = currentUser && b.profile?.id && currentUser.following?.includes(b.profile.id);
      const followWeightB = isFollowingB ? 1.5 : (currentUser && b.profile?.id === currentUser.id ? 1.2 : 1.0);
      const scoreB = (likesB * 1.0 + commentsB * 2.0 + bookmarksB * 1.5) * recencyDecayB * followWeightB;

      return scoreB - scoreA;
    }

    if (feedFilter === 'trending') {
      // trend_score = (likes + comments * 2 + shares * 3) / time_decay
      const likesA = a.likes?.length || 0;
      const commentsA = a.comments?.length || 0;
      const sharesA = a.shares?.length || 0;
      const ageA = (Date.now() - new Date(a.created_at).getTime()) / (1000 * 3600);
      const timeDecayA = 1.0 + ageA;
      const trendScoreA = (likesA + commentsA * 2 + sharesA * 3) / timeDecayA;

      const likesB = b.likes?.length || 0;
      const commentsB = b.comments?.length || 0;
      const sharesB = b.shares?.length || 0;
      const ageB = (Date.now() - new Date(b.created_at).getTime()) / (1000 * 3600);
      const timeDecayB = 1.0 + ageB;
      const trendScoreB = (likesB + commentsB * 2 + sharesB * 3) / timeDecayB;

      return trendScoreB - trendScoreA;
    }

    // Default recent
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!newCaption.trim()) {
      showToast("Contenu requis", "La légende ne peut pas être vide.", "warning");
      return;
    }

    try {
      const res = await fetch('/api/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.id,
          caption: newCaption,
          pic: newPic || undefined
        })
      });

      if (res.ok) {
        showToast("Publication partagée", "Votre post est en ligne sur Wing.", "success");
        setNewCaption('');
        setNewPic('');
        setComposing(false);
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeletePost = async (postId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/posts/${postId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        showToast("Post supprimé", "Votre publication a été retirée.", "info");
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleLike = async (postId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/posts/${postId}/like`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleComment = async (postId: string) => {
    if (!currentUser) return;
    const commentText = commentInputs[postId];
    if (!commentText || !commentText.trim()) return;

    try {
      const res = await fetch(`/api/posts/${postId}/comment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, comment: commentText })
      });
      if (res.ok) {
        setCommentInputs(prev => ({ ...prev, [postId]: '' }));
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleShare = async (postId: string) => {
    if (!currentUser) return;
    try {
      const res = await fetch(`/api/posts/${postId}/share`, {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ userId: currentUser.id })
      });
      if (res.ok) {
        const simulatedUrl = `${window.location.origin}/posts/${postId}`;
        await navigator.clipboard.writeText(simulatedUrl);
        showToast("Lien partagé ! 🔗", "Le lien de la publication a été copié dans votre presse-papiers.", "success");
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const viewUserProfile = (userId: string) => {
    if (!currentUser) return;
    if (userId === currentUser.id) {
      setActiveTab('profile');
    } else {
      setSelectedOtherUserId(userId);
      setActiveTab('other_profile');
    }
  };

  return (
    <div className="flex-1 space-y-6">
      {/* Create New Post Composer Box */}
      {currentUser && (
        <div className="bg-white border border-slate-100 rounded-3xl p-5 shadow-sm">
          {!composing ? (
            <button 
              onClick={() => setComposing(true)}
              className="w-full bg-slate-50/60 hover:bg-slate-50 border border-slate-100/80 rounded-2xl px-4 py-3.5 text-left text-slate-400 font-semibold text-xs flex items-center justify-between cursor-pointer transition-all"
            >
              <span>Quoi de neuf aujourd'hui, {currentUser.name} ?</span>
              <Sparkles className="w-4 h-4 text-indigo-500 animate-pulse" />
            </button>
          ) : (
            <form onSubmit={handleCreatePost} className="space-y-4">
              <textarea
                value={newCaption}
                onChange={(e) => setNewCaption(e.target.value)}
                placeholder="Partagez vos coulisses d'exploration..."
                className="w-full text-xs font-semibold bg-slate-50/35 border border-slate-100 rounded-2xl p-4 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-400 resize-none min-h-[90px]"
              />

              {/* Media selection URL */}
              <div className="space-y-3">
                <div className="relative">
                  <input
                    type="url"
                    value={newPic}
                    onChange={(e) => setNewPic(e.target.value)}
                    placeholder="URL de l'image (optionnel)"
                    className="w-full text-xs font-semibold bg-slate-50/35 border border-slate-100 rounded-2xl pl-10 pr-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-400"
                  />
                  <Image className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                </div>

                {/* Optimized suggested templates */}
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] text-slate-400 font-extrabold uppercase">Templates rapides :</span>
                  {suggestions.map((item) => (
                    <button
                      type="button"
                      key={item.name}
                      onClick={() => setNewPic(item.url)}
                      className={`text-[10px] font-bold px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
                        newPic === item.url 
                          ? 'bg-indigo-600 border-indigo-600 text-white shadow-sm shadow-indigo-600/10'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {item.name}
                    </button>
                  ))}
                  {newPic && (
                    <button
                      type="button"
                      onClick={() => setNewPic('')}
                      className="text-[10px] font-extrabold text-rose-500 hover:underline px-1 bg-transparent border-0 cursor-pointer"
                    >
                      Retirer
                    </button>
                  )}
                </div>
              </div>

              {/* Post Action handlers */}
              <div className="flex justify-end gap-2 pt-1.5 border-t border-slate-50">
                <button
                  type="button"
                  onClick={() => setComposing(false)}
                  className="px-4 py-2 bg-transparent hover:bg-slate-50 text-slate-500 rounded-xl font-bold text-xs cursor-pointer border-0"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs transition-colors shadow-lg shadow-indigo-600/15 cursor-pointer flex items-center gap-1"
                >
                  <Send className="w-3.5 h-3.5" />
                  Publier
                </button>
              </div>
            </form>
          )}
        </div>
      )}

       {/* Filter Tabs Header ("Récents" vs "Wing Feed" vs "Tendances") */}
      <div className="flex flex-wrap items-center gap-2 bg-slate-100/60 p-1 rounded-2xl w-fit">
        <button
          onClick={() => setFeedFilter('recent')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer border-0 ${
            feedFilter === 'recent' 
              ? 'bg-white text-slate-800 shadow-sm' 
              : 'bg-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Récents
        </button>
        <button
          onClick={() => setFeedFilter('ranked')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer border-0 ${
            feedFilter === 'ranked' 
              ? 'bg-white text-indigo-600 shadow-sm' 
              : 'bg-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-indigo-500" />
          Wing Feed 🎯
        </button>
        <button
          onClick={() => setFeedFilter('trending')}
          className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl font-bold text-xs transition-all cursor-pointer border-0 ${
            feedFilter === 'trending' 
              ? 'bg-white text-amber-650 shadow-sm' 
              : 'bg-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5 text-amber-500" />
          🔥 Tendances
        </button>
      </div>

      {/* Posts Feed container */}
      <div className="space-y-6">
        {sortedPosts.length === 0 ? (
          <div className="bg-white border border-slate-100 rounded-3xl p-12 text-center">
            <p className="text-slate-400 font-bold text-sm">Aucun post disponible pour l'instant.</p>
            <p className="text-slate-300 text-xs mt-1">Soyez le premier à partager une inspiration !</p>
          </div>
        ) : (
          sortedPosts.map(post => {
            const hasLiked = currentUser && post.likes?.includes(currentUser.id);
            const hasBookmarked = currentUser && currentUser.bookmarks?.includes(post.id);

            return (
              <article key={post.id} className="bg-white border border-slate-100 rounded-3xl overflow-hidden shadow-sm flex flex-col">
                {/* Header info bar */}
                <div className="p-4 flex justify-between items-center border-b border-slate-50 bg-white/50">
                  <div className="flex items-center gap-3">
                    <button 
                      onClick={() => viewUserProfile(post.profile?.id || '')}
                      className="w-9 h-9 rounded-xl overflow-hidden cursor-pointer border-0 p-0"
                    >
                      <img 
                        src={post.profile?.profile_pic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'} 
                        alt={post.profile?.username || 'user'}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </button>
                    <div className="text-left leading-none">
                      <button 
                        onClick={() => viewUserProfile((post as any).userId || '')}
                        className="font-black text-xs text-slate-800 hover:underline cursor-pointer bg-transparent border-0 p-0 block"
                      > 
                        {(post as any).name || 'Utilisateur'}
                      </button>
                      <span className="text-[10px] text-slate-400 font-semibold block mt-0.5">@{(post as any).username || 'utilisateur_inconnu'}</span>
                    </div>
                  </div>

                  {currentUser && (post as any).userId && currentUser.id === (post as any).id && (
                    <button
                      onClick={() => handleDeletePost(post.id)}
                      className="text-slate-300 hover:text-rose-500 transition-colors cursor-pointer bg-transparent border-0 p-1.5"
                      title="Supprimer la publication"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Post main image (optimized container) */}
                {post.pic && (
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-950 relative border-b border-slate-50">
                    <img 
                      src={post.pic} 
                      alt="Publication" 
                      loading="lazy"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}

                {/* Sub-body captions & descriptions */}
                <div className="p-5 flex-1 space-y-4">
                  <div className="leading-relaxed">
                    <span 
                      onClick={() => viewUserProfile(post.profile?.id || '')}
                      className="font-black text-xs text-slate-800 hover:underline mr-1.5 cursor-pointer"
                    >
                      @{(post as any).username || 'user'}
                    </span>
                    <span className="text-xs text-slate-600 font-medium whitespace-pre-wrap">{post.caption}</span>
                  </div>

                  {/* Comments Thread with Nested structures */}
                  {post.comments && post.comments.length > 0 && (
                    <div className="border-t border-slate-50 pt-3.5 space-y-2.5">
                      <span className="text-[10px] text-slate-400 font-extrabold uppercase tracking-wide">Fils de commentaires ({post.comments.length})</span>
                      <div className="space-y-2 max-h-[160px] overflow-y-auto space-y-2 pr-1">
                        {post.comments.map(c => (
                          <div key={c.id} className="flex gap-2.5 text-xs text-slate-700 bg-slate-50/50 p-2.5 rounded-2xl border border-slate-100/40">
                            <img 
                              src={c.user?.profile_pic || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=150&auto=format&fit=crop&q=80'} 
                              alt={c.user?.username || 'user'} 
                              className="w-6 h-6 rounded-lg object-cover bg-slate-100 shrink-0"
                              referrerPolicy="no-referrer"
                            />
                            <div className="text-left leading-normal flex-1">
                              <button
                                onClick={() => viewUserProfile((c as any).userId || '')}
                                >
                              <span className="font-extrabold text-slate-800 mr-1 block sm:inline">@{(c as any).username || 'user'}</span>
                              <span className="font-medium text-slate-600 text-[11px] whitespace-pre-wrap">{c.comment}</span>
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Actions buttons */}
                  <div className="flex items-center justify-between border-t border-slate-50 pt-4">
                    <div className="flex items-center gap-4">
                      {/* Like trigger */}
                      <button 
                        onClick={() => handleLike(post.id)}
                        className={`flex items-center gap-1.5 font-bold text-xs transition-colors cursor-pointer bg-transparent border-0 p-1 ${
                          hasLiked ? 'text-rose-500' : 'text-slate-400 hover:text-slate-600'
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${hasLiked ? 'fill-current' : ''}`} />
                        <span>{post.likes?.length || 0}</span>
                      </button>

                      <div className="flex items-center gap-1.5 text-slate-400 font-bold text-xs p-1">
                        <MessageCircle className="w-5 h-5" />
                        <span>{post.comments?.length || 0}</span>
                      </div>

                      {/* Share trigger */}
                      <button 
                        onClick={() => handleShare(post.id)}
                        className="flex items-center gap-1.5 text-slate-400 hover:text-indigo-600 font-bold text-xs transition-colors cursor-pointer bg-transparent border-0 p-1"
                        title="Partager et copier le lien"
                      >
                        <Share2 className="w-5 h-5" />
                        <span>{post.shares?.length || 0}</span>
                      </button>
                    </div>

                    {/* Bookmark Saved Trigger */}
                    <button 
                      onClick={() => toggleBookmark(post.id)}
                      className={`font-semibold text-xs transition-colors cursor-pointer bg-transparent border-0 p-1 ${
                        hasBookmarked ? 'text-indigo-600' : 'text-slate-400 hover:text-indigo-700'
                      }`}
                      title={hasBookmarked ? "Enregistré dans vos signets" : "Enregistrer"}
                    >
                      <Bookmark className={`w-5 h-5 ${hasBookmarked ? 'fill-current' : ''}`} />
                    </button>
                  </div>

                  {/* Add comment input field */}
                  {currentUser && (
                    <div className="flex items-center gap-2 pt-3 border-t border-slate-50">
                      <input
                        type="text"
                        value={commentInputs[post.id] || ''}
                        onChange={(e) => setCommentInputs(prev => ({ ...prev, [post.id]: e.target.value }))}
                        placeholder="Rédiger une réponse..."
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            handleComment(post.id);
                          }
                        }}
                        className="flex-1 text-xs font-semibold bg-slate-50 border border-slate-100 rounded-xl px-3 py-2.5 focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 placeholder:text-slate-400"
                      />
                      <button
                        onClick={() => handleComment(post.id)}
                        disabled={!(commentInputs[post.id] || '').trim()}
                        className="p-2.5 bg-slate-100 hover:bg-slate-200 disabled:opacity-30 text-slate-600 rounded-xl transition-all cursor-pointer border-0 shrink-0"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
