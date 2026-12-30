#!/bin/sh
# src/realm.c -> src/realm.wasm.js (base64로 담은 WebAssembly). clang과 lld 필요
set -e
cd "$(dirname "$0")/.."
OUT=$(mktemp)
clang --target=wasm32 -O3 -ffast-math -msimd128 -mbulk-memory -nostdlib -ffreestanding -w -Wl,--no-entry -Wl,--strip-all -Wl,--export-dynamic -Wl,-z,stack-size=65536 -o "$OUT" src/realm.c
printf '// tools/build-realm.sh 가 realm.c 에서 만든 파일입니다. 직접 고치지 마세요.\n(typeof globalThis !== "undefined" ? globalThis : self).REALM_WASM = "%s";\n' "$(base64 -w0 "$OUT")" > src/realm.wasm.js
wc -c "$OUT" src/realm.wasm.js; rm "$OUT"
