// Inline MDI paths: no icon-set download, so badges render on the first paint.
import {
  mdiAlarmLight,
  mdiAlertCircleOutline,
  mdiBugOutline,
  mdiCalendarMonthOutline,
  mdiCar,
  mdiCctv,
  mdiCheck,
  mdiCreation,
  mdiShieldHome,
  mdiShieldLock,
  mdiShieldOffOutline,
  mdiChevronDown,
  mdiCropFree,
  mdiTimerSandEmpty,
  mdiChevronLeft,
  mdiChevronRight,
  mdiChevronUp,
  mdiClose,
  mdiContentCopy,
  mdiDeleteForeverOutline,
  mdiDeleteOutline,
  mdiDeleteRestore,
  mdiDoorbell,
  mdiDoorbellVideo,
  mdiDotsVertical,
  mdiDownload,
  mdiEyeOutline,
  mdiFullscreen,
  mdiFullscreenExit,
  mdiGate,
  mdiHomeRoof,
  mdiMotion,
  mdiMotionSensor,
  mdiPackageVariantClosed,
  mdiPause,
  mdiPaw,
  mdiPlay,
  mdiRefresh,
  mdiTableChair,
  mdiVolumeHigh,
  mdiVolumeOff,
  mdiWalk,
} from "@mdi/js";
import { svg } from "lit";

export const ICONS: Record<string, string> = {
  "mdi:walk": mdiWalk,
  "mdi:car": mdiCar,
  "mdi:paw": mdiPaw,
  "mdi:package-variant-closed": mdiPackageVariantClosed,
  "mdi:doorbell": mdiDoorbell,
  "mdi:motion-sensor": mdiMotionSensor,
  "mdi:motion": mdiMotion,
  "mdi:gate": mdiGate,
  "mdi:home-roof": mdiHomeRoof,
  "mdi:table-chair": mdiTableChair,
  "mdi:doorbell-video": mdiDoorbellVideo,
  "mdi:cctv": mdiCctv,
};

export const I = {
  chevronDown: mdiChevronDown,
  chevronUp: mdiChevronUp,
  chevronLeft: mdiChevronLeft,
  chevronRight: mdiChevronRight,
  dots: mdiDotsVertical,
  play: mdiPlay,
  pause: mdiPause,
  volumeOff: mdiVolumeOff,
  volumeOn: mdiVolumeHigh,
  fullscreen: mdiFullscreen,
  fullscreenExit: mdiFullscreenExit,
  download: mdiDownload,
  delete: mdiDeleteOutline,
  deleteForever: mdiDeleteForeverOutline,
  restore: mdiDeleteRestore,
  calendar: mdiCalendarMonthOutline,
  close: mdiClose,
  alert: mdiAlertCircleOutline,
  refresh: mdiRefresh,
  cctv: mdiCctv,
  bug: mdiBugOutline,
  copy: mdiContentCopy,
  check: mdiCheck,
  eye: mdiEyeOutline,
  ai: mdiCreation,
};

export const TYPE_ICON: Record<string, string> = {
  person: mdiWalk,
  car: mdiCar,
  cat: mdiPaw,
  package: mdiPackageVariantClosed,
  visitor: mdiDoorbell,
  // not mdiMotionSensor: its running figure looked like "Personne" (user, 2026-12-14)
  motion: mdiMotion,
  alarm: mdiShieldHome,
};

/** Alarm rows: look (class a-*) and icon per state; every "armed_*" is "armed". */
export function alarmLook(state: string): { cls: string; icon: string } {
  if (state === "triggered") return { cls: "a-triggered", icon: mdiAlarmLight };
  if (state === "disarmed") return { cls: "a-disarmed", icon: mdiShieldOffOutline };
  return { cls: "a-armed", icon: mdiShieldLock };
}

/** Smart-crop status badges on thumbnails. */
export const CROP_ICON: Record<string, string> = {
  pending: mdiTimerSandEmpty, // not analysed yet
  crop: mdiCropFree, // cropped on the detected subject
  none: mdiCheck, // analysed: nothing relevant, the full frame is shown
  error: mdiAlertCircleOutline, // couldn't be analysed
};

export function icon(path: string, size = 24) {
  return svg`<svg class="i" viewBox="0 0 24 24" width=${size} height=${size} aria-hidden="true"><path d=${path}></path></svg>`;
}

export function namedIcon(name: string | undefined, size = 24) {
  return icon(ICONS[name ?? ""] ?? mdiCctv, size);
}
