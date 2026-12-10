// Pass your Three.js namespace and a UV-space impression sampler returning 0…1.
export function makeWaxGeometry(T, press = () => 0) {
  const nx = 80,
    ny = 88;
  const pos = [],
    uv = [],
    indices = [],
    flow = [],
    pool = [];
  const smooth = T.MathUtils.smoothstep;
  function point(u, v, scale, depth, face) {
    const sx = 2 * u - 1,
      sy = 2 * v - 1;
    // Round a square with straight runs and broad, hand-pressed corners.
    const cx = T.MathUtils.clamp(sx, -0.81, 0.81),
      cy = T.MathUtils.clamp(sy, -0.81, 0.81);
    const dx = sx - cx,
      dy = sy - cy,
      len = Math.hypot(dx, dy);
    const arc = len ? Math.max(Math.abs(dx), Math.abs(dy)) / len : 0;
    const angle = Math.atan2(sy, sx),
      radius = Math.max(Math.abs(sx), Math.abs(sy));
    const rim = smooth(radius, 0.65, 1);
    const ripple =
      0.009 * Math.sin(3 * angle + 0.5) +
      0.01 * Math.sin(7 * angle + 1.7) +
      0.0035 * Math.sin(13 * angle);
    const x = (cx + dx * arc) * 0.5 * scale * (1 + rim * ripple);
    const y = (cy + dy * arc) * 0.56 * scale * (1 + rim * ripple);
    const soft = 0.006 * Math.sin(3.2 * sx + 1.2) * Math.cos(3.7 * sy);
    const lip = 0.014 * Math.exp(-(((radius - 0.91) / 0.065) ** 2));
    const z =
      depth +
      soft +
      rim * 0.006 * Math.sin(5 * angle) +
      (face ? lip - 0.013 * press(u, v) : 0);
    pos.push(x, y, z);
    uv.push(u, v);
    // Two independent, area-balancing deformations share the front and back.
    // Neither shears the printed character away from the surface.
    const drift = 0.014 * rim * Math.sin(angle * 3 + 0.6);
    flow.push(
      x + drift * Math.cos(angle),
      y + drift * Math.sin(angle),
      z + 0.014 * rim * Math.sin(2 * angle + 0.5),
    );
    const sag = 0.015 * rim * smooth(-sy, -0.45, 0.96);
    pool.push(
      x + 0.01 * rim * Math.sin(2 * angle - 0.6),
      y - sag,
      z + 0.01 * Math.cos(2.8 * sx - 2.3 * sy),
    );
    return pos.length / 3 - 1;
  }
  const grid = (x, y) => y * (nx + 1) + x;
  for (let y = 0; y <= ny; y++)
    for (let x = 0; x <= nx; x++) point(x / nx, y / ny, 0.932, 0.055, true);
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      const a = grid(x, y),
        b = a + 1,
        d = grid(x, y + 1),
        c = d + 1;
      indices.push(a, b, c, a, c, d);
    }
  const faceCount = indices.length;
  let ring = [];
  for (let x = 0; x < nx; x++) ring.push(grid(x, 0));
  for (let y = 0; y < ny; y++) ring.push(grid(nx, y));
  for (let x = nx; x > 0; x--) ring.push(grid(x, ny));
  for (let y = ny; y > 0; y--) ring.push(grid(0, y));
  const boundary = ring.slice();
  // Roll the rim continuously around the whole impression into a sealed back.
  for (const [scale, depth] of [
    [0.963, 0.066],
    [0.992, 0.054],
    [1.005, 0.029],
    [1, 0],
    [0.985, -0.035],
    [0.95, -0.052],
    [0.9, -0.058],
  ]) {
    const next = boundary.map((id) =>
      point(uv[2 * id], uv[2 * id + 1], scale, depth, false),
    );
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      indices.push(ring[i], next[i], next[j], ring[i], next[j], ring[j]);
    }
    ring = next;
  }
  const back = point(0.5, 0.5, 1, -0.058, false);
  ring.forEach((id, i) => indices.push(id, back, ring[(i + 1) % ring.length]));
  const geometry = new T.BufferGeometry();
  geometry.setIndex(indices);
  geometry.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
  geometry.addGroup(0, faceCount, 0);
  geometry.addGroup(faceCount, indices.length - faceCount, 1);
  geometry.computeVertexNormals();
  const poses = [flow, pool].map(
    (data) => new T.Float32BufferAttribute(data, 3),
  );
  // Supply matching normals so the light travels with the deforming rim.
  const base = geometry.getAttribute('position'),
    baseNormal = geometry.getAttribute('normal');
  geometry.morphAttributes.normal = poses.map((pose) => {
    geometry.setAttribute('position', pose);
    geometry.deleteAttribute('normal');
    geometry.computeVertexNormals();
    return geometry.getAttribute('normal');
  });
  geometry.setAttribute('position', base);
  geometry.setAttribute('normal', baseNormal);
  geometry.morphAttributes.position = poses;
  return geometry;
}
