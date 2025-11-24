const csvToRows = (text) => {
  const lines = text.split(/\r?\n/).filter(l => l.trim().length);
  const headers = lines[0].split(',').map(h => h.trim());
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = []; let cur = ''; let inQ = false; const s = lines[i];
    for (let ch of s) {
      if (ch === '"') { inQ = !inQ; continue; }
      if (ch === ',' && !inQ) { cols.push(cur); cur = ''; } else { cur += ch; }
    }
    cols.push(cur);
    const obj = {};
    headers.forEach((h, idx) => obj[h] = (cols[idx] || '').trim());
    rows.push(obj);
  }
  return rows;
};

module.exports = { csvToRows };

