'use client';

import { useState } from 'react';
import idioms from '../data/data.json';
import Icon from './Icon';

/** Flip-card carousel for the idioms in data.json. Starts on today's idiom. */
export default function IdiomCarousel() {
  const dayIndex = Math.floor(Date.now() / 86_400_000) % Math.max(idioms.length, 1);
  const [index, setIndex] = useState(dayIndex);
  const [flipped, setFlipped] = useState(false);
  if (idioms.length === 0) return null;
  const item = idioms[index];

  const go = (delta: number) => {
    setFlipped(false);
    setIndex((i) => (i + delta + idioms.length) % idioms.length);
  };

  return (
    <div className="flash-wrap">
      <button
        type="button"
        className={`flashcard${flipped ? ' flipped' : ''}`}
        onClick={() => setFlipped((f) => !f)}
        aria-label={flipped ? `Meaning of ${item.idiom}. Click to see the idiom.` : `${item.idiom}. Click to reveal the meaning.`}
      >
        <div className="flash-inner">
          <div className="flash-face flash-front">
            <span className="badge">{item.level}</span>
            <h3>“{item.idiom}”</h3>
            <span className="flash-hint">
              <Icon name="refresh" /> Tap to reveal the meaning
            </span>
          </div>
          <div className="flash-face flash-back">
            <span className="badge badge-accent">Meaning</span>
            <p className="meaning">{item.meaning}</p>
            <blockquote>{item.example}</blockquote>
          </div>
        </div>
      </button>
      <div className="flash-controls">
        <button type="button" className="icon-btn" aria-label="Previous idiom" onClick={() => go(-1)}>
          <Icon name="chevronLeft" />
        </button>
        <span className="flash-count">
          {index + 1} / {idioms.length}
        </span>
        <button type="button" className="icon-btn" aria-label="Next idiom" onClick={() => go(1)}>
          <Icon name="chevronRight" />
        </button>
      </div>
    </div>
  );
}
