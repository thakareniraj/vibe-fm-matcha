import { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Trash2 } from 'lucide-react';
import { ambientAudio } from '../lib/ambientAudio';

type TrackName = 'KICK' | 'SNARE' | 'HIHAT' | 'PAD';

const INITIAL_SEQ: Record<TrackName, number[]> = {
  KICK:  [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0],
  SNARE: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 1],
  HIHAT: [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 0],
  PAD:   [1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0, 0],
};

export function SoundLabView() {
  const [seq, setSeq] = useState(INITIAL_SEQ);
  const [playing, setPlaying] = useState(false);
  const [step, setStep] = useState(0);
  const [bpm, setBpm] = useState(96);

  const [pomoSec, setPomoSec] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const ms = (60 / bpm / 4) * 1000;
    const id = setInterval(() => {
      setStep((prev) => {
        const next = (prev + 1) % 16;
        (Object.keys(seq) as TrackName[]).forEach((track) => {
          if (seq[track][next]) ambientAudio.playStepNote(track);
        });
        return next;
      });
    }, ms);
    return () => clearInterval(id);
  }, [playing, bpm, seq]);

  useEffect(() => {
    if (!pomoRunning) return;
    const id = setInterval(() => {
      setPomoSec((s) => Math.max(0, s - 1));
    }, 1000);
    return () => clearInterval(id);
  }, [pomoRunning]);

  const toggleCell = (track: TrackName, idx: number) => {
    setSeq((prev) => ({
      ...prev,
      [track]: prev[track].map((v, i) => (i === idx ? (v ? 0 : 1) : v)),
    }));
  };

  const mins = String(Math.floor(pomoSec / 60)).padStart(2, '0');
  const secs = String(pomoSec % 60).padStart(2, '0');

  return (
    <div className="home-bento">
      <section className="glass-card toys-card">
        <div className="feed-header">
          <div>
            <h2 className="card-title">Lo-Fi Beat Sequencer</h2>
            <p className="card-sub">16-step Web Audio synth &amp; drum loop ({bpm} BPM)</p>
          </div>
          <div className="pill-row">
            <button className="btn-primary" onClick={() => setPlaying((p) => !p)} aria-label={playing ? 'Stop loop' : 'Play loop'} aria-pressed={playing}>
              {playing ? <Pause size={15} /> : <Play size={15} />}
              {playing ? 'Stop Loop' : 'Play Loop'}
            </button>
            <button className="btn-glass" onClick={() => setBpm((b) => Math.max(60, b - 6))} aria-label={`Decrease tempo, currently ${bpm} BPM`}>- BPM</button>
            <button className="btn-glass" onClick={() => setBpm((b) => Math.min(150, b + 6))} aria-label={`Increase tempo, currently ${bpm} BPM`}>+ BPM</button>
            <button
              className="btn-glass"
              aria-label="Clear sequencer pattern"
              onClick={() => setSeq({ KICK: Array(16).fill(0), SNARE: Array(16).fill(0), HIHAT: Array(16).fill(0), PAD: Array(16).fill(0) })}
            >
              <Trash2 size={14} /> Clear
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {(Object.keys(seq) as TrackName[]).map((track) => (
            <div key={track} className="seq-row">
              <span className="seq-label">{track}</span>
              {seq[track].map((on, i) => (
                <button
                  key={i}
                  className={`seq-step ${on ? 'on' : ''} ${playing && step === i ? 'now' : ''}`}
                  onClick={() => toggleCell(track, i)}
                  aria-label={`${track} step ${i + 1}, ${on ? 'on' : 'off'}`}
                  aria-pressed={Boolean(on)}
                />
              ))}
            </div>
          ))}
        </div>
      </section>

      <section className="glass-card toys-card" style={{ justifyContent: 'space-between' }}>
        <div>
          <h2 className="card-title">Matcha Focus Timer</h2>
          <p className="card-sub">Pair 25-minute deep work sprints with Rain + YouTube Lo-Fi</p>
        </div>

        <div style={{ fontSize: 54, fontWeight: 800, color: 'var(--matcha-deep)', letterSpacing: 2 }}>
          {mins}:{secs}
        </div>

        <div className="pill-row">
          <button className="btn-primary" onClick={() => setPomoRunning((r) => !r)} aria-label={pomoRunning ? 'Pause focus timer' : 'Start focus timer'} aria-pressed={pomoRunning}>
            {pomoRunning ? <Pause size={15} /> : <Play size={15} />}
            {pomoRunning ? 'Pause Timer' : 'Start Focus'}
          </button>
          <button
            className="btn-glass"
            aria-label="Reset focus timer to 25 minutes"
            onClick={() => {
              setPomoRunning(false);
              setPomoSec(25 * 60);
            }}
          >
            <RotateCcw size={15} /> Reset 25:00
          </button>
        </div>
      </section>
    </div>
  );
}
