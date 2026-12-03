'use client';

import { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { getGoogleDriveAbout } from '@/lib/api-storage';
import { translateFromSpanish } from '@/lib/translate-text';
import DriveLoader from '@/components/DriveLoader';

export default function AboutPage() {
  const { t, language } = useLanguage();
  const [isExpanded, setIsExpanded] = useState(false);
  const [mini, setMini] = useState('');
  const [full, setFull] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let stop = false;

    const applySpanish = async (esMini: string, esFull: string) => {
      if (language === 'es') {
        if (!cancelled) {
          setMini(esMini);
          setFull(esFull);
          setLoading(false);
        }
        return;
      }

      if (!cancelled) setLoading(true);
      const [trMini, trFull] = await Promise.all([
        translateFromSpanish(esMini, language),
        esFull ? translateFromSpanish(esFull, language) : Promise.resolve(''),
      ]);
      if (cancelled) return;
      setMini(trMini);
      setFull(trFull);
      setLoading(false);
    };

    const load = async () => {
      const result = await getGoogleDriveAbout();
      if (cancelled) return;

      if (result.status === 'missing') {
        stop = true;
        setMini(t.about.miniBio);
        setFull(t.about.fullBio);
        setLoading(false);
        return;
      }

      if (result.status !== 'ok') {
        setMini(t.about.miniBio);
        setFull(t.about.fullBio);
        setLoading(false);
        return;
      }

      const es = result.bios.es;
      const esMini = es?.mini || t.about.miniBio;
      const esFull = es?.full || t.about.fullBio;
      await applySpanish(esMini, esFull);
    };

    load();
    const interval = setInterval(() => {
      if (!stop) load();
    }, 20000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [language, t.about.fullBio, t.about.miniBio]);

  const hasFull = full.trim().length > 0;

  return (
    <div className="min-h-screen pt-16 pb-20 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        <div className="text-center mb-12 mt-8">
          <h1 className="text-5xl md:text-6xl font-bold mb-4 gradient-text">
            {t.about.title}
          </h1>
        </div>

        <div className="glass rounded-2xl p-8 md:p-12 hover-glow">
          {loading ? (
            <DriveLoader label="Cargando bio…" />
          ) : (
            <div className="prose prose-invert max-w-none">
              <div className={`transition-all duration-500 ease-in-out ${isExpanded ? 'mb-6' : ''}`}>
                <p className="text-lg md:text-xl text-gray-300 leading-relaxed">{mini}</p>
              </div>

              {hasFull && (
                <div
                  className={`overflow-hidden transition-all duration-500 ease-in-out ${
                    isExpanded ? 'max-h-[5000px] opacity-100' : 'max-h-0 opacity-0'
                  }`}
                >
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <div className="text-lg md:text-xl text-gray-300 leading-relaxed whitespace-pre-line">
                      {full
                        .split('\n')
                        .filter((paragraph) => paragraph.trim())
                        .map((paragraph, index) => (
                          <p key={index} className="mb-4 last:mb-0">
                            {paragraph}
                          </p>
                        ))}
                    </div>
                  </div>
                </div>
              )}

              {hasFull && (
                <div className="mt-8 flex justify-center">
                  <button
                    onClick={() => setIsExpanded((v) => !v)}
                    className="px-6 py-3 bg-white/10 hover:bg-white/20 rounded-lg hover-glow font-medium transition-all flex items-center gap-2 group"
                  >
                    <span>{isExpanded ? t.about.seeLess : t.about.seeMore}</span>
                    <svg
                      className={`w-5 h-5 transition-transform duration-300 ${
                        isExpanded ? 'rotate-180' : ''
                      }`}
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M19 9l-7 7-7-7"
                      />
                    </svg>
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
