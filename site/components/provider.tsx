'use client';

import SearchDialog from '@/components/search';
import { RootProvider } from 'fumadocs-ui/provider/next';
import type { ReactNode } from 'react';

/* The public site is light-only, the way a printed manual is. Forcing the
   theme here (rather than styling a dark variant nobody can reach) keeps the
   marketing pages, the docs and the search dialog on one surface, so a
   reader's OS preference cannot change what the brand looks like. The forge
   in web/ keeps its own System/Light/Dark control. */
const theme = { forcedTheme: 'light', enableSystem: false, enableColorScheme: true } as const;

export function Provider({ children }: { children: ReactNode }) {
  return (
    <RootProvider search={{ SearchDialog }} theme={theme}>
      {children}
    </RootProvider>
  );
}
