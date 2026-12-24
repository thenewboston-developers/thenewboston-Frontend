import {useSyncExternalStore} from 'react';
import {Volume2, VolumeX} from 'lucide-react';

import {getSoundEnabled, setSoundEnabled, soundSupported, subscribeSound, unlockSound} from './sound';

import './sound-toggle.css';

export default function SoundToggle() {
  const enabled = useSyncExternalStore(subscribeSound, getSoundEnabled, () => false);
  const supported = soundSupported();
  const active = enabled && supported;
  return (
    <button
      type="button"
      className={`sound-toggle ${active ? 'sound-on' : 'sound-off'}`}
      aria-label="Sound effects"
      aria-pressed={active}
      title={
        supported
          ? `Sound effects ${active ? 'on — mute' : 'off — enable'}`
          : 'Sound effects are unavailable in this browser'
      }
      disabled={!supported}
      onClick={(event) => {
        setSoundEnabled(!enabled);
        if (!enabled) unlockSound(event.nativeEvent);
      }}
    >
      {active ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
      <span>Sound {active ? 'on' : 'off'}</span>
    </button>
  );
}
