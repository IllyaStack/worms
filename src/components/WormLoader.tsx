"use client";

export default function WormLoader({ text = "Завантаження даних..." }: { text?: string }) {
  return (
    <div className="worm-loader-container">
      <div className="worm-spinner">🐛</div>
      <p style={{ margin: 0, fontSize: "1rem", color: "var(--primary)" }}>{text}</p>
    </div>
  );
}
