import React, { useState } from "react";
import { 
  Users, UserCheck, TrendingUp, DollarSign, Target, Award,
  Briefcase, CheckSquare, AwardIcon, Filter, Layers, BarChart3, PieChart
} from "lucide-react";
import { Client, Project, FinancialRecord, CRMStatus } from "../types";

interface DashboardScreenProps {
  clients: Client[];
  projects: Project[];
  financial: FinancialRecord[];
}

type PeriodFilter = "Este Mês" | "Últimos 30 dias" | "Últimos 90 dias" | "Este Ano" | "Todos";

export default function DashboardScreen({ clients, projects, financial }: DashboardScreenProps) {
  const [period, setPeriod] = useState<PeriodFilter>("Todos");
  const [hoveredNicho, setHoveredNicho] = useState<string | null>(null);

  // Filter lists according to selected period
  const filterByDate = <T extends { dataCadastro?: string; dataInicio?: string; dataVencimento?: string }>(item: T): boolean => {
    if (period === "Todos") return true;
    
    const dateStr = item.dataCadastro || item.dataInicio || item.dataVencimento;
    if (!dateStr) return true;
    
    const date = new Date(dateStr);
    const now = new Date();
    const diffTime = Math.abs(now.getTime() - date.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (period === "Este Mês") {
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }
    if (period === "Últimos 30 dias") {
      return diffDays <= 30;
    }
    if (period === "Últimos 90 dias") {
      return diffDays <= 90;
    }
    if (period === "Este Ano") {
      return date.getFullYear() === now.getFullYear();
    }
    return true;
  };

  const filteredClients = clients.filter(filterByDate);
  const filteredProjects = projects.filter(filterByDate);
  const filteredFinancial = financial.filter(filterByDate);

  // KPIs Calculations
  const totalClients = filteredClients.length;
  const activeClients = filteredClients.filter(c => c.status !== "Perdido").length;
  
  // Clientes Novos no Mês
  const now = new Date();
  const newClientsThisMonth = filteredClients.filter(c => {
    const reg = new Date(c.dataCadastro);
    return reg.getMonth() === now.getMonth() && reg.getFullYear() === now.getFullYear();
  }).length;

  const totalPropostas = filteredClients.filter(c => c.status === "Proposta Enviada").length;
  const totalContratosFechados = filteredClients.filter(c => c.status === "Fechado").length;

  // Conversion rate (Closed / Total Clients)
  const conversionRate = totalClients > 0 
    ? Math.round((totalContratosFechados / totalClients) * 100) 
    : 0;

  // Projects Stats
  const activeProjects = filteredProjects.filter(p => p.status !== "Concluído" && p.status !== "Cancelado").length;
  const completedProjects = filteredProjects.filter(p => p.status === "Concluído").length;

  // Financial Stats
  const totalContractVal = filteredFinancial.reduce((sum, f) => sum + f.valorContrato, 0);
  const totalReceivedVal = filteredFinancial.reduce((sum, f) => sum + f.valorRecebido, 0);
  const totalPendingVal = totalContractVal - totalReceivedVal;

  const ticketMedio = totalContratosFechados > 0 
    ? Math.round(totalContractVal / totalContratosFechados) 
    : (totalClients > 0 ? Math.round(totalContractVal / totalClients) : 0);

  // Group revenues & clients count by Nicho
  const nichoStats: { [nicho: string]: { revenue: number; clientsCount: number; closedContracts: number } } = {};
  
  // Populate from clients and financials
  filteredClients.forEach(c => {
    if (!nichoStats[c.nicho]) {
      nichoStats[c.nicho] = { revenue: 0, clientsCount: 0, closedContracts: 0 };
    }
    nichoStats[c.nicho].clientsCount++;
    if (c.status === "Fechado") {
      nichoStats[c.nicho].closedContracts++;
    }
  });

  filteredFinancial.forEach(f => {
    // Attempt to locate client and determine their nicho
    const client = clients.find(c => c.id === f.clientId);
    const n = client ? client.nicho : "Prestadores de Serviços";
    
    if (!nichoStats[n]) {
      nichoStats[n] = { revenue: 0, clientsCount: 0, closedContracts: 0 };
    }
    nichoStats[n].revenue += f.valorContrato;
  });

  const nichoList = Object.keys(nichoStats).map(name => ({
    name,
    revenue: nichoStats[name].revenue,
    clientsCount: nichoStats[name].clientsCount,
    closedContracts: nichoStats[name].closedContracts
  })).sort((a, b) => b.revenue - a.revenue);

  // Group revenues by Service / Project type
  const serviceRevenues: { [service: string]: number } = {};
  filteredFinancial.forEach(f => {
    if (!serviceRevenues[f.servico]) {
      serviceRevenues[f.servico] = 0;
    }
    serviceRevenues[f.servico] += f.valorContrato;
  });

  const serviceRevenuesList = Object.keys(serviceRevenues).map(name => ({
    name,
    value: serviceRevenues[name]
  })).sort((a, b) => b.value - a.value);

  // Most Lucrative Clients List
  const clientLucrativeList = filteredClients.map(c => {
    // Sum financial contract values for this client
    const clientFin = filteredFinancial.filter(f => f.clientId === c.id);
    const totalContract = clientFin.reduce((sum, f) => sum + f.valorContrato, 0);
    const totalPaid = clientFin.reduce((sum, f) => sum + f.valorRecebido, 0);
    return {
      id: c.id,
      nomeFantasia: c.nomeFantasia,
      nicho: c.nicho,
      totalContract,
      totalPaid,
      status: c.status
    };
  }).filter(c => c.totalContract > 0).sort((a, b) => b.totalContract - a.totalContract).slice(0, 5);

  // Format currency helper
  const formatBRL = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0
    }).format(val);
  };

  return (
    <div className="space-y-6 page-transition">
      
      {/* Header Panel with Date Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-sm">
        <div>
          <h2 className="text-xl font-bold text-slate-800 dark:text-white">Dashboard Executivo</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">Analise métricas empresariais, financeiras, pipeline de conversão e projetos.</p>
        </div>
        
        {/* Period selection */}
        <div className="flex items-center gap-2 self-start sm:self-center">
          <Filter className="h-4 w-4 text-slate-400" />
          <span className="text-xs font-semibold text-slate-500 mr-1">Filtrar por Período:</span>
          <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900">
            {(["Este Mês", "Últimos 30 dias", "Últimos 90 dias", "Este Ano", "Todos"] as PeriodFilter[]).map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  period === p 
                    ? "bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-xs border border-slate-200/50 dark:border-slate-700" 
                    : "text-slate-600 dark:text-slate-400 hover:text-slate-900"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid of Executive KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Clientes Activos Card */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex items-center gap-4 hover:shadow-sm transition-shadow">
          <div className="p-3 bg-blue-50 dark:bg-blue-950/40 rounded-xl text-blue-600 dark:text-blue-400">
            <Users className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Clientes Unificados</p>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">{totalClients}</h3>
            <p className="text-xs text-slate-400 mt-1">
              <span className="text-emerald-500 font-semibold">{activeClients} ativos</span> · {newClientsThisMonth} novos
            </p>
          </div>
        </div>

        {/* Pipeline Propostas Card */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex items-center gap-4 hover:shadow-sm transition-shadow">
          <div className="p-3 bg-amber-50 dark:bg-amber-950/40 rounded-xl text-amber-600 dark:text-amber-400">
            <Target className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Pipeline Comercial</p>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">{totalPropostas + totalContratosFechados}</h3>
            <p className="text-xs text-slate-400 mt-1">
              <span className="text-indigo-500 font-semibold">{totalPropostas} em proposta</span> · {totalContratosFechados} fechados
            </p>
          </div>
        </div>

        {/* Faturamento Total / Médio */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex items-center gap-4 hover:shadow-sm transition-shadow">
          <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl text-emerald-600 dark:text-emerald-400">
            <DollarSign className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Faturamento Total</p>
            <h3 className="text-2xl font-bold text-slate-800 dark:text-white mt-0.5">{formatBRL(totalContractVal)}</h3>
            <p className="text-xs text-slate-400 mt-1">
              <span className="text-emerald-500 font-bold">{formatBRL(totalReceivedVal)} recebidos</span>
            </p>
          </div>
        </div>

        {/* Conversion & ticket */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex items-center gap-4 hover:shadow-sm transition-shadow">
          <div className="p-3 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl text-indigo-600 dark:text-indigo-400">
            <TrendingUp className="h-6 w-6" />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Indicadores de Vendas</p>
            <h3 className="text-xl font-bold text-slate-800 dark:text-white mt-0.5">{conversionRate}% Conversão</h3>
            <p className="text-xs text-slate-400 mt-1">
              Ticket Médio: <span className="font-semibold">{formatBRL(ticketMedio)}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Projects Integration metrics and Balance */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 p-6 rounded-2xl text-white shadow-md flex flex-col justify-between relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/5 rounded-full translate-x-10 -translate-y-10" />
          <div className="space-y-4">
            <div className="inline-flex p-2 bg-white/10 rounded-lg text-indigo-300">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-300 uppercase tracking-wide">Status de Delivery Gency</p>
              <h4 className="text-3xl font-extrabold mt-1">{activeProjects} ativos</h4>
              <p className="text-xs text-indigo-200 mt-1">{completedProjects} entregas concluídas perfeitas</p>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-indigo-800/60 flex items-center justify-between text-xs text-slate-300">
            <span>Aproveitamento técnico</span>
            <span className="font-mono bg-indigo-800 px-2 py-0.5 rounded text-white">
              {projects.length > 0 ? Math.round((completedProjects / projects.length) * 100) : 0}% Conclusão
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Saldo Pendente em Aberto</span>
              <span className="text-xs bg-amber-50 dark:bg-amber-950/40 text-amber-600 dark:text-amber-400 px-2 py-1 rounded-full font-medium">Cobranças Ativas</span>
            </div>
            <div>
              <h4 className="text-3xl font-extrabold text-slate-800 dark:text-white">{formatBRL(totalPendingVal)}</h4>
              <p className="text-xs text-slate-400 mt-1">Apenas {clients.length > 0 ? Math.round((totalPendingVal / totalContractVal) * 100) : 0}% do faturamento global está sob repasse.</p>
            </div>
          </div>
          <div className="mt-4 bg-slate-50 dark:bg-slate-900 p-3 rounded-xl flex items-center justify-between text-xs text-slate-500">
            <span>Valor recebido total</span>
            <strong className="text-emerald-500 dark:text-emerald-400">{formatBRL(totalReceivedVal)}</strong>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-800 p-6 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex flex-col justify-between">
          <div className="space-y-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Receitas por Serviço</span>
            <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
              {serviceRevenuesList.slice(0, 4).map((srv, idx) => (
                <div key={srv.name} className="flex items-center justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300 flex items-center gap-1">
                    <span className="inline-block w-2.5 h-2.5 rounded-full bg-indigo-600" />
                    {srv.name}
                  </span>
                  <span className="font-semibold text-slate-800 dark:text-white">{formatBRL(srv.value)}</span>
                </div>
              ))}
              {serviceRevenuesList.length === 0 && (
                <p className="text-xs text-slate-400 text-center py-4">Nenhum contrato lançado.</p>
              )}
            </div>
          </div>
          <div className="pt-2 border-t border-slate-100 dark:border-slate-700/40 text-center">
            <span className="text-xs text-indigo-500 hover:underline cursor-pointer font-medium">Ver Relatório Completo</span>
          </div>
        </div>
      </div>

      {/* Render beautiful interactive SVG business charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Nicho Performance Chart */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5Header font-sans">
                <BarChart3 className="h-4 w-4 text-indigo-500" />
                Receita por Nicho Econômico
              </h3>
              <p className="text-xxs text-slate-500">Exibição de valores contratuais faturados por segmento de mercado.</p>
            </div>
            <span className="text-xs font-semibold text-slate-400">{nichoList.length} Segmentos</span>
          </div>

          <div className="space-y-4">
            {nichoList.slice(0, 5).map((nichoObj, idx) => {
              // Percentage of second highest or maximum faturamento
              const maxVal = nichoList[0]?.revenue || 1;
              const pct = Math.max(8, Math.round((nichoObj.revenue / maxVal) * 100));
              const barColors = ["bg-indigo-600", "bg-blue-600", "bg-emerald-600", "bg-amber-600", "bg-purple-600"];
              const hoverColor = barColors[idx % barColors.length];

              return (
                <div 
                  key={nichoObj.name} 
                  className="space-y-1.5"
                  onMouseEnter={() => setHoveredNicho(nichoObj.name)}
                  onMouseLeave={() => setHoveredNicho(null)}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                      <span className={`inline-block w-2.5 h-2.5 rounded-full ${hoverColor}`} />
                      {nichoObj.name}
                    </span>
                    <div className="flex items-center gap-2 text-xxs text-slate-400">
                      <span>{nichoObj.clientsCount} {nichoObj.clientsCount === 1 ? "lead" : "leads"}</span>
                      <span>·</span>
                      <strong className="text-slate-800 dark:text-white">{formatBRL(nichoObj.revenue)}</strong>
                    </div>
                  </div>
                  <div className="w-full bg-slate-100 dark:bg-slate-700/60 rounded-full h-3 overflow-hidden relative">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${hoverColor} ${
                        hoveredNicho === nichoObj.name ? "brightness-125 scale-y-105" : ""
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
            
            {nichoList.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-10">Cadastre clientes com nichos para preencher o faturamento.</p>
            )}
          </div>
        </div>

        {/* Sales Funnel conversion and rankings */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                  <PieChart className="h-4 w-4 text-emerald-500" />
                  Performance do Funil Comercial (CRM)
                </h3>
                <p className="text-xxs text-slate-500">Conversão de leads em fechamentos de contratos.</p>
              </div>
              <span className="text-xs text-emerald-500 font-bold font-mono">Taxa: {conversionRate}%</span>
            </div>

            {/* Simulated funnel graphics using clean beautiful multi-colored layers */}
            <div className="space-y-3.5 mb-2 mt-4">
              {([
                { label: "Leads Totais", count: totalClients, key: "Total" },
                { label: "Oportunidades com Propostas", count: totalPropostas + totalContratosFechados, key: "Propostas" },
                { label: "Contratos Fechados", count: totalContratosFechados, key: "Fechado" }
              ]).map((layer, idx) => {
                const maxVal = totalClients || 1;
                const ratio = Math.max(15, Math.round((layer.count / maxVal) * 100));
                const colors = [
                  "from-slate-700 to-slate-800 dark:from-slate-800 dark:to-slate-900",
                  "from-indigo-600 to-indigo-700",
                  "from-emerald-500 to-emerald-600"
                ];

                return (
                  <div key={layer.label} className="flex items-center gap-4 text-xs">
                    <span className="w-44 text-slate-500 font-medium">{layer.label}</span>
                    <div className="flex-1 bg-slate-100 dark:bg-slate-700/50 rounded-lg p-0.5 max-w-sm">
                      <div 
                        className={`bg-gradient-to-r ${colors[idx]} rounded-md h-7 flex items-center pl-3 text-white font-semibold transition-all duration-500 shadow-xs`}
                        style={{ width: `${ratio}%` }}
                      >
                        <span className="text-xxs font-bold">{layer.count} un. ({ratio}%)</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-100 dark:border-slate-700/60 pt-3 flex justify-between items-center text-xs">
            <span className="text-slate-400">Total captado em propostas pendentes:</span>
            <span className="font-extrabold text-indigo-500">{formatBRL(financial.filter(f => f.status === "Pendente").reduce((s,f) => s+f.valorContrato, 0))}</span>
          </div>
        </div>
      </div>

      {/* Rankings Grid: Melhores Nichos & Clientes mais lucrativos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        
        {/* Most Lucrative Customers Ranking */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-1.5">
            <Award className="h-4.5 w-4.5 text-amber-500" />
            Ranking dos Clientes Mais Lucrativos
          </h3>
          <div className="space-y-3">
            {clientLucrativeList.map((client, idx) => (
              <div key={client.id} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/40 dark:border-slate-700 hover:translate-x-1 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-indigo-50 dark:bg-indigo-950/60 rounded-lg flex items-center justify-center font-bold text-xs text-indigo-600 dark:text-indigo-400">
                    #{idx + 1}
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-white">{client.nomeFantasia}</h4>
                    <p className="text-xxs text-slate-400">{client.nicho}</p>
                  </div>
                </div>
                <div className="text-right">
                  <strong className="text-xs text-slate-800 dark:text-white">{formatBRL(client.totalContract)}</strong>
                  <p className="text-xxs text-emerald-500">{formatBRL(client.totalPaid)} pagos</p>
                </div>
              </div>
            ))}
            {clientLucrativeList.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-10">Lançamentos financeiros insuficientes para cálculo.</p>
            )}
          </div>
        </div>

        {/* Melhores Nichos List */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xs">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-4 flex items-center gap-1.5">
            <AwardIcon className="h-4.5 w-4.5 text-indigo-500" />
            Segmentos (Nichos) de Maior Conversão
          </h3>
          <div className="space-y-3">
            {nichoList.slice(0, 5).map((nicho, idx) => (
              <div key={nicho.name} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900 border border-slate-200/40 dark:border-slate-700 hover:translate-x-1 transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 bg-emerald-50 dark:bg-emerald-950/60 rounded-lg flex items-center justify-center font-bold text-xs text-emerald-600 dark:text-emerald-400">
                    🏆
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-800 dark:text-white">{nicho.name}</h4>
                    <p className="text-xxs text-slate-400">Conversão de {nicho.closedContracts} de {nicho.clientsCount} contratos</p>
                  </div>
                </div>
                <div className="text-right">
                  <strong className="text-xs text-slate-800 dark:text-white">{formatBRL(nicho.revenue)}</strong>
                  <p className="text-xxs text-slate-400">Faturamento Bruto</p>
                </div>
              </div>
            ))}
            {nichoList.length === 0 && (
              <p className="text-xs text-slate-400 text-center py-10">Nenhum nicho configurado no momento.</p>
            )}
          </div>
        </div>

      </div>

    </div>
  );
}
