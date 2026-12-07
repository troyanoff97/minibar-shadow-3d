import { useEffect, useRef, useState } from 'react';
import { mediaUrl } from '../lib/asset';
import { Icon } from './Icon';

export const pourArtwork = mediaUrl('web/bartender-pour.webp');

export function InquiryReceipt({ phone, onClose }: { phone: string; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [art, setArt] = useState<'loading' | 'ready' | 'failed'>('loading');
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog className="receipt" ref={dialog} onClose={onClose}
      aria-labelledby="receipt-title" aria-describedby="receipt-message">
      {art !== 'failed' && (
        <div className={'receipt-scene ' + (art === 'ready' ? 'scene-ready' : '')} aria-hidden="true">
          <div className="pour-art">
            <img src={pourArtwork} width={1000} height={500} alt=""
              onLoad={() => setArt('ready')} onError={() => setArt('failed')} />
            <img className="pour-grip" src={pourArtwork} width={1000} height={500} alt="" />
            <svg className="pour-overlay" viewBox="0 0 1000 500" focusable="false">
              <defs>
                <linearGradient id="pint-amber">
                  <stop stopColor="#c66919" />
                  <stop offset=".25" stopColor="#f3ad40" />
                  <stop offset=".65" stopColor="#e99524" />
                  <stop offset="1" stopColor="#a94d12" />
                </linearGradient>
                <clipPath id="pint-inside"><path d="M-25 3 Q0 6 25 3 L19 69 Q0 74 -19 69Z" /></clipPath>
              </defs>
              <g transform="translate(623.5 269.5) scale(1.8 1.65)">
                <ellipse cx="0" cy="74" rx="29" ry="4" fill="#201308" opacity=".55" />
                <path d="M-27 0 Q0 -5 27 0 L21 71 Q0 78 -21 71Z" fill="#806644" fillOpacity=".32" />
                <g fill="none" strokeLinecap="round">
                  <path className="pour-stream" d="M0 -34 Q-1 -14 0 3 T0 69" pathLength="1"
                    stroke="#eaa033" strokeWidth="4.3" />
                  <path className="pour-stream" d="M-.9 -34 Q-1.8 -14 -.9 3 T-.9 69" pathLength="1"
                    stroke="#ffe5a0" strokeWidth="1.3" />
                  <g className="pour-shimmer">
                    <path className="pour-streaks" d="M.6 -33 V68" stroke="#fff2bc" strokeWidth=".9" strokeDasharray="4 13 2 10" />
                  </g>
                </g>
                <g transform="translate(0 -32)">
                  <path className="pour-drop" d="M0 -2 Q-4 4 -2 6 Q0 8 2 6 Q4 4 0 -2Z" fill="#ffd37b" />
                </g>
                <g clipPath="url(#pint-inside)">
                  <g className="pint-level">
                    <path fill="url(#pint-amber)" d="M-29 9 Q0 5 29 9 V78 H-29Z" />
                    <g className="pint-bubbles" fill="#ffdd85">
                      <g className="fizz-left">
                        <circle cx="-13" cy="54" r="1.4" /><circle cx="-10" cy="47" r=".8" />
                        <circle cx="-14" cy="40" r="1" /><circle cx="4" cy="68" r=".9" />
                      </g>
                      <g className="fizz-right">
                        <circle cx="12" cy="42" r="1.3" /><circle cx="10" cy="36" r=".8" />
                        <circle cx="7" cy="55" r="1.1" /><circle cx="-4" cy="61" r=".7" />
                      </g>
                    </g>
                    <g className="pint-foam">
                      <path fill="#edc983" d="M-35 7 Q-23 1 -11 7 T11 7 T35 6 V14 Q21 12 15 15 Q8 18 6 13 Q-4 16 -12 12 Q-23 14 -35 13Z" />
                      <path fill="#fff0ca" d="M-35 6 Q-29 3 -24 6 Q-18 2 -12 5 Q-6 1 1 5 Q9 2 15 6 Q22 2 28 5 L35 5 V9 Q23 13 17 9 Q10 13 3 9 Q-7 12 -14 9 Q-23 13 -35 10Z" />
                    </g>
                    <ellipse className="foam-ripple" cx="0" cy="7" rx="12" ry="1.9" fill="none" stroke="#fff6d7" strokeWidth="1" />
                  </g>
                </g>
                <g fill="none" stroke="#e2d3ad" strokeLinejoin="round">
                  <path d="M-27 0 Q0 -4 27 0 L21 71 Q0 78 -21 71Z" strokeWidth="1.9" />
                  <path d="M-26 1 Q0 6 26 1 M-20 69 Q0 73 20 69 M-21 9 L-16 57" opacity=".72" />
                </g>
              </g>
            </svg>
          </div>
        </div>
      )}
      <button type="button" className="receipt-x" aria-label="Закрыть подтверждение"
        onClick={() => dialog.current?.close()}><Icon name="close" size={18} /></button>
      <div className="receipt-copy">
        <h2 id="receipt-title">Заявка <em>принята!</em></h2>
        <p id="receipt-message">Мы свяжемся с вами по номеру <strong>{phone}</strong>, чтобы обсудить дату и детали вашего вечера.</p>
        <button className="primary" type="button" onClick={() => dialog.current?.close()}>Закрыть</button>
      </div>
    </dialog>
  );
}
