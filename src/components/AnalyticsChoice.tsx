import { useEffect, useState } from 'react';
import { setAnalytics } from '../lib/metrics';

const key = 'minibar-analytics-choice';

export function AnalyticsChoice() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function restore() {
      let choice: string | null = null;
      try { choice = localStorage.getItem(key); } catch { /* Storage may be disabled. */ }
      setAnalytics(choice === 'allow');
      setOpen(choice !== 'allow' && choice !== 'deny');
    }
    function sync(e: StorageEvent) { if (e.key === key || e.key === null) restore(); }
    restore();
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);
  function choose(allow: boolean) {
    try { localStorage.setItem(key, allow ? 'allow' : 'deny'); } catch { /* Apply to this page. */ }
    setAnalytics(allow);
    setOpen(false);
  }
  return <>
    <button type="button" className="analytics-settings" aria-expanded={open} onClick={() => setOpen(!open)}>Настройки статистики</button>
    {open && <aside className="analytics-choice" aria-label="Статистика посещений">
      <strong>Разрешить статистику посещений?</strong>
      <p>Яндекс Метрика использует cookie, чтобы считать визиты и нажатия на кнопки. Телефон и комментарий из заявки в отчёты не передаём.</p>
      <div>
        <button type="button" onClick={() => choose(true)}>Разрешить</button>
        <button type="button" onClick={() => choose(false)}>Отклонить</button>
      </div>
    </aside>}
  </>;
}
