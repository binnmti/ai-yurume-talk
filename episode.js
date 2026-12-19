// episodes/N.md を読む。先頭が属性、次が概要、あとは Show Notes と Chapters
export function parseEpisode(number, text) {
  const [, head, body] = text.replaceAll('\r\n', '\n').match(/^---\n(.*?)\n---\n(.*)$/s);
  const attributes = Object.fromEntries(head.split('\n').map(line => {
    const at = line.indexOf(': ');
    return [line.slice(0, at), line.slice(at + 2)];
  }));
  const [summary, notes, chapters] = body.split(/^## (?:Show Notes|Chapters)$/m);
  return {
    ...attributes,
    number,
    bytes: Number(attributes.bytes),
    summary: summary.trim(),
    notes: items(notes).map(parseNote),
    chapters: items(chapters).map(parseChapter),
  };
}

const items = section => section.trim().split('\n').map(line => line.replace(/^- /, ''));

function parseNote(item) {
  const link = item.match(/^\[(.+)\]\((\S+)\)$/);
  return link ? { text: link[1], url: link[2] } : { text: item };
}

function parseChapter(item) {
  const [, time, title] = item.match(/^([\d:]+) (.+)$/);
  return { time, title, seconds: toSeconds(time) };
}

export const toSeconds = time => time.split(':').reduce((total, part) => total * 60 + Number(part), 0);
