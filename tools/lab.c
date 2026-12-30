#include "../src/realm.c"
#include <stdio.h>
#include <stdlib.h>
// lab gens seed key=val ...
int main(int c, char **v) { char *out = 0, *in = 0; int ends = 0, row = 0, dump = 0, kind = 0, gens = atoi(v[1]), seed = atoi(v[2]), every = 10; 
  for (int i = 3; i < c; i++) { char *e = strchr(v[i], '='); *e = 0; float x = atof(e + 1); char *k = v[i];
#define R(n) if (!strcmp(k, #n)) rules.n = x;
#define Q(n) if (!strcmp(k, "w." #n)) w0.n = x;
    R(len) R(known) R(mem) R(rumor) R(rich) R(scarce) R(noise) Q(cost) Q(trade) Q(guard) Q(sneak) Q(away) Q(aid) Q(aidcost) Q(fail) Q(tile) Q(eat) Q(start) Q(burn) Q(raid) Q(loot) Q(more) Q(late)
    if (!strcmp(k, "pop")) pop = x; if (!strcmp(k, "rounds")) rounds = x; if (!strcmp(k, "mu")) muRate = x; if (!strcmp(k, "ms")) muSize = x; if (!strcmp(k, "save")) out = e + 1; if (!strcmp(k, "load")) in = e + 1; if (!strcmp(k, "row")) row = x; if (!strcmp(k, "dump")) dump = x; if (!strcmp(k, "kind")) kind = x; if (!strcmp(k, "admire")) admire = x; if (!strcmp(k, "ends")) ends = x; if (!strcmp(k, "roam")) roam = x; if (!strcmp(k, "wild")) wild = x; if (!strcmp(k, "deme")) deme = x; if (!strcmp(k, "mig")) mig = x; if (!strcmp(k, "tour")) tour = x; if (!strcmp(k, "every")) every = x; if (!strcmp(k, "mute")) muted = (int)x; }
  seedPop(seed); if (kind) for (int i = 0; i < pop; i++) { float *b = brains[i]; for (int k = 0; k < GENES; k++) b[k] = 0; b[IN * 8 + 4] = 1; b[IN * 8 + 5] = -2; b[2 * 8 + 4] = -4; b[3 * 8 + 4] = -2; b[5 * 8 + 4] = -1.5f; for (int k = 0; k < IN; k++) for (int q = 0; q < 4; q++) b[k * 8 + q] = 0.5f * gauss(&er); }
  if (in) { FILE *f = fopen(in, "rb"); fread(brains, sizeof brains[0], pop, f); fclose(f); }
  if (every) printf("gen offer pact stab/pact raid/yr back% aid% wealth alive\n");
  double kinds[5] = { 0 }; Tally av; memset(&av, 0, sizeof av); 
  for (int n = 0; n <= gens; n++) { gather(); if (n > gens * 2 / 3) for (int i = 0; i < pop; i++) kinds[kindOf(i)]++;
    if (n > gens * 2 / 3) for (int k = 0; k < sizeof(Tally) / 8; k++) ((double *)&av)[k] += ((double *)&sum)[k];
    if (every && n % every == 0) printf("%3d %.2f %.2f %.3f %.3f %.2f %.2f %.3f %.2f\n", n, sum.offer / sum.meet, sum.pact / sum.meet, sum.stab / (sum.pact + 1e-9), sum.raid / sum.year, sum.back / (sum.raid + 1e-9), sum.aid / (sum.ask + 1e-9), sum.wealth / sum.games, sum.alive / sum.games);
    if (n < gens) breed(); }
  if (ends) { for (int i = 0; i < 20; i++) lateStab[i] = lateYear[i] = 0; rounds = 60; gather(); printf("E"); for (int i = 0; i < 12; i++) printf("\t%.3f", lateStab[i] / (lateYear[i] + 1e-9)); printf("\n"); rounds = 14; }
  if (dump) { rounds = 60; gather(); for (int i = 0; i < pop; i++) { float *s = stat[i]; printf("K %.3f %.3f %.3f %.3f %.3f %.3f %.3f\n", s[1] / s[0], s[3] / s[8], s[4] / s[8], s[5] / (s[4] + 1e-6), s[7] / (s[6] + 1e-6), s[9] / s[0], fit[i]); } }
  if (out) { FILE *f = fopen(out, "wb"); fwrite(brains, sizeof brains[0], pop, f); fclose(f); }
  printf("END pact %.2f stab %.3f raid %.3f back %.2f aid %.2f wealth %.3f alive %.2f soft %.2f of %.2f hot %.2f cold %.3f\n", av.pact / av.meet, av.stab / av.pact, av.raid / av.year, av.back / (av.raid + 1e-9), av.aid / (av.ask + 1e-9), av.wealth / av.games, av.alive / av.games, av.soft / av.sore, av.sore / av.meet, av.hot / av.nhot, av.cold / av.ncold);   double kn = 0; for (int k = 0; k < 5; k++) kn += kinds[k];
  if (row) printf("S\t%.4f\t%.4f\t%.4f\t%.4f\t%.4f\t%.4f\t%.3f\t%.3f\t%.3f\t%.3f\t%.3f\n", av.pact / av.meet, av.kept / av.meet, av.stab / av.year, av.raid / av.year, av.wealth / av.games, av.alive / av.games, kinds[0] / kn, kinds[1] / kn, kinds[2] / kn, kinds[3] / kn, kinds[4] / kn);
}
