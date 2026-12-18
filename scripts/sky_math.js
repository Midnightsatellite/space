// ---- same orbit maths as the 3D app (JPL approximate elements; Schlyter Sun & Moon) ----
const EL = { Mercury: [0.38709927, 0.20563593, 252.25032350, 149472.67411175, 77.45779628, 0.16047689], Venus: [0.72333566, 0.00677672, 181.97909950, 58517.81538729, 131.60246718, 0.00268329],
  Earth: [1.00000261, 0.01671123, 100.46457166, 35999.37244981, 102.93768193, 0.32327364], Mars: [1.52371034, 0.09339410, -4.55343205, 19140.30268499, -23.94362959, 0.44441088],
  Jupiter: [5.20288700, 0.04838624, 34.39644051, 3034.74612775, 14.72847983, 0.21252668], Saturn: [9.53667594, 0.05386179, 49.95424423, 1222.49362201, 92.59887831, -0.41897216] };
const kep = (M, e) => { let E = M; for (let i = 0; i < 30; i++) { const d = (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); E -= d; if (Math.abs(d) < 1e-10) break; } return E; };
function helio(p, d) { const [a, e, L0, Lr, w0, wr] = EL[p], T = d / 36525, L = L0 + Lr * T, w = w0 + wr * T, E = kep(norm(L - w) * D2R, e);
  const nu = 2 * Math.atan2(Math.sqrt(1 + e) * Math.sin(E / 2), Math.sqrt(1 - e) * Math.cos(E / 2)), r = a * (1 - e * Math.cos(E)), lon = nu + w * D2R; return [r * Math.cos(lon), r * Math.sin(lon)]; }
function sunLon(d0) { const d = d0 + 1.5, w = 282.9404 + 4.70935e-5 * d, e = 0.016709 - 1.151e-9 * d, M = norm(356.0470 + 0.9856002585 * d) * D2R, E = kep(M, e);
  return norm(Math.atan2(Math.sqrt(1 - e * e) * Math.sin(E), Math.cos(E) - e) * R2D + w); }
function moonLon(d0) { const d = d0 + 1.5, N = norm(125.1228 - 0.0529538083 * d) * D2R, i = 5.1454 * D2R, w = norm(318.0634 + 0.1643573223 * d) * D2R, e = 0.0549, Mdeg = norm(115.3654 + 13.0649929509 * d), M = Mdeg * D2R, E = kep(M, e);
  const xv = Math.cos(E) - e, yv = Math.sqrt(1 - e * e) * Math.sin(E), v = Math.atan2(yv, xv), r = Math.hypot(xv, yv);
  let lon = Math.atan2(r * (Math.sin(N) * Math.cos(v + w) + Math.cos(N) * Math.sin(v + w) * Math.cos(i)), r * (Math.cos(N) * Math.cos(v + w) - Math.sin(N) * Math.sin(v + w) * Math.cos(i))) * R2D;
  const Ms = norm(356.0470 + 0.9856002585 * d), ws = 282.9404 + 4.70935e-5 * d, Lm = Mdeg + w * R2D + N * R2D, Dd = (Lm - Ms - ws) * D2R;
  lon += -1.274 * Math.sin(M - 2 * Dd) + 0.658 * Math.sin(2 * Dd) - 0.186 * Math.sin(Ms * D2R); return norm(lon); }
const elong = (p, t) => { const d = dOf(t), [x, y] = helio(p, d), [ex, ey] = helio('Earth', d); return sgn(Math.atan2(y - ey, x - ex) * R2D - sunLon(d)); };
const moonAng = t => norm(moonLon(dOf(t)) - sunLon(dOf(t)));   // 0 new, 180 full

