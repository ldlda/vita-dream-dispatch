import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EXPANSION_CURVE } from './data';

export function ExpansionChart() {
  return (
    <div className="vc-panel">
      <div style={{ marginBottom: '12px' }}>
        <h3
          style={{
            margin: '0 0 4px',
            fontFamily: 'var(--font-display)',
            fontSize: '1.2rem',
            fontWeight: 600,
          }}
        >
          12-month credit & modality expansion (thousands of credits / mo)
        </h3>
        <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--vc-muted)' }}>
          Static localization lands the account (M1–M3); DOOH video and Tenant Co-Op drive 54% of
          Month-12 Enterprise credit volume.
        </p>
      </div>

      <div style={{ width: '100%', height: 300 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={EXPANSION_CURVE} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e4e2dc" />
            <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#5c5b57' }} />
            <YAxis tick={{ fontSize: 12, fill: '#5c5b57' }} tickFormatter={(v) => `${v}K`} />
            <Tooltip
              formatter={(value) => [`${Number(value).toLocaleString()}K credits`, '']}
              contentStyle={{
                background: '#ffffff',
                border: '1px solid #e4e2dc',
                borderRadius: '8px',
                fontSize: '12px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey="staticCreditsK" name="Static localization" stackId="a" fill="#141518" />
            <Bar dataKey="videoCreditsK" name="DOOH & 9:16 video" stackId="a" fill="#9e1b24" />
            <Bar
              dataKey="coopCreditsK"
              name="Tenant co-op kits"
              stackId="a"
              fill="#8a6d3b"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div
        style={{
          marginTop: '12px',
          paddingTop: '12px',
          borderTop: '1px solid var(--vc-line)',
          display: 'flex',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '8px',
          fontSize: '0.8rem',
          color: 'var(--vc-muted)',
        }}
      >
        <span>M1: 1 mall · 200K cr (Starter)</span>
        <span>M3: 12 malls · 1.86M cr (Pro)</span>
        <span style={{ color: 'var(--vc-crimson)', fontWeight: 650 }}>
          M12: 88 malls · 12.4M cr (Enterprise)
        </span>
      </div>
    </div>
  );
}
