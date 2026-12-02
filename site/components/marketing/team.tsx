import { asset } from '@/lib/asset';

const GitHubUrl = 'https://github.com/RavaniRoshan';
const XUrl = 'https://x.com/RoshanAIs';
const SiteUrl = 'https://roshan-s-digital-twin.vercel.app';

/**
 * One maintainer, stated plainly. Everything in this block is checkable from
 * the public profile it links to: the name, the role line, the graduation year
 * and the fact that the account and the commits are the same person. The
 * portrait is the owner's own GitHub avatar, duotoned into the band so it reads
 * as part of the page rather than a photo dropped on it.
 */
export function Team() {
  return (
    <section className="rw-team" id="team" aria-labelledby="team-title">
      <div className="rw-shell rw-team__inner">
        <div className="rw-team__head">
          <p className="rw-eyebrow rw-team__eyebrow">Who builds this</p>
          <h2 className="rw-team__title" id="team-title" data-reveal>
            Built by one person, in the open.
          </h2>
          <p className="rw-team__note" data-reveal>
            No sales team, no committee behind the roadmap. The name on the commits is the name on
            the claims ledger, and both are in the repository.
          </p>
        </div>

        <figure className="rw-team__person">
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
          <figcaption className="rw-team__caption">
            <p className="rw-team__name">Roshan Ravani</p>
            <p className="rw-team__role">
              <span className="rw-team__dot" aria-hidden="true" />
              AI systems engineer · maintainer
            </p>
            <p className="rw-team__bio">
              Roshan builds agent runtimes and the reliability layer underneath them. Refweir
              started from one question: what would it take to let an agent write to a real
              repository and still leave the merge with a human? An undergraduate graduating in
              2027, he keeps the code, the claim ledger and this page in one repository.
            </p>
            <ul className="rw-team__links">
              <li>
                <a href={GitHubUrl} target="_blank" rel="noreferrer">
                  GitHub
                </a>
              </li>
              <li>
                <a href={XUrl} target="_blank" rel="noreferrer">
                  X
                </a>
              </li>
              <li>
                <a href={SiteUrl} target="_blank" rel="noreferrer">
                  Personal site
                </a>
              </li>
            </ul>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
