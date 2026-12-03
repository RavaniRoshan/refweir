import { asset } from '@/lib/asset';

const RepoUrl = 'https://github.com/RavaniRoshan/refweir';
const GitHubUrl = 'https://github.com/RavaniRoshan';
const XUrl = 'https://x.com/RoshanAIs';

/**
 * Compact editorial maintainer block: preserves the duotone portrait and a
 * concise statement of why Refweir was built without overshadowing the product
 * demonstration.
 */
export function Team() {
  return (
    <section className="rw-team" id="team" aria-labelledby="team-title">
      <div className="rw-shell">
        <div className="rw-team__card">
          <div className="rw-team__frame">
            <img
              src={asset('/team/roshan.jpg')}
              alt="Roshan Ravani, maintainer of Refweir"
              width={460}
              height={460}
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="rw-team__content">
            <h2 className="rw-team__title" id="team-title">
              Why Refweir was built
            </h2>
            <p className="rw-team__bio">
              Refweir started from one question: what does it take to let a coding agent push to a
              real Git repository while keeping merge authority with a human reviewer? Roshan
              Ravani builds agent runtimes and keeps the source code, release status, and claims
              ledger together in one repository.
            </p>
            <div className="rw-team__meta">
              <span className="rw-team__name">Roshan Ravani</span>
              <span className="rw-team__role">Maintainer · Apache-2.0</span>
            </div>
            <ul className="rw-team__links">
              <li>
                <a href={RepoUrl} target="_blank" rel="noreferrer">
                  Refweir repository
                </a>
              </li>
              <li>
                <a href={GitHubUrl} target="_blank" rel="noreferrer">
                  GitHub profile
                </a>
              </li>
              <li>
                <a href={XUrl} target="_blank" rel="noreferrer">
                  X
                </a>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
