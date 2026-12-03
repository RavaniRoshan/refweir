'use client';

import SearchDialog from '@/components/search';
import { RootProvider } from 'fumadocs-ui/provider/next';
import type { ReactNode } from 'react';

/* The public site & docs use the crisp Signal Scanner light studio palette
   (`#FFFFFF` canvas with `#2D2F46` deep indigo-slate focal surfaces). The
   embedded forge in `web/` keeps its own interactive Light/Dark switcher. */
const theme = {
  defaultTheme: 'light',
  forcedTheme: 'light',
  enableSystem: false,
  enableColorScheme: true,
} as const;

export function Provider({ children }: { children: ReactNode }) {
  return (
    <RootProvider search={{ SearchDialog }} theme={theme}>
      {children}
    </RootProvider>
  );
}
