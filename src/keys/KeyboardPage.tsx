import { useEffect, useRef, useState } from "react";
import { contact, more, person, products } from "../content";

const SECTIONS = [...products.map((p) => p.name), more.title, "Contact"];
const outside = { target: "_blank", rel: "noopener" };

/**
 * The words are plain HTML and work without 3D. `scene.ts` then draws the sea of keys behind them
 * and shows one section at a time. It is told to stop and start again when the window changes shape.
 */
export default function KeyboardPage() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [run, setRun] = useState({ id: 0, stop: undefined as number | undefined });

  useEffect(() => {
    const life = new AbortController();
    import("./scene")
      .then(({ startScene }) =>
        startScene({
          canvas: canvas.current!,
          signal: life.signal,
          stop: run.stop,
          onReshape: (stop) => setRun((r) => ({ id: r.id + 1, stop })),
        }),
      )
      .catch((error) => {
        // No WebGL, or the download failed: lift the cover and leave the plain page.
        if (life.signal.aborted) return;
        console.warn("Showing the page without 3D.", error);
        document.body.classList.remove("live");
        document.body.classList.add("ready");
      });
    return () => life.abort();
  }, [run]);

  return (
    <>
      <canvas key={run.id} ref={canvas} id="gl" aria-hidden="true" />
      <div id="veil" />
      <div id="load" />
      <header>
        <a href="#hero" id="home" aria-label={`${person.name}, home`}>
          <b>{person.name}</b>
        </a>
        <nav aria-label="Profiles">
          <a href={person.github} {...outside}>
            GitHub
          </a>
          <a href={person.linkedin} {...outside}>
            LinkedIn
          </a>
          <a href={person.resume} {...outside}>
            Résumé
          </a>
        </nav>
      </header>
      <main>
        <section id="hero">
          <div className="pin">
            <h1>
              {person.headline[0]}
              <br />
              {person.headline[1]}
            </h1>
            <a className="go" href={`mailto:${person.email}`}>
              Email me
            </a>
          </div>
        </section>
        {products.map((p) => (
          <section key={p.id}>
            <div className="pin">
              <h2>{p.name}</h2>
              <div className="swap">
                {p.lines.map((line, i) => (
                  <p key={line} id={`${p.id}-${i}`}>
                    {line}
                  </p>
                ))}
              </div>
              <a className="go" href={p.href} {...outside}>
                {p.action}
              </a>
            </div>
          </section>
        ))}
        <section>
          <div className="pin">
            <h2>{more.title}</h2>
            <ul id="list">
              {more.items.map((item, i) => (
                <li key={item.name}>
                  {item.href ? (
                    <a href={item.href} {...outside} data-i={i}>
                      {item.name}
                      <span>{item.note}</span>
                    </a>
                  ) : (
                    <button type="button" data-i={i}>
                      {item.name}
                      <span>{item.note}</span>
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="end">
          <div className="pin">
            <h2>{contact.title}</h2>
            <p>{contact.text}</p>
            <a className="go" href={`mailto:${person.email}`}>
              {person.email}
            </a>
          </div>
        </section>
      </main>
      <div id="say" />
      <nav id="jump" aria-label="Sections">
        {SECTIONS.map((name, i) => (
          <button type="button" key={name} data-j={i + 1}>
            {name}
          </button>
        ))}
      </nav>
      <input
        id="word"
        aria-label="Type a word for the keys to spell"
        maxLength={9}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
      />
    </>
  );
}
