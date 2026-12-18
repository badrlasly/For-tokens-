import { z } from 'zod';

export type TargetIde =
  | 'google-antigravity'
  | 'cursor'
  | 'claude-code'
  | 'devin-desktop'
  | 'copilot'
  | 'generic';

export type TaskType = 'bug-fix' | 'feature' | 'single-file-edit' | 'explain-only';

export type TokenizerFamily =
  | 'cl100k_base'
  | 'o200k_base'
  | 'o200k_harmony'
  | 'anthropic_estimated'
  | 'google_estimated'
  | 'grok_estimated';

export type CacheTtlMode = 'short' | 'long';

export interface PricingTier {
  effectiveFrom: string; // YYYY-MM-DD
  inputPerM: number;
  outputPerM: number;
  cacheReadPerM: number;
  cacheWriteShortPerM: number;
  cacheWriteShortLabel: string;
  cacheWriteLongPerM: number;
  cacheWriteLongLabel: string;
  storagePerMPerHour: number;
}

export interface PricingCliff {
  thresholdTokens: number;
  includesCachedTokens: boolean;
  aboveInputPerM: number;
  aboveOutputPerM: number;
  multiplierLabel: string;
  description: string;
}

export interface ModelPricingEntry {
  id: string;
  slug: string;
  provider: 'Anthropic' | 'OpenAI' | 'Google' | 'DeepSeek';
  name: string;
  tokenizerFamily: TokenizerFamily;
  minCacheTokens: number;
  trailingSnapBackTokens?: number;
  cacheReadMultiplier: number;
  explicitStorageWarning?: boolean;
  bestEffortCache?: boolean;
  cliff?: PricingCliff;
  tiers: PricingTier[];
  notes: string;
}

export interface PricingCatalog {
  catalogVersion: string;
  currency: string;
  unit: string;
  models: ModelPricingEntry[];
}

export interface IdeLimitEntry {
  id: string;
  name: string;
  rulesFiles: string[];
  maxTokens: number | null;
  warnTokens: number | null;
  maxCharsWorkspace: number | null;
  maxCharsGlobal: number | null;
  recommendedAlwaysApplyWords: number;
  mcpDeferralNote: string;
  summary: string;
}

export interface FolklorePattern {
  id: string;
  phrase: string;
  regex: string;
  category:
    | 'redundant-reasoning'
    | 'wasted-branching'
    | 'scope-creep'
    | 'redundant-verification'
    | 'output-inflation'
    | 'broad-search';
  rationale: string;
}

export interface FolkloreMatch {
  id: string;
  matchedText: string;
  phrase: string;
  category: FolklorePattern['category'];
  rationale: string;
  index: number;
}

export interface ScopeLockOptions {
  noRefactor: boolean;
  stopBroadSearch: boolean;
  twoStrikeBreaker: boolean;
  beBriefOutput: boolean;
}

export interface ScopeLockInput {
  rawPrompt: string;
  targetIde: TargetIde;
  taskType: TaskType;
  targetFiles: string[];
  verifyCommand: string;
  options: ScopeLockOptions;
}

export interface ScopeLockResult {
  scrubbedGoal: string;
  assembledPrompt: string;
  removedFolklore: FolkloreMatch[];
  addedControlLines: string[];
  rawCharCount: number;
  assembledCharCount: number;
  estimatedRawTokens: number;
  estimatedAssembledTokens: number;
  addedControlTokensEstimate: number;
  ideHeaderNote: string;
}

export type FindingSeverity = 'info' | 'warning' | 'critical';

export interface AuditFinding {
  id: string;
  category: 'ide-limit' | 'mcp-bloat' | 'cache-stability' | 'gemini-floor' | 'secret';
  severity: FindingSeverity;
  title: string;
  detail: string;
  recommendation: string;
  line?: number;
}

export interface TaxAuditInput {
  content: string;
  targetIde: TargetIde;
  ruleScope: 'workspace' | 'global';
  alwaysApply: boolean;
  targetModelId?: string;
  exactTokenCount?: number;
}

export interface McpAuditStats {
  detected: boolean;
  serverCount: number;
  toolCount: number;
  estimatedSchemaTokens: number;
}

export interface TaxAuditResult {
  wordCount: number;
  charCount: number;
  estimatedTokens: number;
  tokenSource: 'exact' | 'estimated';
  mcp: McpAuditStats;
  findings: AuditFinding[];
  secretsCount: number;
  cacheStabilityScore: 'stable' | 'fragile' | 'busted';
}

export interface SecretMatch {
  type:
    | 'api-key'
    | 'jwt'
    | 'bearer-token'
    | 'private-key'
    | 'db-uri'
    | 'email';
  label: string;
  preview: string;
  line: number;
}

export interface PayloadCleanerOptions {
  minifyJson: boolean;
  aliasUuids: boolean;
  uuidAliasStyle: 'dollar' | 'int';
  normalizeNfc: boolean;
}

export interface UuidAliasEntry {
  alias: string;
  original: string;
  occurrences: number;
}

export interface PayloadCleanerResult {
  output: string;
  decodeMapText: string;
  jsonValid: boolean | null;
  jsonNotice: string | null;
  jsonSavedChars: number;
  uuidAliases: UuidAliasEntry[];
  uuidTotalReplacements: number;
  nfdDetected: boolean;
  codePointsBefore: number;
  codePointsAfter: number;
  combiningMarksReduced: number;
  charsBefore: number;
  charsAfter: number;
  estimatedTokensBefore: number;
  estimatedTokensAfter: number;
}

export interface LoopSimulationInput {
  modelId: string;
  simulationDate: string; // YYYY-MM-DD
  ttlMode: CacheTtlMode;
  startupTokens: number; // S
  userPromptTokens: number; // u_0
  toolTokensPerTurn: number; // u_tool
  outputTokensPerTurn: number; // r
  turns: number; // N
  cacheBustAtTurn?: number | null; // 1-indexed turn where cache is busted (e.g. 6)
  idleCacheHours?: number; // for Gemini 3.x explicit storage cost
}

export interface LoopCostBreakdown {
  scenarioId: string;
  label: string;
  description: string;
  turns: number;
  startupTokens: number;
  userPromptTokens: number;
  peakContextTokens: number;
  totalInputTokens: number;
  totalWriteTokens: number;
  totalReadTokens: number;
  totalOutputTokens: number;
  writeCost: number;
  readCost: number;
  uncachedInputCost: number;
  outputCost: number;
  storageCost: number;
  totalCost: number;
  deltaVsBaselinePct: number;
  cliffTriggered: boolean;
  belowMinCacheFloor: boolean;
  snapBackAdjusted: boolean;
}

export interface LoopSimulationResult {
  model: ModelPricingEntry;
  activeTier: PricingTier;
  nextTierChange: { effectiveFrom: string; summary: string } | null;
  scenarios: LoopCostBreakdown[];
  breakEvenTurnsShort: number;
  breakEvenTurnsLong: number;
  turn1LosesOnWritePremium: boolean;
  explicitStorageWarning: string | null;
  cliffWarning: string | null;
  minFloorWarning: string | null;
}

export interface TokenCountResult {
  family: TokenizerFamily;
  exact: boolean;
  tokens: number;
  rangeMin?: number;
  rangeMax?: number;
  label: string;
  note?: string;
}

export const ShareStateSchema = z.object({
  v: z.literal(1),
  tab: z.enum(['scope-lock', 'rules-auditor', 'payload-cleaner', 'loop-simulator']),
  ide: z.enum([
    'google-antigravity',
    'cursor',
    'claude-code',
    'devin-desktop',
    'copilot',
    'generic',
  ]),
  modelId: z.string().min(1).max(64),
  simulationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  scopeLock: z
    .object({
      rawPrompt: z.string().max(12000),
      taskType: z.enum(['bug-fix', 'feature', 'single-file-edit', 'explain-only']),
      targetFilesText: z.string().max(2000),
      verifyCommand: z.string().max(500),
      noRefactor: z.boolean(),
      stopBroadSearch: z.boolean(),
      twoStrikeBreaker: z.boolean(),
      beBriefOutput: z.boolean(),
    })
    .optional(),
  rulesAuditor: z
    .object({
      content: z.string().max(30000),
      ruleScope: z.enum(['workspace', 'global']),
      alwaysApply: z.boolean(),
    })
    .optional(),
  payloadCleaner: z
    .object({
      input: z.string().max(30000),
      minifyJson: z.boolean(),
      aliasUuids: z.boolean(),
      uuidAliasStyle: z.enum(['dollar', 'int']),
      normalizeNfc: z.boolean(),
    })
    .optional(),
  loopSim: z
    .object({
      startupTokens: z.number().min(0).max(2000000),
      userPromptTokens: z.number().min(1).max(500000),
      toolTokensPerTurn: z.number().min(0).max(500000),
      outputTokensPerTurn: z.number().min(1).max(200000),
      turns: z.number().int().min(1).max(100),
      ttlMode: z.enum(['short', 'long']),
      cacheBustAtTurn: z.number().int().min(2).max(100),
      idleCacheHours: z.number().min(0).max(48),
    })
    .optional(),
});

export type ShareState = z.infer<typeof ShareStateSchema>;
