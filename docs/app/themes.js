export const ACCENTS = {
    cyan: {
        dark: { stroke: "#22d3ee", glow: "#06b6d4", softBg: "rgba(34,211,238,0.13)", text: "#67e8f9" },
        light: { stroke: "#0891b2", glow: "#06b6d4", softBg: "rgba(8,145,178,0.10)", text: "#0e7490" },
    },
    violet: {
        dark: { stroke: "#a78bfa", glow: "#8b5cf6", softBg: "rgba(167,139,250,0.14)", text: "#c4b5fd" },
        light: { stroke: "#7c3aed", glow: "#8b5cf6", softBg: "rgba(124,58,237,0.10)", text: "#6d28d9" },
    },
    emerald: {
        dark: { stroke: "#34d399", glow: "#10b981", softBg: "rgba(52,211,153,0.13)", text: "#6ee7b7" },
        light: { stroke: "#059669", glow: "#10b981", softBg: "rgba(5,150,105,0.10)", text: "#047857" },
    },
    amber: {
        dark: { stroke: "#fbbf24", glow: "#f59e0b", softBg: "rgba(251,191,36,0.13)", text: "#fde68a" },
        light: { stroke: "#d97706", glow: "#f59e0b", softBg: "rgba(217,119,6,0.10)", text: "#b45309" },
    },
    rose: {
        dark: { stroke: "#fb7185", glow: "#f43f5e", softBg: "rgba(251,113,133,0.14)", text: "#fda4af" },
        light: { stroke: "#e11d48", glow: "#f43f5e", softBg: "rgba(225,29,72,0.10)", text: "#be123c" },
    },
    blue: {
        dark: { stroke: "#60a5fa", glow: "#3b82f6", softBg: "rgba(96,165,250,0.14)", text: "#93c5fd" },
        light: { stroke: "#2563eb", glow: "#3b82f6", softBg: "rgba(37,99,235,0.10)", text: "#1d4ed8" },
    },
    orange: {
        dark: { stroke: "#fb923c", glow: "#f97316", softBg: "rgba(251,146,60,0.14)", text: "#fdba74" },
        light: { stroke: "#ea580c", glow: "#f97316", softBg: "rgba(234,88,12,0.10)", text: "#c2410c" },
    },
    slate: {
        dark: { stroke: "#94a3b8", glow: "#64748b", softBg: "rgba(148,163,184,0.14)", text: "#cbd5e1" },
        light: { stroke: "#475569", glow: "#64748b", softBg: "rgba(71,85,105,0.10)", text: "#334155" },
    },
};
export const ACCENT_NAMES = Object.keys(ACCENTS);
const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Inter, Roboto, Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, 'SF Mono', Menlo, Consolas, 'Liberation Mono', monospace";
export const THEMES = {
    midnight: {
        mode: "dark",
        palette: {
            bg: "#0b1120",
            bgSecondary: "#0f172a",
            gridDot: "rgba(148, 163, 184, 0.16)",
            cardBg: "#111827",
            cardBorder: "#1e293b",
            textPrimary: "#f1f5f9",
            textSecondary: "#94a3b8",
            textMuted: "#64748b",
            edgeBase: "#334155",
            labelBg: "#0f172a",
            labelBorder: "#1e293b",
            groupBg: "rgba(30, 41, 59, 0.28)",
            groupBorder: "rgba(148, 163, 184, 0.26)",
            badgeBg: "rgba(15, 23, 42, 0.85)",
            shadowColor: "rgba(0, 0, 0, 0.45)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
    linear: {
        mode: "dark",
        palette: {
            bg: "#09090b",
            bgSecondary: "#121215",
            gridDot: "rgba(161, 161, 170, 0.14)",
            cardBg: "#141418",
            cardBorder: "#27272a",
            textPrimary: "#fafafa",
            textSecondary: "#a1a1aa",
            textMuted: "#71717a",
            edgeBase: "#3f3f46",
            labelBg: "#18181b",
            labelBorder: "#27272a",
            groupBg: "rgba(39, 39, 42, 0.24)",
            groupBorder: "rgba(161, 161, 170, 0.22)",
            badgeBg: "#1f1f24",
            shadowColor: "rgba(0, 0, 0, 0.55)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
    blueprint: {
        mode: "dark",
        palette: {
            bg: "#071a33",
            bgSecondary: "#0a2242",
            gridDot: "rgba(96, 165, 250, 0.24)",
            cardBg: "#0b2547",
            cardBorder: "#1e4b82",
            textPrimary: "#eff6ff",
            textSecondary: "#93c5fd",
            textMuted: "#60a5fa",
            edgeBase: "#2563eb",
            labelBg: "#081f3d",
            labelBorder: "#1d4ed8",
            groupBg: "rgba(37, 99, 235, 0.12)",
            groupBorder: "rgba(147, 197, 253, 0.35)",
            badgeBg: "rgba(7, 26, 51, 0.9)",
            shadowColor: "rgba(2, 10, 24, 0.55)",
            fontFamily: MONO,
            monoFamily: MONO,
        },
    },
    terminal: {
        mode: "dark",
        palette: {
            bg: "#050a07",
            bgSecondary: "#09130d",
            gridDot: "rgba(52, 211, 153, 0.18)",
            cardBg: "#0a160f",
            cardBorder: "#14532d",
            textPrimary: "#dcfce7",
            textSecondary: "#86efac",
            textMuted: "#4ade80",
            edgeBase: "#166534",
            labelBg: "#07110b",
            labelBorder: "#15803d",
            groupBg: "rgba(20, 83, 45, 0.18)",
            groupBorder: "rgba(74, 222, 128, 0.30)",
            badgeBg: "#052e16",
            shadowColor: "rgba(0, 0, 0, 0.6)",
            fontFamily: MONO,
            monoFamily: MONO,
        },
    },
    catppuccin: {
        mode: "dark",
        palette: {
            bg: "#1e1e2e",
            bgSecondary: "#181825",
            gridDot: "rgba(166, 173, 200, 0.16)",
            cardBg: "#313244",
            cardBorder: "#585b70",
            textPrimary: "#cdd6f4",
            textSecondary: "#bac2de",
            textMuted: "#a6adc8",
            edgeBase: "#7f849c",
            labelBg: "#181825",
            labelBorder: "#585b70",
            groupBg: "rgba(49, 50, 68, 0.45)",
            groupBorder: "rgba(166, 173, 200, 0.30)",
            badgeBg: "#45475a",
            shadowColor: "rgba(17, 17, 27, 0.55)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
    nord: {
        mode: "dark",
        palette: {
            bg: "#2e3440",
            bgSecondary: "#3b4252",
            gridDot: "rgba(216, 222, 233, 0.16)",
            cardBg: "#3b4252",
            cardBorder: "#4c566a",
            textPrimary: "#eceff4",
            textSecondary: "#e5e9f0",
            textMuted: "#d8dee9",
            edgeBase: "#81a1c1",
            labelBg: "#2e3440",
            labelBorder: "#4c566a",
            groupBg: "rgba(67, 76, 94, 0.45)",
            groupBorder: "rgba(216, 222, 233, 0.30)",
            badgeBg: "#434c5e",
            shadowColor: "rgba(0, 0, 0, 0.45)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
    gruvbox: {
        mode: "dark",
        palette: {
            bg: "#282828",
            bgSecondary: "#32302f",
            gridDot: "rgba(189, 174, 147, 0.16)",
            cardBg: "#3c3836",
            cardBorder: "#665c54",
            textPrimary: "#ebdbb2",
            textSecondary: "#d5c4a1",
            textMuted: "#bdae93",
            edgeBase: "#928374",
            labelBg: "#1d2021",
            labelBorder: "#665c54",
            groupBg: "rgba(80, 73, 69, 0.45)",
            groupBorder: "rgba(189, 174, 147, 0.30)",
            badgeBg: "#504945",
            shadowColor: "rgba(29, 32, 33, 0.55)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
    solarized: {
        mode: "light",
        palette: {
            bg: "#fdf6e3",
            bgSecondary: "#eee8d5",
            gridDot: "rgba(88, 110, 117, 0.16)",
            cardBg: "#fdf6e3",
            cardBorder: "#93a1a1",
            textPrimary: "#073642",
            textSecondary: "#586e75",
            textMuted: "#657b83",
            edgeBase: "#657b83",
            labelBg: "#fdf6e3",
            labelBorder: "#93a1a1",
            groupBg: "rgba(238, 232, 213, 0.72)",
            groupBorder: "rgba(88, 110, 117, 0.36)",
            badgeBg: "#eee8d5",
            shadowColor: "rgba(0, 43, 54, 0.10)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
    dracula: {
        mode: "dark",
        palette: {
            bg: "#282a36",
            bgSecondary: "#21222c",
            gridDot: "rgba(189, 147, 249, 0.18)",
            cardBg: "#44475a",
            cardBorder: "#6272a4",
            textPrimary: "#f8f8f2",
            textSecondary: "#c8c8d4",
            textMuted: "#6272a4",
            edgeBase: "#6272a4",
            labelBg: "#282a36",
            labelBorder: "#6272a4",
            groupBg: "rgba(68, 71, 90, 0.42)",
            groupBorder: "rgba(189, 147, 249, 0.30)",
            badgeBg: "#44475a",
            shadowColor: "rgba(0, 0, 0, 0.50)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
    "tokyo-night": {
        mode: "dark",
        palette: {
            bg: "#1a1b26",
            bgSecondary: "#16161e",
            gridDot: "rgba(122, 162, 247, 0.16)",
            cardBg: "#24283b",
            cardBorder: "#3b4261",
            textPrimary: "#c0caf5",
            textSecondary: "#a9b1d6",
            textMuted: "#565f89",
            edgeBase: "#3b4261",
            labelBg: "#1a1b26",
            labelBorder: "#3b4261",
            groupBg: "rgba(36, 40, 59, 0.45)",
            groupBorder: "rgba(122, 162, 247, 0.30)",
            badgeBg: "#24283b",
            shadowColor: "rgba(0, 0, 0, 0.50)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
    paper: {
        mode: "light",
        palette: {
            bg: "#ffffff",
            bgSecondary: "#f8fafc",
            gridDot: "rgba(100, 116, 139, 0.20)",
            cardBg: "#ffffff",
            cardBorder: "#cbd5e1",
            textPrimary: "#0f172a",
            textSecondary: "#475569",
            textMuted: "#64748b",
            edgeBase: "#94a3b8",
            labelBg: "#ffffff",
            labelBorder: "#cbd5e1",
            groupBg: "rgba(241, 245, 249, 0.72)",
            groupBorder: "rgba(100, 116, 139, 0.36)",
            badgeBg: "#f1f5f9",
            shadowColor: "rgba(15, 23, 42, 0.08)",
            fontFamily: SANS,
            monoFamily: MONO,
        },
    },
};
export const THEME_NAMES = [
    "auto",
    "midnight",
    "linear",
    "blueprint",
    "terminal",
    "paper",
    "catppuccin",
    "nord",
    "gruvbox",
    "solarized",
    "dracula",
    "tokyo-night",
];
function paletteToCssVars(p, mode) {
    const lines = [
        `--wp-bg: ${p.bg};`,
        `--wp-bg-2: ${p.bgSecondary};`,
        `--wp-grid: ${p.gridDot};`,
        `--wp-card: ${p.cardBg};`,
        `--wp-border: ${p.cardBorder};`,
        `--wp-text: ${p.textPrimary};`,
        `--wp-sub: ${p.textSecondary};`,
        `--wp-muted: ${p.textMuted};`,
        `--wp-edge: ${p.edgeBase};`,
        `--wp-label-bg: ${p.labelBg};`,
        `--wp-label-border: ${p.labelBorder};`,
        `--wp-group-bg: ${p.groupBg};`,
        `--wp-group-border: ${p.groupBorder};`,
        `--wp-badge-bg: ${p.badgeBg};`,
        `--wp-shadow: ${p.shadowColor};`,
        `--wp-font: ${p.fontFamily};`,
        `--wp-mono: ${p.monoFamily};`,
    ];
    for (const name of ACCENT_NAMES) {
        const a = ACCENTS[name][mode];
        lines.push(`--wp-${name}: ${a.stroke};`, `--wp-${name}-glow: ${a.glow};`, `--wp-${name}-soft: ${a.softBg};`, `--wp-${name}-text: ${a.text};`);
    }
    return lines.join("\n      ");
}
/**
 * Generates CSS variables block inside `<style>`.
 * For `theme: "auto"`, defaults to clean GitHub Light and switches seamlessly
 * to GitHub Midnight Dark via `@media (prefers-color-scheme: dark)`.
 */
export function buildThemeCss(theme) {
    if (theme === "auto") {
        return `
    svg {
      color-scheme: light dark;
      ${paletteToCssVars(THEMES.paper.palette, "light")}
    }
    @media (prefers-color-scheme: dark) {
      svg {
        ${paletteToCssVars(THEMES.midnight.palette, "dark")}
      }
    }`;
    }
    const chosen = THEMES[theme] ?? THEMES.midnight;
    return `
    svg {
      color-scheme: ${chosen.mode};
      ${paletteToCssVars(chosen.palette, chosen.mode)}
    }`;
}
