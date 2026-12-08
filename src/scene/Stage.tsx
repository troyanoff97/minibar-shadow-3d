import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { mediaUrl } from '../lib/asset';
import { Icon } from '../components/Icon';
const Model = lazy(() => import('./BarModel'));
class SceneBoundary extends Component<{ children: ReactNode; onError: () => void }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    this.props.onError();
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}
export function Stage({ moving }: { moving: boolean }) {
  const stage = useRef<HTMLDivElement>(null);
  const plaqueArea = useRef<HTMLSpanElement>(null);
  const [plaqueVisible, setPlaqueVisible] = useState(false);
  const [available, setAvailable] = useState(false),
    [ready, setReady] = useState(false),
    [photo, setPhoto] = useState(false);
  const [active, setActive] = useState(false),
    [started, setStarted] = useState(false);
  const onLoss = useCallback(() => {
    setAvailable(false);
    setReady(false);
  }, []);
  const onReady = useCallback(() => setReady(true), []);
  useEffect(() => {
    const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
    if (nav.connection?.saveData || (nav.deviceMemory ?? 8) <= 2 || !window.WebGL2RenderingContext) return;
    setAvailable(true);
    const narrow = matchMedia('(max-width: 760px)');
    let visible = false;
    let signInView = false;
    const sync = () => {
      const show = visible && !document.hidden;
      setActive(show);
      if (show && (!narrow.matches || signInView)) setStarted(true);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    });
    observer.observe(stage.current!);
    // The marker covers the sign in the shared photograph and camera frame.
    const plaqueObserver = new IntersectionObserver(
      ([entry]) => {
        signInView = entry.intersectionRatio >= 0.99;
        setPlaqueVisible(signInView);
        sync();
      },
      { threshold: 0.99 },
    );
    plaqueObserver.observe(plaqueArea.current!);
    narrow.addEventListener('change', sync);
    document.addEventListener('visibilitychange', sync);
    return () => {
      observer.disconnect();
      plaqueObserver.disconnect();
      narrow.removeEventListener('change', sync);
      document.removeEventListener('visibilitychange', sync);
    };
  }, []);
  const showModel = available && ready && !photo;
  return (
    <div
      ref={stage}
      className="stage"
      data-view={showModel ? 'model' : 'photo'}
      aria-label="Вид стойки MINI BAR"
    >
      <div className="studio-light" />
      <div className="floor-shadow" />
      <div className="stage-frame">
        <img
          className="stage-photo"
          alt="Бармен за подсвеченной деревянной стойкой MINI BAR"
          aria-hidden={showModel}
          src={mediaUrl('web/bar-bartender-cutout-480.webp')}
          srcSet={
            mediaUrl('web/bar-bartender-cutout-480.webp') +
            ' 480w, ' +
            mediaUrl('web/bar-bartender-cutout-960.webp') +
            ' 960w'
          }
          sizes="(max-width: 760px) 60vw, 36vw"
          fetchPriority="high"
          width="480"
          height="718"
        />
        <div className="canvas-layer" aria-hidden="true">
          {started && available && (
            <SceneBoundary onError={onLoss}>
              <Suspense fallback={null}>
                <Model
                  active={active && !photo}
                  moving={moving}
                  plaqueVisible={plaqueVisible}
                  onLoss={onLoss}
                  onReady={onReady}
                />
              </Suspense>
            </SceneBoundary>
          )}
        </div>
        <span ref={plaqueArea} className="plaque-area" aria-hidden="true" />
      </div>
      <div className="view-switch" role="group" aria-label="Вид стойки">
        {available && ready ? (
          <>
            <button aria-pressed={!photo} onClick={() => setPhoto(false)}>
              <Icon name="cube" size={16} />
              3D-вид
            </button>
            <button aria-pressed={photo} onClick={() => setPhoto(true)}>
              <Icon name="photo" size={16} />
              Фото
            </button>
          </>
        ) : (
          <span>
            <Icon name="photo" size={16} />
            Фото стойки
          </span>
        )}
      </div>
    </div>
  );
}
