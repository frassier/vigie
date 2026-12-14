"""Which watchdog events do a rename-in and a direct write produce? (devbox, /media volume)"""

import os
import shutil
import time
from pathlib import Path

from watchdog.events import FileSystemEventHandler
from watchdog.observers import Observer

watch, staging = Path("/media/reolink/wd-test"), Path("/media/reolink/wd-staging")
for d in (watch, staging):
    shutil.rmtree(d, ignore_errors=True)
    d.mkdir(parents=True)
t0 = time.monotonic()


class H(FileSystemEventHandler):
    def on_any_event(self, e):
        print(f"{(time.monotonic() - t0) * 1000:7.1f} ms  {e.event_type:9} {Path(e.src_path).name}"
              f"{' -> ' + Path(e.dest_path).name if getattr(e, 'dest_path', '') else ''}")


obs = Observer()
obs.schedule(H(), str(watch), recursive=False)
obs.start()
time.sleep(0.3)
print("--- rename in from another folder")
(staging / "a.mp4").write_bytes(b"x" * 100_000)
t0 = time.monotonic()
os.rename(staging / "a.mp4", watch / "a.mp4")
time.sleep(0.5)
print("--- direct write")
t0 = time.monotonic()
with open(watch / "b.mp4", "wb") as f:
    for _ in range(5):
        f.write(b"y" * 50_000)
        time.sleep(0.05)
time.sleep(0.5)
print("--- rename inside the folder")
t0 = time.monotonic()
os.rename(watch / "b.mp4", watch / "c.mp4")
time.sleep(0.5)
obs.stop()
obs.join()
for d in (watch, staging):
    shutil.rmtree(d, ignore_errors=True)
