export type HighlightTone = "yellow" | "pink" | "blue" | "green";

type HeadingLine = {
  text: string;
  tone?: HighlightTone;
};

export function HighlightedHeading({
  as: Tag,
  lines,
  align = "start",
}: {
  as: "h1" | "h2";
  lines: HeadingLine[];
  align?: "start" | "center";
}) {
  return (
    <Tag className={`highlighted-heading highlighted-heading--${align}`} aria-label={lines.map((line) => line.text).join(" ")}>
      {lines.map((line, index) => (
        <span className="highlighted-heading__line" aria-hidden="true" key={`${line.text}-${index}`}>
          {line.tone ? <mark className={`headline-highlight headline-highlight--${line.tone}`}>{line.text}</mark> : line.text}
        </span>
      ))}
    </Tag>
  );
}
