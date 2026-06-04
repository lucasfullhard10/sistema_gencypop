import React, { useState } from "react";
import { 
  FileSpreadsheet, FileDown, TrendingUp, Award, Users, DollarSign,
  PieChart, Layers, Download, CheckSquare, Printer, CheckCircle, HelpCircle
} from "lucide-react";
import { Client, Project, FinancialRecord } from "../types";

interface ReportsScreenProps {
  clients: Client[];
  projects: Project[];
  financial: FinancialRecord[];
}

export default function ReportsScreen({ clients, projects, financial }: ReportsScreenProps) {
  const [exportLoading, setExportLoading] = useState<string | null>(null);

  // Totals calculations
  const totalLeads = clients.length;
  const closedDeals = clients.filter(c => c.status === "Fechado").length;
  const conversionRate = totalLeads > 0 ? Math.round((closedDeals / totalLeads) * 100) : 0;

  const totalSales = financial.reduce((sum, f) => sum + f.valorContrato, 0);
  const totalCollected = financial.reduce((sum, f) => sum + f.valorRecebido, 0);

  // Group by Nicho
  const nichoBreakdown: { [nicho: string]: { count: number; totalContract: number; collected: number } } = {};
  clients.forEach(c => {
    if (!nichoBreakdown[c.nicho]) {
      nichoBreakdown[c.nicho] = { count: 0, totalContract: 0, collected: 0 };
    }
    nichoBreakdown[c.nicho].count++;
  });

  financial.forEach(f => {
    const client = clients.find(c => c.id === f.clientId);
    const n = client ? client.nicho : "Prestadores de Serviços";
    if (!nichoBreakdown[n]) {
      nichoBreakdown[n] = { count: 0, totalContract: 0, collected: 0 };
    }
    nichoBreakdown[n].totalContract += f.valorContrato;
    nichoBreakdown[n].collected += f.valorRecebido;
  });

  const sortedNichos = Object.keys(nichoBreakdown).map(n => ({
    name: n,
    ...nichoBreakdown[n]
  })).sort((a, b) => b.totalContract - a.totalContract);

  // Group by Service
  const serviceBreakdown: { [svc: string]: { count: number; value: number } } = {};
  financial.forEach(f => {
    if (!serviceBreakdown[f.servico]) {
      serviceBreakdown[f.servico] = { count: 0, value: 0 };
    }
    serviceBreakdown[f.servico].count++;
    serviceBreakdown[f.servico].value += f.valorContrato;
  });

  const sortedServices = Object.keys(serviceBreakdown).map(s => ({
    name: s,
    ...serviceBreakdown[s]
  })).sort((a, b) => b.value - a.value);

  // Project Deliveries Ratio
  const completedProjects = projects.filter(p => p.status === "Concluído").length;
  const deliveryRate = projects.length > 0 ? Math.round((completedProjects / projects.length) * 105) : 0; // limit or ratio

  // Format currency
  const formatBRL = (val: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "BRL",
      maximumFractionDigits: 0
    }).format(val);
  };

  // ACTUAL Excel Spreadsheet Exporter (.CSV format download)
  const handleExportCSV = () => {
    setExportLoading("excel");
    
    // Generate simple compliant CSV lines
    const headers = ["ID Cliente", "Nome Fantasia", "Nicho", "Status Comercial", "Responsavel", "Valor Contrato BRL", "Valor Pago BRL"];
    const rows = clients.map(c => {
      const clientFinances = financial.filter(f => f.clientId === c.id);
      const contractSum = clientFinances.reduce((s,f) => s + f.valorContrato, 0);
      const paidSum = clientFinances.reduce((s,f) => s + f.valorRecebido, 0);
      
      return [
        c.id,
        c.nomeFantasia.replace(/,/g, " "),
        c.nicho,
        c.status,
        c.responsavelAtendimento,
        contractSum,
        paidSum
      ];
    });

    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    
    // Create actual browser download link
    const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `GencyPop_CRM_Report_${new Date().toISOString().split('T')[0]}.csv`);
    
    setTimeout(() => {
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setExportLoading(null);
    }, 700);
  };

  // Standard compliant printable audit compiling to Physical report or PDF download
  const handlePrintPDF = () => {
    setExportLoading("pdf");
    setTimeout(() => {
      window.print();
      setExportLoading(null);
    }, 500);
  };

  return (
    <div className="space-y-6 page-transition">
      
      {/* Action panel with PDF / Excel printing links */}
      <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-850 dark:text-white">Relatórios Avançados Gency</h2>
          <p className="text-xs text-slate-500">Exporte auditorias comerciais e relatórios de inteligência corporativa.</p>
        </div>

        <div className="flex items-center gap-2">
          {/* Printable excel exporter */}
          <button
            onClick={handleExportCSV}
            disabled={exportLoading !== null}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-sm active:scale-98 disabled:opacity-50"
          >
            {exportLoading === "excel" ? (
              <div className="h-4.5 w-4.5 border-2 border-white/35 border-t-white rounded-full animate-spin" />
            ) : (
              <FileSpreadsheet className="h-4.5 w-4.5" />
            )}
            Exportar Excel (.CSV)
          </button>

          {/* PDF Compiler invocation link */}
          <button
            onClick={handlePrintPDF}
            disabled={exportLoading !== null}
            className="px-4 py-2 bg-indigo-650 hover:bg-indigo-600 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 shadow-sm active:scale-98 disabled:opacity-50"
          >
            {exportLoading === "pdf" ? (
              <div className="h-4.5 w-4.5 border-2 border-white/35 border-t-white rounded-full animate-spin" />
            ) : (
              <Printer className="h-4.5 w-4.5" />
            )}
            Imprimir PDF
          </button>
        </div>
      </div>

      {/* Grid of conversion insights and analytical metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="p-5.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
          <span className="text-xxs font-extrabold text-slate-400 block tracking-widest uppercase">Volume de Clientes</span>
          <h3 className="text-3xl font-black mt-1 text-slate-800 dark:text-white">{clients.filter(c => c.status === "Fechado").length} ativos</h3>
          <p className="text-xxs text-slate-400 mt-1">Sendo {clients.filter(c => c.status === "Lead Novo" || c.status === "Captando").length} novos leads sob diagnóstico.</p>
        </div>

        <div className="p-5.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
          <span className="text-xxs font-extrabold text-slate-400 block tracking-widest uppercase">Conversão Média</span>
          <h3 className="text-3xl font-black mt-1 text-indigo-500">{conversionRate}%</h3>
          <p className="text-xxs text-slate-400 mt-1">Taxa média de fechamento do funil comercial Gency.</p>
        </div>

        <div className="p-5.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
          <span className="text-xxs font-extrabold text-slate-400 block tracking-widest uppercase">Faturamento Líquido</span>
          <h3 className="text-3xl font-black mt-1 text-slate-800 dark:text-white">{formatBRL(totalSales)}</h3>
          <p className="text-xxs text-emerald-500 font-semibold">{formatBRL(totalCollected)} liquidados em conta.</p>
        </div>

        <div className="p-5.5 bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
          <span className="text-xxs font-extrabold text-slate-400 block tracking-widest uppercase">Eficiência de Delivery</span>
          <h3 className="text-3xl font-black mt-1 text-emerald-500">{projects.length > 0 ? Math.round((completedProjects / projects.length) * 100) : 0}%</h3>
          <p className="text-xxs text-slate-400 mt-1">Proporção de projetos fechados entregues em dia.</p>
        </div>
      </div>

      {/* Advanced tables for Nicho and Service Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 print:block print:space-y-6">
        
        {/* Nicho breakdown table layout */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
          <h3 className="text-sm font-bold text-slate-850 dark:text-white mb-4 uppercase tracking-wider flex items-center gap-1.5">
            <Layers className="h-4 w-4 text-indigo-500" />
            Análise Financeira por Nicho Econômico
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 text-xxs font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Nicho</th>
                  <th className="py-2.5 px-3 text-center">Registrados</th>
                  <th className="py-2.5 px-3 text-right">Faturamento Contratado</th>
                  <th className="py-2.5 px-3 text-right">Total Liquidado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40 font-mono text-slate-650 dark:text-slate-350">
                {sortedNichos.map(n => (
                  <tr key={n.name} className="hover:bg-slate-50/40">
                    <td className="py-3 px-3 font-sans font-bold text-slate-700 dark:text-slate-300">{n.name}</td>
                    <td className="py-3 px-3 text-center text-slate-500">{n.count} {n.count === 1 ? "lead" : "leads"}</td>
                    <td className="py-3 px-3 text-right text-slate-800 dark:text-white font-extrabold">{formatBRL(n.totalContract)}</td>
                    <td className="py-3 px-3 text-right text-emerald-500 font-semibold">{formatBRL(n.collected)}</td>
                  </tr>
                ))}
                {sortedNichos.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 font-sans">Nenhum nicho com faturamento ativo.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Service breakdown table layout */}
        <div className="bg-white dark:bg-slate-800 p-5 rounded-2xl border border-slate-100 dark:border-slate-700/60 shadow-xxs">
          <h3 className="text-sm font-bold text-slate-855 dark:text-white mb-4 uppercase tracking-wider flex items-center gap-1.5">
            <PieChart className="h-4 w-4 text-emerald-500" />
            Geração de Receita por Categoria de Serviço
          </h3>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 text-slate-400 text-xxs font-bold uppercase tracking-wider">
                  <th className="py-2.5 px-3">Especificação Serviço</th>
                  <th className="py-2.5 px-3 text-center">Faturas Lançadas</th>
                  <th className="py-2.5 px-3 text-right">Faturamento Total</th>
                  <th className="py-2.5 px-3 text-right">Proporção Caixa</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-700/40 font-mono text-slate-650 dark:text-slate-300">
                {sortedServices.map(s => {
                  const propPct = totalSales > 0 ? Math.round((s.value / totalSales) * 100) : 0;
                  return (
                    <tr key={s.name} className="hover:bg-slate-50/40">
                      <td className="py-3 px-3 font-sans font-semibold text-slate-700 dark:text-slate-300">{s.name}</td>
                      <td className="py-3 px-3 text-center text-slate-500">{s.count} faturas</td>
                      <td className="py-3 px-3 text-right text-slate-800 dark:text-white font-extrabold">{formatBRL(s.value)}</td>
                      <td className="py-3 px-3 text-right font-sans">
                        <span className="inline-block bg-indigo-50 dark:bg-slate-900 p-0.5 px-2 text-indigo-600 dark:text-indigo-400 font-bold rounded text-xxs">
                          {propPct}%
                        </span>
                      </td>
                    </tr>
                  );
                })}
                {sortedServices.length === 0 && (
                  <tr>
                    <td colSpan={4} className="py-8 text-center text-slate-400 font-sans">Sem faturas de serviços emitidas no ledger.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

      </div>

    </div>
  );
}
