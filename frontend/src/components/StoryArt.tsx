import { useEffect, useState } from "react";
import type { Passage } from "@yarnomancy/campaign";
import { story } from "../content/story";

export function ArtRegion({
  part,
  alt,
  size,
}: Readonly<{ part: Passage; alt: string; size: readonly [number, number] }>) {
  const [width, height] = size;
  const [x, y, w, h] = part.crop?.length ? part.crop : [0, 0, 100, 100];
  const region = [(x * width) / 100, (y * height) / 100, (w * width) / 100, (h * height) / 100];
  return (
    <svg viewBox={region.join(" ")} preserveAspectRatio="none" role="img" aria-label={alt}>
      <image
        href={story.assets[part.art!]}
        width={width}
        height={height}
        preserveAspectRatio="none"
      />
    </svg>
  );
}

function CroppedIllustration({ part }: Readonly<{ part: Passage }>) {
  const src = story.assets[part.art!];
  const [size, setSize] = useState<readonly [number, number] | null>(null);
  useEffect(() => {
    const image = new Image();
    image.onload = () => setSize([image.naturalWidth, image.naturalHeight]);
    image.src = src;
    return () => {
      image.onload = null;
    };
  }, [src]);
  return size ? <ArtRegion part={part} alt={part.alt ?? ""} size={size} /> : null;
}

export function StoryArt({ part, className }: Readonly<{ part: Passage; className: string }>) {
  if (part.crop?.length)
    return (
      <div className={className}>
        <CroppedIllustration key={part.art} part={part} />
      </div>
    );
  return <img className={className} src={story.assets[part.art!]} alt={part.alt ?? ""} />;
}
