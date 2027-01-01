export const REFWEIR_ASCII = `███  ████ ████ █  █ ████  ██  ███
█  █ █    █    █  █ █     ██  █  █
███  ███  ███  █  █ ███   ██  ███
█ █  █    █    █ ██ █     ██  █ █
█  █ ████ █    █  █ ████  ██  █  █`;

/** Block-pixel ASCII wordmark — the brand identity is its own monospace art. */
export function AsciiWordmark({ dark = false }: { dark?: boolean }) {
  return (
    <span
      className={dark ? 'mp-wordmark mp-wordmark--dark' : 'mp-wordmark'}
      role="img"
      aria-label="Refweir"
    >
      {REFWEIR_ASCII}
    </span>
  );
}
