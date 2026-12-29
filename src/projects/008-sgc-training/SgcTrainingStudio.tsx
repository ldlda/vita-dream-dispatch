import { useEffect, useRef, useState, type RefObject } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, AudioLines, Check, ChevronRight, CirclePlay,
  Columns2, FileText, Headphones, Languages, Maximize, Pause, Play, Presentation,
  Radio, RotateCcw, Volume2, VolumeX,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { chapters, diff, levels, media, scenes, scripts, transcript, vocabulary, workflow } from './data';

const clock = (seconds: number) =>
  `0:${String(Math.floor(seconds)).padStart(2, '0')}`;

function pauseMedia(except?: HTMLMediaElement) {
  document.querySelectorAll<HTMLMediaElement>('.sgc audio, .sgc video').forEach(node => {
    if (node !== except && !(except?.closest('.sg-screen')?.contains(node))) node.pause();
  });
}

function start(node: HTMLMediaElement) {
  void node.play().catch(() => {
    // Native controls remain available if the browser blocks playback.
    if (node instanceof HTMLVideoElement && node.paused) node.controls = true;
  });
}

function Wave({ bars, time, duration, seek, label }: {
  bars: number[]; time: number; duration: number; seek: (time: number) => void; label: string;
}) {
  return (
    <div className="sg-wave">
      {bars.map((height, i) => <i key={i} style={{ height: height + '%' }}
        className={i / bars.length < time / duration ? 'played' : ''} />)}
      <input type="range" aria-label={label} min={0} max={duration} step={0.05} value={time}
        aria-valuetext={clock(time)} onChange={e => seek(e.currentTarget.valueAsNumber)} />
    </div>
  );
}

function AudioTrack({ src, label, length, bars, compact = false, player, onTime }: {
  src: string; label: string; length: number; bars?: number[]; compact?: boolean;
  player?: RefObject<HTMLAudioElement | null>; onTime?: (time: number) => void;
}) {
  const internal = useRef<HTMLAudioElement>(null);
  const ref = player ?? internal;
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [error, setError] = useState(false);
  const [duration, setDuration] = useState(length);
  const Icon = playing ? Pause : Play;
  return (
    <div className={compact ? 'sg-sample' : 'sg-track'}>
      <audio ref={ref} preload="none" onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setError(true)} onLoadedMetadata={e => setDuration(e.currentTarget.duration)}
        onTimeUpdate={e => { setTime(e.currentTarget.currentTime); onTime?.(e.currentTarget.currentTime); }}>
        <source src={src} type="audio/mpeg" />
      </audio>
      <button className="sg-listen" aria-label={`${playing ? 'Pause' : 'Play'} ${label}`}
        onClick={() => playing ? ref.current?.pause() : start(ref.current!)}>
        <Icon size={compact ? 13 : 17} fill="currentColor" />
        {compact && label}
      </button>
      {error ? <a href={src}>Open audio</a> : !compact && bars && (
        <>
          <Wave bars={bars} time={time} duration={duration} label={`Seek ${label}`}
            seek={value => { ref.current!.currentTime = value; setTime(value); }} />
          <span className="sg-timer">{clock(time)} / {clock(Math.round(duration))}</span>
        </>
      )}
    </div>
  );
}

const versions = ['before', 'after'] as const;
type Version = typeof versions[number];
type View = Version | 'compare';
const versionLabel = { before: 'Before v2.3', after: 'After v2.4', compare: 'Compare both' };

function ChangeStudio() {
  const [lang, setLang] = useState<'en' | 'vi'>('en');
  const [view, setView] = useState<View>('after');
  const [muted, setMuted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [failed, setFailed] = useState(false);
  const sheet = diff[lang];
  const screen = useRef<HTMLDivElement>(null);
  const films = { before: useRef<HTMLVideoElement>(null), after: useRef<HTMLVideoElement>(null) };
  const current = view === 'before' ? 'before' : 'after';
  const compare = view === 'compare';
  const old = current === 'before';

  function switchView(next: View, cue?: number) {
    const lead = films[current].current!;
    const point = cue ?? lead.currentTime;
    const resume = cue !== undefined || !lead.paused;
    setView(next);
    setTime(point);
    setFailed(false);
    versions.forEach(key => {
      const video = films[key].current!;
      if (next !== 'compare' && key !== next) {
        video.pause();
        return;
      }
      video.muted = muted || (next === 'compare' && key === 'before');
      if (Math.abs(video.currentTime - point) > 0.03) video.currentTime = point;
      if (resume) start(video);
    });
    if (cue !== undefined && window.matchMedia('(max-width: 800px)').matches) {
      screen.current?.scrollIntoView({ block: 'center' });
    }
  }

  function toggleFilm() {
    if (playing) versions.forEach(key => films[key].current?.pause());
    else switchView(view, films[current].current!.ended ? 0 : films[current].current!.currentTime);
  }

  return (
    <section className="sg-scene" id="change">
      <div className="sg-wrap">
        <div className="sg-heading">
          <h1>Change one rule. Update the training.</h1>
          <p>Illustrative training scenario · Simulated SGC procedure</p>
        </div>
        <div className="sg-pair">
          <div className="sg-document">
            <div className="sg-row sg-tools">
              <strong><FileText size={17} /> Source document</strong>
              <div className="sg-options" role="group" aria-label="Document language">
                <button aria-pressed={lang === 'en'} onClick={() => setLang('en')}>English</button>
                <button aria-pressed={lang === 'vi'} lang="vi" onClick={() => setLang('vi')}>Tiếng Việt</button>
              </div>
            </div>
            <div className="sg-paper" lang={lang}>
              <div className="sg-dochead">
                <div className="sg-row">
                  <span>{sheet.yard} · {sheet.section}</span>
                  <span className="sg-versions">v2.3 <ArrowRight size={15} /> <b>v2.4</b></span>
                </div>
                <h2>{sheet.title}</h2>
              </div>
              <p className="sg-line"><span>01</span>{sheet.start}</p>
              <p className="sg-line sg-removed"><span>−</span><del>{sheet.remove}</del></p>
              <button className="sg-added" onClick={() => switchView('after', 3.2)}>
                {sheet.add.map(line => <span key={line} className="sg-line"><span>+</span>{line}</span>)}
                <span className="sg-cue"><CirclePlay size={17} />{sheet.cue} <b>0:03</b></span>
              </button>
              <p className="sg-line"><span>04</span>{sheet.stop}</p>
            </div>
          </div>
          <div className="sg-footage">
            <div className="sg-tools sg-views" role="group" aria-label="Film version">
              {([...versions, 'compare'] as const).map(key => (
                <button key={key} aria-pressed={view === key} onClick={() => switchView(key)}>
                  {key === 'compare' && <Columns2 size={15} />}{versionLabel[key]}
                </button>
              ))}
            </div>
            <div className={`sg-screen${compare ? ' sg-compare' : ''}`} ref={screen}>
              {versions.map(key => (
                <div key={key} hidden={!compare && view !== key}>
                  {compare && <b>{versionLabel[key]}</b>}
                  <video ref={films[key]} playsInline poster={media.poster} preload="metadata"
                    aria-label={versionLabel[key]} muted={muted || (compare && key === 'before')}
                    onError={() => { if (key === current || compare) setFailed(true); }}
                    onPlay={() => { if (key === current) setPlaying(true); }}
                    onPause={() => { if (key === current) setPlaying(false); }}
                    onTimeUpdate={e => {
                      if (key !== current) return;
                      const point = e.currentTarget.currentTime;
                      setTime(point);
                      const other = films.before.current!;
                      if (compare && Math.abs(other.currentTime - point) > 0.18) other.currentTime = point;
                    }}>
                    <source src={media[key]} type="video/mp4" />
                  </video>
                </div>
              ))}
              {failed ? <a className="sg-fallback" href={media[current]}>Open film</a> :
                <button className="sg-playfilm" onClick={toggleFilm} aria-label={playing ? 'Pause film' : 'Play film'}>
                  {!playing && <Play size={24} fill="currentColor" />}
                </button>}
              <div className="sg-controls">
                <button aria-label={playing ? 'Pause' : 'Play'} onClick={toggleFilm}>
                  {playing ? <Pause size={17} fill="currentColor" /> : <Play size={17} fill="currentColor" />}
                </button>
                <span>{clock(time)} / 0:08</span>
                <input type="range" aria-label="Film position" step={0.01} max={8.06} value={time}
                  onChange={e => {
                    const point = e.currentTarget.valueAsNumber;
                    setTime(point);
                    for (const key of versions) if (compare || current === key) films[key].current!.currentTime = point;
                  }} />
                <button aria-label={muted ? 'Unmute film' : 'Mute film'} onClick={() => setMuted(!muted)}>
                  {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
                </button>
                <button aria-label="Toggle fullscreen" onClick={() => {
                  if (document.fullscreenElement) void document.exitFullscreen();
                  else void screen.current?.requestFullscreen?.();
                }}><Maximize size={17} /></button>
              </div>
            </div>
            <div className="sg-brief">
              <strong><Headphones size={17} />Vietnamese spoken briefing <small>{old ? 'v2.3' : 'v2.4'}</small></strong>
              <AudioTrack key={current} label={`Vietnamese briefing ${versionLabel[current]}`}
                src={old ? media.oldBrief : media.newBrief} length={old ? 13.4 : 14.6}
                bars={old ? levels.oldBrief : levels.newBrief} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Translation() {
  const [status, setStatus] = useState<'review' | 'approved' | 'edit'>('review');
  return (
    <section id="translation" className="sg-scene sg-dark">
      <div className="sg-wrap">
        <div className="sg-index">02 / Translation room</div>
        <h2>Does the instruction survive translation?</h2>
        <div className="sg-pair">
          <div className="sg-expert">
            <strong><Languages size={19} /> International rail specialist · English</strong>
            <blockquote>“{scripts.specialist}”</blockquote>
            <AudioTrack src={media.specialist} label="English specialist" length={17.9} bars={levels.specialist} />
            <p>Listen for “supervisor.” The crew script says <em lang="vi">tổ trưởng</em>, or team leader. Is that the right person to call at this yard?</p>
          </div>
          <div className="sg-crew">
            <video controls playsInline poster={media.poster} preload="none" aria-label="Vietnamese crew training film">
              <source src={media.crew} type="video/mp4" />
            </video>
            <Tabs defaultValue="script">
              <TabsList aria-label="Review the crew film">
                <TabsTrigger value="script">Vietnamese script</TabsTrigger>
                <TabsTrigger value="back">English back-translation</TabsTrigger>
                <TabsTrigger value="terms">Playbook vocabulary</TabsTrigger>
              </TabsList>
              <TabsContent value="script" lang="vi">{scripts.vi}</TabsContent>
              <TabsContent value="back">{scripts.back}</TabsContent>
              <TabsContent value="terms">
                <table><thead><tr><th>Specialist</th><th>Yard crew</th></tr></thead>
                  <tbody>{vocabulary.map(([en, vi]) => <tr key={en}><td>{en}</td><td lang="vi">{vi}</td></tr>)}</tbody>
                </table>
              </TabsContent>
            </Tabs>
            <AudioTrack compact src={media.crewVoice} label="Vietnamese voice only" length={15.8} />
          </div>
        </div>
        <div className="sg-gate">
          <div>
            <strong aria-live="polite"><i className={status} />
              {status === 'review' ? 'Awaiting specialist approval' :
                status === 'approved' ? 'Specialist approved · Process owner review next' : 'Wording change requested · Release on hold'}
            </strong>
            <a href={workflow} target="_blank" rel="noreferrer">Open Dream workflow <ArrowUpRight size={15} /></a>
          </div>
          <div>
            <small>Interactive demo approval · No live changes</small>
            <div className="sg-actions">
              {status === 'review' ? <>
                <Button onClick={() => setStatus('approved')}><Check />Approve script</Button>
                <Button variant="outline" onClick={() => setStatus('edit')}>Request wording change</Button>
              </> : <>
                {status === 'edit' && <span>Confirm who “supervisor” means, then resubmit.</span>}
                <Button variant="outline" onClick={() => setStatus('review')}><RotateCcw />Reset demo</Button>
              </>}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

const outcomes = {
  wrong: { choice: 'Submit the record now', title: 'What goes wrong',
    result: 'Two girders look alike. The next shift has to call a supervisor to find out which one you meant.' },
  right: { choice: 'Take the second photograph and verify the number', title: 'Done right',
    result: 'The next shift can match the saved photo to the metal plate and continue. If the numbers differ, hold the record and call the supervisor.' },
};
type Outcome = keyof typeof outcomes;
const paths: Outcome[] = ['wrong', 'right'];

function Decision() {
  const [choice, setChoice] = useState<Outcome | 'both' | null>(null);
  const both = choice === 'both';
  const stage = useRef<HTMLDivElement>(null);
  function choose(key: typeof choice) {
    setChoice(key);
    if (window.matchMedia('(max-width: 800px)').matches) stage.current?.scrollIntoView({ block: 'start' });
  }
  return (
    <section id="decision" className="sg-scene">
      <div className="sg-wrap" ref={stage}>
        <div className="sg-index">03 / The decision</div>
        <h2>One photo on file.</h2>
        <div className={both ? 'sg-outcomes' : 'sg-question'}>
          {!choice && <img src={media.freeze} alt="A technician at the girder with the handover record still open" width="1280" height="720" loading="lazy" />}
          {paths.map((key, i) => (both || choice === key) && (
            <div key={key + choice}>
              <video autoPlay={!both} playsInline controls aria-label={outcomes[key].title} preload="metadata">
                <source src={media[key]} type="video/mp4" />
              </video>
              {both && <><h3>{i ? 'B' : 'A'} · {outcomes[key].title}</h3><p>{outcomes[key].result}</p></>}
            </div>
          ))}
          {!both && <div className="sg-response" aria-live="polite">
            {!choice ? <>
              <p>The wide photograph is attached. The identification plate is missing from the record. What do you do?</p>
              {paths.map((key, i) => <button className="sg-choice" key={key} onClick={() => choose(key)}>
                <span>{i ? 'B' : 'A'}</span>{outcomes[key].choice}<ChevronRight size={18} />
              </button>)}
            </> : <>
              <h3>{outcomes[choice].title}</h3>
              <p>{outcomes[choice].result}</p>
              <div className="sg-actions">
                <Button onClick={() => choose(choice === 'wrong' ? 'right' : 'wrong')}>Watch the other outcome</Button>
                <Button variant="outline" onClick={() => choose('both')}><Columns2 /> Compare both</Button>
              </div>
            </>}
          </div>}
        </div>
        {choice && <Button variant="ghost" className="sg-reset" onClick={() => choose(null)}><RotateCcw />Try again</Button>}
      </div>
    </section>
  );
}

const radioBars = [...Array<number>(16).fill(28), ...levels.voice];

function ShiftRadio() {
  const ref = useRef<HTMLAudioElement>(null);
  const [position, setPosition] = useState(0);
  function jump(at: number) {
    ref.current!.currentTime = at;
    setPosition(at);
    start(ref.current!);
  }
  return (
    <section id="radio" className="sg-scene sg-dark">
      <div className="sg-wrap">
        <div className="sg-index">04 / Morning shift radio</div>
        <div className="sg-radio-grid">
          <div>
            <div className="sg-clock">06:00</div>
            <h2 lang="vi">Bản tin đầu ca <Radio size={34} /></h2>
            <p>One change, read aloud before the first handover.</p>
            <div className="sg-broadcast">
              <AudioTrack src={media.radio} label="Bản tin đầu ca" player={ref} onTime={setPosition} length={45.2} bars={radioBars} />
              <div className="sg-markers">
                {chapters.map(({ at, name }, i) => <button key={at} onClick={() => jump(at)}
                  aria-current={position >= at && position < (chapters[i + 1]?.at ?? Infinity)}>
                  <span>{clock(at)}</span>{name}
                </button>)}
              </div>
            </div>
            <div className="sg-actions">
              <AudioTrack compact src={media.jingle} label="Dream jingle · 4s" length={4.2} />
              <AudioTrack compact src={media.voice} label="Isolated voice · 41s" length={41.2} />
            </div>
          </div>
          <div className="sg-transcript" lang="vi">
            <strong><AudioLines size={18} /> Lời bản tin</strong>
            {transcript.map(([at, line], i) =>
              <button key={at} onClick={() => jump(at)}
                aria-current={position >= at && position < (transcript[i + 1]?.[0] ?? Infinity)}>
                <span>{clock(at)}</span>{line}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

const stations = [ChangeStudio, Translation, Decision, ShiftRadio];

export function SgcTrainingStudio() {
  const [present, setPresent] = useState(false);
  const [page, setPage] = useState(0);
  const last = scenes.length - 1;

  function navigate(index: number, deck = present) {
    pauseMedia();
    setPresent(deck);
    setPage(index);
    requestAnimationFrame(() => {
      if (deck) window.scrollTo({ top: 0, behavior: 'instant' });
      else document.getElementById(scenes[index][0])?.scrollIntoView({ behavior: present ? 'instant' : 'auto' });
    });
  }

  useEffect(() => {
    function onPlay(event: Event) {
      if (event.target instanceof HTMLMediaElement) pauseMedia(event.target);
    }
    function scroll() {
      let active = 0;
      scenes.forEach(([id], i) => {
        if ((document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < innerHeight * 0.36) active = i;
      });
      setPage(active);
    }
    document.addEventListener('play', onPlay, true);
    if (!present) {
      scroll();
      window.addEventListener('scroll', scroll, { passive: true });
    }
    return () => {
      document.removeEventListener('play', onPlay, true);
      window.removeEventListener('scroll', scroll);
    };
  }, [present]);

  useEffect(() => {
    if (!present) return;
    const keydown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || document.fullscreenElement || document.body.style.overflow === 'hidden' ||
          e.altKey || e.metaKey || e.ctrlKey) return;
      if (e.key === 'Escape') navigate(page, false);
      if ((e.target as HTMLElement).closest('input,video,audio,[role="tablist"]')) return;
      if (e.key === 'ArrowRight' && page < last) navigate(page + 1);
      if (e.key === 'ArrowLeft' && page > 0) navigate(page - 1);
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [present, page]);

  return (
    <>
      <header className="sg-bar" data-present={present} data-scene={page + 1}>
        <div className="sg-wrap sg-row">
          <strong className="sg-brand">
            <svg aria-hidden="true" viewBox="0 0 40 36" width="38" height="34" fill="currentColor">
              <path d="M0 2h40l-3 6H3zM5 11h30l-7 15H12zm8 4 3 7h8l3-7z" fillRule="evenodd" />
              <path d="M8 29h24l2 5H6z" />
            </svg>
            SGC Training Studio
          </strong>
          <nav aria-label="Scenes">
            {scenes.map(([id, name], i) => (
              <button key={id} onClick={() => navigate(i)} aria-current={i === page ? 'step' : undefined}>
                <span>0{i + 1}</span>{name}
              </button>
            ))}
          </nav>
          <div className="sg-options" role="group" aria-label="Viewing mode">
            <button aria-pressed={!present} onClick={() => navigate(page, false)}>Explore</button>
            <button aria-pressed={present} onClick={() => navigate(page, true)}><Presentation size={16} />Present</button>
          </div>
        </div>
      </header>
      {stations.map((Scene, i) => <div key={i} hidden={present && page !== i}><Scene /></div>)}
      {present && <div className="sg-deck">
        <div className="sg-wrap sg-row">
          <Button variant="outline" disabled={page === 0} onClick={() => navigate(page - 1)}><ArrowLeft />Previous</Button>
          <span aria-live="polite">0{page + 1} / 0{scenes.length}</span>
          <button onClick={() => navigate(page, false)}>Exit <kbd>Esc</kbd></button>
          <Button onClick={() => page === last ? navigate(page, false) : navigate(page + 1)}>
            {page === last ? 'Finish' : 'Next'}<ArrowRight />
          </Button>
        </div>
      </div>}
    </>
  );
}

const worksheetFields = [
  ['changes', 'Approved changes per month', '4'],
  ['prep', 'Current staff hours per lesson', ''],
  ['review', 'Days to review a lesson', ''],
  ['roles', 'Distinct roles per change', '3'],
  ['trial', 'Pilot staff hours per lesson', ''],
] as const;

export function MonthlyWorksheet() {
  const [values, setValues] = useState<Record<string, string>>(() =>
    Object.fromEntries(worksheetFields.map(([key, , initial]) => [key, initial])),
  );
  const { changes, prep, review, roles, trial } = values;
  const count = Number(changes) * Number(roles);
  const validCount = changes !== '' && Number.isSafeInteger(+changes) && +changes >= 0 &&
    Number.isSafeInteger(+roles) && +roles > 0 && Number.isSafeInteger(count);
  const difference = count * (Number(prep) - Number(trial));
  const measured = validCount && prep !== '' && trial !== '' && +prep >= 0 && +trial >= 0 && Number.isFinite(difference);
  return (
    <div className="sg-worksheet">
      <h3>Thursday’s three questions</h3>
      <p>How many changes did SGC approve last month? How long did staff spend preparing each lesson?
        How many days did review take? Adjust the role count, then fill in the pilot time once measured.</p>
      <div className="sg-fields">
        {worksheetFields.map(([key, label]) => (
          <label key={key}>{label}
            <input type="number" min={key === 'roles' ? 1 : 0}
              step={key === 'roles' || key === 'changes' ? 1 : 'any'}
              placeholder="Unknown" value={values[key]}
              onChange={event => setValues({ ...values, [key]: event.currentTarget.value })} />
          </label>
        ))}
      </div>
      <output aria-live="polite">
        <strong>{validCount ? `${count} lessons per month` : 'Check the change and role counts'}</strong>
        <span>{measured
          ? `${Math.abs(difference).toLocaleString('en-US')} staff hours ${difference < 0 ? 'added' : 'saved'} per month`
          : 'Enter both preparation times to compare staff hours.'}</span>
        {review !== '' && +review >= 0 && <span>Review takes {review} days per lesson.</span>}
      </output>
    </div>
  );
}
