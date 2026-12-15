import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import type { ProjectItem } from '../data/portfolio';

interface GalleryModalProps {
  project: ProjectItem | null;
  onClose: () => void;
}

export function GalleryModal({ project, onClose }: GalleryModalProps) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    setIndex(0);
  }, [project]);

  useEffect(() => {
    if (!project) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowRight') setIndex((i) => (i + 1) % project.gallery.length);
      if (e.key === 'ArrowLeft') setIndex((i) => (i - 1 + project.gallery.length) % project.gallery.length);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [project, onClose]);

  if (!project) return null;
  const slide = project.gallery[index];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${project.title} gallery`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4 backdrop-blur-sm"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0d1420]"
      >
        <div className="flex items-start justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <span className="font-mono text-[11px] font-semibold uppercase tracking-widest text-sky-600 dark:text-cyan-400">
              {project.eyebrow}
            </span>
            <h3 className="mt-1 font-display text-xl font-bold">{project.title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close gallery"
            className="rounded-full border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-[#070b12]">
            {slide.image ? (
              <img
                src={slide.image}
                alt={slide.title}
                className="max-h-[380px] w-full object-contain"
              />
            ) : (
              <div className="grid gap-3 p-6 sm:grid-cols-2">
                {(slide.steps || []).map((step, i) => (
                  <div
                    key={step}
                    className="rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs font-semibold text-slate-800 dark:border-slate-800 dark:bg-[#111a29] dark:text-cyan-300"
                  >
                    <span className="mr-2 text-amber-600 dark:text-amber-400">0{i + 1}</span>
                    {step}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <span
              className={`rounded-full px-3 py-1 font-mono text-[11px] font-semibold ${
                slide.tone === 'future'
                  ? 'border border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300'
                  : 'border border-sky-500/40 bg-sky-500/10 text-sky-700 dark:border-cyan-400/40 dark:bg-cyan-400/10 dark:text-cyan-300'
              }`}
            >
              {slide.badge}
            </span>
            {project.gallery.length > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIndex((i) => (i - 1 + project.gallery.length) % project.gallery.length)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold dark:border-slate-700"
                >
                  <ChevronLeft className="h-3.5 w-3.5" /> Prev
                </button>
                <span className="font-mono text-xs text-slate-500">
                  {index + 1} / {project.gallery.length}
                </span>
                <button
                  type="button"
                  onClick={() => setIndex((i) => (i + 1) % project.gallery.length)}
                  className="inline-flex items-center gap-1 rounded-full border border-slate-300 px-3 py-1 text-xs font-semibold dark:border-slate-700"
                >
                  Next <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <h4 className="mt-3 font-display text-lg font-bold">{slide.title}</h4>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{slide.caption}</p>
        </div>
      </div>
    </div>
  );
}
