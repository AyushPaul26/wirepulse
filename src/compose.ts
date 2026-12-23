import type { AccentColor } from "./types.js";

export interface ComposeService {
  name: string;
  image?: string;
  ports: string[];
  dependsOn: string[];
  volumes: string[];
  networks: string[];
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
  return /(^|\n)\s*services\s*:/m.test(text) && /(image|build|ports|depends_on|volumes|networks)\s*:/m.test(text);
}

interface PendingPort {
  hostIp?: string;
  published?: string;
  target?: string;
  protocol?: string;
}

function formatLongPort(port: PendingPort): string | null {
  const target = port.target?.trim();
  const published = port.published?.trim();
  const hostIp = port.hostIp?.trim();
  const protocol = port.protocol?.trim();
  let spec: string;
  if (published && target) {
    spec = hostIp ? `${hostIp}:${published}:${target}` : `${published}:${target}`;
  } else if (published) {
    spec = hostIp ? `${hostIp}:${published}` : published;
  } else if (target) {
    spec = target;
  } else {
    return null;
  }
  return protocol ? `${spec}/${protocol}` : spec;
}

function parsePortEntryField(port: PendingPort, entry: string): boolean {
  const kv = /^(host_ip|published|target|protocol)\s*:\s*(.+)$/.exec(entry);
  if (!kv) return false;
  const key = kv[1];
  const value = stripQuotes(kv[2]);
  if (!value) return true;
  if (key === "host_ip") port.hostIp = value;
  else if (key === "published") port.published = value;
  else if (key === "target") port.target = value;
  else if (key === "protocol") port.protocol = value;
  return true;
}

function extractHostPort(portSpec: string): string | undefined {
  const withoutProto = portSpec.trim().replace(/\/(tcp|udp|sctp)$/i, "");
  // Handle IPv6 host binding like [::1]:8080:80
  const ipv6Match = /^\[[^\]]+\]:([^:]+):[^:]+$/.exec(withoutProto);
  if (ipv6Match) return ipv6Match[1];
  const parts = withoutProto.split(":");
  if (parts.length >= 3) {
    // e.g. 127.0.0.1:8080:80 -> 8080
    return parts[parts.length - 2];
  }
  return parts[0] || undefined;
}

interface PendingVolume {
  type?: string;
  source?: string;
}

function parseVolumeField(volume: PendingVolume, entry: string): boolean {
  const kv = /^(type|source|target|read_only|consistency|volume|bind|tmpfs)\s*:(?:\s+(.*)|$)/.exec(entry);
  if (!kv) return false;
  if (kv[1] === "type") volume.type = stripQuotes(kv[2] ?? "");
  if (kv[1] === "source") volume.source = stripQuotes(kv[2] ?? "");
  return true;
}

function addNamedResource(resources: string[], value: string): void {
  const name = stripQuotes(value);
  // Named resources, not host paths, anonymous mounts or interpolation.
  if (/^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(name) && !resources.includes(name)) {
    resources.push(name);
  }
}

function addShortVolume(volumes: string[], value: string): void {
  const entry = stripQuotes(value);
  if (/^[A-Za-z]:\\/.test(entry) || /^[A-Za-z]:\/[^:]*:[\\/]/.test(entry)) return;
  const colon = entry.indexOf(":");
  if (colon > 0) addNamedResource(volumes, entry.slice(0, colon));
}

/**
 * Zero-dependency parser for the core subset of Docker Compose YAML
 * (`services`, `image`, `depends_on`, `ports`, named volumes and networks).
 */
export function parseDockerCompose(yamlText: string): ComposeService[] {
  const lines = yamlText.replace(/\r\n/g, "\n").split("\n");
  const services: ComposeService[] = [];

  let inServices = false;
  let servicesIndent = 0;
  let serviceIndent: number | null = null;
  let current: ComposeService | null = null;
  let section: "depends_on" | "ports" | "volumes" | "networks" | null = null;
  let propertyIndent: number | null = null;
  let resourceIndent: number | null = null;
  let volumeFieldIndent: number | null = null;
  let pendingVolume: PendingVolume | null = null;
  let sectionIndent = 0;
  let dependsOnChildIndent: number | null = null;
  let portItemIndent: number | null = null;
  let pendingPort: PendingPort | null = null;

  const flushPendingPort = (): void => {
    if (current && pendingPort) {
      const formatted = formatLongPort(pendingPort);
      if (formatted) current.ports.push(formatted);
    }
    pendingPort = null;
  };

  const flushPendingVolume = (): void => {
    if (current && pendingVolume?.type === "volume" && pendingVolume.source) {
      addNamedResource(current.volumes, pendingVolume.source);
    }
    pendingVolume = null;
    volumeFieldIndent = null;
  };

  const resetSection = (): void => {
    flushPendingPort();
    flushPendingVolume();
    section = null;
    dependsOnChildIndent = null;
    portItemIndent = null;
    resourceIndent = null;
  };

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
      resetSection();
      inServices = false;
      current = null;
      section = null;
      break;
    }

    if (serviceIndent === null && /^[A-Za-z0-9_.-]+\s*:/.test(clean)) {
      serviceIndent = indent;
    }

    if (serviceIndent !== null && indent === serviceIndent && /^[A-Za-z0-9_.-]+\s*:/.test(clean)) {
      resetSection();
      const name = clean.slice(0, clean.indexOf(":")).trim();
      current = { name, ports: [], dependsOn: [], volumes: [], networks: [] };
      propertyIndent = null;
      services.push(current);
      continue;
    }

    if (!current || serviceIndent === null) continue;

    if (indent > serviceIndent) {
      if (section && (indent > sectionIndent || (indent === sectionIndent && /^-\s/.test(clean)))) {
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
        } else if (section === "networks") {
          if (resourceIndent === null) resourceIndent = indent;
          if (indent === resourceIndent) {
            const listMatch = /^-\s*(.+)$/.exec(clean);
            const mapMatch = /^([A-Za-z0-9_.-]+)\s*:/.exec(clean);
            if (listMatch) addNamedResource(current.networks, listMatch[1]);
            else if (mapMatch) addNamedResource(current.networks, mapMatch[1]);
          }
          continue;
        } else if (section === "volumes") {
          const listMatch = /^-\s*(.+)$/.exec(clean);
          if (listMatch && (resourceIndent === null || indent === resourceIndent)) {
            flushPendingVolume();
            resourceIndent = indent;
            const item = listMatch[1].trim();
            if (item.startsWith("{") && item.endsWith("}")) {
              const entry: PendingVolume = {};
              for (const field of item.slice(1, -1).split(",")) parseVolumeField(entry, field.trim());
              pendingVolume = entry;
              flushPendingVolume();
            } else {
              const entry: PendingVolume = {};
              if (parseVolumeField(entry, item)) pendingVolume = entry;
              else addShortVolume(current.volumes, item);
            }
          } else if (pendingVolume && resourceIndent !== null && indent > resourceIndent) {
            if (volumeFieldIndent === null) volumeFieldIndent = indent;
            if (indent === volumeFieldIndent) parseVolumeField(pendingVolume, clean);
          }
          continue;
        } else if (section === "ports") {
          const listMatch = /^-\s*(.+)$/.exec(clean);
          if (listMatch && (portItemIndent === null || indent === portItemIndent)) {
            flushPendingPort();
            portItemIndent = indent;
            const item = listMatch[1].trim();
            // Inline flow-mapping: { target: 5432, published: "5432", protocol: tcp }
            if (item.startsWith("{") && item.endsWith("}")) {
              const flowPort: PendingPort = {};
              for (const part of item.slice(1, -1).split(",")) {
                parsePortEntryField(flowPort, part.trim());
              }
              const formatted = formatLongPort(flowPort);
              if (formatted) current.ports.push(formatted);
              continue;
            }
            // Start of multi-line long-syntax object: - target: 5432
            const longPort: PendingPort = {};
            if (parsePortEntryField(longPort, item)) {
              pendingPort = longPort;
              continue;
            }
            current.ports.push(stripQuotes(item));
            continue;
          }
          if (pendingPort && (portItemIndent === null || indent > portItemIndent)) {
            if (parsePortEntryField(pendingPort, clean)) {
              continue;
            }
            // Ignore unrecognized long-syntax keys (e.g. mode, name, app_protocol)
            continue;
          }
        }
      }

      if (indent <= sectionIndent) resetSection();

      // Only direct service properties, not nested deploy/labels/healthcheck fields.
      if (propertyIndent === null) propertyIndent = indent;
      if (indent !== propertyIndent) continue;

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

      const resourceMatch = /^(volumes|networks)\s*:\s*(.*)$/.exec(clean);
      if (resourceMatch) {
        resetSection();
        const kind = resourceMatch[1] as "volumes" | "networks";
        const inline = /^\[(.*)\]$/.exec(resourceMatch[2]);
        if (inline) {
          for (const value of inline[1].split(",")) {
            if (kind === "volumes") addShortVolume(current.volumes, value);
            else addNamedResource(current.networks, value);
          }
        } else if (!resourceMatch[2]) {
          section = kind;
          sectionIndent = indent;
        }
        continue;
      }

      if (/^ports\s*:/.test(clean)) {
        section = "ports";
        sectionIndent = indent;
        portItemIndent = null;
        continue;
      }

      if (/^[A-Za-z0-9_.-]+\s*:/.test(clean)) {
        section = null;
      }
    }
  }

  resetSection();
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

  // Group services with the same explicit network membership, without implying
  // a dependency or assigning multi-network services to just one network.
  const networkGroups = new Map<string, { id: string; label: string }>();
  const groupsByService = new Map<string, string>();
  for (const { svc, id, meta } of classified) {
    if (svc.networks.length === 0) {
      groupsByService.set(id, meta.group);
      continue;
    }
    const names = [...svc.networks].sort();
    const key = names.join(",");
    let group = networkGroups.get(key);
    if (!group) {
      group = { id: `network_${networkGroups.size + 1}`, label: `${names.length === 1 ? "Network" : "Networks"}: ${names.join(", ")}` };
      networkGroups.set(key, group);
    }
    groupsByService.set(id, group.id);
  }
  const hasEdge = classified.some((c) => groupsByService.get(c.id) === "edge");
  const hasApp = classified.some((c) => groupsByService.get(c.id) === "app");
  const hasData = classified.some((c) => groupsByService.get(c.id) === "data");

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
  for (const group of networkGroups.values()) {
    out.push(`group ${group.id} "${escapeQuote(group.label)}" color=cyan`);
  }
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
      `group=${groupsByService.get(id)}`,
    ];
    const badges: string[] = [];
    if (svc.ports[0]) {
      const hostPort = extractHostPort(svc.ports[0]);
      if (hostPort) badges.push(`:${hostPort}`);
    }
    if (svc.volumes.length > 0) {
      const label = `vol:${svc.volumes[0]}${svc.volumes.length > 1 ? `+${svc.volumes.length - 1}` : ""}`;
      const compact = [...badges, label].join(" | ");
      badges.push(compact.length <= 28 ? label : `vol:${svc.volumes.length}`);
      out.push(`# ${id} named volumes: ${svc.volumes.join(", ")}`);
    }
    if (badges.length > 0) parts.push(`badge="${escapeQuote(badges.join(" | "))}"`);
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
