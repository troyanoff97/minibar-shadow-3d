import { useEffect, useState } from 'react';
import { Header } from './components/Header';
import { AnalyticsChoice } from './components/AnalyticsChoice';
import { analyticsAvailable, trackGoal } from './lib/metrics';
import { Icon, Logo, type IconName } from './components/Icon';
import { useMotion } from './components/Motion';
import { phoneUrl, whatsappUrl } from './config/business';
import { birthday, packages, money, type PackageId } from './config/menu';
import { Stage } from './scene/Stage';
import { Atmosphere, Beer, Details, Packages } from './sections/Story';
import { Inquiry } from './sections/Inquiry';

const [light, hard] = packages;
const stats: { icon: IconName; value: string; label: string }[] = [
  { icon: 'ticket', value: 'от ' + money(light.priceKzt), label: 'Аренда по акции' },
  { icon: 'glass', value: light.liters + '–' + hard.liters + ' л', label: 'Объём пива' },
  { icon: 'clock', value: light.hours + '–' + hard.hours + ' часа', label: 'Время аренды' },
];
function Stats({ compact = false }: { compact?: boolean }) {
  return (
    <div className={'stats ' + (compact ? 'compact-stats' : 'wide-stats')}>
      <div className="wrap stat-grid">
        {stats.map((s) => (
          <div className="stat" key={s.icon}>
            <Icon name={s.icon} size={26} />
            <div>
              <span>{s.label}</span>
              <strong>{s.value}</strong>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
export default function App() {
  const motion = useMotion();
  const [selected, select] = useState<PackageId>(''),
    [promo, setPromo] = useState(false),
    [showBar, setShowBar] = useState(false);
  function selectPackage(id: PackageId) {
    select(id);
    if (id) trackGoal(id === 'light' ? 'package_light' : 'package_hard');
  }
  useEffect(() => {
    const hero = document.querySelector('.hero-main')!;
    const inquiry = document.getElementById('inquiry')!;
    // Anchor jumps can leave a fraction of the hero's last pixel on screen.
    const update = () =>
      setShowBar(hero.getBoundingClientRect().bottom <= 1 && inquiry.getBoundingClientRect().top > innerHeight);
    const observer = new IntersectionObserver(update, { rootMargin: '-1px 0px 0px' });
    observer.observe(hero);
    observer.observe(inquiry);
    update();
    return () => observer.disconnect();
  }, []);
  return (
    <>
      <a className="skip" href="#main">
        К содержанию
      </a>
      <Header {...motion} />
      <main id="main">
        <section className="hero" aria-labelledby="hero-title">
          <div className="hero-main">
            <div className="wrap hero-grid">
              <div className="hero-copy">
                <h1 id="hero-title">
                  <span className="kicker">
                    <i />
                    Выездной бар в Алматы.
                  </span>{' '}
                  <span className="hero-title">
                    Маленький <br />
                    бар.{' '}
                    <em>
                      Большой{' '}
                      <br />
                      вечер.
                    </em>
                  </span>
                </h1>
                <p>
                  Соберите гостей у своей барной стойки. Тёплая подсветка и пиво Fire Bat Brewery
                  на кране — прямо на вашей площадке.
                  <a className="hero-offer" href="#birthday">
                    Ко дню рождения ещё −{birthday.percent}% <Icon name="down" size={15} />
                  </a>
                </p>
                <div className="hero-actions">
                  <a className="primary" href="#inquiry">
                    Подготовить запрос <Icon name="diagonal" size={17} />
                  </a>
                  <a className="text-link" href="#packages">
                    К пакетам <Icon name="down" size={16} />
                  </a>
                </div>
              </div>
              <Stats compact />
              <Stage moving={motion.moving} />
            </div>
          </div>
          <Stats />
        </section>
        <Packages selected={selected} select={selectPackage} setPromo={setPromo} />
        <Beer />
        <Atmosphere />
        <section className="why">
          <div className="wrap why-grid">
            <div>
              <p className="kicker">Почему MINI BAR</p>
              <h2>
                Своя точка <em>встречи.</em>
              </h2>
            </div>
            <div>
              <h3>Стойка с характером</h3>
              <p>
                Деревянные рейки, мягкий свет и кремовая колонна — детали той самой стойки, которую вы видите
                на фото.
              </p>
            </div>
            <div>
              <h3>Понятный выбор</h3>
              <p>Два пакета с указанной ценой, временем и объёмом. Выбор сорта обсуждается отдельно.</p>
            </div>
            <div>
              <h3>Под вашу площадку</h3>
              <p>
                День рождения, свадьба или корпоратив — заранее обсудим место, формат обслуживания и условия
                выезда.
              </p>
            </div>
          </div>
        </section>
        <Details />
        <Inquiry selected={selected} select={selectPackage} promo={promo} setPromo={setPromo} />
      </main>
      <footer>
        <div className="wrap footer-row">
          <Logo />
          <p>Мобильный бар в аренду · Алматы</p>
          {analyticsAvailable && <AnalyticsChoice />}
          <a href="#top">Наверх ↑</a>
        </div>
      </footer>
      {showBar && (whatsappUrl || phoneUrl) && (
        <aside className="contact-dock" aria-label="Быстрая связь с MINI BAR">
          {whatsappUrl && (
            <a className="dock-chat" href={whatsappUrl} target="_blank" rel="noreferrer" onClick={() => trackGoal('contact_whatsapp')}>
              <span className="dock-icon"><Icon name="chat" size={23} /></span>
              <span>
                <small>Есть вопросы?</small>
                <strong>Написать в WhatsApp</strong>
              </span>
            </a>
          )}
          {phoneUrl && (
            <a className="dock-call" href={phoneUrl} aria-label="Позвонить по телефону в MINI BAR" onClick={() => trackGoal('contact_phone')}>
              <Icon name="phone" size={18} /> <span>Позвонить</span>
            </a>
          )}
        </aside>
      )}
    </>
  );
}
