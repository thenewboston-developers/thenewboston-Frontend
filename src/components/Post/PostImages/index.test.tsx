import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {PostImage} from 'types';

import PostImages from './index';

const mockFullScreenImageModal = jest.fn();

jest.mock('modals/FullScreenImageModal', () => ({
  __esModule: true,
  default: (props: {images: string[]; initialIndex?: number}) => {
    mockFullScreenImageModal(props);
    return null;
  },
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;

const makeImages = (count: number): PostImage[] => {
  return Array.from({length: count}, (_, index) => ({id: index + 1, image: `https://example.test/${index + 1}.png`}));
};

const renderImages = (count: number) => {
  act(() => {
    root.render(<PostImages images={makeImages(count)} />);
  });
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('PostImages', () => {
  it('renders nothing for a post without images', () => {
    renderImages(0);

    expect(container.innerHTML).toBe('');
  });

  it('keeps legacy uploads without a preview or dimensions viewable', () => {
    renderImages(1);

    expect(container.querySelectorAll('button')).toHaveLength(0);
    expect(container.querySelector('img[role="button"]')?.getAttribute('src')).toBe('https://example.test/1.png');
    expect(container.querySelector('img')).not.toHaveAttribute('width');
    expect(container.querySelector('img')).not.toHaveAttribute('height');
    const preview = container.querySelector('img')!;
    expect(preview).toHaveStyle('object-fit: contain');
    // jsdom does not include aspect-ratio in computed styles. Inspect the rule applied to this image.
    const rules = Array.from(document.styleSheets).flatMap((sheet) => Array.from(sheet.cssRules));
    expect(
      rules.some(
        (rule) =>
          rule instanceof CSSStyleRule &&
          preview.matches(rule.selectorText) &&
          rule.style.getPropertyValue('aspect-ratio').replace(/\s/g, '') === '4/3',
      ),
    ).toBe(true);
  });

  it('reserves the original proportions and falls back to the original if the preview fails', () => {
    const image = {height: 1024, id: 4, image: '/full.jpg', thumbnail: '/small.webp', width: 1536};
    act(() => root.render(<PostImages images={[image]} />));
    const preview = container.querySelector('img')!;
    expect(preview).toHaveAttribute('width', '1536');
    expect(preview).toHaveAttribute('height', '1024');
    expect(preview).toHaveAttribute('loading', 'lazy');
    expect(preview).toHaveAttribute('src', '/small.webp');
    act(() => {
      preview.dispatchEvent(new Event('error'));
    });
    expect(preview).toHaveAttribute('src', '/full.jpg');
  });

  it('defers grid previews and opens the originals in the viewer', () => {
    const images = makeImages(3).map((image) => ({...image, thumbnail: `/preview-${image.id}.webp`}));
    act(() => root.render(<PostImages images={images} />));
    const tile = container.querySelectorAll('button')[1];
    expect(tile.querySelector('img')).toHaveAttribute('src', '/preview-2.webp');
    expect(tile.querySelector('img')).toHaveAttribute('loading', 'lazy');
    act(() => tile.click());
    expect(mockFullScreenImageModal).toHaveBeenLastCalledWith(
      expect.objectContaining({images: images.map(({image}) => image), initialIndex: 1}),
    );
  });

  it('shows the preview at the size of the picture, and the original full screen', () => {
    const image = {...makeImages(1)[0], height: 600, thumbnail: 'https://example.test/preview.webp', width: 800};
    act(() => root.render(<PostImages images={[image]} />));

    const picture = container.querySelector('img')!;
    expect(picture.getAttribute('src')).toBe(image.thumbnail);
    act(() => picture.click());
    expect(mockFullScreenImageModal).toHaveBeenLastCalledWith(expect.objectContaining({images: [image.image]}));
  });

  it('shows up to four images as tiles and counts the rest on the last tile', () => {
    renderImages(3);
    expect(container.querySelectorAll('button')).toHaveLength(3);
    expect(container.textContent).toBe('');

    renderImages(6);
    const tiles = Array.from(container.querySelectorAll('button'));
    expect(tiles.map((tile) => tile.querySelector('img')?.getAttribute('src'))).toEqual(
      [1, 2, 3, 4].map((id) => `https://example.test/${id}.png`),
    );
    expect(tiles.map((tile) => tile.textContent)).toEqual(['', '', '', '+2']);
    expect(tiles[3].getAttribute('aria-label')).toBe('View image 4 of 6');
  });

  it('opens the viewer with every image at the image that was clicked', () => {
    renderImages(6);
    expect(mockFullScreenImageModal).not.toHaveBeenCalled();

    act(() => {
      container.querySelectorAll('button')[1].click();
    });

    expect(mockFullScreenImageModal).toHaveBeenLastCalledWith(
      expect.objectContaining({images: makeImages(6).map(({image}) => image), initialIndex: 1}),
    );
  });
});
