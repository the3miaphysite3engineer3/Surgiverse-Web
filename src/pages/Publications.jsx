import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import MarketingNavbar from '../components/MarketingNavbar';
import MarketingFooter from '../components/MarketingFooter';
import MyringotomyTrends from './MyringotomyTrends';
import pdfWorkerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import './ThesisStyles.css';

const THESIS_URL = '/thesis.pdf';
const THESIS_DOWNLOAD_NAME = 'SurgiVerse-Thesis-2026.pdf';

// Lazy-load pdf.js and the document when the publications page opens.
let pdfjsLibPromise = null;
const loadPdfjs = () => {
  if (!pdfjsLibPromise) {
    pdfjsLibPromise = import('pdfjs-dist/legacy/build/pdf.mjs').then((lib) => {
      lib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;
      return lib;
    });
  }
  return pdfjsLibPromise;
};

let thesisDocPromise = null;
const loadThesisDoc = async () => {
  const pdfjsLib = await loadPdfjs();
  if (!thesisDocPromise) {
    thesisDocPromise = pdfjsLib.getDocument({ url: THESIS_URL }).promise;
  }
  return thesisDocPromise;
};

const ZOOM_STEPS = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 3];
const MAX_CANVAS_WIDTH = 2400; // bounds canvas backing-store size at high zoom

/* --- Toolbar icons (inline, stroke-based) --- */
const ToolbarIcon = ({ children }) => (
  <svg
    viewBox="0 0 24 24"
    width="20"
    height="20"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    {children}
  </svg>
);

const IconToc = () => (
  <ToolbarIcon>
    <path d="M4 6h16M4 12h16M4 18h16" />
  </ToolbarIcon>
);
const IconChevronLeft = () => (
  <ToolbarIcon>
    <path d="m15 18-6-6 6-6" />
  </ToolbarIcon>
);
const IconChevronRight = () => (
  <ToolbarIcon>
    <path d="m9 18 6-6-6-6" />
  </ToolbarIcon>
);
const IconMinus = () => (
  <ToolbarIcon>
    <path d="M5 12h14" />
  </ToolbarIcon>
);
const IconPlus = () => (
  <ToolbarIcon>
    <path d="M12 5v14M5 12h14" />
  </ToolbarIcon>
);
const IconSearch = () => (
  <ToolbarIcon>
    <circle cx="11" cy="11" r="7" />
    <path d="m21 21-4.3-4.3" />
  </ToolbarIcon>
);
const IconDownload = () => (
  <ToolbarIcon>
    <path d="M12 3v12m0 0 4-4m-4 4-4-4" />
    <path d="M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
  </ToolbarIcon>
);
const IconOpen = () => (
  <ToolbarIcon>
    <path d="M14 4h6v6" />
    <path d="M20 4 11 13" />
    <path d="M18 13v6a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h6" />
  </ToolbarIcon>
);
const IconExpand = () => (
  <ToolbarIcon>
    <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
  </ToolbarIcon>
);
const IconCompress = () => (
  <ToolbarIcon>
    <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
  </ToolbarIcon>
);

const VIDEOS = [
  {
    id: 'QK7JVafR6Gw',
    hidden: true,
    title: 'Inside SurgiVerse: Immersive VR Escharotomy & Carpal Tunnel Release Simulation',
    desc: 'Watch scripted instrument movements demonstrate chest, lower limb and upper limb escharotomy, followed by a layer-by-layer view of carpal tunnel release. This educational preview of the upcoming module does not replace supervised clinical training.',
  },
  {
    id: 'x4yzeGaKSkY',
    title: 'Patient-Specific VR Simulation for Myringotomy',
    duration: '2:26',
    desc: 'A complete VR myringotomy and grommet insertion walkthrough: patient-specific 3D ear anatomy reconstructed from clinical CT and endoscopic data, step-by-step incision and tube placement, with surgical-video kinematics integration planned as future work.',
  },
  {
    id: 'm84lAPQ_Prw',
    title: 'Interactive 3D Ear Canal & Tympanic Membrane Navigation on Meta Quest',
    duration: '1:42',
    desc: 'Free exploration of the external auditory canal and tympanic membrane in full 3D on Meta Quest — real CT-segmented anatomy for pre-procedural orientation before stepping into the myringotomy simulation.',
  },
];

function VideoCard({ video }) {
  const [playing, setPlaying] = useState(false);
  return (
    <article className="video-card">
      <div className="video-frame">
        {playing ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`}
            title={video.title}
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
          />
        ) : (
          <button
            type="button"
            className="video-facade"
            onClick={() => setPlaying(true)}
            aria-label={`Play video: ${video.title}`}
          >
            <img
              src={`https://i.ytimg.com/vi/${video.id}/maxresdefault.jpg`}
              alt=""
              loading="lazy"
            />
            <span className="video-play" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="28" height="28" fill="#fff" aria-hidden="true">
                <path d="M8 5v14l11-7z" />
              </svg>
            </span>
            {video.duration && <span className="video-duration">{video.duration}</span>}
          </button>
        )}
      </div>
      <h3>{video.title}</h3>
      <p>{video.desc}</p>
      <a
        className="video-youtube-link"
        href={`https://www.youtube.com/watch?v=${video.id}`}
        target="_blank"
        rel="noopener noreferrer"
      >
        Watch on YouTube →
      </a>
    </article>
  );
}

// Key results of the SurgiVideoRAG working draft. Bars are tagged by the
// method that produced them: 'heads' = lightweight classifiers trained
// directly on frozen video encoders, 'reviewer' = the AI LLM reviewer,
// 'baseline' = no AI.
const RESULT_GROUPS = [
  {
    method: 'heads',
    badges: [['heads', 'Supervised heads']],
    title: 'Phase retrieval — Cholec80 top-1',
    note: 'raw cosine vs ridge adaptation',
    bars: [
      { label: 'DINOv3-L raw', value: 62.4 },
      { label: 'DINOv3-L ridge', value: 81.7, tone: 'best' },
      { label: 'VideoPrism-L ridge', value: 71.0 },
      { label: 'SurgMotion-L ridge', value: 63.1 },
    ],
  },
  {
    id: 'cholec80-reviewer-ablation',
    method: 'reviewer',
    badges: [['reviewer', 'LLM reviewer']],
    title: 'Cholec80 reviewer ablation — 385 queries',
    note: 'Three repeats per reviewer condition across 40 held-out operations',
    explanation: <Cholec80AblationExplanation />,
    bars: [
      { label: 'Pictures + labels', value: 75.0 },
      { label: 'Pictures only', value: 46.5 },
      { label: 'Query frame only', value: 48.8 },
      { label: 'Reference labels only', value: 76.2 },
      { label: 'Scrambled labels', value: 40.35, precision: 2 },
      { label: 'Top-1 retrieval (ridge)', value: 79.7, tone: 'heads' },
      { label: 'No-AI label vote', value: 80.0, tone: 'baseline' },
    ],
  },
  {
    method: 'heads',
    badges: [['heads', 'Supervised heads']],
    title: 'Question answering — Cholec80-VQA',
    note: 'Exact match on 9,096 questions from eight validation videos',
    bars: [
      { label: 'Question only', value: 83.36, precision: 2, tone: 'baseline' },
      { label: 'DINOv3-L ridge', value: 89.39, precision: 2, tone: 'best' },
      { label: 'VideoPrism-L ridge', value: 85.62, precision: 2 },
      { label: 'SurgMotion-L ridge', value: 87.46, precision: 2 },
    ],
  },
  {
    method: 'heads',
    badges: [['heads', 'Supervised heads']],
    title: 'Phase retrieval — M2CAI16 top-1',
    note: 'Raw cosine and ridge reranking on the same five video folds',
    bars: [
      { label: 'DINOv3-L cosine', value: 59.8, tone: 'baseline' },
      { label: 'DINOv3-L ridge', value: 79.3 },
      { label: 'VideoPrism-L cosine', value: 68.5, tone: 'baseline' },
      { label: 'VideoPrism-L ridge', value: 78.3 },
      { label: 'SurgMotion-L cosine', value: 73.9, tone: 'baseline' },
      { label: 'SurgMotion-L ridge', value: 83.7, tone: 'best' },
    ],
  },
  {
    method: 'heads',
    badges: [['heads', 'Supervised heads'], ['reviewer', 'LLM reviewer']],
    title: 'Phase QA — M2CAI16 (92 questions)',
    note: 'majority class: 38.0%',
    bars: [
      { label: 'DINOv3-L heads', value: 90.2 },
      { label: 'DINOv3-L review', value: 60.9 },
      { label: 'VideoPrism-L heads', value: 82.6 },
      { label: 'VideoPrism-L review', value: 70.7 },
      { label: 'SurgMotion-L heads', value: 88.0 },
      { label: 'SurgMotion-L review', value: 75.0 },
      { label: 'Combined heads', value: 92.4, tone: 'best' },
    ],
  },
  {
    method: 'heads',
    badges: [['heads', 'Supervised heads']],
    title: 'Surgical VQA — SSG-QA (CholecT45)',
    note: 'Exact match on 7,252 development questions',
    bars: [
      { label: 'DINOv3-L base', value: 64.69, precision: 2 },
      { label: 'VideoPrism-L base', value: 61.87, precision: 2 },
      { label: 'SurgMotion-L base', value: 60.20, precision: 2 },
      { label: 'DINOv3-L oracle boxes', value: 69.75, precision: 2 },
      { label: 'VideoPrism-L base + shared grounding', value: 67.57, precision: 2 },
      { label: 'SurgMotion-L base + shared grounding', value: 66.64, precision: 2 },
    ],
  },
  {
    method: 'reviewer',
    badges: [['reviewer', 'LLM agent']],
    title: 'Exploratory SSG-QA agent runs',
    note: 'Strict exact match, separate 100-question sample — not comparable to the heads exact-match result (64.69%)',
    bars: [
      { label: 'LLM direct (100 Q)', value: 30.0 },
      { label: 'LLM pipeline (100 Q)', value: 51.0 },
    ],
  },
];

function Cholec80AblationExplanation() {
  return (
    <section className="result-explainer" aria-labelledby="cholec80-ablation-explanation">
      <h4 id="cholec80-ablation-explanation" className="result-explainer-title">
        What the Cholec80 reviewer ablation showed
      </h4>
      <p className="result-explainer-body">
        For each picture from the current operation, we retrieved five examples from
        earlier operations. Each retrieved example had a picture and a surgical-step
        label. We kept those five examples fixed across tests, and the AI always saw
        the picture from the current operation. Depending on the test, it also saw
        the retrieved pictures, the retrieved labels, both, or neither. In one test,
        we showed the retrieved pictures with shuffled labels.
      </p>
      <ul className="result-explainer-body result-explainer-list">
        <li>
          <strong>Wrong labels hurt.</strong> The reviewer scored 40.35% with scrambled
          labels and 48.8% with just the picture of the current operation.
        </li>
        <li>
          <strong>Extra pictures made no clear difference when the labels were available.</strong>{' '}
          The reviewer scored 75.0% with the example pictures and labels, and 76.2%
          with the example labels and the picture of the current operation.
        </li>
        <li>
          <strong>A simple vote beat the reviewer.</strong> Choosing the most common
          label from the five matches scored 80.0%, close to the 79.7% from using
          the first match's label.
        </li>
      </ul>
      <details className="result-explainer-details">
        <summary>Cholec80 reviewer ablation methods and paired differences</summary>
        <p className="result-explainer-body">
          Each difference compares accuracy on the same 385 queries. We resampled the
          40 held-out operations with replacement over 20,000 bootstrap draws. The
          differences and paired 95% confidence intervals are in percentage points.
          An interval that includes zero allows for no difference. The highest and
          lowest scrambled-label accuracies across three repeats were 2.08 points apart.
        </p>
        <ul className="result-explainer-body result-explainer-list">
          <li>Scrambled labels vs. top-1 retrieval: −39.39 (−44.56 to −34.19)</li>
          <li>Scrambled labels vs. query frame only: −8.48 (−13.68 to −3.20)</li>
          <li>Scrambled labels vs. pictures and labels: −34.63 (−39.37 to −29.60)</li>
          <li>Pictures and labels vs. reference labels only: −1.21 (−3.87 to +1.36)</li>
          <li>Five-label vote vs. top-1 retrieval: +0.26 (0.00 to +0.81)</li>
          <li>Five-label vote vs. pictures and labels: +5.02 (+2.60 to +7.41)</li>
          <li>Five-label vote vs. reference labels only: +3.81 (+1.44 to +6.41)</li>
        </ul>
        <p className="result-explainer-body">
          The sample went from 400 to 385 queries after excluding cases with missing
          stills. Sampled and scored counts by phase were 20/19 for preparation,
          156/149 for Calot triangle dissection, 27/27 for clipping and cutting,
          141/134 for gallbladder dissection, 17/17 for packaging, 30/30 for cleaning
          and coagulation, and 9/9 for retraction.
        </p>
      </details>
    </section>
  );
}

function ThesisPage({ pdf, pageNumber, renderWidth, onVisible, scrollRootRef }) {
  const wrapRef = useRef(null);
  const canvasRef = useRef(null);
  const taskRef = useRef(null);
  const releaseTimerRef = useRef(0);
  const lastRenderRef = useRef(null);
  const [inBand, setInBand] = useState(false);
  const [rendered, setRendered] = useState(false);

  // Render pages near the viewport; release pages that scroll far away so a
  // 167-page document does not accumulate hundreds of canvas buffers.
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          window.clearTimeout(releaseTimerRef.current);
          setInBand(true);
          if (entry.intersectionRatio >= 0.35) onVisible(pageNumber);
        } else {
          setInBand(false);
          window.clearTimeout(releaseTimerRef.current);
          releaseTimerRef.current = window.setTimeout(() => {
            const canvas = canvasRef.current;
            if (canvas && canvas.width > 0) {
              canvas.width = 0;
              canvas.height = 0;
            }
            lastRenderRef.current = null;
            setRendered(false);
          }, 2000);
        }
      });
    }, { root: scrollRootRef?.current ?? null, rootMargin: '900px 0px' });
    observer.observe(el);
    return () => {
      observer.disconnect();
      window.clearTimeout(releaseTimerRef.current);
      taskRef.current?.cancel();
    };
  }, [pageNumber, onVisible, scrollRootRef]);

  useEffect(() => {
    if (!inBand || !pdf || renderWidth < 80) return undefined;
    if (rendered && lastRenderRef.current?.page === pageNumber && lastRenderRef.current?.width === renderWidth) {
      return undefined;
    }
    let cancelled = false;
    const render = async () => {
      try {
        // Ensure a previous render on this canvas (if any) has fully settled.
        const pending = taskRef.current;
        if (pending) {
          await pending.promise.catch(() => {});
          taskRef.current = null;
        }
        const page = await pdf.getPage(pageNumber);
        if (cancelled) return;
        const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
        const baseViewport = page.getViewport({ scale: 1 });
        const targetWidth = Math.min(renderWidth * dpr, MAX_CANVAS_WIDTH);
        const viewport = page.getViewport({ scale: targetWidth / baseViewport.width });
        const canvas = canvasRef.current;
        if (cancelled || !canvas) return;
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        const renderTask = page.render({
          canvasContext: canvas.getContext('2d', { alpha: false }),
          viewport,
          background: '#ffffff',
        });
        taskRef.current = renderTask;
        await renderTask.promise;
        if (cancelled) return;
        taskRef.current = null;
        lastRenderRef.current = { page: pageNumber, width: renderWidth };
        setRendered(true);
      } catch (err) {
        if (!cancelled && err?.name !== 'RenderingCancelledException') {
          console.error(`Failed to render thesis page ${pageNumber}:`, err);
        }
      }
    };
    render();
    return () => {
      cancelled = true;
      taskRef.current?.cancel();
    };
  }, [inBand, pdf, pageNumber, renderWidth, rendered]);

  return (
    <div className="thesis-page" ref={wrapRef} data-page={pageNumber}>
      <div className="thesis-page-surface">
        {!rendered && (
          <div className="thesis-page-skeleton" aria-hidden="true">
            <span>{pageNumber}</span>
          </div>
        )}
        <canvas
          ref={canvasRef}
          className={rendered ? 'thesis-page-canvas visible' : 'thesis-page-canvas'}
          aria-label={`SurgiVerse thesis, page ${pageNumber}`}
        />
      </div>
    </div>
  );
}

function ThesisViewer() {
  const [pdf, setPdf] = useState(null);
  const [numPages, setNumPages] = useState(0);
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageInput, setPageInput] = useState('1');
  const [baseWidth, setBaseWidth] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [outline, setOutline] = useState(null); // null = not loaded yet
  const [tocOpen, setTocOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchStatus, setSearchStatus] = useState(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const scrollRef = useRef(null);
  const shellRef = useRef(null);
  const pageTextCache = useRef(new Map());
  const searchAbortRef = useRef(false);

  useEffect(() => {
    let active = true;
    setError(null);
    loadThesisDoc()
      .then((doc) => {
        if (active) {
          setPdf(doc);
          setNumPages(doc.numPages);
        }
      })
      .catch((err) => {
        thesisDocPromise = null; // allow retry
        if (active) {
          console.error('Failed to load thesis PDF:', err);
          setError(err);
        }
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  // Track the scroll viewport width (drives the page render size).
  // Re-run when `pdf` flips: the scroll container mounts only once the
  // document is ready (loading/error states replace it before that).
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return undefined;
    if (typeof ResizeObserver === 'undefined') {
      setBaseWidth(el.clientWidth);
      return undefined;
    }
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setBaseWidth(Math.floor(el.clientWidth)));
    });
    observer.observe(el);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [pdf]);

  // Document outline (PDF bookmarks) for the table of contents sidebar.
  useEffect(() => {
    if (!pdf) return undefined;
    let active = true;
    (async () => {
      try {
        const raw = await pdf.getOutline();
        if (!active) return;
        if (!raw || raw.length === 0) {
          setOutline([]);
          return;
        }
        const flat = [];
        const walk = async (items, depth) => {
          for (const item of items) {
            let page = null;
            try {
              let dest = item.dest;
              if (typeof dest === 'string') dest = await pdf.getDestination(dest);
              if (Array.isArray(dest) && dest[0]) {
                page = (await pdf.getPageIndex(dest[0])) + 1;
              }
            } catch {
              // Unresolvable destination — keep the entry without a page jump.
            }
            flat.push({ title: item.title, page, depth });
            if (item.items?.length) await walk(item.items, depth + 1);
          }
        };
        await walk(raw, 0);
        if (active) setOutline(flat);
      } catch (err) {
        if (active) {
          console.warn('Failed to read PDF outline:', err);
          setOutline([]);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [pdf]);

  // Fullscreen state follows the browser (Esc, F11, etc.).
  useEffect(() => {
    const onChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, []);

  useEffect(() => {
    setPageInput(String(currentPage));
  }, [currentPage]);

  useEffect(() => {
    searchAbortRef.current = true;
    return () => {
      searchAbortRef.current = true;
    };
  }, []);

  const handleVisible = useCallback((n) => setCurrentPage(n), []);

  const goToPage = useCallback((n, smooth = true) => {
    const target = Math.min(Math.max(1, Math.round(n)), numPages || 1);
    const el = scrollRef.current?.querySelector(`[data-page="${target}"]`);
    if (el) el.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto', block: 'start' });
    setCurrentPage(target);
  }, [numPages]);

  const stepZoom = (direction) => {
    setZoom((current) => {
      if (direction > 0) {
        const next = ZOOM_STEPS.find((step) => step > current + 0.01);
        return next ?? current;
      }
      const prev = [...ZOOM_STEPS].reverse().find((step) => step < current - 0.01);
      return prev ?? current;
    });
  };

  const toggleFullscreen = async () => {
    const el = shellRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      // Fullscreen unavailable (e.g. iOS Safari) — ignore.
    }
  };

  const commitPageInput = () => {
    const parsed = parseInt(pageInput, 10);
    if (Number.isFinite(parsed)) {
      goToPage(parsed, false);
    } else {
      setPageInput(String(currentPage));
    }
  };

  const runSearch = async () => {
    const query = searchQuery.trim().toLowerCase();
    if (!query || !pdf) return;
    searchAbortRef.current = false;
    setSearchStatus('Searching…');
    try {
      for (let n = 1; n <= numPages; n += 1) {
        if (searchAbortRef.current) return;
        let text = pageTextCache.current.get(n);
        if (text === undefined) {
          const page = await pdf.getPage(n);
          const content = await page.getTextContent();
          text = content.items.map((item) => item.str).join(' ').toLowerCase();
          pageTextCache.current.set(n, text);
        }
        if (text.includes(query)) {
          goToPage(n, false);
          setSearchStatus(`Found on page ${n}`);
          return;
        }
        if (n % 20 === 0) setSearchStatus(`Searching… page ${n} of ${numPages}`);
      }
      setSearchStatus('No matches found');
    } catch (err) {
      console.error('Thesis search failed:', err);
      setSearchStatus('Search failed');
    }
  };

  const renderWidth = baseWidth > 0 ? Math.floor(baseWidth * zoom) : 0;
  const pages = useMemo(
    () => Array.from({ length: numPages }, (_, i) => i + 1),
    [numPages]
  );
  const hasToc = Boolean(outline && outline.length > 0);

  const toolbarButton = (label, icon, onClick, { disabled = false } = {}) => (
    <button
      type="button"
      className="pdf-btn"
      title={label}
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
    >
      {icon}
    </button>
  );

  return (
    <div className="pdf-shell" ref={shellRef} data-fullscreen={isFullscreen ? 'true' : undefined}>
      {/* Toolbar */}
      <div className="pdf-toolbar">
        {hasToc &&
          toolbarButton('Table of contents', <IconToc />, () => setTocOpen((v) => !v), {
            disabled: !pdf,
          })}
        {hasToc && <span className="pdf-toolbar-divider" />}

        <div className="pdf-nav-group">
          {toolbarButton('Previous page', <IconChevronLeft />, () => goToPage(currentPage - 1), {
            disabled: !pdf || currentPage <= 1,
          })}
          <input
            className="pdf-page-input"
            value={pageInput}
            onChange={(e) => setPageInput(e.target.value.replace(/[^0-9]/g, ''))}
            onBlur={commitPageInput}
            onKeyDown={(e) => {
              if (e.key === 'Enter') e.currentTarget.blur();
            }}
            disabled={!pdf}
            inputMode="numeric"
            aria-label="Current page"
          />
          <span className="pdf-page-total">of {numPages || '…'}</span>
          {toolbarButton('Next page', <IconChevronRight />, () => goToPage(currentPage + 1), {
            disabled: !pdf || currentPage >= numPages,
          })}
        </div>

        <span className="pdf-toolbar-divider" />

        <div className="pdf-nav-group">
          {toolbarButton('Zoom out', <IconMinus />, () => stepZoom(-1), { disabled: !pdf })}
          <button
            type="button"
            className="pdf-zoom-label"
            title="Reset zoom to fit width"
            onClick={() => setZoom(1)}
            disabled={!pdf}
          >
            {Math.round(zoom * 100)}%
          </button>
          {toolbarButton('Zoom in', <IconPlus />, () => stepZoom(1), { disabled: !pdf })}
        </div>

        <span className="pdf-toolbar-spacer" />

        <div className="pdf-nav-group">
          {toolbarButton('Search document', <IconSearch />, () => {
            setSearchOpen((v) => !v);
            setSearchStatus(null);
          }, { disabled: !pdf })}
          <a
            className="pdf-btn"
            title="Open PDF in a new tab"
            aria-label="Open PDF in a new tab"
            href={`${THESIS_URL}#page=${currentPage}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <IconOpen />
          </a>
          <a
            className="pdf-btn"
            title="Download PDF"
            aria-label="Download PDF"
            href={THESIS_URL}
            download={THESIS_DOWNLOAD_NAME}
          >
            <IconDownload />
          </a>
          {toolbarButton(
            isFullscreen ? 'Exit fullscreen' : 'Fullscreen',
            isFullscreen ? <IconCompress /> : <IconExpand />,
            toggleFullscreen,
          )}
        </div>
      </div>

      {/* Search panel */}
      {searchOpen && pdf && (
        <div className="pdf-search-pop">
          <input
            autoFocus
            className="pdf-search-input"
            placeholder="Search the thesis…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') runSearch();
              if (e.key === 'Escape') setSearchOpen(false);
            }}
            aria-label="Search the thesis"
          />
          <button type="button" className="pdf-btn pdf-btn-sm" onClick={runSearch} disabled={!searchQuery.trim()}>
            Find
          </button>
          {searchStatus && <span className="pdf-search-status">{searchStatus}</span>}
        </div>
      )}

      {/* Body: TOC sidebar + scrolling pages */}
      <div className="pdf-body">
        {tocOpen && hasToc && (
          <nav className="pdf-toc" aria-label="Thesis table of contents">
            {outline.map((item, idx) => (
              <button
                key={`${item.title}-${idx}`}
                type="button"
                className={`pdf-toc-item depth-${Math.min(item.depth ?? 0, 3)} ${item.page === currentPage ? 'active' : ''}`}
                onClick={() => {
                  if (item.page) goToPage(item.page);
                }}
              >
                <span className="pdf-toc-title">{item.title}</span>
                {item.page && <span className="pdf-toc-page">{item.page}</span>}
              </button>
            ))}
          </nav>
        )}

        {error ? (
          <div className="pdf-center" role="alert">
            <h3>Couldn’t load the preview</h3>
            <p>The PDF preview failed to load in your browser. You can still read or download the full document directly.</p>
            <div className="thesis-toolbar-actions">
              <button
                type="button"
                className="thesis-btn thesis-btn-ghost thesis-btn-sm"
                onClick={() => setAttempt((n) => n + 1)}
              >
                Retry
              </button>
              <a
                className="thesis-btn thesis-btn-primary thesis-btn-sm"
                href={THESIS_URL}
                target="_blank"
                rel="noopener noreferrer"
              >
                Open PDF
              </a>
            </div>
          </div>
        ) : !pdf ? (
          <div className="pdf-center" role="status">
            <span className="thesis-spinner" aria-hidden="true" />
            Preparing the thesis preview…
          </div>
        ) : (
          <div className="pdf-scroll" ref={scrollRef}>
            <div className="pdf-pages" style={renderWidth > 0 ? { width: `${renderWidth}px` } : undefined}>
              {pages.map((n) => (
                <ThesisPage
                  key={n}
                  pdf={pdf}
                  pageNumber={n}
                  renderWidth={renderWidth}
                  onVisible={handleVisible}
                  scrollRootRef={scrollRef}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

const Publications = () => {
  const { hash } = useLocation();

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'Publications | SurgiVerse';
    return () => { document.title = previousTitle; };
  }, []);

  useEffect(() => {
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [hash]);

  const scrollToViewer = () => {
    document.getElementById('thesis-viewer')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="thesis-container">
      <MarketingNavbar />

      {/* Hero Section */}
      <header className="thesis-hero">
        <div className="thesis-hero-content">
          <h1 className="thesis-title">
            <span className="highlight">SurgiVerse</span> Publications
          </h1>
          <p className="thesis-subtitle">
            Read the defended graduation thesis and follow our work on surgical training
            and video question answering.
          </p>
          <div className="thesis-hero-actions">
            <button type="button" className="thesis-btn thesis-btn-primary" onClick={scrollToViewer}>
              Read thesis online
            </button>
            <a className="thesis-btn thesis-btn-ghost" href={THESIS_URL} download={THESIS_DOWNLOAD_NAME}>
              Download thesis PDF
            </a>
          </div>
        </div>
      </header>

      {/* Research & Publications */}
      <section id="research" className="research-section">
        <h2 className="thesis-section-title">Research &amp; Publications</h2>
        <p className="research-subtitle">
          The defended graduation thesis, plus two follow-up studies currently in progress.
        </p>
        <div className="research-grid">

          {/* 1 — B.Sc. Graduation Thesis (defended, as-is) */}
          <article className="research-card">
            <span className="status-pill status-defended">Defended — Grade: A+</span>
            <p className="pub-label">B.Sc. Graduation Thesis · Spring 2026</p>
            <h3 className="pub-title">SURGIVERSE: VR-Assisted Surgical Simulation and Training</h3>
            <p className="pub-summary">
              SurgiVerse is an immersive VR surgical-training platform: a high-fidelity 3D
              ear reconstructed from real CT and endoscopic data, wearable haptic-glove
              instrument interaction, and progressive tympanic-membrane tearing for
              risk-free myringotomy and grommet-insertion practice. Every session streams
              to a role-based web dashboard that drafts AI-assisted assessments for the
              supervising mentor to review, edit and approve. The thesis documents the full
              pipeline — imaging-to-VR reconstruction, soft-body simulation, telemetry
              scoring and deployment — as a foundation for validation in further surgical
              specialties.
            </p>
            <div className="pub-meta">
              <p>
                Faculty of Engineering, Ain Shams University — in academic partnership
                with the University of East London
              </p>
              <p>
                Supervision: Prof. Tamer Elnady &amp; Dr. Nesma Rezk — Medical supervision:
                Dr. Anas Askoura
              </p>
              <p>167 pages · PDF · exact defended copy, unmodified</p>
            </div>
            <div className="pub-actions">
              <button
                type="button"
                className="thesis-btn thesis-btn-primary thesis-btn-sm"
                onClick={scrollToViewer}
              >
                Read online
              </button>
              <a
                className="thesis-btn thesis-btn-ghost thesis-btn-sm"
                href={THESIS_URL}
                download={THESIS_DOWNLOAD_NAME}
              >
                Download PDF
              </a>
            </div>
          </article>

          {/* 2 — SurgiVerse: System & Telemetry (in submission) */}
          <article className="research-card">
            <span className="status-pill status-submission">In Submission · IEEE CCECE 2027</span>
            <p className="pub-label">Ongoing Research · System Paper</p>
            <h3 className="pub-title">SurgiVerse · ENT student performance</h3>
            <p className="pub-fulltitle">
              SurgiVerse: Haptic Virtual Reality for Myringotomy Training and Student Performance Across Ten Attempts
            </p>
            <p className="pub-authors">
              George Tawadrous · Nesma Rezk · Tamer Elnady · Anas Askoura · Kirolos Sedra
            </p>
            <p className="pub-summary">
              36 students practiced myringotomy in VR using Dexmo haptic gloves. Each completed
              10 to 20 attempts. We reproduced all 530 recorded scores from the simulator’s
              scoring rules. Independent ENT expert assessment is planned.
            </p>
            <div className="pub-stats">
              <div className="pub-stat"><strong>530</strong><span>student attempts</span></div>
              <div className="pub-stat"><strong>1,355</strong><span>measurable incisions</span></div>
              <div className="pub-stat"><strong>85 / 115</strong><span>median score</span></div>
              <div className="pub-stat"><strong>39</strong><span>maximum-score attempts</span></div>
            </div>
            <MyringotomyTrends />
            <div className="pub-actions">
              <a
                className="thesis-btn thesis-btn-ghost thesis-btn-sm"
                href="mailto:surgiverse28@gmail.com?subject=Manuscript%20request%20%E2%80%94%20SurgiVerse%20System%20%26%20Telemetry"
              >
                Manuscript available upon request
              </a>
            </div>
          </article>

          {/* 3 — SurgiVideoRAG (working paper) */}
          <article className="research-card">
            <span className="status-pill status-preprint">Working Paper / Preprint in Prep</span>
            <p className="pub-label">Ongoing Research · Evidence-Use Audit</p>
            <h3 className="pub-title">SurgiVideoRAG: Retrieval and Visual Question Answering in Surgical Video</h3>
            <p className="pub-authors">
              Kirolos Sedra · George Tawadrous · Nesma Rezk · Tamer Elnady · Anas Askoura
            </p>
            <p className="pub-summary">
              When an AI assistant reviews retrieved surgical video clips to identify the
              current operative step, does it actually analyze the video frames — or just
              read the attached text labels? Across 385 held-out queries on Cholec80, an AI
              reviewer scored 75.0% with both pictures and labels, 46.5% with pictures
              only, and 40.35% when labels were scrambled. A vote over the five retrieved
              labels scored 80.0%. Lightweight
              classifiers trained directly on frozen video encoders (DINOv3-L, VideoPrism-L
              and SurgMotion-L) reached 92.4% combined accuracy on M2CAI16 surgical phase
              questions.
            </p>
            <div className="pub-results-block">
              <p className="pub-results-title">Key results · working draft</p>
              {RESULT_GROUPS.map((group) => (
                <React.Fragment key={group.title}>
                  <div className="result-group" id={group.id}>
                    <div className="result-group-head">
                      {group.badges.map(([m, label], i) => (
                        <React.Fragment key={m}>
                          {i > 0 && <span className="result-vs">vs</span>}
                          <span className={`method-badge method-${m}`}>{label}</span>
                        </React.Fragment>
                      ))}
                      <span className="result-group-title">{group.title}</span>
                      {group.note && <span className="result-group-note">{group.note}</span>}
                    </div>
                    <div className="result-bars">
                      {group.bars.map((bar) => (
                        <div className="bar-row" key={bar.label}>
                          <span className="bar-label">{bar.label}</span>
                          <span className="bar-track" aria-hidden="true">
                            <span
                              className={`bar-fill tone-${bar.tone ?? group.method}`}
                              style={{ width: `${bar.value}%` }}
                            />
                          </span>
                          <span className="bar-value">{bar.value.toFixed(bar.precision ?? 1)}%</span>
                        </div>
                      ))}
                    </div>
                  </div>
                  {group.explanation}
                </React.Fragment>
              ))}
              <div className="result-explainer">
                <p className="result-explainer-title">Cholec80-VQA validation</p>
                <p className="result-explainer-body">
                  We used the published split to train on 32 videos and validate on eight.
                  Ridge heads use frozen visual features and the question template.
                  The question-only baseline returns the most frequent training answer for
                  each template. Gains are in percentage points, with paired 95% confidence
                  intervals computed by resampling videos.
                </p>
                <ul className="result-explainer-body result-explainer-list">
                  <li>DINOv3-L: +6.04 (+3.20 to +9.45)</li>
                  <li>VideoPrism-L: +2.26 (+0.92 to +4.11)</li>
                  <li>SurgMotion-L: +4.10 (+2.04 to +6.55)</li>
                </ul>
              </div>
              <div className="result-explainer">
                <p className="result-explainer-title">M2CAI16 ridge retrieval gains</p>
                <p className="result-explainer-body">
                  Nested cross-validation covered 92 questions at 65 distinct video–second
                  pairs from 25 videos in the official training split. Each outer group
                  was held out of tuning, fitting, and the retrieval bank. Gains over
                  raw cosine are in percentage points, with paired 95% confidence intervals.
                </p>
                <ul className="result-explainer-body result-explainer-list">
                  <li>DINOv3-L (CLS): +19.6 (+4.1 to +35.6)</li>
                  <li>VideoPrism-L (mean): +9.8 (−2.2 to +20.8)</li>
                  <li>SurgMotion-L (max): +9.8 (+2.3 to +18.1)</li>
                </ul>
              </div>
              <div className="result-explainer">
                <p className="result-explainer-title">
                  SSG-VQA grounding with annotated boxes
                </p>
                <p className="result-explainer-body">
                  Grounded fusion uses dataset-provided object boxes and combines features
                  from those regions with the base ensemble’s answers. DINOv3-L uses its
                  own spatial features. The 67.57% and 66.64% systems use different base
                  encoders and share object-name and location heads built with features
                  from both VideoPrism-L and SurgMotion-L. For DINOv3-L, colour accuracy
                  rose from 60.8% to 71.9% and location accuracy from 45.0% to 55.0%.
                  The DINOv3-L variant that generated boxes automatically failed its
                  evaluation gates.
                </p>
              </div>
              <div className="result-explainer">
                <p className="result-explainer-title">
                  About the LLM rows on SSG-QA
                </p>
                <p className="result-explainer-body">
                  The heads are graded by exact match over the full 7,252-question
                  development split; the LLM rows use a separate held-out 100-question
                  sample on held-out videos VID79/80, graded by strict exact match —
                  the two are not comparable. The pipeline scored 51% (95% CI 41–61%).
                  “Direct” is gpt-6-luna answering from the raw frame (historical
                  session versions are not version-locked); the “pipeline” row adds
                  Set-of-Mark masks, directed crops and multi-model voting.
                </p>
              </div>
              <p className="result-legend">
                <strong>Supervised heads</strong> (cyan) = lightweight classifiers trained
                directly on frozen video encoders (DINOv3-L, VideoPrism-L, SurgMotion-L),
                including ridge-adapted retrieval. <strong>LLM</strong> (violet) = AI
                assistants — the phase reviewer judges retrieved clips; the SSG-QA agent
                answers questions directly from frames. <strong>No-AI</strong> (orange) =
                baselines computed without any model.
              </p>
            </div>
            <div className="pub-actions">
              <a
                className="thesis-btn thesis-btn-ghost thesis-btn-sm"
                href="mailto:surgiverse28@gmail.com?subject=Manuscript%20request%20%E2%80%94%20SurgiVideoRAG"
              >
                Manuscript available upon request
              </a>
            </div>
          </article>

          {/* 4 — Researcher */}
          <article className="research-card">
            <span className="status-pill status-defended">Open to graduate positions</span>
            <p className="pub-label">Researcher · Contact</p>
            <h3 className="pub-title">George Tawadrous</h3>
            <p className="pub-authors">
              B.Sc. Computer Engineering, Ain Shams University (2026)
            </p>
            <p className="pub-summary">
              Lead engineer on SurgiVerse — VR system architecture, the AI-assisted
              assessment workflow, and the SurgVideoRAG evidence-use audit. Open to
              graduate research positions (MSc/PhD) in surgical AI, computer vision
              and VR simulation.
            </p>
            <div className="pub-actions">
              <a
                className="thesis-btn thesis-btn-ghost thesis-btn-sm"
                href="mailto:surgiverse28@gmail.com"
              >
                surgiverse28@gmail.com
              </a>
              <a
                className="thesis-btn thesis-btn-ghost thesis-btn-sm"
                href="https://github.com/the3miaphysite3engineer3"
                target="_blank"
                rel="noopener noreferrer"
              >
                GitHub — the3miaphysite3engineer3
              </a>
            </div>
          </article>

        </div>
      </section>

      {/* Online PDF Viewer */}
      <section id="thesis-viewer" className="thesis-viewer-section">
        <h2 className="thesis-section-title">Read Online</h2>
        <ThesisViewer />
        <p className="thesis-viewer-note">
          Pages render as you scroll — the complete 167-page document is included above,
          with search, zoom and a linked table of contents.
        </p>
      </section>

      {/* Demo Videos */}
      <section id="thesis-videos" className="thesis-videos-section">
        <h2 className="thesis-section-title">SurgiVerse in Action</h2>
        <div className="thesis-videos-grid">
          {VIDEOS.filter((video) => !video.hidden).map((video) => (
            <VideoCard key={video.id} video={video} />
          ))}
        </div>
      </section>

      <MarketingFooter />
    </div>
  );
};

export default Publications;
