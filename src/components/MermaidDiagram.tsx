import { useEffect, useId, useState } from 'react';
import type { MermaidConfig } from 'mermaid';

export interface MermaidDiagramProps {
  chart: string;
  title?: string;
  caption?: string;
  themeVariables?: Record<string, string>;
  className?: string;
}

export function MermaidDiagram({
  chart,
  title,
  caption,
  themeVariables,
  className = '',
}: MermaidDiagramProps) {
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [svg, setSvg] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [showSource, setShowSource] = useState(false);

  const themeKey = JSON.stringify(themeVariables ?? {});

  useEffect(() => {
    let cancelled = false;

    async function renderDiagram() {
      try {
        const mermaid = (await import('mermaid')).default;
        const config: MermaidConfig = {
          startOnLoad: false,
          securityLevel: 'strict',
          theme: 'base',
          fontFamily: 'inherit',
          flowchart: {
            curve: 'basis',
            padding: 16,
            useMaxWidth: true,
          },
          sequence: {
            mirrorActors: false,
            actorMargin: 44,
            boxMargin: 10,
            messageMargin: 30,
            useMaxWidth: true,
          },
          themeVariables: themeVariables ?? {},
        };
        mermaid.initialize(config);
        const renderId = `mmd_${reactId}_${Math.random().toString(36).slice(2, 7)}`;
        const { svg: renderedSvg } = await mermaid.render(renderId, chart.trim());
        if (!cancelled) {
          setSvg(renderedSvg);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to render Mermaid diagram');
        }
      }
    }

    renderDiagram();

    return () => {
      cancelled = true;
    };
  }, [chart, reactId, themeKey]);

  return (
    <figure className={`vdfn-mermaid-wrap ${className}`.trim()}>
      {(title || caption) && (
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            gap: '12px',
            flexWrap: 'wrap',
            marginBottom: '12px',
          }}
        >
          <div>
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
                  marginTop: '2px',
                }}
              >
                {caption}
              </figcaption>
            )}
          </div>
          <button
            type="button"
            onClick={() => setShowSource((v) => !v)}
            style={{
              fontSize: '0.78rem',
              fontWeight: 500,
              padding: '4px 10px',
              borderRadius: '6px',
              border: '1px solid currentColor',
              background: 'transparent',
              color: 'inherit',
              opacity: 0.72,
              cursor: 'pointer',
            }}
          >
            {showSource ? 'Hide Mermaid source' : 'View Mermaid source'}
          </button>
        </div>
      )}

      {error ? (
        <pre
          style={{
            padding: '12px',
            borderRadius: '8px',
            fontSize: '0.8rem',
            overflowX: 'auto',
            border: '1px solid rgba(185, 28, 28, 0.35)',
          }}
        >
          {error}
          {'\n\n'}
          {chart.trim()}
        </pre>
      ) : svg ? (
        <div
          className="vdfn-mermaid-svg"
          style={{
            width: '100%',
            overflowX: 'auto',
            WebkitOverflowScrolling: 'touch',
          }}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      ) : (
        <div
          style={{
            minHeight: '180px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '0.85rem',
            opacity: 0.65,
          }}
        >
          Rendering diagram…
        </div>
      )}

      {showSource && (
        <pre
          style={{
            marginTop: '12px',
            padding: '12px 14px',
            borderRadius: '8px',
            fontSize: '0.78rem',
            lineHeight: 1.5,
            overflowX: 'auto',
            background: 'rgba(15, 23, 42, 0.05)',
            border: '1px solid rgba(15, 23, 42, 0.12)',
          }}
        >
          <code>{chart.trim()}</code>
        </pre>
      )}
    </figure>
  );
}
