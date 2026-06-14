import { User, Post, ChatRoom } from './types';

export const INITIAL_USERS: User[] = [
  {
    id: "1",
    username: "alex_b",
    name: "Alex Bertrand",
    profile_pic: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    bio: "Photographe freelance & passionné de voyage. Basé à Paris. 📷✨",
    followers: ["2", "3"],
    following: ["2"]
  },
  {
    id: "2",
    username: "lisa_m",
    name: "Lisa Moreau",
    profile_pic: "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80",
    bio: "Créatrice de contenu digital | Exploratrice culinaire 🍕✈️",
    followers: ["1"],
    following: ["1", "3"]
  },
  {
    id: "3",
    username: "julien_dubois",
    name: "Julien Dubois",
    profile_pic: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?w=150&auto=format&fit=crop&q=80",
    bio: "Développeur web le jour, surfeur la nuit. 💻🏄‍♂️",
    followers: ["2"],
    following: ["1", "2"]
  },
  {
    id: "4",
    username: "sophie_r",
    name: "Sophie Richard",
    profile_pic: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=150&auto=format&fit=crop&q=80",
    bio: "Architecte d'intérieur & amoureuse des plantes locales. 🌱🏡",
    followers: [],
    following: ["1"]
  }
];

export const INITIAL_POSTS: Post[] = [
  {
    id: "p1",
    profile: INITIAL_USERS[0],
    caption: "Coucher de soleil magique sur les toits de Paris ce soir... 😍 #paris #sunset #photography",
    pic: "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&auto=format&fit=crop&q=80",
    likes: ["2", "3"],
    comments: [
      {
        id: "c1",
        user: INITIAL_USERS[1],
        comment: "Incroyable cette lumière ! ✨",
        created_at: "2026-06-12T20:30:00Z"
      },
      {
        id: "c2",
        user: INITIAL_USERS[2],
        comment: "Superbe prise Alex !",
        created_at: "2026-06-12T21:15:00Z"
      }
    ],
    created_at: "2026-06-12T19:45:00Z"
  },
  {
    id: "p2",
    profile: INITIAL_USERS[1],
    caption: "Le meilleur brunch de la semaine ! Qui veut m'accompagner la prochaine fois ? 🥑🥞🍳",
    pic: "https://images.unsplash.com/photo-1496412705862-e0088f16f791?w=800&auto=format&fit=crop&q=80",
    likes: ["1"],
    comments: [
      {
        id: "c3",
        user: INITIAL_USERS[0],
        comment: "Je suis partant sans hésiter ! 🤤",
        created_at: "2026-06-11T11:00:00Z"
      }
    ],
    created_at: "2026-06-11T10:30:00Z"
  },
  {
    id: "p3",
    profile: INITIAL_USERS[2],
    caption: "Session matinale parfaite. Les vagues étaient parfaites aujourd'hui ! 🌊🏄‍♂️",
    pic: "https://images.unsplash.com/photo-1502680390469-be75c86b636f?w=800&auto=format&fit=crop&q=80",
    likes: ["1", "2"],
    comments: [],
    created_at: "2026-06-10T08:00:00Z"
  }
];

export const INITIAL_ROOMS: ChatRoom[] = [
  {
    id: "r1",
    participants: [INITIAL_USERS[0], INITIAL_USERS[1]],
    messages: [
      {
        id: "m1",
        sender: INITIAL_USERS[0],
        content: "Salut Lisa ! Tu as pu voir les photos du shooting ?",
        created_at: "2026-06-12T15:00:00Z"
      },
      {
        id: "m2",
        sender: INITIAL_USERS[1],
        content: "Oui ! Elles sont magnifiques ! J'adore tout particulièrement celle avec la lumière rasante.",
        created_at: "2026-06-12T15:05:00Z"
      },
      {
        id: "m3",
        sender: INITIAL_USERS[0],
        content: "Super, je t'envoie le reste de la sélection ce soir !",
        created_at: "2026-06-12T15:10:00Z"
      }
    ]
  },
  {
    id: "r2",
    participants: [INITIAL_USERS[0], INITIAL_USERS[2]],
    messages: [
      {
        id: "m4",
        sender: INITIAL_USERS[2],
        content: "Hey Alex, tu es dispo pour surfer ce weekend ?",
        created_at: "2026-06-11T18:30:00Z"
      },
      {
        id: "m5",
        sender: INITIAL_USERS[0],
        content: "Carrément ! Dimanche matin me va super bien.",
        created_at: "2026-06-11T18:45:00Z"
      }
    ]
  }
];
