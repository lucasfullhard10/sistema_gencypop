import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { initializeApp } from "firebase/app";
import { getFirestore, doc, getDoc, setDoc } from "firebase/firestore";
import { 
  Client, Project, FinancialRecord, FollowUpSchedule, 
  SystemNotification, SystemConfig, User, CRMStatus, ProjectStatus, PaymentStatus, PaymentMethod 
} from "./src/types";

const app = express();
const PORT = 3000;

// Set up extreme upload limit for handling PDF, images, logs, logos, and briefs as Base64 easily.
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

const DB_PATH = path.join(process.cwd(), "db.json");
const UPLOADS_DIR = path.join(process.cwd(), "uploads");

// Enforce uploads directory existence
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// Serve uploaded files statically
app.use("/uploads", express.static(UPLOADS_DIR));

// Create a simple mock session memory. In a clean local SPA/Container context, keeping the active session in memory
// or cookie is perfect. Let's maintain session states inside db or memory.
let activeSessions: { [token: string]: User } = {};

// Default initial DB configuration if db.json does not exist.
const DEFAULT_CONFIG: SystemConfig = {
  companyName: "GencyPop CRM Pro",
  themeColor: "indigo",
  nichos: [
    "Barbearias", "Salões Femininos", "Oficinas", "Mecânicas", "Auto Elétricas", 
    "Lojas de Roupas", "Lojas de Sapatos", "Mercados", "Supermercados", "Advogados", 
    "Psicólogos", "Dentistas", "Clínicas", "Academias", "Imobiliárias", 
    "Restaurantes", "Lanchonetes", "Prestadores de Serviços", "Outros"
  ],
  servicos: [
    "Site Institucional", "Landing Page", "Loja Virtual", "Google Meu Negócio", 
    "Automações", "Chatbots", "Tráfego Pago", "Consultoria", "Outros"
  ],
  responsáveis: ["Carlos Gency", "Ana Pop", "Vitor Comercial", "Helena Financeiro"]
};

// Seed initial clients so database is robust, authentic, and immediately interactive
const INITIAL_CLIENTS: Client[] = [
  {
    id: "cli-101",
    nomeFantasia: "Barbearia Don Corleone",
    razaoSocial: "Don Corleone Barbearia Ltda",
    cpf: "",
    cnpj: "42.119.532/0001-92",
    nomeResponsavel: "Vincenzo Corleone",
    telefone: "(11) 98888-7711",
    whatsApp: "(11) 98888-7711",
    email: "contato@doncorleonebarber.com.br",
    instagram: "@doncorleone_barber",
    facebook: "",
    website: "https://doncorleonebarber.com.br",
    logradouro: "Av. Paulista",
    numero: "1200",
    bairro: "Bela Vista",
    cidade: "São Paulo",
    estado: "SP",
    cep: "01310-100",
    dataCadastro: "2026-04-10T10:00:00Z",
    origemLead: "Google Adwords",
    observacoes: "Cliente busca otimização no fluxo de agendamento online e campanhas de remarketing recorrentes.",
    status: "Fechado",
    responsavelAtendimento: "Carlos Gency",
    nicho: "Barbearias",
    anexos: [
      {
        id: "att-1",
        name: "Contrato_Assinado_Corleone.pdf",
        fileSize: "1.4 MB",
        uploadedAt: "2026-04-12T14:30:00Z",
        url: "/uploads/contrato_modelo.pdf",
        type: "application/pdf"
      }
    ],
    historico: [
      {
        id: "int-1",
        date: "2026-04-10T10:15:00Z",
        type: "WhatsApp",
        content: "Primeiro contato via WhatsApp respondendo à campanha de Automações para agendamentos.",
        author: "Vitor Comercial"
      },
      {
        id: "int-2",
        date: "2026-04-11T15:00:00Z",
        type: "Reunião",
        content: "Reunião de diagnóstico comercial. Proposta elaborada contemplando Automação WhatsApp + Landing Page.",
        author: "Vitor Comercial"
      },
      {
        id: "int-3",
        date: "2026-04-12T11:00:00Z",
        type: "Proposta",
        content: "Proposta apresentada e aceita pelo Vincenzo. Valor total fechado R$ 4.500.",
        author: "Carlos Gency"
      }
    ]
  },
  {
    id: "cli-102",
    nomeFantasia: "Clínica Harmonya",
    razaoSocial: "Harmonya Odontologia & Estética S/S",
    cpf: "",
    cnpj: "18.394.002/0001-04",
    nomeResponsavel: "Dra. Letícia Neves",
    telefone: "(21) 97112-4455",
    whatsApp: "(21) 97112-4455",
    email: "leticia@clinicaharmonya.com.br",
    instagram: "@clinica_harmonya",
    facebook: "",
    website: "https://clinicaharmonya.com.br",
    logradouro: "Av. das Américas",
    numero: "500",
    bairro: "Barra da Tijuca",
    cidade: "Rio de Janeiro",
    estado: "RJ",
    cep: "22640-100",
    dataCadastro: "2026-05-02T13:40:00Z",
    origemLead: "Instagram Orgânico",
    observacoes: "Precisa de Loja Virtual para venda de cosméticos exclusivos e tráfego pago focado em harmonização facial.",
    status: "Negociação",
    responsavelAtendimento: "Ana Pop",
    nicho: "Clínicas",
    anexos: [],
    historico: [
      {
        id: "int-4",
        date: "2026-05-02T14:00:00Z",
        type: "Comentário",
        content: "Interesse captado através de direct. Enviado fone para contato comercial.",
        author: "Ana Pop"
      },
      {
        id: "int-5",
        date: "2026-05-05T10:00:00Z",
        type: "Chamada",
        content: "Ligação para colher briefing estendido. Cliente explicou o mix de produtos e os tratamentos estéticos.",
        author: "Ana Pop"
      }
    ]
  },
  {
    id: "cli-103",
    nomeFantasia: "Oficina Turbo Car",
    razaoSocial: "Mecânica Automotiva Turbo Car Ltda",
    cpf: "",
    cnpj: "22.455.101/0001-30",
    nomeResponsavel: "Marcos Rogério",
    telefone: "(19) 3254-8899",
    whatsApp: "(19) 99122-8877",
    email: "contato@turbocarmecanica.com.br",
    instagram: "@turbocar_cambinas",
    facebook: "turbocar.oficial",
    website: "https://turbocarmecanica.com.br",
    logradouro: "Rua Francisco Glicério",
    numero: "2350",
    bairro: "Centro",
    cidade: "Campinas",
    estado: "SP",
    cep: "13012-000",
    dataCadastro: "2026-05-18T09:15:00Z",
    origemLead: "Indicação de Cliente",
    observacoes: "Quer reformular o Google Meu Negócio e automatizar o atendimento por Chatbots para orçamentos de freio e suspensão.",
    status: "Proposta Enviada",
    responsavelAtendimento: "Vitor Comercial",
    nicho: "Oficinas",
    anexos: [],
    historico: [
      {
        id: "int-6",
        date: "2026-05-18T09:30:00Z",
        type: "WhatsApp",
        content: "Lead vindo através da indicação do Vincenzo. Orçamento inicial para Google Meu Negócio e Chatbots.",
        author: "Vitor Comercial"
      }
    ]
  },
  {
    id: "cli-104",
    nomeFantasia: "Restaurante Sabor & Arte",
    razaoSocial: "Sabor & Arte Alimentos Ltda",
    cpf: "",
    cnpj: "31.258.963/0001-77",
    nomeResponsavel: "Chef Amanda Silva",
    telefone: "(31) 3456-7890",
    whatsApp: "(31) 98765-4321",
    email: "contato@saborearte.com.br",
    instagram: "@saborearte_bh",
    facebook: "",
    website: "https://saboreartebh.com.br",
    logradouro: "Rua da Bahia",
    numero: "1450",
    bairro: "Lourdes",
    cidade: "Belo Horizonte",
    estado: "MG",
    cep: "30160-011",
    dataCadastro: "2026-03-01T15:20:00Z",
    origemLead: "Busca Orgânica",
    observacoes: "Velho conhecido do bairro. Fechou site institucional e tráfego pago regional.",
    status: "Fechado",
    responsavelAtendimento: "Carlos Gency",
    nicho: "Restaurantes",
    anexos: [],
    historico: [
      {
        id: "int-7",
        date: "2026-03-01T16:00:00Z",
        type: "WhatsApp",
        content: "Primeira conversa sobre presença digital em BH.",
        author: "Vitor Comercial"
      }
    ]
  },
  {
    id: "cli-105",
    nomeFantasia: "Supermercado Compre Bem",
    razaoSocial: "Varejista Compre Bem Alimentos Eireli",
    cpf: "",
    cnpj: "09.876.543/0001-21",
    nomeResponsavel: "Roberto Antunes",
    telefone: "(11) 3211-5000",
    whatsApp: "(11) 97766-5050",
    email: "comercial@comprebemvendas.com.br",
    instagram: "@comprebem_mercado",
    facebook: "",
    website: "https://comprebemmercado.com.br",
    logradouro: "Av. Celso Garcia",
    numero: "3400",
    bairro: "Tatuapé",
    cidade: "São Paulo",
    estado: "SP",
    cep: "03064-000",
    dataCadastro: "2026-01-15T08:00:00Z",
    origemLead: "Tráfego Outbound",
    observacoes: "Fechou projeto robusto de consultoria de marketing integrada com painéis digitais.",
    status: "Fechado",
    responsavelAtendimento: "Ana Pop",
    nicho: "Supermercados",
    anexos: [],
    historico: []
  },
  {
    id: "cli-106",
    nomeFantasia: "Vitor Advocacia Integrada",
    razaoSocial: "Vitor Advogados Associados SP",
    cpf: "",
    cnpj: "44.550.221/0001-15",
    nomeResponsavel: "Dr. Vitor Mendes",
    telefone: "(11) 3044-5001",
    whatsApp: "(11) 99990-4444",
    email: "vitor@mendesadvocacia.com.br",
    instagram: "@vitormendes_adv",
    facebook: "",
    website: "https://mendesadvocacia.com.br",
    logradouro: "Av. Brigadeiro Luis Antônio",
    numero: "2500",
    bairro: "Jardins",
    cidade: "São Paulo",
    estado: "SP",
    cep: "01402-000",
    dataCadastro: "2026-05-10T11:00:00Z",
    origemLead: "Google Adwords",
    observacoes: "Necessita deLanding Page rápida e de alta conversão para o setor de Direito Previdenciário.",
    status: "Lead Novo",
    responsavelAtendimento: "Vitor Comercial",
    nicho: "Advogados",
    anexos: [],
    historico: []
  }
];

const INITIAL_PROJECTS: Project[] = [
  {
    id: "proj-1",
    clientId: "cli-101",
    clientName: "Barbearia Don Corleone",
    name: "Automação WhatsApp & Agendador",
    tipo: "Automações",
    status: "Concluído",
    progresso: 100,
    dataInicio: "2026-04-15",
    dataEntrega: "2026-05-05",
    responsavel: "Carlos Gency",
    observacoes: "Integração via API da Barbearia Don Corleone concluída e rodando perfeito com notificações."
  },
  {
    id: "proj-2",
    clientId: "cli-101",
    clientName: "Barbearia Don Corleone",
    name: "Acelerador de Tráfego Local",
    tipo: "Tráfego Pago",
    status: "Em Desenvolvimento",
    progresso: 65,
    dataInicio: "2026-04-15",
    dataEntrega: "2026-07-15",
    responsavel: "Carlos Gency",
    observacoes: "Google Ads ativo. Otimização de raio de 5km rendendo excelentes taxas de reservas."
  },
  {
    id: "proj-3",
    clientId: "cli-104",
    clientName: "Restaurante Sabor & Arte",
    name: "Site Institucional Delivery Integrado",
    tipo: "Site Institucional",
    status: "Em Desenvolvimento",
    progresso: 40,
    dataInicio: "2026-05-10",
    dataEntrega: "2026-06-25",
    responsavel: "Carlos Gency",
    observacoes: "Primeiro feedback de Wireframes colhido. Começando o desenvolvimento funcional."
  },
  {
    id: "proj-4",
    clientId: "cli-105",
    clientName: "Supermercado Compre Bem",
    name: "Consultoria Omnichannel Gency",
    tipo: "Consultoria",
    status: "Aguardando Cliente",
    progresso: 20,
    dataInicio: "2026-02-10",
    dataEntrega: "2026-08-10",
    responsavel: "Ana Pop",
    observacoes: "Aguardando aprovação das diretrizes do rebranding por parte da diretoria Compre Bem."
  }
];

const INITIAL_FINANCIAL: FinancialRecord[] = [
  {
    id: "fin-1",
    clientId: "cli-101",
    clientName: "Barbearia Don Corleone",
    servico: "Automações & Tráfego Local",
    valorContrato: 4500,
    valorRecebido: 3000,
    parcelas: 3,
    dataVencimento: "2026-06-15",
    formaPagamento: "PIX",
    status: "Pendente"
  },
  {
    id: "fin-2",
    clientId: "cli-104",
    clientName: "Restaurante Sabor & Arte",
    servico: "Site Institucional & Tráfego",
    valorContrato: 6000,
    valorRecebido: 6000,
    parcelas: 2,
    dataVencimento: "2026-05-10",
    formaPagamento: "Boleto",
    status: "Pago"
  },
  {
    id: "fin-3",
    clientId: "cli-105",
    clientName: "Supermercado Compre Bem",
    servico: "Consultoria Omnichannel",
    valorContrato: 15000,
    valorRecebido: 5000,
    parcelas: 6,
    dataVencimento: "2026-04-30",
    formaPagamento: "Transferência",
    status: "Atrasado"
  }
];

const INITIAL_FOLLOWUPS: FollowUpSchedule[] = [
  {
    id: "fup-1",
    clientId: "cli-102",
    clientName: "Clínica Harmonya",
    tipo: "Reunião",
    dataHora: "2026-06-03T14:00",
    titulo: "Apresentação da Proposta de Tráfego",
    descricao: "Explicar orçamento mensal ideal e estimativa de leads captados no Rio.",
    realizado: false,
    responsavel: "Ana Pop"
  },
  {
    id: "fup-2",
    clientId: "cli-103",
    clientName: "Oficina Turbo Car",
    tipo: "Chamada",
    dataHora: "2026-06-05T10:30",
    titulo: "Follow-up do Orçamento",
    descricao: "Confirmar se o Marcos quer incluir gerenciamento do Google Maps na LP.",
    realizado: false,
    responsavel: "Vitor Comercial"
  }
];

const INITIAL_NOTIFICATIONS: SystemNotification[] = [
  {
    id: "not-1",
    clientId: "cli-103",
    title: "Alerta: Sem contato!",
    message: "O cliente Oficina Turbo Car está na etapa de Proposta Enviada e não recebe contatos há 7 dias.",
    type: "warning",
    createdAt: "2026-06-01T08:00:00Z",
    read: false
  },
  {
    id: "not-2",
    clientId: "cli-105",
    title: "Alerta de Atraso Financeiro",
    message: "Supermercado Compre Bem possui fatura de R$ 2.500 no status Atrasado desde 30 de abril.",
    type: "warning",
    createdAt: "2026-05-15T09:00:00Z",
    read: false
  }
];

// Seed standard Users
const USERS: User[] = [
  { id: "u-master", username: "gencypopmiranda", name: "GencyPop Master (Miranda)", email: "gencypopmiranda@gency.com", role: "Admin", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop", password: "mirandagency2026" },
  { id: "u-1", username: "admin", name: "Carlos Gency (CEO)", email: "admin@gencypop.com", role: "Admin", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop", password: "gencypop2026" },
  { id: "u-2", username: "comercial", name: "Vitor Comercial", email: "comercial@gencypop.com", role: "Comercial", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop", password: "gencypop2026" },
  { id: "u-3", username: "projetos", name: "Ana Pop (Projetos)", email: "projetos@gencypop.com", role: "Projeto", avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop", password: "gencypop2026" },
  { id: "u-4", username: "financeiro", name: "Helena Financeiro", email: "financeiro@gencypop.com", role: "Financeiro", avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&auto=format&fit=crop", password: "gencypop2026" }
];

export interface FullDB {
  config: SystemConfig;
  clients: Client[];
  projects: Project[];
  financial: FinancialRecord[];
  followups: FollowUpSchedule[];
  notifications: SystemNotification[];
  users: User[];
}

// Initialize Firebase and Firestore
let dbFirestore: any = null;
let cachedDB: FullDB | null = null;

try {
  const firebaseConfigPath = path.join(process.cwd(), "firebase-applet-config.json");
  if (fs.existsSync(firebaseConfigPath)) {
    const configData = JSON.parse(fs.readFileSync(firebaseConfigPath, "utf-8"));
    const firebaseApp = initializeApp(configData);
    dbFirestore = getFirestore(firebaseApp, configData.firestoreDatabaseId);
    console.log("Firebase initialized successfully on server. Database ID:", configData.firestoreDatabaseId);
  } else {
    console.warn("firebase-applet-config.json not found. Falling back to local db.json without cloud sync.");
  }
} catch (error) {
  console.error("Failed to initialize Firebase:", error);
}

export async function syncFromFirestore() {
  if (!dbFirestore) return;
  try {
    console.log("Syncing database from Firestore...");
    const docRef = doc(dbFirestore, "system", "gency_db");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as FullDB;
      if (data && data.clients) {
        cachedDB = data;
        // Also save to local db.json for fallback
        fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2), "utf-8");
        console.log("Successfully synced database from cloud Firestore!");
        return;
      }
    }
    console.log("No existing database document found in cloud Firestore. Storing initial record on next save.");
  } catch (error) {
    console.error("Error syncing from Firestore:", error);
  }
}

function loadDB(): FullDB {
  if (cachedDB) {
    return cachedDB;
  }
  try {
    if (fs.existsSync(DB_PATH)) {
      const raw = fs.readFileSync(DB_PATH, "utf-8");
      const parsed = JSON.parse(raw) as FullDB;
      if (!parsed.users) parsed.users = [];
      if (!parsed.users.some(u => u.id === "u-master")) {
        parsed.users.unshift(USERS[0]); // inject u-master at the top
      }
      if (parsed.users && parsed.users.length > 0) {
        parsed.config.responsáveis = parsed.users.map(u => u.name);
      }
      fs.writeFileSync(DB_PATH, JSON.stringify(parsed, null, 2), "utf-8");
      cachedDB = parsed;
      return parsed;
    }
  } catch (err) {
    console.error("Error reading database file, resetting to initial seed", err);
  }

  // Create database file with full initial mock data set
  const initialDB: FullDB = {
    config: DEFAULT_CONFIG,
    clients: INITIAL_CLIENTS,
    projects: INITIAL_PROJECTS,
    financial: INITIAL_FINANCIAL,
    followups: INITIAL_FOLLOWUPS,
    notifications: INITIAL_NOTIFICATIONS,
    users: USERS
  };
  cachedDB = initialDB;
  saveDB(initialDB);
  return initialDB;
}

function saveDB(dbData: FullDB) {
  cachedDB = dbData;
  try {
    fs.writeFileSync(DB_PATH, JSON.stringify(dbData, null, 2), "utf-8");
  } catch (err) {
    console.error("Failed to write to database file", err);
  }

  if (dbFirestore) {
    const docRef = doc(dbFirestore, "system", "gency_db");
    setDoc(docRef, dbData).then(() => {
      console.log("Successfully saved database back to Firestore.");
    }).catch((err) => {
      console.error("Failed to async save database to Firestore:", err);
    });
  }
}

// ----------------------------------------------------
// API ENDPOINTS
// ----------------------------------------------------

// Support pre-built simple middleware to check credentials
const getSessionUser = (req: express.Request): User | null => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token && activeSessions[token]) {
    return activeSessions[token];
  }
  return null;
};

// Authentication routes
app.post("/api/auth/login", (req, res) => {
  const { username, password } = req.body;
  
  // Accept standard credentials: admin/gencypop2026, etc.
  const db = loadDB();
  const allUsers = [...(db.users || []), ...USERS];
  const matchedUser = allUsers.find(u => 
    u.username === username || u.email === username
  );

  if (matchedUser) {
    const requiredPassword = matchedUser.password || "gencypop2026";
    if (password === requiredPassword) {
      const token = `session_token_${Math.random().toString(36).substr(2, 9)}`;
      activeSessions[token] = matchedUser;
      return res.json({ success: true, token, user: matchedUser });
    }
  }

  // Fallback dev access - permit logging in under arbitrary names easily
  if (username && password === "123") {
    const matchedUserDev = allUsers.find(u => u.username === username) || allUsers[0];
    const token = `session_token_${Math.random().toString(36).substr(2, 9)}`;
    activeSessions[token] = matchedUserDev;
    return res.json({ success: true, token, user: matchedUserDev });
  }

  return res.status(401).json({ success: false, message: "Credenciais inválidas. Verifique seu login e senha corporativa." });
});

app.post("/api/auth/google", (req, res) => {
  const { email, name, picture } = req.body;
  if (!email) {
    return res.status(400).json({ success: false, message: "E-mail do Google é obrigatório" });
  }

  // Find or create user
  const emailLower = email.toLowerCase();
  let matchedUser = USERS.find(u => u.email.toLowerCase() === emailLower);

  if (!matchedUser) {
    matchedUser = {
      id: `u-${Date.now()}`,
      username: email.split("@")[0],
      name: name || "Colaborador Google",
      email: email,
      role: "Comercial", // Default role
      avatarUrl: picture || "https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=120"
    };
    // Persist this temporary oauth user during system runtime
    USERS.push(matchedUser);
  }

  const token = `session_token_${Math.random().toString(36).substr(2, 9)}`;
  activeSessions[token] = matchedUser;
  return res.json({ success: true, token, user: matchedUser });
});

app.get("/api/auth/session", (req, res) => {
  const user = getSessionUser(req);
  if (user) {
    return res.json({ success: true, user });
  }
  return res.status(401).json({ success: false, message: "Sessão inválida" });
});

app.post("/api/auth/logout", (req, res) => {
  const token = req.headers.authorization?.replace("Bearer ", "");
  if (token) {
    delete activeSessions[token];
  }
  return res.json({ success: true });
});

// Configure client endpoints
app.get("/api/clients", (req, res) => {
  const db = loadDB();
  return res.json(db.clients);
});

app.post("/api/clients", (req, res) => {
  const db = loadDB();
  const cData = req.body;
  
  const newClient: Client = {
    ...cData,
    id: `cli-${Date.now()}`,
    dataCadastro: new Date().toISOString(),
    anexos: cData.anexos || [],
    historico: cData.historico || []
  };

  db.clients.push(newClient);
  saveDB(db);
  return res.status(201).json(newClient);
});

app.put("/api/clients/:id", (req, res) => {
  const db = loadDB();
  const index = db.clients.findIndex(c => c.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: "Cliente não localizado" });
  }

  // Preserve history & attachments if not overridden
  const existingClient = db.clients[index];
  const updatedClient = {
    ...existingClient,
    ...req.body,
    id: existingClient.id // lock ID
  };

  db.clients[index] = updatedClient;
  saveDB(db);
  return res.json(updatedClient);
});

app.delete("/api/clients/:id", (req, res) => {
  const db = loadDB();
  db.clients = db.clients.filter(c => c.id !== req.params.id);
  // Optional cascade delete or integrity is perfect for high fidelity CRM
  db.projects = db.projects.filter(p => p.clientId !== req.params.id);
  db.financial = db.financial.filter(f => f.clientId !== req.params.id);
  db.followups = db.followups.filter(f => f.clientId !== req.params.id);
  saveDB(db);
  return res.json({ success: true });
});

// Interactions & Comments adding
app.post("/api/clients/:id/interactions", (req, res) => {
  const db = loadDB();
  const client = db.clients.find(c => c.id === req.params.id);
  if (!client) {
    return res.status(404).json({ message: "Cliente não localizado" });
  }

  const { type, content, author } = req.body;
  const newInteraction = {
    id: `int-${Date.now()}`,
    date: new Date().toISOString(),
    type: type || "Comentário",
    content,
    author: author || "Gency Team"
  };

  client.historico = [newInteraction, ...client.historico];
  // Auto update last contact date
  client.lastContactDate = new Date().toISOString();

  saveDB(db);
  return res.status(201).json(newInteraction);
});

// Mock attachment upload as Base64 to save real files
app.post("/api/clients/:id/attachments", (req, res) => {
  const db = loadDB();
  const client = db.clients.find(c => c.id === req.params.id);
  if (!client) {
    return res.status(404).json({ message: "Cliente não localizado" });
  }

  const { name, base64Data, type, sizeStr } = req.body;
  if (!name || !base64Data) {
    return res.status(400).json({ message: "Nome do arquivo e base64Data são necessários." });
  }

  try {
    // Decode base64 and write real file
    const cleanBase64 = base64Data.replace(/^data:.*;base64,/, "");
    const buffer = Buffer.from(cleanBase64, "base64");
    
    const fileExt = path.extname(name);
    const fileNameOnDisk = `file_${Date.now()}_${Math.floor(Math.random() * 1000)}${fileExt}`;
    const filePath = path.join(UPLOADS_DIR, fileNameOnDisk);
    
    fs.writeFileSync(filePath, buffer);

    const relativeUrl = `/uploads/${fileNameOnDisk}`;
    const newAttachment = {
      id: `att-${Date.now()}`,
      name,
      fileSize: sizeStr || "Desconhecido",
      uploadedAt: new Date().toISOString(),
      url: relativeUrl,
      type: type || "application/octet-stream"
    };

    client.anexos = [newAttachment, ...client.anexos];
    saveDB(db);
    return res.status(201).json(newAttachment);
  } catch (err) {
    console.error("Error writing attachment to disk:", err);
    return res.status(500).json({ message: "Falha ao gravar arquivo em disco" });
  }
});

// Configure projects endpoints
app.get("/api/projects", (req, res) => {
  const db = loadDB();
  return res.json(db.projects);
});

app.post("/api/projects", (req, res) => {
  const db = loadDB();
  const pData = req.body;

  const newProject: Project = {
    ...pData,
    id: `proj-${Date.now()}`,
    progresso: Number(pData.progresso) || 0
  };

  db.projects.push(newProject);
  saveDB(db);
  return res.status(201).json(newProject);
});

app.put("/api/projects/:id", (req, res) => {
  const db = loadDB();
  const index = db.projects.findIndex(p => p.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: "Projeto não localizado" });
  }

  const updatedProject = {
    ...db.projects[index],
    ...req.body,
    id: db.projects[index].id,
    progresso: Number(req.body.progresso) !== undefined ? Number(req.body.progresso) : db.projects[index].progresso
  };

  db.projects[index] = updatedProject;
  saveDB(db);
  return res.json(updatedProject);
});

app.delete("/api/projects/:id", (req, res) => {
  const db = loadDB();
  db.projects = db.projects.filter(p => p.id !== req.params.id);
  saveDB(db);
  return res.json({ success: true });
});

// Configure financial endpoints
app.get("/api/financial", (req, res) => {
  const db = loadDB();
  return res.json(db.financial);
});

app.post("/api/financial", (req, res) => {
  const db = loadDB();
  const fData = req.body;

  const newRecord: FinancialRecord = {
    ...fData,
    id: `fin-${Date.now()}`,
    valorContrato: Number(fData.valorContrato) || 0,
    valorRecebido: Number(fData.valorRecebido) || 0,
    parcelas: Number(fData.parcelas) || 1
  };

  db.financial.push(newRecord);
  saveDB(db);
  return res.status(201).json(newRecord);
});

app.put("/api/financial/:id", (req, res) => {
  const db = loadDB();
  const index = db.financial.findIndex(f => f.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: "Fatura ou contrato não encontrado" });
  }

  const updatedRecord = {
    ...db.financial[index],
    ...req.body,
    id: db.financial[index].id,
    valorContrato: Number(req.body.valorContrato) !== undefined ? Number(req.body.valorContrato) : db.financial[index].valorContrato,
    valorRecebido: Number(req.body.valorRecebido) !== undefined ? Number(req.body.valorRecebido) : db.financial[index].valorRecebido,
    parcelas: Number(req.body.parcelas) !== undefined ? Number(req.body.parcelas) : db.financial[index].parcelas
  };

  db.financial[index] = updatedRecord;
  saveDB(db);
  return res.json(updatedRecord);
});

app.delete("/api/financial/:id", (req, res) => {
  const db = loadDB();
  db.financial = db.financial.filter(f => f.id !== req.params.id);
  saveDB(db);
  return res.json({ success: true });
});

// Configure followups schedules
app.get("/api/followups", (req, res) => {
  const db = loadDB();
  return res.json(db.followups);
});

app.post("/api/followups", (req, res) => {
  const db = loadDB();
  const fUp = req.body;

  const newFollowup: FollowUpSchedule = {
    ...fUp,
    id: `fup-${Date.now()}`,
    realizado: fUp.realizado || false
  };

  db.followups.push(newFollowup);
  saveDB(db);
  return res.status(201).json(newFollowup);
});

app.put("/api/followups/:id", (req, res) => {
  const db = loadDB();
  const index = db.followups.findIndex(f => f.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: "Tarefa de follow-up não encontrada" });
  }

  const updatedFollowup = {
    ...db.followups[index],
    ...req.body,
    id: db.followups[index].id
  };

  db.followups[index] = updatedFollowup;
  saveDB(db);
  return res.json(updatedFollowup);
});

app.delete("/api/followups/:id", (req, res) => {
  const db = loadDB();
  db.followups = db.followups.filter(f => f.id !== req.params.id);
  saveDB(db);
  return res.json({ success: true });
});

// Notifications
app.get("/api/notifications", (req, res) => {
  const db = loadDB();
  // Filter and auto generate temporal warnings for inactive clients
  const now = new Date();
  const inactiveWarnings: SystemNotification[] = [];

  db.clients.forEach(c => {
    // Use lastContactDate if exists, else dataCadastro
    const refDateStr = c.lastContactDate || c.dataCadastro;
    const refDate = new Date(refDateStr);
    const diffDays = Math.floor((now.getTime() - refDate.getTime()) / (1000 * 60 * 60 * 24));
    
    if (diffDays >= 7 && c.status !== "Fechado" && c.status !== "Perdido") {
      const match = db.notifications.find(n => n.clientId === c.id && n.message.includes(`${diffDays} dias`));
      if (!match) {
        inactiveWarnings.push({
          id: `warn-${c.id}-${diffDays}`,
          clientId: c.id,
          title: `Alerta: Inatividade (${diffDays} dias)`,
          message: `O cliente '${c.nomeFantasia}' está sem contato há ${diffDays} dias na etapa de '${c.status}'.`,
          type: "warning",
          createdAt: now.toISOString(),
          read: false
        });
      }
    }
  });

  // Combine state notifications with reactive ones
  return res.json([...inactiveWarnings, ...db.notifications]);
});

app.post("/api/notifications/clear-all", (req, res) => {
  const db = loadDB();
  db.notifications = [];
  saveDB(db);
  return res.json({ success: true });
});

app.put("/api/notifications/:id/read", (req, res) => {
  const db = loadDB();
  const n = db.notifications.find(not => not.id === req.params.id);
  if (n) {
    n.read = true;
  }
  saveDB(db);
  return res.json({ success: true });
});

// Collaborator/User Endpoints
app.get("/api/users", (req, res) => {
  const db = loadDB();
  return res.json(db.users || []);
});

app.post("/api/users", (req, res) => {
  const db = loadDB();
  const uData = req.body;
  if (!db.users) db.users = [];
  
  const newUser = {
    ...uData,
    id: `u-${Date.now()}`,
    username: uData.username || uData.name.toLowerCase().replace(/ /g, "")
  };
  
  db.users.push(newUser);
  
  // Sync changed name in config.responsáveis so they can be assigned to clients & projects immediately
  if (newUser.name && !db.config.responsáveis.includes(newUser.name)) {
    db.config.responsáveis.push(newUser.name);
  }
  
  saveDB(db);
  return res.status(201).json(newUser);
});

app.put("/api/users/:id", (req, res) => {
  const db = loadDB();
  if (!db.users) db.users = [];
  const index = db.users.findIndex(u => u.id === req.params.id);
  if (index === -1) {
    return res.status(404).json({ message: "Usuário não localizado" });
  }

  const oldName = db.users[index].name;
  const updatedUser = {
    ...db.users[index],
    ...req.body,
    id: db.users[index].id // lock ID
  };

  db.users[index] = updatedUser;

  // Sync changed name in config.responsáveis so they can be assigned to clients & projects immediately
  if (updatedUser.name && updatedUser.name !== oldName) {
    db.config.responsáveis = db.config.responsáveis.map(r => r === oldName ? updatedUser.name : r);
    if (!db.config.responsáveis.includes(updatedUser.name)) {
      db.config.responsáveis.push(updatedUser.name);
    }
  }

  saveDB(db);
  return res.json(updatedUser);
});

app.delete("/api/users/:id", (req, res) => {
  const db = loadDB();
  if (!db.users) db.users = [];
  const user = db.users.find(u => u.id === req.params.id);
  
  if (user) {
    // Optionally also remove from system responsibles list
    db.config.responsáveis = db.config.responsáveis.filter(r => r !== user.name);
  }
  
  db.users = db.users.filter(u => u.id !== req.params.id);
  saveDB(db);
  return res.json({ success: true });
});

// Configs Endpoint
app.get("/api/config", (req, res) => {
  const db = loadDB();
  return res.json(db.config);
});

app.post("/api/config", (req, res) => {
  const db = loadDB();
  db.config = {
    ...db.config,
    ...req.body
  };
  saveDB(db);
  return res.json(db.config);
});

// Start checking the actual local time and bootstrap
console.log("Database initialized. Seeding check complete.");

export async function startServer() {
  // Sync the database from Firestore first before booting services or loading
  await syncFromFirestore();
  loadDB();

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    // Serve client production bundle
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`GencyPop CRM Pro Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
