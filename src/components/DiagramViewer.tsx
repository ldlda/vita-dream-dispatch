import { useEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Code2, Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface DiagramViewerProps {
  /** Pre-rendered inline SVG string (from `diagrams.ts`). Optional when wrapping a `rehype-mermaid` fenced block as `children`. */
  svg?: string;
  /** Raw Mermaid source for the Source toggle. Auto-read from `<svg data-mermaid-source>` when wrapping `rehype-mermaid` children. */
  source?: string;
  /** Rendered diagram children (e.g. a ```` ```mermaid ```` block rendered by `rehype-mermaid` inside MDX). */
  children?: ReactNode;
  /** Plain-text title (also used for aria-label and the fullscreen modal bar). */
  title?: string;
  /** Custom header markup (TSX prop or MDX `slot="header"`), replaces the default title block. */
  header?: ReactNode;
  /** Caption text or custom markup (TSX prop or MDX `slot="caption"`). */
  caption?: ReactNode;
  /** Optional footer markup rendered below the diagram stage (TSX prop or MDX `slot="footer"`). */
  footer?: ReactNode;
  /** Where to place `caption` relative to the diagram stage. Defaults to `'top'`. */
  captionPosition?: 'top' | 'bottom';
  className?: string;
  /** Strip default outer margin/padding when already inside a padded wrapper card. */
  bare?: boolean;
}

export function DiagramViewer({
  svg,
  source,
  children,
  title,
  header,
  caption,
  footer,
  captionPosition = 'top',
  className = '',
  bare = false,
}: DiagramViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSource, setShowSource] = useState(false);
  const [derivedSource, setDerivedSource] = useState<string | undefined>(undefined);
  const [fullscreenSvg, setFullscreenSvg] = useState<string | undefined>(svg);
  const stageRef = useRef<HTMLDivElement>(null);

  const resolvedSource = source ?? derivedSource;

  useEffect(() => {
    if (svg) {
      setFullscreenSvg(svg);
      return;
    }
    const svgEl = stageRef.current?.querySelector('svg');
    if (!svgEl) return;
    if (!source) {
      const embedded = svgEl.getAttribute('data-mermaid-source');
      if (embedded) setDerivedSource(embedded);
    }
    setFullscreenSvg(svgEl.outerHTML);
  }, [svg, source, children]);

  const openFullscreen = () => {
    if (!svg) {
      const svgEl = stageRef.current?.querySelector('svg');
      if (svgEl) setFullscreenSvg(svgEl.outerHTML);
    }
    setIsFullscreen(true);
  };

  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const modalBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    fontFamily: 'inherit',
    fontSize: '0.78rem',
    fontWeight: 500,
    padding: '5px 10px',
    borderRadius: '6px',
    border: '1px solid rgba(15, 23, 42, 0.16)',
    background: '#ffffff',
    color: '#0f172a',
    cursor: 'pointer',
    lineHeight: 1.2,
  };

  return (
    <figure className={`vdfn-diagram-wrap ${bare ? 'vdfn-diagram-bare ' : ''}${className}`.trim()}>
      <div className="vdfn-diagram-header">
        <div className="vdfn-diagram-meta">
          {header ?? (title && <div className="vdfn-diagram-title">{title}</div>)}
          {caption && captionPosition === 'top' && (
            <figcaption className="vdfn-diagram-caption">{caption}</figcaption>
          )}
        </div>

        <div className="vdfn-diagram-actions">
          {resolvedSource && (
            <button
              type="button"
              className="vdfn-diagram-btn"
              onClick={() => setShowSource((v) => !v)}
              aria-pressed={showSource}
            >
              <Code2 size={14} aria-hidden="true" />
              <span>{showSource ? 'Hide source' : 'Source'}</span>
            </button>
          )}
          <button
            type="button"
            className="vdfn-diagram-btn"
            onClick={openFullscreen}
            aria-label={`Open ${title ?? 'diagram'} in fullscreen zoomable view`}
          >
            <Maximize2 size={14} aria-hidden="true" />
            <span>Expand</span>
          </button>
        </div>
      </div>

      <style>{`
        :where(.vdfn-diagram-wrap) {
          margin: 1.25rem 0;
          padding: 1rem;
        }
        :where(.vdfn-diagram-bare) {
          margin: 0;
          padding: 0;
        }
        :where(.vdfn-diagram-header) {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 12px;
          flex-wrap: wrap;
          margin-bottom: 12px;
        }
        :where(.vdfn-diagram-meta) {
          min-width: 0;
          flex: 1 1 240px;
        }
        :where(.vdfn-diagram-title) {
          font-family: var(--font-display, inherit);
          font-weight: 600;
          font-size: 0.95rem;
          line-height: 1.3;
        }
        :where(.vdfn-diagram-caption) {
          font-size: 0.84rem;
          opacity: 0.78;
          margin-top: 3px;
          line-height: 1.45;
        }
        :where(.vdfn-diagram-caption-bottom) {
          margin-top: 10px;
        }
        :where(.vdfn-diagram-footer) {
          margin-top: 10px;
          font-size: 0.84rem;
          opacity: 0.78;
          line-height: 1.45;
        }
        :where(.vdfn-diagram-actions) {
          display: flex;
          align-items: center;
          gap: 6px;
          flex-shrink: 0;
        }
        :where(.vdfn-diagram-btn) {
          display: inline-flex;
          align-items: center;
          gap: 5px;
          font-family: inherit;
          font-size: 0.78rem;
          font-weight: 500;
          padding: 5px 10px;
          border-radius: 6px;
          border: 1px solid rgba(15, 23, 42, 0.16);
          background: #ffffff;
          color: #0f172a;
          cursor: pointer;
          line-height: 1.2;
        }
        :where(.vdfn-diagram-stage) {
          width: 100%;
          overflow-x: auto;
          -webkit-overflow-scrolling: touch;
          cursor: zoom-in;
          border-radius: 8px;
          background: #ffffff;
          border: 1px solid rgba(15, 23, 42, 0.08);
          padding: 16px;
        }
        :where(.vdfn-diagram-source) {
          margin-top: 12px;
          padding: 12px 14px;
          border-radius: 8px;
          font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
          font-size: 0.78rem;
          line-height: 1.5;
          overflow-x: auto;
          background: rgba(15, 23, 42, 0.04);
          border: 1px solid rgba(15, 23, 42, 0.12);
        }
        :where(.vdfn-diagram-source code) {
          font-family: inherit;
        }
        .vdfn-diagram-svg svg {
          max-width: 100%;
          height: auto;
          display: block;
        }
        .vdfn-diagram-svg-full svg {
          display: block;
          max-width: none;
        }
      `}</style>
      <div
        ref={stageRef}
        className="vdfn-diagram-stage"
        role="button"
        tabIndex={0}
        onClick={openFullscreen}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            openFullscreen();
          }
        }}
        title="Click to open interactive zoomable view"
      >
        {svg ? (
          <div
            className="vdfn-diagram-svg"
            style={{
              display: 'flex',
              justifyContent: 'center',
              minWidth: 'fit-content',
            }}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <div
            className="vdfn-diagram-svg"
            style={{
              display: 'flex',
              justifyContent: 'center',
              minWidth: 'fit-content',
            }}
          >
            {children}
          </div>
        )}
      </div>

      {caption && captionPosition === 'bottom' && (
        <figcaption className="vdfn-diagram-caption vdfn-diagram-caption-bottom">{caption}</figcaption>
      )}

      {footer && <div className="vdfn-diagram-footer">{footer}</div>}

      {showSource && resolvedSource && (
        <pre className="vdfn-diagram-source">
          <code>{resolvedSource.trim()}</code>
        </pre>
      )}

      {isFullscreen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={title ? `${title} — zoomable view` : 'Zoomable diagram view'}
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setIsFullscreen(false);
              }
            }}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 9999,
              background: 'rgba(15, 23, 42, 0.78)',
              backdropFilter: 'blur(6px)',
              WebkitBackdropFilter: 'blur(6px)',
              display: 'flex',
              flexDirection: 'column',
              padding: '16px',
            }}
          >
            <div
              style={{
                flex: 1,
                minHeight: 0,
                display: 'flex',
                flexDirection: 'column',
                background: '#ffffff',
                borderRadius: '12px',
                overflow: 'hidden',
                boxShadow: '0 24px 64px rgba(15, 23, 42, 0.35)',
                border: '1px solid rgba(15, 23, 42, 0.14)',
              }}
            >
              <TransformWrapper
                initialScale={1}
                minScale={0.35}
                maxScale={4}
                centerOnInit
                wheel={{ step: 0.12 }}
                pinch={{ step: 5 }}
                doubleClick={{ mode: 'zoomIn', step: 0.5 }}
              >
                {({ zoomIn, zoomOut, resetTransform }) => (
                  <>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '12px',
                        flexWrap: 'wrap',
                        padding: '12px 16px',
                        borderBottom: '1px solid #e2e8f0',
                        background: '#f8fafc',
                      }}
                    >
                      <div style={{ minWidth: 0 }}>
                        <div
                          style={{
                            fontFamily: 'var(--font-display, inherit)',
                            fontWeight: 600,
                            fontSize: '0.94rem',
                            color: '#0f172a',
                          }}
                        >
                          {title ?? 'Diagram'}
                        </div>
                        <div
                          style={{
                            fontSize: '0.78rem',
                            color: '#64748b',
                          }}
                        >
                          Scroll or pinch to zoom · drag to pan · Esc to close
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          flexWrap: 'wrap',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => zoomOut(0.25)}
                          style={modalBtnStyle}
                          aria-label="Zoom out"
                        >
                          <ZoomOut size={15} aria-hidden="true" />
                          <span>Zoom out</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => resetTransform()}
                          style={modalBtnStyle}
                          aria-label="Reset zoom"
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => zoomIn(0.25)}
                          style={modalBtnStyle}
                          aria-label="Zoom in"
                        >
                          <ZoomIn size={15} aria-hidden="true" />
                          <span>Zoom in</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsFullscreen(false)}
                          style={{
                            ...modalBtnStyle,
                            background: '#0f172a',
                            color: '#ffffff',
                            borderColor: '#0f172a',
                          }}
                          aria-label="Close fullscreen view"
                        >
                          <X size={15} aria-hidden="true" />
                          <span>Close</span>
                        </button>
                      </div>
                    </div>

                    <div
                      style={{
                        flex: 1,
                        minHeight: 0,
                        position: 'relative',
                        background:
                          'radial-gradient(circle, rgba(148,163,184,0.22) 1px, transparent 1px) 0 0 / 20px 20px, #ffffff',
                        cursor: 'grab',
                      }}
                    >
                      <TransformComponent
                        wrapperStyle={{
                          width: '100%',
                          height: '100%',
                        }}
                        contentStyle={{
                          padding: '32px',
                        }}
                      >
                        <div
                          className="vdfn-diagram-svg-full"
                          dangerouslySetInnerHTML={{ __html: fullscreenSvg ?? svg ?? '' }}
                        />
                      </TransformComponent>
                    </div>
                  </>
                )}
              </TransformWrapper>
            </div>
          </div>,
          document.body,
        )}
    </figure>
  );
}
