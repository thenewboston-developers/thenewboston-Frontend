import useTableSounds from 'components/Casino/useTableSounds';

export type {TableSounds} from 'components/Casino/useTableSounds';

export const BLACKJACK_SOUND_STORAGE_KEY = 'thenewboston.blackjack.soundEnabled';

const useSounds = () => useTableSounds(BLACKJACK_SOUND_STORAGE_KEY);

export default useSounds;
