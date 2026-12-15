import { useEffect, useRef, useState } from 'react';
import { Activity, Terminal, Zap } from 'lucide-react';

interface InteractiveWorkbenchProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
}

interface TermLine {
  kind: 'cmd' | 'out';
  text: string;
}

const CLI_RESPONSES: Record<string, string> = {
  help: 'Commands: whoami | doceditor | power-pulse | robocon | anpr | theme | clear',
  whoami:
    'Vedant Gavhane — Software Engineer (R&D) at Sagitec Solutions (2+ yrs C#/.NET/JS) & B.E. ENTC (PICT, 8.5 CGPA).',
  doceditor:
    'DocEditor + OpenXML: Browser-based editing of Word templates, DOCX->HTML AST conversion & custom bookmark resolution.',
  'power-pulse':
    'Power Pulse: Evolved from Arduino/C++ appliance cutoff prototype to ongoing ESP32 + sensors + real-time web platform.',
  robocon:
    'ROBOCON 2023: National robotics competition participant (PICT) grounded in digital electronics & sensor control.',
  anpr: 'Springer LNNS (SmartCom 2024): Real-time Indian license plate localization + OCR (DOI: 10.1007/978-981-97-1323-3_20).'
};

/**
 * Interactive playground keeping visitors engaged:
 * 1) Live Power Pulse ADC / Threshold Cutoff Oscilloscope Simulator
 * 2) Interactive VG // SHELL Engineering Terminal
 */
export function InteractiveWorkbench({ theme, onToggleTheme }: InteractiveWorkbenchProps) {
  const [loadWatts, setLoadWatts] = useState(640);
  const [limitWatts, setLimitWatts] = useState(1500);
  const [tripped, setTripped] = useState(false);

  const [cmdInput, setCmdInput] = useState('');
  const [history, setHistory] = useState<TermLine[]>([
    { kind: 'out', text: 'VG // SHELL v2.1 initialized. Type "help" or click a command chip below.' }
  ]);

  const scopeRef = useRef<HTMLCanvasElement | null>(null);
  const loadRef = useRef(loadWatts);
  const limitRef = useRef(limitWatts);
  const trippedRef = useRef(tripped);
  const themeRef = useRef(theme);
  loadRef.current = loadWatts;
  limitRef.current = limitWatts;
  trippedRef.current = tripped;
  themeRef.current = theme;

  useEffect(() => {
    if (loadWatts > limitWatts && !tripped) {
      setTripped(true);
    }
  }, [loadWatts, limitWatts, tripped]);

  useEffect(() => {
    const canvas = scopeRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let phase = 0;
    let rafId = 0;

    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      const dark = themeRef.current === 'dark';

      ctx.fillStyle = dark ? '#080d15' : '#f1f5f9';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = dark ? 'rgba(148,163,184,0.12)' : 'rgba(15,23,42,0.08)';
      ctx.lineWidth = 1;
      for (let y = 24; y < h; y += 24) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }

      const activeWatts = trippedRef.current ? 0 : loadRef.current;
      const ratio = Math.min(activeWatts / 2400, 1.0);
      const amp = 8 + ratio * (h * 0.38);

      ctx.beginPath();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = trippedRef.current
        ? '#ef4444'
        : activeWatts > limitRef.current * 0.85
          ? '#f59e0b'
          : dark
            ? '#22d3ee'
            : '#0284c7';

      for (let x = 0; x < w; x++) {
        const t = x * 0.045 + phase;
        const harmonic = Math.sin(t * 3.0) * (ratio * 5.0);
        const y = h / 2 + Math.sin(t) * amp + harmonic;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      phase += 0.08;
      rafId = window.requestAnimationFrame(draw);
    };

    draw();
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const injectSurge = () => setLoadWatts(2280);
  const resetRelay = () => {
    setLoadWatts(640);
    setTripped(false);
  };

  const runCommand = (raw: string) => {
    const clean = raw.trim().toLowerCase();
    if (!clean) return;
    if (clean === 'clear') {
      setHistory([]);
      return;
    }
    if (clean === 'theme') {
      onToggleTheme();
      setHistory((prev) => [
        ...prev.slice(-8),
        { kind: 'cmd', text: `$ ${clean}` },
        { kind: 'out', text: `Switched visual substrate to ${theme === 'dark' ? 'Day' : 'Night'} mode.` }
      ]);
      return;
    }
    const output = CLI_RESPONSES[clean] || `Unknown command "${clean}". Type "help" for available commands.`;
    setHistory((prev) => [
      ...prev.slice(-8),
      { kind: 'cmd', text: `$ ${clean}` },
      { kind: 'out', text: output }
    ]);
  };

  const amps = tripped ? '0.00' : (loadWatts / 230).toFixed(2);
  const stateLabel = tripped
    ? 'STATE: FAULT_CUTOFF'
    : loadWatts > limitWatts * 0.85
      ? 'STATE: THRESHOLD_WARN'
      : 'STATE: NORMAL_SAMPLING';

  return (
    <section id="playground" className="scroll-reveal border-y border-slate-900/15 py-16 dark:border-white/15">
      <div className="mb-8">
        <span className="font-mono text-xs font-semibold tracking-widest text-sky-700 dark:text-cyan-400">
          02 / HARDWARE SIMULATOR &amp; CLI SANDBOX
        </span>
        <h2 className="mt-2 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">
          Control Logic Bench &amp; Engineering Shell
        </h2>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-300 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-[#0c121e]">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-mono text-xs font-semibold text-sky-700 dark:text-cyan-400">
              <Activity className="h-4 w-4" />
              POWER PULSE · LIVE THRESHOLD SIMULATOR
            </div>
            <span
              className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold ${
                tripped
                  ? 'border border-rose-500/40 bg-rose-500/15 text-rose-600 dark:text-rose-400'
                  : loadWatts > limitWatts * 0.85
                    ? 'border border-amber-500/40 bg-amber-500/15 text-amber-700 dark:text-amber-300'
                    : 'border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:border-cyan-400/40 dark:bg-cyan-400/10 dark:text-cyan-300'
              }`}
            >
              {stateLabel}
            </span>
          </div>

          <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
            <canvas ref={scopeRef} width={560} height={140} className="h-[140px] w-full" />
          </div>

          <div className="mt-4 grid grid-cols-3 gap-3 font-mono">
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">VOLTAGE</div>
              <div className="mt-0.5 text-lg font-bold">230 V</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">CURRENT</div>
              <div className="mt-0.5 text-lg font-bold">{amps} A</div>
            </div>
            <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
              <div className="text-[10px] text-slate-500 dark:text-slate-400">ACTIVE LOAD</div>
              <div className="mt-0.5 text-lg font-bold text-sky-700 dark:text-cyan-400">
                {tripped ? '0 W (OFF)' : `${loadWatts} W`}
              </div>
            </div>
          </div>

          <div className="mt-4 space-y-3 font-mono text-xs">
            <label className="block">
              <div className="mb-1 flex justify-between">
                <span>APPLIANCE DRAW</span>
                <span>{loadWatts} W</span>
              </div>
              <input
                type="range"
                min={100}
                max={2600}
                step={20}
                value={loadWatts}
                disabled={tripped}
                onChange={(e) => setLoadWatts(Number(e.target.value))}
                className="w-full accent-sky-600 dark:accent-cyan-400"
              />
            </label>
            <label className="block">
              <div className="mb-1 flex justify-between">
                <span>CUTOFF THRESHOLD</span>
                <span>{limitWatts} W</span>
              </div>
              <input
                type="range"
                min={900}
                max={2400}
                step={50}
                value={limitWatts}
                onChange={(e) => setLimitWatts(Number(e.target.value))}
                className="w-full accent-amber-600 dark:accent-amber-400"
              />
            </label>
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={injectSurge}
              data-cursor="SURGE"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 font-mono text-xs font-bold text-slate-950 transition hover:bg-amber-400"
            >
              <Zap className="h-3.5 w-3.5" /> INJECT OVERLOAD SPIKE
            </button>
            {tripped && (
              <button
                type="button"
                onClick={resetRelay}
                data-cursor="RESET"
                className="rounded-full border border-slate-300 px-4 py-2 font-mono text-xs font-semibold dark:border-cyan-400/50 dark:text-cyan-300"
              >
                RESET RELAY
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col rounded-2xl border border-slate-800 bg-slate-950 p-6 font-mono text-xs text-slate-200">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <span className="flex items-center gap-2 font-semibold text-cyan-400">
              <Terminal className="h-4 w-4" />
              VG // INTERACTIVE ENGINEERING CONSOLE
            </span>
            <span className="text-[10px] text-slate-400">BASH · READY</span>
          </div>

          <div className="my-4 min-h-[210px] max-h-[240px] flex-1 space-y-2 overflow-y-auto text-[12px] leading-relaxed">
            {history.map((item, idx) => (
              <div key={idx} className={item.kind === 'cmd' ? 'text-amber-400' : 'text-slate-300'}>
                {item.text}
              </div>
            ))}
          </div>

          <div className="mb-3 flex flex-wrap gap-1.5">
            {['whoami', 'doceditor', 'power-pulse', 'anpr', 'theme'].map((cmd) => (
              <button
                key={cmd}
                type="button"
                onClick={() => runCommand(cmd)}
                className="rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[10.5px] text-cyan-300 transition hover:border-cyan-400"
              >
                {cmd}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              runCommand(cmdInput);
              setCmdInput('');
            }}
            className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900/90 px-3 py-2"
          >
            <span className="text-cyan-400">$</span>
            <input
              value={cmdInput}
              onChange={(e) => setCmdInput(e.target.value)}
              placeholder='Type "help", "power-pulse", "doceditor"...'
              className="min-w-0 flex-1 bg-transparent text-xs text-white outline-none placeholder:text-slate-500"
            />
          </form>
        </div>
      </div>
    </section>
  );
}
