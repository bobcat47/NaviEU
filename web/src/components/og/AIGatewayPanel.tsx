import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Shield, ShieldCheck, ArrowRight, Lock, Cloud, Server, Gauge, ScrollText,
  CheckCircle2, AlertTriangle, Ban, Loader2, Trash2, Brain, KeyRound, Sparkles,
} from 'lucide-react';
import {
  ogRun, getPolicy, setEgress, canSetEgress, DATA_CLASS_LABELS, ALL_CLASSES,
  PIPELINES, getStats, resetStats, totals, getCloudProvider, setCloudProvider,
  localEngineReady, recentRuns, verifyAuditChain, clearAuditLog,
  setMlScannerUrl, getMlScannerUrl,
} from '@/og/gateway';
import type { DataClass, EgressDecision, AuditRun } from '@/og/types';

interface AIGatewayPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

const DECISIONS: { id: EgressDecision; label: string; icon: React.ReactNode; tone: string; hint: string }[] = [
  { id: 'local', label: 'On-device', icon: <Server size={13} />, tone: 'text-emerald-700 border-emerald-300 bg-emerald-50', hint: 'Runs locally, never leaves device' },
  { id: 'cloud', label: 'Cloud', icon: <Cloud size={13} />, tone: 'text-sky-700 border-sky-300 bg-sky-50', hint: 'Opt-in egress to your endpoint' },
  { id: 'blocked', label: 'Blocked', icon: <Ban size={13} />, tone: 'text-rose-700 border-rose-300 bg-rose-50', hint: 'No model sees this, ever' },
];

export default function AIGatewayPanel({ isOpen, onClose }: AIGatewayPanelProps) {
  const [, force] = useState(0);
  const rerender = useCallback(() => force((n) => n + 1), []);
  const [testing, setTesting] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ id: string; ok: boolean; text: string } | null>(null);
  const [cloudForm, setCloudForm] = useState({ endpoint: '', apiKey: '', model: 'gpt-4o-mini' });
  const [scannerUrl, setScannerUrl] = useState('');
  const [auditRuns, setAuditRuns] = useState<AuditRun[]>([]);
  const [chainCheck, setChainCheck] = useState<{ valid: boolean; checked: number } | null>(null);
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const cfg = getCloudProvider();
      setCloudForm({ endpoint: cfg?.endpoint ?? '', apiKey: '', model: cfg?.model ?? 'gpt-4o-mini' });
      setScannerUrl(getMlScannerUrl() ?? '');
      refreshAudit();
      setChainCheck(null);
      setTestResult(null);
    }
  }, [isOpen]);

  const refreshAudit = async () => setAuditRuns(await recentRuns(30));

  const policy = getPolicy();
  const stats = getStats();
  const t = totals(stats);
  const cloudConfigured = !!getCloudProvider();
  const cloudOptedIn = (Object.values(policy.classes) as EgressDecision[]).includes('cloud');
  const mode = cloudOptedIn ? 'CLOUD OPT-IN' : 'FULLY LOCAL';

  const runTest = async (pipelineId: string) => {
    setTesting(pipelineId);
    setTestResult(null);
    try {
      const r = await ogRun({ pipelineId, prompt: 'Hello NaviBot, please confirm you are reachable and cite your source [self-check].' });
      setTestResult({
        id: pipelineId,
        ok: r.outcome === 'success',
        text: r.outcome === 'success'
          ? `${r.decision === 'cloud' ? 'cloud' : 'local'} · ${r.latencyMs}ms · judge: ${r.judge}${r.estCostUsd > 0 ? ` · $${r.estCostUsd.toFixed(5)}` : ''}`
          : `${r.outcome}: ${r.text.slice(0, 120)}`,
      });
    } finally {
      setTesting(null);
      rerender();
      refreshAudit();
    }
  };

  const handleVerify = async () => {
    setVerifying(true);
    const res = await verifyAuditChain();
    setChainCheck(res);
    setVerifying(false);
  };

  const decisionOf = (c: DataClass): EgressDecision => policy.classes[c];
  const statsFor = (id: string) => stats[id];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.2 } }}
          className="fixed inset-0 z-[1250] overflow-y-auto"
          style={{ background: '#F4F1EA', backgroundImage: 'radial-gradient(ellipse 70% 45% at 15% 0%, rgba(244,114,182,0.12), transparent), radial-gradient(ellipse 70% 45% at 90% 100%, rgba(52,211,153,0.14), transparent)' }}
          onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
        >
          <style>{`
            .og-card { background: rgba(255,255,255,0.75); backdrop-filter: blur(18px); border: 1px solid rgba(15,23,42,0.07); box-shadow: 0 20px 50px -18px rgba(15,23,42,0.16); }
            .og-chip { transition: all 0.18s cubic-bezier(0.16,1,0.3,1); }
            .og-chip:not(.og-active) { opacity: 0.45; }
            .og-chip:not(:disabled):hover { opacity: 1; transform: translateY(-1px); }
            .og-field { background: rgba(255,255,255,0.85); border: 1px solid rgba(15,23,42,0.1); transition: border-color 0.2s, box-shadow 0.2s; }
            .og-field:focus-within { border-color: rgba(15,23,42,0.3); box-shadow: 0 0 0 3px rgba(15,23,42,0.06); }
            .og-input { background: transparent; outline: none; width: 100%; font-size: 12px; color: #0f172a; }
            .og-input::placeholder { color: #94a3b8; }
          `}</style>

          <motion.button onClick={onClose} aria-label="Close AI Gateway" whileHover={{ scale: 1.08, rotate: 90 }} whileTap={{ scale: 0.94 }}
            className="fixed top-5 right-5 z-10 flex cursor-pointer items-center justify-center rounded-full border border-slate-900/10 bg-white/80 backdrop-blur-md"
            style={{ width: 42, height: 42, boxShadow: '0 6px 18px rgba(15,23,42,0.12)' }}>
            <X size={18} className="text-slate-700" />
          </motion.button>

          <div className="relative z-[1] mx-auto flex min-h-full w-full max-w-2xl flex-col px-5 pt-12 pb-12">
            {/* header */}
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 shadow-lg">
                <ShieldCheck size={24} className="text-white" />
              </span>
              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">AI Gateway</h1>
                <p className="text-[13px] text-slate-500">OGAC governance spine · every model call goes through one door</p>
              </div>
              <span className={`ml-auto rounded-full px-3.5 py-1.5 text-[11px] font-bold tracking-wide ${mode === 'FULLY LOCAL' ? 'bg-emerald-100 text-emerald-700' : 'bg-sky-100 text-sky-700'}`}>
                {mode}
              </span>
            </div>

            {/* status strip */}
            <div className="og-card relative mt-6 grid grid-cols-2 gap-3 rounded-2xl p-4 sm:grid-cols-4">
              <button
                onClick={() => { resetStats(); rerender(); }}
                title="Reset counters"
                className="absolute -top-2 right-3 flex cursor-pointer items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[9px] font-bold text-slate-400 shadow-sm transition-colors hover:text-slate-700"
              >
                <Trash2 size={10} /> Reset
              </button>
              {[
                { label: 'Total calls', value: String(t.calls), icon: <Gauge size={15} /> },
                { label: 'Blocked', value: String(t.blocked), icon: <Ban size={15} /> },
                { label: 'Cloud egress', value: String(t.cloudCalls), icon: <Cloud size={15} /> },
                { label: 'Est. cost', value: `$${t.cost.toFixed(4)}`, icon: <Sparkles size={15} /> },
              ].map((s) => (
                <div key={s.label} className="flex items-center gap-2.5">
                  <span className="text-slate-400">{s.icon}</span>
                  <div>
                    <p className="text-lg font-bold leading-none text-slate-900">{s.value}</p>
                    <p className="mt-1 text-[10px] font-medium uppercase tracking-wider text-slate-400">{s.label}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* ===== egress leash ===== */}
            <section className="mt-6">
              <SectionHead icon={<Lock size={13} />} title="Egress leash" sub="Where each data class may run. Tighten freely; loosening below org default is impossible." />
              <div className="og-card mt-3 divide-y divide-slate-900/5 rounded-2xl">
                {ALL_CLASSES.map((c) => {
                  const cur = decisionOf(c);
                  const floorBlocksCloud = !canSetEgress(c, 'cloud');
                  return (
                    <div key={c} className="flex flex-col gap-2.5 p-4 sm:flex-row sm:items-center">
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">{DATA_CLASS_LABELS[c].label}</p>
                        <p className="text-[11px] text-slate-500">{DATA_CLASS_LABELS[c].desc}</p>
                        {floorBlocksCloud && (
                          <p className="mt-0.5 flex items-center gap-1 text-[10px] font-medium text-rose-500">
                            <Lock size={9} /> org floor: cloud forbidden
                          </p>
                        )}
                      </div>
                      <div className="flex gap-1.5">
                        {DECISIONS.map((d) => {
                          const allowed = d.id !== 'cloud' || !floorBlocksCloud;
                          const active = cur === d.id;
                          return (
                            <button
                              key={d.id}
                              disabled={!allowed}
                              title={allowed ? d.hint : 'Forbidden by org floor'}
                              onClick={() => { setEgress(c, d.id); rerender(); }}
                              className={`og-chip flex cursor-pointer items-center gap-1 rounded-full border px-2.5 py-1.5 text-[11px] font-semibold ${d.tone} ${active ? 'og-active shadow-sm' : ''} ${!allowed ? 'cursor-not-allowed' : ''}`}
                            >
                              {d.icon}{d.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ===== guardrails ===== */}
            <section className="mt-6">
              <SectionHead icon={<Shield size={13} />} title="Guardrails" sub="Deterministic floor always on; ML scanner optional and fail-closed." />
              <div className="og-card mt-3 rounded-2xl p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                      <CheckCircle2 size={15} className="text-emerald-500" /> Regex PII floor
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">Emails, phones, postcodes, IPs, card and SSN-like numbers are redacted before any egress. Cannot be disabled.</p>
                  </div>
                  <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-bold text-emerald-700">ALWAYS ON</span>
                </div>
                <div className="mt-4 border-t border-slate-900/5 pt-4">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-900">
                    <Brain size={15} className="text-violet-500" /> ML content scanner
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-500">{getMlScannerUrl() ? 'CONFIGURED' : 'OPTIONAL'}</span>
                  </p>
                  <div className="og-field mt-2 flex items-center gap-2 rounded-xl px-3 py-2">
                    <input className="og-input" placeholder="LLM-Guard-compatible /analyze endpoint URL (empty = off)"
                      value={scannerUrl} onChange={(e) => setScannerUrl(e.target.value)}
                      onBlur={() => { setMlScannerUrl(scannerUrl.trim() || null); rerender(); }} />
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-400">When configured: every prompt is analyzed pre-egress; scanner failure blocks the call (fail-closed).</p>
                </div>
              </div>
            </section>

            {/* ===== pipelines ===== */}
            <section className="mt-6">
              <SectionHead icon={<Sparkles size={13} />} title="Pipelines" sub="Model + guardrails + eval bound once per use case. Test any pipeline end-to-end." />
              <div className="mt-3 space-y-3">
                {PIPELINES.map((p) => {
                  const s = statsFor(p.id);
                  const busy = testing === p.id;
                  return (
                    <div key={p.id} className="og-card rounded-2xl p-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-900 text-white"><Brain size={17} /></span>
                        <div className="flex-1">
                          <p className="text-sm font-semibold text-slate-900">{p.name}</p>
                          <p className="text-[11px] text-slate-500">{p.description}</p>
                          <div className="mt-1.5 flex flex-wrap gap-1">
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold text-slate-600">CLASS: {p.dataClass.toUpperCase()}</span>
                            {p.guardrails.map((g) => (
                              <span key={g} className="rounded-full bg-emerald-50 px-2 py-0.5 text-[9px] font-bold text-emerald-700">{g.replace(/_/g, ' ').toUpperCase()}</span>
                            ))}
                          </div>
                        </div>
                        <button onClick={() => runTest(p.id)} disabled={busy}
                          className="flex cursor-pointer items-center gap-1.5 rounded-full bg-slate-900 px-3.5 py-2 text-[11px] font-semibold text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-50">
                          {busy ? <Loader2 size={12} className="animate-spin" /> : <ArrowRight size={12} />}
                          {busy ? 'Running' : 'Test run'}
                        </button>
                      </div>
                      {s && (
                        <p className="mt-2.5 border-t border-slate-900/5 pt-2 text-[10px] text-slate-500">
                          {s.calls} calls · {s.blocked} blocked · {s.cloudCalls} cloud · avg {(s.totalLatencyMs / s.calls).toFixed(0)}ms · ${s.estCostUsd.toFixed(5)}
                        </p>
                      )}
                      {testResult?.id === p.id && (
                        <p className={`mt-2 flex items-start gap-1.5 rounded-lg p-2 text-[11px] ${testResult.ok ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>
                          {testResult.ok ? <CheckCircle2 size={13} className="mt-0.5 shrink-0" /> : <AlertTriangle size={13} className="mt-0.5 shrink-0" />}
                          {testResult.text}
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* ===== cloud provider ===== */}
            <section className="mt-6">
              <SectionHead icon={<KeyRound size={13} />} title="Cloud provider (opt-in)" sub="OpenAI-compatible endpoint. Only masked content ever reaches it. Key stays in this browser." />
              <div className="og-card mt-3 space-y-3 rounded-2xl p-4">
                <div className="og-field rounded-xl px-3 py-2">
                  <input className="og-input" placeholder="Endpoint URL, e.g. https://api.openai.com/v1" value={cloudForm.endpoint}
                    onChange={(e) => setCloudForm({ ...cloudForm, endpoint: e.target.value })} />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="og-field rounded-xl px-3 py-2">
                    <input className="og-input" type="password" placeholder="API key (stored locally)" value={cloudForm.apiKey}
                      onChange={(e) => setCloudForm({ ...cloudForm, apiKey: e.target.value })} />
                  </div>
                  <div className="og-field rounded-xl px-3 py-2">
                    <input className="og-input" placeholder="Model, e.g. gpt-4o-mini" value={cloudForm.model}
                      onChange={(e) => setCloudForm({ ...cloudForm, model: e.target.value })} />
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => { setCloudProvider({ endpoint: cloudForm.endpoint.trim(), apiKey: cloudForm.apiKey.trim(), model: cloudForm.model.trim() || 'gpt-4o-mini' }); rerender(); }}
                    className="rounded-full bg-slate-900 px-4 py-2 text-[11px] font-semibold text-white transition-transform hover:scale-105 active:scale-95">
                    Save provider
                  </button>
                  <button
                    onClick={() => { setCloudProvider(null); setCloudForm({ endpoint: '', apiKey: '', model: 'gpt-4o-mini' }); rerender(); }}
                    className="rounded-full border border-slate-900/10 bg-white/70 px-4 py-2 text-[11px] font-semibold text-slate-600">
                    Remove
                  </button>
                  <span className="ml-auto flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
                    <span className={`h-2 w-2 rounded-full ${cloudConfigured ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                    {cloudConfigured ? 'configured' : 'not configured'}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400">
                  Local engine: {localEngineReady() ? 'ready (offline by construction)' : 'unavailable'} · Policy alone decides what may use this provider.
                </p>
              </div>
            </section>

            {/* ===== audit ===== */}
            <section className="mt-6">
              <div className="flex items-end justify-between">
                <SectionHead icon={<ScrollText size={13} />} title="Audit log" sub="Append-only, hash-chained, device-signed. Nothing edits history." />
                <div className="flex gap-2">
                  <button onClick={handleVerify} disabled={verifying}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full bg-emerald-600 px-3.5 py-2 text-[11px] font-semibold text-white transition-transform hover:scale-105 active:scale-95 disabled:opacity-50">
                    {verifying ? <Loader2 size={12} className="animate-spin" /> : <ShieldCheck size={12} />}
                    {verifying ? 'Verifying…' : 'Verify chain'}
                  </button>
                  <button onClick={async () => { await clearAuditLog(); refreshAudit(); rerender(); }}
                    className="flex cursor-pointer items-center gap-1.5 rounded-full border border-slate-900/10 bg-white/70 px-3.5 py-2 text-[11px] font-semibold text-slate-500">
                    <Trash2 size={12} /> Clear
                  </button>
                </div>
              </div>
              {chainCheck && (
                <p className={`mt-2 flex items-center gap-1.5 rounded-lg p-2.5 text-[11px] font-medium ${chainCheck.valid ? 'bg-emerald-50 text-emerald-800' : 'bg-rose-50 text-rose-700'}`}>
                  {chainCheck.valid ? <CheckCircle2 size={14} /> : <AlertTriangle size={14} />}
                  {chainCheck.valid ? `Chain intact — ${chainCheck.checked} records verified against device signature.` : `TAMPERED — break at record ${chainCheck.checked}.`}
                </p>
              )}
              <div className="og-card mt-3 divide-y divide-slate-900/5 rounded-2xl">
                {auditRuns.length === 0 && <p className="p-4 text-center text-[11px] text-slate-400">No runs yet. Test a pipeline above.</p>}
                {auditRuns.slice(0, 12).map((r) => (
                  <div key={r.id} className="flex items-center gap-3 p-3">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${r.outcome === 'success' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[12px] font-medium text-slate-800">
                        {r.pipeline} <span className="text-slate-400">→</span> <span className="text-slate-500">{r.outcome}</span>
                      </p>
                      <p className="text-[10px] text-slate-400">
                        {new Date(r.ts).toLocaleTimeString()} · {r.decision} · {r.latencyMs}ms{r.piiRedactions > 0 ? ` · ${r.piiRedactions} redaction${r.piiRedactions > 1 ? 's' : ''}` : ''} · judge {r.judge}
                      </p>
                    </div>
                    <code className="shrink-0 text-[9px] text-slate-300">{r.hash.slice(0, 8)}…</code>
                  </div>
                ))}
              </div>
            </section>

            <div className="mt-8 text-center text-[10px] text-slate-400">
              Governance spine adapted from <span className="font-semibold text-slate-500">off-grid-ai/OGAC</span> · re-implemented on-device for NaviEU · no telemetry, no accounts
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function SectionHead({ icon, title, sub }: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <div>
      <h2 className="flex items-center gap-1.5 text-sm font-bold tracking-tight text-slate-900">{icon}{title}</h2>
      <p className="mt-0.5 text-[11px] text-slate-500">{sub}</p>
    </div>
  );
}
