import React, { useMemo, useState } from 'react';
import {
  TEMPLATES,
  type BriefRun,
  type CardPreviewData,
  type TemplateId,
} from './data';

function CardPreview({
  preview,
  liveImageUrl,
  brandName,
}: {
  preview: CardPreviewData;
  liveImageUrl?: string;
  brandName: string;
}) {
  if (liveImageUrl) {
    return (
      <div className="tf-card-frame">
        <div className="tf-card-status-strip">
          <span>LIVE VITA DREAM ARTIFACT ✓</span>
          <span>1080×1350 · 4:5 PNG</span>
        </div>
        <img
          src={liveImageUrl}
          alt={`${brandName} rendered output`}
          style={{ width: '100%', display: 'block' }}
          loading="lazy"
        />
      </div>
    );
  }

  if (preview.kind === 't03') {
    const cssVars = {
      '--card-primary': preview.primaryHex,
      '--card-accent': preview.accentHex,
    } as React.CSSProperties;

    return (
      <div className="tf-card-frame" style={cssVars}>
        <div className="tf-card-status-strip">
          <span>HTML→PNG LAYOUT PREVIEW · AWAITING DREAM RUN</span>
          <span>4:5 SPEC CARD</span>
        </div>
        <div className="tf-t03-card">
          <div className="tf-t03-header">
            <div className="tf-t03-brand">
              <span>{preview.brandName}</span>
              <span>{preview.kicker}</span>
            </div>
            <h3 className="tf-t03-h2">{preview.headline}</h3>
            <p className="tf-t03-sub">{preview.subtitle}</p>
          </div>

          <div
            className="tf-t03-tiers"
            style={{
              gridTemplateColumns: `repeat(${preview.tiers.length}, minmax(0, 1fr))`,
            }}
          >
            {preview.tiers.map((tier) => (
              <div
                key={tier.name}
                className="tf-t03-tier"
                data-rec={tier.recommended ? 'true' : 'false'}
              >
                {tier.recommended && (
                  <span className="tf-t03-rec-pill">PHỔ BIẾN NHẤT</span>
                )}
                <div className="tf-t03-tier-name">{tier.name}</div>
                <div className="tf-t03-tier-price">{tier.price}</div>
                <div className="tf-t03-tier-tag">{tier.tagline}</div>
              </div>
            ))}
          </div>

          <table className="tf-t03-table">
            <tbody>
              {preview.rows.map((row) => (
                <tr key={row.label}>
                  <td>{row.label}</td>
                  {row.values.map((val, idx) => (
                    <td key={`${row.label}-${idx}`}>{val}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>

          <div className="tf-t03-footer">
            <div className="tf-t03-note">{preview.footerNote}</div>
            <div className="tf-t03-cta">{preview.cta}</div>
          </div>
        </div>
      </div>
    );
  }

  const urgencyColor =
    preview.urgencyLevel === 'urgent'
      ? '#DC2626'
      : preview.urgencyLevel === 'action'
        ? '#D97706'
        : preview.accentHex;

  const cssVars = {
    '--card-primary': preview.primaryHex,
    '--card-accent': urgencyColor,
  } as React.CSSProperties;

  return (
    <div className="tf-card-frame" style={cssVars}>
      <div className="tf-card-status-strip">
        <span>HTML→PNG LAYOUT PREVIEW · AWAITING DREAM RUN</span>
        <span>4:5 NOTICE CARD</span>
      </div>
      <div className="tf-t12-card">
        <div className="tf-t12-banner">
          <span className="tf-t12-brand">{preview.brandName}</span>
          <span className="tf-t12-urg">{preview.urgencyLabel}</span>
        </div>
        <div className="tf-t12-body">
          <h3 className="tf-t12-h2">{preview.headline}</h3>
          <p className="tf-t12-sub">{preview.subline}</p>
          <div className="tf-t12-facts">
            {preview.keyFacts.map((f) => (
              <div key={f.kicker} className="tf-t12-fact">
                <div className="tf-t12-fk">{f.kicker}</div>
                <div className="tf-t12-fv">{f.value}</div>
                <div className="tf-t12-fd">{f.detail}</div>
              </div>
            ))}
          </div>
          {preview.extraNote && (
            <div className="tf-t12-extra">{preview.extraNote}</div>
          )}
        </div>
        <div className="tf-t12-foot">
          <span>{preview.hotline}</span>
          <span>{preview.issuingUnit}</span>
        </div>
      </div>
    </div>
  );
}

export function TemplateFoundryWorkbench() {
  const [templateId, setTemplateId] = useState<TemplateId>('t03');
  const [selectedBriefId, setSelectedBriefId] = useState<string>('t03-vf-1');
  const [inspectorTab, setInspectorTab] = useState<'preview' | 'brief' | 'dag'>('preview');
  const [copied, setCopied] = useState(false);

  const tpl = TEMPLATES[templateId];

  const allBriefs = useMemo(() => {
    const list: Array<{ brandName: string; industry: string; brief: BriefRun }> = [];
    for (const b of tpl.brands) {
      for (const br of b.briefs) {
        list.push({ brandName: b.name, industry: b.industry, brief: br });
      }
    }
    return list;
  }, [tpl]);

  const activeEntry = useMemo(() => {
    return allBriefs.find((item) => item.brief.id === selectedBriefId) ?? allBriefs[0];
  }, [allBriefs, selectedBriefId]);

  const handleTemplateSwitch = (nextId: TemplateId) => {
    setTemplateId(nextId);
    const firstBrief = TEMPLATES[nextId].brands[0].briefs[0].id;
    setSelectedBriefId(firstBrief);
    setCopied(false);
  };

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(activeEntry.brief.askInputs, null, 2),
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  const liveCount = allBriefs.filter((x) => Boolean(x.brief.liveImageUrl)).length;

  return (
    <section id="workbench" className="tf-workbench" aria-label="Zero-Edit Template Foundry Workbench">
      <div className="tf-wb-bar">
        <div className="tf-tpl-tabs" role="tablist" aria-label="Choose Day 9 template">
          {(['t03', 't12'] as TemplateId[]).map((id) => {
            const item = TEMPLATES[id];
            const active = id === templateId;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-active={active ? 'true' : 'false'}
                className="tf-tpl-btn"
                style={active ? { backgroundColor: item.accentHex } : undefined}
                onClick={() => handleTemplateSwitch(id)}
              >
                <span className="tf-tpl-num">#{item.promptNumber}</span>
                <span>{item.shortTitle}</span>
              </button>
            );
          })}
        </div>

        <div className="tf-wb-actions">
          <span className="tf-pill">
            v{tpl.version} · Zero-Edit Lock · {liveCount}/9 live PNGs
          </span>
          <a
            href={tpl.workflowJsonUrl}
            download
            className="tf-live-link"
            style={{
              backgroundColor: 'transparent',
              color: 'var(--tf-ink)',
              border: '1px solid var(--tf-line-strong)',
            }}
            title="Download portable pam.workflow JSON (Import JSON in any Vita Dream workspace)"
          >
            Download JSON ↓
          </a>
          <a
            href={tpl.workflowUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="tf-live-link"
            style={{ backgroundColor: tpl.accentHex }}
          >
            Open Live Vita Dream Template ↗
          </a>
        </div>
      </div>

      <div className="tf-wb-grid">
        {/* Left: 3 Brands x 3 Briefs Matrix */}
        <div className="tf-matrix-pane">
          <div className="tf-dag-strip" aria-label="Immutable workflow steps">
            <strong style={{ fontFamily: 'var(--font-mono)', fontSize: '0.7rem' }}>
              LOCKED DAG:
            </strong>
            {tpl.nodes.map((n, idx) => (
              <React.Fragment key={n.id}>
                <span className="tf-dag-node">
                  <span>{n.label}</span>
                </span>
                {idx < tpl.nodes.length - 1 && <span className="tf-dag-arrow">→</span>}
              </React.Fragment>
            ))}
            <span
              style={{
                marginLeft: 'auto',
                fontFamily: 'var(--font-mono)',
                fontSize: '0.7rem',
                color: '#047857',
                fontWeight: 600,
              }}
            >
              ~{tpl.estCreditsPerRun} cr/run · 100% live PNGs
            </span>
          </div>

          {tpl.brands.map((brand) => (
            <div key={brand.id} className="tf-brand-row">
              <div className="tf-brand-head">
                <div className="tf-brand-meta">
                  <span
                    className="tf-swatch"
                    style={{ backgroundColor: brand.primaryHex }}
                    aria-hidden="true"
                  />
                  <span
                    className="tf-swatch"
                    style={{ backgroundColor: brand.accentHex }}
                    aria-hidden="true"
                  />
                  <span>{brand.name}</span>
                </div>
                <span className="tf-brand-ind">{brand.industry}</span>
              </div>

              <div className="tf-brief-row">
                {brand.briefs.map((brief) => {
                  const selected = brief.id === activeEntry.brief.id;
                  return (
                    <button
                      key={brief.id}
                      type="button"
                      className="tf-cell"
                      data-selected={selected ? 'true' : 'false'}
                      onClick={() => {
                        setSelectedBriefId(brief.id);
                        setCopied(false);
                      }}
                    >
                      <div className="tf-cell-top">
                        <span className="tf-cell-badge">Brief 0{brief.briefIndex}</span>
                        <span className="tf-cell-state">
                          {brief.liveImageUrl ? 'Live PNG ✓' : 'Ready · 0 cr'}
                        </span>
                      </div>
                      <div className="tf-cell-title">{brief.title}</div>
                      <div className="tf-cell-tokens">
                        {brief.verifiedTokens.slice(0, 2).map((tok) => (
                          <span key={tok} className="tf-token-chip">
                            {tok}
                          </span>
                        ))}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Right: Docked Output + Brief + DAG Inspector */}
        <aside className="tf-inspector-pane" aria-label="Selected Brief Inspector">
          <div className="tf-insp-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'preview'}
              data-active={inspectorTab === 'preview' ? 'true' : 'false'}
              className="tf-insp-tab"
              onClick={() => setInspectorTab('preview')}
            >
              Output Card
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'brief'}
              data-active={inspectorTab === 'brief' ? 'true' : 'false'}
              className="tf-insp-tab"
              onClick={() => setInspectorTab('brief')}
            >
              Ask Inputs (5)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={inspectorTab === 'dag'}
              data-active={inspectorTab === 'dag' ? 'true' : 'false'}
              className="tf-insp-tab"
              onClick={() => setInspectorTab('dag')}
            >
              Workflow Spec
            </button>
          </div>

          {inspectorTab === 'preview' && (
            <>
              <CardPreview
                preview={activeEntry.brief.preview}
                liveImageUrl={activeEntry.brief.liveImageUrl}
                brandName={activeEntry.brandName}
              />
              <div className="tf-field-box">
                <div className="tf-field-key">
                  FACT-LOCKED TOKENS ({activeEntry.brief.verifiedTokens.length} VERBATIM)
                </div>
                <div className="tf-cell-tokens" style={{ marginTop: '0.35rem' }}>
                  {activeEntry.brief.verifiedTokens.map((tok) => (
                    <span key={tok} className="tf-token-chip">
                      ✓ {tok}
                    </span>
                  ))}
                </div>
              </div>
            </>
          )}

          {inspectorTab === 'brief' && (
            <div className="tf-brief-fields">
              <button
                type="button"
                className="tf-copy-btn"
                onClick={handleCopyBrief}
              >
                {copied ? 'Copied Ask-Node JSON ✓' : 'Copy Ask-Node JSON'}
              </button>
              {Object.entries(activeEntry.brief.askInputs).map(([k, v]) => (
                <div key={k} className="tf-field-box">
                  <div className="tf-field-key">{k}</div>
                  <div className="tf-field-val">{v}</div>
                </div>
              ))}
            </div>
          )}

          {inspectorTab === 'dag' && (
            <div className="tf-brief-fields">
              <div className="tf-field-box">
                <div className="tf-field-key">WORKFLOW ID (PUBLISHED v{tpl.version})</div>
                <div className="tf-field-val" style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem' }}>
                  {tpl.workflowId}
                </div>
              </div>
              {tpl.nodes.map((node, idx) => (
                <div key={node.id} className="tf-field-box">
                  <div className="tf-field-key">
                    STEP {idx + 1} · {node.type.toUpperCase()} ({node.id})
                  </div>
                  <div className="tf-field-val">
                    <strong>{node.label}</strong> — {node.model}
                    <br />
                    <span style={{ color: '#57534e' }}>{node.role}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
