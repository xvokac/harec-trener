// Minimalistický Markdown → HTML pro výklady (bez závislostí).
// Podporuje: odstavce, odrážky (- ), číslované seznamy (1. ), **tučně**, *kurzíva*, `kód`, [odkaz](url).

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function inline(s) {
  return esc(s)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

export function md(text) {
  if (!text) return '';
  const out = [];
  let list = null; // 'ul' | 'ol'
  const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (const block of text.split(/\n{2,}/)) {
    const lines = block.split('\n');
    const isUl = lines.every((l) => /^\s*- /.test(l));
    const isOl = lines.every((l) => /^\s*\d+\. /.test(l));
    if (isUl || isOl) {
      const tag = isUl ? 'ul' : 'ol';
      if (list !== tag) { close(); out.push(`<${tag}>`); list = tag; }
      for (const l of lines) out.push(`<li>${inline(l.replace(/^\s*(- |\d+\. )/, ''))}</li>`);
    } else {
      close();
      out.push(`<p>${lines.map(inline).join('<br>')}</p>`);
    }
  }
  close();
  return out.join('');
}

export { esc };
