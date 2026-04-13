// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useCallback } from 'react';
import type { PulseAssessment, VascularAssessmentData } from '../types';

export interface VascularAssessmentProps {
  readonly value: VascularAssessmentData;
  readonly onChange: (data: VascularAssessmentData) => void;
  readonly disabled?: boolean;
}

const PULSE_OPTIONS: PulseAssessment[] = ['present', 'diminished', 'absent'];
const TEMP_OPTIONS: ('warm' | 'cool' | 'normal')[] = ['warm', 'cool', 'normal'];

/**
 * Vascular assessment form covering pedal pulses, capillary refill,
 * ABI, toe pressure, Doppler findings, and venous insufficiency.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function VascularAssessment(props: VascularAssessmentProps): ReactNode {
  const { value, onChange, disabled } = props;

  const updateField = useCallback(
    <K extends keyof VascularAssessmentData>(key: K, newValue: VascularAssessmentData[K]) => {
      onChange({ ...value, [key]: newValue });
    },
    [value, onChange]
  );

  return (
    <fieldset
      style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}
      data-testid="vascular-assessment"
    >
      <legend style={{ fontSize: '18px', fontWeight: 600 }}>Vascular Assessment</legend>

      {/* Pedal Pulses */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div>
          <label htmlFor="dp-pulse" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Dorsalis Pedis Pulse
          </label>
          <select
            id="dp-pulse"
            value={value.dorsalisPedis}
            onChange={(e) => updateField('dorsalisPedis', e.target.value as PulseAssessment)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            {PULSE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt.charAt(0).toUpperCase() + opt.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="pt-pulse" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Posterior Tibial Pulse
          </label>
          <select
            id="pt-pulse"
            value={value.posteriorTibial}
            onChange={(e) => updateField('posteriorTibial', e.target.value as PulseAssessment)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            {PULSE_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt.charAt(0).toUpperCase() + opt.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Capillary Refill & Temperature */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div>
          <label htmlFor="cap-refill" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Capillary Refill (seconds)
          </label>
          <input
            id="cap-refill"
            type="number"
            step="0.5"
            min="0"
            value={value.capillaryRefillSeconds}
            onChange={(e) => updateField('capillaryRefillSeconds', parseFloat(e.target.value) || 0)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
        </div>

        <div>
          <label htmlFor="skin-temp" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Skin Temperature
          </label>
          <select
            id="skin-temp"
            value={value.skinTemperature}
            onChange={(e) => updateField('skinTemperature', e.target.value as 'warm' | 'cool' | 'normal')}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            {TEMP_OPTIONS.map((opt) => (
              <option key={opt} value={opt}>
                {opt.charAt(0).toUpperCase() + opt.slice(1)}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* ABI */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
        <div>
          <label htmlFor="abi" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Ankle-Brachial Index (ABI)
          </label>
          <input
            id="abi"
            type="number"
            step="0.01"
            min="0"
            max="2"
            value={value.ankleBrachialIndex ?? ''}
            onChange={(e) => updateField('ankleBrachialIndex', parseFloat(e.target.value) || undefined)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
          {value.ankleBrachialIndex !== undefined && (() => {
            let abiColor = '#ed6c02';
            if (value.ankleBrachialIndex >= 0.9 && value.ankleBrachialIndex <= 1.3) {
              abiColor = '#2e7d32';
            } else if (value.ankleBrachialIndex < 0.5) {
              abiColor = '#d32f2f';
            }

            let abiLabel: string;
            if (value.ankleBrachialIndex >= 0.9 && value.ankleBrachialIndex <= 1.3) {
              abiLabel = 'Normal (0.9-1.3)';
            } else if (value.ankleBrachialIndex < 0.5) {
              abiLabel = 'Severe PAD';
            } else if (value.ankleBrachialIndex < 0.9) {
              abiLabel = 'Abnormal — possible PAD';
            } else {
              abiLabel = 'Elevated — possible calcification';
            }

            return (
              <div
                style={{
                  marginTop: '4px',
                  fontSize: '12px',
                  color: abiColor,
                }}
              >
                {abiLabel}
              </div>
            );
          })()}
        </div>

        <div>
          <label htmlFor="abi-date" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            ABI Date
          </label>
          <input
            id="abi-date"
            type="date"
            value={value.abiDate ?? ''}
            onChange={(e) => updateField('abiDate', e.target.value)}
            disabled={disabled}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          />
        </div>
      </div>

      {/* Doppler */}
      <div style={{ marginBottom: '16px' }}>
        <label htmlFor="doppler" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
          Doppler Assessment Findings
        </label>
        <textarea
          id="doppler"
          rows={3}
          value={value.dopplerFindings ?? ''}
          onChange={(e) => updateField('dopplerFindings', e.target.value)}
          disabled={disabled}
          style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        />
      </div>

      {/* Compression Tolerance */}
      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: disabled ? 'default' : 'pointer' }}>
        <input
          type="checkbox"
          checked={value.compressionTolerance}
          onChange={(e) => updateField('compressionTolerance', e.target.checked)}
          disabled={disabled}
        />
        Compression therapy tolerated
      </label>
    </fieldset>
  );
}
