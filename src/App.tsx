import React, { useState, useEffect } from "react";
import { 
  Users, Target, Briefcase, DollarSign, Calendar, BarChart3, Settings, 
  LogOut, Sun, Moon, Bell, Menu, X, Info, User, ChevronRight, AlertCircle, Sparkles, CheckCircle
} from "lucide-react";

// Imports from our highly modularized frontend components
import LoginScreen from "./components/LoginScreen";
import DashboardScreen from "./components/DashboardScreen";
import ClientsScreen from "./components/ClientsScreen";
import KanbanScreen from "./components/KanbanScreen";
import ProjectsScreen from "./components/ProjectsScreen";
import FinanceScreen from "./components/FinanceScreen";
import FollowUpScreen from "./components/FollowUpScreen";
import ReportsScreen from "./components/ReportsScreen";
import SettingsScreen from "./components/SettingsScreen";

import { 
  Client, Project, FinancialRecord, FollowUpSchedule, 
  SystemNotification, SystemConfig, User as UserType, CRMStatus 
} from "./types";

type SidebarTab = 'dashboard' | 'clients' | 'kanban' | 'projects' | 'finance' | 'followup' | 'reports' | 'settings';

export default function App() {
  const [token, setToken] = useState<string | null>(localStorage.getItem("gencypop_token"));
  const [currentUser, setCurrentUser] = useState<UserType | null>(null);
  
  // UI Preferences
  const [darkMode, setDarkMode] = useState<boolean>(localStorage.getItem("gency_dark") === null ? true : localStorage.getItem("gency_dark") === "true");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SidebarTab>('dashboard');

  // Loaded database state
  const [clients, setClients] = useState<Client[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [financial, setFinancial] = useState<FinancialRecord[]>([]);
  const [followups, setFollowups] = useState<FollowUpSchedule[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [users, setUsers] = useState<UserType[]>([]);
  const [config, setConfig] = useState<SystemConfig>({
    companyName: "GencyPop CRM Pro",
    themeColor: "indigo",
    nichos: [],
    servicos: [],
    responsáveis: []
  });

  const [loading, setLoading] = useState(true);

  // Global Toast Notification System
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info'; id: number } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ message, type, id });
    setTimeout(() => {
      setToast(current => current?.id === id ? null : current);
    }, 4000);
  };

  // Authentication validation on boot
  useEffect(() => {
    const validateSession = async () => {
      const storedToken = localStorage.getItem("gencypop_token");
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await fetch("/api/auth/session", {
          headers: { "Authorization": `Bearer ${storedToken}` }
        });
        if (response.ok) {
          const data = await response.json();
          if (data.success) {
            setCurrentUser(data.user);
            setToken(storedToken);
          } else {
            handleLogout();
          }
        } else {
          handleLogout();
        }
      } catch (err) {
        console.error("Session verification failed: ", err);
      } finally {
        setLoading(false);
      }
    };

    validateSession();
  }, []);

  // Sync state data on valid session load or active refresh
  const refreshAllData = async () => {
    if (!token) return;

    try {
      const headers = { "Authorization": `Bearer ${token}` };

      const [resClients, resProjects, resFinancial, resFollowups, resNotifs, resConfig, resUsers] = await Promise.all([
        fetch("/api/clients", { headers }),
        fetch("/api/projects", { headers }),
        fetch("/api/financial", { headers }),
        fetch("/api/followups", { headers }),
        fetch("/api/notifications", { headers }),
        fetch("/api/config", { headers }),
        fetch("/api/users", { headers })
      ]);

      if (resClients.ok) setClients(await resClients.json());
      if (resProjects.ok) setProjects(await resProjects.json());
      if (resFinancial.ok) setFinancial(await resFinancial.json());
      if (resFollowups.ok) setFollowups(await resFollowups.json());
      if (resNotifs.ok) setNotifications(await resNotifs.json());
      if (resConfig.ok) setConfig(await resConfig.json());
      if (resUsers.ok) setUsers(await resUsers.json());

    } catch (err) {
      console.error("Error loaded database entities:", err);
    }
  };

  useEffect(() => {
    if (token) {
      refreshAllData();
    }
  }, [token]);

  // Handle late-binding background synchronization from Firestore without blocking initial boot/login
  useEffect(() => {
    const handleDbUpdate = () => {
      if (token) {
        console.log("[GencyPop React] Local/Firestore database was updated. Refreshing application state.");
        refreshAllData();
      }
    };
    window.addEventListener("gency-db-updated", handleDbUpdate);
    return () => {
      window.removeEventListener("gency-db-updated", handleDbUpdate);
    };
  }, [token]);

  const handleLoginSuccess = (newToken: string, user: UserType) => {
    localStorage.setItem("gencypop_token", newToken);
    setToken(newToken);
    setCurrentUser(user);
    setActiveTab('dashboard');
  };

  const handleLogout = async () => {
    if (token) {
      await fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Authorization": `Bearer ${token}` }
      });
    }
    localStorage.removeItem("gencypop_token");
    setToken(null);
    setCurrentUser(null);
  };

  const handleToggleDarkMode = () => {
    const nextDark = !darkMode;
    setDarkMode(nextDark);
    localStorage.setItem("gency_dark", nextDark ? "true" : "false");
  };

  // Full-Stack backend API helpers to mutate records and atomic save to db.json disc
  const handleAddClient = async (cData: Partial<Client>) => {
    const res = await fetch("/api/clients", {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(cData)
    });
    if (res.ok) {
      const added = await res.json();
      setClients(prev => [added, ...prev.filter(c => c.id !== added.id)]);
      showToast("Cliente cadastrado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao cadastrar cliente.", "error");
    }
  };

  const handleUpdateClient = async (id: string, cData: Partial<Client>) => {
    setClients(prev => prev.map(c => c.id === id ? { ...c, ...cData } : c));
    const res = await fetch(`/api/clients/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(cData)
    });
    if (res.ok) {
      showToast("Cliente atualizado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao atualizar cliente.", "error");
      await refreshAllData();
    }
  };

  const handleUpdateClientStatus = async (id: string, newStatus: CRMStatus) => {
    const client = clients.find(c => c.id === id);
    if (!client) return;

    setClients(prev => prev.map(c => c.id === id ? { ...c, status: newStatus } : c));
    showToast(`Status alterado para '${newStatus}' com sucesso!`, "success");

    const comment = `Estágio comercial alterado de '${client.status}' para '${newStatus}'.`;
    await handleUpdateClient(id, { status: newStatus });
    
    await fetch(`/api/clients/${id}/interactions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify({
        type: "Proposta",
        content: comment,
        author: currentUser?.name || "Kanban Automatic"
      })
    });

    await refreshAllData();
  };

  const handleDeleteClient = async (id: string) => {
    // Immediate optimistic state update: remove client from local state immediately!
    setClients(prev => prev.filter(c => c.id !== id));
    
    const res = await fetch(`/api/clients/${id}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      showToast("Ok! Cliente excluído com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao excluir cliente.", "error");
      await refreshAllData();
    }
  };

  const handleAddProject = async (pData: Partial<Project>) => {
    const res = await fetch("/api/projects", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(pData)
    });
    if (res.ok) {
      const added = await res.json();
      setProjects(prev => [added, ...prev.filter(p => p.id !== added.id)]);
      showToast("Projeto criado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao criar projeto.", "error");
    }
  };

  const handleUpdateProject = async (id: string, pData: Partial<Project>) => {
    setProjects(prev => prev.map(p => p.id === id ? { ...p, ...pData } : p));
    const res = await fetch(`/api/projects/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(pData)
    });
    if (res.ok) {
      showToast("Projeto atualizado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao atualizar projeto.", "error");
      await refreshAllData();
    }
  };

  const handleDeleteProject = async (id: string) => {
    setProjects(prev => prev.filter(p => p.id !== id));
    const res = await fetch(`/api/projects/${id}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      showToast("Projeto excluído com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao excluir projeto.", "error");
      await refreshAllData();
    }
  };

  const handleAddFinancial = async (fData: Partial<FinancialRecord>) => {
    const res = await fetch("/api/financial", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(fData)
    });
    if (res.ok) {
      const added = await res.json();
      setFinancial(prev => [added, ...prev.filter(f => f.id !== added.id)]);
      showToast("Lançamento financeiro registrado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao registrar lançamento.", "error");
    }
  };

  const handleUpdateFinancial = async (id: string, fData: Partial<FinancialRecord>) => {
    setFinancial(prev => prev.map(f => f.id === id ? { ...f, ...fData } : f));
    const res = await fetch(`/api/financial/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(fData)
    });
    if (res.ok) {
      showToast("Registro financeiro atualizado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao atualizar lançamento.", "error");
      await refreshAllData();
    }
  };

  const handleDeleteFinancial = async (id: string) => {
    setFinancial(prev => prev.filter(f => f.id !== id));
    const res = await fetch(`/api/financial/${id}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      showToast("Lançamento financeiro excluído com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao excluir lançamento.", "error");
      await refreshAllData();
    }
  };

  const handleAddFollowup = async (fUp: Partial<FollowUpSchedule>) => {
    const res = await fetch("/api/followups", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(fUp)
    });
    if (res.ok) {
      const added = await res.json();
      setFollowups(prev => [added, ...prev.filter(f => f.id !== added.id)]);
      showToast("Follow-up agendado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao agendar follow-up.", "error");
    }
  };

  const handleUpdateFollowup = async (id: string, fUp: Partial<FollowUpSchedule>) => {
    setFollowups(prev => prev.map(f => f.id === id ? { ...f, ...fUp } : f));
    const res = await fetch(`/api/followups/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(fUp)
    });
    if (res.ok) {
      showToast("Follow-up atualizado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao atualizar follow-up.", "error");
      await refreshAllData();
    }
  };

  const handleDeleteFollowup = async (id: string) => {
    setFollowups(prev => prev.filter(f => f.id !== id));
    const res = await fetch(`/api/followups/${id}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      showToast("Follow-up removido com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao remover follow-up.", "error");
      await refreshAllData();
    }
  };

  const handleClearNotif = async (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, lida: true } : n));
    const res = await fetch(`/api/notifications/${id}/read`, {
      method: "PUT",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) await refreshAllData();
  };

  const handleClearAllNotifs = async () => {
    setNotifications(prev => prev.map(n => ({ ...n, lida: true })));
    const res = await fetch("/api/notifications/clear-all", {
      method: "POST",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) await refreshAllData();
  };

  const handleUpdateConfig = async (newConfig: Partial<SystemConfig>) => {
    const res = await fetch("/api/config", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(newConfig)
    });
    if (res.ok) {
      setConfig(await res.json());
      showToast("Configurações salvas com sucesso!", "success");
    } else {
      showToast("Erro ao salvar configurações.", "error");
    }
  };

  const handleAddUser = async (uData: Partial<UserType>) => {
    const res = await fetch("/api/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(uData)
    });
    if (res.ok) {
      const added = await res.json();
      setUsers(prev => [...prev.filter(u => u.id !== added.id), added]);
      showToast("Usuário cadastrado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao cadastrar usuário.", "error");
    }
  };

  const handleUpdateUser = async (id: string, uData: Partial<UserType>) => {
    setUsers(prev => prev.map(u => u.id === id ? { ...u, ...uData } : u));
    const res = await fetch(`/api/users/${id}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
      },
      body: JSON.stringify(uData)
    });
    if (res.ok) {
      showToast("Usuário atualizado com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao atualizar usuário.", "error");
      await refreshAllData();
    }
  };

  const handleDeleteUser = async (id: string) => {
    setUsers(prev => prev.filter(u => u.id !== id));
    const res = await fetch(`/api/users/${id}`, {
      method: "DELETE",
      headers: { "Authorization": `Bearer ${token}` }
    });
    if (res.ok) {
      showToast("Usuário excluído com sucesso!", "success");
      await refreshAllData();
    } else {
      showToast("Erro ao excluir usuário.", "error");
      await refreshAllData();
    }
  };

  // Determine active highlights theme based on company configurations
  const getThemeColorClass = () => {
    switch (config.themeColor) {
      case "indigo": return "indigo";
      case "blue": return "blue";
      case "emerald": return "emerald";
      case "purple": return "purple";
      case "rose": return "rose";
      default: return "indigo";
    }
  };

  const colorHighlight = getThemeColorClass();

  // Highlight maps
  const borderActiveMap: { [key: string]: string } = {
    indigo: "border-indigo-600 dark:border-indigo-400 text-indigo-650 dark:text-indigo-400",
    blue: "border-blue-600 dark:border-blue-400 text-blue-650 dark:text-blue-400",
    emerald: "border-emerald-600 dark:border-emerald-400 text-emerald-650 dark:text-emerald-400",
    purple: "border-purple-600 dark:border-purple-400 text-purple-650 dark:text-purple-400",
    rose: "border-rose-600 dark:border-rose-400 text-rose-650 dark:text-rose-400"
  };

  const bgHoverMap: { [key: string]: string } = {
    indigo: "hover:bg-indigo-50/40 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-350",
    blue: "hover:bg-blue-50/40 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-350",
    emerald: "hover:bg-emerald-50/40 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-350",
    purple: "hover:bg-purple-50/40 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-350",
    rose: "hover:bg-rose-50/40 dark:hover:bg-slate-700/50 text-slate-700 dark:text-slate-350"
  };

  const activeTabClass: { [key: string]: string } = {
    indigo: "bg-indigo-600 text-white font-semibold shadow-xs",
    blue: "bg-blue-600 text-white font-semibold shadow-xs",
    emerald: "bg-emerald-600 text-white font-semibold shadow-xs",
    purple: "bg-purple-600 text-white font-semibold shadow-xs",
    rose: "bg-rose-600 text-white font-semibold shadow-xs"
  };

  // Rendering Loader screen
  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col items-center justify-center text-slate-200">
        <div className="animate-spin rounded-full h-8 w-8 border-2 border-indigo-500 border-t-white" />
        <p className="mt-4 text-xs font-semibold tracking-widest text-slate-400 uppercase">Sincronizando GencyPop CRM Pro...</p>
      </div>
    );
  }

  // Login View
  if (!token) {
    return <LoginScreen onLoginSuccess={handleLoginSuccess} />;
  }

  const unreadCount = notifications.filter(n => !n.read).length;  return (
    <div className="dark bg-slate-950 text-slate-100 min-h-screen flex flex-col font-sans transition-colors duration-250 relative">
      
      {/* Toast Notification Floating Banner */}
      {toast && (
        <div className="fixed top-5 right-5 z-[9999] flex items-center gap-3 px-4 py-3 rounded-2xl shadow-2xl border transition-all transform bg-slate-900 border-emerald-500/60 text-white min-w-[300px]">
          {toast.type === 'success' && <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0" />}
          {toast.type === 'error' && <AlertCircle className="h-5 w-5 text-rose-400 shrink-0" />}
          {toast.type === 'info' && <Info className="h-5 w-5 text-sky-400 shrink-0" />}
          <div className="flex-1">
            <p className="text-xxs font-extrabold tracking-wider uppercase text-slate-300">
              {toast.type === 'success' ? 'Sucesso' : toast.type === 'error' ? 'Atenção' : 'Informação'}
            </p>
            <p className="text-xs font-bold text-white">{toast.message}</p>
          </div>
          <button onClick={() => setToast(null)} className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      
      {/* Top Corporate Navigation Header */}
      <header className="sticky top-0 z-40 bg-[#111a2e]/95 border-b border-[#1e2c4a]/90 p-3 px-5 flex items-center justify-between backdrop-blur-md">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1 px-1.5 md:hidden text-slate-400 hover:bg-[#1a2642] rounded-lg"
          >
            <Menu className="h-5 w-5" />
          </button>
          
          <div className="flex items-center gap-2">
            {/* Minimalist modern CSS spiral badge logo */}
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 via-sky-450 to-purple-500 flex items-center justify-center text-white font-extrabold text-sm shadow-sm animate-pulse-slow">
              G
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-white uppercase">
                {config.companyName || "GencyPop CRM Pro"}
              </h1>
              <p className="text-[10px] text-slate-400 font-medium tracking-wide">Ecossistema Corporativo Conectado</p>
            </div>
          </div>
        </div>

        {/* Right tools: notifications, theme switcher, profile details */}
        <div className="flex items-center gap-4 text-xs">
          
          {/* Active alerts icon shortcut */}
          <button
            onClick={() => setActiveTab('followup')}
            className={`relative p-2 text-slate-450 hover:bg-[#1a2642] rounded-full cursor-pointer`}
          >
            <Bell className="h-4.5 w-4.5" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-[#111a2e]" />
            )}
          </button>

          {/* Theme swap tool */}
          <button
            onClick={handleToggleDarkMode}
            className="p-2 text-slate-450 hover:bg-[#1a2642] rounded-full cursor-pointer"
            title="Mudar contraste de cores"
          >
            {darkMode ? <Sun className="h-4.5 w-4.5 text-amber-400" /> : <Moon className="h-4.5 w-4.5 text-slate-350" />}
          </button>

          {/* Active Session details */}
          {currentUser && (
            <div className="hidden sm:flex items-center gap-2.5 pl-3 border-l border-[#1e2c4a]">
              <img 
                src={currentUser.avatarUrl || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120"} 
                alt={currentUser.name} 
                className="w-8 h-8 rounded-full border border-slate-700/60 object-cover" 
              />
              <div className="text-left font-sans">
                <p className="text-xxs font-extrabold text-white">{currentUser.name}</p>
                <span className="text-[9px] uppercase font-bold text-indigo-400 tracking-wider">Acesso: {currentUser.role}</span>
              </div>
            </div>
          )}

          {/* Logout Trigger */}
          <button
            onClick={handleLogout}
            className="p-2 hover:bg-rose-950/20 text-slate-450 hover:text-rose-500 rounded-full"
            title="Encerrar Sessão"
          >
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      <div className="flex-1 flex flex-col md:flex-row relative">
        
        {/* Dynamic responsive Sidebar navigation */}
        <aside className={`
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full"}
          md:translate-x-0 fixed md:static top-0 left-0 h-[calc(100vh-60px)] md:h-auto z-30 transition-transform duration-300 w-64
          bg-[#111a2e] border-r border-[#1e2c4a]/90 p-4.5 flex flex-col justify-between
        `}>
          <div className="space-y-6">
            <div>
              <span className="text-xxs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-2.5 pl-2.5">Menu de Operações</span>
              
              <nav className="space-y-1.5">
                {[
                  { id: 'dashboard', label: 'Dashboard Executivo', icon: BarChart3 },
                  { id: 'clients', label: 'Gestão de Clientes', icon: Users },
                  { id: 'kanban', label: 'Funil Comercial', icon: Target },
                  { id: 'projects', label: 'Acompanhamento Delivery', icon: Briefcase },
                  { id: 'finance', label: 'Finanças e Contratos', icon: DollarSign },
                  { id: 'followup', label: 'Follow-ups e Alarmes', icon: Calendar, badge: unreadCount },
                  { id: 'reports', label: 'Relatórios Gerenciais', icon: BarChart3 },
                  { id: 'settings', label: 'Ajustes e Nichos', icon: Settings }
                ].map((tab) => {
                  const SvgIcon = tab.icon;
                  const isA = activeTab === tab.id;

                  return (
                    <button
                      key={tab.id}
                      onClick={() => {
                        setActiveTab(tab.id as SidebarTab);
                        setSidebarOpen(false);
                      }}
                      className={`
                        w-full flex items-center justify-between p-2.5 px-3 rounded-xl text-xs font-semibold tracking-wide transition-all duration-150 cursor-pointer text-left
                        ${isA ? activeTabClass[colorHighlight] : bgHoverMap[colorHighlight]}
                      `}
                    >
                      <span className="flex items-center gap-3">
                        <SvgIcon className="h-4 w-4 shrink-0" />
                        {tab.label}
                      </span>
                      {tab.badge && tab.badge > 0 ? (
                        <span className="bg-rose-500 text-white font-bold font-mono text-[9px] px-1.5 py-0.5 rounded-full shrink-0">
                          {tab.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* In-app visual branding footer card */}
            <div className="p-3 bg-slate-50 dark:bg-slate-950/60 rounded-2xl border border-slate-200/50 dark:border-slate-800 text-xxs space-y-2">
              <div className="flex items-center gap-1 text-indigo-500 font-bold uppercase text-[9px] tracking-wide">
                <Sparkles className="h-3 w-3" />
                GencyPop Tech Enterprise
              </div>
              <p className="text-slate-450 dark:text-slate-400 font-medium">Você está operando o CRM na versão Pro v2.4. Integração total a bancos de dados relacional simulado ativa.</p>
            </div>
          </div>

          {/* Quick legal credit footer inside sidebar */}
          <div className="pt-3 border-t border-slate-100 dark:border-slate-800 text-xxxs text-slate-400">
            <span>© GencyPop CRM Pro. Todos os direitos reservados.</span>
          </div>
        </aside>

        {/* Outer body view content switcher window */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto max-h-[calc(100vh-60px)]">
          {activeTab === 'dashboard' && (
            <DashboardScreen clients={clients} projects={projects} financial={financial} />
          )}

          {activeTab === 'clients' && (
            <ClientsScreen 
              clients={clients} 
              nichos={config.nichos} 
              responsibles={users.length > 0 ? users.map(u => u.name) : config.responsáveis} 
              userRole={currentUser?.role}
              userName={currentUser?.name}
              onAddClient={handleAddClient}
              onUpdateClient={handleUpdateClient}
              onDeleteClient={handleDeleteClient}
              onRefresh={refreshAllData}
              showToast={showToast}
            />
          )}

          {activeTab === 'kanban' && (
            <KanbanScreen 
              clients={clients} 
              financial={financial} 
              onUpdateClientStatus={handleUpdateClientStatus} 
            />
          )}

          {activeTab === 'projects' && (
            <ProjectsScreen 
              projects={projects} 
              clients={clients.filter(c => c.status === "Fechado")} 
              responsibles={users.length > 0 ? users.map(u => u.name) : config.responsáveis} 
              onAddProject={handleAddProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {activeTab === 'finance' && (
            <FinanceScreen 
              financial={financial} 
              clients={clients} 
              onAddFinancial={handleAddFinancial}
              onUpdateFinancial={handleUpdateFinancial}
              onDeleteFinancial={handleDeleteFinancial}
            />
          )}

          {activeTab === 'followup' && (
            <FollowUpScreen 
              followups={followups} 
              clients={clients} 
              notifications={notifications}
              userName={currentUser?.name}
              onAddFollowup={handleAddFollowup}
              onUpdateFollowup={handleUpdateFollowup}
              onDeleteFollowup={handleDeleteFollowup}
              onClearNotification={handleClearNotif}
              onClearAllNotifications={handleClearAllNotifs}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsScreen clients={clients} projects={projects} financial={financial} />
          )}

          {activeTab === 'settings' && (
            <SettingsScreen 
              config={config} 
              users={users} 
              onUpdateConfig={handleUpdateConfig} 
              onAddUser={handleAddUser}
              onUpdateUser={handleUpdateUser}
              onDeleteUser={handleDeleteUser}
            />
          )}
        </main>
      </div>

    </div>
  );
}
