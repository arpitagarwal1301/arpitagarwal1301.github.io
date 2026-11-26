import { milestones, person, projects } from "../content";
import { Chevron } from "../components/icons";

/** The same content as the walk, as a plain page. Shown when motion is turned off, or on request. */
export default function ListView({ onWalk }: { onWalk?: () => void }) {
  return (
    <div className="list">
      <header className="list__top">
        <span className="hud__name">{person.name}</span>
        {onWalk && (
          <button className="hud__skip" onClick={onWalk}>
            Take the walk
          </button>
        )}
        <a className="pill pill--sm" href={`mailto:${person.email}`}>
          Start a project
        </a>
      </header>
      <main>
        <h1>
          {person.headline.map((line) => (
            <span key={line}>{line}</span>
          ))}
        </h1>
        <p className="list__intro">{person.intro}</p>
        <section className="list__grid" aria-label="Projects">
          {projects.map((p) => (
            <article key={p.id}>
              <div className="board__shot" data-kind={p.kind}>
                <img src={p.image} alt={`${p.name} screenshot`} loading="lazy" />
              </div>
              <h2>{p.name}</h2>
              <p className="board__line">{p.line}</p>
              <p className="board__meta">
                {p.platform}. Version {p.version}, {p.released}.
              </p>
              <a className="link" href={p.href}>
                See {p.name} <Chevron />
              </a>
            </article>
          ))}
        </section>
        <section aria-label="Career">
          <h2 className="list__h">Career</h2>
          <ul className="list__years">
            {[...milestones].reverse().map((m) => (
              <li key={m.years}>
                <b>{m.years}</b>
                <span>{m.text}</span>
              </li>
            ))}
          </ul>
        </section>
        <section className="list__end">
          <h2 className="list__h">Tell me what you want built.</h2>
          <a className="pill" href={`mailto:${person.email}`}>
            Start a project
          </a>
        </section>
      </main>
    </div>
  );
}
