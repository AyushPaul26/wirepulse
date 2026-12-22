export type ThemeName =
  | "auto"
  | "midnight"
  | "paper"
  | "blueprint"
  | "linear"
  | "terminal"
  | "catppuccin"
  | "nord"
  | "gruvbox"
  | "solarized"
  | "dracula"
  | "tokyo-night";

export type AccentColor =
  | "cyan"
  | "violet"
  | "emerald"
  | "amber"
  | "rose"
  | "blue"
  | "orange"
  | "slate";

export type FlowStyle = "packet" | "dash" | "pulse" | "solid";
export type FlowSpeed = "slow" | "normal" | "fast";
export type LayoutDirection = "LR" | "TB";
export type CurveStyle = "smooth" | "ortho" | "straight";

export interface DiagramGroup {
  id: string;
  label: string;
  color: AccentColor;
}

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  icon: string;
  color: AccentColor;
  badge?: string;
  group?: string;
  pulse?: boolean;
  col?: number;
  row?: number;
  x?: number;
  y?: number;
}

export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  flow: FlowStyle;
  speed?: FlowSpeed;
  color?: AccentColor;
  bidir?: boolean;
  packets?: number;
  curve?: CurveStyle;
}

export interface DiagramSpec {
  title?: string;
  subtitle?: string;
  theme: ThemeName;
  direction: LayoutDirection;
  speed: FlowSpeed;
  groups: DiagramGroup[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
}

export interface ParseError {
  line: number;
  message: string;
}

export interface ParseResult {
  spec: DiagramSpec;
  errors: ParseError[];
}

export interface LayoutNode {
  node: DiagramNode;
  col: number;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutGroup {
  group: DiagramGroup;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface LayoutEdge {
  edge: DiagramEdge;
  pathD: string;
  reversePathD: string;
  labelX: number;
  labelY: number;
  startX: number;
  startY: number;
  endX: number;
  endY: number;
  color: AccentColor;
}

export interface LayoutResult {
  width: number;
  height: number;
  headerHeight: number;
  nodes: LayoutNode[];
  groups: LayoutGroup[];
  edges: LayoutEdge[];
}

export interface RenderOptions {
  theme?: ThemeName;
  speedMultiplier?: number;
  paused?: boolean;
  showGrid?: boolean;
  includeWatermark?: boolean;
}

export interface ValidationIssue {
  severity: "error" | "warn";
  code: string;
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  githubSafe: boolean;
  bytes: number;
  issues: ValidationIssue[];
}
