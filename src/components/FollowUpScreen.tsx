import React, { useState } from "react";
import { 
  Plus, Calendar, PhoneCall, Mail, MessageSquare, AlertTriangle, 
  CheckSquare, CheckCircle, Trash2, Bell, Check, Clock, User, Info, MessageCircle, AlertCircle
} from "lucide-react";
import { FollowUpSchedule, Client, SystemNotification } from "../types";

interface FollowUpScreenProps {
  followups: FollowUpSchedule[];
  clients: Client[];
  notifications: SystemNotification[];
  userName?: string;
  onAddFollowup: (followup: Partial<FollowUpSchedule>) => Promise<void>;
  onUpdateFollowup: (id: string, followup: Partial<FollowUpSchedule>) => Promise<void>;
  onDeleteFollowup: (id: string) => Promise<void>;
  onClearNotification: (id: string) => Promise<void>;
  onClearAllNotifications: () => Promise<void>;
}

export default function FollowUpScreen({
  followups, clients, notifications, userName,
  onAddFollowup, onUpdateFollowup, onDeleteFollowup,
  onClearNotification, onClearAllNotifications
}: FollowUpScreenProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [filterDone, setFilterDone] = useState<string>("Pendente");
  const [followupIdToDelete, setFollowupIdToDelete] = useState<string | null>(null);
  
  // Followup creation fields
  const [formData, setFormData] = useState<Partial<FollowUpSchedule>>({
    clientId: "",
    tipo: "Chamada",
    dataHora: "",
    titulo: "",
    descricao: "",
    realizado: false,
    responsavel: userName || "Carlos Gency"
  });

  const [formError, setFormError] = useState<string | null>(null);

  const filteredFollowups = followups.filter(f => {
    if (filterDone === "Todos") return true;
    if (filterDone === "Realizado") return f.realizado;
    return !f.realizado;
  });

  const activeWarnings = notifications.filter(n => !n.read);

  const handleOpenAdd = () => {
    setFormData({
      clientId: clients[0]?.id || "",
      tipo: "Chamada",
      dataHora: new Date(Date.now() + 24*60*60*1000).toISOString().slice(0, 16),
      titulo: "Ligar para alinhar design",
      descricao: "Pegar referências visuais de concorrentes citados pelo cliente.",
      realizado: false,
      responsavel: userName || "Carlos Gency"
    });
    setIsAdding(true);
    setFormError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientId || !formData.titulo || !formData.dataHora) {
      setFormError("Informe o Cliente, a Data da Reunião e o Objetivo.");
      return;
    }

    const matchedClient = clients.find(c => c.id === formData.clientId);
    const clientName = matchedClient ? matchedClient.nomeFantasia : "Cliente Gency";

    const payload = {
      ...formData,
      clientName,
      realizado: false
    };

    try {
      await onAddFollowup(payload);
      setIsAdding(false);
      setFormError(null);
    } catch (err: any) {
      setFormError(err.message);
    }
  };

  const handleToggleRealizado = async (item: FollowUpSchedule) => {
    try {
      await onUpdateFollowup(item.id, { realizado: !item.realizado });
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleDelete = (id: string) => {
    setFollowupIdToDelete(id);
  };

  const handleExecuteDeleteFollowUp = async () => {
    if (!followupIdToDelete) return;
    try {
      await onDeleteFollowup(followupIdToDelete);
      setFollowupIdToDelete(null);
    } catch (err: any) {
      alert("Erro ao excluir follow-up: " + err.message);
    }
  };

  // Build simulated alerts based on last contact date
  // Alertar clientes sem contato há: 7 dias, 15 dias, 30 dias, 60 dias
  const buildInactivityAlerts = () => {
    const alerts: { client: Client; days: number }[] = [];
    const now = new Date();

    clients.forEach(c => {
      if (c.status === "Fechado" || c.status === "Perdido") return;
      const refDateStr = c.lastContactDate || c.dataCadastro;
      const refDate = new Date(refDateStr);
      const diffTime = Math.abs(now.getTime() - refDate.getTime());
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

      if (diffDays >= 7) {
        alerts.push({ client: c, days: diffDays });
      }
    });

    return alerts.sort((a,b) => b.days - a.days);
  };

  const inactivityList = buildInactivityAlerts();

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 page-transition">
      
      {/* Dynamic Alerts / Notifications panel */}
      <div className="space-y-4">
        
        {/* Inactivities Alarms Box (7, 15, 30, 60 dias) */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <div className="flex items-center gap-2 mb-3 pb-2 border-b border-slate-100 dark:border-slate-700/60">
            <AlertTriangle className="h-4.5 w-4.5 text-amber-500 shrink-0" />
            <div className="text-left">
              <h3 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">Inatividade Alerta (7 - 60D)</h3>
              <p className="text-[10px] text-slate-400">Leads sem novos contatos registrados.</p>
            </div>
          </div>

          <div className="space-y-2.5 max-h-[35vh] overflow-y-auto pr-1">
            {inactivityList.map(({ client, days }) => {
              // Custom colors based on inactivity severity
              let severityColor = "border-amber-400/50 bg-amber-50/10 dark:bg-amber-950/10 text-amber-600";
              if (days >= 30) severityColor = "border-rose-400/50 bg-rose-50/10 dark:bg-rose-950/10 text-rose-500";
              
              // Direct message template
              const waText = encodeURIComponent(`Olá ${client.nomeResponsavel || client.nomeFantasia}! Passando para saber o que achou da nossa última proposta comercial da GencyPop.`);

              return (
                <div key={client.id} className={`p-3 rounded-xl border ${severityColor} text-xxs space-y-2`}>
                  <div className="flex items-center justify-between font-bold">
                    <span>Sem contato há {days} dias!</span>
                    <span className="text-slate-400 uppercase text-[9px] font-mono">Status: {client.status}</span>
                  </div>
                  <p className="text-slate-600 dark:text-slate-350">
                    O lead '<strong className="font-semibold">{client.nomeFantasia}</strong>' necessita de follow-up ativo.
                  </p>
                  
                  {/* WhatsApp follow-up quick shortcut link */}
                  <div className="flex items-center gap-2 pt-1 border-t border-slate-100/10">
                    <a 
                      href={`https://wa.me/${client.whatsApp?.replace(/[^0-9]/g, "")}?text=${waText}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 bg-emerald-600 hover:bg-emerald-500 text-white p-1 px-2.5 rounded font-bold uppercase tracking-tight text-[9px]"
                    >
                      <MessageCircle className="h-3 w-3" /> Chamar WhatsApp
                    </a>
                    <a 
                      href={`mailto:${client.email}`}
                      className="inline-flex items-center gap-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-slate-700 dark:text-slate-350 p-1 px-2.5 rounded font-bold text-[9px]"
                    >
                      <Mail className="h-3 w-3" /> Mandar E-mail
                    </a>
                  </div>
                </div>
              );
            })}

            {inactivityList.length === 0 && (
              <p className="text-xxs text-slate-400 text-center py-6">Excelente! Todos os seus leads foram contatados recentemente.</p>
            )}
          </div>
        </div>

        {/* System Internal Alerts Board */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <div className="flex items-center justify-between mb-3 pb-2 border-b border-slate-100 dark:border-slate-700/60">
            <div className="flex items-center gap-1.5">
              <Bell className="h-4.5 w-4.5 text-indigo-500" />
              <h3 className="text-xs font-black text-slate-800 dark:text-white uppercase tracking-wider">Alertas Internos ({activeWarnings.length})</h3>
            </div>
            {activeWarnings.length > 0 && (
              <button 
                onClick={onClearAllNotifications}
                className="text-xxxs text-rose-500 hover:underline font-bold uppercase"
              >
                Limpar Tudo
              </button>
            )}
          </div>

          <div className="space-y-2 max-h-[30vh] overflow-y-auto pr-1">
            {activeWarnings.map((not) => (
              <div key={not.id} className="p-3 bg-slate-50 dark:bg-slate-900 border border-slate-150 dark:border-slate-700/60 rounded-xl relative text-xxs flex items-start gap-2.5">
                <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <div className="space-y-1 flex-1">
                  <h4 className="font-bold text-slate-800 dark:text-white text-xxs">{not.title}</h4>
                  <p className="text-slate-500 dark:text-slate-350 leading-relaxed text-[10px]">{not.message}</p>
                </div>
                <button
                  onClick={() => onClearNotification(not.id)}
                  className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 rounded shrink-0"
                  title="Marcar como lido"
                >
                  <Check className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {activeWarnings.length === 0 && (
              <p className="text-xxs text-slate-400 text-center py-6">Nenhum aviso ou alerta pendente no momento.</p>
            )}
          </div>
        </div>

      </div>

      {/* Central calendar agenda view columns */}
      <div className="lg:col-span-2 space-y-4">
        
        {/* Task Filtering Toolbar */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-850 dark:text-white uppercase tracking-wider">Compromissos e Retornos Agendados</h3>
            <p className="text-xxs text-slate-400">Reuniões comerciais, telefonemas de acompanhamento e devolutivas integradas.</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterDone}
              onChange={(e) => setFilterDone(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-650"
            >
              <option value="Pendente">Pendentes</option>
              <option value="Realizado">Realizados</option>
              <option value="Todos">Todas as Atividades</option>
            </select>

            <button
              onClick={handleOpenAdd}
              className="px-3 py-1.5 bg-indigo-650 hover:bg-indigo-600 font-semibold text-xs text-white rounded-lg transition-colors flex items-center gap-1 shrink-0"
            >
              <Plus className="h-3.5 w-3.5" /> Agendar Atividade
            </button>
          </div>
        </div>

        {/* Schedule grid feed block */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filteredFollowups.map((fup) => {
            const date = new Date(fup.dataHora);
            const dateStr = date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" });

            // Icon by Type
            const typeConfig = {
              "Reunião": { bg: "bg-indigo-50 dark:bg-indigo-950/40 text-indigo-500", icon: Calendar },
              "Chamada": { bg: "bg-sky-50 dark:bg-sky-950/40 text-sky-500", icon: PhoneCall },
              "Retorno": { bg: "bg-amber-50 dark:bg-amber-950/40 text-amber-500", icon: Clock },
              "E-mail": { bg: "bg-purple-50 dark:bg-purple-950/40 text-purple-500", icon: Mail }
            };
            const fConfig = typeConfig[fup.tipo] || typeConfig["Retorno"];
            const FupIcon = fConfig.icon;

            return (
              <div 
                key={fup.id} 
                className={`p-4 bg-white dark:bg-slate-800 rounded-2xl border border-slate-150/60 dark:border-slate-700/80 shadow-xxs flex flex-col justify-between space-y-4 hover:shadow-xs transition-shadow relative ${
                  fup.realizado ? "opacity-75" : ""
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`p-1.5 rounded-lg ${fConfig.bg}`}>
                        <FupIcon className="h-3.5 w-3.5" />
                      </div>
                      <span className="text-xxs font-bold text-slate-500 uppercase tracking-wider">{fup.tipo}</span>
                    </div>
                    
                    <button
                      onClick={() => handleToggleRealizado(fup)}
                      className={`p-1 px-2.5 rounded-full text-[10px] font-bold flex items-center gap-1 border transition-all ${
                        fup.realizado 
                          ? "bg-emerald-50 text-emerald-600 border-emerald-200" 
                          : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                      }`}
                    >
                      {fup.realizado ? (
                        <>
                          <CheckCircle className="h-3 w-3" /> Realizado
                        </>
                      ) : (
                        "Pendente"
                      )}
                    </button>
                  </div>

                  <h4 className="text-xs font-extrabold text-slate-850 dark:text-white mt-3">{fup.titulo}</h4>
                  <p className="text-xxs text-indigo-500 font-bold">Cliente: {fup.clientName}</p>
                  
                  {fup.descricao && (
                    <p className="text-xxs text-slate-450 mt-1 lines-clamp-2 italic">
                      "{fup.descricao}"
                    </p>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 dark:border-slate-700/40 flex items-center justify-between text-xxs text-slate-400">
                  <span className="font-mono text-slate-500 flex items-center gap-1 shrink-0">
                    <Clock className="h-3 w-3" />
                    {dateStr}
                  </span>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="flex items-center gap-0.5 text-slate-500"><User className="h-3 w-3" /> {fup.responsavel}</span>
                    <button
                      onClick={() => handleDelete(fup.id)}
                      className="p-1 hover:bg-rose-50 text-rose-500 rounded"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

              </div>
            );
          })}

          {filteredFollowups.length === 0 && (
            <div className="col-span-2 py-12 text-center text-slate-400 text-xs">
              Sem compromissos lançados nesta aba.
            </div>
          )}
        </div>

        {/* Calendar Scheduler Form overlay */}
        {isAdding && (
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-md">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700/60 mb-4">
              <h3 className="text-xs font-bold text-slate-855 dark:text-white uppercase tracking-wider">Agendar Atividade Comercial</h3>
              <button
                type="button"
                onClick={() => setIsAdding(false)}
                className="text-xxs text-slate-400 hover:underline font-bold"
              >
                Voltar
              </button>
            </div>

            {formError && (
              <div className="mb-3 p-2 bg-rose-50 text-xxs text-rose-600 rounded-lg">{formError}</div>
            )}

            <form onSubmit={handleFormSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-4">
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Vincular Lead Gency</label>
                  <select
                    value={formData.clientId || ""}
                    onChange={(e) => setFormData({ ...formData, clientId: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  >
                    {clients.map(c => <option key={c.id} value={c.id}>{c.nomeFantasia}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Tipo de Atividade</label>
                  <select
                    value={formData.tipo || "Chamada"}
                    onChange={(e) => setFormData({ ...formData, tipo: e.target.value as any })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  >
                    <option value="Chamada">📞 Telefonema / Meio de Campo</option>
                    <option value="Reunião">🤝 Reunião de Alinhamento</option>
                    <option value="Retorno">⏰ Retorno de Orçamento</option>
                    <option value="E-mail">✉️ Envio de Contrato / Briefing</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Atribuído ao Usuário</label>
                  <input
                    type="text"
                    required
                    value={formData.responsavel || "Carlos Gency"}
                    onChange={(e) => setFormData({ ...formData, responsavel: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Data e Horário</label>
                  <input
                    type="datetime-local"
                    required
                    value={formData.dataHora || ""}
                    onChange={(e) => setFormData({ ...formData, dataHora: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Título da Tarefa / Objetivo *</label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Call final para fechar LP"
                    value={formData.titulo || ""}
                    onChange={(e) => setFormData({ ...formData, titulo: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Detalhes / Escopo</label>
                  <textarea
                    rows={2}
                    placeholder="Quais arquivos apresentar?"
                    value={formData.descricao || ""}
                    onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 pt-2">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-1 bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs py-2 px-3 rounded-lg shadow-md transition-all active:scale-98"
                >
                  <CheckCircle className="h-4 w-4" /> Enquadrar Compromisso na Agenda
                </button>
              </div>
            </form>
          </div>
        )}

      </div>

      {/* Follow-up Delete Confirmation Modal */}
      {followupIdToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-rose-500">
              <AlertCircle className="h-6 w-6 shrink-0" />
              <h3 className="text-sm font-black uppercase tracking-wider">Deletar Atividade</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deseja realmente remover esta atividade do agendador? O evento será descadastrado permanentemente.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleExecuteDeleteFollowUp}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-500 active:scale-98 transition-all rounded-lg text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                EXCLUIR
              </button>
              <button
                type="button"
                onClick={() => setFollowupIdToDelete(null)}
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
