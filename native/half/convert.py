#!/usr/bin/env python3
"""Packs the three small networks behind Other Half into public/half/half.bin, for half.c.

They are Google's MediaPipe models (Apache 2.0), as published on npm: a face finder (@mediapipe/face_detection, short range),
its points (@mediapipe/face_mesh) and a cut-out of the person (@mediapipe/selfie_segmentation). Of the 468 points only the
ones half.c reads are kept, and the weights are stored in 8 bits each: 0.5 MB in all, where the originals with their
runtime are 7 MB.

    npm i @mediapipe/face_detection @mediapipe/face_mesh @mediapipe/selfie_segmentation && pip install tflite numpy
    python3 native/half/convert.py <that folder>/node_modules/@mediapipe public/half/half.bin
"""
import json, re, struct, sys
import numpy as np
from tflite.Model import Model
from tflite.BuiltinOperator import BuiltinOperator as B
from tflite.Conv2DOptions import Conv2DOptions
from tflite.DepthwiseConv2DOptions import DepthwiseConv2DOptions
from tflite.Pool2DOptions import Pool2DOptions
from tflite.Padding import Padding
from tflite.ResizeBilinearOptions import ResizeBilinearOptions

# The points half.c uses, in this order (native/half/half.c, enum)
POINTS = [33, 133, 159, 145, 153, 158,  263, 362, 386, 374, 380, 385,  10, 151, 9, 8, 168, 6, 197, 195, 5, 4, 1, 2, 164, 0, 13, 14, 17, 18, 200, 175, 152,  105, 334,  234, 454, 61, 291, 78, 308]
CONV, DW, ADD, MUL, PADC, MAXP, AVGP, UP2, TCONV, ACT = range(1, 11)
RELU, HSWISH, PRELU, SIGMOID = 1, 2, 3, 4
NAME = {v: k for k, v in vars(B).items() if isinstance(v, int)}


def read(buf, keep=None):
    m = Model.GetRootAsModel(buf, 0); g = m.Subgraphs(0)
    shape = lambda i: [int(x) for x in g.Tensors(i).ShapeAsNumpy()] if g.Tensors(i).ShapeLength() else []
    const, alias, ops = {}, {}, []
    def data(i):
        t = g.Tensors(i); raw = m.Buffers(t.Buffer())
        if not raw.DataLength(): return None
        return np.frombuffer(raw.DataAsNumpy().tobytes(), {0: np.float32, 1: np.float16, 2: np.int32}[t.Type()]).reshape(shape(i))
    for n in range(g.OperatorsLength()):
        o = g.Operators(n); code = m.OperatorCodes(o.OpcodeIndex()); k = max(code.BuiltinCode(), code.DeprecatedBuiltinCode()); name = NAME[k]
        if name == 'CUSTOM': name = code.CustomCode().decode()
        i, out = [o.Inputs(j) for j in range(o.InputsLength())], o.Outputs(0)
        opt = lambda cls: (lambda x: (x.Init(o.BuiltinOptions().Bytes, o.BuiltinOptions().Pos), x)[1])(cls())
        if name == 'DEQUANTIZE': const[out] = data(i[0]).astype(np.float32); continue
        if name in ('RESHAPE', 'CONCATENATION'): continue           # only at the very end: half.c reads what goes into them
        val = lambda j: const[j] if j in const else data(j)
        same = lambda ins, k, s, side: max(0, (side(out) - 1) * s + k - side(ins))
        H, W = (lambda t: shape(t)[1]), (lambda t: shape(t)[2])
        op = dict(type=0, a=i[0], b=-1, out=out, kh=1, kw=1, sh=1, sw=1, pt=0, pl=0, act=0, w=None, bias=None, alpha=None)
        fused = 0
        if name in ('CONV_2D', 'DEPTHWISE_CONV_2D'):
            q = opt(Conv2DOptions if name == 'CONV_2D' else DepthwiseConv2DOptions)
            w = val(i[1]); op.update(type=CONV if name == 'CONV_2D' else DW, kh=w.shape[1], kw=w.shape[2], sh=q.StrideH(), sw=q.StrideW(), w=w, bias=val(i[2]))
            if q.Padding() == Padding.SAME: op.update(pt=same(i[0], w.shape[1], q.StrideH(), H) // 2, pl=same(i[0], w.shape[2], q.StrideW(), W) // 2)
            fused = q.FusedActivationFunction()
        elif name in ('ADD', 'MUL'): op.update(type=ADD if name == 'ADD' else MUL, b=i[1])
        elif name == 'PAD': op.update(type=PADC)
        elif name in ('MAX_POOL_2D', 'AVERAGE_POOL_2D'):
            q = opt(Pool2DOptions); op.update(type=MAXP if name[0] == 'M' else AVGP, kh=q.FilterHeight(), kw=q.FilterWidth(), sh=q.StrideH(), sw=q.StrideW())
        elif name == 'RESIZE_BILINEAR':
            q = opt(ResizeBilinearOptions); assert not q.AlignCorners(); op.update(type=UP2, act=0, kh=1 if q.HalfPixelCenters() else 0)
        elif name == 'Convolution2DTransposeBias': w = val(i[1]); op.update(type=TCONV, kh=w.shape[1], kw=w.shape[2], sh=2, sw=2, w=w, bias=val(i[2]))
        elif name in ('RELU', 'HARD_SWISH', 'LOGISTIC', 'PRELU'):
            a = {'RELU': RELU, 'HARD_SWISH': HSWISH, 'LOGISTIC': SIGMOID, 'PRELU': PRELU}[name]
            op.update(type=ACT, act=a, alpha=val(i[1]).reshape(-1) if a == PRELU else None)
        else: raise SystemExit(f'half.c has no {name}')
        assert fused == 0, 'a fused activation'
        ops.append(op)
    # An activation right after what it belongs to is part of it, unless something else also reads the raw values
    used = {}
    for p in ops:
        for x in (p['a'], p['b']): used[x] = used.get(x, 0) + 1
    out = []
    for p in ops:
        q = out[-1] if out else None
        if p['type'] == ACT and q and q['type'] in (CONV, DW, ADD, TCONV) and q['act'] == 0 and q['out'] == p['a'] and used[p['a']] == 1: q.update(out=p['out'], act=p['act'], alpha=p['alpha']); continue
        out.append(p)
    return out, shape, g


def plan(ops, first, last, shape):
    """Where each tensor lives in one stretch of memory, reusing what nobody reads any more"""
    size = lambda t: (lambda s: (s[1] * s[2] * ((s[3] + 3) & ~3) + 3) & ~3)(shape(t))
    dies = {first: -1}
    for n, p in enumerate(ops):
        for x in (p['a'], p['b']):
            if x >= 0: dies[x] = n
        dies.setdefault(p['out'], n)
    for t in last: dies[t] = 10**9
    at, live, top = {}, [], 0
    def place(t, n):
        nonlocal top
        live[:] = [x for x in live if dies[x] >= n]; need, pos = size(t), 0
        for x in sorted(live, key=lambda x: at[x]):
            if at[x] - pos >= need: break
            pos = max(pos, at[x] + size(x))
        at[t] = pos; live.append(t); top = max(top, pos + need)
    place(first, 0)
    for n, p in enumerate(ops): place(p['out'], n)
    return at, top


def pack(buf, outputs, prune=None):
    ops, shape, g = read(buf); first = g.Inputs(0)
    if prune:                                                       # the last layer, with only the points that are read
        end, keep = prune; p = next(p for p in ops if p['out'] == end); p['w'], p['bias'] = p['w'][keep], p['bias'][keep]
        full = shape; shape = lambda i: [1, 1, 1, len(keep)] if i == end else full(i)
    at, arena = plan(ops, first, outputs, shape); ids = {t: n for n, t in enumerate(at)}
    blob, rows = bytearray(), []
    def put(x):                                                     # 32 bits each: biases, scales, slopes
        while len(blob) % 4: blob.append(0)
        o = len(blob); blob.extend(np.asarray(x, np.float32).tobytes()); return o
    for p in ops:
        wo = bo = ao = -1
        if p['w'] is not None:
            w = p['w']; by = w.reshape(w.shape[0], -1).T if p['type'] in (CONV, TCONV) else w.reshape(-1, w.shape[-1])   # [weights of one output][outputs]
            scale = np.maximum(np.abs(by).max(0), 1e-9) / 127; q = np.clip(np.round(by / scale), -127, 127).astype(np.int8)
            wo = put(scale); blob.extend(q.T.tobytes()); bo = put(p['bias'])
        if p['alpha'] is not None: ao = put(p['alpha'])
        rows.append([p['type'], ids[p['a']], ids.get(p['b'], -1), ids[p['out']], p['kh'], p['kw'], p['sh'], p['sw'], p['pt'], p['pl'], p['act'], wo, bo, ao, 0, 0])
    while len(blob) % 4: blob.append(0)
    head = [len(ids), len(rows), arena, ids[first], len(outputs)] + [ids[t] for t in outputs] + [0] * (4 - len(outputs)) + [len(blob)]
    tensors = [[at[t], *shape(t)[1:]] for t in ids]
    return struct.pack(f'<{len(head)}i', *head) + np.array(tensors, '<i4').tobytes() + np.array(rows, '<i4').tobytes() + bytes(blob)


if __name__ == '__main__':
    src, dst = sys.argv[1:3]
    finder = open(f'{src}/face_detection/face_detection_short_range.tflite', 'rb').read()
    cutout = open(f'{src}/selfie_segmentation/selfie_segmentation.tflite', 'rb').read()
    loader = open(f'{src}/face_mesh/face_mesh_solution_packed_assets_loader.js').read()
    f = next(json.loads(x) for x in re.findall(r'\{"filename": "[^"]+", "start": \d+, "end": \d+[^}]*\}', loader) if x.split('"')[3].endswith('/face_landmark.tflite'))
    points = open(f'{src}/face_mesh/face_mesh_solution_packed_assets.data', 'rb').read()[f['start']:f['end']]
    nets = [pack(finder, [160, 163, 166, 169]), pack(points, [213, 210], (213, [3 * p + k for p in POINTS for k in (0, 1, 2)])), pack(cutout, [249])]
    data = b'HALF' + struct.pack('<ii', 1, len(nets)) + b''.join(nets)
    open(dst, 'wb').write(data); print(dst, len(data), [len(n) for n in nets])
