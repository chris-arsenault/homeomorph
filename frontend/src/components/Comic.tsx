import type { Page, Passage } from "@yarnomancy/campaign";
import { names, story } from "../content/story";
import "./Comic.css";

function Frame({ part, index, title }: Readonly<{ part: Passage; index: number; title: string }>) {
  const [x, y, width, height] = part.crop?.length ? part.crop : [0, 0, 100, 100];
  const alt = part.alt || title + " · panel " + (index + 1);
  return (
    <figure className={"span-" + (part.span || 3) + " height-" + (part.height || 2)}>
      <div className="comic-frame">
        <svg
          viewBox={[x, y, width, height].join(" ")}
          preserveAspectRatio="none"
          role="img"
          aria-label={alt}
        >
          <image
            href={story.assets[part.art!]}
            width="100"
            height="100"
            preserveAspectRatio="none"
          />
        </svg>
      </div>
      <figcaption>
        <span aria-hidden="true">{index + 1}</span>
        {part.caption && <em>{part.caption}</em>}
        {part.balloons?.map((b, i) => (
          <div key={i}>
            <b>{names[b.speaker]}</b> “{b.text}”
          </div>
        ))}
      </figcaption>
    </figure>
  );
}
export function Comic({ comic }: Readonly<{ comic: Page }>) {
  return (
    <article className="comic-page" aria-label={comic.game.title}>
      {comic.parts.map((part, index) => (
        <Frame index={index} key={part.id} part={part} title={comic.game.title} />
      ))}
    </article>
  );
}
