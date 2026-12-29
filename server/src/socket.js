import { Server } from "socket.io";
import { verifyToken } from "./middleware/auth.js";
import { Chat } from "./models/index.js";
import { runAgent } from "./services/agent.js";

const HOURLY_LIMIT = 40;
const usage = new Map(); // userId -> { count, resetAt }

function allowed(userId) {
  const now = Date.now();
  const u = usage.get(userId);
  if (!u || u.resetAt < now) {
    usage.set(userId, { count: 1, resetAt: now + 3600_000 });
    return true;
  }
  return ++u.count <= HOURLY_LIMIT;
}

export function attachSocket(httpServer) {
  const io = new Server(httpServer, { cors: { origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" } });

  io.use((socket, next) => {
    try {
      socket.userId = verifyToken(socket.handshake.auth?.token);
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    let busy = false;

    socket.on("chat:ask", async ({ chatId, question }) => {
      const q = String(question || "").trim();
      if (!q || busy) return;
      if (!allowed(socket.userId)) {
        return socket.emit("chat:error", { message: "Hourly question limit reached. Try again later." });
      }
      busy = true;
      try {
        let chat = chatId ? await Chat.findOne({ _id: chatId, userId: socket.userId }) : null;
       if (!chat) {
  const title = q
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);

  chat = await Chat.create({
    userId: socket.userId,
    title: title.length === 50 ? title + "..." : title,
    messages: [],
  });
}
        socket.emit("chat:started", { chatId: String(chat._id) });

        const history = chat.messages.slice(-10).map((m) => ({ role: m.role, content: m.content }));
        const { answer, sources } = await runAgent({
          userId: socket.userId,
          history,
          question: q,
          onToken: (token) => socket.emit("chat:token", { token }),
        });

        chat.messages.push({ role: "user", content: q });
        chat.messages.push({ role: "assistant", content: answer, sources });
        await chat.save();
        socket.emit("chat:done", { sources });
      } catch (err) {
        console.error("chat error:", err);
        socket.emit("chat:error", { message: "Something went wrong while answering. Try again." });
      } finally {
        busy = false;
      }
    });
  });

  return io;
}
