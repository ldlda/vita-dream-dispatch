import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { ROI_PRESETS } from './data';

export function RoiCalculator() {
  const [presetId, setPresetId] = useState(ROI_PRESETS[0].id);
  const preset = ROI_PRESETS.find((p) => p.id === presetId) ?? ROI_PRESETS[0];

  const [monthlyBriefs, setMonthlyBriefs] = useState(preset.monthlyBriefs);
  const [designerCost, setDesignerCost] = useState(preset.designerCostPerAssetUsd);
  const [reworkHours, setReworkHours] = useState(preset.reworkHoursPerMonth);

  const selectPreset = (id: string) => {
    const next = ROI_PRESETS.find((p) => p.id === id) ?? ROI_PRESETS[0];
    setPresetId(next.id);
    setMonthlyBriefs(next.monthlyBriefs);
    setDesignerCost(next.designerCostPerAssetUsd);
    setReworkHours(next.reworkHoursPerMonth);
  };

  const metrics = useMemo(() => {
    const annualAssetCost = monthlyBriefs * designerCost * 12;
    const annualReworkCost = reworkHours * preset.hourlyStaffRateUsd * 12;
    const currentAnnualCost = annualAssetCost + annualReworkCost;
    const templateAnnualLicense = 1200; // $1,200/yr ($100/mo) target enterprise tier
    const netSavings = Math.max(0, currentAnnualCost - templateAnnualLicense);
    const paybackWeeks =
      currentAnnualCost > 0 ? Math.max(1, Math.round((templateAnnualLicense / currentAnnualCost) * 52)) : 52;
    const roiMultiple = currentAnnualCost > 0 ? (currentAnnualCost / templateAnnualLicense).toFixed(1) : '0.0';

    return {
      currentAnnualCost,
      templateAnnualLicense,
      netSavings,
      paybackWeeks,
      roiMultiple,
      chartData: [
        { name: 'Current Manual Cost', usd: currentAnnualCost, fill: '#94a3b8' },
        { name: 'Template ($1.2k/yr)', usd: templateAnnualLicense, fill: '#1e40af' },
        { name: 'Net Annual Savings', usd: netSavings, fill: '#047857' },
      ],
    };
  }, [monthlyBriefs, designerCost, reworkHours, preset.hourlyStaffRateUsd]);

  return (
    <div className="tf-roi-card" id="roi-calculator">
      <div className="tf-roi-presets" role="group" aria-label="Select industry preset">
        {ROI_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className="tf-roi-pill"
            data-active={p.id === presetId ? 'true' : 'false'}
            onClick={() => selectPreset(p.id)}
          >
            {p.templateId === 't03' ? '#3' : '#12'} · {p.industry}
          </button>
        ))}
      </div>

      <div className="tf-roi-grid">
        <div className="tf-roi-controls">
          <p style={{ margin: 0, fontSize: '0.88rem', lineHeight: 1.55, color: '#292524' }}>
            <strong>{preset.brandExample}:</strong> {preset.whyPay1000}
          </p>

          <label className="tf-slider-row">
            <span className="tf-slider-label">
              <span>Monthly graphics produced</span>
              <span className="tf-slider-val">{monthlyBriefs} / month</span>
            </span>
            <input
              type="range"
              min={4}
              max={60}
              value={monthlyBriefs}
              onChange={(e) => setMonthlyBriefs(Number(e.target.value))}
            />
          </label>

          <label className="tf-slider-row">
            <span className="tf-slider-label">
              <span>Current design / agency cost per asset</span>
              <span className="tf-slider-val">${designerCost} / graphic</span>
            </span>
            <input
              type="range"
              min={10}
              max={100}
              step={5}
              value={designerCost}
              onChange={(e) => setDesignerCost(Number(e.target.value))}
            />
          </label>

          <label className="tf-slider-row">
            <span className="tf-slider-label">
              <span>Staff QA / hotline rework saved</span>
              <span className="tf-slider-val">{reworkHours} hrs / month</span>
            </span>
            <input
              type="range"
              min={0}
              max={30}
              value={reworkHours}
              onChange={(e) => setReworkHours(Number(e.target.value))}
            />
          </label>
        </div>

        <div>
          <div className="tf-roi-kpis">
            <div className="tf-kpi">
              <div className="tf-kpi-label">Annual Cost Today</div>
              <div className="tf-kpi-val">${metrics.currentAnnualCost.toLocaleString()}</div>
            </div>
            <div className="tf-kpi">
              <div className="tf-kpi-label">Net Savings / Yr</div>
              <div className="tf-kpi-val" style={{ color: '#047857' }}>
                ${metrics.netSavings.toLocaleString()}
              </div>
            </div>
            <div className="tf-kpi">
              <div className="tf-kpi-label">Payback ($1.2k/yr)</div>
              <div className="tf-kpi-val">
                {metrics.paybackWeeks} wks ({metrics.roiMultiple}×)
              </div>
            </div>
          </div>

          <div style={{ width: '100%', height: 220 }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={metrics.chartData}
                margin={{ top: 28, right: 16, left: 4, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e7e5e0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#44403c' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: '#44403c' }}
                  tickFormatter={(v) => `$${(v / 1000).toFixed(1)}k`}
                />
                <Tooltip formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Annual USD']} />
                <ReferenceLine
                  y={1000}
                  stroke="#c2410c"
                  strokeDasharray="4 4"
                  label={{
                    value: '$1,000/yr Floor',
                    position: 'top',
                    fill: '#c2410c',
                    fontSize: 11,
                  }}
                />
                <Bar dataKey="usd" radius={[6, 6, 0, 0]}>
                  {metrics.chartData.map((entry) => (
                    <Cell key={entry.name} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
