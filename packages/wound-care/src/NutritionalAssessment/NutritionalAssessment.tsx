// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useCallback } from 'react';
import type { NutritionalAssessmentData } from '../types';

export interface NutritionalAssessmentProps {
  readonly value: NutritionalAssessmentData;
  readonly onChange: (data: NutritionalAssessmentData) => void;
  readonly disabled?: boolean;
}

/**
 * Nutritional assessment form for wound healing factors.
 * Captures albumin, pre-albumin, weight changes, dietary intake,
 * and dietitian consultation status.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function NutritionalAssessment(props: NutritionalAssessmentProps): ReactNode {
  const { value, onChange, disabled } = props;

  const updateField = useCallback(
    <K extends keyof NutritionalAssessmentData>(key: K, newValue: NutritionalAssessmentData[K]) => {
      onChange({ ...value, [key]: newValue });
    },
    [value, onChange]
  );

  let albuminColor = '';
  let albuminLabel = '';
  if (value.albumin !== undefined) {
    if (value.albumin >= 3.5) {
      albuminColor = '#2e7d32';
      albuminLabel = 'Normal (≥3.5)';
    } else if (value.albumin >= 2.5) {
      albuminColor = '#ed6c02';
      albuminLabel = 'Low';
    } else {
      albuminColor = '#d32f2f';
      albuminLabel = 'Critically low';
    }
  }

  let prealbuminColor = '';
  let prealbuminLabel = '';
  if (value.prealbumin !== undefined) {
    if (value.prealbumin >= 16) {
      prealbuminColor = '#2e7d32';
      prealbuminLabel = 'Normal (≥16)';
    } else if (value.prealbumin >= 10) {
      prealbuminColor = '#ed6c02';
      prealbuminLabel = 'Mild depletion';
    } else {
      prealbuminColor = '#d32f2f';
      prealbuminLabel = 'Severe depletion';
    }
  }

  return (
    <fieldset
      style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}
      data-testid="nutritional-assessment"
    >
      <legend style={{ fontSize: '18px', fontWeight: 600 }}>Nutritional Assessment</legend>

      {/* Weight Changes */}
      <div style={{ marginBottom: '16px' }}>
        <label htmlFor="weight-change" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
          Recent Weight Changes
        </label>
        <select
          id="weight-change"
          value={value.recentWeightChange}
          onChange={(e) => updateField('recentWeightChange', e.target.value as 'gain' | 'loss' | 'stable')}
          disabled={disabled}
          style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        >
          <option value="stable">Stable</option>
          <option value="loss">Weight Loss</option>
          <option value="gain">Weight Gain</option>
        </select>
      </div>

      {/* Albumin & Pre-albumin */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div>
          <label htmlFor="albumin" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Albumin (g/dL)
          </label>
          <input
            id="albumin"
            type="number"
            step="0.1"
            min="0"
            value={value.albumin ?? ''}
            onChange={(e) => updateField('albumin', parseFloat(e.target.value) || undefined)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
          {value.albumin !== undefined && (
            <div
              style={{
                marginTop: '4px',
                fontSize: '12px',
                color: albuminColor,
              }}
            >
              {albuminLabel}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="albumin-date" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Albumin Date
          </label>
          <input
            id="albumin-date"
            type="date"
            value={value.albuminDate ?? ''}
            onChange={(e) => updateField('albuminDate', e.target.value)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div>
          <label htmlFor="prealbumin" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Pre-albumin (mg/dL)
          </label>
          <input
            id="prealbumin"
            type="number"
            step="0.1"
            min="0"
            value={value.prealbumin ?? ''}
            onChange={(e) => updateField('prealbumin', parseFloat(e.target.value) || undefined)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
          {value.prealbumin !== undefined && (
            <div
              style={{
                marginTop: '4px',
                fontSize: '12px',
                color: prealbuminColor,
              }}
            >
              {prealbuminLabel}
            </div>
          )}
        </div>

        <div>
          <label htmlFor="prealbumin-date" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Pre-albumin Date
          </label>
          <input
            id="prealbumin-date"
            type="date"
            value={value.prealbuminDate ?? ''}
            onChange={(e) => updateField('prealbuminDate', e.target.value)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
        </div>
      </div>

      {/* Dietary Intake & Dietitian */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: disabled ? 'default' : 'pointer' }}>
          <input
            type="checkbox"
            checked={value.dietaryIntakeAdequate}
            onChange={(e) => updateField('dietaryIntakeAdequate', e.target.checked)}
            disabled={disabled}
          />
          Dietary intake adequate
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: disabled ? 'default' : 'pointer' }}>
          <input
            type="checkbox"
            checked={value.dietitianConsultOrdered}
            onChange={(e) => updateField('dietitianConsultOrdered', e.target.checked)}
            disabled={disabled}
          />
          Dietitian consultation ordered
        </label>
      </div>
    </fieldset>
  );
}
