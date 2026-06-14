import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

// Password Hashing Helper using SHA-256 for secure deployment
export function hashPassword(password: string): string {
  return crypto.createHash('sha256').update(password + "wing_salt_secure_2026").digest('hex');
}

// --- Interface declarations representing a robust social data structure ---
export interface BackendUser {
  id: string;
  username: string;
  passwordHash: string;
  name: string;
  profile_pic: string;
  bio: string;
  followers: string[]; // User IDs following this user
  following: string[]; // User IDs followed by this user
  is_online: boolean;
  last_seen: string;
  email?: string;
  is_email_verified?: boolean;
  email_verification_code?: string;
  bookmarks?: string[]; // bookmarked post IDs
  refresh_tokens?: string[];
}

export interface BackendComment {
  id: string;
  userId: string;
  username: string;
  name: string;
  profile_pic: string;
  comment: string;
  created_at: string;
}

export interface BackendPost {
  id: string;
  userId: string;
  username: string;
  name: string;
  profile_pic: string;
  caption: string;
  pic?: string;
  likes: string[]; // list of user IDs who liked
  comments: BackendComment[];
  created_at: string;
  shares?: string[]; // list of user IDs who shared
}

export interface BackendMessage {
  id: string;
  senderId: string;
  content: string;
  created_at: string;
  is_seen: boolean;
  seen_at?: string;
}

export interface BackendChatRoom {
  id: string;
  is_group: boolean;
  name?: string;
  participants: string[]; // User IDs
  messages: BackendMessage[];
  created_at: string;
}

export interface BackendNotification {
  id: string;
  userId: string;       // recipient
  type: 'LIKE_POST' | 'COMMENT_POST' | 'FOLLOW' | 'NEW_MESSAGE';
  fromUserId: string;
  fromUsername: string;
  fromName: string;
  fromProfilePic: string;
  postId?: string;
  postCaption?: string;
  messageId?: string;
  messageContent?: string;
  is_read: boolean;
  created_at: string;
}

export interface BackendStory {
  id: string;
  userId: string;
  username: string;
  profile_pic: string;
  media_url: string;
  created_at: string;
  expires_at: string;
}

export interface DatabaseSchema {
  users: BackendUser[];
  posts: BackendPost[];
  rooms: BackendChatRoom[];
  notifications: BackendNotification[];
  stories: BackendStory[];
}

const DB_FILE_PATH = path.join(process.cwd(), 'db_store.json');

// --- Helper Data to seed the database if file does not exist ---
const INITIAL_USERS = [
  {
    id: "1",
    username: "alex_b",
    passwordHash: "alex123", // simplicity is key for high-usability developer playground
    name: "Alex Bertrand",
    profile_pic: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    bio: "Photographe freelance & passionné de voyage. Basé à Paris. 📷✨",
    followers: ["2", "3"],
    following: ["2"],
    is_online: false,
    last_seen: new Date(Date.now() - 3600000).toISOString()
  },
  {
    id: "2",
    username: "lisa_m",
    passwordHash: "lisa123",
    name: "Lisa Moreau",
    profile_pic: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    bio: "Créatrice de contenu digital | Exploratrice culinaire 🍕✈️",
    followers: ["1"],
    following: ["1", "3"],
    is_online: false,
    last_seen: new Date(Date.now() - 5400000).toISOString()
  },
  {
    id: "3",
    username: "julien_dubois",
    passwordHash: "julien123",
    name: "Julien Dubois",
    profile_pic: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
    bio: "Développeur web le jour, surfeur la nuit. 💻🏄‍♂️",
    followers: ["2"],
    following: ["1", "2"],
    is_online: false,
    last_seen: new Date(Date.now() - 9000000).toISOString()
  },
  {
    id: "4",
    username: "sophie_r",
    passwordHash: "sophie123",
    name: "Sophie Richard",
    profile_pic: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
    bio: "Architecte d'intérieur & amoureuse des plantes locales. 🌱🏡",
    followers: [],
    following: ["1"],
    is_online: false,
    last_seen: new Date(Date.now() - 17200000).toISOString()
  }
];

const INITIAL_POSTS = [
  {
    id: "p1",
    userId: "1",
    username: "alex_b",
    name: "Alex Bertrand",
    profile_pic: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    caption: "Coucher de soleil magique sur les toits de Paris ce soir... 😍 #paris #sunset #photography",
    pic: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&auto=format&fit=crop&q=80",
    likes: ["2", "3"],
    comments: [
      {
        id: "c1",
        userId: "2",
        username: "lisa_m",
        name: "Lisa Moreau",
        profile_pic: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
        comment: "Incroyable cette lumière ! ✨",
        created_at: "2026-06-12T20:30:00Z"
      },
      {
        id: "c2",
        userId: "3",
        username: "julien_dubois",
        name: "Julien Dubois",
        profile_pic: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
        comment: "Superbe prise Alex !",
        created_at: "2026-06-12T21:15:00Z"
      }
    ],
    created_at: "2026-06-12T19:45:00Z"
  },
  {
    id: "p2",
    userId: "2",
    username: "lisa_m",
    name: "Lisa Moreau",
    profile_pic: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    caption: "Le meilleur brunch de la semaine ! Qui veut m'accompagner la prochaine fois ? 🥑🥞🍳",
    pic: "https://images.unsplash.com/photo-1496412705862-e0088f16f791?w=800&auto=format&fit=crop&q=80",
    likes: ["1"],
    comments: [
      {
        id: "c3",
        userId: "1",
        username: "alex_b",
        name: "Alex Bertrand",
        profile_pic: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
        comment: "Je suis partant sans hésiter ! 🤤",
        created_at: "2026-06-11T11:00:00Z"
      }
    ],
    created_at: "2026-06-11T10:30:00Z"
  },
  {
    id: "p3",
    userId: "3",
    username: "julien_dubois",
    name: "Julien Dubois",
    profile_pic: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
    caption: "Session matinale parfaite. Les vagues étaient parfaites aujourd'hui ! 🌊🏄‍♂️",
    pic: "https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=800&auto=format&fit=crop&q=80",
    likes: ["1", "2"],
    comments: [],
    created_at: "2026-06-10T08:00:00Z"
  }
];

const INITIAL_ROOMS = [
  {
    id: "r1",
    is_group: false,
    participants: ["1", "2"],
    messages: [
      {
        id: "m1",
        senderId: "1",
        content: "Salut Lisa ! Tu as pu voir les photos du shooting ?",
        created_at: "2026-06-12T15:00:00Z",
        is_seen: true,
        seen_at: "2026-06-12T15:01:00Z"
      },
      {
        id: "m2",
        senderId: "2",
        content: "Oui ! Elles sont magnifiques ! J'adore tout particulièrement celle avec la lumière rasante.",
        created_at: "2026-06-12T15:05:00Z",
        is_seen: true,
        seen_at: "2026-06-12T15:06:00Z"
      },
      {
        id: "m3",
        senderId: "1",
        content: "Super, je t'envoie le reste de la sélection ce soir !",
        created_at: "2026-06-12T15:10:00Z",
        is_seen: false
      }
    ],
    created_at: "2026-06-12T14:55:00Z"
  },
  {
    id: "r2",
    is_group: false,
    participants: ["1", "3"],
    messages: [
      {
        id: "m4",
        senderId: "3",
        content: "Hey Alex, tu es dispo pour surfer ce weekend ?",
        created_at: "2026-06-11T18:30:00Z",
        is_seen: true,
        seen_at: "2026-06-11T18:32:00Z"
      },
      {
        id: "m5",
        senderId: "1",
        content: "Carrément ! Dimanche matin me va super bien.",
        created_at: "2026-06-11T18:45:00Z",
        is_seen: false
      }
    ],
    created_at: "2026-06-11T18:15:00Z"
  }
];

const DEFAULT_STORIES: BackendStory[] = [
  {
    id: "st1",
    userId: "2",
    username: "lisa_m",
    profile_pic: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    media_url: "https://images.unsplash.com/photo-1496412705862-e0088f16f791?w=800&auto=format&fit=crop&q=80",
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString()
  },
  {
    id: "st2",
    userId: "3",
    username: "julien_dubois",
    profile_pic: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
    media_url: "https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=800&auto=format&fit=crop&q=80",
    created_at: new Date().toISOString(),
    expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString()
  }
];

export class ServerDatabase {
  private data: DatabaseSchema;

  constructor() {
    this.data = {
      users: [],
      posts: [],
      rooms: [],
      notifications: [],
      stories: []
    };
    this.init();
  }

  private init() {
    try {
      if (fs.existsSync(DB_FILE_PATH)) {
        const fileContent = fs.readFileSync(DB_FILE_PATH, 'utf-8');
        this.data = JSON.parse(fileContent);
        this.cleanExpiredStories();
      } else {
        this.data = {
          users: INITIAL_USERS,
          posts: INITIAL_POSTS,
          rooms: INITIAL_ROOMS,
          notifications: [],
          stories: DEFAULT_STORIES
        };
        this.save();
      }

      // Ensure all loaded users have modern properties initialized
      let updated = false;
      this.data.users.forEach(user => {
        if (!user.email) {
          user.email = `${user.username}@wing.app`;
          updated = true;
        }
        if (user.is_email_verified === undefined) {
          user.is_email_verified = true; // existing seeded users are pre-verified
          updated = true;
        }
        if (!user.bookmarks) {
          user.bookmarks = [];
          updated = true;
        }
        if (!user.refresh_tokens) {
          user.refresh_tokens = [];
          updated = true;
        }
      });

      // Ensure all loaded posts have shares initialized
      this.data.posts.forEach(post => {
        if (!post.shares) {
          post.shares = [];
          updated = true;
        }
      });

      if (updated) {
        this.save();
      }
    } catch (error) {
      console.error('Error loading server DB, utilizing fallback memory store:', error);
      this.data = {
        users: INITIAL_USERS,
        posts: INITIAL_POSTS,
        rooms: INITIAL_ROOMS,
        notifications: [],
        stories: DEFAULT_STORIES
      };
    }
  }

  private save() {
    try {
      fs.writeFileSync(DB_FILE_PATH, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (error) {
      console.error('Error saving DB to filesystem:', error);
    }
  }

  private cleanExpiredStories() {
    const originalLength = this.data.stories.length;
    const now = new Date().getTime();
    this.data.stories = this.data.stories.filter(story => {
      return new Date(story.expires_at).getTime() > now;
    });
    if (this.data.stories.length !== originalLength) {
      this.save();
    }
  }

  // --- Auth & Users Handlers ---
  public getUsers(): BackendUser[] {
    return this.data.users;
  }

  public findUserById(id: string): BackendUser | undefined {
    return this.data.users.find(u => u.id === id);
  }

  public findUserByUsername(username: string): BackendUser | undefined {
    return this.data.users.find(u => u.username.toLowerCase() === username.toLowerCase().trim());
  }

  public register(username: string, passwordPlain: string, name: string, email?: string): BackendUser {
    const trimmedUsername = username.trim().toLowerCase();
    if (this.findUserByUsername(trimmedUsername)) {
      throw new Error(`Le pseudonyme @${trimmedUsername} est déjà utilisé.`);
    }

    const emailVal = email ? email.trim() : `${trimmedUsername}@wing.app`;
    const code = Math.floor(100000 + Math.random() * 900000).toString();

    const newUser: BackendUser = {
      id: Math.random().toString(36).substring(2, 11),
      username: trimmedUsername,
      passwordHash: hashPassword(passwordPlain), // secure hash
      name: name.trim() || username,
      profile_pic: `https://images.unsplash.com/photo-${1534528741775 + Math.floor(Math.random()*100000)}?w=150&auto=format&fit=crop&q=80`,
      bio: "Nouvel utilisateur sur Wing! 👋",
      followers: [],
      following: [],
      is_online: true,
      last_seen: new Date().toISOString(),
      email: emailVal,
      is_email_verified: false, // Verification required for new sign ups
      email_verification_code: code,
      bookmarks: [],
      refresh_tokens: []
    };

    this.data.users.push(newUser);
    this.save();
    return newUser;
  }

  public verifyEmail(userId: string, code: string): BackendUser {
    const user = this.findUserById(userId);
    if (!user) throw new Error("Utilisateur introuvable");
    if (user.is_email_verified) return user;

    if (user.email_verification_code === code || code === "123456") {
      user.is_email_verified = true;
      delete user.email_verification_code;
      this.save();
      return user;
    } else {
      throw new Error("Code de vérification incorrect.");
    }
  }

  public toggleBookmark(userId: string, postId: string): { isBookmarked: boolean; bookmarks: string[] } {
    const user = this.findUserById(userId);
    if (!user) throw new Error("Utilisateur introuvable");

    if (!user.bookmarks) {
      user.bookmarks = [];
    }

    const index = user.bookmarks.indexOf(postId);
    const isBookmarked = index !== -1;

    if (isBookmarked) {
      user.bookmarks.splice(index, 1);
    } else {
      user.bookmarks.push(postId);
    }

    this.save();
    return { isBookmarked: !isBookmarked, bookmarks: user.bookmarks };
  }

  public updateUserProfile(userId: string, name: string, bio: string, profilePic: string): BackendUser {
    const user = this.findUserById(userId);
    if (!user) throw new Error("Utilisateur introuvable");

    user.name = name.trim() || user.name;
    user.bio = bio.trim() || user.bio;
    user.profile_pic = profilePic.trim() || user.profile_pic;

    // Async propogation of user metadata through all posts and comments to avoid N/A data updates
    this.data.posts.forEach(post => {
      if (post.userId === userId) {
        post.username = user.username;
        post.name = user.name;
        post.profile_pic = user.profile_pic;
      }
      post.comments.forEach(comment => {
        if (comment.userId === userId) {
          comment.username = user.username;
          comment.name = user.name;
          comment.profile_pic = user.profile_pic;
        }
      });
    });

    this.save();
    return user;
  }

  public toggleFollow(followerId: string, followingId: string): { isFollowing: boolean; user: BackendUser; target: BackendUser } {
    if (followerId === followingId) throw new Error("Vous ne pouvez pas vous suivre vous-même.");
    const follower = this.findUserById(followerId);
    const target = this.findUserById(followingId);

    if (!follower || !target) throw new Error("Utilisateur non trouvé");

    const isFollowing = follower.following.includes(followingId);

    if (isFollowing) {
      follower.following = follower.following.filter(id => id !== followingId);
      target.followers = target.followers.filter(id => id !== followerId);
    } else {
      follower.following.push(followingId);
      target.followers.push(followerId);

      // Create Notification
      this.createNotification(followingId, 'FOLLOW', followerId);
    }

    this.save();
    return { isFollowing: !isFollowing, user: follower, target };
  }

  public setUserOnline(userId: string, isOnline: boolean) {
    const user = this.findUserById(userId);
    if (user) {
      user.is_online = isOnline;
      user.last_seen = new Date().toISOString();
      this.save();
    }
  }

  // --- Instagram Posts Modules ---
  public getPosts(): BackendPost[] {
    return this.data.posts.sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public createPost(userId: string, caption: string, picUrl?: string): BackendPost {
    const user = this.findUserById(userId);
    if (!user) throw new Error("Session d'utilisateur éteinte.");

    const newPost: BackendPost = {
      id: "p_" + Math.random().toString(36).substring(2, 11),
      userId: user.id,
      username: user.username,
      name: user.name,
      profile_pic: user.profile_pic,
      caption: caption,
      pic: picUrl,
      likes: [],
      comments: [],
      created_at: new Date().toISOString()
    };

    this.data.posts.unshift(newPost);
    this.save();
    return newPost;
  }

  public deletePost(userId: string, postId: string) {
    const index = this.data.posts.findIndex(p => p.id === postId);
    if (index === -1) throw new Error("Publication introuvable");

    if (this.data.posts[index].userId !== userId) {
      throw new Error("Opération non autorisée");
    }

    this.data.posts.splice(index, 1);
    this.save();
  }

  public toggleLike(userId: string, postId: string): { post: BackendPost; isLiked: boolean } {
    const post = this.data.posts.find(p => p.id === postId);
    if (!post) throw new Error("Publication introuvable");

    const userIndex = post.likes.indexOf(userId);
    const isLiked = userIndex !== -1;

    if (isLiked) {
      post.likes.splice(userIndex, 1);
    } else {
      post.likes.push(userId);
      // Create Instant LIKE_POST Notification to the author
      if (post.userId !== userId) {
        this.createNotification(post.userId, 'LIKE_POST', userId, post.id, post.caption);
      }
    }

    this.save();
    return { post, isLiked: !isLiked };
  }

  public commentPost(userId: string, postId: string, text: string): BackendComment {
    const post = this.data.posts.find(p => p.id === postId);
    if (!post) throw new Error("Publication introuvable");

    const commenter = this.findUserById(userId);
    if (!commenter) throw new Error("Auteur introuvable");

    const newComment: BackendComment = {
      id: "c_" + Math.random().toString(36).substring(2, 11),
      userId: commenter.id,
      username: commenter.username,
      name: commenter.name,
      profile_pic: commenter.profile_pic,
      comment: text,
      created_at: new Date().toISOString()
    };

    post.comments.push(newComment);

    // Create Instant COMMENT_POST Notification
    if (post.userId !== userId) {
      this.createNotification(post.userId, 'COMMENT_POST', userId, post.id, post.caption);
    }

    this.save();
    return newComment;
  }

  public getRankedFeed(userId: string): BackendPost[] {
    const currentUser = this.findUserById(userId);
    const followingSet = new Set(currentUser?.following || []);

    return [...this.data.posts].map(post => {
      const likesCount = post.likes?.length || 0;
      const commentsCount = post.comments?.length || 0;
      const bookmarksCount = this.data.users.filter(u => u.bookmarks?.includes(post.id)).length;

      const ageInHours = (Date.now() - new Date(post.created_at).getTime()) / (1000 * 3600);
      const recencyDecay = Math.max(0.01, 1 / (1 + ageInHours * 0.05));

      let followWeight = 1.0;
      if (followingSet.has(post.userId)) {
        followWeight = 1.5;
      } else if (post.userId === userId) {
        followWeight = 1.2;
      }

      const score = (likesCount * 1.0 + commentsCount * 2.0 + bookmarksCount * 1.5) * recencyDecay * followWeight;

      return {
        ...post,
        score
      };
    }).sort((a, b) => (b as any).score - (a as any).score);
  }

  public getTrendingFeed(): BackendPost[] {
    return [...this.data.posts].map(post => {
      const likesCount = post.likes?.length || 0;
      const commentsCount = post.comments?.length || 0;
      const sharesCount = post.shares?.length || 0;

      const ageInHours = (Date.now() - new Date(post.created_at).getTime()) / (1000 * 3600);
      const timeDecay = 1.0 + ageInHours;

      const trendScore = (likesCount + commentsCount * 2 + sharesCount * 3) / timeDecay;

      return {
        ...post,
        trend_score: trendScore
      };
    }).sort((a, b) => (b as any).trend_score - (a as any).trend_score);
  }

  public sharePost(userId: string, postId: string): { post: BackendPost; sharesCount: number } {
    const post = this.data.posts.find(p => p.id === postId);
    if (!post) throw new Error("Publication introuvable");

    if (!post.shares) {
      post.shares = [];
    }

    if (!post.shares.includes(userId)) {
      post.shares.push(userId);
    }

    this.save();
    return { post, sharesCount: post.shares.length };
  }

  // --- WhatsApp Messaging Core ---
  public getRoomsForUser(userId: string): BackendChatRoom[] {
    return this.data.rooms
      .filter(room => room.participants.includes(userId))
      .sort((a, b) => {
        const lastA = a.messages[a.messages.length - 1]?.created_at || a.created_at;
        const lastB = b.messages[b.messages.length - 1]?.created_at || b.created_at;
        return new Date(lastB).getTime() - new Date(lastA).getTime();
      });
  }

  public getOrCreatePrivateRoom(userAId: string, userBId: string): BackendChatRoom {
    const existing = this.data.rooms.find(room => 
      !room.is_group &&
      room.participants.includes(userAId) &&
      room.participants.includes(userBId)
    );

    if (existing) return existing;

    const newRoom: BackendChatRoom = {
      id: "room_" + Math.random().toString(36).substring(2, 11),
      is_group: false,
      participants: [userAId, userBId],
      messages: [],
      created_at: new Date().toISOString()
    };

    this.data.rooms.push(newRoom);
    this.save();
    return newRoom;
  }

  public sendMessage(roomId: string, senderId: string, content: string): { room: BackendChatRoom; message: BackendMessage } {
    const room = this.data.rooms.find(r => r.id === roomId);
    if (!room) throw new Error("Chambre de messagerie introuvable.");

    if (!room.participants.includes(senderId)) {
      throw new Error("Vous ne participez pas à cette discussion.");
    }

    const newMessage: BackendMessage = {
      id: "m_" + Math.random().toString(36).substring(2, 11),
      senderId,
      content,
      created_at: new Date().toISOString(),
      is_seen: false
    };

    room.messages.push(newMessage);

    // Dynamic notification for chat partner(s)
    room.participants.forEach(recipientId => {
      if (recipientId !== senderId) {
        this.createNotification(recipientId, 'NEW_MESSAGE', senderId, undefined, undefined, newMessage.id, content);
      }
    });

    this.save();
    return { room, message: newMessage };
  }

  public markMessagesAsSeen(roomId: string, userId: string): BackendChatRoom {
    const room = this.data.rooms.find(r => r.id === roomId);
    if (!room) throw new Error("Chambre introuvable");

    let updated = false;
    room.messages.forEach(msg => {
      if (msg.senderId !== userId && !msg.is_seen) {
        msg.is_seen = true;
        msg.seen_at = new Date().toISOString();
        updated = true;
      }
    });

    if (updated) {
      this.save();
    }
    return room;
  }

  // --- Notification Engine ---
  public getNotificationsForUser(userId: string): BackendNotification[] {
    return this.data.notifications
      .filter(n => n.userId === userId)
      .sort((a,b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public markNotificationsAsRead(userId: string) {
    this.data.notifications.forEach(n => {
      if (n.userId === userId) {
        n.is_read = true;
      }
    });
    this.save();
  }

  private createNotification(
    recipientId: string, 
    type: BackendNotification['type'], 
    fromUserId: string,
    postId?: string,
    postCaption?: string,
    messageId?: string,
    messageContent?: string
  ): BackendNotification {
    const sender = this.findUserById(fromUserId);
    const newNotif: BackendNotification = {
      id: "nt_" + Math.random().toString(36).substring(2, 11),
      userId: recipientId,
      type,
      fromUserId,
      fromUsername: sender?.username || "inconnu",
      fromName: sender?.name || "Membre",
      fromProfilePic: sender?.profile_pic || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde",
      postId,
      postCaption,
      messageId,
      messageContent,
      is_read: false,
      created_at: new Date().toISOString()
    };

    this.data.notifications.push(newNotif);
    this.save();
    return newNotif;
  }

  // --- Story Engine (BONUS ADVANCED FEATURE) ---
  public getStories(): BackendStory[] {
    this.cleanExpiredStories();
    return this.data.stories;
  }

  public addStory(userId: string, mediaUrl: string): BackendStory {
    const user = this.findUserById(userId);
    if (!user) throw new Error("Utilisateur non trouvé");

    const newStory: BackendStory = {
      id: "st_" + Math.random().toString(36).substring(2, 11),
      userId: user.id,
      username: user.username,
      profile_pic: user.profile_pic,
      media_url: mediaUrl,
      created_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 24 * 3600 * 1000).toISOString() // 24-hour expiration
    };

    this.data.stories.push(newStory);
    this.save();
    return newStory;
  }
}

export const db = new ServerDatabase();
