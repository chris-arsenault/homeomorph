import type { Page, Passage } from "@yarnomancy/campaign";
import { names, story } from "../content/story";
import "./Comic.css";

function balloonBox(x: number, y: number) {
  const bx = Math.max(2, Math.min(x, 70)) * 6;
  const by = Math.max(2, Math.min(y, 76)) * 4;
  return { x: bx, y: by, width: 576 - bx, height: 392 - by };
}

function Balloons({ balloons }: Readonly<{ balloons: NonNullable<Passage["balloons"]> }>) {
  if (!balloons.length) return null;
  return (
    <svg className="comic-balloons" viewBox="0 0 600 400" preserveAspectRatio="xMidYMid meet">
      {balloons.map((b, i) => {
        const box = balloonBox(b.x, b.y);
        return (
          <foreignObject key={i} x={box.x} y={box.y} width={box.width} height={box.height}>
            <div className="comic-balloon">
              <b>{names[b.speaker]}</b> “{b.text}”
            </div>
          </foreignObject>
        );
      })}
    </svg>
  );
}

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
        <span className="panel-number" aria-hidden="true">
          {index + 1}
        </span>
        {part.balloons && <Balloons balloons={part.balloons} />}
      </div>
      {part.caption && (
        <figcaption>
          <em>{part.caption}</em>
        </figcaption>
      )}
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
