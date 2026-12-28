// v20: the story on the map. A chapter opens with a scene (progression/story.js): the map glides to where it happens,
// people talk, the council decides if it has to, and the last page says what there is to do. Village tales
// (progression/tales.js) use the same stage. Time stands still while anyone is talking (home.js pauses for it).
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { CAST, SCENES, faceAt, sceneFleet, sceneHour, scenePlace, sceneLines } from '../progression/story.js';
import { TALES, answerTale, effectText, taleEffect, taleShort } from '../progression/tales.js';
import { ACTS } from '../progression/chapters.js';
import { CHAPTERS, campaignObjectives } from '../progression/campaign.js';
import { choiceOf, decide, decisionForChapter } from '../progression/council.js';
import { hf, isBuilt } from '../world/catalog.js';
import { HAVEN } from '../world/grid.js';
import { clockOf, stage as light } from '../world/light.js';
import { campThings, hildSeat, sceneShips } from '../render/camp.js';
import { Character } from './character.js';
import { Er, qn } from './icons.js';

const { jsx, jsxs, Fragment } = jsxRuntime;
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

/** Where on the map a scene is played. */
export function placeOf(w, at) {
  const first = (...kinds) => {
      for (const k of kinds) {
        const b = w.buildings.find((x) => x.kind === k && isBuilt(x));
        if (b) return { x: b.x, y: b.y };
      }
      return null;
    },
    thing = (id) => campThings(w).find((t) => t.id === id);
  switch (at) {
    case 'beam': return thing('beam') ?? first('guildhall') ?? HAVEN;
    case 'bank': return hildSeat(w);
    case 'fields': return first('glasshouse', 'windmill', 'farm') ?? HAVEN;
    case 'wood': return first('sawmill') ?? HAVEN;
    case 'harbor': return first('harbor', 'pier', 'fishery') ?? hildSeat(w);
    case 'hall': return first('guildhall', 'granary') ?? HAVEN;
    case 'light': return first('lighthouse', 'watchtower', 'beacon') ?? hildSeat(w);
    case 'market': return first('market') ?? HAVEN;
    case 'mill': return first('watermill', 'windmill') ?? HAVEN;
    case 'wreck': return w.story.incident ?? hildSeat(w);
    case 'valley': return w.buildings.reduce((far, b) => (Math.hypot(b.x - HAVEN.x, b.y - HAVEN.y) > Math.hypot(far.x - HAVEN.x, far.y - HAVEN.y) ? b : far), HAVEN);
    default: return { x: HAVEN.x - 1.4, y: HAVEN.y + 0.2 };
  }
}

/** Una is a child until the council of shores (chapter 37). */
const grown = (w, who) => (who === 'una' && w.story.chapter >= 36 ? 'unaGrown' : who);
/** The pages of a scene: talk, then a choice or the chapter's card. */
function pagesOf(w, scene) {
  if (scene.kind === 'tale') {
    const tale = TALES.find((t) => t.id === scene.id);
    return tale.lines.map(([who, text, mood], i) => ({ who: grown(w, who), text, mood, tale: i === tale.lines.length - 1 ? tale : null }));
  }
  const pages = sceneLines(w, scene.n).map((l) => ({ ...l })),
    council = scene.kind === 'chapter' && decisionForChapter(scene.n);
  if (council && !choiceOf(w, council.id)) pages.push({ who: whoSays(council.voice, scene.n), text: council.prompt, council });
  scene.kind === 'chapter' && scene.n < SCENES.length && pages.push({ card: !0 });
  return pages;
}
/** The person a chapter's voice names ("Skipper Astrid · the Wayfarer"). */
export function whoSays(voice, chapter = 0) {
  const v = voice.toLowerCase(),
    who = Object.keys(CAST).find((k) => k !== 'unaGrown' && v.includes(CAST[k].name.toLowerCase().split(' ').at(-1))) ?? (v.includes('hallvard') ? 'hallvard' : 'thora');
  return who === 'una' && chapter >= 36 ? 'unaGrown' : who;
}
export const faceOf = (voice, chapter) => faceAt(whoSays(voice, chapter), chapter);

export function StoryScene({ world: w, scene, stage, onChange, onDone, tap }) {
  const [pages, setPages] = React.useState(() => pagesOf(w, scene)),
    [at, setAt] = React.useState(0),
    ref = React.useRef(null),
    page = pages[Math.min(at, pages.length - 1)],
    chapter = scene.kind !== 'tale' ? scene.n : -1,
    tale = scene.kind === 'tale' ? TALES.find((t) => t.id === scene.id) : null,
    waits = !!(page?.tale || page?.council || page?.card),
    last = at >= pages.length - 1,
    next = () => {
      if (waits) return;
      tap?.();
      last ? onDone() : setAt(at + 1);
    },
    // Skip goes to the next page that wants something from the player, or ends the scene.
    skip = () => {
      const n = pages.findIndex((p, i) => i > at && (p.tale || p.council || p.card));
      n >= 0 ? setAt(n) : waits ? null : onDone();
    };
  React.useEffect(() => {
    const cam = stage?.camera?.();
    // ships that come into a scene lie on the river while it is played, and the map looks at the nearest of them
    const ships = tale ? [] : sceneShips(w, sceneFleet(scene.n));
    light.ships = ships;
    stage?.glide?.(ships[0] ?? placeOf(w, tale ? tale.at : scenePlace(scene.n)));
    // the light goes over to the scene's hour in a second or so, and back at once when it ends
    const hour = tale ? (tale.hour ?? null) : sceneHour(scene.n);
    let frame = 0;
    if (hour != null) {
      const from = clockOf(w.time) * 24,
        way = hour >= from ? hour - from : hour + 24 - from,
        t0 = performance.now(),
        step = () => {
          const k = Math.min(1, (performance.now() - t0) / 1300);
          light.hour = (from + way * k * k * (3 - 2 * k)) % 24;
          k < 1 && (frame = requestAnimationFrame(step));
        };
      frame = requestAnimationFrame(step);
    }
    return () => {
      cancelAnimationFrame(frame);
      light.hour = null;
      light.ships = [];
      cam && stage?.glideBack?.(cam);
    };
  }, []);
  React.useEffect(() => {
    ref.current?.focus({ preventScroll: !0 });
    const key = (e) => {
      if (e.key === 'Escape') (e.preventDefault(), skip());
      else if ((e.key === 'ArrowRight' || ((e.key === 'Enter' || e.key === ' ') && e.target === ref.current)) && !waits)
        (e.preventDefault(), next());
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [at, pages]);
  if (!page) return null;
  const who = page.who ? CAST[page.who] : null,
    firstTime = page.who && pages.findIndex((p) => p.who === page.who) === at,
    act = chapter >= 0 && chapter < 48 && chapter % 4 === 0 && at === 0 ? chapter / 4 : -1,
    done = chapter > 0 && at === 0 && scene.kind === 'chapter' ? CHAPTERS[chapter - 1] : null,
    talkCount = pages.filter((p) => !p.card).length;
  return jsxs('div', {
    className: `story-scene ${page.card ? 'is-card' : ''}`,
    role: 'dialog',
    'aria-modal': !0,
    'aria-label': tale ? tale.title : chapter < 48 ? `Chapter ${chapter + 1}: ${CHAPTERS[chapter].title}` : 'The end of the story',
    children: [
      jsx('div', { className: 'scene-shade', onClick: next }),
      jsxs('div', {
        className: 'scene-top',
        children: [
          act >= 0
            ? jsxs('div', { className: 'scene-act', children: [jsx('small', { children: `Part ${ROMAN[act]}` }), jsx('strong', { children: ACTS[act].title })] })
            : tale
              ? jsxs('div', { className: 'scene-act is-tale', children: [jsx('small', { children: 'A matter for the council' }), jsx('strong', { children: tale.title })] })
              : null,
          done &&
            jsxs('div', {
              className: 'scene-reward',
              children: [jsx(Er, { size: 14 }), ` ${done.title}`, jsx('b', { children: ` +${(chapter === 4 ? 350 : done.reward).toLocaleString()} gold` })],
            }),
        ],
      }),
      !page.card && !(waits && !page.council) &&
        jsx('button', { className: 'scene-skip', onClick: skip, children: 'Skip' }),
      page.card
        ? jsx(ChapterCard, { w, n: chapter, go: () => (tap?.(), onDone()), focus: ref })
        : jsxs('div', {
            className: `scene-panel ${page.who ? '' : 'is-teller'} ${waits ? 'has-choice' : ''}`,
            children: [
              jsxs(waits ? 'div' : 'button', {
                className: 'scene-line',
                ref: waits ? null : ref,
                onClick: waits ? void 0 : next,
                children: [
                  who && jsx(Character, { person: faceAt(page.who, tale ? w.story.chapter : chapter, page.mood), className: 'scene-portrait' }),
                  jsxs('span', {
                    className: 'scene-words',
                    'aria-live': 'polite',
                    children: [
                      who &&
                        jsxs('span', {
                          className: 'scene-name',
                          children: [jsx('b', { children: who.name }), firstTime && jsx('small', { children: who.role })],
                        }),
                      jsx('span', { className: 'scene-text', children: page.text }, at),
                    ],
                  }),
                  !waits && jsx('span', { className: 'scene-next', 'aria-hidden': !0, children: jsx(qn, { size: 20 }) }),
                ],
              }),
              page.tale &&
                jsx('div', {
                  className: 'scene-choices',
                  children: ['a', 'b'].map((c) => {
                    const short = taleShort(w, page.tale, c);
                    return jsxs(
                      'button',
                      {
                        disabled: !!short,
                        onClick: () => {
                          const then = answerTale(w, page.tale.id, c);
                          if (!then) return;
                          tap?.();
                          setPages([...pages.slice(0, at), { ...page, tale: null }, ...then.map((l) => ({ ...l, who: grown(w, l.who) }))]);
                          setAt(at + 1);
                          onChange();
                        },
                        children: [jsx('b', { children: page.tale[c].say }), jsx('small', { children: short || effectText(taleEffect(w, page.tale, c)) })],
                      },
                      c,
                    );
                  }),
                }),
              page.council &&
                jsxs(Fragment, {
                  children: [
                    jsx('div', {
                      className: 'scene-choices',
                      children: ['a', 'b'].map((c) =>
                        jsxs(
                          'button',
                          {
                            onClick: () => {
                              if (!decide(w, page.council.id, c)) return;
                              tap?.();
                              setPages(pages.map((p) => (p === page ? { ...p, council: null } : p)));
                              setAt(at + 1);
                              onChange();
                            },
                            children: [jsx('b', { children: page.council.options[c].title }), jsx('small', { children: page.council.options[c].effect })],
                          },
                          c,
                        ),
                      ),
                    }),
                    jsx('button', { className: 'scene-later', onClick: () => setAt(at + 1), children: 'Decide later, in the journal' }),
                  ],
                }),
              talkCount > 1 && !waits &&
                jsx('span', {
                  className: 'scene-dots',
                  'aria-hidden': !0,
                  children: pages.slice(0, talkCount).map((_, i) => jsx('i', { className: i <= at ? 'on' : '' }, i)),
                }),
            ],
          }),
    ],
  });
}

function ChapterCard({ w, n, go, focus }) {
  const c = CHAPTERS[n],
    all = campaignObjectives(w),
    goals = all.filter((g) => !/ delivered$/.test(g.label)),
    // the shipment on one line: "Deliver 40 timber, 25 stone and 157 gold"
    owed = all.filter((g) => / delivered$/.test(g.label)).map((g) => `${g.target.toLocaleString()} ${g.label.split(' ')[0].toLowerCase()}`),
    opens = hf.filter((o) => o.unlock === n);
  return jsxs('div', {
    className: 'scene-card',
    children: [
      jsxs('div', {
        className: 'scene-card-head',
        children: [
          jsxs('small', { children: ['Chapter ', jsx('span', { children: n + 1 })] }),
          jsx('h2', { children: c.title }),
        ],
      }),
      jsx('ul', {
        className: 'scene-goals',
        children: goals.map((g) =>
          jsxs(
            'li',
            {
              className: g.done ? 'done' : '',
              children: [
                g.done ? jsx(Er, { size: 13 }) : jsx('i', {}),
                jsx('span', { children: g.label }),
                g.target > 1 && jsx('b', { children: g.done ? '' : g.value > 0 ? `${g.value}/${g.target}` : g.target }),
              ],
            },
            g.label,
          ),
        ),
      }),
      owed.length > 0 &&
        jsxs('p', { className: 'scene-owed', children: ['Deliver ', jsx('b', { children: owed.length > 1 ? `${owed.slice(0, -1).join(', ')} and ${owed.at(-1)}` : owed[0] })] }),
      jsx('p', { className: 'scene-hint', children: c.hint }),
      jsxs('div', {
        className: 'scene-card-foot',
        children: [
          opens.length > 0 && jsxs('span', { className: 'scene-opens', children: ['New in Build: ', jsx('b', { children: opens.map((o) => o.name).join(', ') })] }),
          jsxs('button', { className: 'scene-go', ref: focus, onClick: go, children: ['To work', jsx(qn, { size: 18 })] }),
        ],
      }),
    ],
  });
}
