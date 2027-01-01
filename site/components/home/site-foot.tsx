const GITHUB = 'https://github.com/RavaniRoshan/refweir';

/** Plain, honest footer: source documents and license only. */
export function SiteFoot() {
  return (
    <footer className="bp-foot">
      <div className="bp-wrap bp-foot__inner">
        <span>Refweir · Apache-2.0 · v0.7.0 · self-hosted</span>
        <div className="bp-foot__links">
          <a href={`${GITHUB}/blob/main/THREAT_MODEL.md`} target="_blank" rel="noreferrer">Threat model</a>
          <a href={`${GITHUB}/blob/main/CLAIMS.md`} target="_blank" rel="noreferrer">Claims</a>
          <a href={`${GITHUB}/blob/main/LAUNCH_READINESS.md`} target="_blank" rel="noreferrer">Readiness</a>
          <a href={`${GITHUB}/releases`} target="_blank" rel="noreferrer">Releases</a>
          <a href={`${GITHUB}/blob/main/LICENSE`} target="_blank" rel="noreferrer">License</a>
        </div>
      </div>
    </footer>
  );
}
