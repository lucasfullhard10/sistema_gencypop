import React, { useState } from "react";
import { 
  Settings, Users, ShieldAlert, Sparkles, FolderPlus, Palette,
  Plus, Check, Trash2, Globe, HeartHandshake, Eye, BookOpen, Layers,
  Edit2, UserPlus, Mail, Shield, Award, UserCheck, CheckSquare, X, Lock
} from "lucide-react";
import { SystemConfig, User, UserRole } from "../types";

interface SettingsScreenProps {
  config: SystemConfig;
  users: User[];
  onUpdateConfig: (newConfig: Partial<SystemConfig>) => Promise<void>;
  onAddUser?: (newUser: Partial<User>) => Promise<void>;
  onUpdateUser?: (id: string, updatedUser: Partial<User>) => Promise<void>;
  onDeleteUser?: (id: string) => Promise<void>;
}

export default function SettingsScreen({ 
  config, 
  users, 
  onUpdateConfig,
  onAddUser,
  onUpdateUser,
  onDeleteUser
}: SettingsScreenProps) {
  // Global & Theme States
  const [companyName, setCompanyName] = useState(config.companyName || "GencyPop CRM Pro");
  const [themeColor, setThemeColor] = useState(config.themeColor || "indigo");
  const [savingState, setSavingState] = useState(false);

  // Business Classifications States
  const [newNicho, setNewNicho] = useState("");
  const [newServico, setNewServico] = useState("");

  // Collaborator/User Form States
  const [colabName, setColabName] = useState("");
  const [colabEmail, setColabEmail] = useState("");
  const [colabRole, setColabRole] = useState<UserRole>("Comercial");
  const [colabResponsibility, setColabResponsibility] = useState("");
  const [colabPassword, setColabPassword] = useState("");
  
  // Edit mode state for Collaborators
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [colabToDelete, setColabToDelete] = useState<{ id: string; name: string } | null>(null);

  const THEMES = [
    { id: "indigo", label: "Índigo Real", class: "bg-indigo-600" },
    { id: "blue", label: "Azul Oceano", class: "bg-blue-600" },
    { id: "emerald", label: "Verde Esmeralda", class: "bg-emerald-600" },
    { id: "purple", label: "Roxo Cósmico", class: "bg-purple-600" },
    { id: "rose", label: "Rosa Vibrante", class: "bg-rose-600" }
  ];

  // System Niches Actions
  const handleAddNicho = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNicho.trim()) return;

    if (config.nichos.includes(newNicho.trim())) {
      alert("Nicho econômico já cadastrado.");
      return;
    }

    const updatedNichos = [...config.nichos, newNicho.trim()];
    try {
      await onUpdateConfig({ nichos: updatedNichos });
      setNewNicho("");
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteNicho = async (nichoToDelete: string) => {
    if (config.nichos.length <= 1) {
      alert("O sistema necessita de ao menos 1 nicho ativo.");
      return;
    }
    const updatedNichos = config.nichos.filter(n => n !== nichoToDelete);
    try {
      await onUpdateConfig({ nichos: updatedNichos });
    } catch (err) {
      console.error(err);
    }
  };

  // System Services Actions
  const handleAddServico = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newServico.trim()) return;

    if (config.servicos.includes(newServico.trim())) {
      alert("Serviço já cadastrado.");
      return;
    }

    const updatedServicos = [...config.servicos, newServico.trim()];
    try {
      await onUpdateConfig({ servicos: updatedServicos });
      setNewServico("");
    } catch (err) {
      console.error(err);
    }
  };

  const handleDeleteServico = async (svcToDelete: string) => {
    if (config.servicos.length <= 1) {
      alert("O sistema necessita de ao menos 1 categoria de serviço.");
      return;
    }
    const updatedServicos = config.servicos.filter(s => s !== svcToDelete);
    try {
      await onUpdateConfig({ servicos: updatedServicos });
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveGlobal = async () => {
    setSavingState(true);
    try {
      await onUpdateConfig({ companyName, themeColor });
      alert("Ajustes gerais gravados no ecossistema com sucesso!");
    } catch (err) {
      console.error(err);
    } finally {
      setSavingState(false);
    }
  };

  // Collaborators/Users Actions
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!colabName.trim() || !colabEmail.trim()) {
      alert("Por favor, preencha o Nome e o E-mail do colaborador.");
      return;
    }

    const avatarSeed = Math.floor(Math.random() * 50) + 1;
    const placeholderAvatar = `https://images.unsplash.com/photo-${1500000000000 + avatarSeed * 1000}?w=150&auto=format&fit=crop`;

    const collaboratorData: Partial<User> = {
      name: colabName.trim(),
      email: colabEmail.trim().toLowerCase(),
      role: colabRole,
      responsibility: colabResponsibility.trim() || "Trabalho Geral",
      username: colabName.trim().toLowerCase().replace(/[^a-zA-Z0-9]/g, ""),
      avatarUrl: placeholderAvatar,
      password: colabPassword.trim() || undefined
    };

    try {
      if (editingUserId) {
        if (onUpdateUser) {
          await onUpdateUser(editingUserId, collaboratorData);
          alert("Colaborador atualizado com sucesso!");
        }
      } else {
        if (onAddUser) {
          await onAddUser(collaboratorData);
          alert(`Colaborador cadastrado com sucesso! Já pode realizar login usando as credenciais e senha configurada.`);
        }
      }
      resetCollaboratorForm();
    } catch (err) {
      console.error("Erro ao gerenciar colaborador:", err);
    }
  };

  const startEditCollaborator = (user: User) => {
    setEditingUserId(user.id);
    setColabName(user.name);
    setColabEmail(user.email);
    setColabRole(user.role);
    setColabResponsibility(user.responsibility || "");
    setColabPassword(user.password || "");
  };

  const handleDeleteCollaborator = (userId: string, name: string) => {
    setColabToDelete({ id: userId, name });
  };

  const handleExecuteDeleteColab = async () => {
    if (!colabToDelete) return;
    try {
      if (onDeleteUser) {
        await onDeleteUser(colabToDelete.id);
        alert("Colaborador removido.");
      }
      setColabToDelete(null);
    } catch (err) {
      console.error(err);
    }
  };

  const resetCollaboratorForm = () => {
    setEditingUserId(null);
    setColabName("");
    setColabEmail("");
    setColabRole("Comercial");
    setColabResponsibility("");
    setColabPassword("");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 page-transition">
      
      {/* 1. Global & Visual Identity Configuration Settings */}
      <div className="bg-[#f8fafc] dark:bg-slate-800 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm flex flex-col justify-between">
        <div className="space-y-5">
          <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-700/60">
            <Globe className="h-5 w-5 text-indigo-500" />
            <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Identidade Gency</span>
          </div>

          <div>
            <label className="block text-xxs font-black text-slate-500 dark:text-slate-450 uppercase tracking-widest">Nome fantasia do CRM</label>
            <input
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="mt-1.5 w-full p-2.5 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xxs font-black text-slate-500 dark:text-slate-450 uppercase tracking-widest mb-2.5">Paleta de Cores Sistema</label>
            <div className="space-y-1.5">
              {THEMES.map(theme => (
                <button
                  key={theme.id}
                  onClick={() => setThemeColor(theme.id)}
                  className={`w-full flex items-center justify-between p-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors ${
                    themeColor === theme.id 
                      ? "bg-slate-100 dark:bg-slate-950 border-indigo-500 text-slate-900 dark:text-white" 
                      : "border-slate-300/60 dark:border-slate-700 hover:bg-slate-100/50 dark:hover:bg-slate-900/60 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <span className={`inline-block w-4 h-4 rounded-full ${theme.class}`} />
                    {theme.label}
                  </span>
                  {themeColor === theme.id && <Check className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="pt-4 mt-6 border-t border-slate-200 dark:border-slate-700/60">
          <button
            onClick={handleSaveGlobal}
            disabled={savingState}
            className="w-full py-2.5 bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-extrabold text-xs rounded-xl active:scale-98 transition-all shadow-xs cursor-pointer"
          >
            {savingState ? "Gravando em disco..." : "Aplicar Ajustes Globais"}
          </button>
        </div>
      </div>

      {/* 2. Economic Niches & Custom Classifications Controls */}
      <div className="bg-[#f8fafc] dark:bg-slate-800 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm space-y-5">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-700/60">
          <Layers className="h-5 w-5 text-indigo-500" />
          <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Classificações do Ecossistema</span>
        </div>

        {/* Dynamic Service Categories List & Add */}
        <div className="space-y-3">
          <label className="block text-xxs font-black text-slate-500 dark:text-slate-450 uppercase tracking-widest">Categorias de Serviços</label>
          <form onSubmit={handleAddServico} className="flex gap-1.5">
            <input
              type="text"
              required
              placeholder="Ex: Gestão de Tráfego"
              value={newServico}
              onChange={(e) => setNewServico(e.target.value)}
              className="flex-1 p-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
            <button type="submit" className="p-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-colors shadow-xs cursor-pointer">
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="space-y-1.5 max-h-[17vh] overflow-y-auto pr-1">
            {config.servicos.map(svc => (
              <div key={svc} className="flex items-center justify-between p-2 bg-slate-100/50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{svc}</span>
                <button 
                  onClick={() => handleDeleteServico(svc)}
                  className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 text-rose-500 rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Dynamic Niches Economic List & Add */}
        <div className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-700/60">
          <label className="block text-xxs font-black text-slate-500 dark:text-slate-450 uppercase tracking-widest">Nichos de Clientes</label>
          <form onSubmit={handleAddNicho} className="flex gap-1.5">
            <input
              type="text"
              required
              placeholder="Ex: Clínicas Estéticas"
              value={newNicho}
              onChange={(e) => setNewNicho(e.target.value)}
              className="flex-1 p-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100 focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
            />
            <button type="submit" className="p-2.5 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-500 transition-colors shadow-xs cursor-pointer">
              <Plus className="h-4 w-4" />
            </button>
          </form>

          <div className="space-y-1.5 max-h-[17vh] overflow-y-auto pr-1">
            {config.nichos.map(nicho => (
              <div key={nicho} className="flex items-center justify-between p-2 bg-slate-100/50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 rounded-xl text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">{nicho}</span>
                <button 
                  onClick={() => handleDeleteNicho(nicho)}
                  className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 text-rose-500 rounded-md transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 3. Colaboradores / Team Members Registration & List */}
      <div className="bg-[#f8fafc] dark:bg-slate-800 p-6 rounded-2xl border border-slate-200/80 dark:border-slate-700/60 shadow-sm space-y-5 lg:col-span-1">
        <div className="flex items-center gap-2 pb-3 border-b border-slate-200 dark:border-slate-700/60">
          <Users className="h-5 w-5 text-indigo-500" />
          <span className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-wider">Cadastro de Colaboradores</span>
        </div>

        {/* Advanced Interactive Adding/Editing User Form */}
        <form onSubmit={handleFormSubmit} className="p-4 bg-slate-100 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-[11px] font-black uppercase text-indigo-600 dark:text-indigo-400 tracking-wider">
              {editingUserId ? "Editar Colaborador" : "Adicionar Colaborador"}
            </h4>
            {editingUserId && (
              <button 
                type="button" 
                onClick={resetCollaboratorForm} 
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 gap-2.5">
            <div>
              <label className="block text-[10px] font-bold text-slate-450 dark:text-slate-400">Nome Completo</label>
              <input
                type="text"
                required
                placeholder="Ex: Marcos Tráfego"
                value={colabName}
                onChange={(e) => setColabName(e.target.value)}
                className="mt-1 w-full p-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 dark:text-slate-400">E-mail Profissional</label>
              <input
                type="email"
                required
                placeholder="marcos@gency.com"
                value={colabEmail}
                onChange={(e) => setColabEmail(e.target.value)}
                className="mt-1 w-full p-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-bold text-slate-450 dark:text-slate-400">Nível / Acesso</label>
                <select
                  value={colabRole}
                  onChange={(e) => setColabRole(e.target.value as UserRole)}
                  className="mt-1 w-full p-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100"
                >
                  <option value="Admin">Admin</option>
                  <option value="Comercial">Comercial</option>
                  <option value="Projeto">Projeto</option>
                  <option value="Financeiro">Financeiro</option>
                </select>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-450 dark:text-slate-400">Tarefa / Responsabilidade</label>
                <input
                  type="text"
                  placeholder="Ex: Cuidar do Tráfego"
                  value={colabResponsibility}
                  onChange={(e) => setColabResponsibility(e.target.value)}
                  className="mt-1 w-full p-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-450 dark:text-slate-400">Senha de Acesso Individual</label>
              <input
                type="text"
                placeholder="Ex: minhaSenhaSegura123 (Em branco = gencypop2026)"
                value={colabPassword}
                onChange={(e) => setColabPassword(e.target.value)}
                className="mt-1 w-full p-2 bg-slate-100 dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl text-xs font-semibold text-slate-900 dark:text-slate-100"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full mt-2 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-extrabold text-xs rounded-xl transition-all cursor-pointer shadow-xs"
          >
            {editingUserId ? "Salvar Alterações" : "Cadastrar Colaborador"}
          </button>
        </form>

        {/* Interactive Collaborators List */}
        <div className="space-y-2.5 pt-1">
          <span className="block text-xxs font-black text-slate-500 dark:text-slate-450 uppercase tracking-widest">Colaboradores no Negócio</span>
          
          <div className="space-y-2 max-h-[25vh] overflow-y-auto pr-1">
            {users.map(u => (
              <div 
                key={u.id} 
                className="p-3 bg-slate-100/60 dark:bg-slate-900/40 border border-slate-200/80 dark:border-slate-850 rounded-2xl flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img 
                    src={u.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120"} 
                    alt={u.name} 
                    className="w-9 h-9 rounded-full object-cover border border-slate-200 dark:border-slate-700/50 shrink-0" 
                  />
                  <div className="font-sans text-xs min-w-0">
                    <h5 className="font-extrabold text-slate-900 dark:text-white truncate flex items-center gap-1.5 leading-snug">
                      {u.name}
                      <span className="p-0.5 px-1.5 rounded-md font-black text-[8px] uppercase bg-indigo-100 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-400 tracking-wider">
                        {u.role}
                      </span>
                    </h5>
                    <p className="text-[10px] text-slate-450 dark:text-slate-400 truncate mt-0.5">{u.email}</p>
                    
                    {u.password ? (
                      <span className="text-[8px] bg-emerald-950/40 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded font-bold inline-flex items-center gap-1 mt-1">
                        <Lock className="h-2.5 w-2.5" /> Senha ativa
                      </span>
                    ) : (
                      <span className="text-[8px] bg-slate-900/60 text-slate-400 border border-slate-700/40 px-1.5 py-0.5 rounded font-medium inline-flex items-center gap-1 mt-1">
                        <Lock className="h-2.5 w-2.5" /> Senha padrão
                      </span>
                    )}

                    {/* Specialized responsibilities badge */}
                    <p className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-455 mt-1 flex items-center gap-1">
                      <Award className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{u.responsibility || "Trabalho Geral"}</span>
                    </p>
                  </div>
                </div>

                <div className="flex gap-1 shrink-0">
                  <button 
                    onClick={() => startEditCollaborator(u)}
                    className="p-1.5 text-slate-500 hover:text-indigo-600 dark:text-slate-450 dark:hover:text-indigo-400 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    title="Editar informações"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                  <button 
                    onClick={() => handleDeleteCollaborator(u.id, u.name)}
                    className="p-1.5 text-slate-500 hover:text-rose-500 dark:text-slate-450 dark:hover:text-rose-405 hover:bg-slate-200/60 dark:hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                    title="Excluir Colaborador"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Collaborator Delete Confirmation Modal */}
      {colabToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-rose-500">
              <ShieldAlert className="h-6 w-6 shrink-0" />
              <h3 className="text-sm font-black uppercase tracking-wider">Remover Colaborador</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deseja mesmo remover o colaborador <strong className="font-bold text-white">{colabToDelete.name}</strong> do ecossistema Gency? Isso revogará todos os seus acessos de forma definitiva.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleExecuteDeleteColab}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-500 active:scale-98 transition-all rounded-lg text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                REMOVER
              </button>
              <button
                type="button"
                onClick={() => setColabToDelete(null)}
                className="flex-1 py-2.5 px-4 bg-slate-800 hover:bg-slate-700 active:scale-98 transition-all rounded-lg text-slate-300 font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                CANCELAR
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
