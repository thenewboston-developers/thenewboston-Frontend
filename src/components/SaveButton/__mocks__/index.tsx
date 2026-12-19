import {SavedKind} from 'types/savedItems';

// Surface tests check the item passed to the button independently of the signed-in member’s saved list.
const SaveButton = ({kind, targetId}: {kind: SavedKind; targetId: number}) => (
  <button aria-label="Save for later" data-save={`${kind}:${targetId}`} type="button" />
);

export default SaveButton;
