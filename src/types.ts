export interface User {
  id: string;
  username: string;
  name: string;
  profile_pic: string;
  bio: string;
  followers: string[]; // list of user ids following this user
  following: string[]; // list of user ids this user is following
  is_online?: boolean;
  last_seen?: string;
}

export interface Comment {
  id: string;
  user: User;
  comment: string;
  created_at: string;
}

export interface Post {
  id: string;
  profile: User;
  caption: string;
  pic?: string;
  likes: string[]; // list of user ids who liked
  comments: Comment[];
  created_at: string;
  shares?: string[]; // list of user ids who shared this post
}

export interface Message {
  id: string;
  sender: User;
  content: string;
  created_at: string;
  is_seen?: boolean;
  seen_at?: string;
}

export interface ChatRoom {
  id: string;
  is_group?: boolean;
  participants: User[];
  messages: Message[];
  created_at?: string;
}

export interface Notification {
  id: string;
  userId: string;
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

export interface Story {
  id: string;
  userId: string;
  username: string;
  profile_pic: string;
  media_url: string;
  created_at: string;
  expires_at: string;
}
