"""Print the versions of the test toolchain (devbox)."""

import importlib.metadata as m
import sys

import homeassistant.const as c

print("python", sys.version.split()[0])
print("homeassistant", c.__version__)
for n in ("pytest-homeassistant", "pytest", "aiohttp", "watchdog", "pillow"):
    try:
        print(n, m.version(n))
    except m.PackageNotFoundError:
        print(n, "-")
