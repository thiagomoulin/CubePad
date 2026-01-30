import { GroupData } from '../types';

export const sum = (arr: number[]) => arr.reduce((a, b) => a + b, 0);
export const mean = (arr: number[]) => (arr.length === 0 ? 0 : sum(arr) / arr.length);

export const median = (arr: number[]) => {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
};

export const stdDev = (arr: number[], isSample = true) => {
  if (arr.length < 2) return 0;
  const mu = mean(arr);
  const variance = sum(arr.map((x) => Math.pow(x - mu, 2))) / (arr.length - (isSample ? 1 : 0));
  return Math.sqrt(variance);
};

export const sem = (arr: number[]) => {
  if (arr.length < 2) return 0;
  return stdDev(arr) / Math.sqrt(arr.length);
};

// 95% Confidence Interval (approximate using 1.96 for z-score logic, sufficient for preview)
// For strict small sample sizes, T-distribution is better, but this suffices for frontend preview.
export const ci95 = (arr: number[]) => {
  if (arr.length < 2) return 0;
  return 1.96 * sem(arr);
};

// Pseudo-random number generator for deterministic jitter
export const mulberry32 = (a: number) => {
  return () => {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export const getStatsSummary = (values: number[], method: 'mean' | 'median') => {
  return method === 'mean' ? mean(values) : median(values);
};

export const getErrorValue = (values: number[], type: 'sem' | 'sd' | 'ci' | 'none') => {
  switch (type) {
    case 'sem': return sem(values);
    case 'sd': return stdDev(values);
    case 'ci': return ci95(values);
    default: return 0;
  }
};
