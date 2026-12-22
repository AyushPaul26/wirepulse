export interface DiagramTemplate {
  id: string;
  name: string;
  description: string;
  source: string;
}

export const TEMPLATES: DiagramTemplate[] = [
  {
    id: "ai-agent-mcp",
    name: "AI Coding Agent + MCP",
    description: "Autonomous coding agent routing JSON-RPC tool calls across Git, Vector DB, and Web Search",
    source: `title: AI Coding Agent & MCP Runtime
subtitle: Pure zero-JS animated SVG — auto-adapts to GitHub Light & Dark mode
theme: auto
direction: LR
speed: normal

group client "Developer" color=cyan
group runtime "Agent Harness" color=violet
group tools "MCP Servers" color=emerald

node ide "IDE / Terminal" sub="Claude Code · Cursor" icon=terminal color=cyan group=client pulse=true
node agent "Agent Loop" sub="200k Context" icon=sparkles color=violet badge="LLM" group=runtime pulse=true
node router "MCP Router" sub="JSON-RPC 2.0" icon=cpu color=blue group=runtime
node repo "Codebase" sub="AST + Git Diffs" icon=git color=emerald group=tools
node vec "Vector Index" sub="pgvector" icon=database color=amber group=tools
node web "Web Grounding" sub="Live Docs" icon=globe color=rose group=tools

ide -> agent "prompt" flow=packet color=cyan speed=fast
agent <-> router "tools/call" flow=packet color=violet packets=2
router <-> repo "read / edit" flow=dash color=emerald
router -> vec "semantic search" flow=packet color=amber
router -> web "fetch url" flow=pulse color=rose
`,
  },
  {
    id: "microservices-kafka",
    name: "Microservices + Kafka",
    description: "High-throughput API gateway with Redis cache, PostgreSQL primary, and Kafka event consumers",
    source: `title: High-Throughput Order Architecture
subtitle: Edge gateway, read-through Redis cache, PostgreSQL, and async Kafka workers
theme: midnight
direction: LR
speed: normal

group edge "Edge" color=cyan
group core "API Tier" color=violet
group async "Storage & Events" color=emerald

node web "Web & Mobile" sub="Next.js · iOS" icon=browser color=cyan group=edge pulse=true
node gw "API Gateway" sub="Rate Limit + Auth" icon=shield color=violet badge="p99 4ms" group=core pulse=true
node svc "Order Service" sub="Node.js · 6 pods" icon=server color=blue group=core
node redis "Redis Cluster" sub="Hot Read Cache" icon=bolt color=amber badge="96% hit" group=async
node pg "PostgreSQL" sub="Primary + Replicas" icon=database color=emerald group=async
node kafka "Kafka Bus" sub="orders.created" icon=queue color=rose group=async
node worker "Billing Worker" sub="Stripe + Webhooks" icon=lambda color=orange

web -> gw "HTTPS / TLS" flow=packet color=cyan speed=fast packets=2
gw -> svc "gRPC" flow=packet color=violet
svc <-> redis "cache lookup" flow=dash color=amber speed=fast
svc -> pg "ACID write" flow=packet color=emerald
svc -> kafka "publish event" flow=packet color=rose packets=2
kafka -> worker "consume" flow=pulse color=orange
`,
  },
  {
    id: "gitops-cicd",
    name: "GitOps CI/CD Pipeline",
    description: "Pull request to production deployment with automated tests, container registry, and canary rollout",
    source: `title: Zero-Downtime GitOps Pipeline
subtitle: Automated checks, signed container builds, and progressive canary rollout
theme: linear
direction: LR
speed: normal

group ci "GitHub Actions" color=blue
group cd "Production Cluster" color=emerald

node git "Git Push" sub="main branch" icon=git color=cyan pulse=true
node test "Test Matrix" sub="Lint · Unit · E2E" icon=check color=violet badge="42s" group=ci
node build "Docker Build" sub="SLSA Provenance" icon=box color=blue group=ci
node reg "Registry" sub="ghcr.io" icon=storage color=amber
node argo "Argo CD" sub="Drift Sync" icon=layers color=emerald group=cd pulse=true
node prod "Canary Pods" sub="10% → 100%" icon=cloud color=emerald badge="99.99%" group=cd

git -> test "PR / push" flow=packet color=cyan speed=fast
test -> build "all green" flow=packet color=violet
build -> reg "push image" flow=packet color=amber
reg -> argo "digest update" flow=dash color=blue
argo -> prod "rollout" flow=pulse color=emerald
`,
  },
  {
    id: "rag-pipeline",
    name: "RAG & Hybrid Search",
    description: "Document ingestion, chunking, hybrid BM25 + vector retrieval, and reranked LLM generation",
    source: `title: Hybrid RAG Retrieval Engine
subtitle: Dual-path semantic + lexical search with cross-encoder reranking
theme: blueprint
direction: LR
speed: normal

group retrieval "Hybrid Retrieval" color=cyan
group synth "Synthesis" color=violet

node user "User Query" sub="Web / API" icon=user color=cyan pulse=true
node embed "Embedder" sub="1536-dim" icon=cpu color=blue
node vec "Qdrant Vector" sub="Cosine Top-20" icon=database color=cyan group=retrieval
node bm25 "BM25 Index" sub="Exact Keywords" icon=search color=amber group=retrieval
node rerank "Reranker" sub="Cross-Encoder" icon=layers color=violet badge="Top-5" group=synth
node llm "LLM Answer" sub="Grounded Citations" icon=sparkles color=emerald group=synth pulse=true

user -> embed "question" flow=packet color=cyan speed=fast
embed -> vec "dense vector" flow=packet color=cyan
embed -> bm25 "sparse tokens" flow=dash color=amber
vec -> rerank "candidates" flow=packet color=blue
bm25 -> rerank "candidates" flow=packet color=amber
rerank -> llm "ranked context" flow=packet color=violet packets=2
`,
  },
  {
    id: "oauth-edge",
    name: "Zero-Trust Auth & Edge",
    description: "Global CDN edge verification, short-lived JWT issuance, and RBAC policy enforcement",
    source: `title: Zero-Trust Edge Authentication
subtitle: OAuth2 PKCE flow with edge JWT verification and rotating refresh tokens
theme: terminal
direction: LR
speed: normal

group edge "Edge Network" color=emerald
group auth "Identity Core" color=cyan

node app "Client App" sub="SPA / Mobile" icon=mobile color=cyan pulse=true
node cdn "Edge Middleware" sub="JWKS Verify" icon=globe color=emerald badge="<2ms" group=edge pulse=true
node idp "OAuth2 IdP" sub="PKCE + Passkeys" icon=key color=amber group=auth
node rbac "Policy Engine" sub="RBAC / ABAC" icon=lock color=violet group=auth
node api "Protected API" sub="Tenant Scoped" icon=api color=emerald

app <-> idp "PKCE login" flow=dash color=amber
app -> cdn "Bearer JWT" flow=packet color=cyan speed=fast packets=2
cdn -> rbac "check claims" flow=packet color=violet
rbac -> api "allow" flow=pulse color=emerald
`,
  },
  {
    id: "realtime-payments",
    name: "Realtime Payments Ledger",
    description: "Idempotent checkout flow with fraud scoring, double-entry ledger, and webhook delivery",
    source: `title: Idempotent Payments Engine
subtitle: Sub-100ms fraud scoring, double-entry ledger, and guaranteed webhook fan-out
theme: paper
direction: LR
speed: normal

group checks "Risk & Ledger" color=violet

node checkout "Checkout UI" sub="Idempotency Key" icon=browser color=blue pulse=true
node api "Payments API" sub="PCI Isolated" icon=shield color=violet badge="TLS 1.3" pulse=true
node fraud "Fraud Model" sub="Velocity + ML" icon=chart color=rose badge="12ms" group=checks
node ledger "Ledger DB" sub="Double-Entry" icon=database color=emerald group=checks
node hooks "Webhook Queue" sub="Exponential Retry" icon=plug color=amber

checkout -> api "charge req" flow=packet color=blue speed=fast
api <-> fraud "risk score" flow=dash color=rose speed=fast
api -> ledger "commit tx" flow=packet color=emerald
ledger -> hooks "tx.settled" flow=packet color=amber packets=2
`,
  },
  {
    id: "fastapi",
    name: "FastAPI + PostgreSQL + Redis",
    description: "Dockerized FastAPI behind Nginx, with PostgreSQL and Celery jobs over Redis",
    source: `title: FastAPI Backend in Docker
subtitle: Nginx proxies requests, PostgreSQL stores data, and Celery runs background jobs
theme: auto
direction: LR
speed: normal

group stack "Docker Compose" color=violet

node client "Web Client" sub="Browser" icon=browser color=cyan
node proxy "Nginx" sub="Reverse proxy" icon=globe color=blue group=stack
node app "FastAPI" sub="Python API" icon=server color=violet group=stack
node pg "PostgreSQL" sub="Application data" icon=database color=emerald group=stack
node redis "Redis" sub="Cache and Celery broker" icon=bolt color=amber group=stack
node worker "Celery Worker" sub="Background jobs" icon=cpu color=rose group=stack

client <-> proxy "HTTPS" flow=packet color=cyan
proxy <-> app "Proxied HTTP" flow=packet color=blue
app <-> pg "SQL" flow=dash color=emerald
app <-> redis "Cache and enqueue" flow=packet color=amber
redis -> worker "Deliver job" flow=pulse color=rose
worker -> pg "Persist result" flow=dash color=emerald
`,
  },
];

export function getTemplateById(id: string): DiagramTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id.toLowerCase());
}
