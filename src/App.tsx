import { useEffect, useState } from 'react';
import { Download, Layers, X } from 'lucide-react';
import { LEARNING_TRACKS, PROJECTS, type ProjectItem } from './data/portfolio';
import { MetaverseWorld } from './components/MetaverseWorld';
import { InteractiveWorkbench } from './components/InteractiveWorkbench';
import { ShaderProjectPortal } from './components/ShaderProjectPortal';
import { PreloaderCurtain } from './components/PreloaderCurtain';
import { GalleryModal } from './components/GalleryModal';
import { AssistantWidget } from './components/AssistantWidget';

const RECOGNITION_LEDGER = [
  { year: '2024—NOW', title: 'Sagitec Solutions (R&D)', role: 'Software Engineer · Xelence / DocEditor / Reporting' },
  { year: '2024', title: 'Springer LNNS · SmartCom', role: 'Published Co-Author · ANPR Computer Vision Paper' },
  { year: '2024', title: 'PICT, Pune · B.E. ENTC', role: '8.5 CGPA · Electronics & Telecommunication' },
  { year: '2023', title: 'National ROBOCON', role: 'Robotics Competitor · Hardware & Control Logic' }
];

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [galleryProject, setGalleryProject] = useState<ProjectItem | null>(null);
  const [showSimulator, setShowSimulator] = useState(false);
  const [showLedger, setShowLedger] = useState(false);
  const [hoveredProject, setHoveredProject] = useState<ProjectItem>(PROJECTS[0]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSimulator(false);
        setShowLedger(false);
      }
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, []);

  return (
    <div className="min-h-screen bg-[#060a12] text-slate-900 dark:text-[#eef3f8]">
      <PreloaderCurtain />

      <MetaverseWorld
        theme={theme}
        projects={PROJECTS}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
        onOpenProject={(p) => setGalleryProject(p)}
        onOpenSimulator={() => setShowSimulator(true)}
        onOpenAboutLedger={() => setShowLedger(true)}
      />

      {/* Power Pulse Simulator + VG // SHELL Overlay Modal */}
      {showSimulator && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Power Pulse Simulator and Engineering Console"
          onClick={() => setShowSimulator(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-5xl overflow-y-auto rounded-2xl border border-slate-300 bg-[#f5f7fa] p-6 shadow-2xl dark:border-slate-700 dark:bg-[#070a10]"
          >
            <div className="mb-2 flex justify-end">
              <button
                type="button"
                onClick={() => setShowSimulator(false)}
                aria-label="Close simulator"
                className="rounded-full border border-slate-300 p-2 dark:border-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <InteractiveWorkbench
              theme={theme}
              onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            />
          </div>
        </div>
      )}

      {/* Classic Editorial Ledger Drawer (Kenta-style instant recruiter scan) */}
      {showLedger && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Classic Engineering Portfolio Ledger"
          onClick={() => setShowLedger(false)}
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/70 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-4xl overflow-y-auto border-l border-slate-300 bg-[#f5f7fa] p-6 shadow-2xl dark:border-slate-800 dark:bg-[#080c14] sm:p-10"
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-6 dark:border-slate-800">
              <div>
                <span className="font-mono text-xs font-semibold tracking-widest text-sky-700 dark:text-cyan-400">
                  CLASSIC VIEW // VEDANT GAVHANE
                </span>
                <h2 className="mt-2 font-display text-3xl font-extrabold">
                  Engineering Ledger, Projects &amp; Resumes
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowLedger(false)}
                aria-label="Close ledger"
                className="rounded-full border border-slate-300 p-2 dark:border-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Selected Projects + Live RGB Shader Portal */}
            <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_1fr]">
              <div className="divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {PROJECTS.map((p) => (
                  <div
                    key={p.id}
                    onMouseEnter={() => setHoveredProject(p)}
                    className="flex items-center justify-between gap-4 py-3.5"
                  >
                    <div>
                      <span className="font-mono text-[10.5px] text-amber-600 dark:text-amber-400">
                        {p.num} · {p.eyebrow}
                      </span>
                      <h3 className="font-display text-base font-bold">{p.title}</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setGalleryProject(p)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-slate-300 px-3 py-1 font-mono text-[11px] font-semibold dark:border-cyan-400/40 dark:text-cyan-300"
                    >
                      <Layers className="h-3 w-3" /> {p.gallery.length}
                    </button>
                  </div>
                ))}
              </div>
              <ShaderProjectPortal
                project={hoveredProject}
                theme={theme}
                onInspect={() => setGalleryProject(hoveredProject)}
              />
            </div>

            {/* Credentials */}
            <div className="mt-10">
              <h3 className="font-mono text-xs font-semibold tracking-widest text-slate-500">
                CREDENTIALS &amp; TIMELINE
              </h3>
              <div className="mt-3 divide-y divide-slate-200 border-y border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                {RECOGNITION_LEDGER.map((r) => (
                  <div key={r.title} className="grid gap-1 py-3 sm:grid-cols-[110px_1fr_1.3fr]">
                    <span className="font-mono text-xs text-amber-600 dark:text-amber-400">{r.year}</span>
                    <strong className="font-display text-sm">{r.title}</strong>
                    <span className="text-xs text-slate-600 dark:text-slate-300">{r.role}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Learning Lab */}
            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              {LEARNING_TRACKS.map((t) => (
                <div key={t.title} className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0e1522]">
                  <span className="font-mono text-[10px] font-semibold text-amber-600 dark:text-amber-400">{t.status}</span>
                  <h4 className="mt-1 font-display text-sm font-bold">{t.title}</h4>
                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">{t.detail}</p>
                </div>
              ))}
            </div>

            {/* Resumes & Contact */}
            <div className="mt-10 grid gap-3 sm:grid-cols-2">
              <a
                href="./resumes/Vedant-Gavhane-Software.pdf"
                download
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0e1522]"
              >
                <div>
                  <strong className="block text-sm">Software R&amp;D Resume</strong>
                  <span className="font-mono text-[11px] text-slate-500">C# / .NET · DocEditor · OpenXML</span>
                </div>
                <Download className="h-4 w-4 text-sky-700 dark:text-cyan-400" />
              </a>
              <a
                href="./resumes/Vedant-Gavhane-Embedded.pdf"
                download
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#0e1522]"
              >
                <div>
                  <strong className="block text-sm">Embedded Systems Resume</strong>
                  <span className="font-mono text-[11px] text-slate-500">ENTC · Power Pulse · ROBOCON '23</span>
                </div>
                <Download className="h-4 w-4 text-sky-700 dark:text-cyan-400" />
              </a>
            </div>
          </div>
        </div>
      )}

      <GalleryModal project={galleryProject} onClose={() => setGalleryProject(null)} />
      <AssistantWidget />
    </div>
  );
}
