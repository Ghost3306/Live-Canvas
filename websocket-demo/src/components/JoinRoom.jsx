import { useState } from "react";
import "./JoinRoom.css";

function JoinRoom({ onJoin }) {
  const [input, setInput] = useState("");

  const handleJoin = () => {
    if (input.trim().length !== 5) {
      alert("Room code must be exactly 5 characters!");
      return;
    }
    onJoin(input.toUpperCase());
  };

  return (
    <div className="join-room-card">
      <h3 className="join-room-title">Join Room</h3>
      <div className="join-room-controls">
        <input
          type="text"
          maxLength={5}
          placeholder="Enter 5-char code"
          value={input}
          onChange={(e) => setInput(e.target.value.toUpperCase())}
          className="join-room-input"
        />
        <button onClick={handleJoin} className="join-room-btn">
          Join
        </button>
      </div>
    </div>
  );
}

export default JoinRoom;