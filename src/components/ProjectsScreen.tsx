import React, { useState } from "react";
import { 
  Plus, CheckSquare, Clock, AlertTriangle, UserCheck, 
  Trash2, Edit3, CheckCircle, Calendar, MessageSquare, Info, ShieldAlert
} from "lucide-react";
import { Project, ProjectStatus, Client } from "../types";

interface ProjectsScreenProps {
  projects: Project[];
  clients: Client[];
  responsibles: string[];
  onAddProject: (project: Partial<Project>) => Promise<void>;
  onUpdateProject: (id: string, project: Partial<Project>) => Promise<void>;
  onDeleteProject: (id: string) => Promise<void>;
}

export default function ProjectsScreen({
  projects, clients, responsibles,
  onAddProject, onUpdateProject, onDeleteProject
}: ProjectsScreenProps) {
  const [filterStatus, setFilterStatus] = useState<string>("Todos");
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [projectIdToDelete, setProjectIdToDelete] = useState<string | null>(null);

  // Form parameters
  const [formData, setFormData] = useState<Partial<Project>>({
    clientId: "",
    name: "",
    tipo: "Landing Page",
    status: "Não Iniciado",
    progresso: 0,
    dataInicio: "",
    dataEntrega: "",
    responsavel: responsibles[0] || "",
    observacoes: ""
  });

  const [formError, setFormError] = useState<string | null>(null);

  const STAGES: ProjectStatus[] = [
    "Não Iniciado", "Em Desenvolvimento", "Aguardando Cliente", 
    "Em Revisão", "Concluído", "Cancelado"
  ];

  const SERVICES = [
    "Site Institucional", "Landing Page", "Loja Virtual", "Google Meu Negócio", 
    "Automações", "Chatbots", "Tráfego Pago", "Consultoria", "Outros"
  ];

  // Filtering list
  const filteredProjects = projects.filter(p => {
    return filterStatus === "Todos" || p.status === filterStatus;
  });

  const handleOpenAdd = () => {
    setFormData({
      clientId: clients[0]?.id || "",
      name: "",
      tipo: "Landing Page",
      status: "Não Iniciado",
      progresso: 0,
      dataInicio: new Date().toISOString().split('T')[0],
      dataEntrega: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
      responsavel: responsibles[0] || "",
      observacoes: ""
    });
    setEditingId(null);
    setIsAdding(true);
    setFormError(null);
  };

  const handleOpenEdit = (proj: Project) => {
    setFormData(proj);
    setEditingId(proj.id);
    setIsAdding(false);
    setFormError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientId || !formData.name) {
      setFormError("Por favor, selecione o Cliente e defina o Título do Projeto.");
      return;
    }

    // Set correct customer name from ID
    const selectedClient = clients.find(c => c.id === formData.clientId);
    const clientName = selectedClient ? selectedClient.nomeFantasia : "Cliente Gency";

    const payload = {
      ...formData,
      clientName,
      progresso: Number(formData.progresso)
    };

    try {
      if (editingId) {
        // Auto force progress to 100 if completed
        if (payload.status === "Concluído") {
          payload.progresso = 100;
        }
        await onUpdateProject(editingId, payload);
        setEditingId(null);
      } else {
        await onAddProject(payload);
        setIsAdding(false);
      }
      setFormError(null);
    } catch (err: any) {
      setFormError(err.message);
    }
  };

  const handleDelete = (id: string) => {
    setProjectIdToDelete(id);
  };

  const handleExecuteDeleteProject = async () => {
    if (!projectIdToDelete) return;
    try {
      await onDeleteProject(projectIdToDelete);
      setProjectIdToDelete(null);
    } catch (err: any) {
      alert("Erro ao arquivar: " + err.message);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 page-transition">
      
      {/* Principal grid column containing cards and metrics */}
      <div className="lg:col-span-2 space-y-4">
        
        {/* Filter bar */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-850 dark:text-white uppercase tracking-wider">Gestão e Entrega de Projetos</h3>
            <p className="text-xxs text-slate-400">Acompanhe cronogramas de desenvolvimento, revisões de briefings e aprovações.</p>
          </div>
          
          <div className="flex items-center gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-650 dark:text-slate-300 focus:outline-none"
            >
              <option value="Todos">Todos os Status</option>
              {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <button
              onClick={handleOpenAdd}
              className="px-3 py-1.5 bg-indigo-650 hover:bg-indigo-600 rounded-lg text-white font-semibold text-xs transition-colors flex items-center gap-1 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" /> Novo Projeto
            </button>
          </div>
        </div>

        {/* Projects Cards List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredProjects.map((proj) => {
            // Calculate coloring indicators
            const statusConfig: { [key in ProjectStatus]: { color: string; bg: string; icon: any } } = {
              "Não Iniciado": { color: "text-slate-500", bg: "bg-slate-50 border-slate-200 dark:bg-slate-900/40", icon: Clock },
              "Em Desenvolvimento": { color: "text-indigo-600", bg: "bg-indigo-50/20 border-indigo-100 dark:bg-indigo-950/20", icon: Clock },
              "Aguardando Cliente": { color: "text-amber-600", bg: "bg-amber-50/20 border-amber-100 dark:bg-amber-950/20", icon: AlertTriangle },
              "Em Revisão": { color: "text-purple-600", bg: "bg-purple-50/20 border-purple-100 dark:bg-purple-950/20", icon: Clock },
              "Concluído": { color: "text-emerald-600", bg: "bg-emerald-50/20 border-emerald-100 dark:bg-emerald-950/20", icon: CheckCircle },
              "Cancelado": { color: "text-rose-600", bg: "bg-rose-50/20 border-rose-100 dark:bg-rose-950/20", icon: ShieldAlert }
            };

            const conf = statusConfig[proj.status] || statusConfig["Não Iniciado"];
            const StatusIcon = conf.icon;

            return (
              <div 
                key={proj.id}
                className={`p-4 bg-white dark:bg-slate-800 border rounded-2xl flex flex-col justify-between shadow-xxs hover:shadow-xs transition-shadow relative ${
                  editingId === proj.id ? "ring-2 ring-indigo-500" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xxxs font-mono bg-slate-100 dark:bg-slate-900 px-1.5 py-0.5 rounded text-slate-500 uppercase font-semibold">
                      {proj.tipo}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-xxs font-bold ${conf.color}`}>
                      <StatusIcon className="h-3 w-3" />
                      {proj.status}
                    </span>
                  </div>

                  <h3 className="text-xs font-bold text-slate-850 dark:text-white mt-2 truncate" title={proj.name}>
                    {proj.name}
                  </h3>
                  <p className="text-[10px] text-indigo-500 font-semibold mb-1 truncate">
                    Cliente: {proj.clientName}
                  </p>
                  
                  {proj.observacoes && (
                    <p className="text-xxs text-slate-400 line-clamp-2 mt-1 italic font-sans">
                      "{proj.observacoes}"
                    </p>
                  )}
                </div>

                {/* Styled progress bar */}
                <div className="mt-4 space-y-1">
                  <div className="flex justify-between items-center text-xxs">
                    <span className="text-slate-450">Progresso Geral</span>
                    <span className="font-bold text-slate-700 dark:text-slate-200">{proj.progresso}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-100 dark:bg-slate-700 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 bg-indigo-600`}
                      style={{ width: `${proj.progresso}%` }}
                    />
                  </div>
                </div>

                {/* Card footer details & metadata */}
                <div className="mt-4 pt-3 border-t border-slate-50 dark:border-slate-700/60 flex items-center justify-between text-xxs text-slate-400">
                  <div className="flex items-center gap-1 font-mono">
                    <Calendar className="h-3.5 w-3.5" />
                    <span>Ent: {new Date(proj.dataEntrega).toLocaleDateString("pt-BR")}</span>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-[10px] text-slate-600 dark:text-slate-350">Resp: <strong>{proj.responsavel}</strong></span>
                    <div className="flex items-center gap-0.5">
                      <button
                        onClick={() => handleOpenEdit(proj)}
                        className="p-1 text-indigo-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                        title="Editar status/progresso"
                      >
                        <Edit3 className="h-3 w-3" />
                      </button>
                      <button
                        onClick={() => handleDelete(proj.id)}
                        className="p-1 text-rose-500 hover:bg-slate-100 dark:hover:bg-slate-700 rounded"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                </div>

              </div>
            );
          })}

          {filteredProjects.length === 0 && (
            <div className="col-span-2 py-12 text-center text-slate-400 text-xs">
              Nenhum projeto ativo com estes parâmetros no momento.
            </div>
          )}
        </div>
      </div>

      {/* Editor sidebar / creation card panel */}
      <div className="space-y-4">
        {clients.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 text-center text-slate-400 space-y-2.5 shadow-xs">
            <Info className="h-8 w-8 text-amber-500 mx-auto" />
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Sem Clientes Ativos</h4>
            <p className="text-xxs">Cadastre um cliente antes de liberar a orquestração de projetos delivery.</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-md">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700/60 mb-4 animate-fadeIn">
              <h3 className="text-sm font-bold text-slate-855 dark:text-white uppercase tracking-wider">
                {editingId ? "Ajustar Entrega" : "Lançar Projeto Gency"}
              </h3>
              {(isAdding || editingId) && (
                <button
                  type="button"
                  onClick={() => { setIsAdding(false); setEditingId(null); }}
                  className="text-xxs text-slate-400 hover:underline font-bold"
                >
                  Fechar
                </button>
              )}
            </div>

            {formError && (
              <div className="mb-3 p-2 rounded-lg bg-red-50 dark:bg-red-950/40 text-xxs text-red-700 dark:text-red-300 border border-red-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Vincular Cliente GencyPop</label>
                <select
                  value={formData.clientId || ""}
                  onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                  disabled={!!editingId}
                  className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                >
                  {clients.map(c => <option key={c.id} value={c.id}>{c.nomeFantasia}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Título do Projeto *</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Novo Portal Imobiliária e-Sell"
                  value={formData.name || ""}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Serviço/Categoria</label>
                  <select
                    value={formData.tipo || ""}
                    onChange={(e) => setFormData({ ...formData, tipo: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  >
                    {SERVICES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Status Geral</label>
                  <select
                    value={formData.status || ""}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as ProjectStatus })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  >
                    {STAGES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <div className="flex justify-between items-center text-xxs font-semibold text-slate-400">
                  <label>Percentual de Progresso</label>
                  <span>{formData.progresso}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  step="5"
                  value={formData.progresso || 0}
                  onChange={(e) => setFormData({ ...formData, progresso: Number(e.target.value) })}
                  className="mt-1.5 w-full h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg appearance-none cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Início</label>
                  <input
                    type="date"
                    value={formData.dataInicio || ""}
                    onChange={(e) => setFormData({ ...formData, dataInicio: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Entrega Prevista</label>
                  <input
                    type="date"
                    value={formData.dataEntrega || ""}
                    onChange={(e) => setFormData({ ...formData, dataEntrega: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Técnico/Responsável Gency</label>
                <select
                  value={formData.responsavel || ""}
                  onChange={(e) => setFormData({ ...formData, responsavel: e.target.value })}
                  className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                >
                  {responsibles.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Anotações Revisoras</label>
                <textarea
                  rows={3}
                  placeholder="Instruções de design ou links úteis de briefing..."
                  value={formData.observacoes || ""}
                  onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                  className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                />
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2 px-3 rounded-lg active:scale-98 transition-all shadow"
              >
                <CheckSquare className="h-4 w-4" />
                {editingId ? "Confirmar Alterações" : "Salvar Projeto"}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Project Delete Confirmation Modal */}
      {projectIdToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-rose-500">
              <AlertTriangle className="h-6 w-6 shrink-0" />
              <h3 className="text-sm font-black uppercase tracking-wider">Arquivar Projeto</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deseja realmente arquivar este projeto comercial? O registro do projeto será removido da aba de acompanhamento principal.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleExecuteDeleteProject}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-500 active:scale-98 transition-all rounded-lg text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                ARQUIVAR
              </button>
              <button
                type="button"
                onClick={() => setProjectIdToDelete(null)}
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
