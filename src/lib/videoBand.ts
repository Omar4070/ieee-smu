/**
 * Background video bands (home hero, About and Join headers): three muted loops of the
 * chapter's own footage side by side under a flat navy tint, the middle one alone on phones.
 *
 * - They play continuously, paused only while the band is off screen (nobody sees that).
 * - Never under reduced motion: each rests on a real moment of itself (no poster frames;
 *   the loops open on a dip from black, so a still at 0 s would be black).
 * - A pause button, since anything moving longer than five seconds must be stoppable.
 * - Phones never load the side loops (`.band-side`, hidden under 700px).
 *
 * Markup: a `[data-video-band]` element holding the <video> elements (preload="none") and a
 * `[data-band-pause]` button with `.i-pause` / `.i-play` icons.
 */
export function initVideoBand(band: HTMLElement) {
  const motion = matchMedia('(prefers-reduced-motion: no-preference)');
  const phone = matchMedia('(max-width: 699px)');
  const videos = [...band.querySelectorAll<HTMLVideoElement>('video')];
  const button = band.querySelector<HTMLButtonElement>('[data-band-pause]');
  let stopped = false;
  let onScreen = true;

  const rest = (v: HTMLVideoElement) => {
    v.preload = 'auto';
    const seek = () => {
      if (v.currentTime < 0.5) v.currentTime = Math.min(1.5, v.duration / 3 || 1.5);
    };
    if (v.readyState >= 1) seek();
    else v.addEventListener('loadedmetadata', seek, { once: true });
  };

  const sync = () => {
    const play = motion.matches && !stopped;
    for (const v of videos) {
      if (phone.matches && v.classList.contains('band-side')) {
        v.pause();
        continue;
      }
      if (play && onScreen) {
        v.preload = 'auto';
        v.play().catch(() => {});
      } else {
        v.pause();
        if (!play) rest(v);
      }
    }
    if (button) {
      button.hidden = !motion.matches;
      button.classList.toggle('is-paused', !play);
      button.setAttribute('aria-label', play ? 'Pause the background video' : 'Play the background video');
    }
  };

  button?.addEventListener('click', () => {
    stopped = !stopped;
    sync();
  });
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    sync();
  }).observe(band);
  motion.addEventListener('change', sync);
  phone.addEventListener('change', sync);
  sync();
}
