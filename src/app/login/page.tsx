"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    if (isLogin) {
      const res = await signIn("credentials", {
        redirect: false,
        username,
        password
      });

      if (res?.error) {
        setError("Неправильний логін або пароль");
      } else {
        router.push("/inventory");
      }
    } else {
      try {
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password })
        });
        
        if (res.ok) {
          // Одразу логінемо після успішної реєстрації
          await signIn("credentials", { redirect: false, username, password });
          router.push("/inventory");
        } else {
          const data = await res.json();
          setError(data.message || "Помилка реєстрації");
        }
      } catch (err) {
        setError("Внутрішня помилка сервера");
      }
    }
    setLoading(false);
  };

  return (
    <div className="glass-panel auth-form">
      <h2 style={{ textAlign: 'center', color: 'var(--primary)', marginBottom: '1rem' }}>
        {isLogin ? "Вхід в систему" : "Реєстрація"}
      </h2>
      
      {error && <div style={{ color: '#ff5555', background: 'rgba(255,0,0,0.1)', padding: '10px', borderRadius: '5px', fontSize: '0.9rem' }}>{error}</div>}

      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', marginBottom: '5px', color: 'var(--text-muted)' }}>Ім'я користувача</label>
          <input 
            type="text" 
            value={username} 
            onChange={e => setUsername(e.target.value)} 
            required 
          />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: '5px', color: 'var(--text-muted)' }}>Пароль</label>
          <input 
            type="password" 
            value={password} 
            onChange={e => setPassword(e.target.value)} 
            required 
          />
        </div>
        <button type="submit" className="btn" disabled={loading} style={{ marginTop: '1rem' }}>
          {loading ? "Зачекайте..." : (isLogin ? "Увійти" : "Зареєструватися")}
        </button>
      </form>

      <p style={{ textAlign: 'center', marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        {isLogin ? "Немає акаунта? " : "Вже маєте акаунт? "}
        <span 
          style={{ color: 'var(--primary)', cursor: 'pointer', textDecoration: 'underline' }} 
          onClick={() => setIsLogin(!isLogin)}
        >
          {isLogin ? "Створити зараз" : "Увійти"}
        </span>
      </p>
    </div>
  );
}
