import { strFromU8, unzipSync } from 'fflate';

// For tests only: reads back what writeWorkbook wrote (a sheet's merges, frozen rows and cell values; the first unless
// `sheet` says which, from 1), from
// the file's XML, so a test checks the file itself and not the library's idea of it.

const unescape = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');

export function readBack(bytes: Uint8Array, sheet = 1) {
  const files = unzipSync(bytes);
  const text = (name: string) => (files[name] ? strFromU8(files[name]) : '');
  const sheetXml = text(`xl/worksheets/sheet${sheet}.xml`);
  const strings = [...text('xl/sharedStrings.xml').matchAll(/<si>(?:<t[^>]*>([\s\S]*?)<\/t>)?<\/si>/g)].map(m => unescape(m[1] ?? ''));
  const cells: Record<string, string | number> = {};
  for (const m of sheetXml.matchAll(/<c r="([A-Z]+\d+)"([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
    const v = /<v>([\s\S]*?)<\/v>/.exec(m[3] ?? '')?.[1];
    if (v === undefined) continue;
    cells[m[1]] = /\bt="s"/.test(m[2]) ? strings[Number(v)] : Number(v);
  }
  return {
    sheetNames: [...text('xl/workbook.xml').matchAll(/<sheet [^>]*name="([^"]*)"/g)].map(m => unescape(m[1])),
    merges: [...sheetXml.matchAll(/<mergeCell ref="([^"]+)"/g)].map(m => m[1]),
    frozenRows: Number(/<pane [^>]*ySplit="(\d+)"[^>]*state="frozen"/.exec(sheetXml)?.[1] ?? 0),
    cells,
  };
}
