import React, { useEffect, useRef } from 'react';
import { useWingStore } from '../store';
import { Plus, X, ChevronLeft, ChevronRight, Eye } from 'lucide-react';

export default function StoriesPanel() {
  const { 
    stories, 
    currentUser, 
    fetchData, 
    activeStoryGroup, 
    setActiveStoryGroup, 
    currentStoryIndex, 
    setCurrentStoryIndex,
    storyProgress,
    setStoryProgress,
    showToast
  } = useWingStore();

  const progressInterval = useRef<any>(null);

  // Group stories by username
  const storyGroups: { [key: string]: typeof stories } = {};
  stories.forEach(story => {
    if (!storyGroups[story.username]) {
      storyGroups[story.username] = [];
    }
    storyGroups[story.username].push(story);
  });

  // Handle auto-advance story timer
  useEffect(() => {
    if (!activeStoryGroup) {
      if (progressInterval.current) clearInterval(progressInterval.current);
      return;
    }

    setStoryProgress(0);
    const duration = 4000; // 4s per story
    const step = 40; // update scale rate
    const increment = (step / duration) * 100;

    progressInterval.current = setInterval(() => {
      setStoryProgress(Math.min(100, useWingStore.getState().storyProgress + increment));
    }, step);

    return () => {
      if (progressInterval.current) clearInterval(progressInterval.current);
    };
  }, [activeStoryGroup, currentStoryIndex]);

  // Advance story when progress hits 100
  useEffect(() => {
    if (storyProgress >= 100 && activeStoryGroup) {
      handleNextStory();
    }
  }, [storyProgress]);

  const handleNextStory = () => {
    if (!activeStoryGroup) return;
    const isLast = currentStoryIndex >= activeStoryGroup.stories.length - 1;
    if (isLast) {
      setActiveStoryGroup(null);
    } else {
      setCurrentStoryIndex(prev => prev + 1);
    }
  };

  const handlePrevStory = () => {
    if (!activeStoryGroup) return;
    const isFirst = currentStoryIndex === 0;
    if (!isFirst) {
      setCurrentStoryIndex(prev => prev - 1);
    }
  };

  const handleAddStory = async () => {
    if (!currentUser) return;
    
    // Low-bitrate optimized nature travel pictures list
    const samplePics = [
      "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1501854140801-50d01698950b?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1447752875215-b2761acb3c5d?w=800&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1472214222541-d510753a4907?w=800&auto=format&fit=crop&q=80",
    ];

    const randomPic = samplePics[Math.floor(Math.random() * samplePics.length)];

    try {
      const res = await fetch('/api/stories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: currentUser.id, mediaUrl: randomPic })
      });
      if (res.ok) {
        showToast("Story publiée 📸", "Votre story restera en ligne pendant 24 heures.", "success");
        fetchData();
      }
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="mb-6 relative">
      {/* Scrollable horizontal stories ring */}
      <div className="flex items-center gap-4 bg-white border border-slate-100 rounded-3xl p-4 overflow-x-auto scrollbar-none shadow-sm select-none">
        
        {/* Create modern story circle */}
        <div className="flex flex-col items-center shrink-0">
          <button 
            onClick={handleAddStory}
            className="w-16 h-16 rounded-2xl bg-slate-50 border-2 border-dashed border-slate-200 hover:border-indigo-600 hover:bg-slate-100 transition-all flex items-center justify-center text-slate-500 hover:text-indigo-600 relative cursor-pointer"
          >
            <Plus className="w-6 h-6 stroke-[2.5px]" />
            <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-indigo-600 text-white font-bold rounded-lg flex items-center justify-center text-[10px] border-2 border-white">+</div>
          </button>
          <span className="text-[10px] text-slate-400 font-extrabold tracking-tight mt-2">Ma Story</span>
        </div>

        {/* Existing active user groups */}
        {Object.keys(storyGroups).map(username => {
          const groupStories = storyGroups[username];
          const firstStory = groupStories[0];
          
          return (
            <div key={username} className="flex flex-col items-center shrink-0">
              <button 
                onClick={() => setActiveStoryGroup({ username, stories: groupStories })}
                className="w-16 h-16 rounded-2xl p-[3px] bg-gradient-to-tr from-indigo-500 via-purple-500 to-pink-500 hover:scale-105 transition-all outline-none border-0 cursor-pointer"
              >
                <img 
                  src={firstStory.profile_pic} 
                  alt={username} 
                  className="w-full h-full rounded-xl object-cover border-2 border-white bg-slate-100"
                  referrerPolicy="no-referrer"
                />
              </button>
              <span className="text-[10px] text-slate-600 font-bold truncate max-w-[65px] mt-2">@{username}</span>
            </div>
          );
        })}
      </div>

      {/* Full screen immersive overlay Story viewer */}
      {activeStoryGroup && (
        <div className="fixed inset-0 z-50 bg-slate-950/95 backdrop-blur-md flex items-center justify-center md:p-4">
          
          {/* Close trigger for entire widget */}
          <button
            onClick={() => setActiveStoryGroup(null)}
            className="absolute top-4 right-4 text-white/70 hover:text-white bg-slate-900/40 p-2.5 rounded-full hover:bg-slate-900/80 cursor-pointer border-0 z-50"
          >
            <X className="w-6 h-6" />
          </button>

          <div className="w-full max-w-md h-full md:h-[80vh] bg-black rounded-none md:rounded-3xl overflow-hidden relative shadow-2xl flex flex-col justify-between border border-white/5">
            {/* Top progress indicators */}
            <div className="p-3 absolute top-0 left-0 right-0 bg-gradient-to-b from-black/80 to-transparent z-10 space-y-3">
              <div className="flex gap-1">
                {activeStoryGroup.stories.map((s, idx) => {
                  let width = '0%';
                  if (idx < currentStoryIndex) width = '100%';
                  else if (idx === currentStoryIndex) width = `${storyProgress}%`;
                  
                  return (
                    <div key={s.id} className="h-1 flex-1 bg-white/20 rounded-full overflow-hidden">
                      <div 
                        className="h-full bg-white transition-all duration-75 ease-linear" 
                        style={{ width }}
                      />
                    </div>
                  );
                })}
              </div>

              {/* Story owner header details */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <img 
                    src={activeStoryGroup.stories[currentStoryIndex].profile_pic} 
                    alt={activeStoryGroup.username} 
                    className="w-8 h-8 rounded-lg object-cover border border-white/20 bg-slate-800"
                    referrerPolicy="no-referrer"
                  />
                  <div>
                    <span className="text-white text-xs font-black block">@{activeStoryGroup.username}</span>
                    <span className="text-[9px] text-white/50 font-bold">Instantané Wing</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Immersive Photo Frame */}
            <div className="flex-1 flex items-center justify-center bg-slate-950 relative">
              <img 
                src={activeStoryGroup.stories[currentStoryIndex].media_url} 
                alt="Story Highlight"
                className="w-full h-full object-cover"
                referrerPolicy="no-referrer"
              />

              {/* Taps navigation areas (left side: back, right side: next) */}
              <div 
                className="absolute inset-y-0 left-0 w-1/3 cursor-w-resize"
                onClick={handlePrevStory}
              />
              <div 
                className="absolute inset-y-0 right-0 w-2/3 cursor-e-resize"
                onClick={handleNextStory}
              />

              {/* Navigation Arrows for desktop browsers */}
              {currentStoryIndex > 0 && (
                <button 
                  onClick={handlePrevStory}
                  className="absolute left-3 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-1.5 hover:bg-black/60 cursor-pointer border-0 hidden md:block"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}
              <button 
                onClick={handleNextStory}
                className="absolute right-3 top-1/2 -translate-y-1/2 bg-black/40 text-white rounded-full p-1.5 hover:bg-black/60 cursor-pointer border-0 hidden md:block"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Footer with views or actions */}
            <div className="p-4 bg-gradient-to-t from-black/80 via-black/40 to-transparent absolute bottom-0 left-0 right-0 flex items-center justify-center gap-2 text-white/40 text-[9px] font-bold tracking-widest uppercase">
              <Eye className="w-3.5 h-3.5" />
              Glisser ou taper pour explorer
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
