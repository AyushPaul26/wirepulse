import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { compileDiagram, extractSourceFromSvg, VERSION } from "./index.js";
import { TEMPLATES, getTemplateById } from "./templates.js";
import { ACCENT_NAMES, THEME_NAMES } from "./themes.js";
import type { ThemeName } from "./types.js";

export interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, unknown>;
}

export interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: unknown;
  error?: { code: number; message: string; data?: unknown };
}

const MCP_TOOLS = [
  {
    name: "compile_diagram",
    description:
      "Compile a wirepulse .wp DSL or Mermaid flowchart into a pure zero-JS, GitHub-README-safe animated SVG (with embedded editable source).",
    inputSchema: {
      type: "object",
      properties: {
        source: {
          type: "string",
          description: "Diagram source in wirepulse .wp DSL, JSON, or Mermaid flowchart syntax.",
        },
        theme: {
          type: "string",
          description: `Optional theme override (${THEME_NAMES.join(", ")}).`,
        },
        outPath: {
          type: "string",
          description: "Optional file path to write the compiled .svg directly to disk.",
        },
      },
      required: ["source"],
    },
  },
  {
    name: "extract_source",
    description:
      "Extract the original editable .wp DSL source embedded inside a wirepulse-generated SVG file.",
    inputSchema: {
      type: "object",
      properties: {
        svg: {
          type: "string",
          description: "Raw SVG markup (or pass filePath instead).",
        },
        filePath: {
          type: "string",
          description: "Path to a .svg file on disk to extract embedded .wp source from.",
        },
      },
    },
  },
  {
    name: "list_themes",
    description: "List all built-in wirepulse color themes and accent colors.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "list_templates",
    description: "List all built-in wirepulse architecture templates with their IDs and descriptions.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "get_template",
    description: "Get the full .wp source of a built-in wirepulse architecture template by ID.",
    inputSchema: {
      type: "object",
      properties: {
        id: {
          type: "string",
          description: "Template ID from list_templates.",
        },
      },
      required: ["id"],
    },
  },
];

function toolText(text: string, isError = false) {
  return {
    content: [{ type: "text", text }],
    ...(isError ? { isError: true } : {}),
  };
}

export function handleMcpRequest(req: JsonRpcRequest): JsonRpcResponse | null {
  const id = req.id ?? null;

  // Notifications have no id and expect no response
  if (req.method === "notifications/initialized" || (req.id === undefined && req.method.startsWith("notifications/"))) {
    return null;
  }

  if (req.method === "initialize") {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        protocolVersion: "2024-11-05",
        capabilities: { tools: {} },
        serverInfo: { name: "wirepulse", version: VERSION },
      },
    };
  }

  if (req.method === "ping") {
    return { jsonrpc: "2.0", id, result: {} };
  }

  if (req.method === "tools/list") {
    return { jsonrpc: "2.0", id, result: { tools: MCP_TOOLS } };
  }

  if (req.method === "tools/call") {
    const params = req.params ?? {};
    const toolName = String(params.name ?? "");
    const args = (params.arguments ?? {}) as Record<string, unknown>;

    if (toolName === "list_themes") {
      return {
        jsonrpc: "2.0",
        id,
        result: toolText(
          JSON.stringify({ themes: THEME_NAMES, accents: ACCENT_NAMES }, null, 2)
        ),
      };
    }

    if (toolName === "list_templates") {
      const list = TEMPLATES.map((t) => ({
        id: t.id,
        name: t.name,
        description: t.description,
      }));
      return {
        jsonrpc: "2.0",
        id,
        result: toolText(JSON.stringify(list, null, 2)),
      };
    }

    if (toolName === "get_template") {
      const templateId = typeof args.id === "string" ? args.id.trim() : "";
      const template = templateId ? getTemplateById(templateId) : undefined;
      if (!template) {
        const available = TEMPLATES.map((t) => t.id).join(", ");
        return {
          jsonrpc: "2.0",
          id,
          result: toolText(
            `Template not found: ${templateId || "(missing id)"}. Available templates: ${available}`,
            true
          ),
        };
      }
      return {
        jsonrpc: "2.0",
        id,
        result: toolText(template.source),
      };
    }

    if (toolName === "compile_diagram") {
      const source = typeof args.source === "string" ? args.source : "";
      if (!source.trim()) {
        return {
          jsonrpc: "2.0",
          id,
          result: toolText("Error: 'source' must be a non-empty string.", true),
        };
      }
      const theme =
        typeof args.theme === "string" && (THEME_NAMES as readonly string[]).includes(args.theme)
          ? (args.theme as ThemeName)
          : undefined;
      const res = compileDiagram(source, { theme });

      if (res.errors.length > 0) {
        const msg =
          "Parse errors:\n" +
          res.errors.map((e) => `Line ${e.line}: ${e.message}`).join("\n");
        return {
          jsonrpc: "2.0",
          id,
          result: toolText(msg, true),
        };
      }

      if (typeof args.outPath === "string" && args.outPath.trim()) {
        const resolved = path.resolve(args.outPath);
        const dir = path.dirname(resolved);
        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(resolved, res.svg, "utf8");
        return {
          jsonrpc: "2.0",
          id,
          result: toolText(
            JSON.stringify(
              {
                writtenTo: resolved,
                bytes: Buffer.byteLength(res.svg, "utf8"),
                cspSafe: res.validation.githubSafe,
                parseErrors: res.errors,
              },
              null,
              2
            )
          ),
        };
      }

      return {
        jsonrpc: "2.0",
        id,
        result: toolText(res.svg),
      };
    }

    if (toolName === "extract_source") {
      let svgText = typeof args.svg === "string" ? args.svg : "";
      if (!svgText && typeof args.filePath === "string") {
        const resolved = path.resolve(args.filePath);
        if (!fs.existsSync(resolved)) {
          return {
            jsonrpc: "2.0",
            id,
            result: toolText(`Error: File not found: ${resolved}`, true),
          };
        }
        svgText = fs.readFileSync(resolved, "utf8");
      }
      const extracted = extractSourceFromSvg(svgText);
      if (extracted === null) {
        return {
          jsonrpc: "2.0",
          id,
          result: toolText("No embedded wirepulse source found in this SVG.", true),
        };
      }
      return {
        jsonrpc: "2.0",
        id,
        result: toolText(extracted),
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Unknown tool: ${toolName}` },
    };
  }

  return {
    jsonrpc: "2.0",
    id,
    error: { code: -32601, message: `Method not found: ${req.method}` },
  };
}

export function startMcpServer(): void {
  const rl = readline.createInterface({
    input: process.stdin,
    crlfDelay: Infinity,
  });

  rl.on("line", (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const req = JSON.parse(trimmed) as JsonRpcRequest;
      const res = handleMcpRequest(req);
      if (res) {
        process.stdout.write(`${JSON.stringify(res)}\n`);
      }
    } catch (err) {
      const errorRes: JsonRpcResponse = {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: `Parse error: ${err instanceof Error ? err.message : String(err)}`,
        },
      };
      process.stdout.write(`${JSON.stringify(errorRes)}\n`);
    }
  });
}
