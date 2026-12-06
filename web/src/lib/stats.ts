/**
 * Statistics used on the Live Results page. Everything is computed from the
 * submitted responses; results are checked against SciPy and statsmodels in
 * tests/stats.test.ts.
 */

/* ---------- distributions ---------- */
function lgamma(x: number): number {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091, -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x;
  let t = x + 5.5;
  t -= (x + 0.5) * Math.log(t);
  let s = 1.000000000190015;
  for (const v of c) s += v / ++y;
  return -t + Math.log((2.5066282746310005 * s) / x);
}
function betacf(a: number, b: number, x: number): number {
  const T = 1e-30;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < T) d = T;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= 400; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < T) d = T;
    c = 1 + aa / c; if (Math.abs(c) < T) c = T;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < T) d = T;
    c = 1 + aa / c; if (Math.abs(c) < T) c = T;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 3e-14) break;
  }
  return h;
}
/** Regularized incomplete beta I_x(a, b). */
export function ibeta(x: number, a: number, b: number): number {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const bt = Math.exp(lgamma(a + b) - lgamma(a) - lgamma(b) + a * Math.log(x) + b * Math.log(1 - x));
  return x < (a + 1) / (a + b + 2) ? (bt * betacf(a, b, x)) / a : 1 - (bt * betacf(b, a, 1 - x)) / b;
}
/** Upper regularized gamma Q(a, x). */
function gammq(a: number, x: number): number {
  if (x <= 0) return 1;
  const lg = -x + a * Math.log(x) - lgamma(a);
  if (x < a + 1) {
    let ap = a, sum = 1 / a, del = sum;
    for (let n = 0; n < 1000; n++) { ap++; del *= x / ap; sum += del; if (Math.abs(del) < Math.abs(sum) * 1e-15) break; }
    return 1 - sum * Math.exp(lg);
  }
  let b = x + 1 - a, c = 1e300, d = 1 / b, h = d;
  for (let i = 1; i < 1000; i++) {
    const an = -i * (i - a);
    b += 2;
    d = an * d + b; if (Math.abs(d) < 1e-300) d = 1e-300;
    c = b + an / c; if (Math.abs(c) < 1e-300) c = 1e-300;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < 1e-15) break;
  }
  return Math.exp(lg) * h;
}
/** Two-sided p-value for a t statistic. */
export const pT = (t: number, df: number) => ibeta(df / (df + t * t), df / 2, 0.5);
/** Upper-tail p-value for an F statistic. */
export const pF = (f: number, d1: number, d2: number) => (f <= 0 ? 1 : ibeta(d2 / (d2 + d1 * f), d2 / 2, d1 / 2));
/** Upper-tail p-value for a chi-square statistic. */
export const pChi = (x: number, df: number) => gammq(df / 2, x / 2);
/** Standard normal CDF, via the Numerical Recipes erfc approximation (relative error < 1.2e-7). */
export function pnorm(z: number): number {
  const x = Math.abs(z) / Math.SQRT2, t = 1 / (1 + 0.5 * x);
  const erfc = t * Math.exp(-x * x - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277)))))))));
  return z >= 0 ? 1 - erfc / 2 : erfc / 2;
}
/** Standard normal quantile (Acklam, refined with one Newton step). */
export function qnorm(p: number): number {
  const a = [-3.969683028665376e1, 2.209460984245205e2, -2.759285104469687e2, 1.38357751867269e2, -3.066479806614716e1, 2.506628277459239];
  const b = [-5.447609879822406e1, 1.615858368580409e2, -1.556989798598866e2, 6.680131188771972e1, -1.328068155288572e1];
  const c = [-7.784894002430293e-3, -3.223964580411365e-1, -2.400758277161838, -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [7.784695709041462e-3, 3.224671290700398e-1, 2.445134137142996, 3.754408661907416];
  const pl = 0.02425;
  let x: number;
  if (p < pl) { const q = Math.sqrt(-2 * Math.log(p)); x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  else if (p <= 1 - pl) { const q = p - 0.5, r = q * q; x = ((((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q) / (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1); }
  else { const q = Math.sqrt(-2 * Math.log(1 - p)); x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) / ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1); }
  const e = pnorm(x) - p;
  const u = e * Math.sqrt(2 * Math.PI) * Math.exp((x * x) / 2);
  return x - u / (1 + (x * u) / 2);
}
/** t quantile, e.g. tq(0.975, df). */
export function tq(p: number, df: number): number {
  let lo = 0, hi = 1000;
  for (let i = 0; i < 200; i++) { const m = (lo + hi) / 2; 1 - pT(m, df) / 2 < p ? (lo = m) : (hi = m); }
  return (lo + hi) / 2;
}

/* ---------- descriptive ---------- */
export const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length;
export const variance = (x: number[]) => { const m = mean(x); return x.reduce((s, v) => s + (v - m) ** 2, 0) / (x.length - 1); };
export const sd = (x: number[]) => Math.sqrt(variance(x));
export function quantile(x: number[], q: number) {
  const s = [...x].sort((a, b) => a - b), p = (s.length - 1) * q, i = Math.floor(p);
  return s[i] + (s[Math.min(i + 1, s.length - 1)] - s[i]) * (p - i);
}
export const median = (x: number[]) => quantile(x, 0.5);

export type Describe = { n: number; mean: number; sd: number; median: number; q1: number; q3: number; ci_low: number; ci_high: number };
export function describe(x: number[]): Describe {
  const n = x.length, m = mean(x), s = n > 1 ? sd(x) : NaN, h = n > 1 ? (tq(0.975, n - 1) * s) / Math.sqrt(n) : NaN;
  return { n, mean: m, sd: s, median: median(x), q1: quantile(x, 0.25), q3: quantile(x, 0.75), ci_low: m - h, ci_high: m + h };
}
/** Wilson 95% interval for a proportion. */
export function wilson(k: number, n: number) {
  const z = 1.959963984540054, p = k / n, den = 1 + (z * z) / n;
  const c = (p + (z * z) / (2 * n)) / den, h = (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / den;
  return { p, low: c - h, high: c + h };
}

/* ---------- correlation ---------- */
export function ranks(x: number[]) {
  const idx = x.map((v, j) => [v, j] as const).sort((a, b) => a[0] - b[0]), r: number[] = [];
  for (let a = 0; a < idx.length; ) { let b = a; while (b + 1 < idx.length && idx[b + 1][0] === idx[a][0]) b++; for (let k = a; k <= b; k++) r[idx[k][1]] = (a + b) / 2 + 1; a = b + 1; }
  return r;
}
export function pearsonR(x: number[], y: number[]) {
  const mx = mean(x), my = mean(y); let a = 0, b = 0, c = 0;
  for (let i = 0; i < x.length; i++) { a += (x[i] - mx) * (y[i] - my); b += (x[i] - mx) ** 2; c += (y[i] - my) ** 2; }
  return b && c ? a / Math.sqrt(b * c) : NaN;
}
export type Corr = { n: number; r: number; p: number; ci_low: number; ci_high: number };
function corrTest(r: number, n: number, spearman: boolean): Corr {
  if (!isFinite(r) || n < 4) return { n, r: NaN, p: NaN, ci_low: NaN, ci_high: NaN };
  const rc = Math.max(-0.999999, Math.min(0.999999, r));
  const t = rc * Math.sqrt((n - 2) / (1 - rc * rc)), z = Math.atanh(rc);
  const se = spearman ? Math.sqrt((1 + (rc * rc) / 2) / (n - 3)) : 1 / Math.sqrt(n - 3);
  return { n, r, p: pT(t, n - 2), ci_low: Math.tanh(z - 1.959963984540054 * se), ci_high: Math.tanh(z + 1.959963984540054 * se) };
}
export const pearson = (x: number[], y: number[]) => corrTest(pearsonR(x, y), x.length, false);
export const spearman = (x: number[], y: number[]) => corrTest(pearsonR(ranks(x), ranks(y)), x.length, true);

/* ---------- group comparisons ---------- */
export type Anova = { F: number; df1: number; df2: number; p: number; eta2: number; omega2: number };
export function anova(groups: number[][]): Anova {
  const all = groups.flat(), N = all.length, k = groups.length, g = mean(all);
  let ssb = 0, sst = 0;
  for (const x of groups) ssb += x.length * (mean(x) - g) ** 2;
  for (const v of all) sst += (v - g) ** 2;
  const ssw = sst - ssb, msw = ssw / (N - k), F = ssb / (k - 1) / msw;
  return { F, df1: k - 1, df2: N - k, p: pF(F, k - 1, N - k), eta2: ssb / sst, omega2: (ssb - (k - 1) * msw) / (sst + msw) };
}
/** Welch's ANOVA (does not assume equal variances). */
export function welchAnova(groups: number[][]) {
  const k = groups.length, w = groups.map((x) => x.length / variance(x)), W = w.reduce((a, b) => a + b, 0);
  const means = groups.map(mean), mw = means.reduce((s, m, i) => s + w[i] * m, 0) / W;
  const A = means.reduce((s, m, i) => s + w[i] * (m - mw) ** 2, 0) / (k - 1);
  const tmp = groups.reduce((s, x, i) => s + (1 - w[i] / W) ** 2 / (x.length - 1), 0);
  const B = 1 + ((2 * (k - 2)) / (k * k - 1)) * tmp, F = A / B, df2 = (k * k - 1) / (3 * tmp);
  return { F, df1: k - 1, df2, p: pF(F, k - 1, df2) };
}
/** Levene's test, median-centered (Brown–Forsythe), the SciPy default. */
export function levene(groups: number[][]) {
  const a = anova(groups.map((x) => { const m = median(x); return x.map((v) => Math.abs(v - m)); }));
  return { W: a.F, df1: a.df1, df2: a.df2, p: a.p };
}
export function kruskal(groups: number[][]) {
  const all = groups.flat(), N = all.length, r = ranks(all);
  let o = 0, H = 0;
  for (const x of groups) { const R = r.slice(o, o + x.length).reduce((a, b) => a + b, 0); H += (R * R) / x.length; o += x.length; }
  H = (12 / (N * (N + 1))) * H - 3 * (N + 1);
  const cnt = new Map<number, number>();
  for (const v of all) cnt.set(v, (cnt.get(v) ?? 0) + 1);
  const C = 1 - [...cnt.values()].reduce((s, t) => s + t ** 3 - t, 0) / (N ** 3 - N);
  H /= C;
  return { H, df: groups.length - 1, p: pChi(H, groups.length - 1), epsilon2: H / (N - 1) };
}
/** Welch's two-sample t-test, with Hedges' g. */
export function welchT(x: number[], y: number[]) {
  const vx = variance(x) / x.length, vy = variance(y) / y.length, t = (mean(x) - mean(y)) / Math.sqrt(vx + vy);
  const df = (vx + vy) ** 2 / (vx ** 2 / (x.length - 1) + vy ** 2 / (y.length - 1));
  const sp = Math.sqrt(((x.length - 1) * variance(x) + (y.length - 1) * variance(y)) / (x.length + y.length - 2));
  const J = 1 - 3 / (4 * (x.length + y.length) - 9);
  const diff = mean(x) - mean(y), h = tq(0.975, df) * Math.sqrt(vx + vy);
  return { t, df, p: pT(t, df), diff, ci_low: diff - h, ci_high: diff + h, hedges_g: (J * diff) / sp };
}

/* ---------- Shapiro–Wilk (Royston 1995, algorithm AS R94) ---------- */
function poly(cc: number[], x: number) {
  let r = cc[0];
  if (cc.length > 1) { let p = x * cc[cc.length - 1]; for (let j = cc.length - 2; j > 0; j--) p = (p + cc[j]) * x; r += p; }
  return r;
}
export function shapiroWilk(data: number[]): { W: number; p: number } | null {
  const x = [...data].sort((a, b) => a - b), n = x.length;
  if (n < 3 || n > 5000 || x[n - 1] - x[0] < 1e-12) return null;
  const nn2 = Math.floor(n / 2), a: number[] = new Array(nn2 + 1).fill(0);
  if (n === 3) a[1] = Math.SQRT1_2;
  else {
    const m: number[] = [0];
    let summ2 = 0;
    for (let i = 1; i <= nn2; i++) { m[i] = qnorm((i - 0.375) / (n + 0.25)); summ2 += m[i] ** 2; }
    summ2 *= 2;
    const ssumm2 = Math.sqrt(summ2), rsn = 1 / Math.sqrt(n);
    const a1 = poly([0, 0.221157, -0.147981, -2.07119, 4.434685, -2.706056], rsn) - m[1] / ssumm2;
    let i1: number, fac: number;
    if (n > 5) {
      i1 = 3;
      const a2 = -m[2] / ssumm2 + poly([0, 0.042981, -0.293762, -1.752461, 5.682633, -3.582633], rsn);
      fac = Math.sqrt((summ2 - 2 * m[1] ** 2 - 2 * m[2] ** 2) / (1 - 2 * a1 ** 2 - 2 * a2 ** 2));
      a[2] = a2;
    } else {
      i1 = 2;
      fac = Math.sqrt((summ2 - 2 * m[1] ** 2) / (1 - 2 * a1 ** 2));
    }
    a[1] = a1;
    for (let i = i1; i <= nn2; i++) a[i] = -m[i] / fac;
  }
  const mu = mean(x);
  let num = 0;
  for (let i = 1; i <= nn2; i++) num += a[i] * (x[n - i] - x[i - 1]);
  const ss = x.reduce((s, v) => s + (v - mu) ** 2, 0);
  const W = Math.min(1, (num * num) / ss);
  if (n === 3) return { W, p: Math.max(0, 1.90985931710274 * (Math.asin(Math.sqrt(W)) - 1.0471975511966)) };
  let y = Math.log(1 - W);
  const xx = Math.log(n);
  let mm: number, s: number;
  if (n <= 11) {
    const gamma = poly([-2.273, 0.459], n);
    if (y >= gamma) return { W, p: 1e-99 };
    y = -Math.log(gamma - y);
    mm = poly([0.544, -0.39978, 0.025054, -6.714e-4], n);
    s = Math.exp(poly([1.3822, -0.77857, 0.062767, -0.0020322], n));
  } else {
    mm = poly([-1.5861, -0.31082, -0.083751, 0.0038915], xx);
    s = Math.exp(poly([-0.4803, -0.082676, 0.0030302], xx));
  }
  return { W, p: 1 - pnorm((y - mm) / s) };
}

/* ---------- multiple regression (OLS) ---------- */
export function invert(M: number[][]): number[][] | null {
  const n = M.length, A = M.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    if (Math.abs(A[p][c]) < 1e-10) return null;
    [A[c], A[p]] = [A[p], A[c]];
    const v = A[c][c];
    for (let j = 0; j < 2 * n; j++) A[c][j] /= v;
    for (let r = 0; r < n; r++) if (r !== c) { const f = A[r][c]; if (f) for (let j = 0; j < 2 * n; j++) A[r][j] -= f * A[c][j]; }
  }
  return A.map((r) => r.slice(n));
}
function fit(y: number[], X: number[][]) {
  const n = y.length, p = X[0].length, XtX = Array.from({ length: p }, () => new Array(p).fill(0)), Xty = new Array(p).fill(0);
  for (let i = 0; i < n; i++) for (let a = 0; a < p; a++) { Xty[a] += X[i][a] * y[i]; for (let b = 0; b < p; b++) XtX[a][b] += X[i][a] * X[i][b]; }
  const inv = invert(XtX);
  if (!inv) return null;
  const b = inv.map((r) => r.reduce((s, v, j) => s + v * Xty[j], 0));
  const fitted = X.map((r) => r.reduce((s, v, j) => s + v * b[j], 0)), resid = y.map((v, i) => v - fitted[i]);
  const my = mean(y), sse = resid.reduce((s, e) => s + e * e, 0), sst = y.reduce((s, v) => s + (v - my) ** 2, 0);
  return { b, inv, fitted, resid, sse, sst, r2: 1 - sse / sst, n, p };
}
export type Coef = { term: string; b: number; se: number; t: number; p: number; p_holm?: number; ci_low: number; ci_high: number; beta: number | null; vif: number | null };
export type Regression = {
  n: number; k: number; df_resid: number; r2: number; adj_r2: number; F: number; F_p: number; f2: number; rmse: number;
  coefs: Coef[];
  checks: { shapiro_resid: { W: number; p: number } | null; breusch_pagan: { LM: number; df: number; p: number }; max_vif: number; residuals: { fitted: number; resid: number }[] };
};
/**
 * OLS with an intercept. `continuous[j]` marks predictors that get a
 * standardized beta and a VIF (dummy variables do not get a beta).
 */
export function regress(y: number[], X: number[][], names: string[], continuous: boolean[]): Regression | null {
  const Xi = X.map((r) => [1, ...r]), m = fit(y, Xi);
  if (!m || m.n - m.p < 2) return null;
  const { n, p } = m, df = n - p, s2 = m.sse / df, tc = tq(0.975, df), sy = sd(y), k = p - 1;
  const col = (j: number) => X.map((r) => r[j]);
  const vif = names.map((_, j) => {
    if (k < 2) return 1;
    const others = X.map((r) => r.filter((_, i) => i !== j));
    const aux = fit(col(j), others.map((r) => [1, ...r]));
    return aux ? 1 / Math.max(1e-12, 1 - aux.r2) : Infinity;
  });
  const coefs: Coef[] = m.b.map((v, j) => {
    const se = Math.sqrt(s2 * m.inv[j][j]), t = v / se;
    const isX = j > 0, cont = isX && continuous[j - 1];
    return { term: j === 0 ? "Intercept" : names[j - 1], b: v, se, t, p: pT(t, df), ci_low: v - tc * se, ci_high: v + tc * se, beta: cont ? (v * sd(col(j - 1))) / sy : null, vif: isX ? vif[j - 1] : null };
  });
  const F = (m.sst - m.sse) / k / s2;
  // Breusch–Pagan (Koenker studentized form, the statsmodels default): LM = n · R² of e² on X.
  const e2 = m.resid.map((e) => e * e), aux = fit(e2, Xi), LM = aux ? n * aux.r2 : NaN;
  return {
    n, k, df_resid: df, r2: m.r2, adj_r2: 1 - ((1 - m.r2) * (n - 1)) / df, F, F_p: pF(F, k, df), f2: m.r2 / (1 - m.r2), rmse: Math.sqrt(s2), coefs,
    checks: { shapiro_resid: shapiroWilk(m.resid), breusch_pagan: { LM, df: k, p: pChi(LM, k) }, max_vif: Math.max(...vif.filter((v, j) => continuous[j])), residuals: m.fitted.map((f, i) => ({ fitted: f, resid: m.resid[i] })) },
  };
}

/* ---------- multiple comparisons ---------- */
/** Holm–Bonferroni adjusted p-values, returned in the original order. */
export function holm(ps: number[]): number[] {
  const m = ps.length, order = ps.map((p, i) => [p, i] as const).sort((a, b) => a[0] - b[0]), out = new Array(m).fill(NaN);
  let running = 0;
  order.forEach(([p, i], k) => {
    running = Math.max(running, Math.min(1, (m - k) * p));
    out[i] = running;
  });
  return out;
}

/**
 * Dunn's pairwise test after Kruskal–Wallis (tie-corrected), with Holm-adjusted p-values.
 * Matches scikit-posthocs posthoc_dunn(p_adjust="holm").
 */
export function dunn(groups: number[][], labels: string[]) {
  const all = groups.flat(), N = all.length, r = ranks(all);
  const cnt = new Map<number, number>();
  for (const v of all) cnt.set(v, (cnt.get(v) ?? 0) + 1);
  const ties = [...cnt.values()].reduce((s, t) => s + t ** 3 - t, 0);
  const meanRanks: number[] = [];
  let o = 0;
  for (const g of groups) { meanRanks.push(mean(r.slice(o, o + g.length))); o += g.length; }
  const pairs: { a: string; b: string; z: number; p: number; p_holm: number; rank_diff: number }[] = [];
  for (let i = 0; i < groups.length; i++)
    for (let j = i + 1; j < groups.length; j++) {
      const se = Math.sqrt((N * (N + 1) / 12 - ties / (12 * (N - 1))) * (1 / groups[i].length + 1 / groups[j].length));
      const z = (meanRanks[i] - meanRanks[j]) / se;
      pairs.push({ a: labels[i], b: labels[j], z, p: 2 * (1 - pnorm(Math.abs(z))), p_holm: NaN, rank_diff: meanRanks[i] - meanRanks[j] });
    }
  const adj = holm(pairs.map((x) => x.p));
  pairs.forEach((x, i) => (x.p_holm = adj[i]));
  return pairs;
}
