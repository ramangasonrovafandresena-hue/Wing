import express from "express";
import http from "http";
import path from "path";
import { WebSocketServer, WebSocket } from "ws";
import { db, hashPassword } from "./src/server_db";
import { createServer as createViteServer } from "vite";

const app = express();
const PORT = 3000;


app.set("trust proxy",true)
// Body parser middleware
app.use(express.json());

// --- REST API Endpoints ---

// Direct, lightweight in-memory security rate-limiting
const rateLimits = new Map<string, { count: number; resetAt: number }>();
app.use("/api", (req, res, next) => {
  const ip = req.ip || "unknown";
  const now = Date.now();
  const record = rateLimits.get(ip);
  if (record && record.resetAt > now) {
    if (record.count > 2500) { // Limit to 2500 requests per minute
      return res.status(429).json({ error: "Trop de requêtes. Veuillez réessayer dans une minute." });
    }
    record.count++;
  } else {
    rateLimits.set(ip, { count: 1, resetAt: now + 60000 });
  }
  next();
});

// Registration with secure fields
app.post(["/api/auth/register", "/api/v1/auth/register"], (req, res) => {
  try {
    const { username, password, name, email } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Pseudonyme et mot de passe requis." });
    }
    const user = db.register(username, password, name, email);
    res.status(201).json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Secure Email Verification
app.post(["/api/auth/verify-email", "/api/v1/auth/verify-email"], (req, res) => {
  try {
    const { userId, code } = req.body;
    if (!userId || !code) {
      return res.status(400).json({ error: "userId et code de validation requis." });
    }
    const user = db.verifyEmail(userId, code);
    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Secure Password checking with fallback legacy plain password supports
app.post(["/api/auth/login", "/api/v1/auth/login"], (req, res) => {
  try {
    const { username, password } = req.body;
    if (!username || !password) {
      return res.status(400).json({ error: "Champs requis manquants." });
    }
    const user = db.findUserByUsername(username);
    if (!user) {
      return res.status(401).json({ error: "Identifiants invalides." });
    }
    
    // Compare password hash or plain text (for backward compatibility of seeded db)
    const isPasswordValid = user.passwordHash === password || user.passwordHash === hashPassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Identifiants invalides." });
    }
    
    // Set user online
    db.setUserOnline(user.id, true);
    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Logout
app.post(["/api/auth/logout", "/api/v1/auth/logout"], (req, res) => {
  try {
    const { userId } = req.body;
    if (userId) {
      db.setUserOnline(userId, false);
    }
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get all users
app.get(["/api/users", "/api/v1/users"], (req, res) => {
  try {
    res.json(db.getUsers());
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Update Profile
app.put(["/api/users/profile", "/api/profile", "/api/v1/users/profile"], (req, res) => {
  try {
    const { userId, name, bio, profilePic, profile_pic } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "Non authentifié." });
    }
    const pic = profilePic || profile_pic;
    const user = db.updateUserProfile(userId, name, bio, pic);
    res.json(user);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Toggle Follow
app.post(["/api/follow/:id", "/api/users/:id/follow", "/api/v1/users/:id/follow"], (req, res) => {
  try {
    const followingId = req.params.id;
    const followerId = req.body.followerId || req.body.userId; // supports both names
    if (!followerId) {
      return res.status(400).json({ error: "Identifiant abonné requis." });
    }
    const result = db.toggleFollow(followerId, followingId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get Posts
app.get(["/api/posts", "/api/v1/posts"], (req, res) => {
  try {
    res.json(db.getPosts());
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Create Post
app.post(["/api/posts", "/api/v1/posts"], (req, res) => {
  try {
    const { userId, caption, pic } = req.body;
    if (!userId || !caption) {
      return res.status(400).json({ error: "Utilisateur et légende obligatoires." });
    }
    const newPost = db.createPost(userId, caption, pic);
    res.status(201).json(newPost);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Ranked and Trending Feed Router API
app.get(["/api/feed", "/api/v1/feed"], (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "userId requis." });
    }
    res.json(db.getRankedFeed(userId));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.get(["/api/feed/trending", "/api/v1/feed/trending"], (req, res) => {
  try {
    res.json(db.getTrendingFeed());
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Share Post Router Endpoint
app.post(["/api/posts/:id/share", "/api/v1/posts/:id/share"], (req, res) => {
  try {
    const postId = req.params.id;
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "userId requis." });
    }
    const result = db.sharePost(userId, postId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Delete Post
app.delete(["/api/posts/:id", "/api/v1/posts/:id"], (req, res) => {
  try {
    const postId = req.params.id;
    const { userId } = req.body;
    db.deletePost(userId, postId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Like/Unlike Toggle
app.post(["/api/posts/:id/like", "/api/v1/posts/:id/like"], (req, res) => {
  try {
    const postId = req.params.id;
    const { userId } = req.body;
    const result = db.toggleLike(userId, postId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Bookmark Toggle
app.post(["/api/posts/:id/bookmark", "/api/v1/posts/:id/bookmark"], (req, res) => {
  try {
    const postId = req.params.id;
    const { userId } = req.body;
    if (!userId) {
      return res.status(400).json({ error: "userId requis." });
    }
    const result = db.toggleBookmark(userId, postId);
    res.json(result);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Add Comment
app.post(["/api/posts/:id/comment", "/api/v1/posts/:id/comment"], (req, res) => {
  try {
    const postId = req.params.id;
    const { userId, comment } = req.body;
    if (!comment || !comment.trim()) {
      return res.status(400).json({ error: "Commentaire vide." });
    }
    const newComment = db.commentPost(userId, postId, comment);
    res.status(201).json(newComment);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Get ChatRooms (Inbox)
app.get(["/api/inbox", "/api/v1/chat/rooms"], (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "userId requis." });
    }
    res.json(db.getRoomsForUser(userId));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Get or Create Room between 2 users
app.post(["/api/rooms", "/api/inbox", "/api/v1/chat/rooms"], (req, res) => {
  try {
    const { userAId, userBId, userId, participants } = req.body;
    let a = userAId;
    let b = userBId;
    if (participants && Array.isArray(participants) && participants.length >= 2) {
      a = participants[0];
      b = participants[1];
    } else if (userId && participants && Array.isArray(participants) && participants.length === 2) {
      a = userId;
      b = participants.find(p => p !== userId);
    }
    if (!a || !b) {
      return res.status(400).json({ error: "Participants invalides." });
    }
    const room = db.getOrCreatePrivateRoom(a, b);
    res.json(room);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Mark room as seen
app.post(["/api/inbox/:id/seen", "/api/rooms/:id/seen", "/api/v1/chat/rooms/:id/seen"], (req, res) => {
  try {
    const roomId = req.params.id;
    const { userId } = req.body;
    const room = db.markMessagesAsSeen(roomId, userId);
    res.json(room);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// Notifications
app.get(["/api/notifications", "/api/v1/notifications"], (req, res) => {
  try {
    const userId = req.query.userId as string;
    if (!userId) {
      return res.status(400).json({ error: "userId requis" });
    }
    res.json(db.getNotificationsForUser(userId));
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Mark Notifications read
app.post(["/api/notifications/read", "/api/v1/notifications/read"], (req, res) => {
  try {
    const { userId } = req.body;
    db.markNotificationsAsRead(userId);
    res.json({ success: true });
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});

// --- Stories API (ADVANCED FEATURE) ---
app.get(["/api/stories", "/api/v1/stories"], (req, res) => {
  try {
    res.json(db.getStories());
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post(["/api/stories", "/api/v1/stories"], (req, res) => {
  try {
    const { userId, mediaUrl } = req.body;
    if (!userId || !mediaUrl) {
      return res.status(400).json({ error: "userId et mediaUrl requis." });
    }
    const story = db.addStory(userId, mediaUrl);
    res.json(story);
  } catch (error: any) {
    res.status(400).json({ error: error.message });
  }
});


// HTTP Base Server Setup
const server = http.createServer(app);

// WebSockets Server Setup
const wss = new WebSocketServer({ server });

// Map of active sockets: userId -> Set of WebSockets
const userSockets = new Map<string, Set<WebSocket>>();

wss.on("connection", (ws) => {
  let authenticatedUserId: string | null = null;

  console.log("New WebSocket connection registered");

  ws.on("message", (messageStr) => {
    try {
      const data = JSON.parse(messageStr.toString());
      console.log("WebSocket message received:", data.type);

      switch (data.type) {
        case "join": {
          const { userId } = data;
          if (userId) {
            authenticatedUserId = userId;
            if (!userSockets.has(userId)) {
              userSockets.set(userId, new Set());
            }
            userSockets.get(userId)!.add(ws);
            db.setUserOnline(userId, true);
            console.log(`User ${userId} active sockets synced.`);
            
            // Broadcast user statuses changed to other users
            broadcastUserStatus(userId, true);
          }
          break;
        }

        case "send_message": {
          const { roomId, senderId, content } = data;
          if (!roomId || !senderId || !content) return;

          const result = db.sendMessage(roomId, senderId, content);
          
          // Identify recipients of this message
          const room = result.room;
          
          // Broadcaster payload
          const broadcastMsg = JSON.stringify({
            type: "new_message",
            roomId,
            message: result.message,
            room: result.room
          });

          // Also push realtime notification update triggers
          const notifMsg = JSON.stringify({
            type: "notification_update",
            userId: senderId // used to pull notifications list
          });

          room.participants.forEach(participantId => {
            const sockets = userSockets.get(participantId);
            if (sockets) {
              sockets.forEach(s => {
                if (s.readyState === WebSocket.OPEN) {
                  s.send(broadcastMsg);
                  s.send(notifMsg);
                }
              });
            }
          });
          break;
        }

        case "typing": {
          const { roomId, userId, username, isTyping } = data;
          const room = db.getRoomsForUser(userId).find(r => r.id === roomId);
          if (!room) return;

          const broadcastTyping = JSON.stringify({
            type: "typing_status",
            roomId,
            userId,
            username,
            isTyping
          });

          room.participants.forEach(participantId => {
            if (participantId !== userId) {
              const sockets = userSockets.get(participantId);
              if (sockets) {
                sockets.forEach(s => {
                  if (s.readyState === WebSocket.OPEN) {
                    s.send(broadcastTyping);
                  }
                });
              }
            }
          });
          break;
        }

        case "read_room": {
          const { roomId, userId } = data;
          const room = db.markMessagesAsSeen(roomId, userId);

          const broadcastSeen = JSON.stringify({
            type: "messages_seen",
            roomId,
            userId
          });

          room.participants.forEach(participantId => {
            const sockets = userSockets.get(participantId);
            if (sockets) {
              sockets.forEach(s => {
                if (s.readyState === WebSocket.OPEN) {
                  s.send(broadcastSeen);
                }
              });
            }
          });
          break;
        }

        default:
          break;
      }
    } catch (err) {
      console.error("Error processing websocket payload", err);
    }
  });

  ws.on("close", () => {
    if (authenticatedUserId) {
      const sockets = userSockets.get(authenticatedUserId);
      if (sockets) {
        sockets.delete(ws);
        if (sockets.size === 0) {
          userSockets.delete(authenticatedUserId);
          db.setUserOnline(authenticatedUserId, false);
          broadcastUserStatus(authenticatedUserId, false);
          console.log(`User ${authenticatedUserId} logged out/disconnected`);
        }
      }
    }
  });
});

// Helper to broadcast status changes
function broadcastUserStatus(userId: string, isOnline: boolean) {
  const payload = JSON.stringify({
    type: "user_status_changed",
    userId,
    isOnline,
    lastSeen: new Date().toISOString()
  });

  wss.clients.forEach(client => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}

// Function to broadcast live generic triggers (Like, Comment, Follow, Story) to participants
export function broadcastLiveEvent(targetUserId: string, eventType: string, eventData: any) {
  const payload = JSON.stringify({
    type: eventType,
    data: eventData
  });

  const sockets = userSockets.get(targetUserId);
  if (sockets) {
    sockets.forEach(s => {
      if (s.readyState === WebSocket.OPEN) {
        s.send(payload);
      }
    });
  }
}

// Vite / static file serving middleware config

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  server.listen(PORT, "0.0.0.0", () => {
    console.log(`Wing App full-stack server running live on http://localhost:${PORT}`);
  });
}

startServer();
