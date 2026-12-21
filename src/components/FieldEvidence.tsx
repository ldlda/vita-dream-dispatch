import { FIELD_EVIDENCE } from '../data/dispatchData';

export function FieldEvidence() {
  return (
    <div className="evidence-ledger" aria-label="Wire-level field evidence from dream.vita.day">
      <div className="evidence-table-wrap">
        <table className="evidence-table">
          <thead>
            <tr>
              <th>Observed on the wire</th>
              <th>Captured measurement</th>
              <th>Architectural implication</th>
            </tr>
          </thead>
          <tbody>
            {FIELD_EVIDENCE.map((item) => (
              <tr key={item.signal}>
                <td className="ev-signal">
                  <strong>{item.signal}</strong>
                  <span className="ev-source">
                    <code>{item.sourceFile}</code>
                  </span>
                </td>
                <td className="ev-observed">{item.observed}</td>
                <td className="ev-why">{item.whyItMatters}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
