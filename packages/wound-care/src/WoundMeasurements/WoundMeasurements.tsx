// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { CSSProperties, ReactNode } from 'react';
import type { WoundMeasurement } from '../types';
import { calculatePercentReduction, calculateSurfaceArea } from '../fhir-utils';

export interface WoundMeasurementsProps {
  /** Measurement history, newest first. */
  readonly measurements: WoundMeasurement[];
}

const cellStyle: CSSProperties = {
  padding: '8px 12px',
  borderBottom: '1px solid #e0e0e0',
  fontSize: '13px',
};

const headerCellStyle: CSSProperties = {
  ...cellStyle,
  fontWeight: 600,
  backgroundColor: '#f5f5f5',
  position: 'sticky' as const,
  top: 0,
};

function formatDate(d: string): string {
  return new Date(d).toLocaleDateString();
}

/**
 * Displays wound measurement history as a table with computed metrics
 * (surface area, percent reduction from baseline).
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function WoundMeasurements(props: WoundMeasurementsProps): ReactNode {
  const { measurements } = props;

  if (measurements.length === 0) {
    return (
      <div style={{ padding: '24px', textAlign: 'center', color: '#666' }}>
        No measurements recorded yet.
      </div>
    );
  }

  // Sort by date ascending
  const sorted = [...measurements].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  const baseline = sorted[0];

  return (
    <div data-testid="wound-measurements">
      <div style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={headerCellStyle}>Date</th>
              <th style={headerCellStyle}>Length (cm)</th>
              <th style={headerCellStyle}>Width (cm)</th>
              <th style={headerCellStyle}>Depth (cm)</th>
              <th style={headerCellStyle}>Area (cm²)</th>
              <th style={headerCellStyle}>% Reduction</th>
              <th style={headerCellStyle}>Tunneling</th>
              <th style={headerCellStyle}>Undermining</th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((m, idx) => {
              const area = calculateSurfaceArea(m.lengthCm, m.widthCm);
              const baselineArea = calculateSurfaceArea(baseline.lengthCm, baseline.widthCm);
              const reduction = idx === 0 ? 0 : calculatePercentReduction(baselineArea, area);

              let reductionColor: string;
              if (reduction > 0) {
                reductionColor = '#4caf50';
              } else if (reduction < 0) {
                reductionColor = '#f44336';
              } else {
                reductionColor = '#666';
              }

              return (
                <tr key={m.date} style={{ backgroundColor: idx % 2 === 0 ? '#fff' : '#fafafa' }}>
                  <td style={cellStyle}>{formatDate(m.date)}</td>
                  <td style={cellStyle}>{m.lengthCm.toFixed(1)}</td>
                  <td style={cellStyle}>{m.widthCm.toFixed(1)}</td>
                  <td style={cellStyle}>{m.depthCm !== undefined ? m.depthCm.toFixed(1) : '—'}</td>
                  <td style={cellStyle}>{area.toFixed(1)}</td>
                  <td style={{ ...cellStyle, color: reductionColor }}>
                    {idx === 0 ? 'Baseline' : `${reduction > 0 ? '+' : ''}${reduction.toFixed(1)}%`}
                  </td>
                  <td style={cellStyle}>
                    {m.tunneling && m.tunneling.length > 0
                      ? m.tunneling
                          .map((t) => `${t.lengthCm.toFixed(1)}cm @ ${t.clockPosition}:00`)
                          .join('; ')
                      : '—'}
                  </td>
                  <td style={cellStyle}>
                    {m.undermining && m.undermining.length > 0
                      ? m.undermining
                          .map((u) => `${u.depthCm.toFixed(1)}cm (${u.fromClock}:00–${u.toClock}:00)`)
                          .join('; ')
                      : '—'}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Summary stats */}
      {measurements.length >= 2 && (
        <div
          style={{
            display: 'flex',
            gap: '16px',
            padding: '12px',
            marginTop: '12px',
            backgroundColor: '#f5f5f5',
            borderRadius: '6px',
            flexWrap: 'wrap',
          }}
        >
          <Stat
            label="Initial Area"
            value={`${calculateSurfaceArea(baseline.lengthCm, baseline.widthCm).toFixed(1)} cm²`}
          />
          <Stat
            label="Current Area"
            value={`${calculateSurfaceArea(sorted[sorted.length - 1].lengthCm, sorted[sorted.length - 1].widthCm).toFixed(1)} cm²`}
          />
          <Stat
            label="Total Reduction"
            value={`${calculatePercentReduction(
              calculateSurfaceArea(baseline.lengthCm, baseline.widthCm),
              calculateSurfaceArea(sorted[sorted.length - 1].lengthCm, sorted[sorted.length - 1].widthCm)
            ).toFixed(1)}%`}
          />
          <Stat label="Measurements" value={String(measurements.length)} />
          <Stat
            label="Duration"
            value={`${Math.round((new Date(sorted[sorted.length - 1].date).getTime() - new Date(sorted[0].date).getTime()) / (1000 * 60 * 60 * 24))} days`}
          />
        </div>
      )}
    </div>
  );
}

function Stat(props: { readonly label: string; readonly value: string }): ReactNode {
  return (
    <div style={{ flex: '1 1 100px' }}>
      <div style={{ fontSize: '11px', color: '#666', textTransform: 'uppercase' }}>{props.label}</div>
      <div style={{ fontSize: '16px', fontWeight: 600, marginTop: '2px' }}>{props.value}</div>
    </div>
  );
}
