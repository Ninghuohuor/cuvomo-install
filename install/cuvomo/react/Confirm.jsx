'use client';
// React 18/19 • @cuvomo/hold-to-confirm 0.4.10
import React, {useLayoutEffect, useRef} from 'react';
import {HoldToConfirm} from '@cuvomo/hold-to-confirm';
import '@cuvomo/hold-to-confirm/styles.css';
export function Confirm({
  label,
  hint,
  lang = 'en',
  duration = 1500,
  height = 48,
  onConfirm,
  reset = 0,
  theme = 'light',
  reducedMotion = false,
  className,
  requireHold = true,
}) {
  const root = useRef(null);
  const ms = Math.min(5000, Math.max(500, Number(duration) || 1500));
  useLayoutEffect(() => {
    const button = root.current.querySelector('button');
    if (!button) return;
    button.setAttribute('lang', lang);
    const help = document.getElementById(button.getAttribute('aria-describedby'));
    if (help && root.current.contains(help)) {
      help.lang = hint ? lang : 'en';
      help.textContent =
        hint || 'Hold for ' + ms / 1000 + ' seconds. Release early or press Escape to cancel.';
    }
    button
      .closest('.recipe')
      ?.style.setProperty('--focus-hold-height', Math.max(44, Number(height) || 48) + 'px');
  }, [hint, lang, height, reset, ms]);
  return (
    <div
      className={className}
      ref={root}
      onClickCapture={(e) => {
        if (requireHold && e.detail === 0) e.stopPropagation();
      }}
    >
      <HoldToConfirm
        params={{holdLabel: label, holdMs: ms, cancelTolerance: 0}}
        onConfirm={onConfirm}
        reset={reset}
        theme={theme}
        reducedMotion={reducedMotion}
      />
    </div>
  );
}
