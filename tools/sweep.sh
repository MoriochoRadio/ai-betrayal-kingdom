# 규칙을 하나씩 바꿔 열두 세상에서 120세대씩 잼. 먼저: clang -O3 -march=native -ffast-math -w -o .lab/lab tools/lab.c -lm
# 쓰는 법: REP=1 sh tools/sweep.sh .lab/sweep1.tsv (.lab/worlds 에 1.bin~12.bin 이 있어야 함. docs/how-it-works.md)
out=$1; : > $out
for c in base len=1 len=2 len=4 len=8 len=12 len=30 len=45 mem=0 mem=0.3 mem=0.6 mem=0.8 mem=1 rumor=0 rumor=0.2 rumor=0.4 rumor=0.6 rumor=1 rich=0 rich=0.5 rich=1.5 rich=2 rich=3 scarce=0 scarce=0.15 scarce=0.5 scarce=0.75 scarce=1 noise=0 noise=0.05 noise=0.1 noise=0.2 noise=0.3 "known=1" "known=1 len=5" "known=1 len=10" "mem=0 rumor=0"; do
 a="$c"; [ "$c" = base ] && a="len=20"
 seq 1 12 | xargs -P4 -I{} sh -c ".lab/lab 120 ${REP}{} every=0 row=1 load=.lab/worlds/{}.bin $a | grep ^S | sed 's/^S/$c\t{}/'" >> $out
done; echo done >> $out
