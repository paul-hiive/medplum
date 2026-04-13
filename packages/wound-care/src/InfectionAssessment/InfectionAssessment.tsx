// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useCallback } from 'react';
import { countInfectionSigns } from '../fhir-utils';
import type { InfectionAssessmentData } from '../types';

export interface InfectionAssessmentProps {
  readonly value: InfectionAssessmentData;
  readonly onChange: (data: InfectionAssessmentData) => void;
  readonly disabled?: boolean;
}

interface SignItem {
  readonly key: keyof InfectionAssessmentData;
  readonly label: string;
}

const INFECTION_SIGNS: SignItem[] = [
  { key: 'increasedWarmth', label: 'Increased warmth' },
  { key: 'increasedErythema', label: 'Increased erythema' },
  { key: 'increasedPain', label: 'Increased pain' },
  { key: 'increasedSwelling', label: 'Increased swelling' },
  { key: 'purulentDrainage', label: 'Purulent drainage' },
  { key: 'delayedHealing', label: 'Delayed healing' },
  { key: 'friableGranulation', label: 'Friable granulation tissue' },
  { key: 'foulOdor', label: 'Foul odor' },
  { key: 'fever', label: 'Fever' },
];

/**
 * Infection assessment component with a checklist of signs/symptoms,
 * culture tracking, biofilm assessment, and antibiotic therapy notes.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function InfectionAssessment(props: InfectionAssessmentProps): ReactNode {
  const { value, onChange, disabled } = props;
  const signCount = countInfectionSigns(value);

  const toggleSign = useCallback(
    (key: keyof InfectionAssessmentData) => {
      onChange({ ...value, [key]: !value[key] });
    },
    [value, onChange]
  );

  const getSeverityColor = (): string => {
    if (signCount === 0) {
      return '#4caf50';
    }
    if (signCount <= 2) {
      return '#ff9800';
    }
    return '#f44336';
  };

  const getSeverityLabel = (): string => {
    if (signCount === 0) {
      return 'No infection signs';
    }
    if (signCount <= 2) {
      return 'Low risk — monitor closely';
    }
    if (signCount <= 4) {
      return 'Moderate risk — consider culture';
    }
    return 'High risk — culture recommended, evaluate for antibiotic therapy';
  };

  let riskBackground: string;
  if (signCount === 0) {
    riskBackground = '#e8f5e9';
  } else if (signCount <= 2) {
    riskBackground = '#fff3e0';
  } else {
    riskBackground = '#ffebee';
  }

  return (
    <fieldset
      style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}
      data-testid="infection-assessment"
    >
      <legend style={{ fontSize: '18px', fontWeight: 600 }}>Infection Assessment</legend>

      {/* Signs & Symptoms Checklist */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Signs &amp; Symptoms</label>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {INFECTION_SIGNS.map((sign) => (
            <label
              key={sign.key}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '8px 12px',
                border: (value[sign.key] as boolean)
                  ? '1px solid #f44336'
                  : '1px solid #e0e0e0',
                borderRadius: '4px',
                background: (value[sign.key] as boolean) ? '#ffebee' : '#fff',
                cursor: disabled ? 'default' : 'pointer',
                fontSize: '14px',
              }}
            >
              <input
                type="checkbox"
                checked={value[sign.key] as boolean}
                onChange={() => toggleSign(sign.key)}
                disabled={disabled}
              />
              {sign.label}
            </label>
          ))}
        </div>
      </div>

      {/* Risk Summary */}
      <div
        style={{
          padding: '12px',
          borderRadius: '4px',
          background: riskBackground,
          marginBottom: '20px',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontWeight: 600, color: getSeverityColor() }}>
            {signCount} sign{signCount !== 1 ? 's' : ''} present
          </span>
          <span style={{ fontSize: '13px', color: '#666' }}>{getSeverityLabel()}</span>
        </div>
      </div>

      {/* Culture & Biofilm */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: disabled ? 'default' : 'pointer' }}>
          <input
            type="checkbox"
            checked={value.cultureOrdered}
            onChange={(e) => onChange({ ...value, cultureOrdered: e.target.checked })}
            disabled={disabled}
          />
          Wound culture ordered
        </label>
        <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: disabled ? 'default' : 'pointer' }}>
          <input
            type="checkbox"
            checked={value.biofilmSuspected}
            onChange={(e) => onChange({ ...value, biofilmSuspected: e.target.checked })}
            disabled={disabled}
          />
          Biofilm suspected
        </label>
      </div>

      {value.cultureOrdered && (
        <div style={{ marginBottom: '16px' }}>
          <label htmlFor="culture-date" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Culture Date
          </label>
          <input
            id="culture-date"
            type="date"
            value={value.cultureDate ?? ''}
            onChange={(e) => onChange({ ...value, cultureDate: e.target.value })}
            disabled={disabled}
            style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
        </div>
      )}

      {/* Antibiotic Therapy */}
      <div>
        <label htmlFor="antibiotic" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
          Antibiotic Therapy (current/planned)
        </label>
        <input
          id="antibiotic"
          type="text"
          value={value.antibioticTherapy ?? ''}
          onChange={(e) => onChange({ ...value, antibioticTherapy: e.target.value })}
          disabled={disabled}
          placeholder="Enter antibiotic details..."
          style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
      </div>
    </fieldset>
  );
}
