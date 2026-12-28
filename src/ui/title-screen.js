// v20: the title. A painted sea (art-source/v20/title.js) in the shape of the screen, the name, and as few buttons as
// will do. The story itself begins with the first scene (progression/story.js), not with a paragraph here.
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { DIFFICULTY } from '../progression/difficulty.js';
import { qn } from './icons.js';

const { jsx, jsxs } = jsxRuntime;

export function TitlePicture() {
  return jsxs('picture', {
    className: 'tw-title-art',
    children: [
      jsx('source', { media: '(max-aspect-ratio: 1/1)', srcSet: './art/title-tall.webp?v=200' }),
      jsx('img', { src: './art/title-wide.webp?v=200', alt: '', draggable: !1 }),
    ],
  });
}
export function TitleName() {
  return jsxs('div', {
    className: 'tw-title-name',
    children: [jsx('strong', { children: 'Tideweald' }), jsx('span', { children: 'A Northern Covenant' })],
  });
}
export function TitleScreen({ resume, onBegin, onFreeBuild }) {
  const [difficulty, setDifficulty] = React.useState('steady'),
    [fresh, setFresh] = React.useState(!resume);
  return jsxs('section', {
    className: 'tw-title',
    'aria-label': 'Tideweald',
    children: [
      jsx(TitlePicture, {}),
      jsx(TitleName, {}),
      jsxs('div', {
        className: 'tw-title-menu',
        children: [
          jsx('p', {
            className: 'tw-title-lead',
            children: 'In 985 twenty-five ships sailed west from Iceland. Fourteen arrived. This is about the others.',
          }),
          resume &&
            jsxs('button', {
              className: 'tw-title-go',
              onClick: resume.onResume,
              children: [resume.label, jsx(qn, { size: 18 })],
            }),
          fresh
            ? jsxs(jsxRuntime.Fragment, {
                children: [
                  jsx('div', {
                    className: 'tw-title-difficulty',
                    role: 'radiogroup',
                    'aria-label': 'Difficulty',
                    children: Object.entries(DIFFICULTY).map(([id, d]) =>
                      jsx(
                        'button',
                        {
                          type: 'button',
                          role: 'radio',
                          'aria-checked': difficulty === id,
                          className: difficulty === id ? 'is-on' : '',
                          onClick: () => setDifficulty(id),
                          children: d.name,
                        },
                        id,
                      ),
                    ),
                  }),
                  jsx('small', { className: 'tw-title-note', children: DIFFICULTY[difficulty].text }),
                  jsxs('button', {
                    className: `tw-title-go ${resume ? 'is-second' : ''}`,
                    onClick: () => onBegin(difficulty),
                    children: [resume ? 'Begin a new expedition' : 'Begin expedition', jsx(qn, { size: 18 })],
                  }),
                ],
              })
            : jsx('button', { className: 'tw-title-link', onClick: () => setFresh(!0), children: 'Begin a new expedition' }),
          jsx('button', { className: 'tw-title-link', onClick: onFreeBuild, children: 'Free build, everything unlocked' }),
        ],
      }),
    ],
  });
}
