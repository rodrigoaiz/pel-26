export type BlankPart = { blank: false; text: string } | { blank: true; answers: string[] };

/** Divide un texto con huecos `*respuesta*` en líneas y partes. */
export function parseBlanks(text: string): BlankPart[][] {
  return text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => line.split(/\*([^*]+)\*/).map((segment, index): BlankPart => (
      index % 2 === 1
        ? { blank: true, answers: segment.split('|').map((answer) => answer.trim()) }
        : { blank: false, text: segment }
    )).filter((part) => part.blank || part.text !== ''));
}

/** Lista sin repetidos y en orden alfabético francés, para no delatar la respuesta. */
export function uniqueSorted(values: string[]) {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' }));
}

let counter = 0;
/** Identificador único dentro de la compilación. */
export function uid(prefix = 'ex') {
  counter += 1;
  return `${prefix}-${counter}`;
}
