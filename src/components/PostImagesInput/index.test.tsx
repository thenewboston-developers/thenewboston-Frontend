import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {MAX_POST_IMAGES} from 'constants/general';
import {PostImageDraft} from 'types';

import PostImagesInput, {PostImagesInputProps} from '.';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const makeImages = (count: number): PostImageDraft[] =>
  Array.from({length: count}, (_, index) => ({
    id: index + 1,
    key: `image-${index + 1}`,
    url: `/media/${index + 1}.png`,
  }));

let container: HTMLDivElement;
let root: Root;

const button = (label: string) => container.querySelector(`button[aria-label="${label}"]`) as HTMLButtonElement;

const render = (props: Partial<PostImagesInputProps>) => {
  const allProps: PostImagesInputProps = {
    images: makeImages(3),
    onAddClick: jest.fn(),
    onMove: jest.fn(),
    onRemove: jest.fn(),
    uploadProgress: null,
    ...props,
  };
  act(() => root.render(<PostImagesInput {...allProps} />));
  return allProps;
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

describe('PostImagesInput', () => {
  it('shows the images in order with the place of each', () => {
    render({});

    expect(Array.from(container.querySelectorAll('img')).map((image) => image.getAttribute('src'))).toEqual([
      '/media/1.png',
      '/media/2.png',
      '/media/3.png',
    ]);
    expect(container).toHaveTextContent('123');
  });

  it('moves an image one place with its arrows, which stop at the ends', () => {
    const {onMove} = render({});

    act(() => button('Move image 2 earlier').click());
    act(() => button('Move image 2 later').click());

    expect((onMove as jest.Mock).mock.calls).toEqual([
      ['image-2', 0],
      ['image-2', 2],
    ]);
    expect(button('Move image 1 earlier')).toBeDisabled();
    expect(button('Move image 3 later')).toBeDisabled();
  });

  it('removes an image and offers to add more until the post is full', () => {
    const {onAddClick, onRemove} = render({});

    act(() => button('Remove image 2').click());
    act(() => button('Add images').click());

    expect(onRemove).toHaveBeenCalledWith('image-2');
    expect(onAddClick).toHaveBeenCalledTimes(1);

    render({images: makeImages(MAX_POST_IMAGES)});
    expect(button('Add images')).toBeNull();
  });

  it('has nothing to order or number with a single image', () => {
    render({images: makeImages(1)});

    expect(container.querySelector('[data-move]')).toBeNull();
    expect(container).not.toHaveTextContent('1');
  });

  it('renders nothing without images when the form has its own button to add them', () => {
    render({images: []});

    expect(container).toBeEmptyDOMElement();
  });

  it('locks every control while the form is submitted', () => {
    render({disabled: true});

    expect(Array.from(container.querySelectorAll('button')).every((element) => element.disabled)).toBe(true);
  });

  it('comes with its own button, picker and count for a form without them', () => {
    const onAdd = jest.fn();
    render({images: [], onAdd, onAddClick: undefined});

    expect(container).toHaveTextContent('Add images');
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(['image'], 'photo.png', {type: 'image/png'});
    Object.defineProperty(input, 'files', {configurable: true, value: [file]});
    act(() => {
      input.dispatchEvent(new Event('change', {bubbles: true}));
    });
    expect(onAdd).toHaveBeenCalledWith([file]);

    render({onAdd, onAddClick: undefined});
    expect(container).toHaveTextContent(`3 of ${MAX_POST_IMAGES} images`);

    render({onAdd, onAddClick: undefined, uploadProgress: {current: 2, key: 'image-2', total: 3}});
    expect(container).toHaveTextContent('Uploading image 2 of 3...');
  });

  it('marks the image that could not be uploaded', () => {
    render({failedImageKey: 'image-2'});

    expect(container.querySelectorAll('[title="This image could not be uploaded"]')).toHaveLength(1);
  });
});
