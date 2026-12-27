/**
 * Splits a topic's markdown in two at a section heading near its middle, so a card can sit between the halves.
 * The cut is always just before a `## ` heading that is outside a code block. A short topic, or one with fewer
 * than three such headings, is not cut: the second half comes back empty.
 */
const MIN_LENGTH = 2400;

/**
 * Cuts a topic just before the `## ` section with this heading, outside a code block. When the heading is not there (it
 * was renamed in the admin), the first half comes back empty, so a card between the halves sits above the text.
 */
export function splitBefore(markdown: string, heading: string): [string, string] {
  let inCode = false;
  let at = 0;
  for (const line of markdown.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inCode = !inCode;
    else if (!inCode && /^## /.test(line) && line.slice(3).trim() === heading) return [markdown.slice(0, at).trimEnd(), markdown.slice(at)];
    at += line.length + 1;
  }
  return ["", markdown];
}

export function splitBody(markdown: string): [string, string] {
  if (markdown.length < MIN_LENGTH) return [markdown, ""];
  const cuts: number[] = [];
  let inCode = false;
  let at = 0;
  for (const line of markdown.split("\n")) {
    if (/^\s*(```|~~~)/.test(line)) inCode = !inCode;
    else if (!inCode && /^## \S/.test(line) && at > 0) cuts.push(at);
    at += line.length + 1;
  }
  if (cuts.length < 3) return [markdown, ""];
  const middle = markdown.length * 0.42;
  const cut = cuts.reduce((best, c) => (Math.abs(c - middle) < Math.abs(best - middle) ? c : best));
  // a cut too close to either end would put the card beside the title or the last lines
  if (cut < markdown.length * 0.2 || cut > markdown.length * 0.75) return [markdown, ""];
  return [markdown.slice(0, cut).trimEnd(), markdown.slice(cut)];
}
