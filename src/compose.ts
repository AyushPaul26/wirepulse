import type { AccentColor } from "./types.js";

export interface ComposeService {
  name: string;
  image?: string;
  ports: string[];
  dependsOn: string[];
}

export interface ComposeConvertOptions {
  title?: string;
  subtitle?: string;
  theme?: string;
}

const IMAGE_RULES: Array<{
  pattern: RegExp;
  icon: string;
  color: AccentColor;
  role: string;
  group: "edge" | "app" | "data";
}> = [
  { pattern: /postgres|pgvector|timescaledb|postgis/i, icon: "database", color: "emerald", role: "PostgreSQL", group: "data" },
  { pattern: /mysql|mariadb/i, icon: "database", color: "emerald", role: "SQL Database", group: "data" },
  { pattern: /mongo/i, icon: "database", color: "emerald", role: "MongoDB", group: "data" },
  { pattern: /redis|valkey|dragonfly|keydb/i, icon: "bolt", color: "amber", role: "Redis Cache", group: "data" },
  { pattern: /kafka|redpanda/i, icon: "queue", color: "rose", role: "Kafka Bus", group: "data" },
  { pattern: /rabbitmq|nats/i, icon: "queue", color: "rose", role: "Message Queue", group: "data" },
  { pattern: /nginx|traefik|caddy|haproxy|envoy/i, icon: "globe", color: "cyan", role: "Reverse Proxy", group: "edge" },
  { pattern: /grafana/i, icon: "chart", color: "orange", role: "Grafana", group: "edge" },
  { pattern: /prometheus/i, icon: "chart", color: "amber", role: "Prometheus", group: "edge" },
  { pattern: /fastapi|uvicorn|gunicorn/i, icon: "server", color: "violet", role: "FastAPI", group: "app" },
  { pattern: /nextjs|next\b/i, icon: "browser", color: "cyan", role: "Next.js", group: "edge" },
  { pattern: /python/i, icon: "code", color: "blue", role: "Python Service", group: "app" },
  { pattern: /node/i, icon: "server", color: "blue", role: "Node.js Service", group: "app" },
  { pattern: /minio|s3|localstack/i, icon: "storage", color: "amber", role: "Object Storage", group: "data" },
  { pattern: /elasticsearch|opensearch|qdrant|meilisearch/i, icon: "search", color: "cyan", role: "Search Index", group: "data" },
];

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_]/g, "_").replace(/^_+/, "");
  return cleaned || "svc";
}

function escapeQuote(s: string): string {
  return s.replace(/"/g, '\\"');
}

function stripQuotes(s: string): string {
  const t = s.trim();
  if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'"))) {
    return t.slice(1, -1);
  }
  return t;
}

/**
 * Detect whether raw text looks like a Docker Compose YAML file.
 */
export function isDockerComposeSource(text: string): boolean {
  return /(^|\n)\s*services\s*:/m.test(text) && /(image|build|ports|depends_on)\s*:/m.test(text);
}

/**
 * Zero-dependency parser for the core subset of Docker Compose YAML
 * (`services`, `image`, `depends_on`, and `ports`).
 */
export function parseDockerCompose(yamlText: string): ComposeService[] {
  const lines = yamlText.replace(/\r\n/g, "\n").split("\n");
  const services: ComposeService[] = [];

  let inServices = false;
  let servicesIndent = 0;
  let serviceIndent: number | null = null;
  let current: ComposeService | null = null;
  let section: "depends_on" | "ports" | null = null;
  let sectionIndent = 0;
  let dependsOnChildIndent: number | null = null;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const indent = rawLine.search(/\S/);
    const clean = trimmed.replace(/\s+#.*$/, "");

    if (!inServices) {
      if (/^services\s*:\s*$/.test(clean)) {
        inServices = true;
        servicesIndent = indent;
      }
      continue;
    }

    if (indent <= servicesIndent) {
      inServices = false;
      current = null;
      section = null;
      break;
    }

    if (serviceIndent === null && /^[A-Za-z0-9_.-]+\s*:/.test(clean)) {
      serviceIndent = indent;
    }

    if (serviceIndent !== null && indent === serviceIndent && /^[A-Za-z0-9_.-]+\s*:/.test(clean)) {
      const name = clean.slice(0, clean.indexOf(":")).trim();
      current = { name, ports: [], dependsOn: [] };
      services.push(current);
      section = null;
      dependsOnChildIndent = null;
      continue;
    }

    if (!current || serviceIndent === null) continue;

    if (indent > serviceIndent) {
      if (section && indent > sectionIndent) {
        if (section === "depends_on") {
          if (dependsOnChildIndent === null) {
            dependsOnChildIndent = indent;
          }
          if (indent === dependsOnChildIndent) {
            const listMatch = /^-\s*(.+)$/.exec(clean);
            if (listMatch) {
              current.dependsOn.push(stripQuotes(listMatch[1]));
              continue;
            }
            const mapMatch = /^([A-Za-z0-9_.-]+)\s*:/.exec(clean);
            if (mapMatch) {
              current.dependsOn.push(mapMatch[1]);
              continue;
            }
          }
          // Ignore nested long-form keys (e.g. condition, restart, required)
          continue;
        } else if (section === "ports") {
          const listMatch = /^-\s*(.+)$/.exec(clean);
          if (listMatch) {
            current.ports.push(stripQuotes(listMatch[1]));
            continue;
          }
        }
      }

      if (indent <= sectionIndent) {
        section = null;
        dependsOnChildIndent = null;
      }

      const imageMatch = /^image\s*:\s*(.+)$/.exec(clean);
      if (imageMatch) {
        current.image = stripQuotes(imageMatch[1]);
        section = null;
        continue;
      }

      if (/^depends_on\s*:/.test(clean)) {
        const inlineMatch = /^depends_on\s*:\s*\[(.*)\]$/.exec(clean);
        if (inlineMatch) {
          for (const item of inlineMatch[1].split(",")) {
            const dep = stripQuotes(item);
            if (dep) current.dependsOn.push(dep);
          }
          section = null;
        } else {
          section = "depends_on";
          sectionIndent = indent;
          dependsOnChildIndent = null;
        }
        continue;
      }

      if (/^ports\s*:/.test(clean)) {
        section = "ports";
        sectionIndent = indent;
        continue;
      }

      if (/^[A-Za-z0-9_.-]+\s*:/.test(clean)) {
        section = null;
      }
    }
  }

  return services;
}

function classifyService(svc: ComposeService): {
  icon: string;
  color: AccentColor;
  role: string;
  group: "edge" | "app" | "data";
} {
  const hint = `${svc.name} ${svc.image ?? ""}`;
  for (const rule of IMAGE_RULES) {
    if (rule.pattern.test(hint)) {
      return {
        icon: rule.icon,
        color: rule.color,
        role: rule.role,
        group: rule.group,
      };
    }
  }
  return {
    icon: "box",
    color: "violet",
    role: "Service",
    group: "app",
  };
}

/**
 * Convert a Docker Compose YAML file into a clean `.wp` diagram source.
 */
export function convertComposeToWirepulse(
  yamlText: string,
  options: ComposeConvertOptions = {}
): string {
  const services = parseDockerCompose(yamlText);
  if (services.length === 0) {
    throw new Error("No Docker Compose services found. Ensure the file contains a top-level `services:` block.");
  }

  const idMap = new Map<string, string>();
  const usedIds = new Set<string>();
  for (const svc of services) {
    let candidate = sanitizeId(svc.name);
    let idx = 2;
    while (usedIds.has(candidate)) {
      candidate = `${sanitizeId(svc.name)}_${idx++}`;
    }
    usedIds.add(candidate);
    idMap.set(svc.name, candidate);
  }

  const classified = services.map((svc) => ({
    svc,
    id: idMap.get(svc.name)!,
    meta: classifyService(svc),
  }));

  const hasEdge = classified.some((c) => c.meta.group === "edge");
  const hasApp = classified.some((c) => c.meta.group === "app");
  const hasData = classified.some((c) => c.meta.group === "data");

  const out: string[] = [
    `title: ${options.title || "Docker Compose Stack"}`,
    `subtitle: ${options.subtitle || "Auto-imported from compose.yaml via wirepulse"}`,
    `theme: ${options.theme || "auto"}`,
    `direction: LR`,
    `speed: normal`,
    ``,
  ];

  if (hasEdge) out.push(`group edge "Edge & Observability" color=cyan`);
  if (hasApp) out.push(`group app "Services" color=violet`);
  if (hasData) out.push(`group data "Data & Messaging" color=emerald`);
  out.push("");

  for (const { svc, id, meta } of classified) {
    const subParts: string[] = [];
    if (svc.image) {
      subParts.push(svc.image.split("/").pop() || svc.image);
    } else {
      subParts.push(meta.role);
    }
    const parts = [
      `node ${id} "${escapeQuote(svc.name)}"`,
      `sub="${escapeQuote(subParts[0])}"`,
      `icon=${meta.icon}`,
      `color=${meta.color}`,
      `group=${meta.group}`,
    ];
    if (svc.ports[0]) {
      const hostPort = svc.ports[0].split(":")[0];
      if (hostPort) parts.push(`badge=":${escapeQuote(hostPort)}"`);
    }
    if (meta.group === "edge" || meta.group === "app") {
      parts.push(`pulse=true`);
    }
    out.push(parts.join(" "));
  }

  out.push("");

  const edges: string[] = [];
  for (const { svc, id, meta } of classified) {
    for (const dep of svc.dependsOn) {
      const depId = idMap.get(dep);
      if (!depId) continue;
      const depEntry = classified.find((c) => c.id === depId);
      const flow = depEntry?.meta.icon === "bolt" ? "dash" : depEntry?.meta.icon === "queue" ? "pulse" : "packet";
      const label = depEntry?.meta.icon === "bolt" ? "cache" : depEntry?.meta.icon === "queue" ? "events" : "depends_on";
      edges.push(`${id} -> ${depId} "${label}" flow=${flow} color=${depEntry?.meta.color || meta.color}`);
    }
  }

  if (edges.length > 0) {
    out.push(...edges);
  }

  return out.join("\n") + "\n";
}
