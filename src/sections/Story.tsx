import { Icon } from '../components/Icon';
import { beers, birthday, discounted, faq, money, packages, photos, type PackageId } from '../config/menu';
import { mediaUrl } from '../lib/asset';
type PackageProps = {
  selected: PackageId;
  select: (id: PackageId) => void;
  setPromo: (promo: boolean) => void;
};
export function Packages({ selected, select, setPromo }: PackageProps) {
  return (
    <section className="section packages" id="packages">
      <div className="wrap">
        <div className="section-heading">
          <div>
            <p className="kicker">Пакеты аренды MINI BAR</p>
            <h2>
              Ваша выгода — <em>{money(packages[0].previousPriceKzt - packages[0].priceKzt)}</em>
            </h2>
          </div>
          <p>
            Скидка действует на оба пакета. Выберите, сколько пива и времени нужно для вашего праздника.
          </p>
        </div>
        <div className="package-grid">
          {packages.map((p) => (
            <article key={p.id} id={'package-' + p.id} className={'package-card ' + p.id}>
              <div className="pack-top">
                <h3>{p.name}</h3>
                <span>
                  {p.liters} л <b> / </b> {p.hours} часа
                </span>
              </div>
              <div className="pack-body">
                <p>{p.description}</p>
                <img
                  loading="lazy"
                  src={mediaUrl('crops/package-' + p.id + '-illustration.webp')}
                  width="400"
                  height="292"
                  alt=""
                />
              </div>
              <div className="pack-foot">
                <div className="pack-price">
                  <span>Было <s>{money(p.previousPriceKzt)}</s></span>
                  <strong>{money(p.priceKzt)}</strong>
                </div>
                <a href="#inquiry" aria-label={'Выбрать пакет ' + p.name} onClick={() => select(p.id)}>
                  {selected === p.id ? 'Выбран' : 'Выбрать'}{' '}
                  <Icon name={selected === p.id ? 'check' : 'arrow'} size={18} />
                </a>
              </div>
            </article>
          ))}
        </div>
        <div className="offer" id="birthday">
          <div className="discount">−{birthday.percent}%</div>
          <div>
            <h3>Скидка именинникам</h3>
            <p>
              Отмечайте в день рождения, за {birthday.daysBefore} дня до или {birthday.daysAfter} дня после.
              Выберите пакет, чтобы запросить дополнительную скидку. Цены предварительные, итог подтвердит бар.
            </p>
          </div>
          <div className="offer-links">
            {packages.map((p) => (
              <a
                key={p.id}
                href="#inquiry"
                aria-label={'Запросить ' + p.name + ' ко дню рождения за ' + money(discounted(p.priceKzt))}
                onClick={() => {
                  select(p.id);
                  setPromo(true);
                }}
              >
                <span>
                  {p.name}
                  <small>{p.liters} л · {p.hours} ч</small>
                </span>
                <strong>{money(discounted(p.priceKzt))}</strong>
                <Icon name="arrow" size={18} />
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
export function Beer() {
  return (
    <section className="section beer" id="beer">
      <div className="wrap">
        <div className="section-heading">
          <div>
            <p className="kicker">Пиво на кране</p>
            <h2>
              Два характера <em>Fire Bat.</em>
            </h2>
          </div>
          <p>Лагеры локальной пивоварни Fire Bat Brewery из Алматы. Наличие сорта уточним на вашу дату.</p>
        </div>
        <div className="beer-grid">
          {beers.map((b) => (
            <article className={'beer-card ' + b.id} key={b.id}>
              <div className="beer-art">
                <img
                  loading="lazy"
                  src={mediaUrl('web/' + b.id + '-can-cutout-480.webp')}
                  width="480"
                  height="850"
                  alt={'Этикетка сорта ' + b.name}
                />
              </div>
              <div className="beer-copy">
                <p className="style-label">{b.style}</p>
                <h3>{b.name}</h3>
                <p>{b.description}</p>
                <dl>
                  {[
                    ['Крепость', b.abv],
                    ['IBU', b.ibu],
                    ['ЭНС', b.extract],
                  ].map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            </article>
          ))}
        </div>
        <p className="fine beer-note">На фото — этикетки сортов. На мероприятии пиво подают в розлив.</p>
      </div>
    </section>
  );
}
const jokes = [
  ['diplomacy', 'Пивная дипломатия'],
  ['empty-keg', 'Менеджер по пустым кегам'],
  ['last-round', '«Ну всё, последняя»'],
  ['toast', 'Специалист по поднятию бокалов'],
  ['certificate', '«Я пережил эту вечеринку»'],
];
export function Atmosphere() {
  return (
    <section className="section gallery" id="gallery">
      <div className="wrap">
        <div className="section-heading">
          <div>
            <p className="kicker">Атмосфера</p>
            <h2>
              По эту сторону <em>стойки.</em>
            </h2>
          </div>
          <p>
            Ореховая столешница, тёплый свет и место для разговора. Рассмотрите настоящий MINI BAR на
            фотографиях.
          </p>
        </div>
        <div className="photo-grid">
          {photos.map((p) => (
            <figure key={p.id}>
              <a
                href={mediaUrl('photos/' + p.id + '.webp')}
                target="_blank"
                rel="noreferrer"
                aria-label={'Открыть фото «' + p.label + '» в новой вкладке'}
              >
                <img
                  loading="lazy"
                  width={p.width}
                  height="1280"
                  src={mediaUrl('photos/' + p.id + '.webp')}
                  srcSet={
                    mediaUrl('web/' + p.id + '-480.webp') +
                    ' 480w, ' +
                    mediaUrl('photos/' + p.id + '.webp') +
                    ' ' +
                    p.width +
                    'w'
                  }
                  sizes="(max-width: 620px) 90vw, 33vw"
                  alt={p.alt}
                />
                <span>
                  <Icon name="diagonal" size={17} />
                </span>
              </a>
              <figcaption>{p.label}</figcaption>
            </figure>
          ))}
        </div>
        <div className="character">
          <div>
            <h3>Барный юмор</h3>
            <p>Из нашего шуточного меню</p>
          </div>
          <ul>
            {jokes.map(([id, t]) => (
              <li key={id}>
                <img
                  loading="lazy"
                  src={mediaUrl('crops/service-' + id + '.webp')}
                  width="52"
                  height="42"
                  alt=""
                />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
export function Details() {
  return (
    <section className="section details" id="details">
      <div className="wrap detail-grid">
        <div>
          <p className="kicker">Условия аренды</p>
          <h2>
            Как <em>договориться.</em>
          </h2>
          <ol className="steps">
            <li>
              <strong>Выберите пакет</strong>
              <p>Прикиньте объём и продолжительность вечера.</p>
            </li>
            <li>
              <strong>Расскажите о площадке</strong>
              <p>Укажите дату, район, повод и примерное число гостей.</p>
            </li>
            <li>
              <strong>Согласуйте детали</strong>
              <p>Уточните с баром свободную дату, обслуживание, условия выезда и полную стоимость.</p>
            </li>
          </ol>
        </div>
        <div className="faq">
          <h3>Частые вопросы</h3>
          {faq.map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Icon name="plus" size={17} />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
