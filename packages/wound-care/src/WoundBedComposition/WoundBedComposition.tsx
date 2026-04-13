// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useCallback } from 'react';
import { WOUND_BED_COLORS, WOUND_BED_LABELS } from '../constants';
import { validateBedComposition } from '../fhir-utils';
import type { WoundBedComposition } from '../types';

export interface WoundBedCompositionInputProps {
  readonly value: WoundBedComposition;
  readonly onChange: (composition: WoundBedComposition) => void;
  readonly disabled?: boolean;
}

type CompositionKey = keyof WoundBedComposition;

const TISSUE_TYPES: CompositionKey[] = ['granulation', 'epithelial', 'slough', 'eschar', 'boneOrTendon'];

/**
 * Input component for wound bed tissue composition percentages.
 * Displays slider inputs for each tissue type with color coding.
 * Validates that the total sums to 100%.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function WoundBedCompositionInput(props: WoundBedCompositionInputProps): ReactNode {
  const { value, onChange, disabled } = props;
  const total = value.granulation + value.epithelial + value.slough + value.eschar + value.boneOrTendon;
  const isValid = validateBedComposition(value);

  const handleChange = useCallback(
    (key: CompositionKey, newValue: number) => {
      onChange({ ...value, [key]: newValue });
    },
    [value, onChange]
  );

  return (
    <div data-testid="wound-bed-composition">
      {/* Visual bar showing composition */}
      <div
        style={{
          display: 'flex',
          height: '32px',
          borderRadius: '4px',
          overflow: 'hidden',
          marginBottom: '16px',
          border: '1px solid #e0e0e0',
        }}
      >
        {TISSUE_TYPES.map((key) =>
          value[key] > 0 ? (
            <div
              key={key}
              style={{
                width: `${value[key]}%`,
                background: WOUND_BED_COLORS[key],
                transition: 'width 0.3s',
              }}
              title={`${WOUND_BED_LABELS[key]}: ${value[key]}%`}
            />
          ) : null
        )}
      </div>

      {/* Sliders */}
      {TISSUE_TYPES.map((key) => (
        <div key={key} style={{ marginBottom: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
            <label
              htmlFor={`bed-${key}`}
              style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', fontWeight: 500 }}
            >
              <span
                style={{
                  width: '12px',
                  height: '12px',
                  borderRadius: '2px',
                  background: WOUND_BED_COLORS[key],
                  display: 'inline-block',
                  border: key === 'eschar' ? 'none' : '1px solid #ccc',
                }}
              />
              {WOUND_BED_LABELS[key]}
            </label>
            <span style={{ fontSize: '14px', fontWeight: 600 }}>{value[key]}%</span>
          </div>
          <input
            id={`bed-${key}`}
            type="range"
            min="0"
            max="100"
            value={value[key]}
            onChange={(e) => handleChange(key, parseInt(e.target.value, 10))}
            disabled={disabled}
            style={{ width: '100%' }}
          />
        </div>
      ))}

      {/* Total indicator */}
      <div
        style={{
          padding: '8px 12px',
          borderRadius: '4px',
          background: isValid ? '#e8f5e9' : '#ffebee',
          color: isValid ? '#2e7d32' : '#c62828',
          fontWeight: 600,
          fontSize: '14px',
          textAlign: 'center',
        }}
      >
        Total: {total}% {isValid ? '✓' : `(must equal 100%)`}
      </div>
    </div>
  );
}
