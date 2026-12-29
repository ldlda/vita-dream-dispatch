// Oblique drawing of the hollow box girder used throughout the lesson.
export function GirderDrawing() {
  return <svg className="sg-girder" viewBox="0 0 350 94" aria-hidden="true" fill="none"
    stroke="currentColor" strokeWidth="1" strokeLinejoin="round">
    <g opacity=".48" strokeWidth=".7">
      <path d="M5 43H145M2 82H116M14 35V90M118 35V90M19 9H337M223 4V30M327 4V45M134 68L338 34" />
      <path d="M157 34L155 22M323 79V40M151 31L324 46M157 15L323 15" strokeDasharray="3 5"/>
      <path d="M19 87H114M22 84L19 87L22 90M111 84L114 87L111 90M135 78L328 47M136 74V82M327 43V51" />
    </g>
    <path d="M14 43L223 10H327L118 43Z" fill="currentColor" fillOpacity=".06"/>
    <path d="M14 47L34 51L41 77H92L99 51L118 47V43H14Z M43 54L48 71H85L90 54L84 51H49Z"
      fill="currentColor" fillOpacity=".14" fillRule="evenodd"/>
    <path d="M118 43L327 10V14L118 47M99 51L308 18L301 44L92 77Z M43 54L62 51M48 71L88 65M85 71L86 65"/>
    {Array.from({length: 13}, (_,i) => (
      <path key={i} d="M110 49L103 75M129 41V45M25 41H129" opacity=".29"
        transform={`translate(${i * 16} ${i * -2.52})`} />
    ))}
    <path d="M36 43L245 10M96 43L305 10M66 43L275 10" strokeDasharray="7 3"/>
    <path d="M148 47L163 44.6V53L148 55.4Z" fill="currentColor"/>
    <g transform="rotate(-9 241 72)">
      <text x="210" y="72" fontFamily="var(--font-mono)" fontSize="11" stroke="none" fill="currentColor">32.6 m</text>
    </g>
    <text x="46" y="65" fontFamily="var(--font-mono)" fontSize="9" stroke="none" fill="currentColor">12.6 m</text>
  </svg>;
}

const segments = [
  'M5 0H49L43 6H11Z', 'M51 2L51 45L48 48L45 45V8Z',
  'M51 53V96L45 90V55L48 52Z', 'M49 98H5L11 92H43Z',
  'M3 96V53L6 52L9 55V90Z', 'M3 2L9 8V45L6 48L3 45Z',
  'M8 49L12 46H42L46 49L42 52H12Z',
];

export function ShiftClock() {
  return <svg viewBox="0 0 270 98" className="sg-clock" role="img" aria-label="06:00">
    {[0, 62, 152, 214].map((x,i) => <g key={x} transform={`translate(${x} 0)`}>
      {segments.map((d,n) => <path key={d} d={d} fill="currentColor" opacity={n === (i === 1 ? 1 : 6) ? 0.08 : 1}/>)}
    </g>)}
    <g fill="currentColor" className="sg-colon"><circle cx="134" cy="30" r="4"/><circle cx="134" cy="68" r="4"/></g>
  </svg>;
}
