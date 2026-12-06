import {Volume2, VolumeX} from 'lucide-react';

import * as S from '../Styles';

// Turns the game's sounds on or off. As in the other games they stay off until the player turns them on, and the
// choice is kept on this device.
const SoundToggle = ({onToggle, soundEnabled}: {onToggle: () => void; soundEnabled: boolean}) => (
  <S.SoundToggle
    aria-label="Game sound"
    aria-pressed={soundEnabled}
    onClick={onToggle}
    title={soundEnabled ? 'Turn game sound off' : 'Turn game sound on'}
    type="button"
  >
    {soundEnabled ? <Volume2 aria-hidden size={16} /> : <VolumeX aria-hidden size={16} />}
    <span>Sound {soundEnabled ? 'on' : 'off'}</span>
  </S.SoundToggle>
);

export default SoundToggle;
