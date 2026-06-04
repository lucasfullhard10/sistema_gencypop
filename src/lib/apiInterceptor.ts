import { initializeApp } from "firebase/app";
import { initializeFirestore, doc, getDoc, setDoc, setLogLevel } from "firebase/firestore";

// Set log level to 'error' to completely filter out benign, warning-level stream rotation logs
try {
  setLogLevel("error");
} catch (e) {
  console.warn("Could not set Firestore log level:", e);
}

// Type definitions to match client files and server.ts
interface FullDB {
  config: any;
  clients: any[];
  projects: any[];
  financial: any[];
  followups: any[];
  notifications: any[];
  users: any[];
}

// Inlined Firebase Client configuration to prevent Vite build resolution failures on production hosts
const firebaseConfig = {
  projectId: "herculian-kaleidoscope-k3n78",
  appId: "1:161003707161:web:302a0c362bd3d49ca80388",
  apiKey: "AIzaSyD0qhu7-usfIDwpMVBeexT1_rh-_p3WDiQ",
  authDomain: "herculian-kaleidoscope-k3n78.firebaseapp.com",
  firestoreDatabaseId: "default",
  storageBucket: "herculian-kaleidoscope-k3n78.firebasestorage.app",
  messagingSenderId: "161003707161",
  measurementId: ""
};

// Inlined default database schema model to prevent static json import requirement at build-time
const dbJson: FullDB = {
  config: {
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
    "responsáveis": [
      "GencyPop Master (Miranda)",
      "Carlos Gency (CEO)",
      "Vitor Comercial",
      "Ana Pop (Projetos)",
      "Helena Financeiro"
    ]
  },
  clients: [],
  projects: [],
  financial: [],
  followups: [],
  notifications: [
    {
      id: "notif-initial",
      title: "Boas-vindas ao GencyPop CRM",
      message: "Seu sistema de CRM completo e sincronizado em nuvem foi configurado com sucesso!",
      timestamp: new Date().toISOString(),
      read: false
    }
  ],
  users: [
    { id: "u-master", username: "gencypopmiranda", name: "GencyPop Master (Miranda)", email: "gencypopmiranda@gency.com", role: "Admin", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop", password: "mirandagency2026" },
    { id: "u-1", username: "admin", name: "Carlos Gency (CEO)", email: "admin@gencypop.com", role: "Admin", avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=120&auto=format&fit=crop", password: "gencypop2026" },
    { id: "u-2", username: "comercial", name: "Vitor Comercial", email: "comercial@gencypop.com", role: "Comercial", avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&auto=format&fit=crop", password: "gencypop2026" },
    { id: "u-3", username: "projetos", name: "Ana Pop (Projetos)", email: "projetos@gencypop.com", role: "Projeto", avatarUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&auto=format&fit=crop", password: "gencypop2026" },
    { id: "u-4", username: "financeiro", name: "Helena Financeiro", email: "financeiro@gencypop.com", role: "Financeiro", avatarUrl: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&auto=format&fit=crop", password: "gencypop2026" }
  ]
};

let dbFirestore: any = null;
let activeClientSessions: { [token: string]: any } = {};

// Synchronously detect apiMode using the page's current domain.
// run.app, google.app and localhost are the AI Studio container sandbox environment (Server mode).
// Any other domains (e.g., vercel.app, github.io) indicate a static/Vercel host (Client/Emulator mode).
const isSandbox = 
  typeof window !== "undefined" && (
    window.location.hostname === "localhost" ||
    window.location.hostname === "127.0.0.1" ||
    window.location.hostname.endsWith(".run.app") ||
    window.location.hostname.endsWith(".google.app")
  );

export const apiMode: "server" | "client" = isSandbox ? "server" : "client";

// Synchronously load database from local cache or bundled fallback to ensure 0ms boot/render time
let clientDB: FullDB = (() => {
  try {
    const cached = typeof localStorage !== "undefined" ? localStorage.getItem("gency_db_local_cache") : null;
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && parsed.clients && parsed.users) {
        return parsed as FullDB;
      }
    }
  } catch (e) {
    console.error("Failed to parse cached local DB:", e);
  }
  return JSON.parse(JSON.stringify(dbJson)) as FullDB;
})();

// Try to restore user sessions synchronously from localStorage
try {
  if (typeof localStorage !== "undefined") {
    const savedToken = localStorage.getItem("gencypop_token");
    if (savedToken && clientDB && clientDB.users) {
      const user = clientDB.users.find((u) => u.id === "u-1") || clientDB.users[0];
      activeClientSessions[savedToken] = user;
    }
  }
} catch (e) {
  console.error("Failed to restore initial session on client boot:", e);
}

// Initialize client-side Firebase with secure forceLongPolling to prevent iframe gRPC WebChannel warnings
try {
  const firebaseApp = initializeApp(firebaseConfig);
  dbFirestore = initializeFirestore(firebaseApp, {
    experimentalForceLongPolling: true,
  });
  console.log("Client-side direct Firebase Firestore initialized with 100% stable HTTP Long Polling successfully!");
} catch (error) {
  console.error("Failed to initialize client-side Firebase Firestore:", error);
}

// Function to pull the database from Firestore directly in the background
async function syncClientDBFromFirestore(): Promise<FullDB> {
  if (!dbFirestore) {
    console.warn("Firestore not available client-side, using local in-memory DB.");
    return clientDB;
  }
  try {
    const docRef = doc(dbFirestore, "system", "gency_db");
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
      const data = docSnap.data() as FullDB;
      if (data && data.clients) {
        // Deep merge config and overwrite simple arrays to align fresh additions
        clientDB = data;
        if (typeof localStorage !== "undefined") {
          localStorage.setItem("gency_db_local_cache", JSON.stringify(data));
        }
        console.log("Client-side database synchronized from Firestore successfully!", data.clients.length, "clients.");
        
        // Emit custom broadcast event so any mounted React components (like App.tsx) can re-populate state
        window.dispatchEvent(new CustomEvent("gency-db-updated"));
        return data;
      }
    }
    // If not exists in Firestore, seed with bundled db.json
    console.log("System document not found in Firestore. Seeding Firestore with initial database schema...");
    await setDoc(docRef, dbJson);
    return clientDB;
  } catch (error) {
    console.error("Failed to sync client-side database from Firestore:", error);
    return clientDB;
  }
}

// Function to save client database back to Firestore
async function saveClientDB() {
  if (!clientDB) return;
  
  // Instant local persistence takes 0ms
  try {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem("gency_db_local_cache", JSON.stringify(clientDB));
    }
  } catch (e) {
    console.error("Failed to save to localStorage cache:", e);
  }

  // Asynchronous background firestore write
  if (!dbFirestore) return;
  try {
    const docRef = doc(dbFirestore, "system", "gency_db");
    await setDoc(docRef, clientDB);
    console.log("Client-side database successfully saved back to Firestore!");
  } catch (err) {
    console.error("Error writing client database to Firestore:", err);
  }
}

// Export setupAPIInterceptor for main.tsx. It initiates the background database sync.
export async function setupAPIInterceptor() {
  console.log(`[GencyPop Diagnostics] Running in [${apiMode.toUpperCase()}] mode.`);
  if (apiMode === "client") {
    // Initiate background synchronization with Firestore. This will not freeze the app during boot!
    syncClientDBFromFirestore().then(() => {
      console.log("[GencyPop Interceptor] Initial background synchronization complete.");
    }).catch(err => {
      console.error("[GencyPop Interceptor] Initial background synchronization failed:", err);
    });
  }
}

// Synchronously override fetch. By executing this immediately at the module file level rather than waiting for 
// asynchronous probes, we completely prevent race conditions where some UI fetches trigger before the interceptor registers.
if (apiMode === "client") {
  const originalFetch = window.fetch;
  console.log("[GencyPop Interceptor] Overriding window.fetch synchronously on module load.");

  window.fetch = async function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
    const urlStr = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const options = init || {};
    const method = (options.method || "GET").toUpperCase();

    // Parse absolute or relative /api/ path checks
    const pathIndex = urlStr.indexOf("/api/");
    if (pathIndex === -1) {
      return originalFetch.apply(this, arguments as any);
    }

    const routePath = urlStr.slice(pathIndex);
    console.log(`[API MOCK INTERCEPT] ${method} ${routePath}`);

    const headers = options.headers as Record<string, string> || {};
    const authHeader = headers["Authorization"] || headers["authorization"] || "";
    const token = authHeader.replace("Bearer ", "");

    const getSessionUser = () => {
      return activeClientSessions[token] || null;
    };

    // Helper to format standard json responses
    const jsonResponse = (data: any, status = 200) => {
      return new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json" }
      });
    };


      // ----------------------------------------------------
      // API MATCH ROUTING (Client-side Emulator)
      // ----------------------------------------------------
      try {
        // Authenticate - Login
        if (routePath === "/api/auth/login" && method === "POST") {
          const body = JSON.parse(options.body as string);
          const { username, password } = body;
          const allUsers = [...(clientDB.users || [])];
          const matchedUser = allUsers.find(
            (u) => u.username === username || u.email === username
          );

          if (matchedUser) {
            const requiredPassword = matchedUser.password || "gencypop2026";
            if (password === requiredPassword) {
              const newToken = `session_token_${Math.random().toString(36).substring(2, 11)}`;
              activeClientSessions[newToken] = matchedUser;
              return jsonResponse({ success: true, token: newToken, user: matchedUser });
            }
          }
          return jsonResponse({ success: false, message: "Usuário ou senha incorretos." }, 401);
        }

        // Authenticate - Session Check
        if (routePath === "/api/auth/session" && method === "GET") {
          const user = getSessionUser();
          if (user) {
            return jsonResponse({ success: true, user });
          }
          return jsonResponse({ success: false, message: "Sessão inválida" }, 401);
        }

        // Authenticate - Logout
        if (routePath === "/api/auth/logout" && method === "POST") {
          delete activeClientSessions[token];
          return jsonResponse({ success: true });
        }

        // Config API
        if (routePath === "/api/config" && method === "GET") {
          return jsonResponse(clientDB.config);
        }
        if (routePath === "/api/config" && method === "PUT") {
          const body = JSON.parse(options.body as string);
          clientDB.config = { ...clientDB.config, ...body };
          await saveClientDB();
          return jsonResponse(clientDB.config);
        }

        // Users API
        if (routePath === "/api/users" && method === "GET") {
          return jsonResponse(clientDB.users);
        }
        if (routePath === "/api/users" && method === "POST") {
          const body = JSON.parse(options.body as string);
          const newUser = {
            id: `u-${Date.now()}`,
            ...body
          };
          clientDB.users.push(newUser);
          if (clientDB.users.length > 0) {
            clientDB.config.responsáveis = clientDB.users.map((u) => u.name);
          }
          await saveClientDB();
          return jsonResponse(newUser, 201);
        }
        if (routePath.startsWith("/api/users/") && method === "PUT") {
          const id = routePath.split("/").pop();
          const body = JSON.parse(options.body as string);
          const index = clientDB.users.findIndex((u) => u.id === id);
          if (index !== -1) {
            clientDB.users[index] = { ...clientDB.users[index], ...body };
            if (clientDB.users.length > 0) {
              clientDB.config.responsáveis = clientDB.users.map((u) => u.name);
            }
            await saveClientDB();
            return jsonResponse(clientDB.users[index]);
          }
          return jsonResponse({ message: "Not found" }, 404);
        }
        if (routePath.startsWith("/api/users/") && method === "DELETE") {
          const id = routePath.split("/").pop();
          clientDB.users = clientDB.users.filter((u) => u.id !== id);
          if (clientDB.users.length > 0) {
            clientDB.config.responsáveis = clientDB.users.map((u) => u.name);
          }
          await saveClientDB();
          return jsonResponse({ success: true });
        }

        // Clients API
        if (routePath === "/api/clients" && method === "GET") {
          return jsonResponse(clientDB.clients);
        }
        if (routePath === "/api/clients" && method === "POST") {
          const body = JSON.parse(options.body as string);
          const newClient = {
            id: `cli-${Date.now()}`,
            dataCadastro: new Date().toISOString(),
            anexos: [],
            historico: [],
            ...body
          };
          clientDB.clients.push(newClient);
          await saveClientDB();
          return jsonResponse(newClient, 201);
        }

        // Specific Client Interactions (Comments, logs)
        if (routePath.endsWith("/interactions") && method === "POST") {
          const parts = routePath.split("/");
          const id = parts[parts.length - 2];
          const client = clientDB.clients.find((c) => c.id === id);
          if (client) {
            const body = JSON.parse(options.body as string);
            const newInteraction = {
              id: `int-${Date.now()}`,
              date: new Date().toISOString(),
              type: body.type || "Comentário",
              content: body.content,
              author: body.author || "Gency Team"
            };
            if (!client.historico) client.historico = [];
            client.historico = [newInteraction, ...client.historico];
            client.lastContactDate = new Date().toISOString();
            await saveClientDB();
            return jsonResponse(newInteraction, 201);
          }
          return jsonResponse({ message: "Cliente não localizado" }, 404);
        }

        // Specific Client Attachments Upload (Base64 file)
        if (routePath.endsWith("/attachments") && method === "POST") {
          const parts = routePath.split("/");
          const id = parts[parts.length - 2];
          const client = clientDB.clients.find((c) => c.id === id);
          if (client) {
            const body = JSON.parse(options.body as string);
            const newAttach = {
              id: `att-${Date.now()}`,
              name: body.name || "Upload_Arquivo.bin",
              fileSize: body.fileSize || "Qualquer tamanho",
              uploadedAt: new Date().toISOString(),
              url: body.url || "/uploads/contrato_modelo.pdf", // Mock file URL
              type: body.type || "application/octet-stream"
            };
            if (!client.anexos) client.anexos = [];
            client.anexos.push(newAttach);
            await saveClientDB();
            return jsonResponse(newAttach, 201);
          }
          return jsonResponse({ message: "Cliente não localizado" }, 404);
        }

        // Put (Edit) and Delete Client
        if (routePath.startsWith("/api/clients/") && method === "PUT") {
          const id = routePath.split("/").pop();
          const body = JSON.parse(options.body as string);
          const index = clientDB.clients.findIndex((c) => c.id === id);
          if (index !== -1) {
            clientDB.clients[index] = { ...clientDB.clients[index], ...body };
            await saveClientDB();
            return jsonResponse(clientDB.clients[index]);
          }
          return jsonResponse({ message: "Not found" }, 404);
        }
        if (routePath.startsWith("/api/clients/") && method === "DELETE") {
          const id = routePath.split("/").pop();
          clientDB.clients = clientDB.clients.filter((c) => c.id !== id);
          clientDB.projects = clientDB.projects.filter((p) => p.clientId !== id);
          clientDB.financial = clientDB.financial.filter((f) => f.clientId !== id);
          clientDB.followups = clientDB.followups.filter((f) => f.clientId !== id);
          await saveClientDB();
          return jsonResponse({ success: true });
        }

        // Projects API
        if (routePath === "/api/projects" && method === "GET") {
          return jsonResponse(clientDB.projects);
        }
        if (routePath === "/api/projects" && method === "POST") {
          const body = JSON.parse(options.body as string);
          const newProject = {
            id: `proj-${Date.now()}`,
            dataInicio: new Date().toISOString().split("T")[0],
            ...body
          };
          clientDB.projects.push(newProject);
          await saveClientDB();
          return jsonResponse(newProject, 201);
        }
        if (routePath.startsWith("/api/projects/") && method === "PUT") {
          const id = routePath.split("/").pop();
          const body = JSON.parse(options.body as string);
          const index = clientDB.projects.findIndex((p) => p.id === id);
          if (index !== -1) {
            clientDB.projects[index] = { ...clientDB.projects[index], ...body };
            await saveClientDB();
            return jsonResponse(clientDB.projects[index]);
          }
          return jsonResponse({ message: "Not found" }, 404);
        }
        if (routePath.startsWith("/api/projects/") && method === "DELETE") {
          const id = routePath.split("/").pop();
          clientDB.projects = clientDB.projects.filter((p) => p.id !== id);
          await saveClientDB();
          return jsonResponse({ success: true });
        }

        // Financial Records API
        if (routePath === "/api/financial" && method === "GET") {
          return jsonResponse(clientDB.financial);
        }
        if (routePath === "/api/financial" && method === "POST") {
          const body = JSON.parse(options.body as string);
          const newRecord = {
            id: `fin-${Date.now()}`,
            dataLancamento: new Date().toISOString(),
            ...body
          };
          clientDB.financial.push(newRecord);
          await saveClientDB();
          return jsonResponse(newRecord, 201);
        }
        if (routePath.startsWith("/api/financial/") && method === "PUT") {
          const id = routePath.split("/").pop();
          const body = JSON.parse(options.body as string);
          const index = clientDB.financial.findIndex((f) => f.id === id);
          if (index !== -1) {
            clientDB.financial[index] = { ...clientDB.financial[index], ...body };
            await saveClientDB();
            return jsonResponse(clientDB.financial[index]);
          }
          return jsonResponse({ message: "Not found" }, 404);
        }
        if (routePath.startsWith("/api/financial/") && method === "DELETE") {
          const id = routePath.split("/").pop();
          clientDB.financial = clientDB.financial.filter((f) => f.id !== id);
          await saveClientDB();
          return jsonResponse({ success: true });
        }

        // FollowUps API
        if (routePath === "/api/followups" && method === "GET") {
          return jsonResponse(clientDB.followups);
        }
        if (routePath === "/api/followups" && method === "POST") {
          const body = JSON.parse(options.body as string);
          const newFollowup = {
            id: `fup-${Date.now()}`,
            dataLancamento: new Date().toISOString(),
            ...body
          };
          clientDB.followups.push(newFollowup);
          await saveClientDB();
          return jsonResponse(newFollowup, 201);
        }
        if (routePath.startsWith("/api/followups/") && method === "PUT") {
          const id = routePath.split("/").pop();
          const body = JSON.parse(options.body as string);
          const index = clientDB.followups.findIndex((f) => f.id === id);
          if (index !== -1) {
            clientDB.followups[index] = { ...clientDB.followups[index], ...body };
            await saveClientDB();
            return jsonResponse(clientDB.followups[index]);
          }
          return jsonResponse({ message: "Not found" }, 404);
        }
        if (routePath.startsWith("/api/followups/") && method === "DELETE") {
          const id = routePath.split("/").pop();
          clientDB.followups = clientDB.followups.filter((f) => f.id !== id);
          await saveClientDB();
          return jsonResponse({ success: true });
        }

        // Notifications API
        if (routePath === "/api/notifications" && method === "GET") {
          return jsonResponse(clientDB.notifications);
        }
        if (routePath.startsWith("/api/notifications/") && routePath.endsWith("/read") && method === "PUT") {
          const parts = routePath.split("/");
          const id = parts[parts.length - 2];
          const notif = clientDB.notifications.find((n) => n.id === id);
          if (notif) {
            notif.read = true;
            await saveClientDB();
            return jsonResponse(notif);
          }
          return jsonResponse({ message: "Not found" }, 404);
        }
        if (routePath === "/api/notifications/clear-all" && method === "POST") {
          clientDB.notifications = [];
          await saveClientDB();
          return jsonResponse({ success: true });
        }

        // Fallback for direct APIs that are unmatched
        console.warn(`[API MOCK] Warning: Unmatched api endpoint: ${routePath}`);
        return jsonResponse({ message: "Mock endpoint not found" }, 444);
      } catch (mockError: any) {
        console.error("API Mock execution failure:", mockError);
        return jsonResponse({ error: mockError.message || "Failed execution" }, 500);
      }
    };
  }

