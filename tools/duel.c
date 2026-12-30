// 누가 누구를 이기나: 갈래 B 다섯이 사는 판에 갈래 A 하나가 끼어들면 얼마나 잘사나
// 쓰는 법: duel 폴더 규칙=값 ... (왕은 열두 세상에서 실제 행동으로 갈래를 나눠 고름)
#include "../src/realm.c"
#include <stdio.h>
#include <stdlib.h>
static float hall[5][400][GENES]; static int nh[5];
int main(int c, char **v) { char p[200];
  for (int w = 1; w <= 12; w++) { sprintf(p, "%s/%d.bin", v[1], w); FILE *f = fopen(p, "rb"); fread(brains, sizeof brains[0], pop, f); fclose(f); er = 77 + w; rounds = 60; gather();
    int took[5] = { 0 }; for (int i = 0; i < pop; i++) { int k = kindOf(i); if (took[k] < 30 && nh[k] < 400) { took[k]++; for (int g = 0; g < GENES; g++) hall[k][nh[k]][g] = brains[i][g]; nh[k]++; } } }
  for (int i = 2; i < c; i++) { char *e = strchr(v[i], '='); *e = 0; float x = atof(e + 1); if (!strcmp(v[i], "len")) rules.len = x; if (!strcmp(v[i], "mem")) rules.mem = x; if (!strcmp(v[i], "rumor")) rules.rumor = x; if (!strcmp(v[i], "rich")) rules.rich = x; if (!strcmp(v[i], "scarce")) rules.scarce = x; if (!strcmp(v[i], "noise")) rules.noise = x; if (!strcmp(v[i], "known")) rules.known = x; }
  printf("kings %d %d %d %d %d\n", nh[0], nh[1], nh[2], nh[3], nh[4]); u32 r = 4242;
  // 섞어 앉히기: 의리파 m명과 뒤통수파 6-m명
  for (int m = 0; m <= K; m++) { double w[2] = { 0 }, e[2] = { 0 }; int n[2] = { 0 }, fell[2] = { 0 }; for (int t = 0; t < 10000; t++) { newGame(500000 + t, 0); for (int i = 0; i < K; i++) { int k = i < m ? 0 : 2, q = rnd(&r) % nh[k]; for (int g_ = 0; g_ < GENES; g_++) brains[MAXPOP + i][g_] = hall[k][q][g_]; } int end = g.end; playOut(); for (int i = 0; i < K; i++) { int k = i >= m; double x = wealth(i) / (end + 5); w[k] += x; e[k] += x * x; n[k]++; fell[k] += !g.alive[i]; } }
    printf("mix %d  loyal %.3f (%.3f) fell %.2f | traitor %.3f (%.3f) fell %.2f\n", m, w[0] / n[0], __builtin_sqrt((e[0] / n[0] - w[0] / n[0] * w[0] / n[0]) / n[0]), (double)fell[0] / n[0], w[1] / n[1], __builtin_sqrt((e[1] / n[1] - w[1] / n[1] * w[1] / n[1]) / n[1]), (double)fell[1] / n[1]); }
  double home[5]; for (int b = 0; b < 5; b++) for (int a = -1; a < 5; a++) { double s = 0, s2 = 0; int n = 12000; for (int t = 0; t < n; t++) { u32 seed = 1000 + t; newGame(seed, 0); for (int i = 0; i < K; i++) { int k = i || a < 0 ? b : a; int q = rnd(&r) % nh[k]; for (int g_ = 0; g_ < GENES; g_++) brains[MAXPOP + i][g_] = hall[k][q][g_]; } int end = g.end; playOut(); double w = wealth(0) / (end + 5); s += w; s2 += w * w; }
      double m = s / n, e = __builtin_sqrt((s2 / n - m * m) / n); if (a < 0) { home[b] = m; printf("home %d  %.3f (%.3f)\n", b, m, e); } else printf("  %d in %d  %.3f (%.3f)  %+.3f\n", a, b, m, e, m - home[b]); }
}
