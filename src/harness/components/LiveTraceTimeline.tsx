import { useState } from 'react';
import {
  LIVE_TRACE_SPANS,
  LIVE_TRACE_SUMMARY,
  type TraceSpan,
} from '../data/harnessData';

const TOTAL_MS = LIVE_TRACE_SUMMARY.totalDurationMs;

export function LiveTraceTimeline() {
  const [selectedSpan, setSelectedSpan] = useState<TraceSpan>(
    LIVE_TRACE_SPANS[2],
  );

  return (
    <div className="trace-plate">
      <div className="trace-meta-row">
        <div className="trace-meta-item">
          <span className="trace-meta-label">Captured route</span>
          <span className="trace-meta-val">{LIVE_TRACE_SUMMARY.endpoint}</span>
        </div>
        <div className="trace-meta-item">
          <span className="trace-meta-label">Time to first token</span>
          <span className="trace-meta-val signal">
            {LIVE_TRACE_SUMMARY.ttftMs} ms
          </span>
        </div>
        <div className="trace-meta-item">
          <span className="trace-meta-label">Total turn duration</span>
          <span className="trace-meta-val">
            {LIVE_TRACE_SUMMARY.totalDurationMs.toLocaleString()} ms
          </span>
        </div>
        <div className="trace-meta-item">
          <span className="trace-meta-label">Transport</span>
          <span className="trace-meta-val">{LIVE_TRACE_SUMMARY.transport}</span>
        </div>
      </div>

      <div className="waterfall-axis" aria-hidden="true">
        <span className="trace-meta-label">Span</span>
        <div className="axis-ticks">
          <span>0 ms</span>
          <span>3,000 ms</span>
          <span>6,000 ms</span>
          <span>9,000 ms</span>
          <span>12,242 ms</span>
        </div>
      </div>

      <div className="waterfall-rows" role="list" aria-label="Live turn spans">
        {LIVE_TRACE_SPANS.map((span) => {
          const leftPct = (span.startMs / TOTAL_MS) * 100;
          const widthPct = Math.max(
            ((span.endMs - span.startMs) / TOTAL_MS) * 100,
            1.2,
          );
          const isActive = selectedSpan.id === span.id;

          return (
            <button
              key={span.id}
              type="button"
              className={`waterfall-row${isActive ? ' is-active' : ''}`}
              onClick={() => setSelectedSpan(span)}
              aria-pressed={isActive}
            >
              <div className="waterfall-label">
                <strong>{span.label}</strong>
                <span>{span.annotation}</span>
              </div>
              <div className="waterfall-track">
                <div
                  className={`waterfall-bar ${span.lane}`}
                  style={{
                    left: `${leftPct}%`,
                    width: `${widthPct}%`,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>

      <div className="trace-detail-bar" aria-live="polite">
        <div className="trace-detail-text">
          <strong>{selectedSpan.label}:</strong> {selectedSpan.detail}
        </div>
        <span className="mono" style={{ fontSize: '12px', color: 'var(--ink-subtle)' }}>
          {selectedSpan.annotation}
        </span>
      </div>

      <div className="sse-counts" aria-label="Observed SSE event counts">
        {LIVE_TRACE_SUMMARY.sseEventCounts.map((item) => (
          <span key={item.event} className="sse-pill">
            {item.event}
            <strong>{item.count}</strong>
          </span>
        ))}
      </div>
    </div>
  );
}
