// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useCallback } from 'react';
import type { PainAssessmentData, PainCharacter, PainTiming } from '../types';

export interface PainAssessmentProps {
  readonly value: PainAssessmentData;
  readonly onChange: (data: PainAssessmentData) => void;
  readonly disabled?: boolean;
}

const PAIN_CHARACTERS: PainCharacter[] = ['sharp', 'dull', 'burning', 'throbbing'];

function getPainColor(score: number): string {
  if (score === 0) {
    return '#4caf50';
  }
  if (score <= 3) {
    return '#8bc34a';
  }
  if (score <= 5) {
    return '#ffc107';
  }
  if (score <= 7) {
    return '#ff9800';
  }
  return '#f44336';
}

function getPainLabel(score: number): string {
  if (score === 0) {
    return 'No Pain';
  }
  if (score <= 3) {
    return 'Mild';
  }
  if (score <= 5) {
    return 'Moderate';
  }
  if (score <= 7) {
    return 'Severe';
  }
  return 'Very Severe';
}

/**
 * Pain assessment component with 0-10 numeric rating scale,
 * character selection, timing, and dressing change pain toggle.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function PainAssessment(props: PainAssessmentProps): ReactNode {
  const { value, onChange, disabled } = props;

  const handleScoreChange = useCallback(
    (score: number) => {
      onChange({ ...value, score });
    },
    [value, onChange]
  );

  const toggleCharacter = useCallback(
    (char: PainCharacter) => {
      const newChars = value.character.includes(char)
        ? value.character.filter((c) => c !== char)
        : [...value.character, char];
      onChange({ ...value, character: newChars });
    },
    [value, onChange]
  );

  return (
    <fieldset
      style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}
      data-testid="pain-assessment"
    >
      <legend style={{ fontSize: '18px', fontWeight: 600 }}>Pain Assessment</legend>

      {/* Pain Scale 0-10 */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>
          Pain Score (0-10)
        </label>
        <div style={{ display: 'flex', gap: '4px', marginBottom: '8px' }}>
          {Array.from({ length: 11 }, (_, i) => (
            <button
              key={i}
              type="button"
              disabled={disabled}
              onClick={() => handleScoreChange(i)}
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '4px',
                border: value.score === i ? '2px solid #333' : '1px solid #ccc',
                background: value.score === i ? getPainColor(i) : '#fff',
                color: value.score === i ? '#fff' : '#333',
                cursor: disabled ? 'default' : 'pointer',
                fontWeight: value.score === i ? 700 : 400,
                fontSize: '14px',
              }}
            >
              {i}
            </button>
          ))}
        </div>
        <div
          style={{
            fontSize: '16px',
            fontWeight: 600,
            color: getPainColor(value.score),
          }}
        >
          {value.score}/10 — {getPainLabel(value.score)}
        </div>
      </div>

      {/* Pain Character */}
      <div style={{ marginBottom: '16px' }}>
        <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Pain Character</label>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {PAIN_CHARACTERS.map((char) => (
            <label
              key={char}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                padding: '6px 12px',
                border: value.character.includes(char) ? '2px solid #1976d2' : '1px solid #ccc',
                borderRadius: '20px',
                background: value.character.includes(char) ? '#e3f2fd' : '#fff',
                cursor: disabled ? 'default' : 'pointer',
                fontSize: '14px',
              }}
            >
              <input
                type="checkbox"
                checked={value.character.includes(char)}
                onChange={() => toggleCharacter(char)}
                disabled={disabled}
                style={{ display: 'none' }}
              />
              {char.charAt(0).toUpperCase() + char.slice(1)}
            </label>
          ))}
        </div>
      </div>

      {/* Pain Timing */}
      <div style={{ marginBottom: '16px' }}>
        <label htmlFor="pain-timing" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
          Timing
        </label>
        <select
          id="pain-timing"
          value={value.timing}
          onChange={(e) => onChange({ ...value, timing: e.target.value as PainTiming })}
          disabled={disabled}
          style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
        >
          <option value="constant">Constant</option>
          <option value="intermittent">Intermittent</option>
        </select>
      </div>

      {/* Pain with dressing changes */}
      <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: disabled ? 'default' : 'pointer' }}>
        <input
          type="checkbox"
          checked={value.withDressingChanges}
          onChange={(e) => onChange({ ...value, withDressingChanges: e.target.checked })}
          disabled={disabled}
        />
        Pain with dressing changes
      </label>
    </fieldset>
  );
}
