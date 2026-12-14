# Detection model

`yolox_tiny.json` and `yolox_tiny.npz` are **YOLOX-Tiny** (416×416, COCO), by Megvii Inc.,
converted from the official `yolox_tiny.onnx` (release 0.1.1rc0) with `tools/convert_model.py`:
the graph is unchanged and the weights are stored as float16.

- Source: https://github.com/Megvii-BaseDetection/YOLOX
- License: Apache License 2.0, see `LICENSE-YOLOX` in this folder.
- Original file SHA-256: `427cc366d34e27ff7a03e2899b5e3671425c262ea2291f88bb942bc1cc70b0f7`

Vigie runs it with its own numpy interpreter (`../runtime.py`) to find people, vehicles and
animals in camera stills, and uses the boxes only to crop thumbnails.
