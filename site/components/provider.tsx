'use client';

import SearchDialog from '@/components/search';
import { RootProvider } from 'fumadocs-ui/provider/next';
import type { ReactNode } from 'react';

/* The site now follows the device: dark by default, light for a reader whose
   system asks for it. The tokens do the work in `global.css`; this switch
   only lets Fumadocs pick the matching half of its own theme so the docs
   chrome, the search dialog and the marketing pages never disagree. The forge
   in web/ keeps its own System/Light/Dark control. */
const theme = { enableSystem: true, enableColorScheme: true } as const;

export function Provider({ children }: { children: ReactNode }) {
  return (
    <RootProvider search={{ SearchDialog }} theme={theme}>
      {children}
    </RootProvider>
  );
}
