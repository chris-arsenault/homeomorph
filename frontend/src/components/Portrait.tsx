import { story } from "../content/story";
import "./Portrait.css";
export function Portrait({ id }: Readonly<{ id: string }>) {
  const art = story.character(id)?.portrait;
  return art ? <img className="portrait" src={story.assets[art]} alt="" /> : null;
}
