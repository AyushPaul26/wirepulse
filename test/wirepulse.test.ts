import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";
import {
  compileDiagram,
  convertComposeToWirepulse,
  convertMermaidToWirepulse,
  extractSourceFromSvg,
  generateWirepulseFromSnapshot,
  handleMcpRequest,
  isDockerComposeSource,
  isMermaidSource,
  layoutDiagram,
  parseDiagram,
  parseDockerCompose,
  parseGitHubRepoRef,
  renderSvg,
  startStudioServer,
  TEMPLATES,
  updateNodeGridInSource,
  validateSvg,
} from "../src/index.js";

describe("parseDiagram (DSL & JSON)", () => {
  it("parses headers, groups, nodes, edges, and bidirectional arrows", () => {
    const src = `
# Sample architecture
title: Demo Flow
subtitle: Edge to DB
theme: auto
direction: LR
speed: fast

group core "Core API" color=violet
node web "Web App" sub="React" icon=browser color=cyan pulse=true
node api "API" sub="Node" icon=server color=violet badge="p99 3ms" group=core
node db "Postgres" icon=database color=emerald col=2 row=0

web -> api "HTTPS" flow=packet packets=2 color=cyan
api <-> db "SQL" flow=dash curve=ortho
`;
    const { spec, errors } = parseDiagram(src);
    assert.equal(errors.length, 0);
    assert.equal(spec.title, "Demo Flow");
    assert.equal(spec.subtitle, "Edge to DB");
    assert.equal(spec.theme, "auto");
    assert.equal(spec.speed, "fast");
    assert.equal(spec.groups.length, 1);
    assert.equal(spec.nodes.length, 3);
    assert.equal(spec.edges.length, 2);
    assert.equal(spec.edges[0].packets, 2);
    assert.equal(spec.edges[1].bidir, true);
    assert.equal(spec.edges[1].curve, "ortho");
    assert.equal(spec.nodes[2].col, 2);
    assert.equal(spec.nodes[2].row, 0);
  });

  it("parses JSON diagram specs cleanly", () => {
    const json = JSON.stringify({
      title: "JSON Spec",
      theme: "midnight",
      nodes: [
        { id: "a", label: "Client", icon: "user", color: "cyan" },
        { id: "b", label: "Server", icon: "server", color: "emerald" },
      ],
      edges: [{ from: "a", to: "b", label: "RPC", flow: "pulse" }],
    });
    const { spec, errors } = parseDiagram(json);
    assert.equal(errors.length, 0);
    assert.equal(spec.nodes.length, 2);
    assert.equal(spec.edges.length, 1);
    assert.equal(spec.edges[0].flow, "pulse");
  });

  it("updates node grid coordinates in source text without clobbering other attributes", () => {
    const src = `node api "API Gateway" icon=shield color=violet\nnode db "DB" col=1 row=0`;
    const updated1 = updateNodeGridInSource(src, "api", 2, 1);
    assert.ok(updated1.includes('node api "API Gateway" icon=shield color=violet col=2 row=1'));
    const updated2 = updateNodeGridInSource(updated1, "db", 3, 2);
    assert.ok(updated2.includes('node db "DB" col=3 row=2'));
  });

  it("reports line-numbered syntax diagnostics on unknown lines", () => {
    const { errors } = parseDiagram("theme: unknown-theme\nbogus statement here");
    assert.equal(errors.length, 2);
    assert.equal(errors[0].line, 1);
    assert.equal(errors[1].line, 2);
  });
});

describe("layoutDiagram", () => {
  it("handles cyclic graphs without infinite loops and computes group bounds", () => {
    const { spec } = parseDiagram(`
group g1 "Ring" color=cyan
node a "A" group=g1
node b "B" group=g1
node c "C"
a -> b
b -> a
b -> c
`);
    const layout = layoutDiagram(spec);
    assert.equal(layout.nodes.length, 3);
    assert.equal(layout.groups.length, 1);
    assert.ok(layout.width > 500);
    assert.ok(layout.height > 200);

    const g1 = layout.groups[0];
    const nodeA = layout.nodes.find((n) => n.node.id === "a")!;
    assert.ok(g1.x < nodeA.x);
    assert.ok(g1.y < nodeA.y);
    assert.ok(g1.x + g1.width > nodeA.x + nodeA.width);
  });

  it("supports top-to-bottom (TB) layout direction", () => {
    const { spec } = parseDiagram(`
direction: TB
node top "Top"
node mid "Mid"
node bot "Bottom"
top -> mid
mid -> bot
`);
    const layout = layoutDiagram(spec);
    const yTop = layout.nodes.find((n) => n.node.id === "top")!.y;
    const yMid = layout.nodes.find((n) => n.node.id === "mid")!.y;
    const yBot = layout.nodes.find((n) => n.node.id === "bot")!.y;
    assert.ok(yTop < yMid && yMid < yBot);
  });
});

describe("renderSvg & validateSvg", () => {
  it("compiles all built-in templates into GitHub-CSP-safe zero-JS animated SVGs", () => {
    for (const tpl of TEMPLATES) {
      const { svg, errors, validation } = compileDiagram(tpl.source);
      assert.equal(errors.length, 0, `Template "${tpl.id}" had parse errors`);
      assert.equal(validation.valid, true, `Template "${tpl.id}" failed SVG validation`);
      assert.equal(validation.githubSafe, true, `Template "${tpl.id}" failed GitHub CSP check`);
      assert.ok(svg.includes("prefers-reduced-motion"), `Template "${tpl.id}" missing reduced-motion rule`);
      assert.ok(!/<script/i.test(svg), `Template "${tpl.id}" must not contain <script>`);
    }
  });

  for (const { theme, mode, background, foreground } of [
    { theme: "catppuccin", mode: "dark", background: "#1e1e2e", foreground: "#cdd6f4" },
    { theme: "nord", mode: "dark", background: "#2e3440", foreground: "#eceff4" },
    { theme: "gruvbox", mode: "dark", background: "#282828", foreground: "#ebdbb2" },
    { theme: "solarized", mode: "light", background: "#fdf6e3", foreground: "#073642" },
    { theme: "dracula", mode: "dark", background: "#282a36", foreground: "#f8f8f2" },
    { theme: "tokyo-night", mode: "dark", background: "#1a1b26", foreground: "#c0caf5" },
  ]) {
    it(`compiles a GitHub-CSP-safe diagram with the ${theme} palette`, () => {
      const source = `
theme: ${theme}
node a "Client"
node b "Server"
a -> b
`;
      const { spec, errors } = parseDiagram(source);
      assert.deepEqual(errors, []);
      assert.equal(spec.theme, theme);

      const { svg, validation } = compileDiagram(source);
      assert.ok(svg.includes(`--wp-bg: ${background};`));
      assert.ok(svg.includes(`--wp-text: ${foreground};`));
      assert.ok(svg.includes(`color-scheme: ${mode};`));
      assert.equal(validation.valid, true);
      assert.equal(validation.githubSafe, true);
    });
  }

  it("embeds dark-mode media query for theme: auto and escapes XML special chars", () => {
    const { spec } = parseDiagram(`
title: Auth <OAuth2> & "PKCE"
theme: auto
node a "A & B" sub="1 < 2"
node b "C"
a -> b "x & y"
`);
    const svg = renderSvg(spec);
    assert.ok(svg.includes("@media (prefers-color-scheme: dark)"));
    assert.ok(svg.includes("Auth &lt;OAuth2&gt; &amp; &quot;PKCE&quot;"));
    assert.equal(validateSvg(svg).githubSafe, true);
  });

  it("flags unsafe SVGs containing scripts, event handlers, or external URLs", () => {
    const badSvg = `<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script><rect onclick="x()" /><image href="https://evil.test/a.png" /></svg>`;
    const res = validateSvg(badSvg);
    assert.equal(res.valid, false);
    assert.equal(res.githubSafe, false);
    const codes = new Set(res.issues.map((i) => i.code));
    assert.ok(codes.has("script-tag"));
    assert.ok(codes.has("inline-event-handler"));
    assert.ok(codes.has("external-asset-url"));
  });
});

describe("Studio HTTP server", () => {
  it("serves studio HTML and responds cleanly to /api/health, /api/render, and /api/move-node", async () => {
    const studio = await startStudioServer({ port: 0, version: "0.1.0" });
    try {
      const htmlRes = await fetch(studio.url);
      assert.equal(htmlRes.status, 200);
      const html = await htmlRes.text();
      assert.ok(html.includes("wirepulse studio"));
      assert.ok(html.includes("e.key === 'Escape'"));
      assert.ok(html.includes("(e.metaKey || e.ctrlKey) && e.key === 'Enter'"));

      const healthRes = await fetch(`${studio.url}/api/health`);
      const health = (await healthRes.json()) as { ok: boolean };
      assert.equal(health.ok, true);

      const renderRes = await fetch(`${studio.url}/api/render`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: TEMPLATES[0].source,
          previewMode: "dark",
        }),
      });
      const renderData = (await renderRes.json()) as {
        svg: string;
        validation: { githubSafe: boolean };
        nodeCount: number;
      };
      assert.equal(renderRes.status, 200);
      assert.equal(renderData.validation.githubSafe, true);
      assert.ok(renderData.nodeCount >= 5);
      assert.ok(renderData.svg.startsWith("<svg"));

      const moveRes = await fetch(`${studio.url}/api/move-node`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: TEMPLATES[0].source,
          nodeId: "agent",
          col: 2,
          row: 1,
        }),
      });
      const moveData = (await moveRes.json()) as { source: string };
      assert.ok(moveData.source.includes("col=2 row=1"));
    } finally {
      await studio.close();
    }
  });
});

describe("Mermaid importer", () => {
  it("detects and converts Mermaid flowcharts with subgraphs, shapes, and smart icons/colors", () => {
    const mmd = `
flowchart LR
  subgraph Backend
    GW[API Gateway]
    Cache[(Redis Cache)]
    DB[(PostgreSQL)]
    Queue[Kafka Bus]
  end
  Web[Web App] -->|HTTPS| GW
  GW -.->|lookup| Cache
  GW -->|write| DB
  GW ==>|event| Queue
`;
    assert.equal(isMermaidSource(mmd), true);
    assert.equal(isMermaidSource("title: Wirepulse\nnode a \"A\""), false);

    const wp = convertMermaidToWirepulse(mmd, { title: "Orders" });
    assert.ok(wp.includes("title: Orders"));
    assert.ok(wp.includes('group Backend "Backend"'));
    assert.ok(wp.includes("icon=shield"));
    assert.ok(wp.includes("icon=bolt"));
    assert.ok(wp.includes("icon=database"));
    assert.ok(wp.includes("icon=queue"));
    assert.ok(wp.includes("flow=dash"));
    assert.ok(wp.includes("flow=pulse"));

    // Auto-compile raw Mermaid directly via compileDiagram
    const compiled = compileDiagram(mmd);
    assert.equal(compiled.errors.length, 0);
    assert.equal(compiled.validation.githubSafe, true);
    assert.ok(compiled.svg.includes("API Gateway"));
  });
});

describe("Repo analyzer", () => {
  it("parses owner/repo and full GitHub URLs accurately", () => {
    assert.deepEqual(parseGitHubRepoRef("Rynia/wirepulse"), { owner: "Rynia", repo: "wirepulse" });
    assert.deepEqual(parseGitHubRepoRef("https://github.com/Rynia/wirepulse.git"), {
      owner: "Rynia",
      repo: "wirepulse",
    });
    assert.equal(parseGitHubRepoRef("not-a-repo"), null);
  });

  it("generates a GitHub-CSP-safe animated architecture SVG from a repo snapshot", () => {
    const wp = generateWirepulseFromSnapshot({
      name: "acme-saas",
      description: "Fullstack AI SaaS platform",
      files: [".github/workflows/ci.yml", "Dockerfile", "src/index.ts"],
      packageJson: {
        name: "acme-saas",
        dependencies: {
          next: "^15.0.0",
          express: "^5.0.0",
          "@anthropic-ai/sdk": "^0.30.0",
          prisma: "^6.0.0",
          redis: "^4.7.0",
        },
      },
    });

    assert.ok(wp.includes("Next.js App"));
    assert.ok(wp.includes("Express API"));
    assert.ok(wp.includes("AI / LLM Engine"));
    assert.ok(wp.includes("PostgreSQL"));
    assert.ok(wp.includes("Redis Cache"));

    const compiled = compileDiagram(wp);
    assert.equal(compiled.errors.length, 0);
    assert.equal(compiled.validation.githubSafe, true);
  });
});

describe("CLI end-to-end", () => {
  it("initializes a FastAPI stack with its proxy, data stores and worker", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "wirepulse-fastapi-"));
    try {
      const file = path.join(dir, "fastapi.wp");
      const cli = path.resolve(process.cwd(), "dist", "cli.js");
      execFileSync(process.execPath, [cli, "init", file, "--template", "fastapi"]);
      const source = fs.readFileSync(file, "utf8");
      for (const label of ["Nginx", "FastAPI", "PostgreSQL", "Redis", "Celery Worker"]) {
        assert.ok(source.includes(label), `Missing ${label}`);
      }
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

  it("runs init, import, build, build --light-dark, and validate successfully", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "wirepulse-cli-"));
    const cliPath = path.resolve(process.cwd(), "dist", "cli.js");
    const wpFile = path.join(tmpDir, "arch.wp");
    const svgFile = path.join(tmpDir, "arch.svg");
    const mmdFile = path.join(tmpDir, "legacy.mmd");
    const importedWp = path.join(tmpDir, "legacy.wp");

    try {
      execFileSync(process.execPath, [cliPath, "init", wpFile, "--template", "microservices-kafka"], {
        stdio: "pipe",
      });
      assert.ok(fs.existsSync(wpFile));

      fs.writeFileSync(mmdFile, "flowchart LR\n  A[Client] -->|HTTP| B[(Postgres)]\n", "utf8");
      execFileSync(process.execPath, [cliPath, "import", mmdFile, "-o", importedWp], {
        stdio: "pipe",
      });
      assert.ok(fs.existsSync(importedWp));
      assert.ok(fs.readFileSync(importedWp, "utf8").includes("icon=database"));

      execFileSync(process.execPath, [cliPath, "build", wpFile, "-o", svgFile], {
        stdio: "pipe",
      });
      assert.ok(fs.existsSync(svgFile));

      execFileSync(process.execPath, [cliPath, "validate", svgFile], {
        stdio: "pipe",
      });

      execFileSync(process.execPath, [cliPath, "build", wpFile, "-o", svgFile, "--light-dark"], {
        stdio: "pipe",
      });
      assert.ok(fs.existsSync(path.join(tmpDir, "arch-light.svg")));
      assert.ok(fs.existsSync(path.join(tmpDir, "arch-dark.svg")));

      const extractedWp = path.join(tmpDir, "extracted.wp");
      execFileSync(process.execPath, [cliPath, "extract", svgFile, "-o", extractedWp], {
        stdio: "pipe",
      });
      assert.ok(fs.readFileSync(extractedWp, "utf8").includes("title: High-Throughput Order Architecture"));

      const repoSvg = path.join(tmpDir, "self-repo.svg");
      execFileSync(process.execPath, [cliPath, "repo", process.cwd(), "-o", repoSvg], {
        stdio: "pipe",
      });
      assert.ok(fs.existsSync(repoSvg));
      assert.equal(validateSvg(fs.readFileSync(repoSvg, "utf8")).githubSafe, true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});

describe("Self-contained SVGs & MCP server (v0.4.0)", () => {
  it("embeds and extracts original .wp source inside GitHub-CSP-safe SVGs", () => {
    const src = 'title: Zero Rot\nnode a "Client" icon=browser\nnode b "API" icon=server\na -> b "HTTPS" flow=packet\n';
    const res = compileDiagram(src);
    assert.equal(res.validation.githubSafe, true);
    const extracted = extractSourceFromSvg(res.svg);
    assert.equal(extracted, src);
    assert.equal(extractSourceFromSvg("<svg></svg>"), null);
  });

  it("handles MCP JSON-RPC initialize, tools/list, compile_diagram, and extract_source", () => {
    const initRes = handleMcpRequest({ jsonrpc: "2.0", id: 1, method: "initialize" });
    assert.ok(initRes && initRes.result);

    const listRes = handleMcpRequest({ jsonrpc: "2.0", id: 2, method: "tools/list" });
    const tools = (listRes?.result as { tools: Array<{ name: string }> }).tools;
    assert.ok(tools.some((t) => t.name === "compile_diagram"));
    assert.ok(tools.some((t) => t.name === "extract_source"));

    const compileRes = handleMcpRequest({
      jsonrpc: "2.0",
      id: 3,
      method: "tools/call",
      params: {
        name: "compile_diagram",
        arguments: { source: 'title: MCP Test\nnode a "A"\nnode b "B"\na -> b\n' },
      },
    });
    const svgText = (compileRes?.result as { content: Array<{ text: string }> }).content[0].text;
    assert.ok(svgText.includes("<svg"));

    const extractRes = handleMcpRequest({
      jsonrpc: "2.0",
      id: 4,
      method: "tools/call",
      params: { name: "extract_source", arguments: { svg: svgText } },
    });
    const wpText = (extractRes?.result as { content: Array<{ text: string }> }).content[0].text;
    assert.ok(wpText.includes("title: MCP Test"));
  });

  it("returns isError and skips writing outPath when compile_diagram hits parse errors", () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "wp-mcp-err-"));
    const outFile = path.join(tmpDir, "should-not-exist.svg");
    try {
      const res = handleMcpRequest({
        jsonrpc: "2.0",
        id: 5,
        method: "tools/call",
        params: {
          name: "compile_diagram",
          arguments: { source: "not valid syntax line\n", outPath: outFile },
        },
      });
      const result = res?.result as { isError?: boolean; content: Array<{ text: string }> };
      assert.equal(result.isError, true);
      assert.ok(result.content[0].text.includes("Line 1:"));
      assert.equal(fs.existsSync(outFile), false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it("handles MCP get_template for a valid ID and an unknown ID", () => {
    const listRes = handleMcpRequest({ jsonrpc: "2.0", id: 6, method: "tools/list" });
    const tools = (listRes?.result as { tools: Array<{ name: string }> }).tools;
    assert.ok(tools.some((t) => t.name === "get_template"));

    const okRes = handleMcpRequest({
      jsonrpc: "2.0",
      id: 7,
      method: "tools/call",
      params: { name: "get_template", arguments: { id: TEMPLATES[0].id } },
    });
    const okResult = okRes?.result as { isError?: boolean; content: Array<{ text: string }> };
    assert.equal(okResult.isError, undefined);
    assert.equal(okResult.content[0].text, TEMPLATES[0].source);

    const missingRes = handleMcpRequest({
      jsonrpc: "2.0",
      id: 8,
      method: "tools/call",
      params: { name: "get_template", arguments: { id: "does-not-exist" } },
    });
    const missingResult = missingRes?.result as { isError?: boolean; content: Array<{ text: string }> };
    assert.equal(missingResult.isError, true);
    assert.ok(missingResult.content[0].text.includes("does-not-exist"));
    assert.ok(missingResult.content[0].text.includes(TEMPLATES[0].id));
  });
});

describe("Docker Compose importer & stack-card preset (v0.5.0)", () => {
  it("detects and converts Docker Compose YAML into a GitHub-CSP-safe animated SVG", () => {
    const compose = `
services:
  gateway:
    image: nginx:alpine
    ports:
      - "8080:80"
    depends_on:
      - api
  api:
    image: python:3.12-slim
    ports:
      - "8000:8000"
    depends_on:
      db:
        condition: service_healthy
      cache:
        condition: service_started
  cache:
    image: redis:7-alpine
  db:
    image: postgres:16-alpine
`;
    assert.equal(isDockerComposeSource(compose), true);
    assert.equal(isDockerComposeSource("flowchart LR\n  A --> B"), false);

    const services = parseDockerCompose(compose);
    const apiSvc = services.find((s) => s.name === "api")!;
    assert.deepEqual(apiSvc.dependsOn, ["db", "cache"]);

    const wp = convertComposeToWirepulse(compose, { title: "Demo Stack" });
    assert.ok(wp.includes("title: Demo Stack"));
    assert.ok(wp.includes("node gateway"));
    assert.ok(wp.includes("node db"));
    assert.ok(wp.includes("api -> db"));
    assert.ok(wp.includes("api -> cache"));
    assert.ok(!wp.includes("condition"));
    assert.ok(!wp.includes("restart"));

    const compiled = compileDiagram(wp);
    assert.equal(compiled.errors.length, 0);
    assert.equal(compiled.validation.githubSafe, true);
  });

  it("does not fabricate edges when Docker Compose services omit depends_on", () => {
    const compose = `
services:
  postgres:
    image: postgres:16
  redis:
    image: redis:7
  worker:
    image: node:22
`;
    const wp = convertComposeToWirepulse(compose);
    assert.ok(!wp.includes("->"));
    const compiled = compileDiagram(wp);
    assert.equal(compiled.errors.length, 0);
    assert.equal(compiled.validation.githubSafe, true);
  });

  it("parses host-IP short bindings, protocols, and long-syntax port objects", () => {
    const compose = `
services:
  proxy:
    image: nginx:1.27-alpine
    ports:
      - "127.0.0.1:8080:80"
      - "8443:443/tcp"
    depends_on:
      - api
  api:
    image: node:22-alpine
    ports:
      - target: 3000
        published: "3001"
        protocol: tcp
        mode: host
      - { target: 5432, published: "5432" }
  db:
    image: postgres:16-alpine
    ports:
      - target: 5432
        published: "5433"
        host_ip: 127.0.0.1
        protocol: tcp
  ipv6_edge:
    image: caddy:2-alpine
    ports:
      - "[::1]:9090:90"
`;
    const services = parseDockerCompose(compose);
    assert.deepEqual(
      services.map((s) => s.name),
      ["proxy", "api", "db", "ipv6_edge"]
    );
    assert.deepEqual(services[0].ports, ["127.0.0.1:8080:80", "8443:443/tcp"]);
    assert.deepEqual(services[1].ports, ["3001:3000/tcp", "5432:5432"]);
    assert.deepEqual(services[2].ports, ["127.0.0.1:5433:5432/tcp"]);
    assert.deepEqual(services[3].ports, ["[::1]:9090:90"]);

    const wp = convertComposeToWirepulse(compose);
    assert.ok(wp.includes('node proxy "proxy"'));
    assert.ok(wp.includes('badge=":8080"'));
    assert.ok(wp.includes('badge=":3001"'));
    assert.ok(wp.includes('badge=":5433"'));
    assert.ok(wp.includes('badge=":9090"'));
    assert.ok(wp.includes('proxy -> api "depends_on"'));
    assert.ok(!wp.includes("api -> db"));
    assert.ok(!wp.includes("target:"));
    assert.ok(!wp.includes("published:"));

    const compiled = compileDiagram(wp);
    assert.equal(compiled.errors.length, 0);
    assert.equal(compiled.validation.githubSafe, true);
  });

  it("imports named volumes and custom networks without inventing dependencies", () => {
    const compose = `
services:
  api:
    image: node:22
    ports:
      - "8080:80"
    volumes:
      - "pgdata:/data:ro"
      - ./local:/tmp/local
      - /anonymous
      - type: volume
        source: logs
        target: /logs
      - type: bind
        source: local
        target: /mnt
    networks:
      - backend
  db:
    image: postgres:16
    volumes:
      - target: /pg
        source: pgdata
        type: volume
    networks:
      backend:
        aliases:
          - database
  worker:
    image: node:22
    networks: [backend, frontend]
    volumes:
      - { type: volume, source: logs, target: /logs }
    depends_on: [db]
    deploy:
      labels:
        image: ignored
        networks: [wrong]
  idle:
    image: redis:7
volumes:
  pgdata:
  logs:
networks:
  backend:
  frontend:
`;
    const services = parseDockerCompose(compose);
    assert.deepEqual(services.map(s => s.name), ["api", "db", "worker", "idle"]);
    assert.deepEqual(services.map(s => [s.name, s.volumes, s.networks]), [
      ["api", ["pgdata", "logs"], ["backend"]],
      ["db", ["pgdata"], ["backend"]],
      ["worker", ["logs"], ["backend", "frontend"]],
      ["idle", [], []],
    ]);
    assert.equal(services[2].image, "node:22");
    const wp = convertComposeToWirepulse(compose);
    assert.ok(wp.includes('"Network: backend"'));
    assert.ok(wp.includes('"Networks: backend, frontend"'));
    assert.ok(wp.includes('badge=":8080 | vol:pgdata+1"'));
    assert.ok(wp.includes('badge="vol:pgdata"'));
    assert.ok(wp.includes('badge="vol:logs"'));
    assert.equal(wp.split("\n").filter(line => line.includes(" -> ")).length, 1);
    assert.ok(wp.includes('worker -> db "depends_on"'));
    assert.ok(!wp.includes("wrong"));
    assert.ok(!wp.includes("/tmp/local"));
    const compiled = compileDiagram(wp);
    assert.equal(compiled.errors.length, 0);
    assert.equal(compiled.validation.githubSafe, true);
  });

  it("keeps indentationless lists, named resources and nested options distinct", () => {
    const compose = [
      "services:",
      "  worker:",
      "    build: .",
      "    volumes:",
      "    - source:/data",
      "    - x:/data:ro",
      "    - C:/data:/host",
      "    - C:\\data:/host",
      "    - type: volume",
      "      source: cache",
      "      target: /cache",
      "      volume:",
      "        source: ignored",
      "    - cache:/another",
      "    networks:",
      "    - backend",
      "    - backend",
      "    deploy:",
      "      labels:",
      "        volumes: [wrong:/data]",
      "  other:",
      "    volumes: [data:/store, ./local:/mount]",
      "    networks: [frontend]",
    ].join("\n");
    const [worker, other] = parseDockerCompose(compose);
    assert.deepEqual(worker.volumes, ["source", "x", "cache"]);
    assert.deepEqual(worker.networks, ["backend"]);
    assert.deepEqual(other.volumes, ["data"]);
    assert.deepEqual(other.networks, ["frontend"]);
    assert.equal(isDockerComposeSource("services:\n  worker:\n    networks: [backend]"), true);
    assert.equal(compileDiagram(convertComposeToWirepulse(compose)).validation.githubSafe, true);
  });

  it("generates a compact profile stack-card preset from a repo snapshot", () => {
    const wp = generateWirepulseFromSnapshot(
      {
        name: "my-stack",
        description: "Full-stack TypeScript app",
        files: ["package.json", ".github/workflows/ci.yml", "Dockerfile"],
        packageJson: {
          name: "my-stack",
          dependencies: { next: "15.0.0", pg: "8.0.0", redis: "4.0.0", openai: "4.0.0" },
        },
      },
      { preset: "stack-card" }
    );
    assert.ok(wp.includes("title: my-stack — Tech Stack"));
    assert.ok(wp.includes('group stack "Stack Overview"'));
    const compiled = compileDiagram(wp);
    assert.equal(compiled.errors.length, 0);
    assert.equal(compiled.validation.githubSafe, true);
  });
});
