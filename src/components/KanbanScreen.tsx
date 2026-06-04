import React, { useState } from "react";
import { 
  ArrowRight, ArrowLeft, MoreHorizontal, MessageCircle, DollarSign,
  User, CheckCircle2, AlertCircle, ShoppingBag, FolderSymlink, Sparkles
} from "lucide-react";
import { Client, CRMStatus, FinancialRecord } from "../types";

interface KanbanScreenProps {
  clients: Client[];
  financial: FinancialRecord[];
  onUpdateClientStatus: (id: string, newStatus: CRMStatus) => Promise<void>;
}

export default function KanbanScreen({ clients, financial, onUpdateClientStatus }: KanbanScreenProps) {
  const [movingId, setMovingId] = useState<string | null>(null);

  const STAGES: CRMStatus[] = [
    "Captando",
    "Lead Novo", 
    "Primeiro Contato", 
    "Interessado", 
    "Proposta Enviada", 
    "Negociação", 
    "Fechado", 
    "Perdido"
  ];

  // Map each client to their expected contract amount
  const getClientValue = (clientId: string): number => {
    const fRecords = financial.filter(f => f.clientId === clientId);
    return fRecords.reduce((sum, f) => sum + f.valorContrato, 0);
  };

  // Stage value sums calculation (Monday style KPIs inside Kanban headers)
  const getStageTotalValue = (stage: CRMStatus): number => {
    const stageClients = clients.filter(c => c.status === stage);
    return stageClients.reduce((sum, c) => sum + getClientValue(c.id), 0);
  };

  const handleMove = async (clientId: string, direction: 'left' | 'right') => {
    const client = clients.find(c => c.id === clientId);
    if (!client) return;

    const currentIndex = STAGES.indexOf(client.status);
    let nextIndex = currentIndex;

    if (direction === 'left' && currentIndex > 0) nextIndex = currentIndex - 1;
    if (direction === 'right' && currentIndex < STAGES.length - 1) nextIndex = currentIndex + 1;

    if (nextIndex !== currentIndex) {
      setMovingId(clientId);
      try {
        await onUpdateClientStatus(clientId, STAGES[nextIndex]);
      } catch (err) {
        console.error("Error moving kanban card:", err);
      } finally {
        setMovingId(null);
      }
    }
  };

  const handleSelectStage = async (clientId: string, targetStage: CRMStatus) => {
    setMovingId(clientId);
    try {
      await onUpdateClientStatus(clientId, targetStage);
    } catch (err) {
      console.error(err);
    } finally {
      setMovingId(null);
    }
  };

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="space-y-6 page-transition">
      
      {/* Information Header */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-850 dark:text-white">Pipeline de Vendas Kanban</h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">Arraste os leads clicando nos redirecionais das colunas para evoluí-los no funil Gency.</p>
          </div>
          <div className="flex items-center gap-4 bg-slate-50 dark:bg-slate-900 px-4 py-2 rounded-xl text-xs">
            <div className="text-center">
              <span className="text-xxs text-slate-400 font-semibold uppercase block">Valor em Negociação</span>
              <strong className="text-indigo-600 dark:text-indigo-400 text-sm font-bold">{formatBRL(getStageTotalValue("Negociação"))}</strong>
            </div>
            <div className="w-px h-8 bg-slate-200 dark:bg-slate-800" />
            <div className="text-center">
              <span className="text-xxs text-slate-400 font-semibold uppercase block">Conversão Estimada</span>
              <strong className="text-emerald-500 text-sm font-bold">{formatBRL(getStageTotalValue("Fechado"))}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Kanban Board Container */}
      <div className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin">
        {STAGES.map((stage) => {
          const stageClients = clients.filter(c => c.status === stage);
          const stageSum = getStageTotalValue(stage);
          
          // Column styles based on Stage
          const columnBorders: { [key in CRMStatus]: string } = {
            "Captando": "border-t-teal-400",
            "Lead Novo": "border-t-slate-400",
            "Primeiro Contato": "border-t-sky-400",
            "Interessado": "border-t-indigo-400",
            "Proposta Enviada": "border-t-amber-400",
            "Negociação": "border-t-purple-400",
            "Fechado": "border-t-emerald-400",
            "Perdido": "border-t-rose-400"
          };

          const labelColors: { [key in CRMStatus]: string } = {
            "Captando": "text-teal-600 bg-teal-50 dark:bg-teal-950/40 dark:text-teal-300",
            "Lead Novo": "text-slate-500 bg-slate-100 dark:bg-slate-900/60 dark:text-slate-300",
            "Primeiro Contato": "text-sky-600 bg-sky-50 dark:bg-sky-950/40 dark:text-sky-300",
            "Interessado": "text-indigo-600 bg-indigo-50 dark:bg-indigo-950/40 dark:text-indigo-300",
            "Proposta Enviada": "text-amber-600 bg-amber-50 dark:bg-amber-950/40 dark:text-amber-300",
            "Negociação": "text-purple-600 bg-purple-50 dark:bg-purple-950/40 dark:text-purple-300",
            "Fechado": "text-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 dark:text-emerald-300",
            "Perdido": "text-rose-600 bg-rose-50 dark:bg-rose-950/40 dark:text-rose-300"
          };

          return (
            <div 
              key={stage} 
              className={`flex-1 min-w-[280px] max-w-[340px] bg-slate-50/80 dark:bg-slate-800/50 p-3 rounded-2xl border-t-4 ${columnBorders[stage]} border-x border-b border-slate-100 dark:border-slate-700/50 flex flex-col min-h-[500px] shadow-xxs`}
            >
              {/* Stage Header */}
              <div className="flex items-center justify-between mb-3">
                <div className="space-y-0.5">
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-xxs font-bold uppercase tracking-wider ${labelColors[stage]}`}>
                    {stage}
                  </span>
                  <p className="text-[10px] text-slate-400 font-mono font-semibold ml-0.5">{stageClients.length} {stageClients.length === 1 ? "lead" : "leads"}</p>
                </div>
                
                {stageSum > 0 && (
                  <span className="text-xxs font-extrabold text-slate-500 font-mono bg-white dark:bg-slate-900 px-2 py-1 rounded border border-slate-200/50 dark:border-slate-700">
                    {formatBRL(stageSum)}
                  </span>
                )}
              </div>

              {/* Cards Feed */}
              <div className="space-y-2.5 flex-1 overflow-y-auto max-h-[70vh]">
                {stageClients.map((client) => {
                  const clientValue = getClientValue(client.id);
                  const isMoving = movingId === client.id;

                  return (
                    <div 
                      key={client.id}
                      className={`p-3.5 bg-white dark:bg-slate-800 rounded-xl border border-slate-150/60 dark:border-slate-700/80 shadow-xxs hover:shadow-xs transition-all relative group ${
                        isMoving ? "opacity-45 scale-95" : ""
                      }`}
                    >
                      {/* Card Content */}
                      <div>
                        <div className="flex items-start justify-between">
                          <span className="text-xxxs text-slate-400 uppercase font-bold tracking-tight">{client.nicho}</span>
                          <span className="text-xxxs font-mono text-slate-350 shrink-0">ID: {client.id}</span>
                        </div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-white mt-0.5">{client.nomeFantasia}</h4>
                        <p className="text-xxs text-slate-400 mt-1 line-clamp-2">{client.observacoes || "Sem descrição cadastrada."}</p>
                      </div>

                      {/* Expected Contract Value line */}
                      {clientValue > 0 && (
                        <div className="mt-3 pt-2 border-t border-slate-50 dark:border-slate-700/60 flex items-center justify-between text-xxs bg-indigo-50/20 dark:bg-indigo-950/20 p-1.5 rounded">
                          <span className="text-slate-400 flex items-center gap-0.5"><DollarSign className="h-3 w-3 text-emerald-500" /> Conversão:</span>
                          <strong className="text-slate-700 dark:text-white font-mono">{formatBRL(clientValue)}</strong>
                        </div>
                      )}

                      {/* Footer assignees */}
                      <div className="mt-3 flex items-center justify-between text-xxs">
                        <span className="text-slate-400 flex items-center gap-1">
                          <User className="h-3 w-3" />
                          {client.responsavelAtendimento}
                        </span>
                        
                        {/* Quick Action Navigation arrows inside cards for best full stack experience */}
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          
                          {/* Column move left */}
                          <button
                            onClick={() => handleMove(client.id, 'left')}
                            disabled={stage === STAGES[0] || isMoving}
                            className="p-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-30"
                            title="Voltar etapa"
                          >
                            <ArrowLeft className="h-3 w-3" />
                          </button>

                          {/* Fast stage dropdown */}
                          <select
                            value={client.status}
                            onChange={(e) => handleSelectStage(client.id, e.target.value as CRMStatus)}
                            className="p-0.5 px-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-700 text-[9px] font-bold dark:text-white border-none focus:outline-none max-w-[80px]"
                          >
                            {STAGES.map(s => (
                              <option key={s} value={s}>{s}</option>
                            ))}
                          </select>

                          {/* Column move right */}
                          <button
                            onClick={() => handleMove(client.id, 'right')}
                            disabled={stage === STAGES[STAGES.length - 1] || isMoving}
                            className="p-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-600 dark:bg-slate-700 dark:hover:bg-slate-600 disabled:opacity-30"
                            title="Avançar etapa"
                          >
                            <ArrowRight className="h-3 w-3" />
                          </button>
                        </div>
                      </div>

                    </div>
                  );
                })}
                
                {stageClients.length === 0 && (
                  <div className="py-10 text-center rounded-xl border border-dashed border-slate-200 dark:border-slate-700 text-xxs text-slate-400">
                    Sem leads nesta etapa.
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
}
