// Tells what picked a card that hands something to the plot map, which treats each differently: a mouse or a pen
// carries the thing over the map, the keyboard moves it with the arrow keys, and a finger has it pinned to a spot.

import {MouseEvent, PointerEvent, useRef} from 'react';

export const usePickInput = () => {
  // The kind of pointer that last pressed among the cards. A press by a finger is followed by a click that does not
  // say so.
  const pressedWith = useRef('mouse');
  return {
    // What made a click: 'key', 'mouse', 'pen' or 'touch'. A click that no press came before was made with the
    // keyboard.
    inputOf: (event: MouseEvent) => (event.detail === 0 ? 'key' : pressedWith.current),
    // For the element that holds the cards
    onPointerDownCapture: (event: PointerEvent) => {
      pressedWith.current = event.pointerType || 'mouse';
    },
  };
};
