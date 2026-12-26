const PI = Math.PI;
// percurso de retângulo com cantos redondos, no sentido horário: distância andada -> [x, z, direção]
export function volta([a, b, c, d], i, r) {
  const x0 = a + i, x1 = b - i, z0 = c + i, z1 = d - i, w = x1 - x0 - 2 * r, h = z1 - z0 - 2 * r, q = r * PI / 2, L = 2 * (w + h) + 4 * q, lados = [[x0 + r, z0, 1, 0, w], [x1, z0 + r, 0, 1, h], [x1 - r, z1, -1, 0, w], [x0, z1 - r, 0, -1, h]];
  return { L, em(s) { s = (s % L + L) % L; for (const [x, z, dx, dz, l] of lados) { if (s < l) return [x + dx * s, z + dz * s, Math.atan2(dx, dz)]; s -= l; if (s < q) { const k = s / r, C = Math.cos(k), S = Math.sin(k), nx = -dz, nz = dx; return [x + dx * l + nx * r * (1 - C) + dx * r * S, z + dz * l + nz * r * (1 - C) + dz * r * S, Math.atan2(dx * C + nx * S, dz * C + nz * S)]; } s -= q; } return [lados[0][0], lados[0][1], PI / 2]; } };
}
