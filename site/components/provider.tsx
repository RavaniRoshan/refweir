'use client';

import SearchDialog from '@/components/search';
import { RootProvider } from 'fumadocs-ui/provider/next';
import type { ReactNode } from 'react';

/* Dark by default across the whole site. Fumadocs' theme switch still allows
   an explicit light choice, but the device preference no longer forces light.
   The forge in web/ keeps its own System/Light/Dark control. */
const theme = {
  defaultTheme: 'dark',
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
