import { $, esc, api, initChrome, LOGO_MARK, mediaHtml, photoCard, deskCard, sectionById, fmtDate, shareButtons, signupHtml, wireSignups, ICON } from './site.js';
const slugTopic = (t) => String(t).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
import { renderMarkdown } from './md.js';
import { readingProgress } from './progress.js';
import { withPullQuote, tocHtml } from './article-format.js';

const root = $('#post');

async function main() {
  let post = window.__POST__;
  const slug = location.pathname.split('/').filter(Boolean)[1];
  const preview = new URLSearchParams(location.search).get('preview');
  // Preview mode (from the admin editor) or a page served without server rendering.
  if (preview) {
    try {
      post = JSON.parse(sessionStorage.getItem('ts-preview') || 'null');
      if (post) post.html = renderMarkdown(post.body || '');
    } catch {}
  } else if (post === undefined && slug) {
    try {
      post = (await api(`/api/posts?slug=${encodeURIComponent(slug)}`)).post;
    } catch {
      post = null;
    }
  }
  initChrome({ active: post?.section });
  if (!post) {
    root.innerHTML = `<div class="page-head" style="border:0;text-align:center;padding:60px 0"><h1 style="font-size:36px">We couldn’t find that article.</h1><p style="margin:0 auto 20px">It may have been moved or unpublished.</p><a class="btn btn-primary" href="/">Back to the front page</a></div>`;
    return;
  }
  const sec = sectionById(post.section);
  if (!preview) document.title = `${post.title} · Kelvane Club`;
  const initials = (post.author || 'K').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  const body = withPullQuote(post.html || renderMarkdown(post.body || ''));
  const isOurs = /kelvane|desk/i.test(post.author || '');
  const long = (post.title || '').length > 70;
  root.classList.add('post-v2');
  root.innerHTML = `
    ${preview ? '<div class="pill brand" style="margin-bottom:16px">Preview · not published</div>' : ''}
    <header class="post-head">
      <div class="crumbs"><a href="/">Home</a> / <a href="/section/${esc(post.section)}">${esc(sec.long)}</a></div>
      <div class="post-kicker"><span class="chip solid">${esc(sec.long)}</span><span class="orig">Kelvane Club Original</span></div>
      <h1 class="${long ? 'long' : ''}">${esc(post.title)}</h1>
      ${post.dek ? `<p class="dek">${esc(post.dek)}</p>` : ''}
      <div class="byline">${isOurs ? `<div class="avatar logo-av" aria-hidden="true">${LOGO_MARK}</div>` : `<div class="avatar" aria-hidden="true">${esc(initials)}</div>`}<div><div class="who">${esc(post.author || 'Kelvane Club')}</div><div class="when">${fmtDate(post.publishedAt || post.updatedAt)} · ${post.readingTime || 3} min read</div></div><div class="share">${shareButtons(location.origin + '/p/' + post.slug, post.title)}</div></div>
    </header>
    ${post.cover?.url ? `<figure class="post-cover">${mediaHtml({ ...post, id: post.slug })}${post.cover.credit || post.cover.alt ? `<figcaption>${esc(post.cover.alt || '')}${post.cover.credit ? `${post.cover.alt ? ' · ' : ''}Image: ${esc(post.cover.credit)}` : ''}</figcaption>` : ''}</figure>` : ''}
    <div class="post-body">
      ${tocHtml(body)}
      <div class="prose">${body}</div>
      <div class="post-end" aria-hidden="true"><span></span></div>
      ${post.sourceStory?.source ? `<div class="src-line"><span class="dot"></span><span>Source: reporting by <b>${esc(post.sourceStory.source)}</b>.</span></div>` : ''}
      ${post.aiAssisted ? `<p class="meta" style="margin-top:16px">Drafted with AI assistance and reviewed by the Kelvane Club desk.</p>` : ''}
      ${post.tags?.length ? `<div class="tags" style="margin:24px 0">${post.tags.map((t) => `<a href="/topic/${esc(slugTopic(t))}">${esc(t)}</a>`).join('')}</div>` : ''}
      <div id="subscribe">${signupHtml()}</div>
    </div>`;
  wireSignups(root);
  readingProgress(root);

  try {
    const news = await api('/api/news?limit=12');
    const more = news.stories.filter((x) => x.image).slice(0, 6);
    if (more.length) $('#more').innerHTML = `<div class="keep-reading"><div class="sec-head"><h2><span class="bar"></span>Keep reading</h2><a class="more" href="/">Top stories ${ICON.arrow}</a></div><div class="cards-3">${more.map(photoCard).join('')}</div></div>`;
  } catch {}
}

main();
