export type SummaryMethod = 'mean' | 'median';
export type ErrorBarType = 'sem' | 'sd' | 'ci' | 'none';

export interface GroupData {
  id: string;
  name: string;
  values: number[];
}

export interface AxisFormat {
  type: 'scientific' | 'integer' | 'decimal';
  decimals: number;
}

export interface AxisSettings {
  yMin: number | null;
  yMax: number | null;
  yLabel: string;
  tickInterval: number | null;
  format: AxisFormat;
  labelDistance: number;
}

export interface FigureStyle {
  showScatter: boolean;
  jitter: number;
  barColor: string;
  scatterColor: string;
  pointSize: number;
  pointOpacity: number;
  barOpacity: number;
  width: number;
  height: number;
  barGap: number; // 0 to 1
  axisThickness: number;
  axisFontSize: number;
  labelFontSize: number;
}

export interface FigureSpec {
  plotType: 'bar_scatter';
  summary: SummaryMethod;
  error: ErrorBarType;
  yAxis: AxisSettings;
  style: FigureStyle;
  data: GroupData[];
}

export interface StatsResult {
  method: 't-test' | 'anova' | 'none';
  p_value: number | null;
  f_value?: number;
  t_value?: number;
  df?: number;
  message: string;
}