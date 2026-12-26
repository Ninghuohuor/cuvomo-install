'use client';
// React 18/19 • @cuvomo/like-burst 0.4.6. Keep this adapter with its pinned version.
import React, {useLayoutEffect, useRef} from 'react';
import {LikeBurst} from '@cuvomo/like-burst';
import '@cuvomo/like-burst/styles.css';
export function Favorite({
  label,
  defaultSaved = false,
  onChange,
  size = 48,
  theme = 'light',
  reducedMotion = false,
  className,
  lang = 'en',
}) {
  const root = useRef(null),
    initial = useRef(defaultSaved);
  const px = Math.min(80, Math.max(44, Number(size) || 48)) + 'px';
  useLayoutEffect(() => {
    const button = root.current.querySelector('button');
    if (!button) return;
    button.setAttribute('aria-label', label);
    button.setAttribute('lang', lang);
    button.removeAttribute('aria-describedby');
    for (const el of [
      button,
      button.closest('.recipe'),
      button.querySelector('.like-burst-heart'),
    ]) {
      if (el) Object.assign(el.style, {minWidth: px, width: px, minHeight: px, height: px});
    }
  }, [label, lang, px]);
  return (
    <div className={className} ref={root} style={{width: px}}>
      <LikeBurst
        params={{likeShowCount: false, likeInitiallyActive: initial.current, initialCount: 0}}
        theme={theme}
        reducedMotion={reducedMotion}
        onLikedChange={onChange}
      />
    </div>
  );
}
