
import { useState, useEffect } from "react";
import { NavLink, Navigate, Route, Routes } from "react-router-dom";
import { api, getToken, setToken } from "./api.js";
import Login from "./pages/Login.jsx";
import Chat from "./pages/Chat.jsx";
import Library from "./pages/Library.jsx";
import Quiz from "./pages/Quiz.jsx";
import Progress from "./pages/Progress.jsx";

const links = [
  ["/", "Ask"],
  ["/library", "Library"],
  ["/quiz", "Quiz"],
  ["/progress", "Progress"],
];

export default function App() {
  const [authed, setAuthed] = useState(!!getToken());
  const [user, setUser] = useState(null);
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    if (!authed) return;

    let active = true;

    api.get("/auth/me")
      .then(({ data }) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      });

    return () => {
      active = false;
    };
  }, [authed]);

  const logout = () => {
    setToken(null);
    setUser(null);
    setShowProfile(false);
    setAuthed(false);
  };

  if (!authed) return <Login onAuth={() => setAuthed(true)} />;

  const initial = user?.name?.trim()?.charAt(0)?.toUpperCase() || "?";

  return (
    <div className="min-h-screen md:flex">
      <nav className="border-b border-line bg-sheet md:w-52 md:shrink-0 md:border-b-0 md:border-r md:min-h-screen p-4 flex md:flex-col gap-1 items-center md:items-stretch">
        <div className="font-serif text-xl font-semibold mr-4 md:mr-0 md:mb-6">
          PrepPilot
        </div>

        {links.map(([to, label]) => (
          <NavLink
            key={to}
            to={to}
            end={to === "/"}
            className={({ isActive }) =>
              `px-3 py-2 text-sm ${
                isActive
                  ? "bg-ink text-sheet font-medium"
                  : "text-slate hover:bg-paper"
              }`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>

      <main className="flex-1 min-w-0">
        <header className="h-16 border-b border-line bg-sheet flex items-center justify-end px-6 relative z-40">
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowProfile(!showProfile)}
              className="w-10 h-10 rounded-full bg-blue-600 text-white font-semibold text-lg flex items-center justify-center hover:opacity-90"
              title="Google Account"
              aria-label="Open profile menu"
            >
              {initial}
            </button>

            {showProfile && (
              <div className="absolute top-12 right-0 w-72 bg-sheet border border-line shadow-lg rounded-xl p-4">
                <div className="flex flex-col items-center text-center">
                  <div className="w-14 h-14 rounded-full bg-blue-600 text-white text-2xl font-semibold flex items-center justify-center mb-3">
                    {initial}
                  </div>

                  <p className="text-sm font-semibold">
                    {user?.name || "Loading account..."}
                  </p>

                  <p className="text-xs text-slate mt-1 break-all">
                    {user?.email || "Loading email..."}
                  </p>
                </div>

                <div className="border-t border-line my-4" />

                <button
                  onClick={logout}
                  className="w-full border border-line rounded-full py-2 text-sm hover:bg-paper"
                >
                  Sign out
                </button>
              </div>
            )}
          </div>
        </header>

        <Routes>
          <Route path="/" element={<Chat />} />
          <Route path="/library" element={<Library />} />
          <Route path="/quiz" element={<Quiz />} />
          <Route path="/progress" element={<Progress />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </main>
    </div>
  );
}
