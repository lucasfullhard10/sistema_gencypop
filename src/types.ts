export type CRMStatus = 'Captando' | 'Lead Novo' | 'Primeiro Contato' | 'Interessado' | 'Proposta Enviada' | 'Negociação' | 'Fechado' | 'Perdido';

export type ProjectStatus = 'Não Iniciado' | 'Em Desenvolvimento' | 'Aguardando Cliente' | 'Em Revisão' | 'Concluído' | 'Cancelado';

export type PaymentStatus = 'Pago' | 'Pendente' | 'Atrasado';

export type PaymentMethod = 'PIX' | 'Cartão' | 'Dinheiro' | 'Transferência' | 'Boleto';

export type UserRole = 'Admin' | 'Comercial' | 'Projeto' | 'Financeiro';

export interface User {
  id: string;
  username: string;
  name: string;
  email: string;
  role: UserRole;
  avatarUrl?: string;
  responsibility?: string;
  password?: string;
}

export interface ClientInteraction {
  id: string;
  date: string;
  type: 'Comentário' | 'E-mail' | 'Reunião' | 'Chamada' | 'Proposta' | 'Contrato' | 'WhatsApp';
  content: string;
  author: string;
}

export interface ClientAttachment {
  id: string;
  name: string;
  fileSize: string;
  uploadedAt: string;
  url: string;
  type: string;
}

export interface Client {
  id: string;
  nomeFantasia: string;
  razaoSocial: string;
  cpf: string;
  cnpj: string;
  nomeResponsavel: string;
  telefone: string;
  whatsApp: string;
  email: string;
  instagram: string;
  facebook: string;
  website: string;
  logradouro: string;
  numero: string;
  bairro: string;
  cidade: string;
  estado: string;
  cep: string;
  dataCadastro: string;
  origemLead: string;
  observacoes: string;
  status: CRMStatus;
  responsavelAtendimento: string;
  nicho: string;
  lastContactDate?: string;
  anexos: ClientAttachment[];
  historico: ClientInteraction[];
}

export interface Project {
  id: string;
  clientId: string;
  clientName: string;
  name: string; // Site Institucional, Landing Page, Loja Virtual, Google Meu Negócio, Automações, Chatbots, Tráfego Pago, Consultoria, Outros
  tipo: string;
  status: ProjectStatus;
  progresso: number; // 0 to 100
  dataInicio: string;
  dataEntrega: string;
  responsavel: string;
  observacoes: string;
}

export interface FinancialRecord {
  id: string;
  clientId: string;
  clientName: string;
  servico: string;
  valorContrato: number;
  valorRecebido: number;
  parcelas: number;
  dataVencimento: string;
  formaPagamento: PaymentMethod;
  status: PaymentStatus;
}

export interface FollowUpSchedule {
  id: string;
  clientId: string;
  clientName: string;
  tipo: 'Reunião' | 'Chamada' | 'Retorno' | 'E-mail';
  dataHora: string;
  titulo: string;
  descricao: string;
  realizado: boolean;
  responsavel: string;
}

export interface SystemNotification {
  id: string;
  clientId?: string;
  title: string;
  message: string;
  type: 'warning' | 'info' | 'success';
  createdAt: string;
  read: boolean;
}

export interface SystemConfig {
  nichos: string[];
  servicos: string[];
  responsáveis: string[];
  themeColor: string; // hex or tailwind class
  companyName: string;
  logoUrl?: string;
}
