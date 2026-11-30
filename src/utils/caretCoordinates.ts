export interface CaretCoordinates {
  // The height of a line of text
  height: number;
  left: number;
  top: number;
}

// The styles that decide where the text of a textarea wraps
const MIRRORED_PROPERTIES = [
  'border-bottom-width',
  'border-left-width',
  'border-right-width',
  'border-top-width',
  'box-sizing',
  'direction',
  'font-family',
  'font-size',
  'font-stretch',
  'font-style',
  'font-variant',
  'font-weight',
  'letter-spacing',
  'line-height',
  'padding-bottom',
  'padding-left',
  'padding-right',
  'padding-top',
  'tab-size',
  'text-align',
  'text-indent',
  'text-transform',
  'width',
  'word-spacing',
];

/**
 * Where a character of a textarea is drawn, measured from the top left corner of the textarea when it is scrolled to
 * its start. A textarea cannot report this, so the text is laid out in an invisible copy of the textarea in which the
 * character can be measured.
 */
export const getCaretCoordinates = (textarea: HTMLTextAreaElement, position: number): CaretCoordinates => {
  const computedStyle = window.getComputedStyle(textarea);
  const marker = document.createElement('span');
  const mirror = document.createElement('div');

  MIRRORED_PROPERTIES.forEach((property) => {
    mirror.style.setProperty(property, computedStyle.getPropertyValue(property));
  });

  mirror.style.left = '-9999px';
  mirror.style.overflow = 'hidden';
  mirror.style.overflowWrap = 'break-word';
  mirror.style.position = 'absolute';
  mirror.style.top = '0';
  mirror.style.visibility = 'hidden';
  mirror.style.whiteSpace = 'pre-wrap';

  mirror.textContent = textarea.value.substring(0, position);
  // The text after the character keeps a word that wraps as a whole on the line it is drawn on
  marker.textContent = textarea.value.substring(position) || '.';
  mirror.appendChild(marker);
  document.body.appendChild(mirror);

  const coordinates = {
    height: parseFloat(computedStyle.lineHeight) || (parseFloat(computedStyle.fontSize) || 16) * 1.2,
    left: marker.offsetLeft + (parseFloat(computedStyle.borderLeftWidth) || 0),
    top: marker.offsetTop + (parseFloat(computedStyle.borderTopWidth) || 0),
  };

  mirror.remove();
  return coordinates;
};
