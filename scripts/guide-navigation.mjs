import { dirname, relative, resolve, sep } from 'node:path';

const start = '<!-- guide navigation -->';
const end = '<!-- end guide navigation -->';

// Chapters are embedded in some driver pages. Only standalone guides need
// their own breadcrumbs and section links.
export function chapterBody(text) {
  const begin = text.indexOf(start);
  if (begin === -1) return text;
  const last = text.indexOf(end, begin);
  if (last < 0) throw new Error('Missing end of guide navigation');
  return text.slice(0, begin) + text.slice(last + end.length).trimStart();
}

const plain = (title) =>
  title
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[\x60*\[\]]/g, '')
    .trim();

export function guideNavigation(file, source, core, owners, titles) {
  const text = chapterBody(source);
  const heading = text.match(/^# (.+)\n/);
  if (!heading) throw new Error('Missing guide title in ' + file);
  const path = (target) =>
    relative(dirname(file), resolve(core, target)).split(sep).join('/');
  const links = [
    '[All guides](' + path('docs/README.md') + ')',
    '[Drivers](' + path('src/integrations/README.md') + ')',
    '[Examples](' + path('examples/README.md') + ')',
  ];
  if (file !== resolve(core, 'docs/api/API.md'))
    links.push('[API reference](' + path('docs/api/API.md') + ')');

  const sections = [links.join(' · ')];
  if (owners.length && owners.length <= 4 && !file.endsWith('BRIDGES.md')) {
    const drivers = owners.map(
      ({ id }) =>
        '[' +
        plain(titles.get(id).title) +
        '](' +
        path('src/integrations/' + id + '/README.md') +
        ')',
    );
    const resources = new Set(
      owners.flatMap((m) =>
        Object.entries(m.resources).map(
          ([label, href]) => '[' + label + '](' + href + ')',
        ),
      ),
    );
    sections.push('**Driver setup** · ' + drivers.join(' · '));
    if (resources.size <= 4)
      sections.push('**External resources** · ' + [...resources].join(' · '));
  }

  const prose = text.replace(
    /^(?:~~~|\x60{3}).*?\n[\s\S]*?^(?:~~~|\x60{3})\s*$/gm,
    '',
  );
  const entries = [];
  const seen = new Set();
  for (const [, raw] of prose.matchAll(/^## (.+)$/gm)) {
    const title = plain(raw);
    if (!title || /[<>]/.test(title)) continue;
    const slug = title
      .toLowerCase()
      .replace(/[^\p{L}\p{N} _-]/gu, '')
      .replaceAll(' ', '-');
    if (!slug || seen.has(slug)) continue;
    seen.add(slug);
    entries.push('- [' + title + '](#' + slug + ')');
  }
  if (entries.length >= 4)
    sections.push(
      '<details>\n<summary>On this page</summary>\n\n' +
        entries.join('\n') +
        '\n\n</details>',
    );

  return [
    heading[0].trimEnd(),
    start + '\n' + sections.join('\n\n') + '\n' + end,
    text.slice(heading[0].length).trimStart(),
  ].join('\n\n');
}
