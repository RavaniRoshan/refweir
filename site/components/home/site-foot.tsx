const GITHUB = 'https://github.com/RavaniRoshan/refweir';

/** Manpage footer: 5-up hairline-separated link grid + copyright row. */
export function SiteFoot() {
  return (
    <footer className="mp-foot">
      <div className="mp-wrap">
        <nav aria-label="Footer" className="mp-foot__grid">
          <a href={`${GITHUB}`} target="_blank" rel="noreferrer">GitHub</a>
          <a href="/docs/">Docs</a>
          <a href="/changelog/">Changelog</a>
          <a href={`${GITHUB}/releases`} target="_blank" rel="noreferrer">Releases</a>
          <a href={`${GITHUB}/blob/main/CLAIMS.md`} target="_blank" rel="noreferrer">Claims</a>
        </nav>
        <div className="mp-foot__bottom">
          <span>©2026 Refweir · Apache-2.0 · v0.7.0</span>
          <div>
            <a href={`${GITHUB}/blob/main/THREAT_MODEL.md`} target="_blank" rel="noreferrer">Threat model</a>
            {' · '}
            <a href={`${GITHUB}/blob/main/LAUNCH_READINESS.md`} target="_blank" rel="noreferrer">Readiness</a>
            {' · '}
            <a href={`${GITHUB}/blob/main/LICENSE`} target="_blank" rel="noreferrer">License</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
