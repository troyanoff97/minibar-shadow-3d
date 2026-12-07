const paths = {
  arrow: 'M4 12h15m-6-6 6 6-6 6',
  diagonal: 'M6 18 18 6M6 6h12v12',
  down: 'M12 4v16m-6-6 6 6 6-6',
  pin: 'M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Zm-5 0a2 2 0 1 1-4 0 2 2 0 0 1 4 0Z',
  motion: 'M3 12h3l2-6 4 12 3-13 3 7h3',
  menu: 'M3 7h18M3 16h18',
  close: 'm5 5 14 14M19 5 5 19',
  cube: 'm12 2 9 5v10l-9 5-9-5V7l9-5Zm0 10 9-5M3 7l9 5v10',
  photo: 'M3 5h18v15H3zM3 16l6-6 4 4 3-3 5 5',
  chat: 'M21 11.5a8.5 8.5 0 0 1-12.7 7.4L3 20.5l1.5-5.2A8.5 8.5 0 1 1 21 11.5ZM8 10h8m-8 4h5',
  phone: 'M6.6 3.5H4.5A1.5 1.5 0 0 0 3 5.2 18 18 0 0 0 18.8 21a1.5 1.5 0 0 0 1.7-1.5v-2.3a1 1 0 0 0-.8-1l-3.7-.9a1 1 0 0 0-1 .3l-1.5 1.5a14 14 0 0 1-6.6-6.6l1.5-1.6a1 1 0 0 0 .3-1l-1-3.6a1 1 0 0 0-1.1-.8Z',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9-5v5l4 2',
  glass: 'M6 3h12l-2 17H8L6 3Zm1 5h10',
  ticket: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4V5Zm11 2v2m0 2v2m0 2v2',
  plus: 'M4 12h16m-8-8v16',
  check: 'm4 12 5 5L20 6',
};
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Logo() {
  return (
    <a className="logo" href="#top" aria-label="MINI BAR, в начало">
      <span className="logo-mark" aria-hidden="true">
        <i />
        <i />
        <i />
        <i />
      </span>
      MINI BAR<span className="logo-dot">.</span>
    </a>
  );
}
