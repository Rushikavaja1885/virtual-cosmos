import { useEffect, useRef, useState } from "react";
import { socket } from "./socket";
import * as PIXI from "pixi.js";

function App() {
  const canvasRef = useRef(null);
  const appRef = useRef(null);

  const [users, setUsers] = useState({});
  const [pos, setPos] = useState({ x: 200, y: 200 });
  const [nearby, setNearby] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");

  // --- Messages ---
  useEffect(() => {
    const handler = (msg) => setMessages((prev) => [...prev, msg]);
    socket.on("message", handler);
    return () => socket.off("message", handler);
  }, []);

  // --- Users ---
  useEffect(() => {
    const handler = (data) => setUsers(data);
    socket.on("updateUsers", handler);
    return () => socket.off("updateUsers", handler);
  }, []);

  // --- Movement ---
  useEffect(() => {
    const handleKey = (e) => {
      let { x, y } = pos;
      if (e.key === "w") y -= 5;
      if (e.key === "s") y += 5;
      if (e.key === "a") x -= 5;
      if (e.key === "d") x += 5;
      const newPos = { x, y };
      setPos(newPos);
      socket.emit("move", newPos);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [pos]);

  // --- Nearby detection ---
  useEffect(() => {
    let found = null;
    for (let id in users) {
      if (id === socket.id) continue;
      const other = users[id];
      const distance = Math.sqrt((pos.x - other.x) ** 2 + (pos.y - other.y) ** 2);
      if (distance < 100) {
        found = id;
        break;
      }
    }
    setNearby(found);
  }, [users, pos]);

  // --- Join/Leave chat ---
  useEffect(() => {
    if (nearby) socket.emit("joinRoom", nearby);
    else socket.emit("leaveRoom");
  }, [nearby]);

  // --- PixiJS setup (v8 safe) ---
  useEffect(() => {
    if (!canvasRef.current) return;

    // Create app instance
    const app = new PIXI.Application();

    // Initialize with options (async in v8)
    (async () => {
      await app.init({
        width: 800,
        height: 600,
        backgroundColor: 0x1099bb,
      });

      // Append canvas safely (Pixi v8 uses .canvas)
      canvasRef.current.appendChild(app.canvas);

      // Store reference
      appRef.current = app;
    })().catch((err) => {
      console.error("Pixi init failed:", err);
    });

    // Cleanup on unmount
    return () => {
      if (appRef.current) {
        appRef.current.destroy(true, { children: true });
        appRef.current = null;
      }
    };
  }, []);




  // --- Draw users ---
  useEffect(() => {
    const app = appRef.current;
    if (!app) return;

    app.stage.removeChildren();

    Object.values(users).forEach((user) => {
      const circle = new PIXI.Graphics();
      circle.beginFill(0xff0000);
      circle.drawCircle(user.x, user.y, 10);
      circle.endFill();
      app.stage.addChild(circle);
    });
  }, [users]);

  const sendMessage = () => {
    if (!input.trim()) return;
    socket.emit("message", { roomId: nearby, msg: input });
    setInput("");
  };

  return (
    <div>
      <h3>Nearby: {nearby || "None"}</h3>
      <div ref={canvasRef}></div>

      {nearby && (
        <div
          style={{
            position: "absolute",
            right: 20,
            top: 20,
            background: "white",
            padding: "10px",
            width: "220px",
            border: "1px solid #ccc",
            borderRadius: "5px",
          }}
        >
          <h4>Chat</h4>
          <div
            style={{
              height: "100px",
              overflowY: "scroll",
              border: "1px solid #eee",
              padding: "5px",
              marginBottom: "5px",
            }}
          >
            {messages.map((m, i) => (
              <div key={i}>{m}</div>
            ))}
          </div>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type message"
            style={{ width: "100%", marginBottom: "5px" }}
          />
          <button onClick={sendMessage} style={{ width: "100%" }}>
            Send
          </button>
        </div>
      )}
    </div>
  );
}

export default App;