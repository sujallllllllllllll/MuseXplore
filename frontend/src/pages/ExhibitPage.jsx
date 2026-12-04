import { useParams, Link, useNavigate } from 'react-router-dom';
import { useState, useEffect, useRef, useCallback } from 'react';
import { fetchExhibit, fetchExhibitList, trackAnalyticsEvent } from '../services/api';
import { useAccessibility } from '../context/AccessibilityContext';
import LanguageSelector from '../components/LanguageSelector';
import AudioPlayer from '../components/AudioPlayer';
import ExhibitSkeleton from '../components/ExhibitSkeleton';
import ErrorState from '../components/ErrorState';
import { useAICommand } from '../modules/ai/hooks/useAICommand.js';
import { AI_COMMAND } from '../modules/ai/core/constants.js';

const LANGUAGES = ['en', 'hi', 'mr'];

/* ── Category tag heuristic ── */
function getCategoryTag(title) {
  const t = title?.toLowerCase() || '';
  if (t.includes('newton') || t.includes('momentum') || t.includes('conic') || t.includes('eraser')) return '⚗️ Physics';
  if (t.includes('space') || t.includes('astro') || t.includes('planet')) return '🌌 Space & Astronomy';
  if (t.includes('breath') || t.includes('illusion') || t.includes('velvet')) return '🧠 Neuroscience';
  if (t.includes('acrobat') || t.includes('stick') || t.includes('balance')) return '⚖️ Mechanics';
  if (t.includes('bio') || t.includes('life')) return '🌿 Life Science';
  return '🔬 Science & Discovery';
}

export default function ExhibitPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { autoPlayAudio } = useAccessibility();

  const [exhibit, setExhibit] = useState(null);
  const [allExhibits, setAllExhibits] = useState([]);
  const [lang, setLang] = useState('en');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fromCache, setFromCache] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [visible, setVisible] = useState(false);
  const [showLightbox, setShowLightbox] = useState(false);

  // Refs for AI command handlers — stable references prevent stale closures
  const nextExhibitRef = useRef(null);
  const prevExhibitRef = useRef(null);
  const langRef = useRef(lang);

  useEffect(() => {
    langRef.current = lang;
  }, [lang]);

  useEffect(() => {
    const currentIndex = allExhibits.findIndex((exhibitItem) => String(exhibitItem.id) === String(id));
    const previous = currentIndex > 0 ? allExhibits[currentIndex - 1] : null;
    const next = currentIndex !== -1 && currentIndex < allExhibits.length - 1
      ? allExhibits[currentIndex + 1]
      : null;
    nextExhibitRef.current = next ? () => navigate(`/exhibit/${next.id}`) : null;
    prevExhibitRef.current = previous ? () => navigate(`/exhibit/${previous.id}`) : null;
  }, [allExhibits, id, navigate]);

  // ── AI Command Handlers ─────────────────────────────────────────────────
  useAICommand(AI_COMMAND.NEXT_EXHIBIT, useCallback(() => {
    if (nextExhibitRef.current) {
      trackAnalyticsEvent('ai_command', { exhibitId: id, lang, source: 'next_exhibit' });
      nextExhibitRef.current();
    }
  }, [id, lang]));

  useAICommand(AI_COMMAND.PREV_EXHIBIT, useCallback(() => {
    if (prevExhibitRef.current) {
      trackAnalyticsEvent('ai_command', { exhibitId: id, lang, source: 'prev_exhibit' });
      prevExhibitRef.current();
    }
  }, [id, lang]));

  useAICommand(AI_COMMAND.GO_HOME, useCallback(() => {
    trackAnalyticsEvent('ai_command', { exhibitId: id, lang, source: 'go_home' });
    navigate('/');
  }, [navigate, id, lang]));

  useAICommand(AI_COMMAND.OPEN_LANGUAGE, useCallback(() => {
    setLang((currentLang) => {
      const idx = LANGUAGES.indexOf(currentLang);
      const nextIdx = (idx + 1) % LANGUAGES.length;
      return LANGUAGES[nextIdx];
    });
  }, []));

  useEffect(() => {
    let cancelled = false;

    async function load() {
      setVisible(false);
      setLoading(true);
      setError(null);
      setFromCache(false);
      setImgError(false);

      try {
        const [exData, listData] = await Promise.all([
          fetchExhibit(id),
          fetchExhibitList()
        ]);
        if (!cancelled) {
          setExhibit(exData);
          setAllExhibits(listData.exhibits || []);
          setFromCache(!!exData._fromCache);
          if (!exData._fromCache) {
            trackAnalyticsEvent('exhibit_view', { exhibitId: id, lang: langRef.current, source: 'web' });
          }
          // Trigger staggered fade after data arrives
          setTimeout(() => setVisible(true), 50);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.message.includes('404') ? 'not-found' : 'network');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    load();
    return () => { cancelled = true; };
  }, [id]);

  if (loading) return <ExhibitSkeleton />;
  if (error)   return <ErrorState type={error} />;
  if (!exhibit) return <ErrorState type="not-found" />;

  const content  = exhibit.content[lang] || exhibit.content['en'];
  const category = getCategoryTag(content.title);

  // "Did you know?" facts per exhibit
  const didYouKnow = {
    en: exhibit.content.en?.funFact || "Science is the poetry of reality.",
    hi: exhibit.content.hi?.funFact || "विज्ञान वास्तविकता की कविता है।",
    mr: exhibit.content.mr?.funFact || "विज्ञान वास्तवाची कविता आहे.",
  };

  // Calculate Next / Previous
  const currentIndex = allExhibits.findIndex(e => String(e.id) === String(id));
  const prevExhibit = currentIndex > 0 ? allExhibits[currentIndex - 1] : null;
  const nextExhibit = currentIndex !== -1 && currentIndex < allExhibits.length - 1 ? allExhibits[currentIndex + 1] : null;

  return (
    <div className={`pb-32 transition-all duration-700 ease-out ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>


      {/* Offline banner */}
      {fromCache && (
        <div className="fixed top-[60px] left-0 right-0 z-40 bg-accent-500/95 backdrop-blur-md text-white text-center py-2 text-xs font-semibold tracking-wider uppercase shadow-lg">
          📡 Offline — showing cached exhibit
        </div>
      )}

      {/* ── HERO SECTION ── */}
      <div className="relative w-full h-[65vh] md:h-[75vh] bg-museum-dark overflow-hidden">
        {/* Background image or pattern */}
        {exhibit.image && !imgError ? (
          <div 
            className="absolute inset-0 cursor-pointer group"
            onClick={() => setShowLightbox(true)}
          >
            <img
              src={exhibit.image}
              alt={content.title}
              className="w-full h-full object-cover animate-hero-zoom transition-transform duration-1000 group-hover:scale-105"
              style={{ opacity: 0.55 }}
              onError={() => setImgError(true)}
            />
            {/* Expand Hint */}
            <div className="absolute top-24 right-6 z-10 bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-4 py-2 flex items-center gap-2 text-white text-xs font-bold opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none">
              <span className="text-sm">🔍</span> Tap to expand
            </div>
          </div>
        ) : (
          /* Beautiful no-image state with radial glow */
          <div className="absolute inset-0 bg-museum-dark flex items-center justify-center">
            <div className="absolute inset-0 animate-pulse-glow"
              style={{
                background: 'radial-gradient(ellipse at center, rgba(99,102,241,0.25) 0%, transparent 70%)',
              }}
            />
            <span className="text-[120px] opacity-10 select-none" aria-hidden="true">🔬</span>
          </div>
        )}

        {/* QR Scan Context Label (Pinned inside Hero) */}
        <div className="absolute top-24 left-6 md:left-12 lg:left-20 z-10 
          inline-flex items-center gap-2 px-4 py-2 rounded-full
          bg-black/40 backdrop-blur-md border border-white/10
          text-[10px] font-black tracking-wider text-primary-200 uppercase select-none">
          <span className="w-1.5 h-1.5 rounded-full bg-primary-400 animate-pulse" />
          Viewing via QR scan at Nehru Science Centre
        </div>

        {/* Multi-layer gradient for hero text readability */}
        <div className="absolute inset-0 pointer-events-none"
          style={{
            background: 'linear-gradient(to top, rgba(13,13,26,1) 0%, rgba(13,13,26,0.9) 25%, rgba(13,13,26,0.4) 60%, transparent 100%)',
          }}
        />

        {/* Hero content anchored to bottom */}
        <div className="absolute inset-x-0 bottom-0 px-6 pb-12 md:px-12 md:pb-16 lg:px-20 animate-fade-up-hero pointer-events-none">
          <div className="max-w-4xl pointer-events-auto">
            {/* Category badge */}
            <p className="text-xs font-black tracking-[0.25em] text-primary-400 uppercase mb-3">
              {category.replace(/^[^\s]+\s+/, '')} {/* strip the emoji if we want it super clean */}
            </p>

            {/* Title */}
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-black text-white leading-[1.1] tracking-tight mb-4"
              style={{
                textShadow: '0 4px 24px rgba(0,0,0,0.6)'
              }}>
              {content.title}
            </h1>

            {/* Subtitle */}
            <p className="text-white/60 text-xs md:text-sm font-semibold tracking-wider flex items-center gap-2 flex-wrap uppercase">
              <span>Interactive Guide</span>
              <span className="text-white/20">•</span>
              <span>Audio Narration Available</span>
            </p>
          </div>
        </div>
      </div>

      {/* ── MAIN CONTENT ── */}
      <div className="max-w-3xl mx-auto px-6 md:px-8 py-16 md:py-24 space-y-16">

        {/* Description */}
        <section
          className="animate-fade-up delay-100 space-y-4"
          style={{ opacity: 0, animationFillMode: 'forwards' }}
        >
          <h2 className="text-[10px] font-black tracking-[0.2em] text-primary-500 uppercase flex items-center gap-2">
            <span className="w-6 h-px bg-primary-500/30" />
            Exhibit Overview
          </h2>
          <p className="text-base sm:text-lg md:text-xl leading-[1.85] text-slate-700 dark:text-slate-200 font-medium">
            {content.description}
          </p>
        </section>

        {/* ── DID YOU KNOW ── */}
        <section
          className="animate-fade-up delay-200 relative rounded-2xl overflow-hidden group"
          style={{ opacity: 0, animationFillMode: 'forwards' }}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-primary-500/5 to-accent-500/5 dark:from-primary-900/10 dark:to-accent-900/10 group-hover:from-primary-500/10 group-hover:to-accent-500/10 transition-all duration-500" />
          <div className="relative p-6 md:p-8 border border-gray-200/50 dark:border-slate-800 rounded-2xl">
            <div className="flex items-center gap-2.5 mb-3.5">
              <span className="text-xl">💡</span>
              <span className="text-[10px] font-black tracking-[0.2em] uppercase text-primary-500">
                Did You Know?
              </span>
            </div>
            <p className="text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300 italic font-medium">
              "{didYouKnow[lang]}"
            </p>
          </div>
        </section>

        {/* ── LANGUAGE SELECTOR ── */}
        <section
          className="animate-fade-up delay-300 space-y-4"
          style={{ opacity: 0, animationFillMode: 'forwards' }}
        >
          <h2 className="text-[10px] font-black tracking-[0.2em] text-slate-400 dark:text-slate-500 uppercase flex items-center gap-2">
            <span className="w-6 h-px bg-slate-200 dark:bg-slate-800" />
            Guide Language
          </h2>
          <LanguageSelector currentLang={lang} onSelect={setLang} />
        </section>

        {/* ── NEXT / PREV NAVIGATION ── */}
        {(prevExhibit || nextExhibit) && (
          <section
            className="animate-fade-up delay-400 pt-12 border-t border-gray-100 dark:border-slate-800/80"
            style={{ opacity: 0, animationFillMode: 'forwards' }}
          >
            <div className="grid grid-cols-2 gap-4">
              {prevExhibit ? (
                <Link to={`/exhibit/${prevExhibit.id}`}
                  className="flex flex-col items-start p-5 rounded-2xl bg-gray-50/50 dark:bg-slate-900/30 border border-gray-100 dark:border-slate-800/80 hover:border-primary-500/30 hover:bg-gray-100/30 dark:hover:bg-slate-800/40 transition-all group active:scale-[0.98]"
                >
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 group-hover:text-primary-500 transition-colors flex items-center gap-1">
                    ← Previous Exhibit
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 line-clamp-1">
                    {prevExhibit.title}
                  </span>
                </Link>
              ) : <div />}

              {nextExhibit ? (
                <Link to={`/exhibit/${nextExhibit.id}`}
                  className="flex flex-col items-end text-right p-5 rounded-2xl bg-gray-50/50 dark:bg-slate-900/30 border border-gray-100 dark:border-slate-800/80 hover:border-primary-500/30 hover:bg-gray-100/30 dark:hover:bg-slate-800/40 transition-all group active:scale-[0.98]"
                >
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1.5 group-hover:text-primary-500 transition-colors flex items-center gap-1">
                    Next Exhibit →
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-300 line-clamp-1">
                    {nextExhibit.title}
                  </span>
                </Link>
              ) : <div />}
            </div>
          </section>
        )}

      </div>

      {/* ── FOOTER MESSAGE ── */}
      <footer className="text-center py-16 border-t border-gray-100 dark:border-slate-800/80">
        <p className="text-xs font-black text-slate-400 dark:text-slate-500 tracking-[0.2em] uppercase select-none">
          Scan another exhibit to continue exploring
        </p>
      </footer>

      {/* ── STICKY AUDIO BAR ── */}
      <div className="fixed bottom-0 left-0 right-0 z-50 p-4 pb-safe pointer-events-none">
        <div className="max-w-lg mx-auto pointer-events-auto">
          <AudioPlayer
            text={`${content.title}. ${content.description}`}
            lang={lang}
            autoPlay={autoPlayAudio}
          />
        </div>
      </div>

      {/* ── LIGHTBOX MODAL ── */}
      {showLightbox && exhibit?.image && (
        <div 
          className="fixed inset-0 z-[100] bg-black/95 backdrop-blur-md flex items-center justify-center animate-fade-in p-4"
          onClick={() => setShowLightbox(false)}
        >
          {/* Close Button */}
          <button 
            className="absolute top-6 right-6 w-11 h-11 rounded-full bg-white/10 text-white flex items-center justify-center text-xl hover:bg-white/20 transition-all z-10 active:scale-90 border border-white/10"
            onClick={(e) => {
              e.stopPropagation();
              setShowLightbox(false);
            }}
          >
            ✕
          </button>
          
          <img
            src={exhibit.image}
            alt={content.title}
            className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl animate-zoom-in"
            onClick={(e) => e.stopPropagation()}
          />
          
          <div className="absolute bottom-8 left-0 right-0 text-center pointer-events-none">
            <p className="text-white/80 text-[10px] font-black tracking-[0.2em] uppercase bg-black/50 inline-block px-5 py-2.5 rounded-full backdrop-blur-md border border-white/5">
              {content.title}
            </p>
          </div>
        </div>
      )}

    </div>
  );
}

