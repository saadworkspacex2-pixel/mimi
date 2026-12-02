/**
 * chithi v2 — the letters, made real.
 *
 * The story already carries the eight letters and their words (Saad's own
 * writing, untouched). What this layer changes is everything around them:
 *
 *   a wooden chest that creaks open
 *   eight paper envelopes with a wax seal, a label and a flap that lifts
 *   a seal that breaks, a flap that opens, a sheet that slides out
 *   a dark stage with dust in the light, the envelope still behind the paper
 *   ink that writes itself line by line, and a heart to keep one letter
 *
 * It never touches the content: it hides the old cards, keeps their click
 * handlers alive, and dresses the same modal. Add a letter to LETTERS and this
 * layer picks it up on its own.
 */

export const LETTERS_MARK = '<!-- amitumi:chithi-v2 -->';

export const STORY_LETTERS = `${LETTERS_MARK}
<style id="chithi-v2-css">
/* =====================================================================
   chithi v2 — a wooden chest and eight real envelopes
   everything here is scoped to #openwhen / #letterModal, which both live
   inside the story's shadow root (the layer copies this sheet in there)
   ===================================================================== */

/* ------------------------------------------------------------------ chest */
#openwhen .letterbox{
  max-width: 980px;
  perspective: 1500px;
}

#openwhen .lb-lid{
  height: clamp(134px, 17vh, 176px);
  padding: 0 22px 22px;
  border-radius: 18px 18px 4px 4px;
  border: 1px solid rgba(255, 224, 190, .2);
  background:
    repeating-linear-gradient(92deg, rgba(255, 255, 255, .022) 0 1px, rgba(0, 0, 0, .018) 1px 2px),
    radial-gradient(140% 150% at 50% -40%, #bf5b70 0%, #9c2436 42%, #741226 74%, #4d0a19 100%);
  box-shadow:
    inset 0 2px 0 rgba(255, 234, 210, .34),
    inset 0 -16px 30px rgba(48, 3, 12, .55),
    inset 0 0 0 1px rgba(255, 226, 194, .1),
    0 26px 60px -22px rgba(70, 6, 20, .55);
  transition: transform .9s cubic-bezier(.22,.9,.24,1), opacity .5s ease;
  transform-style: preserve-3d;
}
#openwhen .lb-lid::before{
  content: "";
  position: absolute; inset: 10px 12px 12px;
  border-radius: 12px 12px 2px 2px;
  border: 1px solid rgba(226, 190, 138, .3);
  box-shadow: inset 0 0 22px rgba(255, 210, 160, .07);
  pointer-events: none;
}
#openwhen .lb-lid::after{
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(232, 198, 148, .55), transparent);
  bottom: 9px;
}
#openwhen .lb-lid:hover{
  transform: translateY(-2px) rotateX(2.5deg);
}
#openwhen .lb-lid:focus-visible{
  outline: 2px solid rgba(240, 208, 154, .8);
  outline-offset: 4px;
}

#openwhen .lb-wax{
  width: 58px; height: 58px;
  margin-bottom: 2px;
  font-size: 24px;
  color: #ffeed2;
  border-radius: 47% 53% 51% 49% / 52% 48% 52% 48%;
  background:
    radial-gradient(circle at 33% 26%, #d4778a 0%, #a92a3d 40%, #7a1226 72%, #4f0a18 100%);
  box-shadow:
    inset 0 2px 3px rgba(255, 190, 190, .45),
    inset 0 -4px 8px rgba(50, 2, 10, .6),
    0 8px 16px -6px rgba(40, 2, 10, .7),
    0 0 0 1px rgba(255, 210, 170, .16);
  text-shadow: 0 1px 2px rgba(60, 4, 14, .7), 0 -1px 0 rgba(255, 220, 200, .22);
  transition: transform .55s cubic-bezier(.2,.9,.3,1), box-shadow .5s;
}
#openwhen .lb-wax::after{
  content: "";
  position: absolute; inset: 6px;
  border-radius: 50%;
  border: 1px dashed rgba(255, 214, 176, .34);
  pointer-events: none;
}
#openwhen .lb-lid:hover .lb-wax{
  transform: translateY(-1px) scale(1.04) rotate(-3deg);
}
#openwhen .lb-title{
  font-size: clamp(19px, 2.2vw, 25px);
  letter-spacing: .055em;
  color: #fdf1de;
  text-shadow: 0 1px 0 rgba(90, 10, 26, .55), 0 6px 16px rgba(40, 2, 10, .5);
}
#openwhen .lb-hint{
  font-size: 10.5px;
  letter-spacing: .22em;
  text-transform: uppercase;
  color: rgba(255, 226, 196, .78);
}

#openwhen .lb-body{
  border-radius: 4px 4px 16px 16px;
  background:
    repeating-linear-gradient(90deg, rgba(255, 255, 255, .02) 0 2px, rgba(0, 0, 0, .022) 2px 5px),
    linear-gradient(180deg, #8c1a2c 0%, #6d1222 46%, #4a0a17 100%);
  box-shadow:
    inset 0 5px 14px rgba(40, 2, 10, .6),
    inset 0 -2px 0 rgba(232, 196, 146, .2),
    0 30px 60px -26px rgba(60, 5, 18, .6);
  border: 1px solid rgba(255, 222, 186, .14);
  border-top: 0;
}
#openwhen .lb-clasp{
  border-radius: 3px;
  background: linear-gradient(180deg, #f0dcb0, #c9a86a 46%, #9c7c44);
  box-shadow: 0 2px 5px rgba(30, 2, 8, .6), inset 0 1px 0 rgba(255, 246, 220, .8);
}

/* the tray itself: a lined drawer, not a white slab */
#openwhen .lb-box{
  border-radius: 4px 4px 14px 14px;
  background:
    linear-gradient(180deg, rgba(94, 20, 34, .22), rgba(94, 20, 34, 0) 26%),
    repeating-linear-gradient(90deg, rgba(150, 110, 74, .05) 0 1px, transparent 1px 4px),
    linear-gradient(180deg, #fffdf8, #f7eee1 55%, #efe2d0);
  border: 1px solid rgba(186, 158, 124, .45);
  box-shadow:
    inset 0 12px 24px -14px rgba(90, 44, 18, .3),
    inset 0 0 0 1px rgba(255, 255, 255, .6),
    0 30px 60px -30px rgba(80, 26, 6, .35);
}
#openwhen .lb-box::before{
  background: linear-gradient(180deg, rgba(232, 196, 146, .5), rgba(120, 40, 20, .28));
  box-shadow: 0 3px 6px rgba(60, 12, 6, .25);
}

/* ------------------------------------------------------------------ envelopes */
#letterGrid.letters{
  grid-template-columns: repeat(auto-fill, minmax(212px, 1fr));
  gap: clamp(14px, 1.9vw, 22px);
  padding: 26px 22px 2px;
  perspective: 1100px;
  perspective-origin: 50% 20%;
  align-items: start;
}

#letterGrid .letter-card{
  padding: 0;
  min-height: 0;
  border: 0;
  background: none;
  box-shadow: none;
  overflow: visible;
  border-radius: 3px;
  aspect-ratio: 1.66 / 1;
  transform:
    rotate(var(--tilt, 0deg))
    rotateX(var(--rx, 0deg)) rotateY(var(--ry, 0deg))
    translate3d(0, var(--lift, 0px), 0);
  transition: transform .5s cubic-bezier(.16,.84,.3,1);
  will-change: transform;
  -webkit-tap-highlight-color: transparent;
}
#letterGrid .letter-card.chithi-old{ display: none; }
#letterGrid .letter-card::before{ content: none; }

#letterGrid .letter-card.ch > .ch-env{
  position: absolute;
  inset: 0;
  display: block;
  border-radius: 3px;
  transform-style: preserve-3d;
  background:
    linear-gradient(180deg, rgba(150, 108, 58, 0) 40%, rgba(150, 108, 58, .18) 48%, rgba(150, 108, 58, 0) 54%),
    radial-gradient(120% 80% at 18% 4%, rgba(255, 255, 255, .7), rgba(255, 255, 255, 0) 52%),
    repeating-linear-gradient(88deg, rgba(160, 124, 84, .05) 0 1px, transparent 1px 3px),
    linear-gradient(168deg, #f4e9d5 0%, #ecdcc0 48%, #e3d0b0 100%);
  border: 1px solid rgba(176, 146, 108, .62);
  box-shadow:
    0 1px 0 rgba(255, 255, 255, .85) inset,
    0 0 0 1px rgba(150, 112, 66, .12) inset,
    0 -14px 22px -18px rgba(120, 74, 30, .55) inset,
    0 4px 10px -6px rgba(96, 52, 16, .4),
    0 18px 34px -22px rgba(96, 52, 16, .55);
  transition: box-shadow .45s ease, transform .45s ease;
  overflow: hidden;
}
#letterGrid .letter-card.ch:hover > .ch-env{
  box-shadow:
    0 1px 0 rgba(255, 255, 255, .95) inset,
    0 -14px 22px -18px rgba(120, 74, 30, .45) inset,
    0 10px 20px -10px rgba(96, 52, 16, .42),
    0 34px 48px -28px rgba(96, 52, 16, .55);
}

/* the sheet that sits inside, peeking under the flap */
#letterGrid .ch-sheet{
  position: absolute;
  left: 11%; right: 11%; top: 13%; bottom: 24%;
  z-index: 1;
  border-radius: 1px;
  background: linear-gradient(180deg, #fffdf7, #faf2e2);
  box-shadow: 0 0 0 1px rgba(176, 146, 108, .45), 0 3px 8px -4px rgba(90, 50, 16, .4);
  transform: translateY(6px) scale(.985);
  transition: transform .5s cubic-bezier(.2,.8,.25,1), opacity .4s;
  opacity: .95;
}

/* the flap, folded down over the sheet */
#letterGrid .ch-flap{
  position: absolute;
  left: 0; right: 0; top: 0;
  height: 48%;
  background:
    linear-gradient(176deg, rgba(255, 255, 255, .8), rgba(255, 255, 255, 0) 55%),
    linear-gradient(180deg, #fdf6e7, #f5e8d1 68%, #efdfc5);
  clip-path: polygon(0 0, 100% 0, 50% 100%);
  transform-origin: 50% 0;
  transform: rotateX(0deg);
  transition: transform .62s cubic-bezier(.3,.8,.3,1), filter .5s;
  filter: drop-shadow(0 3px 5px rgba(126, 80, 30, .42));
  z-index: 3;
}
#letterGrid .ch-flap::after{
  content: "";
  position: absolute; inset: 0;
  background:
    linear-gradient(153deg, rgba(146, 104, 58, .3) 0 1px, rgba(255, 255, 255, .7) 1px 2px, transparent 2px) left top / 50% 100% no-repeat,
    linear-gradient(-153deg, rgba(146, 104, 58, .3) 0 1px, rgba(255, 255, 255, .7) 1px 2px, transparent 2px) right top / 50% 100% no-repeat;
  opacity: .95;
}

#letterGrid .ch-env::after{
  content: "";
  position: absolute;
  right: 9px; top: 9px;
  width: 20px; height: 24px;
  border: 1px dashed rgba(150, 36, 56, .42);
  border-radius: 1px;
  background:
    radial-gradient(circle at 50% 45%, rgba(170, 48, 68, .22), transparent 62%),
    linear-gradient(160deg, rgba(255, 250, 240, .8), rgba(246, 232, 212, .7));
  z-index: 4;
  pointer-events: none;
}

/* wax seal on the tip of the flap */
#letterGrid .ch-seal{
  position: absolute;
  left: 50%; top: 48%;
  width: 34px; height: 34px;
  transform: translate(-50%, -50%);
  display: grid; place-items: center;
  font-family: var(--display);
  font-size: 13px;
  color: #ffe9c8;
  border-radius: 48% 52% 50% 50% / 51% 49% 53% 47%;
  background: radial-gradient(circle at 34% 28%, #d0758a, #a52a3d 46%, #761224 78%, #4a0816 100%);
  box-shadow:
    inset 0 2px 3px rgba(255, 205, 205, .55),
    inset 0 -4px 8px rgba(46, 2, 10, .62),
    inset 0 0 0 1px rgba(255, 214, 176, .18),
    0 6px 12px -4px rgba(46, 2, 10, .7),
    0 1px 0 rgba(255, 232, 208, .35);
  text-shadow: 0 1px 1px rgba(50, 2, 10, .7);
  z-index: 3;
  transition: transform .5s cubic-bezier(.3,.9,.3,1), opacity .45s;
}

/* the slip with the words */
#letterGrid .ch-label{
  position: absolute;
  left: 10%; right: 10%; bottom: 8px;
  display: grid;
  gap: 1px;
  padding: 6px 9px 5px;
  text-align: left;
  border-radius: 2px;
  background: linear-gradient(180deg, #fffdf8, #fdf6e9);
  border: 1px solid rgba(178, 148, 112, .55);
  box-shadow: 0 1px 0 #fff inset, 0 4px 9px -5px rgba(86, 44, 12, .45);
  transform: rotate(-.55deg);
  z-index: 4;
}
#letterGrid .ch-when{
  font-family: var(--body);
  font-size: 8.5px;
  letter-spacing: .2em;
  text-transform: uppercase;
  color: #a67c52;
  line-height: 1;
}
#letterGrid .ch-title{
  font-family: var(--display);
  font-size: clamp(14px, 1.45vw, 17px);
  line-height: 1.16;
  color: #4a1f28;
  letter-spacing: .005em;
}

#letterGrid .ch-mark{
  position: absolute;
  left: 50%; top: 44%;
  transform: translate(-50%, -50%) rotate(-8deg) scale(.86);
  font-family: var(--body);
  font-size: 10px;
  letter-spacing: .22em;
  text-transform: uppercase;
  color: rgba(150, 32, 52, .85);
  border: 1px solid rgba(150, 32, 52, .5);
  border-radius: 2px;
  padding: 3px 7px;
  opacity: 0;
  transition: opacity .45s ease, transform .5s cubic-bezier(.2,.9,.3,1);
  z-index: 6;
  pointer-events: none;
}
#letterGrid .ch-keep-mark{
  position: absolute;
  right: 8px; top: 8px;
  width: 15px; height: 15px;
  opacity: 0;
  transform: scale(.6);
  transition: opacity .4s, transform .45s cubic-bezier(.2,.9,.3,1);
  z-index: 6;
  color: #a98652;
  filter: drop-shadow(0 1px 1px rgba(60, 20, 4, .3));
}
#letterGrid .ch-keep-mark svg{ width: 100%; height: 100%; fill: currentColor; display: block; }

/* opened: flap folds back, seal gone, stamp on */
#letterGrid .letter-card.ch.is-open > .ch-env{
  background:
    repeating-linear-gradient(88deg, rgba(160, 124, 84, .04) 0 1px, transparent 1px 3px),
    linear-gradient(168deg, #fbf5e9 0%, #f6ecdb 50%, #efe1c9 100%);
}
#openwhen .letterbox[data-open="true"] .lb-lid{
  opacity: .95;
  filter: brightness(.66) saturate(1.1);
}
#letterGrid .letter-card.ch.is-open .ch-flap{
  transform: rotateX(-172deg);
  filter: drop-shadow(0 -2px 3px rgba(110, 68, 24, .18));
}
#letterGrid .letter-card.ch.is-open .ch-seal{
  transform: translate(-50%, -50%) scale(.5) rotate(-26deg);
  opacity: 0;
}
#letterGrid .letter-card.ch.is-open .ch-sheet{
  transform: translateY(-2px) scale(1);
  opacity: 1;
}
#letterGrid .letter-card.ch.is-open .ch-mark{
  opacity: 1;
  transform: translate(-50%, -50%) rotate(-8deg) scale(1);
}
#letterGrid .letter-card.ch.is-kept .ch-keep-mark{
  opacity: 1;
  transform: scale(1);
}

/* the tap that breaks the seal */
#letterGrid .letter-card.ch.picking{
  animation: chPick .62s cubic-bezier(.3,.9,.3,1) both;
}
#letterGrid .letter-card.ch.picking .ch-seal{
  animation: chSealBreak .62s cubic-bezier(.3,.9,.3,1) both;
}
@keyframes chPick{
  0%   { transform: translate3d(0,0,0) scale(1); }
  38%  { transform: translate3d(0,-9px,0) scale(1.045) rotate(-.8deg); }
  100% { transform: translate3d(0,-14px,0) scale(1.02) rotate(0deg); }
}
@keyframes chSealBreak{
  0%   { transform: translate(-50%,-50%) scale(1) rotate(0deg); opacity: 1; }
  40%  { transform: translate(-50%,-50%) scale(1.3) rotate(-6deg); opacity: 1; }
  100% { transform: translate(-46%,-90%) scale(.7) rotate(-46deg); opacity: 0; }
}

#letterGrid .letter-card.ch{ animation: chRise .7s cubic-bezier(.2,.8,.25,1) both; }
#letterGrid .letter-card.ch:nth-child(9) { animation-delay: .02s; }
#letterGrid .letter-card.ch:nth-child(10){ animation-delay: .06s; }
#letterGrid .letter-card.ch:nth-child(11){ animation-delay: .10s; }
#letterGrid .letter-card.ch:nth-child(12){ animation-delay: .14s; }
#letterGrid .letter-card.ch:nth-child(13){ animation-delay: .18s; }
#letterGrid .letter-card.ch:nth-child(14){ animation-delay: .22s; }
@keyframes chRise{
  from{ opacity: 0; transform: translateY(22px) scale(.96); }
  to  { opacity: 1; }
}

/* the little counter under the drawer */
#openwhen .ch-progress{
  position: relative;
  z-index: 3;
  margin: 4px auto 0;
  padding: 0 0 14px;
  text-align: center;
  font-family: var(--body);
  font-size: 11px;
  letter-spacing: .19em;
  text-transform: uppercase;
  color: rgba(120, 86, 60, .85);
}
#openwhen .ch-progress b{
  font-weight: 600;
  color: #8e1d31;
}

/* ------------------------------------------------------------------ the letter */
#letterModal{
  z-index: 2147483100;
  background:
    radial-gradient(120% 90% at 50% 0%, rgba(52, 12, 22, .68), rgba(16, 4, 8, .93));
  -webkit-backdrop-filter: blur(9px) saturate(.92);
  backdrop-filter: blur(9px) saturate(.92);
}
#letterModal .ch-stage{
  position: absolute; inset: 0;
  pointer-events: none;
  overflow: hidden;
  z-index: 0;
}
#letterModal .ch-glow{
  position: absolute;
  left: 50%; top: 46%;
  width: min(900px, 120vw);
  aspect-ratio: 1;
  transform: translate(-50%, -50%);
  background: radial-gradient(circle, rgba(255, 214, 168, .22), rgba(255, 190, 140, .07) 45%, transparent 68%);
  filter: blur(6px);
}
#letterModal .ch-origin{
  position: absolute;
  left: 50%; bottom: -6%;
  width: min(620px, 90vw); height: 34%;
  transform: translateX(-50%);
  background: radial-gradient(60% 100% at 50% 0%, rgba(255, 224, 186, .16), transparent 72%);
}
#letterModal .ch-mote{
  position: absolute;
  width: 3px; height: 3px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(255, 238, 210, .95), rgba(255, 214, 170, .2) 70%, transparent);
  animation-name: chFloat;
  animation-timing-function: linear;
  animation-iteration-count: infinite;
}
@keyframes chFloat{
  0%   { transform: translate3d(0, 10px, 0) scale(.85); }
  50%  { transform: translate3d(9px, -14px, 0) scale(1.1); }
  100% { transform: translate3d(0, 10px, 0) scale(.85); }
}

#letterModal .sheet.paper-sheet{
  width: min(690px, 93vw);
  max-height: 92vh;
  padding: 0;
  background: none;
  border: 0;
  box-shadow: none;
  overflow: visible;
  display: grid;
  place-items: center;
  perspective: 1700px;
  z-index: 2;
}

#letterModal #letterPaper.paper{
  position: relative;
  width: 100%;
  max-height: 84vh;
  overflow-y: auto;
  overscroll-behavior: contain;
  padding: clamp(46px, 6vh, 64px) clamp(26px, 4.4vw, 58px) clamp(64px, 8vh, 86px);
  border-radius: 2px;
  border: 1px solid rgba(182, 152, 118, .55);
  transform-origin: 50% 12%;
  background:
    radial-gradient(150% 90% at 50% -10%, rgba(255, 255, 255, .9), rgba(255, 255, 255, 0) 58%),
    radial-gradient(80% 60% at 88% 100%, rgba(214, 190, 158, .3), rgba(214, 190, 158, 0) 62%),
    linear-gradient(172deg, #fffdf7 0%, #fcf5e8 52%, #f6ead6 100%);
  transform-style: flat;
  box-shadow:
    5px 6px 0 -2px #f8efdd,
    10px 12px 0 -4px #efe2ca,
    0 1px 0 rgba(255, 255, 255, .95) inset,
    0 -26px 46px -34px rgba(120, 76, 26, .45) inset,
    0 8px 18px -12px rgba(40, 12, 2, .45),
    0 48px 90px -40px rgba(24, 6, 2, .7);
  scrollbar-width: thin;
}
/* paper fibre, and the hairline of the sheet's edge */
#letterModal #letterPaper.paper::before{
  content: "";
  position: absolute; inset: 0;
  border-radius: 2px;
  pointer-events: none;
  background:
    radial-gradient(circle at 30% 22%, rgba(148, 112, 72, .05), transparent 46%),
    radial-gradient(circle at 74% 78%, rgba(148, 112, 72, .045), transparent 42%);
  opacity: .9;
  z-index: 0;
}
#letterModal #letterPaper.paper::after{
  content: "";
  position: absolute; inset: 0;
  border-radius: 2px;
  pointer-events: none;
  box-shadow:
    inset 0 0 0 1px rgba(160, 120, 70, .22),
    inset 0 -34px 54px -44px rgba(120, 76, 26, .55);
  z-index: 0;
}
#letterModal #letterPaper.paper > .when,
#letterModal #letterPaper.paper > #letterTitle,
#letterModal #letterPaper.paper > .ink-body,
#letterModal #letterPaper.paper > .ch-keep{ position: relative; z-index: 2; }

#letterModal.open #letterPaper.paper{
  animation: chSheetIn .86s cubic-bezier(.2,.85,.24,1) both;
}
@keyframes chSheetIn{
  0%   { opacity: 0; transform: translate3d(0, 46px, -140px) rotateX(26deg) scale(.94); }
  46%  { opacity: 1; transform: translate3d(0, 6px, 0) rotateX(-5deg) scale(1.005); }
  74%  { transform: translate3d(0, -3px, 0) rotateX(1.6deg) scale(1); }
  100% { opacity: 1; transform: none; }
}

/* the two creases of the folded letter */
#letterPaper .fold{
  position: absolute; left: 0; right: 0;
  height: 1px;
  animation: none !important;
  transform: none !important;
  background: linear-gradient(90deg,
    transparent,
    rgba(128, 92, 52, .30) 12%,
    rgba(255, 255, 255, .95) 50%,
    rgba(128, 92, 52, .26) 88%,
    transparent);
  box-shadow: 0 5px 9px -7px rgba(90, 54, 20, .55);
  z-index: 3;
  pointer-events: none;
}
#letterPaper .fold-a{ top: 33.4%; }
#letterPaper .fold-b{ top: 66.8%; }

#letterPaper .paper-seal{
  animation: none !important;
  position: absolute;
  left: auto; right: clamp(20px, 3vw, 32px);
  top: auto; bottom: clamp(16px, 2.6vw, 24px);
  width: 54px; height: 54px;
  display: grid; place-items: center;
  font-size: 21px;
  color: #ffe9c8;
  border-radius: 47% 53% 51% 49% / 52% 48% 52% 48%;
  background: radial-gradient(circle at 34% 26%, #d5788c, #a62b3e 44%, #771225 76%, #4a0816 100%);
  box-shadow:
    inset 0 2px 3px rgba(255, 200, 200, .42),
    inset 0 -4px 8px rgba(46, 2, 10, .55),
    0 10px 18px -8px rgba(40, 2, 10, .6);
  text-shadow: 0 1px 2px rgba(46, 2, 10, .7);
  z-index: 5;
  transform: rotate(-7deg);
}

#letterPaper .ch-stamp{
  position: absolute;
  right: clamp(18px, 3vw, 32px);
  top: clamp(18px, 3vw, 30px);
  width: 76px; height: 92px;
  display: grid; place-items: center;
  background:
    repeating-linear-gradient(45deg, rgba(158, 30, 50, .06) 0 3px, transparent 3px 6px),
    linear-gradient(160deg, rgba(255, 250, 240, .9), rgba(248, 236, 216, .86));
  border: 1px dashed rgba(150, 110, 70, .55);
  border-radius: 2px;
  transform: rotate(6deg);
  box-shadow: 0 2px 6px -4px rgba(90, 50, 16, .4);
  opacity: .92;
  pointer-events: none;
  z-index: 4;
}
#letterPaper .ch-stamp-in{
  display: grid; justify-items: center; gap: 3px;
  font-family: var(--body);
  font-size: 8.5px;
  letter-spacing: .18em;
  text-transform: uppercase;
  color: rgba(140, 30, 50, .8);
  text-align: center;
}
#letterPaper .ch-stamp-in i{
  display: block;
  width: 34px; height: 34px;
  border-radius: 50%;
  border: 1px solid rgba(140, 30, 50, .45);
  background:
    radial-gradient(circle at 32% 28%, rgba(196, 62, 82, .5), rgba(140, 30, 50, .16) 60%, transparent 72%);
}

#letterModal .when{
  font-family: var(--body);
  font-size: 10px;
  letter-spacing: .28em;
  text-transform: uppercase;
  color: #a67c52;
  margin: 0 0 10px;
  display: block;
  padding-right: 96px;
}
#letterModal #letterTitle{
  font-family: var(--display);
  font-size: clamp(27px, 3.6vw, 38px);
  line-height: 1.08;
  color: #64172a;
  margin: 0 0 20px;
  padding-right: 96px;
  letter-spacing: -.005em;
}
#letterModal #letterTitle::after{
  content: "";
  display: block;
  width: 54px; height: 1px;
  margin-top: 16px;
  background: linear-gradient(90deg, rgba(160, 120, 74, .75), rgba(160, 120, 74, 0));
}

#letterModal .ink-body{
  font-family: var(--body);
  font-size: clamp(15px, 1.5vw, 17.5px);
  line-height: 1.85;
  color: #3b2a2c;
}
#letterModal .ink-body p{
  margin: 0 0 .85em;
  filter: url(#vexInkSoft);
  opacity: 0;
  animation: chInk .62s cubic-bezier(.2,.8,.3,1) both;
  animation-delay: calc(var(--i, 0) * 190ms + 560ms);
}
#letterModal .ink-body p em{ color: #8e1d31; }
#letterModal .ink-body p.sign{
  margin-top: 1.5em;
  text-align: right;
  font-family: var(--display);
  font-style: italic;
  font-size: 1.06em;
  color: #6d1222;
  animation-delay: calc(var(--i, 0) * 190ms + 700ms);
}
@keyframes chInk{
  from{ opacity: 0; transform: translateY(6px); filter: url(#vexInkSoft) blur(1.5px); }
  to  { opacity: 1; transform: none; filter: url(#vexInkSoft) blur(0); }
}

#letterModal .close{
  position: absolute;
  right: clamp(-4px, 1vw, 10px);
  top: clamp(-18px, -2vw, -12px);
  width: 40px; height: 40px;
  border-radius: 50%;
  display: grid; place-items: center;
  font-size: 15px;
  color: #fdf0dc;
  background: radial-gradient(circle at 34% 28%, #b8536a, #8c1a2c 60%, #5d0f1f);
  box-shadow: 0 10px 20px -10px rgba(30, 2, 8, .8), inset 0 1px 0 rgba(255, 214, 180, .4);
  border: 1px solid rgba(255, 220, 180, .22);
  z-index: 8;
  transition: transform .35s, box-shadow .35s;
}
#letterModal .close:hover{ transform: rotate(90deg) scale(1.06); }

#letterModal .ch-keep{
  display: inline-flex;
  align-items: center;
  gap: 8px;
  margin-top: 26px;
  padding: 9px 16px 9px 13px;
  border-radius: 999px;
  border: 1px solid rgba(150, 110, 70, .45);
  background: linear-gradient(180deg, rgba(255, 252, 244, .9), rgba(246, 236, 219, .85));
  color: #6d1222;
  font-family: var(--body);
  font-size: 11.5px;
  letter-spacing: .12em;
  text-transform: uppercase;
  cursor: pointer;
  box-shadow: 0 1px 0 rgba(255, 255, 255, .8) inset, 0 6px 14px -10px rgba(90, 40, 10, .5);
  transition: transform .3s, background .3s, color .3s, border-color .3s;
}
#letterModal .ch-keep svg{
  width: 14px; height: 14px;
  fill: none;
  stroke: currentColor;
  stroke-width: 1.6;
  transition: fill .3s;
}
#letterModal .ch-keep:hover{ transform: translateY(-1px); }
#letterModal .ch-keep[data-kept="true"]{
  background: linear-gradient(180deg, #a52a3d, #7c1425);
  border-color: rgba(255, 220, 180, .3);
  color: #fdf0dc;
}
#letterModal .ch-keep[data-kept="true"] svg{ fill: currentColor; }

#letterModal .ch-close-hint{
  position: absolute;
  left: 0; right: 0;
  bottom: clamp(6px, 1.4vh, 16px);
  margin: 0;
  text-align: center;
  font-family: var(--body);
  font-size: 9.5px;
  letter-spacing: .26em;
  text-transform: uppercase;
  color: rgba(255, 226, 196, .5);
  pointer-events: none;
  z-index: 3;
}

body.chithi-open .at-nav{
  opacity: 0;
  pointer-events: none;
  transform: translate(-50%, 26px) scale(.97);
  transition: opacity .3s ease, transform .38s cubic-bezier(.3,.8,.3,1);
}

@media (max-width: 640px){
  #letterGrid.letters{ grid-template-columns: 1fr 1fr; gap: 11px; padding: 20px 13px 6px; }
  #letterGrid .ch-label{
    left: 8%; right: 8%; bottom: 6px;
    padding: 5px 7px 4px;
    max-height: 54%; overflow: hidden;
  }
  #letterGrid .ch-title{ font-size: 12px; line-height: 1.1; }
  #letterGrid .ch-when{ font-size: 7px; letter-spacing: .14em; }
  #letterGrid .ch-flap{ height: 42%; }
  #letterGrid .ch-seal{ top: 42%; width: 22px; height: 22px; font-size: 9.5px; }
  #letterGrid .ch-env::after{ right: 7px; top: 7px; width: 15px; height: 18px; }
  #openwhen .lb-stage{ padding-bottom: 84px; }
  #openwhen .ch-progress{ font-size: 9.5px; letter-spacing: .1em; padding-bottom: 18px; }
  #openwhen .lb-wax{ width: 50px; height: 50px; font-size: 21px; }
  #openwhen .lb-lid{ height: 128px; }
  #letterModal .sheet.paper-sheet{ width: 94vw; }
  #letterModal #letterPaper.paper{
    padding: 38px 18px 96px;
    max-height: 88vh;
  }
  #letterModal .ch-keep{ margin-top: 22px; }
  #letterModal .when, #letterModal #letterTitle{ padding-right: 0; }
  #letterPaper .ch-stamp{ display: none; }
  #letterPaper .paper-seal{ width: 44px; height: 44px; font-size: 17px; }
  #letterModal .close{ right: 2px; top: -14px; }
  #letterModal .ink-body{ font-size: 15px; line-height: 1.8; }
}

@media (prefers-reduced-motion: reduce){
  #letterGrid .letter-card.ch,
  #letterModal.open #letterPaper.paper,
  #letterModal .ink-body p{ animation: none; opacity: 1; }
  #letterModal .ch-mote{ display: none; }
}
</style>
<script id="chithi-v2-js">
(function () {
  if (window.__chithiV2) return;
  window.__chithiV2 = 1;

  var KEEP_KEY = 'mimi.chithi.kept';
  var kept = [];
  try { kept = JSON.parse(localStorage.getItem(KEEP_KEY) || '[]') || []; } catch (e) { kept = []; }
  var reduced = false;
  try { reduced = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* the letters live inside a shadow root of the story, so every lookup walks
     the roots the story publishes on window.__vxRoots */
  function roots() { return (window.__vxRoots || []).filter(Boolean); }
  function all(sel) {
    var out = [];
    roots().forEach(function (r) {
      Array.prototype.forEach.call(r.querySelectorAll(sel), function (n) { if (out.indexOf(n) < 0) out.push(n); });
    });
    Array.prototype.forEach.call(document.querySelectorAll(sel), function (n) { if (out.indexOf(n) < 0) out.push(n); });
    return out;
  }
  function one(sel) { var found = all(sel); return found[0] || null; }

  function ensureStyle(root) {
    if (!root || !root.querySelector || root.querySelector('style[data-chithi-v2]')) return;
    var src = document.getElementById('chithi-v2-css');
    if (!src) return;
    var st = document.createElement('style');
    st.setAttribute('data-chithi-v2', '1');
    st.textContent = src.textContent;
    root.appendChild(st);
  }

  function el(tag, cls) { var n = document.createElement(tag); if (cls) n.className = cls; return n; }
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4c-6-4.3-9.6-7.6-9.6-11.4A5.4 5.4 0 0 1 12 6.4a5.4 5.4 0 0 1 9.6 2.6c0 3.8-3.6 7.1-9.6 11.4Z"/></svg>';

  function saveKept() { try { localStorage.setItem(KEEP_KEY, JSON.stringify(kept)); } catch (e) {} }

  /* ---------------------------------------------------------- the stage */
  function dressStage() {
    var modal = one('#letterModal');
    if (!modal) return;
    try { ensureStyle(modal.getRootNode()); } catch (e) {}

    if (!modal.querySelector('.ch-stage')) {
      var stage = el('div', 'ch-stage');
      stage.setAttribute('aria-hidden', 'true');
      stage.appendChild(el('span', 'ch-glow'));
      stage.appendChild(el('span', 'ch-origin'));
      if (!reduced) {
        for (var i = 0; i < 16; i += 1) {
          var mote = el('span', 'ch-mote');
          mote.style.left = (5 + Math.random() * 90).toFixed(1) + '%';
          mote.style.top = (10 + Math.random() * 82).toFixed(1) + '%';
          mote.style.animationDuration = (7 + Math.random() * 9).toFixed(1) + 's';
          mote.style.animationDelay = (-Math.random() * 14).toFixed(1) + 's';
          mote.style.opacity = (0.3 + Math.random() * 0.5).toFixed(2);
          stage.appendChild(mote);
        }
      }
      modal.insertBefore(stage, modal.firstChild);
    }

    if (!modal.querySelector('.ch-close-hint')) {
      var hint = el('p', 'ch-close-hint');
      hint.textContent = 'tap kore bondho koro';
      modal.appendChild(hint);
    }

    var paper = modal.querySelector('#letterPaper');
    if (paper && !paper.querySelector('.ch-stamp')) {
      var stamp = el('span', 'ch-stamp');
      stamp.setAttribute('aria-hidden', 'true');
      stamp.innerHTML = '<span class="ch-stamp-in">chithi<i></i></span>';
      paper.appendChild(stamp);
    }

    if (paper && !modal.querySelector('.ch-keep')) {
      var keep = el('button', 'ch-keep');
      keep.type = 'button';
      keep.innerHTML = HEART + '<span>ei chithi-ta bachao</span>';
      keep.addEventListener('click', function () {
        var id = modal.dataset.letterId || '';
        if (!id) return;
        var at = kept.indexOf(id);
        if (at >= 0) kept.splice(at, 1); else kept.push(id);
        saveKept();
        paintKeep();
        markEnvelopes();
      });
      paper.appendChild(keep);
    }

    paintKeep();
  }

  function paintKeep() {
    var modal = one('#letterModal');
    if (!modal) return;
    var btn = modal.querySelector('.ch-keep');
    if (!btn) return;
    var on = kept.indexOf(modal.dataset.letterId || '') >= 0;
    btn.dataset.kept = on ? 'true' : 'false';
    var label = btn.querySelector('span');
    if (label) label.textContent = on ? 'bachano · ei chithi tomar' : 'ei chithi-ta bachao';
  }

  function envelopes() {
    var grid = one('#letterGrid');
    return grid ? Array.prototype.slice.call(grid.querySelectorAll('.letter-card.ch')) : [];
  }

  function markEnvelopes() {
    envelopes().forEach(function (env) {
      env.classList.toggle('is-kept', kept.indexOf(env.dataset.id || '') >= 0);
    });
    paintProgress();
  }

  function paintProgress() {
    var grid = one('#letterGrid');
    if (!grid) return;
    var tray = (grid.closest && grid.closest('.lb-stage')) || grid.parentNode;
    var box = tray && tray.querySelector ? tray.querySelector('.ch-progress') : null;
    if (!box) return;
    var envs = envelopes();
    var read = envs.filter(function (e) { return e.classList.contains('is-open'); }).length;
    box.innerHTML = 'ekta envelope chepe dekho · <b>' + read + '</b> / ' + envs.length + ' pora hoise' +
      (kept.length ? ' · <b>' + kept.length + '</b> bachano' : '');
  }

  /* ------------------------------------------------------- the envelopes */
  function build() {
    var grid = one('#letterGrid');
    if (!grid) return;

    roots().forEach(function (r) { if (r.querySelector && r.querySelector('#letterGrid')) ensureStyle(r); });

    var oldCards = Array.prototype.slice.call(grid.querySelectorAll('.letter-card')).filter(function (c) {
      return !c.classList.contains('ch');
    });
    if (!oldCards.length) return;

    oldCards.forEach(function (card, i) {
      if (card.dataset.chDressed === '1') return;
      card.dataset.chDressed = '1';
      card.classList.add('chithi-old');

      var titleEl = card.querySelector('.lc-title');
      var whenEl = card.querySelector('.lc-when');
      var title = (titleEl && titleEl.textContent) || 'chithi';
      var when = (whenEl && whenEl.textContent) || 'Open when…';
      var id = card.dataset.id || ('chithi-' + i);

      var env = el('button', 'letter-card ch');
      env.type = 'button';
      env.dataset.id = id;
      env.setAttribute('aria-label', (card.getAttribute('aria-label') || when + ' ' + title));
      env.style.transitionDelay = (i * 30) + 'ms';
      env.style.setProperty('--tilt', (((i % 3) - 1) * 0.45).toFixed(2) + 'deg');
      env.innerHTML =
        '<span class="ch-env">' +
          '<span class="ch-sheet"></span>' +
          '<span class="ch-flap"></span>' +
          '<span class="ch-seal">S</span>' +
          '<span class="ch-label">' +
            '<span class="ch-when">' + when + '</span>' +
            '<span class="ch-title">' + title + '</span>' +
          '</span>' +
          '<span class="ch-mark">pora hoise</span>' +
          '<span class="ch-keep-mark">' + HEART + '</span>' +
        '</span>';

      if (card.classList.contains('is-open')) env.classList.add('is-open');
      if (kept.indexOf(id) >= 0) env.classList.add('is-kept');

      var busy = false;
      env.addEventListener('click', function () {
        if (busy) return;
        busy = true;
        env.classList.add('picking');
        var modal = one('#letterModal');
        if (modal) modal.dataset.letterId = id;
        dressStage();
        paintKeep();
        /* the old card still owns the words and the memory of what was read,
           so the tap is handed to it once the seal is off */
        window.setTimeout(function () { card.click(); }, reduced ? 0 : 240);
        window.setTimeout(function () {
          env.classList.remove('picking');
          busy = false;
        }, 1500);
      });

      if (window.MutationObserver) {
        new MutationObserver(function () {
          env.classList.toggle('is-open', card.classList.contains('is-open'));
          paintProgress();
        }).observe(card, { attributes: true, attributeFilter: ['class'] });
      }

      grid.appendChild(env);
    });

    var tray = (grid.closest && grid.closest('.lb-stage')) || grid.parentNode;
    if (tray && !tray.querySelector('.ch-progress')) tray.appendChild(el('p', 'ch-progress'));

    markEnvelopes();
    dressStage();
  }

  /* the story opens and closes that modal itself; we only watch */
  function watchModal() {
    var modal = one('#letterModal');
    if (!modal || modal.dataset.chWatched === '1') return;
    modal.dataset.chWatched = '1';
    if (window.MutationObserver) {
      new MutationObserver(function () {
        var open = modal.classList.contains('open');
        document.body.classList.toggle('chithi-open', open);
        if (open) { dressStage(); paintKeep(); }
      }).observe(modal, { attributes: true, attributeFilter: ['class'] });
    }
    modal.addEventListener('click', function (e) {
      if (e.target === modal) { markEnvelopes(); }
    });
  }

  var tries = 0;
  var timer = window.setInterval(function () {
    tries += 1;
    if (one('#letterGrid')) { build(); watchModal(); markEnvelopes(); }
    if (tries > 60) window.clearInterval(timer);
  }, 400);

  window.addEventListener('load', function () {
    build();
    watchModal();
    markEnvelopes();
  });
})();
</script>`;

export function hasStoryLetters(html) {
  return html.includes(LETTERS_MARK);
}

/** take any previous version of this layer out again */
export function stripStoryLetters(html) {
  const start = html.indexOf(LETTERS_MARK);
  if (start < 0) return html;
  const js = html.indexOf('<script id="chithi-v2-js">', start);
  if (js < 0) return html.slice(0, start);
  const end = html.indexOf('</script>', js);
  if (end < 0) return html.slice(0, start);
  return html.slice(0, start) + html.slice(end + '</script>'.length);
}

export function withStoryLetters(html) {
  const clean = stripStoryLetters(html);
  const at = clean.lastIndexOf('</body>');
  if (at < 0) return clean + STORY_LETTERS;
  return `${clean.slice(0, at)}${STORY_LETTERS}\n${clean.slice(at)}`;
}
