// Keep speaker changes consistent on the cover and in the experiment helper.
export const portraits = {
  ekin: 'assets/ekin_cutout.webp',
  fiz: 'assets/fiz-question.webp',
  success: 'assets/fiz-portrait.webp',
};

// The face moves about its lower edge. Each gesture finishes at rest, so
// a long measurement or a slow reader never has a looping distraction.
const gestures = {
  lean: [
    {offset:.4, transform:'translate(2px,-1px) rotate(3.5deg)'},
    {offset:.66, transform:'translate(2px,-1px) rotate(3deg)'}
  ],
  nod: [
    {offset:.25, transform:'translateY(-1px) rotate(-1deg)'},
    {offset:.52, transform:'translateY(3px) rotate(2deg)'},
    {offset:.78, transform:'translateY(-.5px)'}
  ],
  inspect: [
    {offset:.34, transform:'translate(2px,-3px) rotate(5deg)'},
    {offset:.62, transform:'translate(2px,-2px) rotate(4deg)'}
  ],
  lift: [
    {offset:.18, transform:'translateY(2px) rotate(1deg)'},
    {offset:.52, transform:'translateY(-6px) rotate(-4deg)'},
    {offset:.8, transform:'translateY(.8px) rotate(1deg)'}
  ],
  listen: [{offset:.52, transform:'translateY(-2px) rotate(-1.5deg)'}],
};

export function presentSpeaker(image, caption, face, animate, gesture, entering = false) {
  const changed = image.getAttribute('src') !== portraits[face];
  const move = animate && !matchMedia('(prefers-reduced-motion: reduce)').matches;
  const host = image.parentElement;
  // A reopened bubble must not flash a portrait from the previous experiment.
  const swap = move && changed && !entering && image.complete && image.naturalWidth;
  const start = move && !changed && image.getAnimations().length ? getComputedStyle(image).transform : 'none';
  host.querySelector('[data-outgoing]')?.remove();
  for (const node of [image, caption]) node.getAnimations().forEach(a => a.cancel());
  if (swap) {
    const previous = image.cloneNode();
    previous.dataset.outgoing = '';
    previous.setAttribute('aria-hidden', 'true');
    previous.style.cssText = 'position:absolute;inset:0;pointer-events:none';
    host.append(previous);
    const out = previous.animate([{opacity:1}, {opacity:0, transform:'translateY(2px)'}],
      {duration:150, easing:'ease-out', fill:'forwards'});
    out.onfinish = () => previous.remove();
  }
  if (changed) image.src = portraits[face];
  image.dataset.face = face;
  const action = gesture || (face === 'ekin' ? 'lean' : face === 'success' ? 'lift' : 'listen');
  image.dataset.gesture = action;
  if (!move) return;
  const easing = 'cubic-bezier(.22,.7,.15,1)';
  const entry = face === 'ekin' ? 'translate(-3px,2px) rotate(-2deg)' : 'translateY(4px) rotate(2deg)';
  const poses = gestures[action] || gestures.listen;
  // Use per-segment easing to leave a short beat at the point of attention.
  image.animate([
    {transform:changed ? entry : start, easing:'ease-out'},
    ...poses.map(pose => ({...pose,easing:'ease-in-out'})),
    {transform:'none'}
  ], {duration:action === 'listen' ? 320 : 500});
  if (changed) image.animate([{opacity:0}, {opacity:1}], {duration:150, easing});
  caption.animate([{opacity:.32, transform:'translateY(2px)'}, {opacity:1, transform:'none'}],
    {easing, duration:185, delay:swap ? 55 : 15, fill:'backwards'});
}
