import { useMemo, useState } from 'react';
import { NODE_PARITY_ROWS } from './data';

type MatrixFilter = 'all' | 'issues' | 'split' | 'schema';

export function NodeParityMatrix() {
  const [filter, setFilter] = useState<MatrixFilter>('all');

  const rows = useMemo(() => {
    if (filter === 'issues') {
      return NODE_PARITY_ROWS.filter((r) => r.bugIds.length > 0);
    }
    if (filter === 'split') {
      return NODE_PARITY_ROWS.filter((r) => !r.inUi || r.askDream === 'BANNED');
    }
    if (filter === 'schema') {
      return NODE_PARITY_ROWS.filter((r) =>
        r.bugIds.some((id) => ['BUG-01', 'BUG-03', 'BUG-04', 'BUG-05', 'BUG-06', 'BUG-08'].includes(id)),
      );
    }
    return NODE_PARITY_ROWS;
  }, [filter]);

  const jumpToBug = (bugId: string) => {
    window.dispatchEvent(new CustomEvent('wb:select-bug', { detail: bugId }));
    const el = document.getElementById('bug-reproducer');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div className="wb-matrix-card">
      <div className="wb-bench-bar">
        <div className="wb-bench-bar-title">
          <span>12-Node Surface Parity Matrix (UI vs. Catalog vs. Ask Dream vs. /validate)</span>
        </div>

        <div className="wb-filter-group" role="group" aria-label="Filter node matrix">
          {(
            [
              { id: 'all', label: 'All 12' },
              { id: 'issues', label: 'With Bugs (8)' },
              { id: 'split', label: 'UI / Chat Split (2)' },
              { id: 'schema', label: 'Schema & Ref Bugs (7)' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              className="wb-filter-btn"
              data-active={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div className="wb-matrix-wrap">
        <table className="wb-matrix-table">
          <thead>
            <tr>
              <th>Node Type</th>
              <th>UI Canvas</th>
              <th>Catalog</th>
              <th>Ask Dream</th>
              <th>/validate</th>
              <th>Verified Wire Quirk &amp; Tickets</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.type} data-flagged={row.bugIds.length > 0}>
                <td>
                  <div className="wb-node-cell">
                    <span className="wb-kbd" title="Canvas shortcut">
                      {row.shortcut}
                    </span>
                    <div>
                      <strong>{row.label}</strong>{' '}
                      <code className="wb-mono">{row.type}</code>
                    </div>
                  </div>
                </td>
                <td>
                  {row.inUi ? (
                    <span className="wb-pill-yes">Yes</span>
                  ) : (
                    <span className="wb-pill-no">MISSING</span>
                  )}
                </td>
                <td>
                  <span className="wb-pill-yes">Yes</span>
                </td>
                <td>
                  {row.askDream === 'Allowed' ? (
                    <span className="wb-pill-yes">Allowed</span>
                  ) : (
                    <span className="wb-pill-no">BANNED</span>
                  )}
                </td>
                <td>
                  <span
                    className={
                      row.validateTone === 'ok'
                        ? 'wb-pill-yes'
                        : row.validateTone === 'warn'
                          ? 'wb-pill-warn'
                          : 'wb-pill-no'
                    }
                  >
                    {row.validateStatus}
                  </span>
                </td>
                <td>
                  <div>{row.quirk}</div>
                  {row.bugIds.length > 0 && (
                    <div style={{ marginTop: 4 }}>
                      {row.bugIds.map((bugId) => (
                        <button
                          key={bugId}
                          type="button"
                          className="wb-bug-chip"
                          onClick={() => jumpToBug(bugId)}
                        >
                          {bugId}
                        </button>
                      ))}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
