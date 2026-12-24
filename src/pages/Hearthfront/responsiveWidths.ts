/** Content-width breakpoints without CSS layout containment, which would trap fixed dialogs and drag previews. */
const widths = [
  360, 370, 400, 420, 440, 480, 500, 520, 560, 600, 620, 640, 641, 650, 680, 700, 740, 741, 760, 761, 800, 850, 900,
  980, 1000, 1050, 1100, 1120, 1150, 1200, 1450, 1451, 1500,
];
export function observeGameWidth(element: HTMLElement): () => void {
  const update = () => {
    const {width} = element.getBoundingClientRect();
    element.setAttribute(
      'data-hf-width',
      widths
        .map((point) => (width <= point ? 'max' + point : ''))
        .concat(widths.map((point) => (width >= point ? 'min' + point : '')))
        .filter(Boolean)
        .join(' '),
    );
  };
  update();
  if (typeof ResizeObserver === 'undefined') {
    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }
  const observer = new ResizeObserver(update);
  observer.observe(element);
  return () => observer.disconnect();
}
