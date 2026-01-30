import React, { useRef, useEffect, useMemo } from 'react';
import * as d3 from 'd3';
import { FigureSpec } from '../types';
import { getStatsSummary, getErrorValue, mulberry32 } from '../utils/math';

interface SpectraPlotProps {
  spec: FigureSpec;
  id?: string;
}

const SpectraPlot: React.FC<SpectraPlotProps> = ({ spec, id = "spectrapad-plot" }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  
  // Dimensions
  const margin = { top: 40, right: 30, bottom: 60 + spec.yAxis.labelDistance, left: 70 + spec.yAxis.labelDistance };
  const width = spec.style.width - margin.left - margin.right;
  const height = spec.style.height - margin.top - margin.bottom;

  // Process data for plotting
  const processedData = useMemo(() => {
    return spec.data.map((group) => {
      const summaryValue = getStatsSummary(group.values, spec.summary);
      const errorValue = getErrorValue(group.values, spec.error);
      return {
        ...group,
        summaryValue,
        errorTop: summaryValue + errorValue,
        errorBottom: summaryValue - errorValue,
      };
    });
  }, [spec.data, spec.summary, spec.error]);

  useEffect(() => {
    if (!svgRef.current) return;

    const svg = d3.select(svgRef.current);
    svg.selectAll("*").remove(); // Clear previous render

    const g = svg.append("g")
      .attr("transform", `translate(${margin.left},${margin.top})`);

    // X Axis
    const x = d3.scaleBand()
      .range([0, width])
      .domain(processedData.map(d => d.name))
      .padding(spec.style.barGap); // User-defined gap

    const xAxis = g.append("g")
      .attr("transform", `translate(0,${height})`)
      .call(d3.axisBottom(x));
      
    xAxis.selectAll("path, line")
      .attr("stroke", "black")
      .attr("stroke-width", spec.style.axisThickness);

    xAxis.selectAll("text")
      .style("font-size", `${spec.style.axisFontSize}px`)
      .style("font-family", "sans-serif")
      .style("fill", "black");

    // Y Axis logic
    const allValues = spec.data.flatMap(d => d.values);
    const minDataVal = Math.min(0, d3.min(allValues) || 0);
    const maxDataVal = d3.max(allValues) || 0;
    const maxErrorVal = d3.max(processedData, d => d.errorTop) || 0;
    
    // Auto or Manual limits
    const yMin = spec.yAxis.yMin !== null ? spec.yAxis.yMin : minDataVal;
    const yMax = spec.yAxis.yMax !== null ? spec.yAxis.yMax : (Math.max(maxDataVal, maxErrorVal) * 1.1);

    const y = d3.scaleLinear()
      .domain([yMin, yMax])
      .range([height, 0]);

    // Tick Format
    const formatTick = (d: d3.NumberValue) => {
        if (spec.yAxis.format.type === 'scientific') {
            return d3.format(`.${spec.yAxis.format.decimals}e`)(d);
        } else if (spec.yAxis.format.type === 'integer') {
            return d3.format(`d`)(d);
        } else {
            return d3.format(`.${spec.yAxis.format.decimals}f`)(d);
        }
    };

    let axisLeft = d3.axisLeft(y).tickFormat(formatTick);
    
    if (spec.yAxis.tickInterval !== null && spec.yAxis.tickInterval > 0) {
        const ticks = [];
        for (let i = yMin; i <= yMax; i += spec.yAxis.tickInterval) {
            ticks.push(i);
        }
        axisLeft = axisLeft.tickValues(ticks);
    }

    const yAxis = g.append("g").call(axisLeft);

    yAxis.selectAll("path, line")
      .attr("stroke", "black")
      .attr("stroke-width", spec.style.axisThickness);

    yAxis.selectAll("text")
      .style("font-size", `${spec.style.axisFontSize}px`)
      .style("font-family", "sans-serif")
      .style("fill", "black");

    // Y Label
    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("y", margin.left - 50 - spec.yAxis.labelDistance)
        .attr("x", 0 - (margin.top + (height / 2)))
        .attr("dy", "1em")
        .style("text-anchor", "middle")
        .style("font-size", `${spec.style.labelFontSize}px`)
        .style("font-family", "sans-serif")
        .style("font-weight", "600")
        .text(spec.yAxis.yLabel || "Value");

    // Bars
    g.selectAll(".bar")
      .data(processedData)
      .enter()
      .append("rect")
      .attr("class", "bar")
      .attr("x", d => x(d.name)!)
      .attr("y", d => y(d.summaryValue))
      .attr("width", x.bandwidth())
      .attr("height", d => Math.abs(height - y(d.summaryValue))) // Handle negative bars if needed logic extended, but simple here
      .attr("fill", spec.style.barColor)
      .attr("opacity", spec.style.barOpacity);

    // Error Bars
    if (spec.error !== 'none') {
      const errorGroup = g.selectAll(".error-bar")
        .data(processedData)
        .enter()
        .append("g");

      // Vertical line
      errorGroup.append("line")
        .attr("x1", d => x(d.name)! + x.bandwidth() / 2)
        .attr("x2", d => x(d.name)! + x.bandwidth() / 2)
        .attr("y1", d => y(d.errorTop))
        .attr("y2", d => y(d.errorBottom))
        .attr("stroke", "black")
        .attr("stroke-width", spec.style.axisThickness); // Match axis thickness for consistency or make new param

      // Top cap
      errorGroup.append("line")
        .attr("x1", d => x(d.name)! + x.bandwidth() / 2 - (x.bandwidth() * 0.2))
        .attr("x2", d => x(d.name)! + x.bandwidth() / 2 + (x.bandwidth() * 0.2))
        .attr("y1", d => y(d.errorTop))
        .attr("y2", d => y(d.errorTop))
        .attr("stroke", "black")
        .attr("stroke-width", spec.style.axisThickness);
        
      // Bottom cap
      errorGroup.append("line")
        .attr("x1", d => x(d.name)! + x.bandwidth() / 2 - (x.bandwidth() * 0.2))
        .attr("x2", d => x(d.name)! + x.bandwidth() / 2 + (x.bandwidth() * 0.2))
        .attr("y1", d => y(d.errorBottom))
        .attr("y2", d => y(d.errorBottom))
        .attr("stroke", "black")
        .attr("stroke-width", spec.style.axisThickness);
    }

    // Scatter Overlay
    if (spec.style.showScatter) {
      processedData.forEach((group, i) => {
        // Seeded random for deterministic jitter
        const seed = group.name.length + i * 1000;
        const random = mulberry32(seed);

        g.selectAll(`.scatter-${i}`)
          .data(group.values)
          .enter()
          .append("circle")
          .attr("cx", d => {
            const bandwidth = x.bandwidth();
            const jitterWidth = bandwidth * spec.style.jitter;
            const center = x(group.name)! + bandwidth / 2;
            const offset = (random() - 0.5) * jitterWidth;
            return center + offset;
          })
          .attr("cy", d => y(d))
          .attr("r", spec.style.pointSize)
          .attr("fill", spec.style.scatterColor)
          .attr("opacity", spec.style.pointOpacity)
          .attr("stroke", "black")
          .attr("stroke-width", 0.5);
      });
    }

  }, [spec, processedData, width, height, margin]);

  return (
    <div className="flex items-center justify-center bg-white p-4 rounded-lg shadow border border-gray-200 overflow-auto">
      <svg 
        id={id}
        ref={svgRef} 
        width={spec.style.width} 
        height={spec.style.height}
        viewBox={`0 0 ${spec.style.width} ${spec.style.height}`}
        xmlns="http://www.w3.org/2000/svg"
        className="bg-white"
      />
    </div>
  );
};

export default SpectraPlot;