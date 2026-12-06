/**
 * Proportional-odds (cumulative logit) ordinal logistic regression, with
 * Brant's test of the proportional-odds assumption.
 *
 *   P(Y ≤ j | x) = logistic(θ_j − x·β),   j = 1 … J−1
 *
 * Same parametrization as R's MASS::polr and statsmodels' OrderedModel, so a
 * positive β means higher values of x go with higher stress categories.
 * Verified against statsmodels in tests/ordinal.test.ts.
 */
import { invert, pChi, pnorm } from "./stats";

const F = (z: number) => (z >= 0 ? 1 / (1 + Math.exp(-z)) : Math.exp(z) / (1 + Math.exp(z)));
const dens = (z: number) => { const p = F(z); return p * (1 - p); };
const Z975 = 1.959963984540054;

function standardize(X: number[][]) {
  const p = X[0].length, n = X.length;
  const m = Array.from({ length: p }, (_, k) => X.reduce((s, r) => s + r[k], 0) / n);
  const s = m.map((mk, k) => Math.sqrt(X.reduce((a, r) => a + (r[k] - mk) ** 2, 0) / (n - 1)) || 1);
  return { Z: X.map((r) => r.map((v, k) => (v - m[k]) / s[k])), m, s };
}

/** Binary logistic regression by iteratively reweighted least squares. X must include an intercept column. */
export function logistic(y: number[], X: number[][]) {
  const n = y.length, p = X[0].length;
  let b = new Array(p).fill(0), pi = new Array(n).fill(0.5), converged = false;
  for (let it = 0; it < 100; it++) {
    pi = X.map((r) => F(r.reduce((s, v, j) => s + v * b[j], 0)));
    const H = Array.from({ length: p }, () => new Array(p).fill(0)), g = new Array(p).fill(0);
    for (let i = 0; i < n; i++) { const w = pi[i] * (1 - pi[i]); for (let a = 0; a < p; a++) { g[a] += X[i][a] * (y[i] - pi[i]); for (let c = 0; c < p; c++) H[a][c] += w * X[i][a] * X[i][c]; } }
    const inv = invert(H);
    if (!inv) return null;
    const step = inv.map((r) => r.reduce((s, v, j) => s + v * g[j], 0));
    b = b.map((v, j) => v + step[j]);
    if (Math.max(...step.map(Math.abs)) < 1e-10) { converged = true; break; }
  }
  pi = X.map((r) => F(r.reduce((s, v, j) => s + v * b[j], 0)));
  return { b, pi, converged };
}

export type OrdinalCoef = { term: string; b: number; se: number; z: number; p: number; p_holm?: number; or: number; or_low: number; or_high: number; or_sd: number };
export type Brant = { chi2: number; df: number; p: number; terms: { term: string; chi2: number; df: number; p: number }[] };
export type OrdinalModel = {
  n: number; k: number; levels: number; thresholds: number[]; coefs: OrdinalCoef[];
  logLik: number; logLik0: number; lr: number; lr_df: number; lr_p: number; mcfadden: number; converged: boolean; brant: Brant | null;
};

/**
 * y: outcome category codes 0 … J−1 (every code must occur). X: predictors without an intercept.
 * Fitting uses standardized predictors for numerical stability; results are reported per original unit.
 */
export function ordinalLogit(y: number[], X: number[][], names: string[]): OrdinalModel | null {
  const n = y.length, J = Math.max(...y) + 1, p = X[0]?.length ?? 0;
  if (J < 3 || p === 0 || n <= p + J) return null;
  const counts = Array.from({ length: J }, (_, j) => y.filter((v) => v === j).length);
  if (counts.some((c) => c === 0)) return null;
  const { Z, m, s } = standardize(X);
  const K = J - 1, P = K + p;

  const eta = (par: number[]) => Z.map((r) => r.reduce((a, v, k) => a + v * par[K + k], 0));
  const ll = (par: number[]) => {
    for (let j = 1; j < K; j++) if (!(par[j] > par[j - 1])) return -Infinity;
    const e = eta(par); let L = 0;
    for (let i = 0; i < n; i++) {
      const j = y[i], hi = j < K ? F(par[j] - e[i]) : 1, lo = j > 0 ? F(par[j - 1] - e[i]) : 0, pr = hi - lo;
      if (!(pr > 0)) return -Infinity;
      L += Math.log(pr);
    }
    return L;
  };
  const grad = (par: number[]) => {
    const e = eta(par), g = new Array(P).fill(0);
    for (let i = 0; i < n; i++) {
      const j = y[i];
      const hi = j < K ? F(par[j] - e[i]) : 1, lo = j > 0 ? F(par[j - 1] - e[i]) : 0, pr = hi - lo;
      const fh = j < K ? dens(par[j] - e[i]) : 0, fl = j > 0 ? dens(par[j - 1] - e[i]) : 0;
      if (j < K) g[j] += fh / pr;
      if (j > 0) g[j - 1] -= fl / pr;
      for (let k = 0; k < p; k++) g[K + k] -= Z[i][k] * (fh - fl) / pr;
    }
    return g;
  };
  const hess = (par: number[]) => {
    const H = Array.from({ length: P }, () => new Array(P).fill(0)), h = 1e-5;
    for (let a = 0; a < P; a++) {
      const up = [...par], dn = [...par]; up[a] += h; dn[a] -= h;
      const gu = grad(up), gd = grad(dn);
      for (let c = 0; c < P; c++) H[a][c] = (gu[c] - gd[c]) / (2 * h);
    }
    for (let a = 0; a < P; a++) for (let c = a + 1; c < P; c++) { const v = (H[a][c] + H[c][a]) / 2; H[a][c] = v; H[c][a] = v; }
    return H;
  };

  // start: thresholds from the cumulative proportions, β = 0
  let cum = 0;
  let par = [...counts.slice(0, K).map((c) => { cum += c; return Math.log(cum / (n - cum)); }), ...new Array(p).fill(0)];
  let cur = ll(par), converged = false;
  for (let it = 0; it < 200; it++) {
    const g = grad(par), H = hess(par), inv = invert(H.map((r) => r.map((v) => -v)));
    if (!inv) return null;
    const step = inv.map((r) => r.reduce((a, v, j) => a + v * g[j], 0));
    let t = 1, next = par.map((v, j) => v + step[j]), nl = ll(next);
    while (!(nl >= cur - 1e-12) && t > 1e-8) { t /= 2; next = par.map((v, j) => v + t * step[j]); nl = ll(next); }
    if (!(nl >= cur - 1e-12)) break;
    const moved = Math.max(...step.map((v) => Math.abs(v * t)));
    par = next; cur = nl;
    if (moved < 1e-9 || Math.max(...grad(par).map(Math.abs)) < 1e-9) { converged = true; break; }
  }
  const cov = invert(hess(par).map((r) => r.map((v) => -v)));
  if (!cov) return null;

  const coefs: OrdinalCoef[] = names.map((term, k) => {
    const bz = par[K + k], sez = Math.sqrt(cov[K + k][K + k]);
    const b = bz / s[k], se = sez / s[k], z = b / se;
    return { term, b, se, z, p: 2 * (1 - pnorm(Math.abs(z))), or: Math.exp(b), or_low: Math.exp(b - Z975 * se), or_high: Math.exp(b + Z975 * se), or_sd: Math.exp(bz) };
  });
  const shift = coefs.reduce((a, c, k) => a + c.b * m[k], 0);
  const logLik0 = counts.reduce((a, c) => a + c * Math.log(c / n), 0);
  const lr = 2 * (cur - logLik0);
  return {
    n, k: p, levels: J, thresholds: par.slice(0, K).map((t) => t + shift), coefs,
    logLik: cur, logLik0, lr, lr_df: p, lr_p: pChi(lr, p), mcfadden: 1 - cur / logLik0, converged,
    brant: brant(y, Z, names, J),
  };
}

/**
 * Brant (1990) Wald test that each predictor has the same effect at every
 * cut-point. Fits J−1 binary logits for Y ≥ j and compares their slopes.
 * p < 0.05 means the proportional-odds assumption is questionable.
 */
export function brant(y: number[], Z: number[][], names: string[], J: number): Brant | null {
  const n = y.length, p = Z[0].length, K = J - 1;
  const X = Z.map((r) => [1, ...r]);
  const fits = Array.from({ length: K }, (_, j) => logistic(y.map((v) => (v >= j + 1 ? 1 : 0)), X));
  if (fits.some((f) => !f || !f.converged)) return null;
  const XtWX = (w: number[]) => {
    const q = p + 1, M = Array.from({ length: q }, () => new Array(q).fill(0));
    for (let i = 0; i < n; i++) for (let a = 0; a < q; a++) for (let c = 0; c < q; c++) M[a][c] += w[i] * X[i][a] * X[i][c];
    return M;
  };
  const mul = (A: number[][], B: number[][]) => A.map((r) => B[0].map((_, c) => r.reduce((s, v, k) => s + v * B[k][c], 0)));
  const Vjj = fits.map((f) => invert(XtWX(f!.pi.map((q) => q * (1 - q)))));
  if (Vjj.some((v) => !v)) return null;
  // full covariance of the stacked slope vectors (intercepts dropped)
  const S = K * p, V = Array.from({ length: S }, () => new Array(S).fill(0));
  for (let a = 0; a < K; a++) for (let c = a; c < K; c++) {
    const B = a === c ? Vjj[a]! : mul(mul(Vjj[a]!, XtWX(fits[c]!.pi.map((pl, i) => pl * (1 - fits[a]!.pi[i])))), Vjj[c]!);
    for (let u = 0; u < p; u++) for (let v = 0; v < p; v++) { V[a * p + u][c * p + v] = B[u + 1][v + 1]; V[c * p + v][a * p + u] = B[u + 1][v + 1]; }
  }
  const beta = fits.flatMap((f) => f!.b.slice(1));
  const wald = (rows: number[][]) => {
    const d = rows.map((r) => r.reduce((s, v, j) => s + v * beta[j], 0));
    const DV = rows.map((r) => V[0].map((_, c) => r.reduce((s, v, j) => s + v * V[j][c], 0)));
    const M = invert(DV.map((r) => rows.map((q) => r.reduce((s, v, j) => s + v * q[j], 0))));
    if (!M) return NaN;
    return d.reduce((s, di, a) => s + di * M[a].reduce((t, v, c) => t + v * d[c], 0), 0);
  };
  const contrast = (k: number, m: number) => { const r = new Array(S).fill(0); r[k] = 1; r[m * p + k] = -1; return r; };
  const all: number[][] = [];
  for (let m = 1; m < K; m++) for (let k = 0; k < p; k++) all.push(contrast(k, m));
  const chi2 = wald(all), df = p * (K - 1);
  const terms = names.map((term, k) => {
    const rows = Array.from({ length: K - 1 }, (_, m) => contrast(k, m + 1)), c = wald(rows);
    return { term, chi2: c, df: K - 1, p: pChi(c, K - 1) };
  });
  return { chi2, df, p: pChi(chi2, df), terms };
}
