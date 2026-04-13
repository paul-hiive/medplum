// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { KeyboardEvent, ReactNode } from 'react';
import { HEALING_STATUS_DISPLAY, WOUND_CLASSIFICATION_LABELS } from '../constants';
import type { WoundSummary } from '../types';

export interface WoundListProps {
  /** List of wound summaries to display. */
  readonly wounds: WoundSummary[];
  /** Called when a wound row is clicked. */
  readonly onSelectWound?: (woundId: string) => void;
  /** Called when "New Assessment" is clicked. */
  readonly onNewAssessment?: () => void;
}

/**
 * Displays a list/table of patient wounds with classification, location,
 * healing status, measurements, and percent reduction.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function WoundList(props: WoundListProps): ReactNode {
  const { wounds, onSelectWound, onNewAssessment } = props;

  return (
    <div data-testid="wound-list">
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '16px',
        }}
      >
        <h2 style={{ margin: 0, fontSize: '20px' }}>Active Wounds ({wounds.length})</h2>
        {onNewAssessment && (
          <button
            type="button"
            onClick={onNewAssessment}
            style={{
              padding: '8px 16px',
              border: 'none',
              borderRadius: '4px',
              background: '#1976d2',
              color: '#fff',
              cursor: 'pointer',
              fontWeight: 500,
            }}
          >
            + New Assessment
          </button>
        )}
      </div>

      {wounds.length === 0 ? (
        <div
          style={{
            padding: '40px',
            textAlign: 'center',
            color: '#666',
            background: '#f5f5f5',
            borderRadius: '8px',
          }}
        >
          No wounds documented. Click &quot;New Assessment&quot; to begin.
        </div>
      ) : (
        <table
          style={{
            width: '100%',
            borderCollapse: 'collapse',
            fontSize: '14px',
          }}
        >
          <thead>
            <tr style={{ borderBottom: '2px solid #e0e0e0', textAlign: 'left' }}>
              <th style={{ padding: '12px 8px' }}>Classification</th>
              <th style={{ padding: '12px 8px' }}>Location</th>
              <th style={{ padding: '12px 8px' }}>Onset</th>
              <th style={{ padding: '12px 8px' }}>Size (cm²)</th>
              <th style={{ padding: '12px 8px' }}>Reduction</th>
              <th style={{ padding: '12px 8px' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {wounds.map((wound) => {
              const statusDisplay = HEALING_STATUS_DISPLAY[wound.healingStatus];
              return (
                <tr
                  key={wound.id}
                  onClick={() => onSelectWound?.(wound.id)}
                  style={{
                    borderBottom: '1px solid #e0e0e0',
                    cursor: onSelectWound ? 'pointer' : 'default',
                  }}
                  role={onSelectWound ? 'button' : undefined}
                  tabIndex={onSelectWound ? 0 : undefined}
                  onKeyDown={(e: KeyboardEvent) => {
                    if (onSelectWound && (e.key === 'Enter' || e.key === ' ')) {
                      e.preventDefault();
                      onSelectWound(wound.id);
                    }
                  }}
                >
                  <td style={{ padding: '12px 8px', fontWeight: 500 }}>
                    {WOUND_CLASSIFICATION_LABELS[wound.classification] ?? wound.classification}
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    {wound.location}
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    {wound.onset ? new Date(wound.onset).toLocaleDateString() : '—'}
                  </td>
                  <td style={{ padding: '12px 8px' }}>{wound.currentArea.toFixed(1)}</td>
                  <td style={{ padding: '12px 8px' }}>
                    {(() => {
                      let reductionColor = '#666';
                      if (wound.percentReduction > 0) {
                        reductionColor = '#2e7d32';
                      } else if (wound.percentReduction < 0) {
                        reductionColor = '#d32f2f';
                      }
                      let arrow = '';
                      if (wound.percentReduction > 0) {
                        arrow = '↓';
                      } else if (wound.percentReduction < 0) {
                        arrow = '↑';
                      }
                      return (
                        <span
                          style={{
                            color: reductionColor,
                            fontWeight: 600,
                          }}
                        >
                          {arrow}
                          {Math.abs(wound.percentReduction).toFixed(1)}%
                        </span>
                      );
                    })()}
                  </td>
                  <td style={{ padding: '12px 8px' }}>
                    <span
                      style={{
                        display: 'inline-block',
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        fontWeight: 600,
                        color: '#fff',
                        background: statusDisplay?.color ?? '#666',
                      }}
                    >
                      {statusDisplay?.label ?? wound.healingStatus}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}
