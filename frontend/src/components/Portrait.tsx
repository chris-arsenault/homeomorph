import "./Portrait.css";

export function Portrait({ id }: Readonly<{ id: string }>) {
  return <span className={`portrait portrait-${id}`} aria-hidden="true" />;
}
