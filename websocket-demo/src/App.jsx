import { useState } from "react";
import Auth from "./components/Auth";
import CreateRoom from "./components/CreateRoom";
import JoinRoom from "./components/JoinRoom";
import Canvas from "./components/Canvas";
import "./App.css";

function App() {
  const [user, setUser] = useState(() => localStorage.getItem("canvas_user") || "");
  const [roomCode, setRoomCode] = useState("");
  const [mode, setMode] = useState("");

  const handleAuthSuccess = (username) => {
    localStorage.setItem("canvas_user", username);
    setUser(username);
  };

  const handleLogout = () => {
    localStorage.removeItem("canvas_user");
    setUser("");
    setMode("");
    setRoomCode("");
  };

  const handleCreate = (code) => {
    setRoomCode(code);
    setMode("show");
  };

  const handleJoin = (code) => {
    setRoomCode(code);
    setMode("show");
  };

  const handleBack = () => {
    setMode("");
    setRoomCode("");
  };

  return (
    <div className="app-shell">
      <header className="app-header">
        {user && mode !== "" && (
          <button onClick={handleBack} className="app-back-btn">
            ← Back
          </button>
        )}
        <span className="app-header-title">Live Canvas</span>
        {user && (
          <button onClick={handleLogout} className="app-logout-btn">
            Logout ({user})
          </button>
        )}
      </header>

      <div className={`app-stage ${user && mode === "" ? "app-landing-card" : "app-stage-fluid"}`}>
        {!user ? (
          <Auth onAuthSuccess={handleAuthSuccess} />
        ) : (
          <>
            {mode === "" && (
              <div className="app-action-group">
                <button
                  onClick={() => setMode("create")}
                  className="app-btn app-btn-create"
                >
                  Create Room
                </button>
                <button
                  onClick={() => setMode("join")}
                  className="app-btn app-btn-join"
                >
                  Join Room
                </button>
              </div>
            )}

            {mode === "create" && <CreateRoom onCreate={handleCreate} />}
            {mode === "join" && <JoinRoom onJoin={handleJoin} />}
            {mode === "show" && <Canvas code={roomCode} />}
          </>
        )}
      </div>
    </div>
  );
}

export default App;