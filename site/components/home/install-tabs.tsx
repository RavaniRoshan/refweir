'use client';

import { useState } from 'react';
import { CopyCommand } from '@/components/copy-command';

const METHODS = [
  {
    id: 'curl',
    label: 'curl',
    command: 'curl -fsSL https://raw.githubusercontent.com/RavaniRoshan/refweir/main/scripts/install.sh | bash',
  },
  {
    id: 'bootstrap',
    label: 'bootstrap',
    command: 'refweird bootstrap --email admin@corp.refweir.dev --namespace acme --data-dir ./data',
  },
  {
    id: 'source',
    label: 'source',
    command: 'CGO_ENABLED=0 go build -o bin/refweird ./cmd/refweird && CGO_ENABLED=0 go build -o bin/refweir ./cmd/refweir',
  },
] as const;

/** Tabbed install strip with 2px ash underline and copyable real commands. */
export function InstallTabs() {
  const [active, setActive] = useState<string>('curl');
  const current = METHODS.find((m) => m.id === active) || METHODS[0];

  return (
    <div>
      <div className="mp-tabs" role="tablist" aria-label="Install method">
        {METHODS.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            aria-selected={active === m.id}
            onClick={() => setActive(m.id)}
            className="mp-tab mp-focus"
          >
            {m.label}
          </button>
        ))}
      </div>
      <CopyCommand command={current.command} label={`Copy the ${current.label} command`} />
    </div>
  );
}
