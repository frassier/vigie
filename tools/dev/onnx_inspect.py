"""Print an ONNX model's inputs, outputs, opset and op histogram (dev tool)."""

import collections
import sys

import onnx
from onnx import numpy_helper

for path in sys.argv[1:]:
    m = onnx.load(path)
    g = m.graph
    print(f"== {path}")
    print("opset:", [(o.domain or "ai.onnx", o.version) for o in m.opset_import])
    for i in g.input:
        dims = [d.dim_value or d.dim_param for d in i.type.tensor_type.shape.dim]
        print("input:", i.name, dims)
    for o in g.output:
        dims = [d.dim_value or d.dim_param for d in o.type.tensor_type.shape.dim]
        print("output:", o.name, dims)
    ops = collections.Counter(n.op_type for n in g.node)
    print("ops:", dict(sorted(ops.items(), key=lambda kv: -kv[1])))
    params = sum(numpy_helper.to_array(t).size for t in g.initializer)
    print(f"initializers: {len(g.initializer)}, params: {params:,}")
    convs = [n for n in g.node if n.op_type == "Conv"]
    groups = collections.Counter(
        next((a.i for a in n.attribute if a.name == "group"), 1) > 1 for n in convs)
    print("conv grouped/plain:", groups)
    attrs = collections.defaultdict(set)
    for n in g.node:
        for a in n.attribute:
            v = onnx.helper.get_attribute_value(a)
            if isinstance(v, bytes):
                v = v.decode()
            attrs[n.op_type].add(f"{a.name}={v if not hasattr(v, '__len__') or len(str(v)) < 40 else '…'}")
    for op, s in sorted(attrs.items()):
        print(f"  {op}: {sorted(s)[:12]}")
