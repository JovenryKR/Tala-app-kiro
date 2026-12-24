/** Quotes a value and stops spreadsheet programs from running it as a formula. */
export const cell = (v: unknown): string => { let s = v === null || v === undefined ? '' : String(v); if (/^\s*[=+\-@＝＋－＠]|^[\t\r]/.test(s)) s = `'${s}`; return `"${s.replace(/"/g, '""')}"`; };
export const csv = (head: string[], rows: unknown[][]): string => '\ufeff' + [head, ...rows].map(r => r.map(cell).join(',')).join('\r\n') + '\r\n';
