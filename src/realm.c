// 배신의 왕국: 한 판의 규칙, 왕의 두뇌, 진화. 훈련도 게임도 이 파일 하나로 돌립니다.
// 브라우저에서는 WebAssembly로, 재 볼 때는 그냥 실행 파일로 만듭니다.
#ifndef __wasm__
#include <string.h>
#endif
#define K 6          // 나라 수
#define W 8
#define H 6
#define T (W * H)    // 천 조각(땅) 수
#define IN 15        // 왕이 이웃 하나를 볼 때 아는 것
#define HID 4
#define OUT 4        // 손 내밀기, 치기, 돕기(당한 나라), 돕기(친 나라)
#define GENES (IN * 8 + 8 + 16) // 입력마다 여덟(숨은 칸 넷, 곧장 가는 길 넷), 기울기 여덟, 숨은 칸에서 결정으로 열여섯
#define MAXPOP 240
#define API __attribute__((visibility("default")))
typedef unsigned int u32;

typedef struct { float len, known, mem, rumor, rich, scarce, noise; } Rules;
typedef struct { float cost, trade, guard, sneak, away, aid, aidcost, fail, tile, eat, start, burn, raid, loot, more, late; } World;
World w0 = { .cost = 1, .trade = 3, .guard = 2.2f, .sneak = 0.45f, .away = 1, .aid = 1, .aidcost = 0.7f, .fail = 2, .tile = 1, .eat = 0.7f, .start = 6, .burn = 1, .raid = 1, .loot = 5, .more = 0, .late = 0.3f };
Rules rules = { 20, 0, 0.95f, 0.8f, 1.0f, 0.3f, 0.02f };

typedef struct {
  u32 rng; int year, end, over, dry;
  int owner[T], land[K], alive[K], adj[K][K];
  float grain[K], want[K][K];                       // want: 이번 해 치고 싶은 마음(확률)
  float grudge[K][K], raid[K][K], good[K][K], ill[K][K], fame[K][K]; // 줄마다 "i가 기억하는 j"
  int pact[K][K], last[K][K], offer[K][K], order[K], stray[K], help[K][K], won[K];
  float prOffer[K][K], prHelp[K][K];
  int who[K];                                        // 두뇌 번호
  int nOffer[K], nMeet[K], nPact[K], nStab[K], nRaid[K], nBack[K], nEven[K], nAsk[K], nAid[K], nYear[K], nKept[K], nSore[K], nSoft[K]; float hot, cold; int nHot, nCold;
  float took[K]; int from[K], lost[K][2], defect[K];
} Game;
Game g; Game save[4];
float brains[MAXPOP + K][GENES];

static inline u32 rnd(u32 *s) { u32 x = *s; x ^= x << 13; x ^= x >> 17; x ^= x << 5; return *s = x; }
static inline float uni(u32 *s) { return (rnd(s) >> 8) * (1.0f / 16777216.0f); }
static float gauss(u32 *s) { float a = 0; for (int i = 0; i < 12; i++) a += uni(s); return a - 6; }
static inline float ex(float x) { // exp 어림
  if (x < -20) return 2e-9f; if (x > 20) x = 20; x *= 1.44269504f; float f = __builtin_floorf(x); x -= f; union { u32 i; float f; } u; u.i = (u32)((int)f + 127) << 23;
  return u.f * (1 + x * (0.6931472f + x * (0.2402265f + x * (0.0555041f + x * 0.0096181f)))); }
static inline float sig(float x) { return 1 / (1 + ex(-x)); }
static inline float sq(float x) { return x / (1 + (x < 0 ? -x : x)); }

// 왕 i가 이웃 j를 볼 때 두뇌에 들어가는 값
static void look(const Game *s, int i, int j, float *x) {
  int ai = -s->pact[i][j], aj = ai; for (int k = 0; k < K; k++) { ai += s->pact[i][k]; aj += s->pact[j][k]; }
  float li = s->land[i], lj = s->land[j], n[16] = { 0 }, d[16];
  n[2] = s->grudge[i][j] * 1.5f; n[3] = s->raid[i][j] * 1.5f; n[4] = s->good[i][j] * 0.4f; n[5] = s->ill[i][j]; n[6] = s->fame[i][j]; n[13] = (s->grudge[j][i] + s->raid[j][i]) * 1.5f;
  for (int k = 0; k < 16; k++) d[k] = 1 + n[k]; // 기억은 모두 0 이상이라 n/(1+n)
  n[7] = li - lj; d[7] = li + lj + 1; n[9] = 1; d[9] = 1 + s->grain[i] * 0.25f;
  n[0] = s->pact[i][j]; n[1] = s->last[i][j]; n[8] = lj * (K / (float)T) - 1; n[10] = ai * 0.4f; n[11] = aj * 0.4f; n[14] = s->dry; d[0] = d[1] = d[8] = d[10] = d[11] = d[14] = d[12] = 1;
  if (rules.known > 0.5f) n[12] = ex(-0.7f * (s->end - s->year));
  for (int k = 0; k < 16; k++) x[k] = n[k] / d[k];
}
API int human = -1; // 사람이 맡은 나라. 두뇌는 사람보다 먼저 정하고 봉인하므로 사람의 선택을 미리 보지 못함
API int muted = 0; // 비트마다 두뇌 입력 하나를 가림 (까닭 찾기와 빼 보기 실험)
typedef float v8 __attribute__((vector_size(32), aligned(4)));
typedef float v4 __attribute__((vector_size(16), aligned(4)));
static inline void think(const float *b, const float *x, float *y) {
  v8 h = *(const v8 *)(b + IN * 8); float m[16]; if (muted) { for (int i = 0; i < IN; i++) m[i] = (muted >> i) & 1 ? 0 : x[i]; x = m; }
  for (int i = 0; i < IN; i++) h += *(const v8 *)(b + i * 8) * x[i];
  v4 o = { h[4], h[5], h[6], h[7] }; const float *w = b + IN * 8 + 8;
  for (int k = 0; k < HID; k++) o += *(const v4 *)(w + k * 4) * sq(h[k]);
  *(v4 *)y = o;
}
static const int DX[4] = { 1, -1, 0, 0 }, DY[4] = { 0, 0, 1, -1 };
static inline int nb0(int t, int d) { int x = t % W + DX[d], y = t / W + DY[d]; return x < 0 || y < 0 || x >= W || y >= H ? -1 : y * W + x; }
static signed char near[T][4]; static int nearOk = 0;
static inline int nb(int t, int d) { return near[t][d]; }
static void borders(Game *s) {
  for (int i = 0; i < K; i++) { s->land[i] = 0; for (int j = 0; j < K; j++) s->adj[i][j] = 0; }
  for (int t = 0; t < T; t++) { int a = s->owner[t]; s->land[a]++; if (t % W < W - 1) { int b = s->owner[t + 1]; if (a != b) s->adj[a][b] = s->adj[b][a] = 1; } if (t + W < T) { int b = s->owner[t + W]; if (a != b) s->adj[a][b] = s->adj[b][a] = 1; } }
}
// 여섯 나라가 여덟 조각씩 나눠 갖는 지도
static int atlas[64][T], atlasN = 0;
static void draw(Game *s) {
  if (!nearOk) { nearOk = 1; for (int t = 0; t < T; t++) for (int d = 0; d < 4; d++) near[t][d] = nb0(t, d); }
  if (!atlasN) { // 지도 예순네 장을 한 번만 그려 둠. 가장 작은 나라부터 한 조각씩 넓힘
    u32 r = 20261230u; while (atlasN < 64) {
      int *o = atlas[atlasN], n[K], left = T - K, stuck = 0; for (int t = 0; t < T; t++) o[t] = -1;
      for (int i = 0; i < K; i++) { int t; do t = rnd(&r) % T; while (o[t] >= 0); o[t] = i; n[i] = 1; }
      while (left && !stuck) { int a = -1; float bs = 99; for (int i = 0; i < K; i++) { float q = n[i] + uni(&r) * 0.9f; if (n[i] < 9 && q < bs) bs = q, a = i; }
        int best = -1; float b = -1; for (int t = 0; t < T; t++) if (o[t] < 0) { int m = 0, free = 0; for (int d = 0; d < 4; d++) { int u = nb(t, d); if (u >= 0) { m += o[u] == a; free += o[u] < 0; } } if (m) { float q = m - 0.5f * free + uni(&r); if (q > b) b = q, best = t; } }
        if (best < 0) stuck = 1; else o[best] = a, n[a]++, left--; }
      if (!stuck) atlasN++; } }
  int *o = atlas[rnd(&s->rng) & 63], p[K]; for (int i = 0; i < K; i++) p[i] = i; for (int i = K - 1; i > 0; i--) { int j = rnd(&s->rng) % (i + 1), t = p[i]; p[i] = p[j]; p[j] = t; }
  for (int t = 0; t < T; t++) s->owner[t] = p[o[t]];
}
static void zero(void *p, int n) { char *c = p; while (n--) *c++ = 0; }
API void newGame(u32 seed, int end) {
  zero(&g, sizeof g); g.rng = seed * 2654435761u ^ 0x9e3779b9u; if (!g.rng) g.rng = 1; for (int i = 0; i < 8; i++) rnd(&g.rng);
  draw(&g); g.end = end;
  if (end <= 0) { g.end = 1; if (rules.known > 0.5f) g.end = (int)(rules.len + 0.5f); else while (g.end < 400 && uni(&g.rng) > 1 / rules.len) g.end++; }
  for (int i = 0; i < K; i++) { g.alive[i] = 1; g.grain[i] = w0.start; g.order[i] = -1; g.who[i] = MAXPOP + i; }
  borders(&g);
}
// 1. 사절: 이웃마다 맹약을 청할지 정함
API void envoys(void) {
  g.dry = uni(&g.rng) < 0.05f + 0.55f * rules.scarce;
  for (int i = 0; i < K; i++) for (int j = 0; j < K; j++) { g.last[i][j] = g.pact[i][j]; }
  for (int i = 0; i < K; i++) for (int j = 0; j < K; j++) g.pact[i][j] = g.offer[i][j] = 0, g.prOffer[i][j] = 0;
  // 맹약 수는 지난해 것을 봄
  int keep[K][K]; for (int i = 0; i < K; i++) for (int j = 0; j < K; j++) keep[i][j] = g.last[i][j];
  for (int i = 0; i < K; i++) for (int j = 0; j < K; j++) g.pact[i][j] = keep[i][j];
  for (int i = 0; i < K; i++) if (g.alive[i] && i != human) for (int j = 0; j < K; j++) if (i != j && g.adj[i][j]) {
    float x[16], y[OUT]; look(&g, i, j, x); x[0] = 0; think(brains[g.who[i]], x, y);
    g.prOffer[i][j] = sig(3 * y[0]); g.offer[i][j] = uni(&g.rng) < g.prOffer[i][j]; }
  for (int i = 0; i < K; i++) for (int j = 0; j < K; j++) g.pact[i][j] = 0;
}
API void sign(void) { // 양쪽 다 손을 내밀면 맹약
  for (int i = 0; i < K; i++) for (int j = 0; j < K; j++) { g.pact[i][j] = g.offer[i][j] && g.offer[j][i]; if (g.adj[i][j]) { g.nMeet[i]++; g.nOffer[i] += g.offer[i][j]; if (g.grudge[i][j] > 0.3f) { g.nSore[i]++; g.nSoft[i] += g.offer[i][j]; } g.nPact[i] += g.pact[i][j]; } }
}
// 2. 봉인된 명령: 남아 있을지, 누구를 칠지. 모두 같은 때 정함
static void plan(int i, float *pr) {
  float e[K], sum = 1; for (int j = 0; j < K; j++) { e[j] = 0; if (i != j && g.adj[i][j]) { float x[16], y[OUT]; look(&g, i, j, x); think(brains[g.who[i]], x, y); e[j] = ex(3 * y[1]); sum += e[j]; } }
  for (int j = 0; j < K; j++) pr[j] = e[j] / sum;
}
API void orders(void) {
  save[0] = g;
  for (int i = 0; i < K; i++) { g.order[i] = -1; g.stray[i] = 0; if (!g.alive[i] || i == human) { for (int j = 0; j < K; j++) g.want[i][j] = 0; continue; }
    plan(i, g.want[i]); for (int j = 0; j < K; j++) if (g.pact[i][j]) { if (g.grudge[i][j] > 0.3f) g.hot += g.want[i][j], g.nHot++; else g.cold += g.want[i][j], g.nCold++; } float u = uni(&g.rng); for (int j = 0; j < K; j++) { u -= g.want[i][j]; if (u < 0) { g.order[i] = j; break; } } }
}
API void accidents(void) { // 오해: 명령 없이 군대가 국경을 넘음
  for (int i = 0; i < K; i++) if (g.alive[i] && g.order[i] < 0 && uni(&g.rng) < rules.noise) // 사람 나라에도 일어남
    { int c = 0, p = -1; for (int j = 0; j < K; j++) if (g.adj[i][j] && uni(&g.rng) * ++c < 1) p = j; if (p >= 0) { g.order[i] = p; g.stray[i] = 1; } }
}
// 3. 원군: 맹약한 나라가 당하면 달려갈지 정함. help[h][a] = h가 a의 공격을 막으러 감
API void calls(void) {
  for (int h = 0; h < K; h++) for (int a = 0; a < K; a++) { g.help[h][a] = 0; g.prHelp[h][a] = -1; int v = g.order[a];
    if (h == a || v < 0 || v == h || !g.alive[h] || !g.pact[h][v] || g.order[h] >= 0) continue;
    if (h == human) { g.prHelp[h][a] = 1; continue; }
    float x[16], y[OUT], z[OUT]; look(&g, h, v, x); think(brains[g.who[h]], x, y); look(&g, h, a, x); think(brains[g.who[h]], x, z);
    g.prHelp[h][a] = sig(3 * (y[2] + z[3])); g.help[h][a] = uni(&g.rng) < g.prHelp[h][a]; }
}
static float edge(const Game *s, int a, int v) { // a가 v를 칠 때 이길 확률
  float A = s->land[a], D = s->land[v] * (s->pact[a][v] ? w0.sneak : w0.guard) * (s->order[v] >= 0 ? w0.away : 1);
  for (int h = 0; h < K; h++) if (s->help[h][a]) D += w0.aid * s->land[h] * (s->pact[a][v] ? w0.late : 1); return A * A / (A * A + D * D); }
// 빼앗기: 이웃한 조각 가운데 새 주인의 땅과 가장 많이 맞닿은 것부터
static int moved;
static int seize(int a, int v) {
  int best = -1; float bs = 0; for (int t = 0; t < T; t++) if (g.owner[t] == v) { float n = 0; for (int d = 0; d < 4; d++) { int u = nb(t, d); if (u >= 0) n += g.owner[u] == a ? 1.0f : g.owner[u] == v ? -0.3f : 0; else n += 0.1f; }
    int touch = 0; for (int d = 0; d < 4; d++) { int u = nb(t, d); touch |= u >= 0 && g.owner[u] == a; } if (!touch) continue; n += 3 + uni(&g.rng) * 0.5f; if (n > bs) bs = n, best = t; }
  if (best >= 0) g.owner[best] = a, moved = 1; return best; }
static inline float fmin2(float a, float b) { return a < b ? a : b; }
double lateStab[20], lateYear[20]; // 막이 내리기 몇 해 전에 찌르나
API void settle(void) { // 4. 싸움, 소문, 기억, 추수
  moved = 0; lateYear[g.end - 1 - g.year > 19 ? 19 : g.end - 1 - g.year]++;
  float p[K]; for (int a = 0; a < K; a++) { p[a] = g.order[a] >= 0 ? edge(&g, a, g.order[a]) : 0; g.won[a] = 0; g.took[a] = 0; g.lost[a][0] = g.lost[a][1] = -1; g.defect[a] = -1; }
  for (int a = 0; a < K; a++) { int v = g.order[a]; if (v < 0) continue; int stab = g.pact[a][v]; g.grain[a] -= w0.cost;
    for (int h = 0; h < K; h++) if (g.prHelp[h][a] >= 0) { g.nAsk[h]++; g.nAid[h] += g.help[h][a]; if (g.help[h][a]) { g.grain[h] -= w0.aidcost; g.good[v][h] += 2; for (int k = 0; k < K; k++) if (k != h && k != v && uni(&g.rng) < rules.rumor) g.fame[k][h] += 1; } else g.good[v][h] *= 0.5f; }
    if (uni(&g.rng) < p[a]) { g.won[a] = 1; float want = rules.rich * (stab ? w0.loot : w0.raid), loot = fmin2(want, g.grain[v] > 0 ? g.grain[v] : 0);
      g.grain[v] -= loot * (1 + w0.burn); g.grain[a] += loot; g.took[a] = loot; for (int k = 0; k < 1 + (stab && uni(&g.rng) < w0.more); k++) g.lost[a][k] = seize(a, v);
    } else g.grain[a] -= w0.fail;
    if (!g.stray[a]) { if (stab) lateStab[g.end - 1 - g.year > 19 ? 19 : g.end - 1 - g.year]++; int sore = g.grudge[a][v] + g.raid[a][v] > 0.3f; if (stab) g.nStab[a]++, g.nEven[a] += sore; else g.nRaid[a]++, g.nBack[a] += sore; }
    if (stab) g.grudge[v][a] += 1; else g.raid[v][a] += 1;
    for (int k = 0; k < K; k++) if (k != a && k != v && g.alive[k] && uni(&g.rng) < rules.rumor) g.ill[k][a] += stab ? 1.0f : 0.3f; }
  float yield = g.dry ? 0.3f : 1.0f;
  for (int i = 0; i < K; i++) if (g.alive[i]) { g.nYear[i]++; g.grain[i] += g.land[i] * (yield - w0.eat);
    for (int j = 0; j < K; j++) if (g.pact[i][j] && g.order[i] != j && g.order[j] != i) { g.grain[i] += w0.trade; g.good[i][j] += 1; g.nKept[i]++; } }
  for (int i = 0; i < K; i++) for (int j = 0; j < K; j++) { g.grudge[i][j] *= rules.mem; g.raid[i][j] *= rules.mem; g.good[i][j] *= rules.mem; g.ill[i][j] *= rules.mem; g.fame[i][j] *= rules.mem; }
  if (moved) borders(&g);
  for (int i = 0; i < K; i++) if (g.alive[i] && g.grain[i] < 0) { g.grain[i] = 0; int c = 0, n = -1; if (g.land[i]) { for (int j = 0; j < K; j++) if (g.adj[i][j] && uni(&g.rng) * ++c < 1) n = j; if (n >= 0) g.defect[i] = seize(n, i); borders(&g); } }
  int left = 0; for (int i = 0; i < K; i++) { if (g.alive[i] && !g.land[i]) { g.alive[i] = 0; g.grain[i] = 0; for (int j = 0; j < K; j++) g.pact[i][j] = g.pact[j][i] = 0; } left += g.alive[i]; }
  g.year++; g.over = g.year >= g.end || left < 2;
}
API void playOut(void) { while (!g.over) { envoys(); sign(); orders(); accidents(); calls(); settle(); } }
API float wealth(int i) { return g.alive[i] ? g.grain[i] + w0.tile * g.land[i] : 0; }

// 진화 ------------------------------------------------------------------
int pop = 240, rounds = 14; float fit[MAXPOP], next[MAXPOP][GENES]; u32 er = 7;
float muRate = 0.03f, muSize = 0.45f; int tour = 3; int deme = 12; float mig = 0.1f, wild = 0.3f, roam = 0.3f; int admire = 3; // admire: 고을 몇 곳을 견줘 가장 잘사는 곳을 본받나 // 고을: 같은 고을끼리 만나고 배우며 가끔 옮겨 감
typedef struct { double meet, offer, pact, stab, raid, back, ask, aid, year, wealth, alive, games, kept, sore, soft, hot, nhot, cold, ncold; } Tally;
Tally sum; float stat[MAXPOP][11];
API void seedPop(u32 seed) { er = seed * 747796405u + 2891336453u; if (!er) er = 1; for (int i = 0; i < 8; i++) rnd(&er); for (int i = 0; i < pop; i++) for (int k = 0; k < GENES; k++) brains[i][k] = 0.5f * gauss(&er); }
API void gather(void) { // 한 세대: 여섯씩 앉혀 여러 판을 두고 평균 살림을 잼
  static int idx[MAXPOP]; static float seat[MAXPOP]; for (int i = 0; i < pop; i++) seat[i] = 0; for (int i = 0; i < pop; i++) { idx[i] = i; fit[i] = 0; for (int k = 0; k < 11; k++) stat[i][k] = 0; } zero(&sum, sizeof sum);
  for (int r = 0; r < rounds; r++) {
    for (int d = 0; d < pop; d += deme) for (int i = deme - 1; i > 0; i--) { int j = rnd(&er) % (i + 1), t = idx[d + i]; idx[d + i] = idx[d + j]; idx[d + j] = t; }
    for (int q = 0; q + K <= pop; q += K) {
      newGame(rnd(&er), 0); for (int i = 0; i < K; i++) g.who[i] = idx[q + i];
      // 낯선 왕: 가끔 한 자리를 다른 고을의 왕이나 갓 태어난 두뇌가 차지함. 평화가 길어도 경계심을 잃지 않게 하려고 넣음
      int odd = -1; float u = uni(&er); if (u < wild + roam) { odd = rnd(&er) % K; if (u < wild) { g.who[odd] = MAXPOP; for (int k = 0; k < GENES; k++) brains[MAXPOP][k] = gauss(&er); } else { int m; do m = rnd(&er) % pop; while (m / deme == idx[q] / deme); g.who[odd] = m; } }
      playOut();
      sum.hot += g.hot; sum.nhot += g.nHot; sum.cold += g.cold; sum.ncold += g.nCold;
      for (int i = 0; i < K; i++) if (i != odd) { int m = idx[q + i]; seat[m]++; float w = wealth(i); fit[m] += w / (g.end + 5); sum.wealth += w / (g.end + 5); sum.alive += g.alive[i]; sum.games++;
        sum.meet += g.nMeet[i]; sum.offer += g.nOffer[i]; sum.pact += g.nPact[i]; sum.stab += g.nStab[i]; sum.raid += g.nRaid[i]; sum.back += g.nBack[i]; sum.ask += g.nAsk[i]; sum.aid += g.nAid[i]; sum.year += g.nYear[i]; sum.kept += g.nKept[i]; sum.sore += g.nSore[i]; sum.soft += g.nSoft[i];
        float *s = stat[m]; s[0] += g.nMeet[i]; s[1] += g.nOffer[i]; s[2] += g.nPact[i]; s[3] += g.nStab[i]; s[4] += g.nRaid[i]; s[5] += g.nBack[i]; s[6] += g.nAsk[i]; s[7] += g.nAid[i]; s[8] += g.nYear[i]; s[9] += g.nKept[i]; s[10] += g.nEven[i]; }
    } }
  for (int i = 0; i < pop; i++) fit[i] /= seat[i] > 0 ? seat[i] : 1;
}
// 실제로 한 행동으로 붙이는 이름. 0 의리파 1 응징파 2 뒤통수파 3 약탈파 4 은둔파
// 기억하는 원한이 있어서 친 것은 앙갚음, 없는데 친 것은 먼저 친 것으로 셈
API int kindOf(int i) { const float *s = stat[i]; float y = s[8] + 1e-6f, first = (s[3] - s[10]) / y, raid = (s[4] - s[5]) / y, even = (s[10] + s[5]) / y;
  return first >= 0.1f && first >= raid ? 2 : raid >= 0.1f ? 3 : even >= 0.08f ? 1 : s[1] >= 0.5f * s[0] ? 0 : 4; }
API void breed(void) {
  float rich[MAXPOP]; int nd = pop / deme; for (int d = 0; d < nd; d++) { rich[d] = 0; for (int i = 0; i < deme; i++) rich[d] += fit[d * deme + i]; }
  for (int i = 0; i < pop; i++) { int d0 = i / deme;
    if (uni(&er) < mig) { d0 = rnd(&er) % nd; for (int k = 1; k < admire; k++) { int c = rnd(&er) % nd; if (rich[c] > rich[d0]) d0 = c; } } // 잘사는 고을의 왕을 본받음
    d0 *= deme; int b = d0 + rnd(&er) % deme; for (int k = 1; k < tour; k++) { int c = d0 + rnd(&er) % deme; if (fit[c] > fit[b]) b = c; }
    int m = b; if (uni(&er) < 0.2f) m = d0 + rnd(&er) % deme; if (fit[m] < fit[b] * 0.9f) m = b;
    for (int k = 0; k < GENES; k++) { float v = brains[m == b || (rnd(&er) & 64) ? b : m][k]; if (uni(&er) < muRate) v += muSize * gauss(&er); next[i][k] = v * 0.9995f; } }
  for (int i = 0; i < pop; i++) for (int k = 0; k < GENES; k++) brains[i][k] = next[i][k];
}
API float *brainAt(int i) { return brains[i]; }
API Game *game(void) { return &g; }
API Rules *ruleAt(void) { return &rules; }
API Tally *tally(void) { return &sum; }
// 페이지가 부르는 것 -------------------------------------------------------
API void setHuman(int i) { human = i; }
API void setMuted(int m) { muted = m; }
API void setPop(int p, int r, int d) { pop = p; rounds = r; deme = d; }
API float *stats(void) { return stat[0]; }
API float *fits(void) { return fit; }
API int genes(void) { return GENES; }
API int popSize(void) { return pop; }
API void *at(int k) { void *p[] = { g.owner, g.land, g.alive, g.adj, g.grain, g.want, g.grudge, g.raid, g.good, g.ill, g.fame, g.pact, g.last, g.offer, g.order, g.stray, g.help, g.won, g.prOffer, g.prHelp, g.took, g.lost, g.defect, &g.year, &g.end, &g.over, &g.dry, g.who, g.nStab, g.nPact, g.nRaid, g.nAid, g.nAsk }; return p[k]; }
API void keep(int k) { save[k] = g; }
API void back(int k) { g = save[k]; }
// 갈림길: 저장해 둔 순간(save[0], 명령 직전)부터 나머지를 n번 다시 살아 봄. v를 치는 세상과 지키는 세상의 a 살림 차이
float forkOut[4];
API float *fork2(int a, int v, int n, u32 seed, int ahead) {
  Game was = g; save[1] = save[0]; int hu = human; human = -1; double s1 = 0, s0 = 0, d2 = 0; int d1 = 0;
  for (int k = 0; k < n; k++) { float w[2]; for (int b = 0; b < 2; b++) {
      g = save[1]; g.rng = (seed + k) * 2654435761u | 1; for (int q = 0; q < 6; q++) rnd(&g.rng);
      if (rules.known < 0.5f) { g.end = g.year + 1; while (g.end < 400 && uni(&g.rng) > 1 / rules.len) g.end++; }
      orders(); g.order[a] = b ? v : -1; g.rng = (seed + k) * 747796405u | 1; for (int q = 0; q < 6; q++) rnd(&g.rng);
      accidents(); calls(); settle(); int till = save[1].year + ahead; while (!g.over && g.year < till) { envoys(); sign(); orders(); accidents(); calls(); settle(); } w[b] = wealth(a); }
    s1 += w[1]; s0 += w[0]; d1 += w[1] > w[0]; d2 += (double)(w[1] - w[0]) * (w[1] - w[0]); }
  g = was; save[0] = save[1]; human = hu; forkOut[0] = s1 / n; forkOut[1] = s0 / n; forkOut[2] = (float)d1 / n; forkOut[3] = d2 / n; return forkOut; }
// 까닭: 입력 묶음(mask)을 가렸을 때 i가 j를 치고 싶은 확률
API float wantWithout(int i, int j, int mask) { Game was = g; g = save[0]; int m = muted; muted = mask; float pr[K]; plan(i, pr); muted = m; g = was; return pr[j]; }
// 섞어 앉히기: 의리파 m명과 뒤통수파 6-m명이 한 판을 살 때 두 갈래의 평균 살림(한 해로 나눈 값)
#define HALL 40
float hall[5][HALL][GENES], mixOut[4];
API float *hallAt(int k) { return hall[k][0]; }
API float *mix(int a, int b, int m, int n, u32 seed) {
  double w[2] = { 0, 0 }, e[2] = { 0, 0 }; int c[2] = { 0, 0 }; u32 r = seed * 747796405u | 1; for (int i = 0; i < 8; i++) rnd(&r); int hu = human; human = -1;
  for (int t = 0; t < n; t++) { newGame(rnd(&r), 0); for (int i = 0; i < K; i++) { const float *from = hall[i < m ? a : b][rnd(&r) % HALL]; for (int g_ = 0; g_ < GENES; g_++) brains[MAXPOP + i][g_] = from[g_]; }
    int end = g.end; playOut(); for (int i = 0; i < K; i++) { int k = i >= m; double x = wealth(i) / (end + 5); w[k] += x; e[k] += x * x; c[k]++; } }
  human = hu; for (int k = 0; k < 2; k++) { double q = c[k] ? w[k] / c[k] : 0; mixOut[k] = q; mixOut[k + 2] = c[k] ? __builtin_sqrtf((float)(e[k] / c[k] - q * q) / c[k]) : 0; } return mixOut; }
