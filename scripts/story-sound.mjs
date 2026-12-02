/* =========================================================================
   story-sound.mjs — put the house's sounds into story/mimi.html

   The engine itself lives in public/house-sound.js and is inlined here, so
   the story stays one self-contained file. This block also turns the old
   "Love Background · AtlasAudio" track into a quiet facade over the new
   music, and adds a small speaker button next to the story's own controls.
   Idempotent: running it again replaces the previous block.
   ========================================================================= */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
export const SOUND_MARK = '<!-- amitumi:sound-v1 -->';

function engineSource() {
  const file = join(here, '..', 'public', 'house-sound.js');
  return readFileSync(file, 'utf8');
}

const CSS = `<style id="sound-v1-css">
/* the little speaker button that sits with the story's own controls */
#sfxToggle.sound-off{ opacity: .55; }
#sfxToggle.sound-off::after{
  content: "";
  position: absolute; left: 50%; top: 50%;
  width: 22px; height: 1.5px; margin: -1px 0 0 -11px;
  background: currentColor; transform: rotate(-38deg); border-radius: 2px;
  opacity: .8;
}
.hs-music-on #ambientControl{ border-color: rgba(214, 176, 196, .55); }
</style>`;

const STORY_JS = `<script id="sound-v1-js">
(function () {
  if (window.__houseSoundStory) return;
  window.__houseSoundStory = 1;

  function H() { return window.HouseSound; }

  /* ------------------------------------------------ the music element
     The story drives its background track through a media element it owns:
     play/pause, volume, paused, ended. We keep all of that working and let
     the sound engine do the actual playing. */
  function facade() {
    var el = document.getElementById('backgroundTrack');
    if (!el || el.dataset.soundFacade === '1') return;
    el.dataset.soundFacade = '1';
    try {
      el.removeAttribute('autoplay');
      el.pause();
      el.removeAttribute('src');
      el.load();
    } catch (e) {}
    el.style.display = 'none';

    Object.defineProperty(el, 'paused', {
      configurable: true,
      get: function () { return !(H() && H().music.playing()); }
    });
    Object.defineProperty(el, 'ended', { configurable: true, get: function () { return false; } });
    Object.defineProperty(el, 'volume', {
      configurable: true,
      get: function () { return 0.3; },
      set: function (v) { if (H()) H().music.volume(Math.min(1, v * 1.7)); }
    });
    el.play = function () { if (H()) H().music.start(); return Promise.resolve(); };
    el.pause = function () { if (H()) H().music.stop(); };
    el.load = function () {};
  }

  /* the story writes "Love Background · AtlasAudio" into its own labels */
  function relabel() {
    var label = document.getElementById('ambientLabel');
    if (label && /Love Background/.test(label.textContent)) {
      label.textContent = label.textContent
        .replace('Love Background · AtlasAudio', 'Ghorer gaan · tomar jonno')
        .replace('Love Background · play', 'Ghorer gaan · play');
    }
    var c = document.getElementById('ambientControl');
    if (c) {
      var a = c.getAttribute('aria-label') || '';
      if (/Love Background|romantic background instrumental/i.test(a)) {
        c.setAttribute('aria-label', H() && H().music.playing() ? 'Pause ghorer gaan' : 'Play ghorer gaan');
      }
    }
    var m = document.getElementById('musicToggle');
    if (m) {
      var t = m.getAttribute('title') || '';
      if (/romantic instrumental/i.test(t)) {
        m.setAttribute('title', H() && H().music.playing() ? 'Pause ghorer gaan' : 'Play ghorer gaan');
      }
    }
  }

  /* --------------------------------------------- the speaker in the settings */
  function speaker() {
    var box = document.getElementById('storySettings');
    if (!box || document.getElementById('sfxToggle')) return;
    var row = box.querySelector('.story-settings-controls');
    if (!row) return;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'round';
    btn.id = 'sfxToggle';
    btn.title = 'Chhoto shobdo: on';
    btn.setAttribute('aria-label', 'Sound effects');
    btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">' +
      '<path d="M4 9v6h3l5 4V5L7 9Z"/><path d="M16 8.5a5 5 0 0 1 0 7"/><path d="M18.5 6a8.5 8.5 0 0 1 0 12"/></svg>';
    function paint() {
      var on = !window.HouseSound || window.HouseSound.sfx.state() === 'on';
      btn.classList.toggle('sound-off', !on);
      btn.title = on ? 'Chhoto shobdo: on' : 'Chhoto shobdo: bandho';
      btn.setAttribute('aria-pressed', String(on));
    }
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
      if (!window.HouseSound) return;
      var on = window.HouseSound.sfx.toggle();
      paint();
      if (on) window.HouseSound.tap();
    });
    row.appendChild(btn);
    paint();
  }

  /* ------------------------------------------- the letter, in the shadow root
     the papers live inside #vx-openroot shadow trees, so the modal is found
     through the roots the story publishes. */
  function watchPapers() {
    var roots = window.__vxRoots || [];
    roots.forEach(function (root) {
      var modal = root.querySelector && root.querySelector('#letterModal');
      if (!modal || modal.dataset.soundWatched === '1') return;
      modal.dataset.soundWatched = '1';
      new MutationObserver(function () {
        if (modal.classList.contains('open') && H()) H().unfold();
      }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    });
  }

  /* the story's own little toasts get a soft bubble */
  function watchToast() {
    var toast = document.getElementById('toast');
    if (!toast || toast.dataset.soundWatched === '1') return;
    toast.dataset.soundWatched = '1';
    new MutationObserver(function () {
      if (toast.classList.contains('visible') && window.HouseSound) window.HouseSound.pop();
    }).observe(toast, { attributes: true, attributeFilter: ['class'] });
  }

  function boot() {
    facade();
    watchToast();
    relabel();
    speaker();
    watchPapers();
  }

  var tries = 0;
  var timer = setInterval(function () {
    tries += 1;
    boot();
    if (tries > 40) clearInterval(timer);
  }, 400);

  window.addEventListener('load', boot);
  document.addEventListener('DOMContentLoaded', boot);
  boot();
})();
</script>`;

export function hasStorySound(html) {
  return html.includes(SOUND_MARK);
}

export function stripStorySound(html) {
  const start = html.indexOf(SOUND_MARK);
  if (start < 0) return html;
  const end = html.indexOf('</script>', html.indexOf('<script id="sound-v1-js">', start));
  if (end < 0) return html.slice(0, start);
  return html.slice(0, start) + html.slice(end + '</script>'.length);
}

export function withStorySound(html) {
  const clean = stripStorySound(html);
  const block = [
    SOUND_MARK,
    CSS,
    '<script id="sound-v1-engine">',
    '/* house-sound.js — inlined so the story stays one file */',
    engineSource(),
    '</script>',
    STORY_JS
  ].join('\n');
  const at = clean.lastIndexOf('</body>');
  if (at < 0) return clean + block;
  return `${clean.slice(0, at)}${block}\n${clean.slice(at)}`;
}
