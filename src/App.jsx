import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);

  return (
    <div style={{
      fontFamily: "sans-serif",
      background: "#0f0f0f",
      minHeight: "100vh",
      color: "#e2e8f0",
      display: "flex",
      flexDirection: "column",
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
    }}>
      <h1 style={{ fontSize: 28, margin: 0 }}>React Browser Extension</h1>
      <p style={{ color: "#6a6a8a", margin: 0 }}>Edit src/App.jsx to build your extension UI.</p>
      <button
        onClick={() => setCount((c) => c + 1)}
        style={{
          padding: "8px 20px",
          background: "#10b981",
          color: "#000",
          border: "none",
          borderRadius: 4,
          cursor: "pointer",
          fontWeight: 600,
        }}
      >
        count: {count}
      </button>
    </div>
  );
}
