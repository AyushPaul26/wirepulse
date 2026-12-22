import type { AccentColor } from "./types.js";

export interface RepoSnapshot {
  name: string;
  description?: string;
  language?: string;
  files: string[];
  packageJson?: {
    name?: string;
    description?: string;
    bin?: unknown;
    dependencies?: Record<string, string>;
    devDependencies?: Record<string, string>;
  };
  requirementsText?: string;
  goModText?: string;
  cargoTomlText?: string;
  dockerComposeText?: string;
}

interface DetectedComponent {
  id: string;
  label: string;
  sublabel: string;
  icon: string;
  color: AccentColor;
  badge?: string;
  layer: "client" | "core" | "ai" | "data" | "infra";
  pulse?: boolean;
}

function escapeQuote(s: string): string {
  return s.replace(/"/g, '\\"');
}

function hasAny(set: Set<string>, keys: string[]): boolean {
  return keys.some((k) => set.has(k));
}

function hasFileMatching(files: string[], re: RegExp): boolean {
  return files.some((f) => re.test(f));
}

/**
 * Parse a GitHub repo reference such as:
 * - "owner/repo"
 * - "https://github.com/owner/repo"
 * - "https://github.com/owner/repo.git"
 */
export function parseGitHubRepoRef(input: string): { owner: string; repo: string } | null {
  const trimmed = input.trim().replace(/\/+$/, "").replace(/\.git$/i, "");
  const urlMatch = /^https?:\/\/(?:www\.)?github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)/i.exec(
    trimmed
  );
  if (urlMatch) {
    return { owner: urlMatch[1], repo: urlMatch[2] };
  }
  const shortMatch = /^([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)$/.exec(trimmed);
  if (shortMatch) {
    return { owner: shortMatch[1], repo: shortMatch[2] };
  }
  return null;
}

export type RepoPreset = "architecture" | "stack-card";

export interface RepoGenerateOptions {
  preset?: RepoPreset;
}

/**
 * Analyze a repository snapshot (from GitHub public API or local filesystem)
 * and generate a clean, idiomatic animated `wirepulse` `.wp` architecture diagram.
 */
export function generateWirepulseFromSnapshot(
  snapshot: RepoSnapshot,
  options: RepoGenerateOptions = {}
): string {
  const preset: RepoPreset = options.preset || "architecture";
  const lowerFiles = snapshot.files.map((f) => f.toLowerCase());
  const deps = new Set<string>();

  if (snapshot.packageJson) {
    for (const k of Object.keys(snapshot.packageJson.dependencies ?? {})) {
      deps.add(k.toLowerCase());
    }
    for (const k of Object.keys(snapshot.packageJson.devDependencies ?? {})) {
      deps.add(k.toLowerCase());
    }
  }

  const pyText = (snapshot.requirementsText ?? "").toLowerCase();
  const goText = (snapshot.goModText ?? "").toLowerCase();
  const rustText = (snapshot.cargoTomlText ?? "").toLowerCase();
  const composeText = (snapshot.dockerComposeText ?? "").toLowerCase();

  const components: DetectedComponent[] = [];
  const addComp = (c: DetectedComponent) => {
    if (!components.some((x) => x.id === c.id)) components.push(c);
  };

  // --- 1. CLIENT / ENTRYPOINT LAYER ---
  if (hasAny(deps, ["next"])) {
    addComp({ id: "web", label: "Next.js App", sublabel: "React SSR / Edge", icon: "browser", color: "cyan", layer: "client", pulse: true });
  } else if (hasAny(deps, ["expo", "react-native"])) {
    addComp({ id: "mobile", label: "Mobile App", sublabel: "React Native · Expo", icon: "mobile", color: "cyan", layer: "client", pulse: true });
  } else if (hasAny(deps, ["react", "react-dom"])) {
    addComp({ id: "web", label: "React SPA", sublabel: hasAny(deps, ["vite"]) ? "Vite Frontend" : "Web Client", icon: "browser", color: "cyan", layer: "client", pulse: true });
  } else if (hasAny(deps, ["vue", "nuxt"])) {
    addComp({ id: "web", label: hasAny(deps, ["nuxt"]) ? "Nuxt App" : "Vue App", sublabel: "Web Client", icon: "browser", color: "emerald", layer: "client", pulse: true });
  } else if (hasAny(deps, ["svelte", "@sveltejs/kit"])) {
    addComp({ id: "web", label: "SvelteKit", sublabel: "Web Client", icon: "browser", color: "orange", layer: "client", pulse: true });
  } else if (hasAny(deps, ["astro"])) {
    addComp({ id: "web", label: "Astro Site", sublabel: "Islands Web App", icon: "browser", color: "violet", layer: "client", pulse: true });
  } else if (hasAny(deps, ["electron", "@tauri-apps/api"]) || rustText.includes("tauri")) {
    addComp({ id: "desktop", label: "Desktop App", sublabel: rustText.includes("tauri") ? "Tauri Native" : "Electron", icon: "browser", color: "cyan", layer: "client", pulse: true });
  } else if (hasFileMatching(lowerFiles, /(^|\/)docs\/index\.html$/)) {
    addComp({ id: "studio", label: "Web Studio", sublabel: "Browser UI", icon: "browser", color: "cyan", layer: "client", pulse: true });
  }

  if (snapshot.packageJson?.bin || hasFileMatching(lowerFiles, /(^|\/)cli\.(ts|js|py|go|rs)$/)) {
    addComp({ id: "cli", label: "CLI Entrypoint", sublabel: snapshot.packageJson?.name ? `npx ${snapshot.packageJson.name}` : "Terminal Tool", icon: "terminal", color: "cyan", layer: "client", pulse: true });
  }

  if (hasFileMatching(lowerFiles, /(^|\/)manifest\.json$/) && hasFileMatching(lowerFiles, /background|content/)) {
    addComp({ id: "ext", label: "Browser Extension", sublabel: "Manifest V3", icon: "plug", color: "cyan", layer: "client", pulse: true });
  }

  // --- 2. CORE / API / ENGINE LAYER ---
  if (hasAny(deps, ["@modelcontextprotocol/sdk"]) || pyText.includes("mcp")) {
    addComp({ id: "mcp", label: "MCP Server", sublabel: "JSON-RPC 2.0 Tools", icon: "cpu", color: "violet", badge: "MCP", layer: "core", pulse: true });
  }
  if (hasAny(deps, ["express", "fastify", "hono", "koa", "@nestjs/core"])) {
    const fw = hasAny(deps, ["@nestjs/core"])
      ? "NestJS"
      : hasAny(deps, ["hono"])
        ? "Hono"
        : hasAny(deps, ["fastify"])
          ? "Fastify"
          : "Express";
    addComp({ id: "api", label: `${fw} API`, sublabel: "Node.js Backend", icon: "server", color: "blue", layer: "core", pulse: true });
  } else if (pyText.includes("fastapi") || pyText.includes("django") || pyText.includes("flask")) {
    const fw = pyText.includes("fastapi") ? "FastAPI" : pyText.includes("django") ? "Django" : "Flask";
    addComp({ id: "api", label: `${fw} Server`, sublabel: "Python API", icon: "server", color: "blue", layer: "core", pulse: true });
  } else if (goText.includes("gin-gonic") || goText.includes("gofiber") || goText.includes("labstack/echo")) {
    addComp({ id: "api", label: "Go HTTP API", sublabel: "High-Throughput", icon: "server", color: "cyan", layer: "core", pulse: true });
  } else if (rustText.includes("axum") || rustText.includes("actix-web")) {
    addComp({ id: "api", label: "Rust Service", sublabel: rustText.includes("axum") ? "Axum Runtime" : "Actix Web", icon: "cpu", color: "orange", layer: "core", pulse: true });
  }

  if (hasAny(deps, ["discord.js"]) || pyText.includes("discord")) {
    addComp({ id: "bot", label: "Discord Bot", sublabel: "Gateway Events", icon: "plug", color: "violet", layer: "core", pulse: true });
  }
  if (hasAny(deps, ["graphql", "@apollo/server", "trpc", "@trpc/server"])) {
    addComp({ id: "gql", label: hasAny(deps, ["@trpc/server"]) ? "tRPC Router" : "GraphQL Layer", sublabel: "Typed Schema", icon: "api", color: "violet", layer: "core" });
  }
  if (hasAny(deps, ["three", "@react-three/fiber"])) {
    addComp({ id: "webgl", label: "3D WebGL Engine", sublabel: "Three.js Shaders", icon: "layers", color: "violet", layer: "core" });
  }

  // Fallback Core Engine if this is a library/compiler/CLI repo (like wirepulse itself!)
  if (!components.some((c) => c.layer === "core")) {
    const hasParser = hasFileMatching(lowerFiles, /parser|lexer|ast/);
    const hasRenderer = hasFileMatching(lowerFiles, /render|compiler|generator|builder/);
    if (hasParser && hasRenderer) {
      addComp({ id: "parser", label: "DSL / AST Parser", sublabel: "Lexer & Validation", icon: "code", color: "violet", layer: "core", pulse: true });
      addComp({ id: "renderer", label: "Compiler Engine", sublabel: "Output Generator", icon: "cpu", color: "blue", layer: "core" });
    } else {
      const lang = snapshot.language || (snapshot.packageJson ? "TypeScript" : "Core");
      addComp({ id: "core", label: `${snapshot.name} Core`, sublabel: `${lang} Engine`, icon: "cpu", color: "violet", layer: "core", pulse: true });
    }
  }

  // --- 3. AI / ML LAYER ---
  if (hasAny(deps, ["@anthropic-ai/sdk", "openai", "@google/genai", "@google/generative-ai", "ai", "langchain"]) || /\b(openai|anthropic|langchain|transformers|torch)\b/.test(pyText)) {
    const provider = hasAny(deps, ["@anthropic-ai/sdk"]) || pyText.includes("anthropic")
      ? "Anthropic Claude"
      : hasAny(deps, ["@google/genai", "@google/generative-ai"])
        ? "Google Gemini"
        : hasAny(deps, ["openai"]) || pyText.includes("openai")
          ? "OpenAI API"
          : "LLM Runtime";
    addComp({ id: "llm", label: "AI / LLM Engine", sublabel: provider, icon: "sparkles", color: "violet", badge: "AI", layer: "ai", pulse: true });
  }

  // --- 4. DATA & MESSAGING LAYER ---
  if (hasAny(deps, ["@supabase/supabase-js"]) || pyText.includes("supabase")) {
    addComp({ id: "supabase", label: "Supabase", sublabel: "Postgres + Auth", icon: "database", color: "emerald", layer: "data" });
  } else if (hasAny(deps, ["pg", "postgres", "prisma", "@prisma/client", "drizzle-orm", "typeorm"]) || pyText.includes("psycopg") || composeText.includes("postgres")) {
    addComp({ id: "postgres", label: "PostgreSQL", sublabel: hasAny(deps, ["drizzle-orm"]) ? "Drizzle ORM" : hasAny(deps, ["prisma", "@prisma/client"]) ? "Prisma ORM" : "Relational DB", icon: "database", color: "emerald", layer: "data" });
  }
  if (hasAny(deps, ["better-sqlite3", "sqlite3", "expo-sqlite", "sql.js"]) || pyText.includes("sqlite")) {
    addComp({ id: "sqlite", label: "SQLite Store", sublabel: "Local-First DB", icon: "database", color: "emerald", layer: "data" });
  }
  if (hasAny(deps, ["mongoose", "mongodb"]) || pyText.includes("pymongo") || composeText.includes("mongo")) {
    addComp({ id: "mongo", label: "MongoDB", sublabel: "Document Store", icon: "database", color: "emerald", layer: "data" });
  }
  if (hasAny(deps, ["redis", "ioredis", "bullmq", "@upstash/redis"]) || pyText.includes("redis") || composeText.includes("redis")) {
    addComp({ id: "redis", label: "Redis Cache", sublabel: hasAny(deps, ["bullmq"]) ? "Cache + BullMQ" : "In-Memory Store", icon: "bolt", color: "amber", layer: "data" });
  }
  if (hasAny(deps, ["kafkajs", "amqplib", "nats"]) || composeText.includes("kafka") || composeText.includes("rabbitmq")) {
    addComp({ id: "queue", label: "Message Bus", sublabel: composeText.includes("rabbitmq") ? "RabbitMQ" : "Event Stream", icon: "queue", color: "rose", layer: "data" });
  }
  if (hasAny(deps, ["stripe"]) || pyText.includes("stripe")) {
    addComp({ id: "stripe", label: "Stripe Billing", sublabel: "Payments & Webhooks", icon: "shield", color: "amber", layer: "data" });
  }
  if (hasAny(deps, ["@aws-sdk/client-s3"]) || pyText.includes("boto3")) {
    addComp({ id: "s3", label: "Object Storage", sublabel: "S3 / Blob Bucket", icon: "storage", color: "amber", layer: "data" });
  }

  // --- 5. INFRA / DELIVERY LAYER ---
  if (hasFileMatching(lowerFiles, /^\.github\/workflows\/.+\.ya?ml$/)) {
    addComp({ id: "ci", label: "GitHub Actions", sublabel: "CI / Test Pipeline", icon: "check", color: "emerald", badge: "CI", layer: "infra" });
  }
  if (hasFileMatching(lowerFiles, /(^|\/)dockerfile$/)) {
    addComp({ id: "docker", label: "Docker Image", sublabel: "Container Runtime", icon: "box", color: "blue", layer: "infra" });
  }
  if (snapshot.packageJson?.name && !components.some((c) => c.layer === "data")) {
    addComp({ id: "output", label: "Artifacts / Output", sublabel: "Dist & Exports", icon: "layers", color: "emerald", layer: "data" });
  }

  // Ensure at least one client node if none detected
  if (!components.some((c) => c.layer === "client")) {
    addComp({ id: "user", label: "Developer / User", sublabel: "API · CLI · Web", icon: "user", color: "cyan", layer: "client", pulse: true });
  }

  // Cap at 8 crisp nodes for full architecture, or 6 compact nodes for profile stack-card
  const maxNodes = preset === "stack-card" ? 6 : 8;
  const finalNodes = components.slice(0, maxNodes);
  const clients = finalNodes.filter((c) => c.layer === "client");
  const cores = finalNodes.filter((c) => c.layer === "core");
  const ais = finalNodes.filter((c) => c.layer === "ai");
  const datas = finalNodes.filter((c) => c.layer === "data");
  const infras = finalNodes.filter((c) => c.layer === "infra");

  if (preset === "stack-card") {
    const out: string[] = [
      `title: ${snapshot.name} — Tech Stack`,
      `subtitle: ${escapeQuote((snapshot.description || "Auto-generated stack card via wirepulse").slice(0, 74))}`,
      `theme: auto`,
      `direction: LR`,
      `speed: slow`,
      ``,
      `group stack "Stack Overview" color=violet`,
      ``,
    ];
    for (const n of finalNodes) {
      const parts = [
        `node ${n.id} "${escapeQuote(n.label)}"`,
        `sub="${escapeQuote(n.sublabel)}"`,
        `icon=${n.icon}`,
        `color=${n.color}`,
        `group=stack`,
      ];
      if (n.badge) parts.push(`badge="${escapeQuote(n.badge)}"`);
      if (n.pulse) parts.push(`pulse=true`);
      out.push(parts.join(" "));
    }
    out.push("");
    for (let i = 0; i < finalNodes.length - 1; i++) {
      out.push(`${finalNodes[i].id} -> ${finalNodes[i + 1].id} flow=dash color=${finalNodes[i].color}`);
    }
    return out.join("\n") + "\n";
  }

  const activeGroups: Array<{ id: string; label: string; color: AccentColor }> = [];
  if (clients.length > 0) activeGroups.push({ id: "client", label: "Entrypoints", color: "cyan" });
  if (cores.length > 0) activeGroups.push({ id: "core", label: "Core Architecture", color: "violet" });
  if (datas.length + ais.length > 0) activeGroups.push({ id: "data", label: "Services & Data", color: "emerald" });
  if (infras.length > 0) activeGroups.push({ id: "infra", label: "Delivery & CI", color: "blue" });

  const out: string[] = [
    `title: ${snapshot.name} — System Architecture`,
    `subtitle: ${escapeQuote((snapshot.description || "Auto-generated zero-JS animated SVG via wirepulse").slice(0, 82))}`,
    `theme: auto`,
    `direction: LR`,
    `speed: normal`,
    ``,
  ];

  for (const g of activeGroups) {
    out.push(`group ${g.id} "${g.label}" color=${g.color}`);
  }
  out.push("");

  for (const n of finalNodes) {
    const groupId = n.layer === "ai" ? "data" : n.layer;
    const parts = [
      `node ${n.id} "${escapeQuote(n.label)}"`,
      `sub="${escapeQuote(n.sublabel)}"`,
      `icon=${n.icon}`,
      `color=${n.color}`,
      `group=${groupId}`,
    ];
    if (n.badge) parts.push(`badge="${escapeQuote(n.badge)}"`);
    if (n.pulse) parts.push(`pulse=true`);
    out.push(parts.join(" "));
  }

  out.push("");

  // Wire layers cleanly: clients -> first core -> second core (if parser->renderer) -> data/ai/infra
  const primaryCore = cores[0];
  const exitCore = cores[cores.length - 1];

  if (primaryCore) {
    for (const cl of clients) {
      out.push(`${cl.id} -> ${primaryCore.id} "input" flow=packet color=${cl.color} speed=fast`);
    }
    if (cores.length > 1) {
      for (let i = 0; i < cores.length - 1; i++) {
        out.push(`${cores[i].id} -> ${cores[i + 1].id} "transform" flow=packet color=${cores[i].color} packets=2`);
      }
    }
    for (const ai of ais) {
      out.push(`${exitCore.id} <-> ${ai.id} "inference" flow=packet color=violet packets=2`);
    }
    for (const d of datas) {
      const flow = d.id === "redis" ? "dash" : d.id === "queue" ? "pulse" : "packet";
      const label = d.id === "redis" ? "cache" : d.id === "queue" ? "events" : d.id === "output" ? "emit" : "query";
      out.push(`${exitCore.id} -> ${d.id} "${label}" flow=${flow} color=${d.color}`);
    }
    for (const inf of infras) {
      out.push(`${exitCore.id} -> ${inf.id} "verify" flow=dash color=${inf.color}`);
    }
  }

  return out.join("\n") + "\n";
}

async function fetchRawFile(owner: string, repo: string, branch: string, filePath: string): Promise<string | undefined> {
  try {
    const res = await fetch(
      `https://raw.githubusercontent.com/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/${encodeURIComponent(branch)}/${filePath}`
    );
    if (!res.ok) return undefined;
    return await res.text();
  } catch {
    return undefined;
  }
}

/**
 * Fetch a public GitHub repository's metadata, file tree, and manifests directly
 * via GitHub's CORS-enabled public API (works in both browsers and Node.js!).
 */
export async function analyzeGitHubRepo(
  repoInput: string,
  options: RepoGenerateOptions = {}
): Promise<{
  source: string;
  repoFullName: string;
}> {
  const ref = parseGitHubRepoRef(repoInput);
  if (!ref) {
    throw new Error('Enter a valid GitHub repo like "owner/repo" or "https://github.com/owner/repo".');
  }

  const metaRes = await fetch(
    `https://api.github.com/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}`,
    { headers: { Accept: "application/vnd.github+json" } }
  );
  if (metaRes.status === 404) {
    throw new Error(`Repository "${ref.owner}/${ref.repo}" not found (or is private).`);
  }
  if (metaRes.status === 403) {
    throw new Error("GitHub public API rate limit reached (60 req/hr). Try again in a few minutes or run `npx wirepulse repo .` locally.");
  }
  if (!metaRes.ok) {
    throw new Error(`GitHub API error (${metaRes.status}) while loading ${ref.owner}/${ref.repo}.`);
  }

  const meta = (await metaRes.json()) as {
    name?: string;
    full_name?: string;
    description?: string;
    language?: string;
    default_branch?: string;
  };
  const branch = meta.default_branch || "main";

  // Fetch file tree (1 API call)
  let files: string[] = [];
  try {
    const treeRes = await fetch(
      `https://api.github.com/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}/git/trees/${encodeURIComponent(branch)}?recursive=1`,
      { headers: { Accept: "application/vnd.github+json" } }
    );
    if (treeRes.ok) {
      const treeData = (await treeRes.json()) as { tree?: Array<{ path?: string }> };
      files = (treeData.tree ?? [])
        .map((t) => t.path || "")
        .filter(Boolean)
        .slice(0, 600);
    }
  } catch {
    // Non-fatal; continue with manifests
  }

  const lowerSet = new Set(files.map((f) => f.toLowerCase()));
  const [pkgRaw, reqRaw, goRaw, cargoRaw, composeRaw] = await Promise.all([
    lowerSet.size === 0 || lowerSet.has("package.json")
      ? fetchRawFile(ref.owner, ref.repo, branch, "package.json")
      : Promise.resolve(undefined),
    lowerSet.has("requirements.txt")
      ? fetchRawFile(ref.owner, ref.repo, branch, "requirements.txt")
      : lowerSet.has("pyproject.toml")
        ? fetchRawFile(ref.owner, ref.repo, branch, "pyproject.toml")
        : Promise.resolve(undefined),
    lowerSet.has("go.mod") ? fetchRawFile(ref.owner, ref.repo, branch, "go.mod") : Promise.resolve(undefined),
    lowerSet.has("cargo.toml") ? fetchRawFile(ref.owner, ref.repo, branch, "cargo.toml") : Promise.resolve(undefined),
    lowerSet.has("docker-compose.yml")
      ? fetchRawFile(ref.owner, ref.repo, branch, "docker-compose.yml")
      : lowerSet.has("compose.yml")
        ? fetchRawFile(ref.owner, ref.repo, branch, "compose.yml")
        : Promise.resolve(undefined),
  ]);

  let packageJson: RepoSnapshot["packageJson"];
  if (pkgRaw) {
    try {
      packageJson = JSON.parse(pkgRaw) as RepoSnapshot["packageJson"];
    } catch {
      // ignore malformed package.json
    }
  }

  const source = generateWirepulseFromSnapshot(
    {
      name: meta.name || ref.repo,
      description: meta.description || packageJson?.description,
      language: meta.language,
      files,
      packageJson,
      requirementsText: reqRaw,
      goModText: goRaw,
      cargoTomlText: cargoRaw,
      dockerComposeText: composeRaw,
    },
    options
  );

  return {
    source,
    repoFullName: meta.full_name || `${ref.owner}/${ref.repo}`,
  };
}
