/**
 * The story wears the same bottom bar as the app.
 *
 * The story is one big hand written html file, so the bar travels inside it:
 * this module holds the markup once, and both the file on disk and the folder
 * Netlify publishes get it. Previous is where the reader already is, and the
 * other four rooms lead into the app on the same address.
 */

export const NAV_MARK = '<!-- amitumi:bottom-nav -->';

export const STORY_NAV = `${NAV_MARK}
<style>
  .at-nav {
    position: fixed;
    left: 50%;
    bottom: calc(9px + env(safe-area-inset-bottom));
    transform: translateX(-50%);
    z-index: 2147483000;
    display: none;
    grid-template-columns: repeat(5, 1fr);
    gap: 2px;
    width: min(430px, calc(100vw - 18px));
    padding: 5px;
    border-radius: 22px;
    background: rgba(253, 250, 248, 0.94);
    border: 1px solid rgba(255, 255, 255, 0.82);
    box-shadow: 0 12px 34px rgba(61, 5, 16, 0.22), inset 0 1px 0 rgba(255, 255, 255, 0.9);
    -webkit-backdrop-filter: blur(24px) saturate(190%);
    backdrop-filter: blur(24px) saturate(190%);
    font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", Roboto, system-ui, sans-serif;
    -webkit-tap-highlight-color: transparent;
  }

  @media (max-width: 860px) {
    .at-nav { display: grid; }
  }

  .at-nav a,
  .at-nav span {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2px;
    padding: 6px 1px 5px;
    border-radius: 16px;
    text-decoration: none;
    color: #9a8f8b;
    font-size: 8px;
    line-height: 1;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    font-weight: 500;
    transition: color 0.25s ease, background 0.25s ease;
  }

  .at-nav b { font-weight: 500; }

  .at-nav svg {
    width: 18px;
    height: 18px;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .at-nav a:active { color: #5e091a; }

  .at-nav .is-on {
    color: #fff6f0;
    background: linear-gradient(165deg, #b14a62, #5e091a);
    box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.32), 0 6px 16px rgba(94, 9, 26, 0.28);
  }
</style>
<nav class="at-nav" aria-label="Sections">
  <span class="is-on" aria-current="page">
    <svg viewBox="0 0 24 24"><path d="M3.8 10.2A8.4 8.4 0 1 1 6.2 18"/><path d="M3.8 4.6v5.6H9.4"/></svg>
    <b>Previous</b>
  </span>
  <a href="/app/">
    <svg viewBox="0 0 24 24"><path d="M4 10.4 12 3.6l8 6.8v8.2a1.8 1.8 0 0 1-1.8 1.8H5.8A1.8 1.8 0 0 1 4 18.6z"/><path d="M9.6 20.4v-6h4.8v6"/></svg>
    Ghor
  </a>
  <a href="/app/?room=diary">
    <svg viewBox="0 0 24 24"><path d="M4.4 5.2A1.6 1.6 0 0 1 6 3.6h4.4v16.8H6a1.6 1.6 0 0 1-1.6-1.6z"/><path d="M19.6 5.2A1.6 1.6 0 0 0 18 3.6h-4.4v16.8H18a1.6 1.6 0 0 0 1.6-1.6z"/></svg>
    Diary
  </a>
  <a href="/app/?room=dares">
    <svg viewBox="0 0 24 24"><path d="M12 3.4l2 5.1 5.4.4-4.1 3.5 1.3 5.2L12 14.9l-4.6 2.7 1.3-5.2-4.1-3.5 5.4-.4z"/></svg>
    Dares
  </a>
  <a class="at-me" href="/app/u/mimi">
    <svg viewBox="0 0 24 24"><circle cx="12" cy="8.4" r="3.8"/><path d="M4.8 20.2c.6-3.6 3.6-5.6 7.2-5.6s6.6 2 7.2 5.6"/></svg>
    Ami
  </a>
</nav>
<script>
  (function () {
    /* the face on the bar is whoever this device chose, once and for good */
    var who = 'mimi';
    try {
      var raw = localStorage.getItem('heartspace.who');
      if (raw) {
        var picked = JSON.parse(raw);
        if (picked === 'saad' || picked === 'mimi') who = picked;
      }
    } catch (err) {}
    var link = document.querySelector('.at-nav .at-me');
    if (link) link.setAttribute('href', '/app/u/' + who);
  })();
</script>`;

/** true when the bar is already inside the file */
export function hasStoryNav(html) {
  return html.includes(NAV_MARK);
}

/** put the bar in, just before the body closes */
export function withStoryNav(html) {
  if (hasStoryNav(html)) return html;
  const at = html.lastIndexOf('</body>');
  if (at < 0) return html + STORY_NAV;
  return `${html.slice(0, at)}${STORY_NAV}\n${html.slice(at)}`;
}
