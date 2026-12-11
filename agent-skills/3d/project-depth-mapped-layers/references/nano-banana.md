# Prepare Nano Banana 3.0 passes for Blender

Slipstream used the rounded Hilbert RGB depth convention. Run the matching helper definitions from Google's [Promptable visual perception notebook](https://colab.research.google.com/github/google-gemini/cookbook/blob/main/quickstarts/Promptable_visual_perception.ipynb). Once the Fil passes exist on disk, these conversions run locally.

## Depth

Decode the original lossless RGB image at its native size. Pick useful near and far bounds for the shot, or per subject if using separate masks. Record those exact numbers in the layer manifest. The following example uses 2.6 and 42 scene units and writes the white-near, 16-bit inverse-depth PNG accepted by the builder.

```python
import numpy as np
from PIL import Image

near, far = 2.6, 42.0
meters, _, _ = decode_hilbert_depth(Image.open("depth-rgb.png"), clip_max_m=far)
distance = np.clip(meters, near, far)
inverse = (1 / distance - 1 / far) / (1 / near - 1 / far)
Image.fromarray(np.rint(inverse * 65535).clip(0, 65535).astype("uint16")).save("depth.png")
```

Inspect the result at the road contacts and the horizon. Calibrate predicted scale against the plate before treating it as a measurement. An image requested with another depth convention needs its own decoder.

## Camera normals

The notebook's default camera-normal prompt encodes **left-facing as red**. The reference-camera mode of the included Blender builder expects right-facing as red. For that particular source convention, invert only the red channel once and write the result losslessly.

```python
normal = np.array(Image.open("normal-rgb.png").convert("RGB"))
normal[..., 0] = 255 - normal[..., 0]
Image.fromarray(normal).save("normal-blender.png")
```

A camera-facing flat patch should still be about (128, 128, 255). Sweep a light left and right across a known bevel to confirm the direction. Use the source's declared convention when a different prompt or renderer generated the normal map.
