/** English text → translated text. */
export type PhraseMap = Record<string, string>;

/** Replaces {0}, {1}, … with values. */
export function fillText(text: string, values: unknown[]): string {
    return values.length === 0 ? text : text.replace(/\{(\d+)\}/g, (match, index: string) => (Number(index) in values ? String(values[Number(index)]) : match));
}
