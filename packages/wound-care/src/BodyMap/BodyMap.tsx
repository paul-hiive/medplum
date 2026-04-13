// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { BODY_SITES } from '../constants';

export interface BodyMapProps {
  /** Currently selected body site code. */
  readonly selectedSite?: string;
  /** Called when a body region is clicked. */
  readonly onSelectSite?: (siteCode: string) => void;
  /** Wound locations to mark on the body map (site codes). */
  readonly woundLocations?: string[];
}

interface RegionArea {
  readonly label: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly sites: string[];
}

/**
 * Regions of the body map, each containing relevant SNOMED body site codes.
 * Uses a simplified grid layout since SVG body outlines are out of scope.
 */
const REGIONS: RegionArea[] = [
  { label: 'Head & Neck', x: 100, y: 10, width: 80, height: 50, sites: ['302548004', '89545001', '45048000', '421235005'] },
  { label: 'Chest', x: 80, y: 70, width: 50, height: 50, sites: ['51185008'] },
  { label: 'Abdomen', x: 80, y: 120, width: 50, height: 50, sites: ['818983003'] },
  { label: 'Back', x: 150, y: 70, width: 50, height: 50, sites: ['77568009'] },
  { label: 'Sacrum', x: 150, y: 120, width: 50, height: 40, sites: ['76552005', '122494005'] },
  { label: 'Buttock', x: 150, y: 160, width: 50, height: 30, sites: ['46862004'] },
  { label: 'L Shoulder', x: 30, y: 70, width: 45, height: 30, sites: ['16982005'] },
  { label: 'R Shoulder', x: 205, y: 70, width: 45, height: 30, sites: ['16982005'] },
  { label: 'L Arm', x: 15, y: 100, width: 40, height: 60, sites: ['40983000', '76248009', '14975008'] },
  { label: 'R Arm', x: 225, y: 100, width: 40, height: 60, sites: ['40983000', '76248009', '14975008'] },
  { label: 'L Hand', x: 5, y: 165, width: 35, height: 30, sites: ['8205005', '85562004', '7569003'] },
  { label: 'R Hand', x: 240, y: 165, width: 35, height: 30, sites: ['8205005', '85562004', '7569003'] },
  { label: 'L Hip', x: 60, y: 195, width: 50, height: 30, sites: ['24136001', '362804005'] },
  { label: 'R Hip', x: 170, y: 195, width: 50, height: 30, sites: ['24136001', '362804005'] },
  { label: 'L Thigh', x: 60, y: 225, width: 50, height: 50, sites: ['68367000'] },
  { label: 'R Thigh', x: 170, y: 225, width: 50, height: 50, sites: ['68367000'] },
  { label: 'L Knee', x: 65, y: 280, width: 40, height: 25, sites: ['72696002'] },
  { label: 'R Knee', x: 175, y: 280, width: 40, height: 25, sites: ['72696002'] },
  { label: 'L Lower Leg', x: 65, y: 310, width: 40, height: 50, sites: ['30021000', '76784001', '113226009'] },
  { label: 'R Lower Leg', x: 175, y: 310, width: 40, height: 50, sites: ['30021000', '76784001', '113226009'] },
  { label: 'L Foot', x: 55, y: 365, width: 50, height: 30, sites: ['344001', '56459004', '302547009', '29707007', '67169006', '396730001', '81745001'] },
  { label: 'R Foot', x: 175, y: 365, width: 50, height: 30, sites: ['344001', '56459004', '302547009', '29707007', '67169006', '396730001', '81745001'] },
];

/**
 * Interactive anatomical body map for selecting wound locations.
 * Displays a simplified body outline with clickable regions.
 * Marks existing wound locations with indicators.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function BodyMap(props: BodyMapProps): ReactNode {
  const { selectedSite, onSelectSite, woundLocations = [] } = props;

  const isRegionSelected = (region: RegionArea): boolean => {
    return selectedSite !== undefined && region.sites.includes(selectedSite);
  };

  const hasWound = (region: RegionArea): boolean => {
    return woundLocations.some((loc) => region.sites.includes(loc));
  };

  return (
    <div data-testid="body-map" style={{ display: 'flex', gap: '20px' }}>
      {/* SVG Body Map */}
      <svg viewBox="0 0 280 400" style={{ width: '280px', height: '400px', flexShrink: 0 }}>
        {/* Body outline */}
        <ellipse cx="140" cy="30" rx="25" ry="20" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="100" y="60" width="80" height="130" rx="10" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="40" y="70" width="55" height="25" rx="8" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="185" y="70" width="55" height="25" rx="8" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="25" y="95" width="30" height="70" rx="6" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="225" y="95" width="30" height="70" rx="6" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="70" y="190" width="55" height="100" rx="8" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="155" y="190" width="55" height="100" rx="8" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="70" y="295" width="45" height="70" rx="6" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <rect x="165" y="295" width="45" height="70" rx="6" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <ellipse cx="85" cy="380" rx="22" ry="10" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />
        <ellipse cx="195" cy="380" rx="22" ry="10" fill="#f5f5f5" stroke="#ccc" strokeWidth="1" />

        {/* Clickable regions */}
        {REGIONS.map((region) => {
          const selected = isRegionSelected(region);
          const wounded = hasWound(region);
          let fillColor: string;
          let strokeColor: string;
          if (selected) {
            fillColor = 'rgba(25, 118, 210, 0.3)';
            strokeColor = '#1976d2';
          } else if (wounded) {
            fillColor = 'rgba(244, 67, 54, 0.2)';
            strokeColor = '#f44336';
          } else {
            fillColor = 'transparent';
            strokeColor = 'transparent';
          }
          return (
            <g key={region.label}>
              <rect
                x={region.x}
                y={region.y}
                width={region.width}
                height={region.height}
                rx="4"
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={selected ? 2 : 1}
                style={{ cursor: onSelectSite ? 'pointer' : 'default' }}
                onClick={() => {
                  if (onSelectSite && region.sites.length > 0) {
                    onSelectSite(region.sites[0]);
                  }
                }}
              />
              {wounded && !selected && (
                <circle
                  cx={region.x + region.width / 2}
                  cy={region.y + region.height / 2}
                  r="6"
                  fill="#f44336"
                  stroke="#fff"
                  strokeWidth="2"
                />
              )}
            </g>
          );
        })}
      </svg>

      {/* Site List */}
      <div style={{ flex: 1, maxHeight: '400px', overflowY: 'auto' }}>
        <h4 style={{ margin: '0 0 8px 0', fontSize: '14px' }}>Body Sites</h4>
        {Object.entries(
          BODY_SITES.reduce<Record<string, typeof BODY_SITES>>((acc, site) => {
            if (!acc[site.region]) {
              acc[site.region] = [];
            }
            acc[site.region].push(site);
            return acc;
          }, {})
        ).map(([region, sites]) => (
          <div key={region} style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '12px', fontWeight: 600, color: '#666', marginBottom: '4px' }}>{region}</div>
            {sites.map((site) => {
              let siteBackground: string;
              if (selectedSite === site.code) {
                siteBackground = '#e3f2fd';
              } else if (woundLocations.includes(site.code)) {
                siteBackground = '#ffebee';
              } else {
                siteBackground = 'transparent';
              }

              return (
              <button
                key={site.code}
                type="button"
                onClick={() => onSelectSite?.(site.code)}
                style={{
                  display: 'block',
                  width: '100%',
                  textAlign: 'left',
                  padding: '4px 8px',
                  margin: '2px 0',
                  border: selectedSite === site.code ? '1px solid #1976d2' : '1px solid transparent',
                  borderRadius: '4px',
                  background: siteBackground,
                  cursor: onSelectSite ? 'pointer' : 'default',
                  fontSize: '13px',
                }}
              >
                {woundLocations.includes(site.code) && '● '}
                {site.display}
              </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
