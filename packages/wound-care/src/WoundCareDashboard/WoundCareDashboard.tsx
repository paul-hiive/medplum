// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useState, useCallback } from 'react';
import type { WoundSummary, WoundAssessment, WoundAlert, WoundMeasurement, HealingDataPoint, WoundTreatmentPlan, WoundProgressNote } from '../types';
import { WoundList } from '../WoundList/WoundList';
import { WoundDetail } from '../WoundDetail/WoundDetail';
import { WoundAssessmentForm } from '../WoundAssessmentForm/WoundAssessmentForm';
import { HealingTrajectory } from '../HealingTrajectory/HealingTrajectory';
import { ProgressNote } from '../ProgressNote/ProgressNote';
import { TreatmentPlan } from '../TreatmentPlan/TreatmentPlan';
import { WoundMeasurements } from '../WoundMeasurements/WoundMeasurements';
import { BodyMap } from '../BodyMap/BodyMap';

type DashboardView =
  | 'list'
  | 'detail'
  | 'new-assessment'
  | 'progress-note'
  | 'treatment-plan'
  | 'measurements'
  | 'body-map';

export interface WoundCareDashboardProps {
  /** Patient display name. */
  readonly patientName?: string;
  /** Patient ID (FHIR reference). */
  readonly patientId?: string;
  /** List of wound summaries. */
  readonly wounds: WoundSummary[];
  /** Active wound alerts. */
  readonly alerts?: WoundAlert[];
  /** Called when a new wound assessment is submitted. */
  readonly onSubmitAssessment?: (assessment: WoundAssessment) => void;
  /** Called when a progress note is submitted. */
  readonly onSubmitProgressNote?: (note: WoundProgressNote) => void;
  /** Called when a treatment plan is submitted. */
  readonly onSubmitTreatmentPlan?: (plan: WoundTreatmentPlan) => void;
  /** Measurement history for the selected wound (passed in by consumer). */
  readonly selectedWoundMeasurements?: WoundMeasurement[];
  /** Healing trajectory data for the selected wound. */
  readonly selectedWoundTrajectory?: HealingDataPoint[];
}

const tabStyle = (active: boolean): React.CSSProperties => ({
  padding: '8px 16px',
  border: 'none',
  borderBottom: active ? '2px solid #1976d2' : '2px solid transparent',
  background: 'none',
  color: active ? '#1976d2' : '#666',
  fontWeight: active ? 600 : 400,
  cursor: 'pointer',
  fontSize: '14px',
});

const alertColors: Record<string, string> = {
  critical: '#f44336',
  warning: '#ff9800',
  info: '#2196f3',
};

/**
 * Main wound care dashboard providing navigation across all wound care views:
 * wound list, body map, wound detail, assessments, progress notes, treatment plans,
 * and measurement history with healing trajectory.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function WoundCareDashboard(props: WoundCareDashboardProps): ReactNode {
  const {
    patientName,
    patientId,
    wounds,
    alerts = [],
    onSubmitAssessment,
    onSubmitProgressNote,
    onSubmitTreatmentPlan,
    selectedWoundMeasurements = [],
    selectedWoundTrajectory = [],
  } = props;

  const [view, setView] = useState<DashboardView>('list');
  const [selectedWoundId, setSelectedWoundId] = useState<string | undefined>();

  const selectedWound = wounds.find((w) => w.id === selectedWoundId);

  const handleWoundSelect = useCallback((id: string) => {
    setSelectedWoundId(id);
    setView('detail');
  }, []);

  const handleBack = useCallback(() => {
    setView('list');
    setSelectedWoundId(undefined);
  }, []);

  const woundLocations = wounds.map((w) => w.locationCode).filter(Boolean) as string[];

  return (
    <div data-testid="wound-care-dashboard" style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, sans-serif" }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '16px 24px',
          borderBottom: '1px solid #e0e0e0',
          backgroundColor: '#fff',
        }}
      >
        <div>
          <h1 style={{ margin: 0, fontSize: '20px', fontWeight: 600 }}>Wound Care Dashboard</h1>
          {patientName && <div style={{ fontSize: '14px', color: '#666', marginTop: '4px' }}>{patientName}</div>}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
          <button
            type="button"
            onClick={() => setView('new-assessment')}
            style={{
              padding: '8px 16px',
              backgroundColor: '#1976d2',
              color: '#fff',
              border: 'none',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: 500,
              fontSize: '13px',
            }}
          >
            + New Assessment
          </button>
        </div>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div style={{ padding: '8px 24px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {alerts.map((alert, i) => (
            <div
              key={`alert-${i}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 12px',
                borderRadius: '4px',
                backgroundColor: `${alertColors[alert.severity] ?? '#999'}15`,
                border: `1px solid ${alertColors[alert.severity] ?? '#999'}40`,
                fontSize: '13px',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  backgroundColor: alertColors[alert.severity] ?? '#999',
                  flexShrink: 0,
                }}
              />
              <span style={{ color: '#333' }}>{alert.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Summary Cards */}
      <div style={{ padding: '16px 24px', display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
        <SummaryCard label="Active Wounds" value={String(wounds.filter((w) => w.healingStatus !== 'healed').length)} />
        <SummaryCard label="Total Wounds" value={String(wounds.length)} />
        <SummaryCard
          label="Healing"
          value={String(wounds.filter((w) => w.healingStatus === 'healing-appropriately').length)}
          color="#4caf50"
        />
        <SummaryCard
          label="Stalled"
          value={String(wounds.filter((w) => w.healingStatus === 'stalled').length)}
          color="#ff9800"
        />
        <SummaryCard
          label="Deteriorating"
          value={String(wounds.filter((w) => w.healingStatus === 'deteriorating').length)}
          color="#f44336"
        />
        <SummaryCard label="Active Alerts" value={String(alerts.length)} color={alerts.length > 0 ? '#f44336' : undefined} />
      </div>

      {/* Navigation Tabs (when a wound is selected) */}
      {selectedWound && view !== 'list' && view !== 'new-assessment' && (
        <div style={{ borderBottom: '1px solid #e0e0e0', padding: '0 24px', display: 'flex', gap: '4px' }}>
          <button type="button" style={tabStyle(false)} onClick={handleBack}>
            ← All Wounds
          </button>
          <button type="button" style={tabStyle(view === 'detail')} onClick={() => setView('detail')}>
            Overview
          </button>
          <button type="button" style={tabStyle(view === 'measurements')} onClick={() => setView('measurements')}>
            Measurements
          </button>
          <button type="button" style={tabStyle(view === 'progress-note')} onClick={() => setView('progress-note')}>
            Progress Note
          </button>
          <button type="button" style={tabStyle(view === 'treatment-plan')} onClick={() => setView('treatment-plan')}>
            Treatment Plan
          </button>
        </div>
      )}

      {/* View Tabs (top-level) */}
      {!selectedWound && view !== 'new-assessment' && (
        <div style={{ borderBottom: '1px solid #e0e0e0', padding: '0 24px', display: 'flex', gap: '4px' }}>
          <button type="button" style={tabStyle(view === 'list')} onClick={() => setView('list')}>
            Wound List
          </button>
          <button type="button" style={tabStyle(view === 'body-map')} onClick={() => setView('body-map')}>
            Body Map
          </button>
        </div>
      )}

      {/* Content */}
      <div style={{ padding: '24px' }}>
        {view === 'list' && (
          <WoundList wounds={wounds} onSelectWound={handleWoundSelect} />
        )}

        {view === 'body-map' && (
          <BodyMap woundLocations={woundLocations} onSelectSite={(code) => {
            const wound = wounds.find((w) => w.locationCode === code);
            if (wound) {
              handleWoundSelect(wound.id);
            }
          }} />
        )}

        {view === 'detail' && selectedWound && (
          <WoundDetail wound={selectedWound} trajectory={selectedWoundTrajectory} />
        )}

        {view === 'measurements' && (
          <div>
            <WoundMeasurements measurements={selectedWoundMeasurements} />
            {selectedWoundTrajectory.length > 0 && (
              <div style={{ marginTop: '24px' }}>
                <h3 style={{ fontSize: '16px', fontWeight: 600, marginBottom: '12px' }}>Healing Trajectory</h3>
                <HealingTrajectory data={selectedWoundTrajectory} />
              </div>
            )}
          </div>
        )}

        {view === 'new-assessment' && (
          <div>
            <button
              type="button"
              onClick={handleBack}
              style={{
                background: 'none',
                border: 'none',
                color: '#1976d2',
                cursor: 'pointer',
                padding: '0 0 16px 0',
                fontSize: '14px',
              }}
            >
              ← Back to Wound List
            </button>
            <WoundAssessmentForm
              patientId={patientId}
              onSubmit={(assessment) => {
                onSubmitAssessment?.(assessment);
                handleBack();
              }}
            />
          </div>
        )}

        {view === 'progress-note' && selectedWound && (
          <ProgressNote
            onSubmit={(note) => {
              onSubmitProgressNote?.(note);
              setView('detail');
            }}
          />
        )}

        {view === 'treatment-plan' && selectedWound && (
          <TreatmentPlan
            onSubmit={(plan) => {
              onSubmitTreatmentPlan?.(plan);
              setView('detail');
            }}
          />
        )}
      </div>
    </div>
  );
}

function SummaryCard(props: { readonly label: string; readonly value: string; readonly color?: string }): ReactNode {
  return (
    <div
      style={{
        flex: '1 1 120px',
        padding: '16px',
        backgroundColor: '#fff',
        border: '1px solid #e0e0e0',
        borderRadius: '8px',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: '24px', fontWeight: 700, color: props.color ?? '#333' }}>{props.value}</div>
      <div style={{ fontSize: '12px', color: '#666', marginTop: '4px' }}>{props.label}</div>
    </div>
  );
}
