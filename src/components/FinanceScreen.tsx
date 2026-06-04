import React, { useState } from "react";
import { 
  Plus, DollarSign, Wallet, CreditCard, Landmark, Ticket, FileText,
  BadgeAlert, BadgeCheck, BadgeCheckIcon, Trash2, Edit, Save, 
  User, CheckCircle, PieChart, Activity, Info
} from "lucide-react";
import { FinancialRecord, Client, PaymentMethod, PaymentStatus } from "../types";

interface FinanceScreenProps {
  financial: FinancialRecord[];
  clients: Client[];
  onAddFinancial: (record: Partial<FinancialRecord>) => Promise<void>;
  onUpdateFinancial: (id: string, record: Partial<FinancialRecord>) => Promise<void>;
  onDeleteFinancial: (id: string) => Promise<void>;
}

export default function FinanceScreen({
  financial, clients,
  onAddFinancial, onUpdateFinancial, onDeleteFinancial
}: FinanceScreenProps) {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("Todos");
  const [financeIdToDelete, setFinanceIdToDelete] = useState<string | null>(null);

  const [formData, setFormData] = useState<Partial<FinancialRecord>>({
    clientId: "",
    servico: "Criação de Landing Page",
    valorContrato: 2500,
    valorRecebido: 0,
    parcelas: 1,
    dataVencimento: "",
    formaPagamento: "PIX",
    status: "Pendente"
  });

  const [formError, setFormError] = useState<string | null>(null);

  const METHODS: PaymentMethod[] = ["PIX", "Cartão", "Dinheiro", "Transferência", "Boleto"];
  const STATUSES: PaymentStatus[] = ["Pago", "Pendente", "Atrasado"];

  const filteredFinancial = financial.filter(f => {
    return filterStatus === "Todos" || f.status === filterStatus;
  });

  // Calculate totals
  const totalInvoiced = financial.reduce((s, f) => s + f.valorContrato, 0);
  const totalReceived = financial.reduce((s, f) => s + f.valorRecebido, 0);
  const totalPending = totalInvoiced - totalReceived;

  const handleOpenAdd = () => {
    setFormData({
      clientId: clients[0]?.id || "",
      servico: "Landing Page",
      valorContrato: 3500,
      valorRecebido: 0,
      parcelas: 1,
      dataVencimento: new Date(Date.now() + 15*24*60*60*1000).toISOString().split('T')[0],
      formaPagamento: "PIX",
      status: "Pendente"
    });
    setEditingId(null);
    setIsAdding(true);
    setFormError(null);
  };

  const handleOpenEdit = (rec: FinancialRecord) => {
    setFormData(rec);
    setEditingId(rec.id);
    setIsAdding(false);
    setFormError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.clientId || !formData.servico || Number(formData.valorContrato) <= 0) {
      setFormError("Informe o Cliente, o Serviço e o Valor Contratual total.");
      return;
    }

    const matchedClient = clients.find(c => c.id === formData.clientId);
    const clientName = matchedClient ? matchedClient.nomeFantasia : "Cliente Gency";

    const payload = {
      ...formData,
      clientName,
      valorContrato: Number(formData.valorContrato),
      valorRecebido: Number(formData.valorRecebido),
      parcelas: Number(formData.parcelas)
    };

    try {
      if (editingId) {
        await onUpdateFinancial(editingId, payload);
        setEditingId(null);
      } else {
        await onAddFinancial(payload);
        setIsAdding(false);
      }
      setFormError(null);
    } catch (err: any) {
      setFormError(err.message);
    }
  };

  const handleDelete = (id: string) => {
    setFinanceIdToDelete(id);
  };

  const handleExecuteDeleteFinance = async () => {
    if (!financeIdToDelete) return;
    try {
      await onDeleteFinancial(financeIdToDelete);
      setFinanceIdToDelete(null);
    } catch (err: any) {
      alert("Erro ao excluir faturamento: " + err.message);
    }
  };

  const formatBRL = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0
    }).format(val);
  };

  // Icon selector styling for payment methods
  const getMethodIcon = (m: PaymentMethod) => {
    switch (m) {
      case "PIX": return <Wallet className="h-4 w-4 text-emerald-500" />;
      case "Cartão": return <CreditCard className="h-4 w-4 text-indigo-500" />;
      case "Dinheiro": return <DollarSign className="h-4 w-4 text-amber-500" />;
      case "Transferência": return <Landmark className="h-4 w-4 text-blue-500" />;
      case "Boleto": return <FileText className="h-4 w-4 text-slate-500" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 page-transition">
      
      {/* Principal Ledger Column */}
      <div className="lg:col-span-2 space-y-5">
        
        {/* Dynamic Financial Overview Boxes */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-800 p-4.5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Faturamento Lançado</span>
            <h3 className="text-2xl font-black text-slate-800 dark:text-white mt-1">{formatBRL(totalInvoiced)}</h3>
            <span className="text-xxs text-slate-400">Total contratado global Gency</span>
          </div>
          
          <div className="bg-white dark:bg-slate-800 p-4.5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Receita Liquidada</span>
            <h3 className="text-2xl font-black text-emerald-500 mt-1">{formatBRL(totalReceived)}</h3>
            <span className="text-xxs text-emerald-500">
              {totalInvoiced > 0 ? Math.round((totalReceived / totalInvoiced) * 100) : 0}% Amortizado
            </span>
          </div>

          <div className="bg-white dark:bg-slate-800 p-4.5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Pendente de Recebimento</span>
            <h3 className="text-2xl font-black text-amber-500 mt-1">{formatBRL(totalPending)}</h3>
            <span className="text-xxs text-slate-400">Saldo a liquidar pelas contas</span>
          </div>
        </div>

        {/* Toolbar filter */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-sm font-bold text-slate-850 dark:text-white uppercase tracking-wider">Livro Caixa e Receitas</h3>
            <p className="text-xxs text-slate-400">Controles de parcelamento, recebimentos PIX/Boleto e conciliações fiscais.</p>
          </div>

          <div className="flex items-center gap-2">
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-600 dark:text-slate-300 focus:outline-none"
            >
              <option value="Todos">Todos os Status</option>
              {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
            </select>

            <button
              onClick={handleOpenAdd}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-white font-semibold text-xs transition-colors flex items-center gap-1 shrink-0 shadow-sm"
            >
              <Plus className="h-3.5 w-3.5" /> Lançar Receita
            </button>
          </div>
        </div>

        {/* Ledger table list */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 text-xxs font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Cliente / ID</th>
                  <th className="py-3 px-4">Serviço Lançado</th>
                  <th className="py-3 px-4">Valores (Contrato / Pago)</th>
                  <th className="py-3 px-4">Vencimento / Tipo</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40 text-xs text-slate-700 dark:text-slate-350">
                {filteredFinancial.map((f) => {
                  const balance = f.valorContrato - f.valorRecebido;
                  const isOverdue = f.status === "Atrasado";
                  const isPaid = f.status === "Pago";

                  const badgeStyle = isPaid 
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
                    : isOverdue 
                      ? "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 animate-pulse"
                      : "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300";

                  return (
                    <tr key={f.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-900/60 transition-colors">
                      <td className="py-3.5 px-4 font-semibold">
                        <span className="text-slate-800 dark:text-white font-sans">{f.clientName}</span>
                        <div className="text-[10px] text-slate-400 font-mono font-medium mt-0.5">ID Ref: {f.clientId}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xxs tracking-tight truncate max-w-[150px]">
                        {f.servico}
                        <div className="text-[10px] text-slate-400 font-sans mt-0.5">{f.parcelas} {f.parcelas === 1 ? "parcela" : "parcelas"}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-800 dark:text-white">
                        <span>{formatBRL(f.valorContrato)}</span>
                        <div className="text-[10px] text-emerald-500 font-medium mt-0.5">{formatBRL(f.valorRecebido)} pago</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5 font-mono text-xxs">
                          {getMethodIcon(f.formaPagamento)}
                          <span>{f.formaPagamento}</span>
                        </div>
                        <div className="text-[10px] text-slate-400 mt-1">Vence: <strong className="font-semibold text-slate-500">{new Date(f.dataVencimento).toLocaleDateString("pt-BR")}</strong></div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-xxs font-bold ${badgeStyle}`}>
                          {f.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => handleOpenEdit(f)}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 text-indigo-500 rounded"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(f.id)}
                            className="p-1 hover:bg-slate-100 dark:hover:bg-slate-700 text-rose-500 rounded"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredFinancial.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-400">
                      Nenhuma fatura lançada nesta aba.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

      {/* Side Editor Forms panel */}
      <div className="space-y-4">
        {clients.length === 0 ? (
          <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 text-center text-slate-400 space-y-2.5 shadow-xs">
            <Info className="h-8 w-8 text-amber-500 mx-auto" />
            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Sem Clientes Cadastrados</h4>
            <p className="text-xxs">Cadastre um cliente antes de lançar fluxo comercial faturável.</p>
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-md">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100 dark:border-slate-700/60 mb-4 animate-fadeIn">
              <h3 className="text-sm font-bold text-slate-855 dark:text-white uppercase tracking-wider">
                {editingId ? "Ajustar Contrato" : "Faturar Lead / Parcela"}
              </h3>
              {(isAdding || editingId) && (
                <button
                  type="button"
                  onClick={() => { setIsAdding(false); setEditingId(null); }}
                  className="text-xxs text-indigo-500 hover:underline font-bold"
                >
                  Fechar
                </button>
              )}
            </div>

            {formError && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 text-xxs text-red-700 dark:text-red-300 border border-red-200">
                {formError}
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Vincular Cliente Gency</label>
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
                <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Especificação do Serviço</label>
                <input
                  type="text"
                  required
                  placeholder="Ex: Landing Page + Automação Whats"
                  value={formData.servico || ""}
                  onChange={(e) => setFormData({ ...formData, servico: e.target.value })}
                  className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Valor Contrato (R$)</label>
                  <input
                    type="number"
                    required
                    value={formData.valorContrato ?? 0}
                    onChange={(e) => setFormData({ ...formData, valorContrato: Number(e.target.value) })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Valor Pago (R$)</label>
                  <input
                    type="number"
                    value={formData.valorRecebido ?? 0}
                    onChange={(e) => setFormData({ ...formData, valorRecebido: Number(e.target.value) })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white font-mono"
                  />
                </div>
              </div>

              {formData.valorContrato !== undefined && formData.valorRecebido !== undefined && (
                <div className="p-2 py-1.5 bg-slate-50 dark:bg-slate-950/40 rounded-lg text-xxs flex justify-between font-mono font-medium text-slate-450 border border-slate-200/50 dark:border-slate-800">
                  <span>Diferença Pendente:</span>
                  <strong className="text-amber-500">{formatBRL(formData.valorContrato - formData.valorRecebido)}</strong>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Forma Pagamento</label>
                  <select
                    value={formData.formaPagamento || "PIX"}
                    onChange={(e) => setFormData({ ...formData, formaPagamento: e.target.value as PaymentMethod })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  >
                    {METHODS.map(m => <option key={m} value={m}>{m}</option>)}
                  </select>
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Status Fatura</label>
                  <select
                    value={formData.status || "Pendente"}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as PaymentStatus })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white font-bold"
                  >
                    {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Parcelamento (un.)</label>
                  <input
                    type="number"
                    min="1"
                    max="24"
                    value={formData.parcelas ?? 1}
                    onChange={(e) => setFormData({ ...formData, parcelas: Number(e.target.value) })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white font-mono"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Data Vencimento</label>
                  <input
                    type="date"
                    value={formData.dataVencimento || ""}
                    onChange={(e) => setFormData({ ...formData, dataVencimento: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white font-mono"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs py-2 px-3 rounded-lg active:scale-98 transition-all shadow"
              >
                <CheckCircle className="h-4 w-4" />
                {editingId ? "Sincronizar Lançamento" : "Confirmar Lançamento"}
              </button>
            </form>
          </div>
        )}
      </div>

      {/* Finance Delete Confirmation Modal */}
      {financeIdToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-rose-500">
              <BadgeAlert className="h-6 w-6 shrink-0" />
              <h3 className="text-sm font-black uppercase tracking-wider">Deletar Fatura</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deseja realmente deletar esta fatura financeira de forma irreversível? O registro correspondente será totalmente removido.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleExecuteDeleteFinance}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-500 active:scale-98 transition-all rounded-lg text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                EXCLUIR
              </button>
              <button
                type="button"
                onClick={() => setFinanceIdToDelete(null)}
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
