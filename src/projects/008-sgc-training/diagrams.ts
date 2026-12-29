import { renderBatchWithMermaid } from '@/lib/diagrams';

const source = `flowchart TB
  note["Procedure revision + specialist note"] --> script["Vietnamese crew script from the Playbook"]
  script --> check["English back-translation"] & film["8-second film"] & voice["Vietnamese voiceover"]
  check & film & voice --> gate["Specialist and process owner review"]
  style gate fill:#fff1d7,stroke:#d58a24,color:#523507
  style script fill:#006b50,color:#fff,stroke:#006b50`;

export async function renderTrainingDiagrams() {
  const { handover } = await renderBatchWithMermaid([{
    id: 'handover',
    source,
    themeVariables: {
      background: '#ffffff', primaryColor: '#ecf5ef', primaryBorderColor: '#91b9ac',
      primaryTextColor: '#192320', lineColor: '#006b50',
      fontFamily: 'Be Vietnam Pro, sans-serif', fontSize: '16px',
    },
  }]);
  return { handover, source };
}
