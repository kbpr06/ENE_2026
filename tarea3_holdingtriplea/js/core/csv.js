// Generación de CSV UTF-8 con separador punto y coma, escapado de campos
// y protección ante celdas interpretadas como fórmulas por planillas de cálculo.

const SEPARATOR = ';';

export function csvCell(value) {
  let s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  if (/[";\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(headers, rows) {
  return [headers, ...rows].map((r) => r.map(csvCell).join(SEPARATOR)).join('\r\n');
}

/** Descarga en el navegador. El BOM permite que Excel reconozca UTF-8. */
export function downloadCsv(filename, content) {
  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
