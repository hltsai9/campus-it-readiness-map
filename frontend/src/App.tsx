// The app shell: the Display panel (the design's tweaks) around the controller.
import { useEffect, useRef, useState } from 'react';
import { Controller } from './store/Controller';
import type { AppStorage } from './storage/types';
import { cleanTweaks, defaultTweaks, TWEAK_KEY, type Tweaks } from './domain/tweaks';
import { DisplayPanel } from './screens/DisplayPanel';
import { ServerPanel } from './screens/ServerPanel';
import { ServerStorage } from './storage/serverStorage';

function loadTweaks(): Tweaks {
  try {
    return cleanTweaks(JSON.parse(window.localStorage.getItem(TWEAK_KEY) || 'null'));
  } catch {
    return defaultTweaks();
  }
}

export interface ControllerHandle {
  state: { data: { templates?: Array<{ id: string; name: string; stages: unknown; steps: unknown }> } & Record<string, unknown> };
}

export function App({ storage, initialData }: { storage: AppStorage; initialData: unknown | null }) {
  const [tweaks, setTweaks] = useState<Tweaks>(loadTweaks);
  const ctl = useRef<ControllerHandle | null>(null);
  const [, force] = useState(0);

  useEffect(() => {
    try {
      window.localStorage.setItem(TWEAK_KEY, JSON.stringify(tweaks));
    } catch {
      /* ignore */
    }
  }, [tweaks]);

  return (
    <>
      <Controller
        ref={(c: unknown) => {
          ctl.current = c as ControllerHandle | null;
        }}
        storage={storage}
        initialData={initialData}
        {...tweaks}
      />
      {storage instanceof ServerStorage ? <ServerPanel storage={storage} /> : null}
      <DisplayPanel
        tweaks={tweaks}
        onChange={(t) => setTweaks(t)}
        onReset={() => {
          setTweaks(defaultTweaks());
          try {
            window.localStorage.removeItem(TWEAK_KEY);
          } catch {
            /* ignore */
          }
        }}
        getData={() => ctl.current?.state?.data ?? null}
        onOpen={() => force((n) => n + 1)}
      />
    </>
  );
}
