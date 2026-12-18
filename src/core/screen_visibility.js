// Birleşik optik bankta lazer ve cisim aynı anda bulunur. Periskop ayrı bir düzenektir.
export function visibleOnScreen(activeScreen, screen) {
  return !screen || !activeScreen || activeScreen === screen ||
    (activeScreen === 'combined' && ['reflection', 'rays', 'image'].includes(screen));
}
