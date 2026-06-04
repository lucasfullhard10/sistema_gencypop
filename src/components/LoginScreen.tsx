import React, { useState } from "react";
import { LogIn, ShieldAlert, Sparkles, AlertCircle, Info, Lock } from "lucide-react";
import { User } from "../types";

interface LoginScreenProps {
  onLoginSuccess: (token: string, user: User) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // High-fidelity SVG recreation of the GencyPop spiral logo
  const GencyPopLogo = ({ className = "h-16 w-16" }: { className?: string }) => (
    <div className={`relative flex items-center justify-center ${className}`}>
      <svg viewBox="0 0 100 100" className="w-full h-full animate-pulse-slow">
        <defs>
          <linearGradient id="blueG" x1="0%" y1="100%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0ea5e9" />
            <stop offset="100%" stopColor="#0284c7" />
          </linearGradient>
          <linearGradient id="redG" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="100%" stopColor="#dc2626" />
          </linearGradient>
          <linearGradient id="orangeG" x1="100%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f97316" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
          <linearGradient id="greenG" x1="100%" y1="100%" x2="0%" y2="0%">
            <stop offset="0%" stopColor="#84cc16" />
            <stop offset="100%" stopColor="#4d7c0f" />
          </linearGradient>
        </defs>
        
        {/* Outer Circular Flow styled like the custom image */}
        {/* Red slice (top left) */}
        <path d="M 50 15 A 35 35 0 0 0 15 50 c 5 -12 15 -20 35 -35 z" fill="url(#redG)" />
        {/* Yellow/Orange slice (top right) */}
        <path d="M 50 15 A 35 35 0 0 1 85 50 c -12 -5 -20 -15 -35 -35 z" fill="url(#orangeG)" />
        {/* Green slice (right to bottom) */}
        <path d="M 85 50 A 35 35 0 0 1 50 85 c 5 -12 15 -20 35 -35 z" fill="url(#greenG)" />
        {/* Blue slice (bottom to left) */}
        <path d="M 50 85 A 35 35 0 0 1 15 50 c -5 12 -15 20 -35 35 z" fill="url(#blueG)" />

        {/* Center core swirl */}
        <circle cx="50" cy="50" r="16" fill="#1e293b" />
        <path d="M 50 34 c 10 5 10 20 0 32 c -12 -8 -5 -25 0 -32" fill="url(#blueG)" opacity="0.8" />
      </svg>
    </div>
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError("Por favor, preencha todos os campos.");
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });

      const data = await response.json();
      if (response.ok && data.success) {
        onLoginSuccess(data.token, data.user);
      } else {
        setError(data.message || "Erro desconhecido.");
      }
    } catch (err) {
      setError("Não foi possível conectar com o servidor. Verifique a sua conexão.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 flex flex-col justify-center py-12 sm:px-6 lg:px-8 text-slate-100 relative overflow-hidden">
      {/* Visual background decorations */}
      <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_30%_30%,#1e1b4b_0%,transparent_60%)] -z-10" />
      <div className="absolute bottom-0 right-0 w-full h-full bg-[radial-gradient(circle_at_80%_80%,#0f172a_0%,transparent_60%)] -z-10" />
      
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="flex justify-center mb-4">
          <GencyPopLogo className="h-20 w-20 transform hover:scale-105 transition-transform" />
        </div>
        <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
          GENCYPOP <span className="bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent">CRM PRO</span>
        </h2>
        <p className="mt-2 text-sm text-slate-400 max-w-xs mx-auto">
          Gerenciamento empresarial inteligente, vendas aceleradas e controle estratégico completo para consultores.
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-slate-800/95 border border-slate-700/80 rounded-2xl py-8 px-6 sm:px-10 shadow-2xl backdrop-blur-md">
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-900/40 border border-red-500/50 flex items-start gap-2.5 text-xs text-red-200">
              <AlertCircle className="h-4 w-4 text-red-400 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="username" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                Usuário ou E-mail
              </label>
              <div className="mt-1 relative">
                <input
                  id="username"
                  name="username"
                  type="text"
                  required
                  placeholder="admin@gencypop.com"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-950/60 border border-slate-700 rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="password" className="block text-xs font-semibold text-slate-300 uppercase tracking-wider">
                  Senha
                </label>
                <button
                  type="button"
                  onClick={() => setError("Entre em contato com o administrador master para obter ou redefinir as credenciais de sua conta.")}
                  className="text-xs text-indigo-400 hover:underline"
                >
                  Esqueceu a senha?
                </button>
              </div>
              <div className="mt-1 relative">
                <input
                  id="password"
                  name="password"
                  type="password"
                  required
                  placeholder="••••••••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-950/60 border border-slate-700 rounded-lg text-white placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 transition-colors"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full flex justify-center items-center gap-2 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold shadow-md active:scale-98 transition-all disabled:opacity-55"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="h-4 w-4" /> Entrar no CRM
                </>
              )}
            </button>
          </form>

          {/* Portal seguro brand footer */}
          <div className="mt-8 pt-4 border-t border-slate-900 text-center text-[10px] text-slate-500 flex items-center justify-center gap-1.5 font-sans">
            <span className="flex items-center gap-1 text-slate-500 uppercase tracking-widest font-bold">
              🔒 PORTAL SEGURO GENCYPOP ENTERPRISE
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
