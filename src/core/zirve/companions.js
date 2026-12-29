// Keep speaker changes consistent on the cover and in the experiment helper.
export const portraits = {
  ekin: 'assets/ekin_cutout.webp',
  fiz: 'assets/fiz-question.webp',
  success: 'assets/fiz-portrait.webp',
};

export function presentSpeaker(image, caption, face, animate) {
  const changed = image.getAttribute('src') !== portraits[face];
  const move = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const host = image.parentElement;
  host.querySelector('[data-outgoing]')?.remove();
  for (const node of [image, caption]) node.getAnimations().forEach((a) => a.cancel());
  if (move && changed && image.naturalWidth) {
    const previous = image.cloneNode();
    previous.dataset.outgoing = '';
    previous.setAttribute('aria-hidden', 'true');
    previous.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    host.append(previous);
    const out = previous.animate([{opacity: 1}, {opacity: 0}], {duration: 160, fill: 'forwards'});
    out.onfinish = () => previous.remove();
  }
  if (changed) image.src = portraits[face];
  image.dataset.face = face;
  if (!move) return;
  const timing = {duration: 260, easing: 'cubic-bezier(.22,.7,.15,1)'};
  const from = face === 'ekin' ? 'translateX(-4px) rotate(-1deg)' : 'translateY(5px)';
  image.animate([
    {opacity: changed ? 0 : 1, transform: changed ? from : 'none'},
    {opacity: 1, transform: face === 'success' ? 'translateY(-3px)' : 'translateY(-1px)', offset: .65},
    {opacity: 1, transform: 'none'},
  ], timing);
  caption.animate([{opacity: .4, transform: 'translateY(2px)'}, {opacity: 1, transform: 'none'}],
    {...timing, duration: 170});
}
