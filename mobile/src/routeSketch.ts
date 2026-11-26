// A tiny route drawing for the back of a card: the track as an SVG path,
// fitted into a w×h box. Not a map, just the shape of the journey.

/**
 * Equirectangular projection scaled by cos(mean latitude), aspect kept and
 * centred, north up. Longitudes are unwrapped so a route crossing the 180°
 * line stays one short stroke. Returns null for fewer than two points.
 */
export function routeSketchPath(points: { lat: number; lng: number }[], w: number, h: number, pad = 6): string | null {
  if (points.length < 2) return null;

  const lngs: number[] = [points[0].lng];
  for (let i = 1; i < points.length; i++) {
    let lng = points[i].lng;
    const prev = lngs[i - 1];
    while (lng - prev > 180) lng -= 360;
    while (lng - prev < -180) lng += 360;
    lngs.push(lng);
  }
  const lats = points.map((p) => p.lat);
  const meanLat = lats.reduce((s, v) => s + v, 0) / lats.length;
  const kx = Math.max(0.2, Math.cos((meanLat * Math.PI) / 180));
  const xs = lngs.map((v) => v * kx);

  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...lats);
  const maxY = Math.max(...lats);
  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);
  const scale = Math.min((w - 2 * pad) / spanX, (h - 2 * pad) / spanY);
  const offX = (w - spanX * scale) / 2;
  const offY = (h - spanY * scale) / 2;

  return xs
    .map((x, i) => {
      const px = offX + (x - minX) * scale;
      const py = offY + (maxY - lats[i]) * scale;
      return `${i === 0 ? 'M' : 'L'}${px.toFixed(1)} ${py.toFixed(1)}`;
    })
    .join(' ');
}
