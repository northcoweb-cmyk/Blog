// Editorial touches for long articles, shared by the browser and the server:
// a pull quote lifted from the text, and an "In this story" list of sections.

const strip = (h) => h.replace(/<[^>]+>/g, '');

/** Adds a pull quote about 40% of the way in, using the best quote in the article. */
export function withPullQuote(html) {
  const blocks = String(html).split('\n');
  const paras = blocks.map((b, i) => [b, i]).filter(([b]) => b.startsWith('<p>'));
  if (paras.length < 6) return html;
  let best = null;
  for (const [b, i] of paras) {
    for (const m of strip(b).matchAll(/“([^”]{60,240})”/g)) {
      // Prefer a full sentence of 80–180 characters from the middle of the piece.
      const q = m[1].trim();
      const score = (q.length >= 80 && q.length <= 180 ? 2 : 1) + (i > blocks.length * 0.2 && i < blocks.length * 0.8 ? 1 : 0);
      if (!best || score > best.score) best = { q, i, score };
    }
  }
  if (!best) return html;
  // Short form: first sentence or two, so it reads as a quote, not a paragraph.
  const sentences = best.q.match(/[^.!?]+[.!?]+/g) || [best.q];
  let q = '';
  for (const s of sentences) {
    if ((q + s).length > 170 && q) break;
    q += s;
  }
  const at = paras[Math.floor(paras.length * 0.4)][1];
  const target = Math.abs(at - best.i) < 2 ? paras[Math.min(paras.length - 1, Math.floor(paras.length * 0.6))][1] : at;
  blocks.splice(target + 1, 0, `<blockquote class="pull"><p>“${q.trim()}”</p></blockquote>`);
  return blocks.join('\n');
}

/** "In this story" links, when an article has at least three sections. */
export function tocHtml(html) {
  const heads = [...String(html).matchAll(/<h2 id="([^"]+)">([\s\S]*?)<\/h2>/g)].map((m) => [m[1], strip(m[2])]);
  if (heads.length < 3) return '';
  return `<nav class="toc" aria-label="In this story"><div class="toc-t">In this story</div><ol>${heads.map(([id, t]) => `<li><a href="#${id}">${t}</a></li>`).join('')}</ol></nav>`;
}
