
import { useEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import { api, connectSocket } from "../api.js";

/** Turn [1] into a clickable highlighter chip. */
const linkCitations = (text) =>
  text.replace(/\[(\d+)\](?!\()/g, "[$1](#src-$1)");



function Answer({ text, sources = [] }) {
  const [open, setOpen] = useState(null);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState("");

  const active = sources.find((s) => Number(s.n) === open);

  const openPdf = async (source) => {
    if (!source?.docId) {
      setError("Document ID is missing. Please upload the PDF again.");
      return;
    }

    try {
      setOpening(true);
      setError("");

      const response = await api.get(
        `/docs/${source.docId}/file`,
        { responseType: "blob" }
      );

      const blob = new Blob([response.data], {
        type: response.headers["content-type"] || "application/pdf",
      });

      const url = URL.createObjectURL(blob);
      const pdfUrl = `${url}#page=${source.page || 1}`;

      window.open(pdfUrl, "_blank", "noopener,noreferrer");

      // Keep the object URL alive while the PDF tab loads.
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      console.error("PDF opening error:", err);
      setError("Couldn't open the original document.");
    } finally {
      setOpening(false);
    }
  };

  return (
    <div>
      <div className="answer">
        <ReactMarkdown
          components={{
            a: ({ href, children }) =>
              href?.startsWith("#src-") ? (
                <button
                  type="button"
                  onClick={() => {
                    const n = Number(href.slice(5));
                    setOpen((prev) => (prev === n ? null : n));
                    setError("");
                  }}
                  className="inline-flex items-center justify-center mx-1 px-2 py-0.5 rounded-md bg-indigo-100 text-indigo-700 font-semibold text-xs hover:bg-indigo-200 border border-indigo-200 cursor-pointer"
                >
                  {children}
                </button>
              ) : (
                <a href={href} className="underline">
                  {children}
                </a>
              ),
          }}
        >
          {linkCitations(text)}
        </ReactMarkdown>
      </div>

      {active && (
        <blockquote className="mt-3 rounded-lg border border-indigo-200 border-l-4 border-l-indigo-500 bg-indigo-50 p-4 text-sm max-w-[68ch]">
          <div className="font-semibold text-indigo-800 mb-2">
            {active.title}
            {active.page ? ` — Page ${active.page}` : ""}
          </div>

          <p className="text-slate-700 whitespace-pre-wrap">
            {active.text}
          </p>

          <button
            type="button"
            onClick={() => openPdf(active)}
            disabled={opening}
            className="mt-3 rounded-md bg-indigo-600 px-3 py-2 text-white text-xs font-semibold hover:bg-indigo-700 disabled:opacity-50"
          >
            {opening ? "Opening PDF..." : "Open original PDF"}
          </button>

          {error && (
            <p className="mt-2 text-red-600 text-xs">{error}</p>
          )}
        </blockquote>
      )}
    </div>
  );
}

export default function Chat() {
  const [chats, setChats] = useState([]);
  const [chatId, setChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState(false);
  const [error, setError] = useState("");

  // Chat management states
  const [searchChat, setSearchChat] = useState("");
  const [editingChatId, setEditingChatId] = useState(null);
  const [editTitle, setEditTitle] = useState("");

  const socketRef = useRef(null);
  const bottomRef = useRef(null);
  const chatIdRef = useRef(null);

  chatIdRef.current = chatId;

  const loadChats = () =>
    api.get("/chats").then((r) => setChats(r.data.chats));

  useEffect(() => {
    loadChats();

    const socket = connectSocket();
    socketRef.current = socket;

    socket.on("chat:started", ({ chatId }) => {
      setChatId(chatId);
    });

    socket.on("chat:token", ({ token }) =>
      setMessages((m) => {
        const last = m[m.length - 1];
        if (!last) return m;

        return [
          ...m.slice(0, -1),
          { ...last, content: last.content + token },
        ];
      })
    );

    socket.on("chat:done", ({ sources }) => {
      setMessages((m) => {
        const last = m[m.length - 1];
        if (!last) return m;

        return [
          ...m.slice(0, -1),
          { ...last, sources },
        ];
      });

      setStreaming(false);
      loadChats();
    });

    socket.on("chat:error", ({ message }) => {
      setError(message);
      setStreaming(false);
    });

    socket.on("connect_error", () => {
      setError("Can't reach the server. Check that it is running.");
    });

    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Open an existing chat
  const openChat = async (id) => {
    try {
      const { data } = await api.get(`/chats/${id}`);

      setChatId(id);
      setMessages(data.chat.messages);
      setError("");
      setEditingChatId(null);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to open chat.");
    }
  };

  // Start a new chat
  const newChat = () => {
    setChatId(null);
    setMessages([]);
    setInput("");
    setError("");
    setEditingChatId(null);
  };

  // Rename a chat
  const renameChat = async (id) => {
    const title = editTitle.trim();

    if (!title) {
      setError("Chat title cannot be empty.");
      return;
    }

    try {
      const { data } = await api.patch(`/chats/${id}`, { title });

      setChats((prev) =>
        prev.map((c) => (c._id === id ? data.chat : c))
      );

      setEditingChatId(null);
      setEditTitle("");
      setError("");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to rename chat.");
    }
  };

  // Delete a chat
  const deleteChat = async (id) => {
    if (!window.confirm("Are you sure you want to delete this chat?")) {
      return;
    }

    if (chatId === id && streaming) {
      setError("Please wait until the current answer finishes.");
      return;
    }

    try {
      await api.delete(`/chats/${id}`);

      setChats((prev) => prev.filter((c) => c._id !== id));

      if (chatId === id) {
        setChatId(null);
        setMessages([]);
        setError("");
      }

      if (editingChatId === id) {
        setEditingChatId(null);
        setEditTitle("");
      }
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete chat.");
    }
  };

  // Search chats
  const filteredChats = chats.filter((c) =>
    (c.title || "Untitled chat")
      .toLowerCase()
      .includes(searchChat.toLowerCase())
  );

  // Send message
  const send = (e) => {
    e.preventDefault();

    const q = input.trim();

    if (!q || streaming) return;

    setError("");
    setInput("");
    setStreaming(true);

    setMessages((m) => [
      ...m,
      { role: "user", content: q },
      { role: "assistant", content: "", sources: [] },
    ]);

    socketRef.current.emit("chat:ask", {
      chatId: chatIdRef.current,
      question: q,
    });
  };

  return (
    <div className="h-screen flex">

      {/* Chat sidebar */}
      <aside className="hidden lg:block w-60 border-r border-line bg-sheet overflow-y-auto shrink-0">

        <button
          onClick={newChat}
          className="m-3 w-[calc(100%-1.5rem)] bg-ink text-sheet py-2 text-sm font-medium"
        >
          + New chat
        </button>

        {/* Search chats */}
        <div className="px-3 mb-3">
          <input
            type="text"
            value={searchChat}
            onChange={(e) => setSearchChat(e.target.value)}
            placeholder="Search chats..."
            className="w-full border border-line bg-paper px-3 py-2 text-sm"
          />
        </div>

        {/* Chat history */}
        <ul>
          {filteredChats.map((c) => (
            <li
              key={c._id}
              className={`flex items-center gap-1 px-2 ${
                c._id === chatId
                  ? "bg-paper font-medium"
                  : "hover:bg-paper"
              }`}
            >
              {editingChatId === c._id ? (
                <form
                  className="flex-1 flex gap-1 py-2 min-w-0"
                  onSubmit={(e) => {
                    e.preventDefault();
                    renameChat(c._id);
                  }}
                >
                  <input
                    autoFocus
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    maxLength={100}
                    className="min-w-0 w-full border border-line px-2 py-1 text-sm bg-sheet"
                  />

                  <button
                    type="submit"
                    title="Save"
                    className="px-1 text-green-600"
                  >
                    ✓
                  </button>

                  <button
                    type="button"
                    title="Cancel"
                    onClick={() => {
                      setEditingChatId(null);
                      setEditTitle("");
                    }}
                    className="px-1 text-slate"
                  >
                    ✕
                  </button>
                </form>
              ) : (
                <>
                  <button
                    onClick={() => openChat(c._id)}
                    className="flex-1 min-w-0 text-left px-2 py-3 text-sm truncate"
                    title={c.title}
                  >
                    {c.title || "Untitled chat"}
                  </button>

                  <button
                    onClick={() => {
                      setEditingChatId(c._id);
                      setEditTitle(c.title || "");
                    }}
                    className="px-2 text-slate hover:text-ink"
                    title="Rename chat"
                    aria-label="Rename chat"
                  >
                    ✎
                  </button>

                  <button
                    onClick={() => deleteChat(c._id)}
                    disabled={c._id === chatId && streaming}
                    className="px-2 text-slate hover:text-red-600 disabled:opacity-40"
                    title="Delete chat"
                    aria-label="Delete chat"
                  >
                    🗑
                  </button>
                </>
              )}
            </li>
          ))}

          {filteredChats.length === 0 && (
            <li className="px-4 py-3 text-xs text-slate">
              No chats found.
            </li>
          )}
        </ul>
      </aside>

      {/* Main chat area */}
      <section className="flex-1 flex flex-col min-w-0">

        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {messages.length === 0 && (
            <div className="max-w-xl text-slate">
              <p className="font-serif text-xl text-ink">
                What are you studying?
              </p>

              <p className="text-sm mt-2">
                Ask about something in your notes, or paste a problem you're
                stuck on and ask for a hint.
              </p>
            </div>
          )}

          {messages.map((m, i) =>
            m.role === "user" ? (
              <div
                key={i}
                className="max-w-[68ch] bg-ink text-sheet px-4 py-2 text-sm ml-auto"
              >
                {m.content}
              </div>
            ) : (
              <Answer
                key={i}
                text={
                  m.content ||
                  (streaming && i === messages.length - 1 ? "…" : "")
                }
                sources={m.sources}
              />
            )
          )}

          <div ref={bottomRef} />
        </div>

        {error && (
          <p role="alert" className="px-6 pb-2 text-sm text-bad">
            {error}
          </p>
        )}

        <form
          onSubmit={send}
          className="border-t border-line bg-sheet p-4 flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about your notes"
            className="flex-1 border border-line px-3 py-2 text-sm bg-paper"
            aria-label="Your question"
          />

          <button
            disabled={streaming || !input.trim()}
            className="bg-ink text-sheet px-5 text-sm font-medium disabled:opacity-60"
          >
            {streaming ? "Answering…" : "Ask"}
          </button>
        </form>
      </section>
    </div>
  );
}
