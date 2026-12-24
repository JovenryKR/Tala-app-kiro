declare module 'fontkit' {
  export interface Font { unitsPerEm: number; ascent: number; hasGlyphForCodePoint(c: number): boolean; layout(s: string): { advanceWidth: number } }
  export function openSync(path: string): Font;
}
