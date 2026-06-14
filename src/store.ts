import { create } from 'zustand';
import { User, Post, Comment, Message, ChatRoom, Notification, Story } from './types';
import { stringify } from 'querystring';

// Extend User in the store states to include modern security properties
export interface ExtUser extends User {
  email?: string;
  is_email_verified?: boolean;
  bookmarks?: string[];
}

interface WingState {
  currentUser: ExtUser | null;
  users: ExtUser[];
  posts: Post[];
  rooms: ChatRoom[];
  notifications: Notification[];
  stories: Story[];
  typingStatus: { [roomId: string]: { username: string; isTyping: boolean } };
  activeToast: { id: string; title: string; message: string; type: string } | null;
  activeTab: string; // "timeline" | "search" | "inbox" | "chat" | "profile" | "other_profile" | "notifications" | "bookmarks"
  selectedOtherUserId: string | null;
  selectedRoomId: string | null;
  activeStoryGroup: { username: string; stories: Story[] } | null;
  currentStoryIndex: number;
  storyProgress: number;
  isTypingLocal: boolean;
  isEditingProfile: boolean;
  showDjangoTracker: boolean;
  activeTrackerTab: 'views' | 'urls' | 'models' | 'forms' | 'websockets' | 'templates' | 'full_urls';

  // Core Actions
  setCurrentUser: (user: ExtUser | null) => void;
  setUsers: (users: ExtUser[]) => void;
  setPosts: (posts: Post[]) => void;
  setRooms: (rooms: ChatRoom[]) => void;
  setNotifications: (notifs: Notification[]) => void;
  setStories: (stories: Story[]) => void;
  setTypingStatus: (roomId: string, username: string, isTyping: boolean) => void;
  setActiveTab: (tab: string) => void;
  setSelectedOtherUserId: (id: string | null) => void;
  setSelectedRoomId: (id: string | null) => void;
  setActiveStoryGroup: (group: { username: string; stories: Story[] } | null) => void;
  setCurrentStoryIndex: (index: number | ((prev: number) => number)) => void;
  setStoryProgress: (progress: number) => void;
  setIsTypingLocal: (isTyping: boolean) => void;
  setIsEditingProfile: (isEditing: boolean) => void;
  setShowDjangoTracker: (show: boolean) => void;
  setActiveTrackerTab: (tab: 'views' | 'urls' | 'models' | 'forms' | 'websockets' | 'templates' | 'full_urls') => void;
  
  // Toast
  showToast: (title: string, message: string, type: string) => void;
  clearToast: () => void;

  // Real API Sync Method
  fetchData: () => Promise<void>;
  toggleBookmark: (postId: string) => Promise<void>;
  verifyEmailCode: (code: string) => Promise<boolean>;
}

export const useWingStore = create<WingState>((set, get) => {
  // Helper to retrieve user on startup
  const savedUser = localStorage.getItem('wing_auth_user');
  const initialUser = savedUser ? JSON.parse(savedUser) : null;

  return {
    currentUser: initialUser,
    users: [],
    posts: [],
    rooms: [],
    notifications: [],
    stories: [],
    typingStatus: {},
    activeToast: null,
    activeTab: 'timeline',
    selectedOtherUserId: null,
    selectedRoomId: null,
    activeStoryGroup: null,
    currentStoryIndex: 0,
    storyProgress: 0,
    isTypingLocal: false,
    isEditingProfile: false,
    showDjangoTracker: true,
    activeTrackerTab: 'views',

    // Core Mutators
    setCurrentUser: (user) => {
      if (user) {
        localStorage.setItem('wing_auth_user', JSON.stringify(user));
      } else {
        localStorage.removeItem('wing_auth_user');
      }
      set({ currentUser: user });
    },
    setUsers: (users) => set({ users }),
    setPosts: (posts) => set({ posts }),
    setRooms: (rooms) => set({ rooms }),
    setNotifications: (notifications) => set({ notifications }),
    setStories: (stories) => set({ stories }),
    setTypingStatus: (roomId, username, isTyping) =>
      set((state) => ({
        typingStatus: {
          ...state.typingStatus,
          [roomId]: { username, isTyping },
        },
      })),
    setActiveTab: (activeTab) => set({ activeTab }),
    setSelectedOtherUserId: (selectedOtherUserId) => set({ selectedOtherUserId }),
    setSelectedRoomId: (selectedRoomId) => set({ selectedRoomId }),
    setActiveStoryGroup: (activeStoryGroup) => set({ activeStoryGroup, currentStoryIndex: 0, storyProgress: 0 }),
    setCurrentStoryIndex: (indexSetter) =>
      set((state) => ({
        currentStoryIndex: typeof indexSetter === 'function' ? indexSetter(state.currentStoryIndex) : indexSetter,
      })),
    setStoryProgress: (storyProgress) => set({ storyProgress }),
    setIsTypingLocal: (isTypingLocal) => set({ isTypingLocal }),
    setIsEditingProfile: (isEditingProfile) => set({ isEditingProfile }),
    setShowDjangoTracker: (showDjangoTracker) => set({ showDjangoTracker }),
    setActiveTrackerTab: (activeTrackerTab) => set({ activeTrackerTab }),

    // Toast
    showToast: (title, message, type) => {
      const id = Math.random().toString();
      set({ activeToast: { id, title, message, type } });
      setTimeout(() => {
        const current = get().activeToast;
        if (current && current.id === id) {
          set({ activeToast: null });
        }
      }, 4000);
    },
    clearToast: () => set({ activeToast: null }),

    // API Integration Synchronizers
    fetchData: async () => {
      try {
        const currentUser = get().currentUser;

        const usersRes = await fetch('/api/users');
        if (usersRes.ok) {
          const data = await usersRes.json();
          set({ users: data });
          
          // Re-sync current logged-in user details (like bookmarks, online status and email verification status)
          if (currentUser) {
            const freshMe = data.find((u: ExtUser) => u.id === currentUser.id);
            if (freshMe) {
              const hasChanged = JSON.stringify(freshMe) !== JSON.stringify(currentUser);
              if (hasChanged) {
              set({ currentUser: freshMe });
              localStorage.setItem('wing_auth_user', JSON.stringify(freshMe));
                 
            }
          }
        }
      }
        const postsRes = await fetch('/api/posts');
        if (postsRes.ok) {
          const data = await postsRes.json();
          set({ posts: data });
        }

        const storiesRes = await fetch('/api/stories');
        if (storiesRes.ok) {
          const data = await storiesRes.json();
          set({ stories: data });
        }

        if (currentUser) {
          const inboxRes = await fetch(`/api/inbox?userId=${currentUser.id}`);
          if (inboxRes.ok) {
            const data = await inboxRes.json();
            set({ rooms: data });
          }

          const notifRes = await fetch(`/api/notifications?userId=${currentUser.id}`);
          if (notifRes.ok) {
            const data = await notifRes.json();
            set({ notifications: data });
          }
        }
      } catch (err) {
        console.error("Zustand global sync error:", err);
      }
    },

    toggleBookmark: async (postId) => {
      const currentUser = get().currentUser;
      if (!currentUser) return;

      try {
        const res = await fetch(`/api/posts/${postId}/bookmark`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUser.id })
        });
        if (res.ok) {
          const data = await res.json();
          set((state) => ({
            currentUser: state.currentUser ? { ...state.currentUser, bookmarks: data.bookmarks } : null
          }));
          get().showToast("Signet enregistré", "Publication conservée dans vos signets.", "bookmark");
          get().fetchData();
        }
      } catch (err) {
        console.error("Zustand bookmark failure:", err);
      }
    },

    verifyEmailCode: async (code) => {
      const currentUser = get().currentUser;
      if (!currentUser) return false;

      try {
        const res = await fetch('/api/auth/verify-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ userId: currentUser.id, code })
        });
        if (res.ok) {
          const updatedUser = await res.json();
          set({ currentUser: updatedUser });
          localStorage.setItem('wing_auth_user', JSON.stringify(updatedUser));
          get().showToast("E-mail vérifié !", "Votre compte Wing est désormais certifié et sécurisé.", "verified");
          get().fetchData();
          return true;
        } else {
          const data = await res.json();
          get().showToast("Échec de validation", data.error || "Code invalide.", "error");
          return false;
        }
      } catch (err) {
        console.error("Validation error:", err);
        return false;
      }
    }
  };
});
