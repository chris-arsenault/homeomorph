import { useEffect, useState } from "react";
import type { BanterLine } from "../content/story";
import { exchange, inspect, type markers } from "../game/incidental";
import type { Session } from "../game/types";
import type { MissionReading } from "./MissionStory";

export function useMissionPresentation(session: Session, onChange: (session: Session) => void) {
  const [reading, setReading] = useState<MissionReading | null>(null);
  const [lines, setLines] = useState<BanterLine[]>([]);
  const [line] = lines;
  useEffect(() => {
    if (!line) return;
    const timer = window.setTimeout(
      () => setLines(lines.slice(1)),
      Math.max(3000, 1000 + line.text.length * 44)
    );
    return () => window.clearTimeout(timer);
  }, [line, lines]);

  function update(next: Session) {
    const heard = next.chatter[session.mission];
    const isNew = heard && heard !== session.chatter[session.mission];
    setLines(isNew ? exchange(next, heard) : []);
    setReading(null);
    onChange(next);
  }

  function show(next: MissionReading | null) {
    setReading(next);
    setLines([]);
  }

  function readFind(find: ReturnType<typeof markers>[number]) {
    update(inspect(session, find.page.id));
    show({ kind: "find", page: find.page });
  }

  function readBriefing() {
    show({ kind: "briefing" });
  }

  function closeReading() {
    show(null);
  }

  return { reading, line, readFind, readBriefing, closeReading, update };
}
