import { person } from "../content";

export default function LocalNav() {
  return (
    <header className="nav">
      <div className="nav__in">
        <a className="nav__name" href="#top">
          {person.name}
        </a>
        <nav aria-label="Sections">
          <a href="#work">Work</a>
          <a href="#about">About</a>
        </nav>
        <a className="pill pill--sm" href={`mailto:${person.email}`}>
          Start a project
        </a>
      </div>
    </header>
  );
}
