// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import {
  BODY_SITES,
  EXUDATE_AMOUNT_LABELS,
  EXUDATE_TYPE_LABELS,
  HEALING_STATUS_DISPLAY,
  LATERALITY_LABELS,
  WOUND_BED_COLORS,
  WOUND_BED_LABELS,
  WOUND_CLASSIFICATION_LABELS,
} from '../constants';
import { countInfectionSigns } from '../fhir-utils';
import type { WoundAssessment, WoundSummary, HealingDataPoint } from '../types';
import { HealingTrajectory } from '../HealingTrajectory/HealingTrajectory';

export interface WoundDetailProps {
  /** Full wound assessment to display. */
  readonly assessment?: WoundAssessment;
  /** Wound summary for lighter-weight display (used from dashboard). */
  readonly wound?: WoundSummary;
  /** Healing trajectory data (measurements over time). */
  readonly trajectory?: HealingDataPoint[];
  /** @deprecated Use trajectory instead. */
  readonly healingData?: HealingDataPoint[];
  /** Called when "Edit" is clicked. */
  readonly onEdit?: () => void;
  /** Called when "Back" is clicked. */
  readonly onBack?: () => void;
}

function getBodySiteDisplay(code: string): string {
  const site = BODY_SITES.find((s) => s.code === code);
  return site?.display ?? code;
}

/**
 * Detailed view of a single wound showing all assessment data,
 * measurements, wound bed composition, and healing trajectory.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function WoundDetail(props: WoundDetailProps): ReactNode {
  const { assessment, wound, trajectory, healingData, onEdit, onBack } = props;
  const effectiveTrajectory = trajectory ?? healingData;

  // Summary-only mode (from dashboard WoundSummary)
  if (!assessment && wound) {
    const statusDisplay = HEALING_STATUS_DISPLAY[wound.healingStatus];
    return (
      <div data-testid="wound-detail">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <div>
            {onBack && (
              <button type="button" onClick={onBack} style={{ background: 'none', border: 'none', color: '#1976d2', cursor: 'pointer', fontSize: '14px', marginBottom: '4px' }}>
                ← Back to Wound List
              </button>
            )}
            <h2 style={{ margin: 0 }}>
              {WOUND_CLASSIFICATION_LABELS[wound.classification]} — {wound.location}
            </h2>
            <div style={{ color: '#666', fontSize: '14px', marginTop: '4px' }}>
              Wound ID: {wound.id} {wound.onset && `• Onset: ${new Date(wound.onset).toLocaleDateString()}`}
            </div>
          </div>
          <span style={{ padding: '6px 12px', borderRadius: '16px', fontSize: '13px', fontWeight: 600, color: '#fff', background: statusDisplay?.color ?? '#666' }}>
            {statusDisplay?.label ?? wound.healingStatus}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
          <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#666' }}>Length</div>
            <div style={{ fontSize: '20px', fontWeight: 600 }}>{wound.currentLength.toFixed(1)} cm</div>
          </div>
          <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#666' }}>Width</div>
            <div style={{ fontSize: '20px', fontWeight: 600 }}>{wound.currentWidth.toFixed(1)} cm</div>
          </div>
          <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', textAlign: 'center' }}>
            <div style={{ fontSize: '12px', color: '#666' }}>Area</div>
            <div style={{ fontSize: '20px', fontWeight: 600 }}>{wound.currentArea.toFixed(1)} cm²</div>
          </div>
        </div>
        {wound.percentReduction !== 0 && (
          <div style={{ marginTop: '12px', fontSize: '14px', color: wound.percentReduction > 0 ? '#4caf50' : '#f44336' }}>
            {wound.percentReduction > 0 ? '+' : ''}{wound.percentReduction.toFixed(1)}% size reduction from baseline
          </div>
        )}
        {effectiveTrajectory && effectiveTrajectory.length > 1 && (
          <div style={{ marginTop: '20px' }}>
            <HealingTrajectory data={effectiveTrajectory} />
          </div>
        )}
      </div>
    );
  }

  // Full assessment mode
  if (!assessment) {
    return <div data-testid="wound-detail" style={{ padding: '24px', textAlign: 'center', color: '#666' }}>No wound data available.</div>;
  }

  const statusDisplay = HEALING_STATUS_DISPLAY[assessment.healingStatus];
  const infectionSignCount = countInfectionSigns(assessment.infection);
  const bedKeys = ['granulation', 'epithelial', 'slough', 'eschar', 'boneOrTendon'] as const;

  let infectionBackground: string;
  let infectionTextColor: string;
  if (infectionSignCount === 0) {
    infectionBackground = '#e8f5e9';
    infectionTextColor = '#2e7d32';
  } else if (infectionSignCount <= 2) {
    infectionBackground = '#fff3e0';
    infectionTextColor = '#e65100';
  } else {
    infectionBackground = '#ffebee';
    infectionTextColor = '#c62828';
  }

  return (
    <div data-testid="wound-detail">
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
        }}
      >
        <div>
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              style={{
                background: 'none',
                border: 'none',
                color: '#1976d2',
                cursor: 'pointer',
                fontSize: '14px',
                marginBottom: '4px',
              }}
            >
              ← Back to Wound List
            </button>
          )}
          <h2 style={{ margin: 0 }}>
            {WOUND_CLASSIFICATION_LABELS[assessment.classification]} —{' '}
            {LATERALITY_LABELS[assessment.laterality]} {getBodySiteDisplay(assessment.bodysite)}
          </h2>
          <div style={{ color: '#666', fontSize: '14px', marginTop: '4px' }}>
            Wound ID: {assessment.woundId} • Assessed: {new Date(assessment.date).toLocaleDateString()}
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <span
            style={{
              padding: '6px 12px',
              borderRadius: '16px',
              fontSize: '13px',
              fontWeight: 600,
              color: '#fff',
              background: statusDisplay?.color ?? '#666',
            }}
          >
            {statusDisplay?.label ?? assessment.healingStatus}
          </span>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              style={{
                padding: '8px 16px',
                border: '1px solid #1976d2',
                borderRadius: '4px',
                background: '#fff',
                color: '#1976d2',
                cursor: 'pointer',
              }}
            >
              Edit Assessment
            </button>
          )}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
        {/* Measurements */}
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '16px' }}>Measurements</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div>
              <div style={{ fontSize: '12px', color: '#666' }}>Length</div>
              <div style={{ fontSize: '20px', fontWeight: 600 }}>{assessment.measurement.lengthCm} cm</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#666' }}>Width</div>
              <div style={{ fontSize: '20px', fontWeight: 600 }}>{assessment.measurement.widthCm} cm</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#666' }}>Depth</div>
              <div style={{ fontSize: '20px', fontWeight: 600 }}>{assessment.measurement.depthCm} cm</div>
            </div>
            <div>
              <div style={{ fontSize: '12px', color: '#666' }}>Surface Area</div>
              <div style={{ fontSize: '20px', fontWeight: 600 }}>
                {assessment.measurement.surfaceAreaCm2} cm²
              </div>
            </div>
          </div>
        </div>

        {/* Wound Bed Composition */}
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '16px' }}>Wound Bed Composition</h3>
          {/* Composition bar */}
          <div
            style={{
              display: 'flex',
              height: '24px',
              borderRadius: '4px',
              overflow: 'hidden',
              marginBottom: '12px',
              border: '1px solid #e0e0e0',
            }}
          >
            {bedKeys.map((key) =>
              assessment.bedComposition[key] > 0 ? (
                <div
                  key={key}
                  style={{
                    width: `${assessment.bedComposition[key]}%`,
                    background: WOUND_BED_COLORS[key],
                  }}
                 title={`${WOUND_BED_LABELS[key]}: ${assessment.bedComposition[key]}%`}
                />
              ) : null
            )}
          </div>
          {bedKeys.map((key) =>
            assessment.bedComposition[key] > 0 ? (
              <div
                key={key}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '13px',
                  padding: '2px 0',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span
                    style={{
                      width: '10px',
                      height: '10px',
                      borderRadius: '2px',
                      background: WOUND_BED_COLORS[key],
                      display: 'inline-block',
                    }}
                  />
                  {WOUND_BED_LABELS[key]}
                </span>
                <span style={{ fontWeight: 600 }}>{assessment.bedComposition[key]}%</span>
              </div>
            ) : null
          )}
        </div>

        {/* Exudate & Characteristics */}
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '16px' }}>Characteristics</h3>
          <dl style={{ margin: 0, fontSize: '14px' }}>
            <dt style={{ fontWeight: 500, color: '#666', marginBottom: '2px' }}>Exudate</dt>
            <dd style={{ margin: '0 0 12px 0' }}>
              {EXUDATE_AMOUNT_LABELS[assessment.exudateAmount]} — {EXUDATE_TYPE_LABELS[assessment.exudateType]}
            </dd>
            <dt style={{ fontWeight: 500, color: '#666', marginBottom: '2px' }}>Wound Edges</dt>
            <dd style={{ margin: '0 0 12px 0' }}>
              {assessment.woundEdges.length > 0
                ? assessment.woundEdges.map((e) => e.replace(/-/g, ' ')).join(', ')
                : 'Not specified'}
            </dd>
            <dt style={{ fontWeight: 500, color: '#666', marginBottom: '2px' }}>Odor</dt>
            <dd style={{ margin: '0 0 12px 0' }}>
              {assessment.odor.charAt(0).toUpperCase() + assessment.odor.slice(1)}
            </dd>
            <dt style={{ fontWeight: 500, color: '#666', marginBottom: '2px' }}>Pain</dt>
            <dd style={{ margin: '0 0 12px 0' }}>
              {assessment.pain.score}/10
              {assessment.pain.character.length > 0 && ` (${assessment.pain.character.join(', ')})`}
              {' — '}
              {assessment.pain.timing}
            </dd>
          </dl>
        </div>

        {/* Infection Status */}
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px' }}>
          <h3 style={{ margin: '0 0 12px 0', fontSize: '16px' }}>Infection Status</h3>
          <div
            style={{
              padding: '8px 12px',
              borderRadius: '4px',
              background: infectionBackground,
              marginBottom: '12px',
              fontWeight: 600,
              fontSize: '14px',
              color: infectionTextColor,
            }}
          >
            {infectionSignCount} infection sign{infectionSignCount !== 1 ? 's' : ''} present
          </div>
          {assessment.infection.cultureOrdered && (
            <div style={{ fontSize: '13px', marginBottom: '4px' }}>
              Culture ordered{assessment.infection.cultureDate ? ` on ${assessment.infection.cultureDate}` : ''}
            </div>
          )}
          {assessment.infection.biofilmSuspected && (
            <div style={{ fontSize: '13px', marginBottom: '4px', color: '#e65100' }}>Biofilm suspected</div>
          )}
          {assessment.infection.antibioticTherapy && (
            <div style={{ fontSize: '13px' }}>Antibiotic: {assessment.infection.antibioticTherapy}</div>
          )}
        </div>
      </div>

      {/* Healing Trajectory */}
      {effectiveTrajectory && effectiveTrajectory.length > 1 && (
        <div style={{ marginTop: '20px' }}>
          <HealingTrajectory data={effectiveTrajectory} />
        </div>
      )}

      {/* Notes */}
      {assessment.notes && (
        <div
          style={{
            marginTop: '20px',
            border: '1px solid #e0e0e0',
            borderRadius: '8px',
            padding: '16px',
          }}
        >
          <h3 style={{ margin: '0 0 8px 0', fontSize: '16px' }}>Notes</h3>
          <p style={{ margin: 0, fontSize: '14px', whiteSpace: 'pre-wrap' }}>{assessment.notes}</p>
        </div>
      )}
    </div>
  );
}
