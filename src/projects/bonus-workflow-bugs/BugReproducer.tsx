import { useEffect, useMemo, useState } from 'react';
import { Check, Copy, Terminal } from 'lucide-react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { BUG_RECORDS, type BugRecord, type BugSeverity } from './data';

type SeverityFilter = 'ALL' | BugSeverity;

function severityClass(bug: BugRecord): string {
  if (bug.severity === 'P0') return 'wb-sev wb-sev--p0';
  if (
    bug.severityTag === 'P1 Schema Bug' ||
    bug.severityTag === 'P1 Spec Gap' ||
    bug.severityTag === 'P1 Schema Contradiction'
  ) {
    return 'wb-sev wb-sev--p1-schema';
  }
  if (bug.severity === 'P1') return 'wb-sev wb-sev--p1';
  return 'wb-sev wb-sev--p2';
}

function formatTicketMarkdown(bug: BugRecord): string {
  const probesText = bug.probes
    .map(
      (p) =>
        `### Probe: ${p.label} (${p.endpoint} — ${p.status}, ${p.latency})\n` +
        `**Verdict:** ${p.verdictLabel}\n\n` +
        `\`\`\`json\n${p.request}\n\`\`\`\n\n` +
        `**Actual:**\n\`\`\`\n${p.response}\n\`\`\`\n\n` +
        `**Expected:** ${p.expected}`,
    )
    .join('\n\n');

  return [
    `# [${bug.id}] ${bug.title}`,
    `**Severity:** ${bug.severityTag} | **Surface:** \`${bug.surface}\` | **Timing:** ${bug.timing}`,
    '',
    `## Summary`,
    bug.summary,
    '',
    `## Root Cause`,
    bug.rootCause,
    '',
    `## Suggested Fix`,
    bug.ticketFix,
    '',
    `## Live Wire Reproduction (0 render credits spent)`,
    probesText,
  ].join('\n');
}

export function BugReproducer() {
  const [filter, setFilter] = useState<SeverityFilter>('ALL');
  const [selectedId, setSelectedId] = useState<string>('BUG-01');
  const [probeIndex, setProbeIndex] = useState<number>(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleBugs = useMemo(
    () =>
      filter === 'ALL'
        ? BUG_RECORDS
        : BUG_RECORDS.filter((b) => b.severity === filter),
    [filter],
  );

  const activeBug = useMemo(() => {
    const found = visibleBugs.find((b) => b.id === selectedId);
    return found ?? visibleBugs[0] ?? BUG_RECORDS[0];
  }, [visibleBugs, selectedId]);

  const activeProbe = activeBug.probes[probeIndex] ?? activeBug.probes[0];

  useEffect(() => {
    const onSelectBug = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (!detail) return;
      const exists = BUG_RECORDS.some((b) => b.id === detail);
      if (!exists) return;
      setFilter('ALL');
      setSelectedId(detail);
      setProbeIndex(0);
    };
    window.addEventListener('wb:select-bug', onSelectBug);
    return () => window.removeEventListener('wb:select-bug', onSelectBug);
  }, []);

  const handleSelectBug = (id: string) => {
    setSelectedId(id);
    setProbeIndex(0);
  };

  const handleCopyTicket = async () => {
    try {
      await navigator.clipboard.writeText(formatTicketMarkdown(activeBug));
      setCopiedId(activeBug.id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Ignore clipboard permission errors in restricted contexts.
    }
  };

  return (
    <section
      id="bug-reproducer"
      className="wb-bench"
      aria-label="Interactive 8-bug wire reproducer"
    >
      <div className="wb-bench-bar">
        <div className="wb-bench-bar-title">
          <Terminal size={15} aria-hidden="true" />
          <span>Interactive 8-Bug Wire Reproducer · 0 Render Credits</span>
        </div>

        <div className="wb-filter-group" role="group" aria-label="Filter by severity">
          {(
            [
              { id: 'ALL', label: 'All (8)' },
              { id: 'P0', label: 'P0 (1)' },
              { id: 'P1', label: 'P1 (5)' },
              { id: 'P2', label: 'P2 (2)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className="wb-filter-btn"
              data-active={filter === item.id}
              onClick={() => {
                setFilter(item.id);
                setProbeIndex(0);
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Mobile selector */}
      <div className="wb-mobile-bug-select">
        <Select value={activeBug.id} onValueChange={handleSelectBug}>
          <SelectTrigger className="w-full bg-background" aria-label="Select bug ticket">
            <SelectValue placeholder="Select a bug" />
          </SelectTrigger>
          <SelectContent position="popper">
            {visibleBugs.map((bug) => (
              <SelectItem key={bug.id} value={bug.id}>
                {bug.id} · {bug.shortTitle} ({bug.severity})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="wb-bench-grid">
        {/* Desktop ticket rail */}
        <div className="wb-bug-rail" role="tablist" aria-label="Verified workflow bugs">
          {visibleBugs.map((bug) => {
            const isSelected = bug.id === activeBug.id;
            return (
              <button
                key={bug.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                className="wb-bug-item"
                data-selected={isSelected}
                onClick={() => handleSelectBug(bug.id)}
              >
                <div className="wb-bug-item-top">
                  <span className="wb-bug-id">{bug.id}</span>
                  <span className={severityClass(bug)}>{bug.severityTag}</span>
                </div>
                <span className="wb-bug-short">{bug.shortTitle}</span>
                <span className="wb-bug-meta">
                  {bug.surface} · {bug.timing}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active bug dossier */}
        <div className="wb-detail" role="tabpanel">
          <div className="wb-detail-head">
            <div>
              <div className="wb-detail-badges">
                <span className="wb-bug-id">{activeBug.id}</span>
                <span className={severityClass(activeBug)}>{activeBug.severityTag}</span>
                <span className="wb-surface-pill">{activeBug.surface}</span>
                <span className="wb-surface-pill">{activeBug.timing}</span>
              </div>
              <h2 className="wb-detail-title" style={{ border: 'none', padding: 0, marginTop: 6 }}>
                {activeBug.title}
              </h2>
            </div>

            <button
              type="button"
              className="wb-copy-btn"
              onClick={handleCopyTicket}
            >
              {copiedId === activeBug.id ? (
                <>
                  <Check size={13} aria-hidden="true" />
                  <span>Copied Ticket MD</span>
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  <span>Copy Ticket MD</span>
                </>
              )}
            </button>
          </div>

          <p className="wb-detail-summary">{activeBug.summary}</p>

          {/* Wire probe switcher */}
          <div className="wb-probe-strip" role="tablist" aria-label="Wire probes for this bug">
            {activeBug.probes.map((probe, idx) => (
              <button
                key={probe.id}
                type="button"
                role="tab"
                aria-selected={probe.id === activeProbe.id}
                className="wb-probe-tab"
                data-active={probe.id === activeProbe.id}
                onClick={() => setProbeIndex(idx)}
              >
                {probe.label}
              </button>
            ))}
          </div>

          {/* Active wire probe */}
          <div className="wb-wire-meta">
            <span>
              <strong>{activeProbe.endpoint}</strong> · {activeProbe.status} ({activeProbe.latency})
            </span>
            <span className={`wb-verdict wb-verdict--${activeProbe.verdict}`}>
              {activeProbe.verdictLabel}
            </span>
          </div>

          <div className="wb-wire-grid">
            <div className="wb-code-pane">
              <div className="wb-code-head">Wire Request / Probe</div>
              <pre className="wb-code-body">
                <code>{activeProbe.request}</code>
              </pre>
            </div>
            <div className="wb-code-pane">
              <div className="wb-code-head">Actual Live Response</div>
              <pre className="wb-code-body">
                <code>{activeProbe.response}</code>
              </pre>
            </div>
          </div>

          <div className="wb-triage-foot">
            <div className="wb-triage-box">
              <strong>Expected &amp; Root Cause</strong>
              {activeProbe.expected} {activeBug.rootCause}
            </div>
            <div className="wb-triage-box wb-triage-box--fix">
              <strong>Ticket-Ready Fix</strong>
              {activeBug.ticketFix}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
