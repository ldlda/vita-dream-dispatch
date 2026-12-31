import React, { useEffect, useRef, useState } from 'react';
import {
  BRAND_RUNS,
  WORKFLOW_JSON_URL,
  WORKFLOW_URL,
  shiftYear,
  type BrandRun,
} from './data';

export function HolidayNoticeStudio() {
  const [brandId, setBrandId] = useState<BrandRun['id']>('lang-roastery');
  const [year, setYear] = useState<'2027' | '2028'>('2027');
  const [viewMode, setViewMode] = useState<'distill' | 'raw'>('distill');
  const [showPins, setShowPins] = useState(false);
  const [activePinId, setActivePinId] = useState<string>('logo');

  // 5-second glance test state
  const [glanceState, setGlanceState] = useState<'idle' | 'running' | 'done'>('idle');
  const [secondsLeft, setSecondsLeft] = useState<number>(5.0);
  const timerRef = useRef<number | null>(null);

  const brand = BRAND_RUNS.find((b) => b.id === brandId) ?? BRAND_RUNS[0];
  const activePin = brand.qaPins.find((p) => p.id === activePinId) ?? brand.qaPins[0];
  const reductionPct = Math.round(
    ((brand.rawWordCount - brand.distilledWordCount) / brand.rawWordCount) * 100,
  );

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, []);

  const startGlanceTest = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    setGlanceState('running');
    setSecondsLeft(5.0);
    setShowPins(false);
    const start = performance.now();
    timerRef.current = window.setInterval(() => {
      const elapsed = (performance.now() - start) / 1000;
      const remain = Math.max(0, 5.0 - elapsed);
      setSecondsLeft(Number(remain.toFixed(1)));
      if (remain <= 0) {
        if (timerRef.current !== null) window.clearInterval(timerRef.current);
        timerRef.current = null;
        setGlanceState('done');
      }
    }, 100);
  };

  const resetGlance = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setGlanceState('idle');
    setSecondsLeft(5.0);
    setShowPins(true);
  };

  const handleSelectBrand = (id: BrandRun['id']) => {
    setBrandId(id);
    setActivePinId('logo');
    if (glanceState !== 'idle') resetGlance();
  };

  return (
    <section
      id="studio"
      className="hn-studio"
      style={
        {
          '--brand-primary': brand.palette.primary,
          '--brand-accent': brand.palette.accent,
          '--brand-bg': brand.palette.bg,
        } as React.CSSProperties
      }
    >
      <div className="hn-shell">
        <header className="hn-head">
          <div className="hn-head-copy">
            <div className="hn-kicker">
              <span className="hn-dot" aria-hidden="true" />
              Day 9 · Alt · Option 5 · Unmodified Vita Dream Template
            </div>
            <h1>5-Second New Year Holiday Notice</h1>
          </div>
          <div className="hn-head-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <a
              className="hn-cta-primary"
              href={WORKFLOW_JSON_URL}
              download
              style={{
                background: 'transparent',
                color: 'var(--hn-ink)',
                border: '1px solid var(--hn-line)',
              }}
              title="Tải file pam.workflow JSON để Import trực tiếp vào bất kỳ workspace Vita Dream nào"
            >
              Tải JSON (Import) ↓
            </a>
            <a
              className="hn-cta-primary"
              href={WORKFLOW_URL}
              target="_blank"
              rel="noreferrer"
            >
              Mở template trên Vita Dream ↗
            </a>
          </div>
        </header>

        {/* Top bar: 3-brand switcher + Year parameterization toggle */}
        <div className="hn-toolbar" role="region" aria-label="Brand and year controls">
          <div className="hn-brand-tabs" role="tablist" aria-label="3 industries tested on unmodified template">
            {BRAND_RUNS.map((b, idx) => {
              const selected = b.id === brand.id;
              return (
                <button
                  key={b.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  className={`hn-brand-tab${selected ? ' is-active' : ''}`}
                  onClick={() => handleSelectBrand(b.id)}
                >
                  <span
                    className="hn-swatch-pair"
                    aria-hidden="true"
                  >
                    <span style={{ background: b.palette.primary }} />
                    <span style={{ background: b.palette.accent }} />
                  </span>
                  <span className="hn-tab-meta">
                    <strong>{`${idx + 1}. ${b.name}`}</strong>
                    <span>{b.industry}</span>
                  </span>
                </button>
              );
            })}
          </div>

          <div className="hn-year-switch" aria-label="Year parameter preview">
            <span className="hn-year-label">Biến năm:</span>
            <button
              type="button"
              className={`hn-pill-btn${year === '2027' ? ' is-active' : ''}`}
              onClick={() => setYear('2027')}
            >
              2027 (Run gốc)
            </button>
            <button
              type="button"
              className={`hn-pill-btn${year === '2028' ? ' is-active' : ''}`}
              onClick={() => setYear('2028')}
            >
              2028 (Năm sau)
            </button>
          </div>
        </div>

        {/* Main 2-column Viewport-1 Workbench */}
        <div className="hn-grid">
          {/* LEFT: Raw Notice -> 5s Hierarchy Diff + Brand Tokens + 5s Test */}
          <div className="hn-left">
            <div className="hn-panel">
              <div className="hn-panel-bar">
                <div className="hn-seg" role="tablist" aria-label="Brief compression view">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'distill'}
                    className={viewMode === 'distill' ? 'is-active' : ''}
                    onClick={() => setViewMode('distill')}
                  >
                    Rút gọn 5 giây ({brand.distilledWordCount} từ)
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={viewMode === 'raw'}
                    className={viewMode === 'raw' ? 'is-active' : ''}
                    onClick={() => setViewMode('raw')}
                  >
                    Thông báo gốc ({brand.rawWordCount} từ)
                  </button>
                </div>
                <span className="hn-badge-mono">-{reductionPct}% chữ</span>
              </div>

              {viewMode === 'distill' ? (
                <div className="hn-distill-view">
                  <div className="hn-distill-head">
                    <span className="hn-mono-kicker">
                      {brand.kickerBase} · {year}
                    </span>
                    <h2>
                      {brand.headlineBase} {year}
                    </h2>
                  </div>

                  <div className="hn-fact-list">
                    {brand.cards.map((card) => (
                      <div key={card.label} className="hn-fact-row">
                        <div className="hn-fact-label">{card.label}</div>
                        <div className="hn-fact-value">
                          {shiftYear(card.value, year)}
                        </div>
                        <div className="hn-fact-detail">
                          {shiftYear(card.detail, year)}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="hn-wish-preview">
                    {brand.wishLineTemplate.replace('{year}', year)}
                  </div>
                </div>
              ) : (
                <div className="hn-raw-view">
                  <p className="hn-raw-text">{shiftYear(brand.rawNotice, year)}</p>
                  <div className="hn-raw-meta">
                    <span>Tông nền Ask: <strong>{brand.surfaceLabel}</strong></span>
                    <span>Phong cách: {brand.brandStyle}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Brand Palette + Unmodified Proof Strip */}
            <div className="hn-tokens">
              <div className="hn-token-row">
                {[
                  { hex: brand.palette.primary, name: brand.palette.primaryName, role: 'Chính' },
                  { hex: brand.palette.accent, name: brand.palette.accentName, role: 'Nhấn' },
                  { hex: brand.palette.bg, name: brand.palette.bgName, role: 'Nền' },
                ].map((c) => (
                  <div key={c.hex} className="hn-swatch-card">
                    <span className="hn-swatch-chip" style={{ background: c.hex }} />
                    <div>
                      <div className="hn-swatch-hex">{c.hex}</div>
                      <div className="hn-swatch-role">
                        {c.role} · {c.name}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              <div className="hn-glance-bar">
                <div className="hn-glance-copy">
                  <strong>Thử nghiệm đọc trong 5 giây</strong>
                  <span>
                    {glanceState === 'idle' &&
                      'Bấm để xem poster đúng 5.0 giây rồi kiểm tra bạn nhớ đủ 3 mốc chưa.'}
                    {glanceState === 'running' &&
                      `Đang đọc poster… còn ${secondsLeft.toFixed(1)}s`}
                    {glanceState === 'done' &&
                      'Hết 5.0s! Đủ 3 thông tin: Ngày nghỉ · Ngày mở lại · Hotline trực.'}
                  </span>
                </div>
                {glanceState === 'idle' ? (
                  <button
                    type="button"
                    className="hn-glance-btn"
                    onClick={startGlanceTest}
                  >
                    Bấm giờ 5s
                  </button>
                ) : (
                  <button
                    type="button"
                    className="hn-glance-btn is-reset"
                    onClick={resetGlance}
                  >
                    {glanceState === 'running' ? `${secondsLeft.toFixed(1)}s` : 'Xem lại'}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Live Vita Dream Poster + Interactive QA Audit Pins */}
          <div className="hn-right">
            <div className="hn-poster-frame">
              <div className="hn-poster-topbar">
                <span className="hn-poster-title">
                  Output thật từ Vita Dream · 1080×1350 (4:5)
                </span>
                <label className="hn-pin-toggle">
                  <input
                    type="checkbox"
                    checked={showPins}
                    onChange={(e) => setShowPins(e.target.checked)}
                  />
                  <span>Ghim kiểm định QA (5)</span>
                </label>
              </div>

              <div className={`hn-poster-stage${glanceState === 'done' ? ' is-masked' : ''}`}>
                <img
                  src={brand.posterUrl}
                  alt={`Poster thông báo nghỉ Tết Dương lịch 2027 của ${brand.name} xuất từ Vita Dream`}
                  width={1080}
                  height={1350}
                  loading="eager"
                />

                {year === '2028' && glanceState !== 'done' && (
                  <div className="hn-year-ribbon">
                    Chế độ xem trước năm 2028 · Ảnh bên dưới là run gốc 2027
                  </div>
                )}

                {glanceState === 'running' && (
                  <div className="hn-timer-pill" aria-live="polite">
                    {secondsLeft.toFixed(1)}s
                  </div>
                )}

                {glanceState === 'done' && (
                  <div className="hn-masked-overlay">
                    <div className="hn-masked-card">
                      <span className="hn-mono-kicker">5.0s ĐÃ HẾT</span>
                      <h3>Bạn vừa đọc được đủ 3 ý chính chứ?</h3>
                      <ul>
                        <li><strong>Nghỉ:</strong> {brand.cards[0].value}</li>
                        <li><strong>Mở lại:</strong> {brand.cards[1].value}</li>
                        <li><strong>Hỗ trợ:</strong> {brand.cards[2].value}</li>
                      </ul>
                      <button type="button" className="hn-cta-primary" onClick={resetGlance}>
                        Mở lại poster & ghim QA
                      </button>
                    </div>
                  </div>
                )}

                {showPins &&
                  glanceState === 'idle' &&
                  brand.qaPins.map((pin, idx) => (
                    <button
                      key={pin.id}
                      type="button"
                      className={`hn-pin${activePin.id === pin.id ? ' is-selected' : ''}`}
                      style={{ left: `${pin.xPct}%`, top: `${pin.yPct}%` }}
                      onClick={() => setActivePinId(pin.id)}
                      aria-label={`QA ${idx + 1}: ${pin.label}`}
                    >
                      {idx + 1}
                    </button>
                  ))}
              </div>

              {/* Active QA Pin Inspector */}
              <div className="hn-qa-inspector">
                <div className="hn-qa-pills" role="tablist" aria-label="QA audit checks">
                  {brand.qaPins.map((pin, idx) => (
                    <button
                      key={pin.id}
                      type="button"
                      className={`hn-qa-pill${activePin.id === pin.id ? ' is-active' : ''}`}
                      onClick={() => {
                        setActivePinId(pin.id);
                        setShowPins(true);
                      }}
                    >
                      {idx + 1}. {pin.label}
                    </button>
                  ))}
                </div>
                <div className="hn-qa-head">
                  <span className="hn-qa-badge">{activePin.verdict}</span>
                  <strong>{activePin.label}</strong>
                </div>
                <p>{activePin.detail}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
