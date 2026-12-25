#!/bin/bash
# Builds half.c for the browser into public/half (with and without vector instructions). Needs zig: pip install ziglang
cd "$(dirname "$0")" && out=../../public/half && mkdir -p $out
flags="-target wasm32-freestanding -O3 -ffast-math -nostdlib -fno-builtin-memset -fno-builtin-memcpy -Wl,--no-entry -Wl,--strip-all -Wl,-z,stack-size=131072"
python3 -m ziglang cc $flags -mcpu=generic+simd128 -o $out/half.wasm half.c && python3 -m ziglang cc $flags -mcpu=generic -o $out/half-plain.wasm half.c && ls -l $out
