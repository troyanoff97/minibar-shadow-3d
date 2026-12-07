import { useEffect, useRef, useState, type FormEvent } from 'react';
import { preload } from 'react-dom';
import { trackGoal } from '../lib/metrics';
import { birthday, discounted, money, packages, type PackageId } from '../config/menu';
import { businessContacts, phoneUrl, whatsappUrl } from '../config/business';
import { Icon } from '../components/Icon';
import { InquiryReceipt, pourArtwork } from '../components/InquiryReceipt';
type Props = {
  selected: PackageId;
  select: (id: PackageId) => void;
  promo: boolean;
  setPromo: (promo: boolean) => void;
};
function localDate() {
  const now = new Date();
  return [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, '0'),
    String(now.getDate()).padStart(2, '0'),
  ].join('-');
}
const endpoint = import.meta.env.VITE_INQUIRY_API as string | undefined;

export function Inquiry({ selected, select, promo, setPromo }: Props) {
  const [draft, setDraft] = useState<string | null>(null),
    [status, setStatus] = useState(''),
    [minDate, setMinDate] = useState('');
  const [direct, setDirect] = useState(false);
  const [sending, setSending] = useState(false);
  const [acceptedPhone, setAcceptedPhone] = useState('');
  const busy = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const result = useRef<HTMLTextAreaElement>(null);
  const pack = packages.find((p) => p.id === selected);
  function clear() {
    setDraft(null);
    setStatus('');
    setAcceptedPhone('');
  }
  useEffect(() => {
    setMinDate(localDate());
    if (!endpoint) return;
    const controller = new AbortController();
    fetch(endpoint, { signal: controller.signal, cache: 'no-store' })
      .then(async (response) => {
        if (response.ok && (await response.json()).ready === true && !controller.signal.aborted) setDirect(true);
      })
      .catch(() => {}); // The existing WhatsApp flow remains available.
    return () => controller.abort();
  }, []);
  function closeReceipt() {
    formRef.current?.reset();
    select('');
    setPromo(false);
    clear();
    requestAnimationFrame(() => {
      const form = formRef.current;
      form?.focus({ preventScroll: true });
      form?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    });
  }
  useEffect(() => {
    clear();
  }, [selected, promo]);
  async function prepare(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy.current) return;
    const form = e.currentTarget;
    const data = new FormData(form);
    const get = (name: string) => String(data.get(name) ?? '').trim();
    const phone = get('phone');
    if (!/^\+?[0-9() -]+$/.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, ''))) {
      const input = form.elements.namedItem('phone') as HTMLInputElement;
      input.setCustomValidity('Укажите номер телефона с кодом страны, от 10 до 15 цифр.');
      input.reportValidity();
      return;
    }
    let feedback = 'Запрос готов. Проверьте детали перед отправкой.';
    if (direct && endpoint) {
      busy.current = true;
      preload(pourArtwork, { as: 'image' });
      setSending(true);
      setDraft(null);
      setStatus('');
      const controller = new AbortController();
      const timeout = window.setTimeout(() => controller.abort(), 16000);
      try {
        const response = await fetch(endpoint, {
          signal: controller.signal,
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...Object.fromEntries(data), promo }),
        });
        if (response.ok && (await response.json()).ok === true) {
          setAcceptedPhone(phone);
          trackGoal('inquiry_accepted');
          return;
        }
        if (response.status === 422) {
          setStatus('Проверьте дату, телефон и поля формы. Заявка не отправлена.');
          return;
        }
        feedback = response.status === 429
          ? 'Слишком много заявок. Попробуйте позже или свяжитесь с нами в WhatsApp.'
          : 'Доставка не подтверждена. Можно уточнить в WhatsApp — детали уже заполнены.';
      } catch {
        feedback = 'Доставка не подтверждена. Проверьте соединение или свяжитесь с нами в WhatsApp.';
      } finally {
        window.clearTimeout(timeout);
        busy.current = false;
        setSending(false);
      }
    }
    const [year, month, day] = get('date').split('-');
    const lines = [
      'Здравствуйте! Хочу обсудить выездной MINI BAR в Алматы.',
      'Дата: ' + [day, month, year].join('.'),
      'Пакет: ' +
        (pack
          ? pack.name + ' — ' + pack.liters + ' л, ' + pack.hours + ' часа, ' + money(pack.priceKzt)
          : 'помогите выбрать — ' + packages.map((p) => p.name + ' за ' + money(p.priceKzt)).join(' или ')),
    ];
    lines.push('Телефон для связи: ' + phone);
    if (promo)
      lines.push(
        'Интересует скидка ко дню рождения.' +
          (pack ? ' Предварительно со скидкой — ' + money(discounted(pack.priceKzt)) + '.' : ''),
      );
    if (get('occasion')) lines.push('Повод: ' + get('occasion'));
    if (get('guests')) lines.push('Гостей: ' + get('guests'));
    if (get('place')) lines.push('Площадка: ' + get('place'));
    if (get('comment')) lines.push('Комментарий: ' + get('comment'));
    lines.push(
      'Подскажите, свободна ли дата, что входит в обслуживание, каковы условия выезда и итоговая цена?',
    );
    setDraft(lines.join('\n'));
    setStatus(feedback);
    requestAnimationFrame(() => result.current?.closest('section')?.focus());
  }
  async function copy() {
    if (!draft) return;
    try {
      await navigator.clipboard.writeText(draft);
      setStatus('Сообщение скопировано.');
    } catch {
      result.current?.focus();
      result.current?.select();
      setStatus('Текст выделен. Скопируйте его вручную.');
    }
  }
  return (
    <section className="inquiry section ym-hide-content" id="inquiry">
      <div className="wrap inquiry-layout">
        <div className="section-intro">
          <p className="kicker">Запрос на дату</p>
          <h2>
            Обсудим
            <br />
            <em>ваш вечер?</em>
          </h2>
          <p>{direct
            ? 'Оставьте дату и телефон. Администратор MINI BAR свяжется с вами, чтобы обсудить ваш вечер.'
            : 'Оставьте телефон и дату. Мы добавим их в сообщение для MINI BAR в WhatsApp.'}</p>
          {(whatsappUrl || phoneUrl) && (
            <p className="fine inquiry-contacts">
              {whatsappUrl && (
                <a href={whatsappUrl} target="_blank" rel="noreferrer" onClick={() => trackGoal('contact_whatsapp')}>
                  <Icon name="chat" size={17} /> Написать в WhatsApp
                </a>
              )}
              {phoneUrl && (
                <a href={phoneUrl} aria-label={'Позвонить по телефону ' + businessContacts.phone} onClick={() => trackGoal('contact_phone')}>
                  <Icon name="phone" size={16} /> {businessContacts.phone}
                </a>
              )}
            </p>
          )}
        </div>
        <div>
          {acceptedPhone && <InquiryReceipt phone={acceptedPhone} onClose={closeReceipt} />}
          <form
            ref={formRef}
            method="post"
            className={acceptedPhone ? 'inquiry-form-covered' : undefined}
            tabIndex={-1}
            onSubmit={prepare}
            onChange={clear}
            aria-busy={sending}
          >
            <noscript>Для отправки формы включите JavaScript или напишите нам в WhatsApp.</noscript>
            <fieldset className="form-grid" disabled={!minDate || sending}>
              <label className="wide">
                Телефон для связи <span className="accent">*</span>
                <input
                  type="tel"
                  name="phone"
                  autoComplete="tel"
                  required
                  maxLength={32}
                  placeholder="+7 700 123 45 67"
                  onInput={(e) => e.currentTarget.setCustomValidity('')}
                />
              </label>
              <label>
                Дата мероприятия <span className="accent">*</span>
                <input
                  type="date"
                  name="date"
                  required
                  min={minDate}
                  onFocus={(e) => (e.currentTarget.min = localDate())}
                />
              </label>
              <label>
                Пакет
                <select value={selected} name="package" onChange={(e) => select(e.target.value as PackageId)}>
                  <option value="">Пока выбираю</option>
                  {packages.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} · {money(p.priceKzt)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Повод
                <select name="occasion" defaultValue="">
                  <option value="">Выберите повод</option>
                  {['День рождения', 'Корпоратив', 'Свадьба', 'Встреча друзей', 'Другой повод'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </label>
              <label>
                Число гостей
                <input
                  name="guests"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  placeholder="Примерно"
                />
              </label>
              <label className="wide">
                Площадка или район
                <input name="place" maxLength={220} placeholder="Где планируете собраться?" />
              </label>
              <label className="wide">
                Комментарий
                <textarea
                  name="comment"
                  rows={2}
                  maxLength={1500}
                  placeholder="Что важно учесть для вашего вечера?"
                />
              </label>
              <label className="check wide">
                <input type="checkbox" checked={promo} onChange={(e) => setPromo(e.target.checked)} />
                Уточнить скидку {birthday.percent}% ко дню рождения
              </label>
              {pack && (
                <p className="estimate wide" aria-live="polite">
                  {promo
                    ? 'Предварительно со скидкой — ' + money(discounted(pack.priceKzt))
                    : pack.name + ' по акции — ' + money(pack.priceKzt)}. Итог подтвердит бар.
                </p>
              )}
              <button className="primary wide" type="submit">
                {sending ? 'Отправляем…' : direct ? 'Отправить заявку' : 'Подготовить запрос'} <Icon name="arrow" />
              </button>
            </fieldset>
          </form>
          <p role="status" className="result-status">
            {status}
          </p>
          {draft !== null && (
            <section className="result" aria-label="Готовый запрос" tabIndex={-1}>
              <label>
                Текст запроса
                <textarea
                  ref={result}
                  rows={8}
                  value={draft}
                  onChange={(e) => {
                    setDraft(e.target.value);
                    setStatus('');
                  }}
                />
              </label>
              {whatsappUrl && (
                <p className="fine">В чате MINI BAR нажмите «Отправить», чтобы бар получил запрос.</p>
              )}
              {whatsappUrl && draft.trim() && (
                <a
                  className="primary"
                  href={whatsappUrl + '?text=' + encodeURIComponent(draft)}
                  onClick={() => trackGoal('contact_whatsapp')}
                  target="_blank"
                  rel="noreferrer"
                >
                  Открыть WhatsApp <Icon name="diagonal" size={17} />
                </a>
              )}
              <button type="button" className="outline-button" disabled={!draft.trim()} onClick={copy}>
                Скопировать сообщение
              </button>
            </section>
          )}
        </div>
      </div>
    </section>
  );
}
