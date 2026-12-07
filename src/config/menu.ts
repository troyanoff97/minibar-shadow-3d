export const packages = [
  {
    id: 'light',
    name: 'LIGHT',
    liters: 30,
    hours: 3,
    priceKzt: 220000,
    previousPriceKzt: 520000,
    description: 'Для вечера в кругу друзей или семейного праздника.',
  },
  {
    id: 'hard',
    name: 'HARD',
    liters: 50,
    hours: 4,
    priceKzt: 250000,
    previousPriceKzt: 550000,
    description: 'Ещё 20 литров и час за +30 000 ₸',
  },
] as const;
export type PackageId = (typeof packages)[number]['id'] | '';
export const money = (n: number) =>
  new Intl.NumberFormat('ru-KZ').format(n).replace(/\s/g, '\u00a0') + '\u00a0₸';
export const birthday = { percent: 10, daysBefore: 3, daysAfter: 3 };
export const discounted = (price: number) => Math.round((price * (100 - birthday.percent)) / 100);
export const beers = [
  {
    id: 'gravity',
    name: 'Light Gravity',
    style: 'Светлый лагер',
    abv: '4,0%',
    ibu: 10,
    extract: '10,0%',
    description: 'Лёгкий и освежающий. Живая карбонизация и мягкая хмелевая горчинка.',
  },
  {
    id: 'vienna',
    name: 'Vienna Lager',
    style: 'Венский лагер',
    abv: '4,5%',
    ibu: 21,
    extract: '12,0%',
    description: 'Янтарный и насыщенный. Венский светлый солод и чешский хмель.',
  },
] as const;
export const photos = [
  {
    id: 'bar-bartender',
    label: 'За стойкой',
    alt: 'Бармен за деревянной стойкой MINI BAR с подсветкой и кремовой колонной',
    width: 855,
  },
  {
    id: 'bar-playful',
    label: 'Между тостами',
    alt: 'Бармен выглядывает из-за столешницы рядом с пивным краном',
    width: 855,
  },
  {
    id: 'bar-portrait',
    label: 'Портрет у бара',
    alt: 'Участница фотосессии в платье в горох на краю стойки MINI BAR',
    width: 960,
  },
] as const;
export const faq = [
  [
    'Сколько стоит аренда выездного бара в Алматы?',
    packages
      .map((p) => p.name + ' — ' + money(p.priceKzt) + ' за ' + p.liters + ' л и ' + p.hours + ' часа.')
      .join(' ') + ' Доставка, монтаж, посуда и состав команды согласуются отдельно.',
  ],
  [
    'Как выбрать пакет для мероприятия?',
    'Начните с продолжительности вечера и нужного объёма. Сообщите примерное число гостей и формат — день рождения, корпоратив, свадьба или встреча друзей.',
  ],
  [
    'Какое пиво можно выбрать?',
    'Light Gravity и Vienna Lager от Fire Bat Brewery. Наличие сорта и возможность выбора на вашу дату уточняет бар.',
  ],
  [
    'Что подготовить на площадке?',
    'Укажите район или адрес и опишите место для стойки. Бар уточнит размеры, подключение, доступ на площадку и условия выезда.',
  ],
  [
    'Как действует скидка на день рождения?',
    'Скидка действует в день рождения, за ' +
      birthday.daysBefore +
      ' дня до дня рождения и ' +
      birthday.daysAfter +
      ' дня после. Отметьте акцию в запросе. Применимость скидки и итог подтвердит бар.',
  ],
  [
    'Когда дата считается забронированной?',
    'После того как вы согласуете с баром доступность даты, площадку, обслуживание и стоимость. Отправка запроса сама по себе не бронирует дату.',
  ],
];
