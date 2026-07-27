import React, { useState } from "react";
import { 
  Plus, Search, Filter, Mail, Phone, MapPin, Building, Calendar,
  ExternalLink, User, Users, MessageSquare, Paperclip, ChevronRight, Edit2, Trash2, 
  X, Save, FileText, CheckCircle2, RefreshCw, AlertCircle, Eye, CornerDownRight
} from "lucide-react";
import { Client, CRMStatus, ClientAttachment, ClientInteraction } from "../types";

interface ClientsScreenProps {
  clients: Client[];
  nichos: string[];
  responsibles: string[];
  onAddClient: (client: Partial<Client>) => Promise<void>;
  onUpdateClient: (id: string, client: Partial<Client>) => Promise<void>;
  onDeleteClient: (id: string) => Promise<void>;
  onRefresh?: () => Promise<void>;
  showToast?: (message: string, type?: 'success' | 'error' | 'info') => void;
  userRole?: string;
  userName?: string;
}

export default function ClientsScreen({
  clients, nichos, responsibles,
  onAddClient, onUpdateClient, onDeleteClient, onRefresh, showToast,
  userRole, userName
}: ClientsScreenProps) {
  const [search, setSearch] = useState("");
  const [filterNicho, setFilterNicho] = useState("Todos");
  const [filterStatus, setFilterStatus] = useState("Todos");
  
  // Drawer & modal states
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);

  // Resolve activeClient to always be responsive to prop changes (fixes unsaved sync lagging)
  const activeClient = selectedClient 
    ? (clients.find(c => c.id === selectedClient.id) || selectedClient) 
    : null;
  const [clientIdToDelete, setClientIdToDelete] = useState<string | null>(null);
  const [isAdding, setIsAdding] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  
  // Form fields state
  const [formData, setFormData] = useState<Partial<Client>>({
    nomeFantasia: "",
    razaoSocial: "",
    cpf: "",
    cnpj: "",
    nomeResponsavel: "",
    telefone: "",
    whatsApp: "",
    email: "",
    instagram: "",
    facebook: "",
    website: "",
    logradouro: "",
    numero: "",
    bairro: "",
    cidade: "",
    estado: "",
    cep: "",
    origemLead: "Google Adwords",
    observacoes: "",
    status: "Lead Novo",
    responsavelAtendimento: responsibles[0] || "",
    nicho: nichos[0] || "Outros"
  });

  // History & attachments modal states
  const [newInteractionType, setNewInteractionType] = useState<ClientInteraction['type']>("Comentário");
  const [newInteractionContent, setNewInteractionContent] = useState("");
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Search and filter pipeline
  const filteredClients = clients.filter(c => {
    const matchesSearch = 
      c.nomeFantasia.toLowerCase().includes(search.toLowerCase()) ||
      c.razaoSocial.toLowerCase().includes(search.toLowerCase()) ||
      (c.nomeResponsavel && c.nomeResponsavel.toLowerCase().includes(search.toLowerCase())) ||
      c.id.includes(search);
    
    const matchesNicho = filterNicho === "Todos" || c.nicho === filterNicho;
    const matchesStatus = filterStatus === "Todos" || c.status === filterStatus;

    return matchesSearch && matchesNicho && matchesStatus;
  });

  const handleOpenAdd = () => {
    setFormData({
      nomeFantasia: "",
      razaoSocial: "",
      cpf: "",
      cnpj: "",
      nomeResponsavel: "",
      telefone: "",
      whatsApp: "",
      email: "",
      instagram: "",
      facebook: "",
      website: "",
      logradouro: "",
      numero: "",
      bairro: "",
      cidade: "",
      estado: "",
      cep: "",
      origemLead: "Google Adwords",
      observacoes: "",
      status: "Lead Novo",
      responsavelAtendimento: responsibles[0] || userName || "",
      nicho: nichos[0] || "Outros"
    });
    setIsAdding(true);
    setIsEditing(false);
    setActionError(null);
  };

  const handleOpenEdit = (client: Client) => {
    setSelectedClient(client);
    setFormData({ ...client });
    setIsEditing(true);
    setIsAdding(false);
    setActionError(null);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nomeFantasia || !formData.email) {
      const msg = "Os campos 'Nome Fantasia' e 'E-mail' são obrigatórios.";
      setActionError(msg);
      if (showToast) showToast(msg, "error");
      return;
    }

    const targetClientId = selectedClient?.id || formData.id;

    try {
      if (isAdding) {
        await onAddClient(formData);
        setIsAdding(false);
      } else if (isEditing && targetClientId) {
        await onUpdateClient(targetClientId, formData);
        // Instant visual update locally
        setSelectedClient({ ...(selectedClient || formData), ...formData } as Client);
        setIsEditing(false);
      } else {
        const msg = "Erro: Cliente não identificado para alteração.";
        setActionError(msg);
        if (showToast) showToast(msg, "error");
        return;
      }
      setActionError(null);
    } catch (err: any) {
      const msg = "Erro ao salvar alterações do cliente: " + (err.message || "Falha na requisição");
      setActionError(msg);
      if (showToast) showToast(msg, "error");
    }
  };

  const handleDelete = (id: string) => {
    setClientIdToDelete(id);
  };

  const handleExecuteDelete = async () => {
    if (!clientIdToDelete) return;
    const deletedId = clientIdToDelete;
    setClientIdToDelete(null);
    if (selectedClient?.id === deletedId) {
      setSelectedClient(null);
    }
    try {
      await onDeleteClient(deletedId);
    } catch (err: any) {
      if (showToast) showToast("Erro ao excluir cliente: " + err.message, "error");
      else alert("Erro ao excluir: " + err.message);
    }
  };

  const handleAddInteraction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeClient || !newInteractionContent.trim()) return;

    try {
      const response = await fetch(`/api/clients/${activeClient.id}/interactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: newInteractionType,
          content: newInteractionContent,
          author: userName || "Gency Team"
        })
      });

      if (response.ok) {
        const added = await response.json();
        const updatedHistory = [added, ...activeClient.historico];
        const updatedClient = { ...activeClient, historico: updatedHistory };
        setSelectedClient(updatedClient);
        setNewInteractionContent("");
        if (showToast) showToast("Interação registrada com sucesso!", "success");
        if (onRefresh) await onRefresh();
      } else {
        if (showToast) showToast("Erro ao adicionar interação", "error");
        else alert("Erro ao adicionar interação");
      }
    } catch (err) {
      console.error(err);
    }
  };

  // Process and convert uploaded files into real base64 records and save to back-end
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeClient) return;

    setAttachmentLoading(true);
    const reader = new FileReader();
    reader.readAsDataURL(file);

    reader.onload = async () => {
      const base64Data = reader.result as string;
      const sizeMB = (file.size / (1024 * 1024)).toFixed(1);
      const sizeStr = `${sizeMB} MB`;

      try {
        const response = await fetch(`/api/clients/${activeClient.id}/attachments`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: file.name,
            base64Data,
            type: file.type,
            sizeStr
          })
        });

        if (response.ok) {
          const addedAtt = await response.json();
          setSelectedClient({
            ...activeClient,
            anexos: [addedAtt, ...activeClient.anexos]
          });
          if (showToast) showToast("Anexo carregado com sucesso!", "success");
          if (onRefresh) await onRefresh();
        } else {
          if (showToast) showToast("Erro no upload do arquivo.", "error");
          else alert("Erro no upload do arquivo.");
        }
      } catch (err) {
        console.error("Attachment error: ", err);
      } finally {
        setAttachmentLoading(false);
      }
    };
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 page-transition">
      
      {/* Right Column / Sidebar - Client list & filters */}
      <div className="lg:col-span-2 space-y-4">
        {/* Dynamic Toolbar */}
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">Gestão Unificada de Leads</h3>
            <button
              onClick={handleOpenAdd}
              className="flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white font-semibold text-xs transition-colors active:scale-98 self-start sm:self-auto"
            >
              <Plus className="h-4 w-4" /> Novo Cadastro
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-slate-400">
                <Search className="h-4 w-4" />
              </span>
              <input
                type="text"
                placeholder="Buscar por Razão ou ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:border-indigo-500 dark:text-white"
              />
            </div>

            {/* Nicho Selection Filter */}
            <select
              value={filterNicho}
              onChange={(e) => setFilterNicho(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="Todos">Filtrar por Nicho (Todos)</option>
              {nichos.map(n => (
                <option key={n} value={n}>{n}</option>
              ))}
            </select>

            {/* CRM Status Filter */}
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-600 dark:text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="Todos">Filtrar por Etapa (Todos)</option>
              <option value="Captando">Captando</option>
              <option value="Lead Novo">Lead Novo</option>
              <option value="Primeiro Contato">Primeiro Contato</option>
              <option value="Interessado">Interessado</option>
              <option value="Proposta Enviada">Proposta Enviada</option>
              <option value="Negociação">Negociação</option>
              <option value="Fechado">Fechado</option>
              <option value="Perdido">Perdido</option>
            </select>
          </div>
        </div>

        {/* Clients Table Card */}
        <div className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 text-xxs font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Cliente / ID</th>
                  <th className="py-3 px-4">Responsável / Nicho</th>
                  <th className="py-3 px-4">Contato</th>
                  <th className="py-3 px-4">Status Comercial</th>
                  <th className="py-3 px-4 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40 text-xs">
                {filteredClients.map((client) => {
                  const isS = selectedClient?.id === client.id;
                  
                  // Status Badge Colors Custom Styles
                  const badgeColors: { [key in CRMStatus]: string } = {
                    "Captando": "bg-teal-50 text-teal-700 dark:bg-teal-950/40 dark:text-teal-300",
                    "Lead Novo": "bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200",
                    "Primeiro Contato": "bg-sky-50 text-sky-700 dark:bg-sky-950/40 dark:text-sky-300",
                    "Interessado": "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/40 dark:text-indigo-300",
                    "Proposta Enviada": "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300",
                    "Negociação": "bg-purple-50 text-purple-700 dark:bg-purple-950/40 dark:text-purple-300",
                    "Fechado": "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300",
                    "Perdido": "bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300"
                  };

                  return (
                    <tr 
                      key={client.id}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-900/60 transition-colors cursor-pointer ${
                        isS ? "bg-indigo-50/50 dark:bg-indigo-950/20" : ""
                      }`}
                      onClick={() => {
                        setSelectedClient(client);
                        setIsAdding(false);
                        setIsEditing(false);
                      }}
                    >
                      <td className="py-3.5 px-4 font-sans">
                        <div className="font-bold text-slate-800 dark:text-white">{client.nomeFantasia}</div>
                        <div className="text-xxs text-slate-400 font-mono">ID: {client.id} · Razão: {client.razaoSocial || "-"}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="text-slate-700 dark:text-slate-300">Resp: <strong className="font-semibold">{client.responsavelAtendimento}</strong></div>
                        <span className="inline-block mt-0.5 px-2 py-0.5 xxs:text-xxs font-medium bg-slate-100 dark:bg-slate-900 text-slate-500 rounded-sm">
                          {client.nicho}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col font-mono text-xxs tracking-tight text-slate-500">
                          <span>{client.whatsApp || client.telefone}</span>
                          <span>{client.email}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-xxs font-bold ${badgeColors[client.status]}`}>
                          {client.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setSelectedClient(client)}
                            className="p-1 px-2 rounded hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-500"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleOpenEdit(client)}
                            className="p-1 rounded hover:bg-indigo-50 dark:hover:bg-slate-700 text-indigo-600 dark:text-indigo-400"
                          >
                            <Edit2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => handleDelete(client.id)}
                            className="p-1 rounded hover:bg-red-50 dark:hover:bg-slate-700 text-rose-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredClients.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-400 text-xs">
                      Nenhum cliente cadastrado correspondendo aos filtros.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Left Column - Detailed view OR creation/edition form panels */}
      <div className="space-y-4">
        
        {/* If Adding or Editing */}
        {(isAdding || isEditing) ? (
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-md">
            <div className="flex items-center justify-between mb-4 pb-2 border-b border-slate-100 dark:border-slate-700/60">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white uppercase tracking-wider">
                {isAdding ? "Cadastrar Cliente Gency" : "Editar Cliente Gency"}
              </h3>
              <button 
                onClick={() => { setIsAdding(false); setIsEditing(false); }} 
                className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700 rounded-full text-slate-500"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {actionError && (
              <div className="mb-3 p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-500/50 flex gap-2 text-xxs text-red-700 dark:text-red-200">
                <AlertCircle className="h-4 w-4 text-red-500 mt-0.5 shrink-0" />
                <span>{actionError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-4 max-h-[70vh] overflow-y-auto pr-1">
              <div className="space-y-3">
                <span className="block text-xxs font-bold text-indigo-500 uppercase tracking-widest border-l-2 border-indigo-500 pl-1.5">Identidade</span>
                
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Nome Fantasia *</label>
                  <input
                    type="text"
                    required
                    value={formData.nomeFantasia || ""}
                    onChange={(e) => setFormData({ ...formData, nomeFantasia: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Razão Social</label>
                  <input
                    type="text"
                    value={formData.razaoSocial || ""}
                    onChange={(e) => setFormData({ ...formData, razaoSocial: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">CPF</label>
                    <input
                      type="text"
                      placeholder="000.000.000-00"
                      value={formData.cpf || ""}
                      onChange={(e) => setFormData({ ...formData, cpf: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">CNPJ</label>
                    <input
                      type="text"
                      placeholder="00.000.000/0000-00"
                      value={formData.cnpj || ""}
                      onChange={(e) => setFormData({ ...formData, cnpj: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Responsável Comercial (Cliente)</label>
                  <input
                    type="text"
                    value={formData.nomeResponsavel || ""}
                    onChange={(e) => setFormData({ ...formData, nomeResponsavel: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <span className="block text-xxs font-bold text-indigo-500 uppercase tracking-widest border-l-2 border-indigo-500 pl-1.5">Contatos & Web</span>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">WhatsApp *</label>
                    <input
                      type="text"
                      value={formData.whatsApp || ""}
                      onChange={(e) => setFormData({ ...formData, whatsApp: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Fixo / Telefone</label>
                    <input
                      type="text"
                      value={formData.telefone || ""}
                      onChange={(e) => setFormData({ ...formData, telefone: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">E-mail *</label>
                  <input
                    type="email"
                    required
                    value={formData.email || ""}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Instagram</label>
                    <input
                      type="text"
                      placeholder="@empresa"
                      value={formData.instagram || ""}
                      onChange={(e) => setFormData({ ...formData, instagram: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Website</label>
                    <input
                      type="text"
                      placeholder="https://..."
                      value={formData.website || ""}
                      onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <span className="block text-xxs font-bold text-indigo-500 uppercase tracking-widest border-l-2 border-indigo-500 pl-1.5">Endereço Completo</span>
                
                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Logradouro / Rua</label>
                  <input
                    type="text"
                    value={formData.logradouro || ""}
                    onChange={(e) => setFormData({ ...formData, logradouro: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-1">
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Número</label>
                    <input
                      type="text"
                      value={formData.numero || ""}
                      onChange={(e) => setFormData({ ...formData, numero: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Bairro</label>
                    <input
                      type="text"
                      value={formData.bairro || ""}
                      onChange={(e) => setFormData({ ...formData, bairro: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <div className="col-span-2">
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Cidade</label>
                    <input
                      type="text"
                      value={formData.cidade || ""}
                      onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Estado</label>
                    <input
                      type="text"
                      placeholder="SP"
                      value={formData.estado || ""}
                      onChange={(e) => setFormData({ ...formData, estado: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <span className="block text-xxs font-bold text-indigo-500 uppercase tracking-widest border-l-2 border-indigo-500 pl-1.5">Segmentação & Comercial</span>
                
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Nicho *</label>
                    <select
                      value={formData.nicho || ""}
                      onChange={(e) => setFormData({ ...formData, nicho: e.target.value })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    >
                      {nichos.map(n => (
                        <option key={n} value={n}>{n}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Status Comercial *</label>
                    <select
                      value={formData.status || ""}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value as CRMStatus })}
                      className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                    >
                      <option value="Captando">Captando</option>
                      <option value="Lead Novo">Lead Novo</option>
                      <option value="Primeiro Contato">Primeiro Contato</option>
                      <option value="Interessado">Interessado</option>
                      <option value="Proposta Enviada">Proposta Enviada</option>
                      <option value="Negociação">Negociação</option>
                      <option value="Fechado">Fechado</option>
                      <option value="Perdido">Perdido</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Responsável Atendimento</label>
                  <select
                    value={formData.responsavelAtendimento || ""}
                    onChange={(e) => setFormData({ ...formData, responsavelAtendimento: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  >
                    {responsibles.map(r => (
                      <option key={r} value={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Origem do Lead</label>
                  <input
                    type="text"
                    value={formData.origemLead || "Google Adwords"}
                    onChange={(e) => setFormData({ ...formData, origemLead: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>

                <div>
                  <label className="block text-xxs font-semibold text-slate-400 tracking-wider">Observações Gerais</label>
                  <textarea
                    rows={3}
                    value={formData.observacoes || ""}
                    onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
                    className="mt-1 w-full p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xs dark:text-white"
                  />
                </div>
              </div>

              <div className="flex items-center gap-2 pt-4">
                <button
                  type="submit"
                  className="flex-1 flex justify-center items-center gap-1.5 py-2.5 px-4 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider active:scale-98 transition-all cursor-pointer"
                >
                  <Save className="h-4 w-4" /> SALVAR ALTERAÇÕES
                </button>
                <button
                  type="button"
                  onClick={() => { setIsAdding(false); setIsEditing(false); }}
                  className="p-2.5 bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 rounded-lg text-xs font-bold uppercase text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        ) : activeClient ? (
          /* Client Detailed Profile Sheet */
          <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-md space-y-5">
            <div>
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xxs uppercase tracking-wider font-bold text-slate-400">{activeClient.nicho}</span>
                  <h3 className="text-base font-extrabold text-slate-850 dark:text-white leading-tight">{activeClient.nomeFantasia}</h3>
                  <p className="text-xxs text-slate-400 font-mono">ID: {activeClient.id}</p>
                </div>
                <button 
                  onClick={() => setSelectedClient(null)}
                  className="p-1.5 bg-[#1a2642] hover:bg-[#25355c] rounded-full text-slate-400"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Action buttons area */}
              <div className="grid grid-cols-2 gap-2 mt-4 pb-3 border-b border-slate-100 dark:border-slate-700/60">
                <button
                  onClick={() => handleOpenEdit(activeClient)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white font-extrabold text-[11px] uppercase tracking-wider transition-all cursor-pointer active:scale-98 shadow-sm"
                >
                  <Edit2 className="h-3.5 w-3.5" /> EDITAR
                </button>
                <button
                  onClick={() => handleDelete(activeClient.id)}
                  className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-rose-600/30 hover:bg-rose-600 hover:text-white rounded-lg text-rose-400 font-extrabold text-[11px] uppercase tracking-wider transition-all cursor-pointer active:scale-98 shadow-sm"
                >
                  <Trash2 className="h-3.5 w-3.5" /> EXCLUIR
                </button>
              </div>
            </div>

            {/* Quick Contacts */}
            <div className="space-y-2 bg-slate-50 dark:bg-slate-900/50 p-3 rounded-xl border border-slate-150/40 dark:border-slate-700 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center gap-2">
                <Building className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span className="truncate" title={activeClient.razaoSocial}>Razão: {activeClient.razaoSocial || "-"}</span>
              </div>
              <div className="flex items-center gap-2">
                <User className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>Contato: <strong>{activeClient.nomeResponsavel || "-"}</strong></span>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <Mail className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <a href={`mailto:${activeClient.email}`} className="hover:underline text-indigo-500 truncate">{activeClient.email}</a>
              </div>
              <div className="flex items-center gap-2 font-mono">
                <Phone className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                <span>WhatsApp: <strong className="font-semibold">{activeClient.whatsApp}</strong></span>
              </div>
              {activeClient.website && (
                <div className="flex items-center gap-2">
                  <ExternalLink className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <a href={activeClient.website} target="_blank" rel="referrer" className="text-xxs text-indigo-500 hover:underline flex items-center gap-1.5">
                    {activeClient.website} <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              )}
              {activeClient.logradouro && (
                <div className="flex items-start gap-2 pt-0.5 border-t border-slate-200/50 dark:border-slate-800 text-xxs text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{activeClient.logradouro}, {activeClient.numero} - {activeClient.bairro}, {activeClient.cidade}/{activeClient.estado}</span>
                </div>
              )}
            </div>

            {/* Active History Timeline */}
            <div className="space-y-3">
              <h4 className="text-xxs font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1 border-b border-slate-100 dark:border-slate-700/60 pb-1">
                <MessageSquare className="h-3.5 w-3.5 text-slate-400" />
                Histórico & Interações
              </h4>

              {/* Interaction comment field */}
              <form onSubmit={handleAddInteraction} className="space-y-1.5">
                <div className="flex gap-1.5">
                  <select
                    value={newInteractionType}
                    onChange={(e) => setNewInteractionType(e.target.value as any)}
                    className="p-1 px-1.5 bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xxs font-semibold dark:text-white"
                  >
                    <option value="Comentário">💬 Obs</option>
                    <option value="WhatsApp">🟢 Whats</option>
                    <option value="E-mail">✉️ E-mail</option>
                    <option value="Reunião">🤝 Reunião</option>
                    <option value="Proposta">📄 Proposta</option>
                    <option value="Contrato">✒️ Contrato</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Registrar nova anotação comercial..."
                    value={newInteractionContent}
                    onChange={(e) => setNewInteractionContent(e.target.value)}
                    className="flex-1 p-2 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-xxs focus:outline-none dark:text-white"
                  />
                  <button 
                    type="submit"
                    className="p-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg text-white"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </form>

              {/* Timeline feed */}
              <div className="space-y-2.5 max-h-[30vh] overflow-y-auto pr-1">
                {activeClient.historico.map((h) => {
                  const date = new Date(h.date).toLocaleDateString("pt-BR", { hour: "2-digit", minute: "2-digit" });
                  return (
                    <div key={h.id} className="relative pl-4 border-l border-slate-200 dark:border-slate-700 text-xxs">
                      <div className="absolute -left-[5px] top-1 w-2.5 h-2.5 rounded-full bg-indigo-500" />
                      <div className="flex items-center justify-between font-mono text-xxxs text-slate-400">
                        <span>{date} · <strong className="text-slate-500 dark:text-slate-300">{h.author}</strong></span>
                        <span className="bg-slate-150 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-600 dark:text-slate-400 uppercase font-bold text-[9px]">{h.type}</span>
                      </div>
                      <p className="text-slate-700 dark:text-slate-200 mt-1 font-sans">{h.content}</p>
                    </div>
                  );
                })}
                {activeClient.historico.length === 0 && (
                  <p className="text-xxs text-slate-400 text-center py-4">Nenhuma interação registrada ainda.</p>
                )}
              </div>
            </div>

            {/* Document Attachments Manager */}
            <div className="space-y-3 pt-2">
              <h4 className="text-xxs font-bold text-slate-400 uppercase tracking-widest flex items-center justify-between border-b border-slate-100 dark:border-slate-700/60 pb-1">
                <span className="flex items-center gap-1">
                  <Paperclip className="h-3.5 w-3.5 text-slate-400" />
                  Documentos & Breves ({activeClient.anexos.length})
                </span>
                
                {/* Simulated drag-and-drop manual select link button */}
                <label className="text-xxxs text-indigo-500 cursor-pointer hover:underline font-bold uppercase transition-colors">
                  {attachmentLoading ? "Enviando..." : "+ Enviar Documento"}
                  <input
                    type="file"
                    className="hidden"
                    onChange={handleFileUpload}
                    disabled={attachmentLoading}
                  />
                </label>
              </h4>

              {/* Document Download items feed */}
              <div className="space-y-2">
                {activeClient.anexos.map((att) => (
                  <div key={att.id} className="p-2 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200/50 dark:border-slate-700/60 flex items-center justify-between text-xxs text-slate-700 dark:text-slate-300">
                    <div className="flex items-center gap-2 truncate">
                      <FileText className="h-4 w-4 text-rose-500 shrink-0" />
                      <span className="truncate font-sans tracking-tight" title={att.name}>{att.name}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] text-slate-400 font-mono">{att.fileSize}</span>
                      <a 
                        href={att.url} 
                        download={att.name}
                        target="_blank" 
                        rel="noreferrer"
                        className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-indigo-500"
                        title="Baixar arquivo original"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </div>
                  </div>
                ))}

                {activeClient.anexos.length === 0 && (
                  <p className="text-xxs text-slate-400 text-center py-4">Nenhum contrato ou anexo de briefing carregado.</p>
                )}
              </div>
            </div>

            {/* Quick assignments display */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-700/60 text-xxs flex items-center justify-between text-slate-400">
              <span>Captado via {activeClient.origemLead || "Google Orgânico"}</span>
              <span>Cadastrado em {new Date(activeClient.dataCadastro).toLocaleDateString("pt-BR")}</span>
            </div>

          </div>
        ) : (
          /* Empty Selection State */
          <div className="bg-white dark:bg-slate-800 p-8 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs text-center text-slate-400 space-y-3">
            <Users className="h-10 w-10 text-slate-300 dark:text-slate-600 mx-auto" />
            <div>
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300">Nenhum Lead Selecionado</h4>
              <p className="text-[11px] text-slate-400 mt-1">Selecione uma conta na listagem ao lado para gerenciar contatos, logs de reuniões, checklists e contratos anexados.</p>
            </div>
            <div className="pt-2">
              <button 
                onClick={handleOpenAdd}
                className="text-xs text-indigo-500 hover:underline font-bold"
              >
                Criar Novo Cliente Rápido →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Confirmation Modal */}
      {clientIdToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-xs">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-xl">
            <div className="flex items-center gap-3 text-rose-500">
              <AlertCircle className="h-6 w-6 shrink-0" />
              <h3 className="text-sm font-black uppercase tracking-wider">Confirmar Exclusão</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Deseja realmente remover este cliente de forma permanente? Todos os projetos, históricos e orçamentos vinculados a ele serão deletados de forma irreversível.
            </p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={handleExecuteDelete}
                className="flex-1 py-2.5 px-4 bg-rose-600 hover:bg-rose-500 active:scale-98 transition-all rounded-lg text-white font-bold text-xs uppercase tracking-wider cursor-pointer"
              >
                EXCLUIR
              </button>
              <button
                type="button"
                onClick={() => setClientIdToDelete(null)}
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
