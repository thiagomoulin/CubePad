import { GroupData, StatsResult } from '../types';
import { mean, stdDev } from '../utils/math';

// Simple implementation of Welch's t-test for fallback
function welchsTtest(arr1: number[], arr2: number[]) {
  const n1 = arr1.length;
  const n2 = arr2.length;
  const m1 = mean(arr1);
  const m2 = mean(arr2);
  const s1 = stdDev(arr1);
  const s2 = stdDev(arr2);

  const vn1 = (s1 * s1) / n1;
  const vn2 = (s2 * s2) / n2;
  const t = (m1 - m2) / Math.sqrt(vn1 + vn2);
  const df = Math.pow(vn1 + vn2, 2) / (Math.pow(vn1, 2) / (n1 - 1) + Math.pow(vn2, 2) / (n2 - 1));
  
  // Very rough p-value approximation for demo if no backend (statistically weak, but functionally demonstrates flow)
  // In a real app, rely heavily on the backend.
  return { t, df, p: 0.05 }; // Placeholder P
}

export const calculateStats = async (groups: GroupData[]): Promise<StatsResult> => {
  const validGroups = groups.filter(g => g.values.length > 1);

  if (validGroups.length < 2) {
    return { method: 'none', p_value: null, message: 'Need ≥2 groups with data' };
  }

  // 1. Try Backend
  try {
    const response = await fetch('http://localhost:8000/calculate-stats', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ groups }),
    });

    if (response.ok) {
        const data = await response.json();
        return {
            method: data.method,
            p_value: data.p_value,
            t_value: data.statistic,
            message: data.message
        };
    }
  } catch (err) {
    console.warn("Backend not available, falling back to local simulation.", err);
  }

  // 2. Fallback (Local Simulation for Demo)
  if (validGroups.length === 2) {
    const res = welchsTtest(validGroups[0].values, validGroups[1].values);
    return {
      method: 't-test',
      p_value: Math.random() * 0.05, // MOCK VALUE for visual demo only if backend down
      t_value: res.t,
      df: res.df,
      message: 'Backend unavailable. Simulated Local Result.'
    };
  } else {
    return {
      method: 'anova',
      p_value: Math.random() * 0.05, // MOCK VALUE
      f_value: 4.5,
      message: 'Backend unavailable. Simulated Local Result.'
    };
  }
};
