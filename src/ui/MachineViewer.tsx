import { useEffect, useRef, useState } from 'react';
import type { Translator } from '../i18n';
import type {
  EnigmaSceneHandle,
  PlugPair,
  SceneHighlights,
  SceneMachineView,
} from '../three/contract';
import { DragIcon, ResetViewIcon } from './icons';

interface Props {
  t: Translator;
  view: SceneMachineView;
  highlights: SceneHighlights;
  plugboard: readonly PlugPair[];
  modelLabel: string;
  modelHint: string;
  windowLetters: string;
}

const FALLBACK_DOTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25];

export function MachineViewer({ t, view, highlights, plugboard, modelLabel, modelHint, windowLetters }: Props) {
  const windowTiles = windowLetters.replace(/\s+/g, '');
  const containerRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<EnigmaSceneHandle | null>(null);
  const latest = useRef({ view, highlights, plugboard });
  latest.current = { view, highlights, plugboard };

  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const [resetTick, setResetTick] = useState(0);
  const firstReset = useRef(true);

  useEffect(() => {
    let cancelled = false;
    let handle: EnigmaSceneHandle | null = null;
    const container = containerRef.current;
    if (!container) return undefined;

    (async () => {
      try {
        const module = await import('../three/EnigmaScene');
        if (cancelled) return;
        handle = await module.createEnigmaScene(container);
        if (cancelled) {
          handle.dispose();
          return;
        }
        handleRef.current = handle;
        handle.setPlugboard(latest.current.plugboard);
        handle.setHighlights(latest.current.highlights);
        handle.setMachine(latest.current.view);
        setStatus('ready');
      } catch (error) {
        console.warn('3D scene unavailable:', error);
        if (!cancelled) setStatus('failed');
      }
    })();

    return () => {
      cancelled = true;
      handle?.dispose();
      handleRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (status === 'ready') handleRef.current?.setMachine(view);
  }, [status, view]);

  useEffect(() => {
    if (status === 'ready') handleRef.current?.setHighlights(highlights);
  }, [status, highlights]);

  useEffect(() => {
    if (status === 'ready') handleRef.current?.setPlugboard(plugboard);
  }, [status, plugboard]);

  useEffect(() => {
    if (firstReset.current) {
      firstReset.current = false;
      return;
    }
    handleRef.current?.resetView();
  }, [resetTick]);

  return (
    <section className="viewer panel" aria-label={t('viewer.title')}>
      <div className="viewer__stage">
        <div
          ref={containerRef}
          className={`viewer__canvas${status === 'ready' ? ' is-ready' : ''}`}
          data-testid="machine-canvas"
          aria-hidden="true"
        />

        <div className="viewer__badge">
          <span className="viewer__model">{modelLabel}</span>
          <span className="viewer__model-hint">{modelHint}</span>
        </div>

        <div className="viewer__windows">
          <span className="window-tiles" aria-hidden="true">
            {[...windowTiles].map((letter, index) => (
              <span className="window-tile" key={`${index}-${letter}`}>
                {letter}
              </span>
            ))}
          </span>
        </div>
        <span className="sr-only">{t('viewer.windows', { letters: windowLetters })}</span>

        {status === 'loading' && (
          <div className="viewer__loading" role="status">
            <span className="spinner" aria-hidden="true" />
            <span>{t('viewer.loading')}</span>
          </div>
        )}

        {status === 'failed' && (
          <div className="viewer__fallback" role="img" aria-label={t('viewer.fallback')}>
            <svg className="viewer__fallback-art" viewBox="0 0 300 160" aria-hidden="true">
              <rect x="34" y="58" width="232" height="82" rx="10" className="fallback-wood" />
              <rect x="48" y="48" width="204" height="16" rx="6" className="fallback-deck" />
              {[110, 138, 166, 194].map((x) => (
                <g key={x}>
                  <circle cx={x} cy="47" r="11" className="fallback-window" />
                  <text x={x} y="51" textAnchor="middle" className="fallback-letter">
                    {windowTiles[x === 110 ? 0 : x === 138 ? 1 : x === 166 ? 2 : 3] ?? '·'}
                  </text>
                </g>
              ))}
              {FALLBACK_DOTS.map((i) => (
                <circle
                  key={i}
                  cx={66 + (i % 9) * 21}
                  cy={82 + Math.floor(i / 9) * 16}
                  r="4.2"
                  className="fallback-key"
                />
              ))}
              <path d="M132 111 142 100l10 11-10 11-10-11ZM158 111l10-11 10 11-10 11-10-11Z" className="fallback-cable" />
              <text x="150" y="30" textAnchor="middle" className="fallback-name">
                ENIGMA MEOW
              </text>
            </svg>
            <p>{t('viewer.fallback')}</p>
          </div>
        )}

        {status === 'ready' && (
          <>
            <div className="viewer__hint">
              <DragIcon width={15} height={15} />
              <span>{t('viewer.hint')}</span>
            </div>
            <button
              type="button"
              className="viewer__reset"
              onClick={() => setResetTick((tick) => tick + 1)}
            >
              <ResetViewIcon width={15} height={15} />
              <span>{t('viewer.reset')}</span>
            </button>
          </>
        )}
      </div>
    </section>
  );
}
