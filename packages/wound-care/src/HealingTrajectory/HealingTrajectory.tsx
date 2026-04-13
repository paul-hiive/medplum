// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import type { HealingDataPoint } from '../types';

export interface HealingTrajectoryProps {
  /** Healing trajectory data points ordered by date. */
  readonly data: HealingDataPoint[];
  /** Chart height in pixels. */
  readonly height?: number;
}

/**
 * Visual healing trajectory chart showing wound surface area
 * and percent reduction over time. Renders as an SVG chart.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function HealingTrajectory(props: HealingTrajectoryProps): ReactNode {
  const { data, height = 200 } = props;

  if (data.length === 0) {
    return (
      <div
        style={{ padding: '20px', textAlign: 'center', color: '#666' }}
        data-testid="healing-trajectory"
      >
        No measurement data available
      </div>
    );
  }

  const width = 600;
  const padding = { top: 20, right: 60, bottom: 40, left: 60 };
  const chartWidth = width - padding.left - padding.right;
  const chartHeight = height - padding.top - padding.bottom;

  const maxArea = Math.max(...data.map((d) => d.surfaceAreaCm2)) * 1.1;
  const minDate = new Date(data[0].date).getTime();
  const maxDate = new Date(data[data.length - 1].date).getTime();
  const dateRange = maxDate - minDate || 1;

  const scaleX = (date: string): number => {
    return padding.left + ((new Date(date).getTime() - minDate) / dateRange) * chartWidth;
  };

  const scaleY = (area: number): number => {
    return padding.top + (1 - area / maxArea) * chartHeight;
  };

  // Build path
  const pathPoints = data.map((d) => `${scaleX(d.date)},${scaleY(d.surfaceAreaCm2)}`);
  const linePath = `M ${pathPoints.join(' L ')}`;

  // Fill path (area under curve)
  const areaPath = `${linePath} L ${scaleX(data[data.length - 1].date)},${padding.top + chartHeight} L ${scaleX(data[0].date)},${padding.top + chartHeight} Z`;

  // Y-axis ticks
  const yTicks = 5;
  const yTickValues = Array.from({ length: yTicks + 1 }, (_, i) => (maxArea / yTicks) * i);

  return (
    <div
      style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}
      data-testid="healing-trajectory"
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
        <h3 style={{ margin: 0, fontSize: '16px' }}>Healing Trajectory</h3>
        {data.length >= 2 && (
          <span
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: data[data.length - 1].percentReduction > 0 ? '#2e7d32' : '#d32f2f',
            }}
          >
            {data[data.length - 1].percentReduction > 0 ? '↓' : '↑'}
            {Math.abs(data[data.length - 1].percentReduction).toFixed(1)}% from initial
          </span>
        )}
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: 'auto' }}>
        {/* Grid lines */}
        {yTickValues.map((val) => (
          <g key={val}>
            <line
              x1={padding.left}
              y1={scaleY(val)}
              x2={width - padding.right}
              y2={scaleY(val)}
              stroke="#e0e0e0"
              strokeDasharray="4,4"
            />
            <text
              x={padding.left - 8}
              y={scaleY(val) + 4}
              textAnchor="end"
              fontSize="11"
              fill="#666"
            >
              {val.toFixed(1)}
            </text>
          </g>
        ))}

        {/* Area fill */}
        <path d={areaPath} fill="#e3f2fd" opacity="0.5" />

        {/* Line */}
        <path d={linePath} fill="none" stroke="#1976d2" strokeWidth="2" />

        {/* Data points */}
        {data.map((d, i) => (
          <g key={i}>
            <circle cx={scaleX(d.date)} cy={scaleY(d.surfaceAreaCm2)} r="4" fill="#1976d2" />
            {/* Date label for first and last */}
            {(i === 0 || i === data.length - 1) && (
              <text
                x={scaleX(d.date)}
                y={padding.top + chartHeight + 20}
                textAnchor="middle"
                fontSize="11"
                fill="#666"
              >
                {new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
              </text>
            )}
          </g>
        ))}

        {/* Axis labels */}
        <text x={padding.left - 40} y={height / 2} textAnchor="middle" fontSize="12" fill="#666" transform={`rotate(-90, ${padding.left - 40}, ${height / 2})`}>
          cm²
        </text>
      </svg>

      {/* Data table below chart */}
      <div style={{ marginTop: '12px', fontSize: '13px', overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ borderBottom: '1px solid #e0e0e0' }}>
              <th style={{ padding: '4px 8px', textAlign: 'left' }}>Date</th>
              <th style={{ padding: '4px 8px', textAlign: 'right' }}>Area (cm²)</th>
              <th style={{ padding: '4px 8px', textAlign: 'right' }}>Reduction</th>
            </tr>
          </thead>
          <tbody>
            {data.map((d, i) => {
              let reductionColor: string;
              let reductionArrow: string;
              if (d.percentReduction > 0) {
                reductionColor = '#2e7d32';
                reductionArrow = '↓';
              } else if (d.percentReduction < 0) {
                reductionColor = '#d32f2f';
                reductionArrow = '↑';
              } else {
                reductionColor = '#666';
                reductionArrow = '';
              }

              return (
              <tr key={i} style={{ borderBottom: '1px solid #f5f5f5' }}>
                <td style={{ padding: '4px 8px' }}>{new Date(d.date).toLocaleDateString()}</td>
                <td style={{ padding: '4px 8px', textAlign: 'right' }}>{d.surfaceAreaCm2.toFixed(1)}</td>
                <td
                  style={{
                    padding: '4px 8px',
                    textAlign: 'right',
                    color: reductionColor,
                    fontWeight: 600,
                  }}
                >
                  {reductionArrow}
                  {Math.abs(d.percentReduction).toFixed(1)}%
                </td>
              </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
