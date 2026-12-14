import useTableSounds from 'components/Casino/useTableSounds';

export const LET_IT_RIDE_SOUND_STORAGE_KEY = 'thenewboston.letItRide.soundEnabled';

const useSounds = () => useTableSounds(LET_IT_RIDE_SOUND_STORAGE_KEY, {previewOnEnable: true});

export default useSounds;
