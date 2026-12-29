import type { ActivityCategory, ActivityGain } from "@/lib/fetch/getClanActivity";

export const categories: { key: ActivityCategory; label: string; unit: string }[] = [
  { key: "skills", label: "Skilling", unit: "XP" },
  { key: "raids", label: "Raids", unit: "KC" },
  { key: "bosses", label: "Bossing", unit: "KC" },
  { key: "activities", label: "Clues and other activities", unit: "score" },
];

export const number = new Intl.NumberFormat("en-US");

export function metricLabel(metric: string) {
  return metric.replaceAll("_", " ").replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

export function formatGain(gain: ActivityGain, unit: string) {
  return `+${number.format(gain.gain)} ${unit}`;
}
