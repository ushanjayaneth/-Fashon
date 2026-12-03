import {useLayoutEffect, useRef} from 'react';
import type {Page} from '../../shared/types';
import {getDevicePreferences} from './preferences';
import '../styles/navigation-feedback.css';

let context: AudioContext | undefined;
let lastTap = -Infinity;

export function playNavigationTap() { playTap(700, 410, .027, .052); }
export function playCartFeedback() { playTap(565, 940, .056, .082); }

export function prepareSaleFeedback() {
  try {
    if (!getDevicePreferences().soundEffects || !window.AudioContext) return;
    const audio = context ??= new AudioContext();
    if (audio.state === 'suspended') void audio.resume().catch(() => {});
  } catch {
    // Audio feedback is optional and must never block the register.
  }
}

export function playSaleFeedback() {
  const audio = context;
  if (!getDevicePreferences().soundEffects || audio?.state !== 'running') return;
  try {
    const start = audio.currentTime;
    playTone(audio, start, 523.25, 523.25, .047, .110);
    playTone(audio, start + .062, 659.25, 659.25, .042, .135);
    playTone(audio, start + .113, 783.99, 783.99, .032, .175);
  } catch {
    // An unavailable audio device must never affect a recorded payment.
  }
}

function playTap(from: number, to: number, gain: number, duration: number) {
  const now = performance.now();
  if (!getDevicePreferences().soundEffects || now - lastTap < 55) return;
  prepareSaleFeedback();
  const audio = context;
  if (!audio) return;
  try {
    lastTap = now;
    playTone(audio, audio.currentTime, from, to, gain, duration);
  } catch {
    // Audio feedback is optional and must never block navigation.
  }
}

function playTone(audio: AudioContext, start: number, from: number, to: number, gain: number, duration: number) {
  const tone = audio.createOscillator();
  const volume = audio.createGain();
  tone.type = 'triangle';
  tone.frequency.setValueAtTime(from, start);
  tone.frequency.exponentialRampToValueAtTime(to, start + duration - .012);
  volume.gain.setValueAtTime(.001, start);
  volume.gain.linearRampToValueAtTime(gain, start + .008);
  volume.gain.exponentialRampToValueAtTime(.001, start + duration - .004);
  tone.connect(volume);
  volume.connect(audio.destination);
  tone.addEventListener('ended', () => {tone.disconnect(); volume.disconnect();}, {once: true});
  tone.start(start);
  tone.stop(start + duration);
}

export function reducedMotion() {
  return matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function lightweightMotion() {
  const memory = (navigator as Navigator & {deviceMemory?: number}).deviceMemory;
  return (memory !== undefined && memory <= 2) || matchMedia('(pointer: coarse)').matches;
}

export function useNavigationFeedback(page: Page | null) {
  const nav = useRef<HTMLElement>(null);
  const highlight = useRef<HTMLSpanElement>(null);
  const previous = useRef<HTMLElement | null>(null);
  const movement = useRef<Animation | null>(null);

  useLayoutEffect(() => {
    const list = nav.current, marker = highlight.current;
    if (!list || !marker) {
      previous.current = null;
      return;
    }

    const active = list.querySelector<HTMLElement>('[aria-current="page"]');
    const old = previous.current;
    previous.current = active;
    if (!active || !old || old === active || reducedMotion()) return;

    // Touch and memory-constrained devices skip the moving overlay and its
    // geometry reads. The active button changes in the same paint as the route.
    if (lightweightMotion()) return;
    const from = (movement.current ? marker : old).getBoundingClientRect();
    movement.current?.cancel();
    movement.current = null;
    marker.hidden = true;
    if (!marker.animate) return;

    const area = list.getBoundingClientRect();
    const to = active.getBoundingClientRect();
    if (!from.width || !to.width || from.bottom <= area.top || from.top >= area.bottom ||
        to.bottom <= area.top || to.top >= area.bottom) return;

    const style = getComputedStyle(active);
    Object.assign(marker.style, {
      left: `${to.left - area.left + list.scrollLeft}px`,
      top: `${to.top - area.top + list.scrollTop}px`,
      width: `${to.width}px`,
      height: `${to.height}px`,
      background: style.background,
      border: style.border,
      borderRadius: style.borderRadius,
    });
    marker.hidden = false;
    const animation = marker.animate([
      {transform: `translate(${from.left - to.left}px, ${from.top - to.top}px)`, opacity: .7},
      {transform: 'translate(0, 0)', opacity: .34, offset: .73},
      {transform: 'translate(0, 0)', opacity: 0},
    ], {duration: 240, easing: 'cubic-bezier(.32, .64, .42, 1)'});
    movement.current = animation;
    animation.onfinish = () => {
      if (movement.current !== animation) return;
      movement.current = null;
      marker.hidden = true;
    };
  }, [page]);

  return {nav, highlight};
}
