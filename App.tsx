import React, { useState, useEffect } from 'react';
import SmartTable from './components/SmartTable';
import SpectraPlot from './components/SpectraPlot';
import { FigureSpec, StatsResult } from './types';
import { calculateStats } from './services/statsService';
import { Download, FileDown, Box, ChevronDown, ChevronRight } from 'lucide-react';

const INITIAL_DATA = [
  { id: 'g1', name: 'Control', values: [1.2, 0.9, 1.4, 1.1, 1.3] },
  { id: 'g2', name: 'Treatment', values: [2.1, 1.9, 2.3, 2.0, 2.4] },
];

const App: React.FC = () => {
  const [spec, setSpec] = useState<FigureSpec>({
    plotType: 'bar_scatter',
    summary: 'mean',
    error: 'sem',
    yAxis: { 
        yMin: null, 
        yMax: null, 
        yLabel: 'Response (A.U.)',
        tickInterval: null,
        format: { type: 'decimal', decimals: 1 },
        labelDistance: 0
    },
    style: {
      showScatter: true,
      jitter: 0.3,
      barColor: '#e2e8f0',
      scatterColor: '#3b82f6',
      pointSize: 6,
      pointOpacity: 0.7,
      barOpacity: 1,
      width: 500,
      height: 400,
      barGap: 0.3,
      axisThickness: 1.5,
      axisFontSize: 12,
      labelFontSize: 14,
    },
    data: INITIAL_DATA,
  });

  const [stats, setStats] = useState<StatsResult | null>(null);
  const [loadingStats, setLoadingStats] = useState(false);
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    data: true,
    appearance: true,
    axis: true,
  });

  const toggleSection = (section: string) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  // Auto-calculate stats when data changes
  useEffect(() => {
    const debounce = setTimeout(async () => {
      setLoadingStats(true);
      const res = await calculateStats(spec.data);
      setStats(res);
      setLoadingStats(false);
    }, 500);
    return () => clearTimeout(debounce);
  }, [spec.data]);

  const updateSpec = (partial: Partial<FigureSpec> | ((prev: FigureSpec) => Partial<FigureSpec>)) => {
    setSpec(prev => {
      const update = typeof partial === 'function' ? partial(prev) : partial;
      return { ...prev, ...update };
    });
  };

  const updateStyle = (styleUpdate: Partial<typeof spec.style>) => {
    setSpec(prev => ({ ...prev, style: { ...prev.style, ...styleUpdate } }));
  };

  const updateYAxis = (axisUpdate: Partial<typeof spec.yAxis>) => {
    setSpec(prev => ({ ...prev, yAxis: { ...prev.yAxis, ...axisUpdate } }));
  };

  const handleDownload = (format: 'svg' | 'png') => {
    const svgEl = document.getElementById('spectrapad-plot') as unknown as SVGSVGElement;
    if (!svgEl) return;

    const svgData = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);

    if (format === 'svg') {
      const link = document.createElement('a');
      link.href = url;
      link.download = 'plot.svg';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();
      img.onload = () => {
        canvas.width = spec.style.width * 3; // 3x for higher DPI
        canvas.height = spec.style.height * 3;
        if(ctx) {
            ctx.scale(3,3);
            ctx.fillStyle = 'white';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            const pngUrl = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            link.href = pngUrl;
            link.download = 'plot.png';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
        }
      };
      img.src = url;
    }
  };

  const SectionHeader = ({ title, sectionKey }: { title: string, sectionKey: string }) => (
    <button 
        onClick={() => toggleSection(sectionKey)}
        className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-gray-100 border-b border-gray-200 font-semibold text-sm text-gray-700 transition-colors"
    >
        {title}
        {openSections[sectionKey] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
    </button>
  );

  return (
    <div className="min-h-screen bg-gray-50 font-sans text-gray-900 flex flex-col h-screen">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 px-4 py-2 flex justify-between items-center shadow-sm z-20 h-14 shrink-0">
        <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-1.5 rounded text-white">
                <Box size={20} />
            </div>
            <h1 className="text-lg font-bold tracking-tight text-gray-800">CubePad - Bar Plot</h1>
        </div>
        <div className="flex gap-2">
             <button 
                onClick={() => handleDownload('svg')}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded shadow-sm hover:bg-gray-50 transition-colors"
             >
                <Download size={14} /> SVG
             </button>
             <button 
                onClick={() => handleDownload('png')}
                className="flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-white bg-indigo-600 rounded shadow-sm hover:bg-indigo-700 transition-colors"
             >
                <FileDown size={14} /> PNG
             </button>
        </div>
      </header>

      {/* Main Layout: 3 Columns */}
      <div className="flex-1 flex overflow-hidden">
        
        {/* Left: Data (25%) */}
        <div className="w-1/4 min-w-[300px] border-r border-gray-200 bg-white flex flex-col z-10">
            <div className="flex-1 overflow-hidden p-2">
                 <SmartTable 
                    data={spec.data} 
                    onChange={(newData) => updateSpec({ data: newData })} 
                 />
            </div>
            {/* Stats Footer */}
            <div className="h-36 bg-slate-50 border-t border-gray-200 p-4 shrink-0 overflow-y-auto">
                <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Statistics</h3>
                {loadingStats ? (
                    <div className="text-sm text-gray-500 animate-pulse">Computing...</div>
                ) : stats && stats.method !== 'none' ? (
                    <div>
                        <div className="flex items-baseline gap-2 flex-wrap">
                            <span className="text-base font-bold text-slate-800">{stats.method}</span>
                            <span className={`text-xs font-mono px-2 py-0.5 rounded ${stats.p_value && stats.p_value < 0.05 ? 'bg-green-100 text-green-800' : 'bg-gray-200'}`}>
                                P = {stats.p_value?.toExponential(3)}
                            </span>
                        </div>
                        <p className="text-xs text-gray-500 mt-1">{stats.message}</p>
                    </div>
                ) : (
                    <div className="text-sm text-gray-400 italic">Enter ≥2 groups for stats.</div>
                )}
            </div>
        </div>

        {/* Center: Plot (50%) */}
        <div className="flex-1 bg-gray-100 flex items-center justify-center p-8 overflow-auto relative">
            <div className="bg-white shadow-md rounded-lg p-1">
                <SpectraPlot spec={spec} />
            </div>
            <div className="absolute bottom-4 text-xs text-gray-400">
                Vector output (SVG) is publication ready.
            </div>
        </div>

        {/* Right: Properties (25%) */}
        <div className="w-1/4 min-w-[300px] bg-white border-l border-gray-200 flex flex-col overflow-y-auto custom-scroll z-10">
            <div className="p-3 border-b border-gray-100 bg-gray-50">
                <h2 className="font-semibold text-gray-700">Properties</h2>
            </div>
            
            {/* Section: Data & Error */}
            <SectionHeader title="Data & Calculation" sectionKey="data" />
            {openSections.data && (
                <div className="p-4 space-y-4">
                     <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500 uppercase">Summary Method</label>
                        <div className="flex bg-gray-100 rounded p-1">
                            {(['mean', 'median'] as const).map(m => (
                                <button
                                    key={m}
                                    onClick={() => updateSpec({ summary: m })}
                                    className={`flex-1 py-1 text-xs rounded capitalize ${spec.summary === m ? 'bg-white shadow text-indigo-600 font-bold' : 'text-gray-500'}`}
                                >
                                    {m}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500 uppercase">Error Bars</label>
                        <select 
                            className="w-full bg-white text-black border border-gray-200 text-sm rounded px-2 py-1.5"
                            value={spec.error}
                            onChange={(e) => updateSpec({ error: e.target.value as any })}
                        >
                            <option value="sem">SEM</option>
                            <option value="sd">SD</option>
                            <option value="ci">95% CI</option>
                            <option value="none">None</option>
                        </select>
                    </div>
                </div>
            )}

            {/* Section: Appearance */}
            <SectionHeader title="Graph Appearance" sectionKey="appearance" />
            {openSections.appearance && (
                <div className="p-4 space-y-4">
                     <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500 uppercase">Colors</label>
                        <div className="grid grid-cols-2 gap-2">
                            <div>
                                <span className="text-xs text-gray-400 block mb-1">Bar</span>
                                <input type="color" className="w-full h-8 cursor-pointer rounded border border-gray-200 bg-white" 
                                    value={spec.style.barColor} onChange={(e) => updateStyle({ barColor: e.target.value })} />
                            </div>
                            <div>
                                <span className="text-xs text-gray-400 block mb-1">Scatter</span>
                                <input type="color" className="w-full h-8 cursor-pointer rounded border border-gray-200 bg-white" 
                                    value={spec.style.scatterColor} onChange={(e) => updateStyle({ scatterColor: e.target.value })} />
                            </div>
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500 uppercase flex justify-between">
                            Bar Gap <span>{Math.round(spec.style.barGap * 100)}%</span>
                        </label>
                        <input type="range" min="0" max="0.8" step="0.05" className="w-full"
                            value={spec.style.barGap} onChange={(e) => updateStyle({ barGap: parseFloat(e.target.value) })} />
                    </div>

                    <div className="space-y-2 pt-2 border-t border-gray-100">
                        <div className="flex items-center justify-between">
                            <label className="text-xs font-medium text-gray-700">Show Points</label>
                            <input type="checkbox" checked={spec.style.showScatter} 
                                onChange={(e) => updateStyle({ showScatter: e.target.checked })} 
                                className="toggle-checkbox" />
                        </div>
                        {spec.style.showScatter && (
                            <>
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-gray-500 uppercase flex justify-between">
                                        Point Size <span>{spec.style.pointSize}px</span>
                                    </label>
                                    <input type="range" min="2" max="15" step="0.5" className="w-full"
                                        value={spec.style.pointSize} onChange={(e) => updateStyle({ pointSize: parseFloat(e.target.value) })} />
                                </div>
                                <div className="space-y-1">
                                    <label className="text-xs font-medium text-gray-500 uppercase flex justify-between">
                                        Jitter <span>{spec.style.jitter}</span>
                                    </label>
                                    <input type="range" min="0" max="0.8" step="0.05" className="w-full"
                                        value={spec.style.jitter} onChange={(e) => updateStyle({ jitter: parseFloat(e.target.value) })} />
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {/* Section: Axes */}
            <SectionHeader title="Axes & Labels" sectionKey="axis" />
            {openSections.axis && (
                <div className="p-4 space-y-4">
                     <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500 uppercase">Y Min</label>
                            <input type="number" placeholder="Auto" className="w-full border border-gray-200 rounded p-1 text-sm bg-white text-black"
                                value={spec.yAxis.yMin ?? ''} 
                                onChange={(e) => updateYAxis({ yMin: e.target.value === '' ? null : parseFloat(e.target.value) })} />
                        </div>
                         <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500 uppercase">Y Max</label>
                            <input type="number" placeholder="Auto" className="w-full border border-gray-200 rounded p-1 text-sm bg-white text-black"
                                value={spec.yAxis.yMax ?? ''} 
                                onChange={(e) => updateYAxis({ yMax: e.target.value === '' ? null : parseFloat(e.target.value) })} />
                        </div>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500 uppercase">Y-Axis Label</label>
                        <input type="text" className="w-full border border-gray-200 rounded p-1.5 text-sm bg-white text-black"
                            value={spec.yAxis.yLabel} 
                            onChange={(e) => updateYAxis({ yLabel: e.target.value })} />
                    </div>

                    <div className="space-y-1">
                         <label className="text-xs font-medium text-gray-500 uppercase">Number Format</label>
                         <div className="flex gap-2">
                            <select className="flex-1 border border-gray-200 rounded p-1 text-sm bg-white text-black"
                                value={spec.yAxis.format.type}
                                onChange={(e) => updateYAxis({ format: { ...spec.yAxis.format, type: e.target.value as any } })}
                            >
                                <option value="decimal">Float</option>
                                <option value="scientific">Scientific</option>
                                <option value="integer">Integer</option>
                            </select>
                            <input type="number" className="w-16 border border-gray-200 rounded p-1 text-sm text-center bg-white text-black"
                                value={spec.yAxis.format.decimals} min="0" max="10"
                                onChange={(e) => updateYAxis({ format: { ...spec.yAxis.format, decimals: parseInt(e.target.value) } })}
                            />
                         </div>
                         <p className="text-[10px] text-gray-400">Type & Decimals</p>
                    </div>

                    <div className="space-y-1">
                        <label className="text-xs font-medium text-gray-500 uppercase">Tick Interval</label>
                        <input type="number" placeholder="Auto" className="w-full border border-gray-200 rounded p-1 text-sm bg-white text-black"
                                value={spec.yAxis.tickInterval ?? ''} 
                                onChange={(e) => updateYAxis({ tickInterval: e.target.value === '' ? null : parseFloat(e.target.value) })} />
                    </div>

                    <div className="pt-2 border-t border-gray-100 space-y-4">
                        <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500 uppercase flex justify-between">
                                Axis Thickness <span>{spec.style.axisThickness}px</span>
                            </label>
                            <input type="range" min="0.5" max="5" step="0.5" className="w-full"
                                value={spec.style.axisThickness} onChange={(e) => updateStyle({ axisThickness: parseFloat(e.target.value) })} />
                        </div>

                        <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500 uppercase flex justify-between">
                                Axis Font Size <span>{spec.style.axisFontSize}px</span>
                            </label>
                            <input type="range" min="8" max="24" step="1" className="w-full"
                                value={spec.style.axisFontSize} onChange={(e) => updateStyle({ axisFontSize: parseFloat(e.target.value) })} />
                        </div>

                         <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500 uppercase flex justify-between">
                                Label Font Size <span>{spec.style.labelFontSize}px</span>
                            </label>
                            <input type="range" min="8" max="32" step="1" className="w-full"
                                value={spec.style.labelFontSize} onChange={(e) => updateStyle({ labelFontSize: parseFloat(e.target.value) })} />
                        </div>
                        
                         <div className="space-y-1">
                            <label className="text-xs font-medium text-gray-500 uppercase flex justify-between">
                                Label Distance <span>{spec.yAxis.labelDistance}px</span>
                            </label>
                            <input type="range" min="0" max="100" step="5" className="w-full"
                                value={spec.yAxis.labelDistance} onChange={(e) => updateYAxis({ labelDistance: parseFloat(e.target.value) })} />
                        </div>
                    </div>
                </div>
            )}
            
        </div>
      </div>
    </div>
  );
};

export default App;