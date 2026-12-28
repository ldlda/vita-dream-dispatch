import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch';
import { Code2, Maximize2, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react';

export interface DiagramViewerProps {
  svg: string;
  source?: string;
  title?: string;
  caption?: string;
  className?: string;
  /** Strip default outer margin/padding when already inside a padded wrapper card. */
  bare?: boolean;
}

export function DiagramViewer({
  svg,
  source,
  title,
  caption,
  className = '',
  bare = false,
}: DiagramViewerProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showSource, setShowSource] = useState(false);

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

  const controlBtnStyle: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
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
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '12px',
          flexWrap: 'wrap',
          marginBottom: '12px',
        }}
      >
        <div style={{ minWidth: 0, flex: '1 1 240px' }}>
          {title && (
            <div
              style={{
                fontWeight: 600,
                fontSize: '0.95rem',
                lineHeight: 1.3,
              }}
            >
              {title}
            </div>
          )}
          {caption && (
            <figcaption
              style={{
                fontSize: '0.84rem',
                opacity: 0.78,
                marginTop: '3px',
                lineHeight: 1.45,
              }}
            >
              {caption}
            </figcaption>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {source && (
            <button
              type="button"
              onClick={() => setShowSource((v) => !v)}
              style={controlBtnStyle}
              aria-pressed={showSource}
            >
              <Code2 size={14} aria-hidden="true" />
              <span>{showSource ? 'Hide source' : 'Source'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            style={controlBtnStyle}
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
        className="vdfn-diagram-stage"
        role="button"
        tabIndex={0}
        onClick={() => setIsFullscreen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setIsFullscreen(true);
          }
        }}
        title="Click to open interactive zoomable view"
        style={{
          width: '100%',
          overflowX: 'auto',
          WebkitOverflowScrolling: 'touch',
          cursor: 'zoom-in',
          borderRadius: '8px',
          background: '#ffffff',
          border: '1px solid rgba(15, 23, 42, 0.08)',
          padding: '16px',
        }}
      >
        <div
          className="vdfn-diagram-svg"
          style={{
            display: 'flex',
            justifyContent: 'center',
            minWidth: 'fit-content',
          }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>

      {showSource && source && (
        <pre
          style={{
            marginTop: '12px',
            padding: '12px 14px',
            borderRadius: '8px',
            fontSize: '0.78rem',
            lineHeight: 1.5,
            overflowX: 'auto',
            background: 'rgba(15, 23, 42, 0.04)',
            border: '1px solid rgba(15, 23, 42, 0.12)',
          }}
        >
          <code>{source.trim()}</code>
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
                          style={controlBtnStyle}
                          aria-label="Zoom out"
                        >
                          <ZoomOut size={15} aria-hidden="true" />
                          <span>Zoom out</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => resetTransform()}
                          style={controlBtnStyle}
                          aria-label="Reset zoom"
                        >
                          <RotateCcw size={14} aria-hidden="true" />
                          <span>Reset</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => zoomIn(0.25)}
                          style={controlBtnStyle}
                          aria-label="Zoom in"
                        >
                          <ZoomIn size={15} aria-hidden="true" />
                          <span>Zoom in</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setIsFullscreen(false)}
                          style={{
                            ...controlBtnStyle,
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
                          dangerouslySetInnerHTML={{ __html: svg }}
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
