/**
 * Xuất dữ liệu ra file CSV chuẩn UTF-8 BOM (mở trực tiếp bằng Microsoft Excel không lỗi font tiếng Việt).
 * @param {string} filename Tên file (không cần đuôi .csv)
 * @param {Array<{title: string, value: (row: any, idx: number) => any}>} columns
 * @param {Array<any>} rows
 */
export function exportToCsv(filename, columns, rows) {
  const escapeCell = (val) => {
    const str = val === null || val === undefined ? '' : String(val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const headerLine = columns.map((c) => escapeCell(c.title)).join(',');
  const dataLines = (rows || []).map((row, idx) =>
    columns.map((c) => escapeCell(typeof c.value === 'function' ? c.value(row, idx) : row?.[c.value])).join(',')
  );

  const csvContent = '\uFEFF' + [headerLine, ...dataLines].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `${filename}_${dateStamp}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
