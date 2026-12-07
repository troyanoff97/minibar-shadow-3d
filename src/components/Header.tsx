import { useEffect, useRef, useState } from 'react';
import { Icon, Logo } from './Icon';
import { whatsappUrl } from '../config/business';
import { trackGoal } from '../lib/metrics';
const links = [
  ['packages', 'Пакеты'],
  ['beer', 'Пиво'],
  ['gallery', 'Атмосфера'],
];
export function Header({ moving, reduce, toggle }: { moving: boolean; reduce: boolean; toggle: () => void }) {
  const [open, setOpen] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        menu.current?.focus();
      }
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);
  const motionButton = (
    <button
      type="button"
      className="motion-button"
      onClick={toggle}
      disabled={reduce}
      aria-pressed={moving}
      aria-label={'Анимация: ' + (moving ? 'включена' : 'выключена')}
      title={reduce ? 'Движение отключено в настройках устройства' : 'Переключить анимацию'}
    >
      <Icon name="motion" size={18} />
      <span className="motion-label">Анимация {moving ? 'вкл.' : 'выкл.'}</span>
    </button>
  );
  return (
    <header className="header" id="top">
      <div className="wrap head-row">
        <div className="brand-group">
          <Logo />
          <span className="city">
            <Icon name="pin" size={15} />
            Алматы
          </span>
        </div>
        <nav className="desk-nav" aria-label="Основная навигация">
          {links.map(([id, t]) => (
            <a key={id} href={'#' + id}>
              {t}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <div className="desktop-motion">{motionButton}</div>
          {whatsappUrl ? (
            <a className="outline-button head-cta" href={whatsappUrl} target="_blank" rel="noreferrer" aria-label="Написать MINI BAR в WhatsApp" onClick={() => trackGoal('contact_whatsapp')}>
              <Icon name="chat" size={17} /> WhatsApp
            </a>
          ) : (
            <a className="outline-button head-cta" href="#inquiry">Обсудить дату</a>
          )}
          <button
            ref={menu}
            type="button"
            className="menu-button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Закрыть меню' : 'Открыть меню'}
          >
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
      {open && (
        <nav id="mobile-menu" className="mobile-menu" aria-label="Меню на телефоне">
          {links.map(([id, t]) => (
            <a key={id} href={'#' + id} onClick={() => setOpen(false)}>
              {t}
              <Icon name="arrow" size={16} />
            </a>
          ))}
          {motionButton}
        </nav>
      )}
    </header>
  );
}
