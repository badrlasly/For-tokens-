import { Check, Link2, ShieldAlert } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  DEMO_LOOP_SIM,
  DEMO_PAYLOAD_CLEANER,
  DEMO_RULES_MCP,
  DEMO_SCOPE_LOCK,
} from '../../data/demo-presets';
import { getModelById, PRICING_CATALOG } from '../../lib/engines/loop-simulator';
import { hasHighRiskSecrets, scanSecrets } from '../../lib/engines/secret-scanner';
import type { ShareState, TargetIde } from '../../lib/engines/types';
import { decodeShareState, encodeShareState } from '../../lib/share-state';
import { LoopSimulatorTab, type LoopSimState } from './LoopSimulatorTab';
import { PayloadCleanerTab, type PayloadCleanerState } from './PayloadCleanerTab';
import { RulesAuditorTab, type RulesAuditorState } from './RulesAuditorTab';
import { ScopeLockTab, type ScopeLockState } from './ScopeLockTab';

export type WorkbenchTabId =
  | 'scope-lock'
  | 'rules-auditor'
  | 'payload-cleaner'
  | 'loop-simulator';

interface WorkbenchShellProps {
  initialIde?: TargetIde;
  initialModelId?: string;
  initialTab?: WorkbenchTabId;
}

const TABS: { id: WorkbenchTabId; label: string; shortDesc: string }[] = [
  { id: 'scope-lock', label: 'Scope-Lock Builder', shortDesc: 'Scrub folklore & lock turns' },
  { id: 'rules-auditor', label: 'Rules & MCP Auditor', shortDesc: 'Turn-1 prefix & cache linter' },
  { id: 'payload-cleaner', label: 'Payload Cleaner', shortDesc: 'Lossless JSON / UUID / NFC' },
  { id: 'loop-simulator', label: 'Loop Simulator', shortDesc: 'Quadratic KV-cache & cliffs' },
];

const IDES: { id: TargetIde; label: string }[] = [
  { id: 'claude-code', label: 'Claude Code' },
  { id: 'google-antigravity', label: 'Google Antigravity' },
  { id: 'cursor', label: 'Cursor' },
  { id: 'devin-desktop', label: 'Windsurf / Devin Desktop' },
  { id: 'copilot', label: 'GitHub Copilot' },
  { id: 'generic', label: 'Generic Agent' },
];

export function WorkbenchShell({
  initialIde = 'claude-code',
  initialModelId = DEMO_LOOP_SIM.modelId,
  initialTab = 'scope-lock',
}: WorkbenchShellProps) {
  const [activeTab, setActiveTab] = useState<WorkbenchTabId>(initialTab);
  const [ide, setIde] = useState<TargetIde>(initialIde);
  const [modelId, setModelId] = useState<string>(initialModelId);
  const [simulationDate, setSimulationDate] = useState<string>(
    DEMO_LOOP_SIM.simulationDate
  );

  const [scopeLock, setScopeLock] = useState<ScopeLockState>({
    rawPrompt: DEMO_SCOPE_LOCK.rawPrompt,
    taskType: 'bug-fix',
    targetFilesText: DEMO_SCOPE_LOCK.targetFilesText,
    verifyCommand: DEMO_SCOPE_LOCK.verifyCommand,
    noRefactor: true,
    stopBroadSearch: true,
    twoStrikeBreaker: true,
    beBriefOutput: true,
  });

  const [rulesAuditor, setRulesAuditor] = useState<RulesAuditorState>({
    content: DEMO_RULES_MCP,
    ruleScope: 'workspace',
    alwaysApply: true,
  });

  const [payloadCleaner, setPayloadCleaner] = useState<PayloadCleanerState>({
    input: DEMO_PAYLOAD_CLEANER,
    minifyJson: true,
    aliasUuids: true,
    uuidAliasStyle: 'dollar',
    normalizeNfc: true,
  });

  const [loopSim, setLoopSim] = useState<LoopSimState>({
    startupTokens: DEMO_LOOP_SIM.startupTokens,
    userPromptTokens: DEMO_LOOP_SIM.userPromptTokens,
    toolTokensPerTurn: DEMO_LOOP_SIM.toolTokensPerTurn,
    outputTokensPerTurn: DEMO_LOOP_SIM.outputTokensPerTurn,
    turns: DEMO_LOOP_SIM.turns,
    ttlMode: DEMO_LOOP_SIM.ttlMode,
    cacheBustAtTurn: DEMO_LOOP_SIM.cacheBustAtTurn,
    idleCacheHours: DEMO_LOOP_SIM.idleCacheHours,
  });

  const [shareStatus, setShareStatus] = useState<'idle' | 'copied' | 'secret-blocked'>(
    'idle'
  );

  // Sync external route presets when props change
  useEffect(() => {
    setIde(initialIde);
  }, [initialIde]);

  useEffect(() => {
    setModelId(initialModelId);
  }, [initialModelId]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  // Restore #s= state on initial mount and hash changes
  useEffect(() => {
    const applyHash = () => {
      const decoded = decodeShareState(window.location.hash);
      if (!decoded) return;
      setActiveTab(decoded.tab);
      setIde(decoded.ide);
      setModelId(decoded.modelId);
      setSimulationDate(decoded.simulationDate);
      if (decoded.scopeLock) setScopeLock(decoded.scopeLock);
      if (decoded.rulesAuditor) setRulesAuditor(decoded.rulesAuditor);
      if (decoded.payloadCleaner) setPayloadCleaner(decoded.payloadCleaner);
      if (decoded.loopSim) setLoopSim(decoded.loopSim);
    };
    applyHash();
    window.addEventListener('hashchange', applyHash);
    return () => window.removeEventListener('hashchange', applyHash);
  }, []);

  const activeModel = useMemo(() => getModelById(modelId), [modelId]);

  const activeSecrets = useMemo(() => {
    const combined = [scopeLock.rawPrompt, rulesAuditor.content, payloadCleaner.input].join(
      '\n'
    );
    return scanSecrets(combined);
  }, [scopeLock.rawPrompt, rulesAuditor.content, payloadCleaner.input]);

  const handleShare = async (forceShare = false) => {
    if (!forceShare && hasHighRiskSecrets(activeSecrets)) {
      setShareStatus('secret-blocked');
      return;
    }

    const payload: ShareState = {
      v: 1,
      tab: activeTab,
      ide,
      modelId,
      simulationDate,
      scopeLock,
      rulesAuditor,
      payloadCleaner,
      loopSim,
    };

    const hash = encodeShareState(payload);
    window.history.replaceState(null, '', hash);
    const fullUrl = `${window.location.origin}${window.location.pathname}${hash}`;

    try {
      await navigator.clipboard.writeText(fullUrl);
    } catch {
      // Clipboard may be blocked in headless browsers; URL hash is still updated
    }
    setShareStatus('copied');
    window.setTimeout(() => setShareStatus('idle'), 2400);
  };

  return (
    <section
      id="workbench"
      aria-label="ScopeLock Interactive Workbench"
      className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-10"
    >
      <div className="obsidian-card overflow-hidden">
        {/* Workbench Top Context Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-white/[0.09] flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
          {/* 4-Tab Segmented Switcher */}
          <div
            role="tablist"
            aria-label="Workbench modules"
            className="grid grid-cols-2 sm:flex sm:items-center gap-1"
          >
            {TABS.map((tab) => {
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  role="tab"
                  id={`tab-${tab.id}`}
                  aria-selected={selected}
                  aria-controls={`panel-${tab.id}`}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer text-center ${
                    selected
                      ? 'bg-white text-black'
                      : 'text-white/65 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Shared Context Selectors + #s= Share */}
          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
            <label className="sr-only" htmlFor="wb-ide-select">
              Target IDE
            </label>
            <select
              id="wb-ide-select"
              value={ide}
              onChange={(e) => setIde(e.target.value as TargetIde)}
              className="flex-1 sm:flex-none max-w-[165px] truncate rounded-full bg-[#121215] border border-white/[0.11] px-3 py-1.5 text-xs text-white/90 focus:outline-none focus:border-white/30 cursor-pointer"
            >
              {IDES.map((item) => (
                <option key={item.id} value={item.id} className="bg-[#0B0B0C] text-white">
                  {item.label}
                </option>
              ))}
            </select>

            <label className="sr-only" htmlFor="wb-model-select">
              Target Model
            </label>
            <select
              id="wb-model-select"
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              className="flex-1 sm:flex-none max-w-[175px] truncate rounded-full bg-[#121215] border border-white/[0.11] px-3 py-1.5 text-xs text-white/90 focus:outline-none focus:border-white/30 cursor-pointer"
            >
              {PRICING_CATALOG.models.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#0B0B0C] text-white">
                  {m.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => handleShare(false)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.12] px-3.5 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {shareStatus === 'copied' ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                  <span>#s= Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Share #s= Link</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Secret warning if user clicked Share while credentials exist */}
        {shareStatus === 'secret-blocked' && (
          <div className="px-5 sm:px-7 pt-4">
            <div className="rounded-2xl border border-red-400/35 bg-red-500/[0.1] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2 text-red-100">
                <ShieldAlert className="h-4 w-4 text-red-400 shrink-0" />
                <span>
                  Share paused: credentials were detected in one of your tabs. Strip secrets
                  first or confirm if these are safe dummy tokens.
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShareStatus('idle')}
                  className="px-3 py-1 rounded-full border border-white/15 text-white/80 hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleShare(true)}
                  className="px-3 py-1 rounded-full bg-red-500 text-white font-medium hover:bg-red-400 cursor-pointer"
                >
                  Share anyway
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Active Tab Panel */}
        <div
          role="tabpanel"
          id={`panel-${activeTab}`}
          aria-labelledby={`tab-${activeTab}`}
          className="p-5 sm:p-7"
        >
          {activeTab === 'scope-lock' && (
            <ScopeLockTab
              state={scopeLock}
              onChange={setScopeLock}
              targetIde={ide}
              modelId={modelId}
              onSimulateHandoff={(assembledTokens) => {
                setLoopSim((prev) => ({
                  ...prev,
                  userPromptTokens: Math.max(150, Math.min(2000, assembledTokens)),
                  turns: 10,
                }));
                setActiveTab('loop-simulator');
              }}
            />
          )}

          {activeTab === 'rules-auditor' && (
            <RulesAuditorTab
              state={rulesAuditor}
              onChange={setRulesAuditor}
              targetIde={ide}
              modelId={modelId}
              onSendPrefixToSimulator={(prefixTokens) => {
                setLoopSim((prev) => ({
                  ...prev,
                  startupTokens: prefixTokens,
                }));
                setActiveTab('loop-simulator');
              }}
            />
          )}

          {activeTab === 'payload-cleaner' && (
            <PayloadCleanerTab
              state={payloadCleaner}
              onChange={setPayloadCleaner}
              tokenizerFamily={activeModel.tokenizerFamily}
            />
          )}

          {activeTab === 'loop-simulator' && (
            <LoopSimulatorTab
              state={loopSim}
              onChange={setLoopSim}
              modelId={modelId}
              onModelChange={setModelId}
              simulationDate={simulationDate}
              onDateChange={setSimulationDate}
            />
          )}
        </div>

        {/* Quiet Local-First Footer Bar inside Workbench */}
        <div className="px-5 sm:px-7 py-3 border-t border-white/[0.07] bg-white/[0.015] flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/45">
          <span>
            100% browser memory · Off-thread js-tiktoken Web Worker · Zero backend or LLM API
            calls
          </span>
          <span className="font-mono">
            State sharing uses URL hash fragments (#s=...) only
          </span>
        </div>
      </div>
    </section>
  );
}
