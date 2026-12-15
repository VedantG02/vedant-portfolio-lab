import { useEffect, useState } from 'react';
import { MessageSquare, Mic, Send, Volume2, VolumeX, X } from 'lucide-react';

interface Msg {
  role: 'bot' | 'user';
  text: string;
}

const KB: { keys: string[]; answer: string }[] = [
  {
    keys: ['sagitec', 'doceditor', 'openxml', 'xelence', 'report', 'email', 'c#', '.net'],
    answer:
      'At Sagitec Solutions (June 2024 – Present), Vedant works in R&D on Xelence using C#, .NET, JavaScript, and OpenXML—building browser-based DocEditor workflows, DOCX-to-HTML correspondence, styled XLSX reporting, and structured logging for exports and email sends.'
  },
  {
    keys: ['power pulse', 'esp32', 'iot', 'arduino', 'embedded', 'robocon', 'robotics'],
    answer:
      'Vedant holds a B.E. in ENTC (PICT, 8.5 CGPA), represented PICT at ROBOCON 2023, and built an Arduino/C++ Power Monitor prototype now evolving into Power Pulse (ESP32 + sensors + real-time software platform). He is actively learning Embedded C, MCU buses, and automation.'
  },
  {
    keys: ['anpr', 'springer', 'paper', 'research', 'opencv', 'ocr'],
    answer:
      'Vedant co-authored the ANPR research paper published in Springer LNNS (SmartCom 2024, DOI: 10.1007/978-981-97-1323-3_20) using Python, OpenCV, and OCR.'
  },
  {
    keys: ['resume', 'contact', 'email', 'hire', 'pune'],
    answer:
      'You can download Vedant’s Software or Embedded resume directly on the page, or reach him at vedantgworkplace@gmail.com (Pune, India).'
  }
];

function formatForSpeech(text: string): string {
  return text
    .replace(/DOI:\s*10\.[^\s)]+/gi, 'the Springer publication link')
    .replace(/\bC#\/\.NET\b/gi, 'C sharp and dot net')
    .replace(/\bC#(?=\W|$)/g, 'C sharp')
    .replace(/\bC\+\+(?=\W|$)/g, 'C plus plus')
    .replace(/\.NET\b/gi, 'dot net')
    .replace(/\bOpenXML\b/gi, 'Open X M L')
    .replace(/\bDocEditor\b/gi, 'Doc Editor')
    .replace(/\bESP32\b/gi, 'E S P 32')
    .replace(/\bENTC\b/g, 'Electronics and Telecommunication')
    .replace(/[·→↗✦—]/g, ', ');
}

export function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: 'bot',
      text: 'Hi! Ask me about Vedant’s Sagitec R&D work (DocEditor, OpenXML, Logging), Power Pulse (ESP32), ROBOCON 2023, or his learning roadmap.'
    }
  ]);

  useEffect(() => {
    return () => {
      if ('speechSynthesis' in window) window.speechSynthesis.cancel();
    };
  }, []);

  const speak = (raw: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const voices = window.speechSynthesis.getVoices();
    const preferred =
      voices.find((v) => /natural|neural|google/i.test(v.name) && v.lang.startsWith('en')) ||
      voices.find((v) => v.lang.startsWith('en'));
    const utt = new SpeechSynthesisUtterance(formatForSpeech(raw));
    if (preferred) utt.voice = preferred;
    utt.rate = 0.98;
    window.speechSynthesis.speak(utt);
  };

  const submitQuery = (q: string, fromVoice = false) => {
    const clean = q.trim();
    if (!clean) return;
    const lower = clean.toLowerCase();
    const hit = KB.find((item) => item.keys.some((k) => lower.includes(k)));
    const answer = hit
      ? hit.answer
      : 'I only answer from Vedant’s verified profile so nothing is exaggerated. Try asking about DocEditor, Power Pulse (ESP32), ROBOCON 2023, Springer ANPR, or resumes.';

    setMessages((prev) => [...prev, { role: 'user', text: clean }, { role: 'bot', text: answer }]);
    if (voiceOn || fromVoice) speak(answer);
  };

  const handleMic = () => {
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec || typeof SpeechRec !== 'function') return;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rec = new (SpeechRec as any)();
    rec.lang = 'en-US';
    rec.onstart = () => setListening(true);
    rec.onend = () => setListening(false);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    rec.onresult = (e: any) => {
      const text = e?.results?.[0]?.[0]?.transcript;
      if (text) submitQuery(text, true);
    };
    rec.start();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        data-cursor="ASK"
        className="fixed right-4 top-20 z-40 inline-flex items-center gap-2 rounded-full border border-sky-500/60 bg-slate-900 px-4 py-2.5 text-xs font-semibold text-white shadow-xl hover:bg-sky-600 dark:border-cyan-400/60 dark:bg-[#0e1522] dark:text-cyan-300 dark:hover:bg-cyan-400 dark:hover:text-slate-950 sm:bottom-4 sm:right-5 sm:top-auto sm:py-3 sm:text-sm"
      >
        <MessageSquare className="h-4 w-4" />
        <span>Ask VG Assistant</span>
      </button>

      {open && (
        <section
          aria-label="VG Portfolio Assistant"
          className="fixed bottom-20 right-5 z-50 flex max-h-[540px] w-[min(390px,calc(100vw-24px))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-[#0d1420]"
        >
          <header className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <div>
              <strong className="block font-display text-sm">VG Portfolio Assistant</strong>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">Chat or voice · Grounded profile</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const next = !voiceOn;
                  setVoiceOn(next);
                  if (!next && 'speechSynthesis' in window) window.speechSynthesis.cancel();
                }}
                aria-label="Toggle voice output"
                className={`rounded-full border px-2.5 py-1 font-mono text-[11px] ${
                  voiceOn
                    ? 'border-sky-500 bg-sky-500 text-white dark:border-cyan-400 dark:bg-cyan-400 dark:text-slate-950'
                    : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                }`}
              >
                {voiceOn ? <Volume2 className="inline h-3.5 w-3.5" /> : <VolumeX className="inline h-3.5 w-3.5" />}
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close assistant"
                className="rounded-full border border-slate-300 p-1.5 dark:border-slate-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          </header>

          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 p-4 dark:bg-[#070b12]">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`max-w-[90%] rounded-xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  m.role === 'user'
                    ? 'ml-auto bg-sky-600 text-white dark:bg-cyan-400 dark:text-slate-950'
                    : 'border border-slate-200 bg-white text-slate-800 dark:border-slate-800 dark:bg-[#111a29] dark:text-slate-200'
                }`}
              >
                {m.text}
              </div>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              submitQuery(input);
              setInput('');
            }}
            className="flex items-center gap-2 border-t border-slate-200 p-3 dark:border-slate-800"
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about DocEditor, Power Pulse..."
              className="min-w-0 flex-1 rounded-full border border-slate-300 bg-white px-3.5 py-1.5 text-xs dark:border-slate-700 dark:bg-[#070b12]"
            />
            <button
              type="button"
              onClick={handleMic}
              aria-label="Speak question"
              className={`rounded-full border p-2 ${
                listening
                  ? 'border-rose-500 bg-rose-600 text-white'
                  : 'border-slate-300 text-slate-600 dark:border-slate-700 dark:text-slate-300'
              }`}
            >
              <Mic className="h-3.5 w-3.5" />
            </button>
            <button
              type="submit"
              aria-label="Send message"
              className="rounded-full bg-sky-600 p-2 text-white dark:bg-cyan-400 dark:text-slate-950"
            >
              <Send className="h-3.5 w-3.5" />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
