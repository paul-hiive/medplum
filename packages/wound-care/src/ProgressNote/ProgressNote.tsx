// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import { HEALING_STATUS_DISPLAY } from '../constants';
import type { HealingStatus, VisitType, WoundProgressNote } from '../types';

export interface ProgressNoteProps {
  /** Pre-populated note data for editing. */
  readonly existingNote?: Partial<WoundProgressNote>;
  /** Patient ID for the note. */
  readonly patientId?: string;
  /** Clinician ID and name. */
  readonly clinicianId?: string;
  readonly clinicianName?: string;
  /** Called when the note is saved. */
  readonly onSave?: (note: WoundProgressNote) => void;
  /** Called when the form is submitted. Alias for onSave. */
  readonly onSubmit?: (note: WoundProgressNote) => void;
  /** Called when cancelled. */
  readonly onCancel?: () => void;
}

interface SubjectiveState {
  chiefComplaint: string;
  painLevelChange: string;
  drainageChange: string;
  functionalLimitations: string;
  dressingChanges: boolean;
  medicationCompliance: boolean;
  nutritionalRecommendations: boolean;
  offloadingCompliance: boolean;
  compressionCompliance: boolean;
  newConcerns: string;
}

interface AssessmentState {
  healingStatus: HealingStatus;
  surfaceAreaReduction: string;
  healingFactors: string;
  diagnoses: string;
  riskForDelayedHealing: 'low' | 'moderate' | 'high';
  riskForInfection: 'low' | 'moderate' | 'high';
  riskForRecurrence: 'low' | 'moderate' | 'high';
}

const VISIT_TYPES: { value: VisitType; label: string }[] = [
  { value: 'initial-evaluation', label: 'Initial Evaluation' },
  { value: 'follow-up', label: 'Follow-up' },
  { value: 're-evaluation', label: 'Re-evaluation' },
  { value: 'discharge', label: 'Discharge' },
];

const RISK_LEVELS: { value: 'low' | 'moderate' | 'high'; label: string; color: string }[] = [
  { value: 'low', label: 'Low', color: '#4caf50' },
  { value: 'moderate', label: 'Moderate', color: '#ff9800' },
  { value: 'high', label: 'High', color: '#f44336' },
];

/**
 * SOAP-format clinical progress note for wound care visits.
 * Captures Subjective, Objective, Assessment, and Plan sections.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function ProgressNote(props: ProgressNoteProps): ReactNode {
  const { patientId = '', clinicianId = '', clinicianName = '', onSave, onSubmit, onCancel } = props;
  const saveCallback = onSave ?? onSubmit;
  const [visitType, setVisitType] = useState<VisitType>('follow-up');
  const [activeSection, setActiveSection] = useState<'S' | 'O' | 'A' | 'P'>('S');

  const [subjective, setSubjective] = useState<SubjectiveState>({
    chiefComplaint: '',
    painLevelChange: '',
    drainageChange: '',
    functionalLimitations: '',
    dressingChanges: true,
    medicationCompliance: true,
    nutritionalRecommendations: true,
    offloadingCompliance: true,
    compressionCompliance: true,
    newConcerns: '',
  });

  const [assessment, setAssessment] = useState<AssessmentState>({
    healingStatus: 'healing-appropriately',
    surfaceAreaReduction: '',
    healingFactors: '',
    diagnoses: '',
    riskForDelayedHealing: 'low',
    riskForInfection: 'low',
    riskForRecurrence: 'low',
  });

  const [planNotes, setPlanNotes] = useState('');

  const updateSubjective = useCallback(<K extends keyof SubjectiveState>(key: K, value: SubjectiveState[K]) => {
    setSubjective((prev) => ({ ...prev, [key]: value }));
  }, []);

  const updateAssessment = useCallback(<K extends keyof AssessmentState>(key: K, value: AssessmentState[K]) => {
    setAssessment((prev) => ({ ...prev, [key]: value }));
  }, []);

  const soapSections: { key: 'S' | 'O' | 'A' | 'P'; label: string; fullLabel: string }[] = [
    { key: 'S', label: 'S', fullLabel: 'Subjective' },
    { key: 'O', label: 'O', fullLabel: 'Objective' },
    { key: 'A', label: 'A', fullLabel: 'Assessment' },
    { key: 'P', label: 'P', fullLabel: 'Plan' },
  ];

  const handleSave = useCallback(() => {
    const note: WoundProgressNote = {
      encounterId: crypto.randomUUID(),
      patientId,
      date: new Date().toISOString(),
      clinicianId,
      clinicianName,
      visitType,
      subjective: {
        chiefComplaint: subjective.chiefComplaint,
        painLevelChange: subjective.painLevelChange,
        drainageChange: subjective.drainageChange,
        functionalLimitations: subjective.functionalLimitations,
        adherence: {
          dressingChanges: subjective.dressingChanges,
          medicationCompliance: subjective.medicationCompliance,
          nutritionalRecommendations: subjective.nutritionalRecommendations,
          offloadingCompliance: subjective.offloadingCompliance,
          compressionCompliance: subjective.compressionCompliance,
        },
        newConcerns: subjective.newConcerns,
      },
      objective: {
        assessments: [],
        vitals: {
          bloodPressureSystolic: 0,
          bloodPressureDiastolic: 0,
          heartRate: 0,
          temperature: 0,
          respiratoryRate: 0,
          oxygenSaturation: 0,
        },
      },
      assessment: {
        healingStatus: assessment.healingStatus,
        surfaceAreaReduction: parseFloat(assessment.surfaceAreaReduction) || 0,
        healingFactors: assessment.healingFactors.split(',').map((s) => s.trim()).filter(Boolean),
        diagnoses: assessment.diagnoses.split(',').map((s) => s.trim()).filter(Boolean),
        riskForDelayedHealing: assessment.riskForDelayedHealing,
        riskForInfection: assessment.riskForInfection,
        riskForRecurrence: assessment.riskForRecurrence,
      },
      plan: {
        woundId: '',
        patientId,
        date: new Date().toISOString(),
        cleansingMethod: '',
        cleansingSolution: '',
        primaryDressing: '',
        primaryDressingSize: '',
        dressingChangeFrequency: '',
        shortTermGoals: [],
        longTermGoals: [],
        nextVisitDate: '',
        nextVisitGoals: [],
      },
    };
    saveCallback?.(note);
  }, [patientId, clinicianId, clinicianName, visitType, subjective, assessment, saveCallback]);

  return (
    <div data-testid="progress-note">
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px',
          padding: '16px',
          background: '#f5f5f5',
          borderRadius: '8px',
        }}
      >
        <div>
          <h2 style={{ margin: '0 0 4px 0', fontSize: '20px' }}>Clinical Progress Note</h2>
          <div style={{ fontSize: '14px', color: '#666' }}>
            {clinicianName} • {new Date().toLocaleDateString()}
          </div>
        </div>
        <div>
          <label htmlFor="visit-type" style={{ marginRight: '8px', fontWeight: 500 }}>
            Visit Type:
          </label>
          <select
            id="visit-type"
            value={visitType}
            onChange={(e) => setVisitType(e.target.value as VisitType)}
            style={{ padding: '6px 12px', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            {VISIT_TYPES.map((vt) => (
              <option key={vt.value} value={vt.value}>
                {vt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* SOAP Tabs */}
      <div style={{ display: 'flex', gap: '4px', marginBottom: '20px' }}>
        {soapSections.map((section) => (
          <button
            key={section.key}
            type="button"
            onClick={() => setActiveSection(section.key)}
            style={{
              padding: '10px 20px',
              border: activeSection === section.key ? '2px solid #1976d2' : '1px solid #ccc',
              borderRadius: '4px',
              background: activeSection === section.key ? '#e3f2fd' : '#fff',
              cursor: 'pointer',
              fontWeight: activeSection === section.key ? 700 : 400,
              fontSize: '14px',
            }}
          >
            <strong>{section.label}</strong> — {section.fullLabel}
          </button>
        ))}
      </div>

      {/* Subjective Section */}
      {activeSection === 'S' && (
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', color: '#1976d2' }}>Subjective</h3>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="chief-complaint" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Chief Complaint
            </label>
            <textarea
              id="chief-complaint"
              rows={3}
              value={subjective.chiefComplaint}
              onChange={(e) => updateSubjective('chiefComplaint', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              placeholder="Patient's primary wound-related complaint..."
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label htmlFor="pain-change" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Pain Level Changes
              </label>
              <input
                id="pain-change"
                type="text"
                value={subjective.painLevelChange}
                onChange={(e) => updateSubjective('painLevelChange', e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                placeholder="e.g., Improved from 7 to 4"
              />
            </div>
            <div>
              <label htmlFor="drainage-change" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Drainage Changes
              </label>
              <input
                id="drainage-change"
                type="text"
                value={subjective.drainageChange}
                onChange={(e) => updateSubjective('drainageChange', e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
                placeholder="e.g., Decreased amount"
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Treatment Adherence</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
              {[
                { key: 'dressingChanges' as const, label: 'Dressing changes' },
                { key: 'medicationCompliance' as const, label: 'Medication compliance' },
                { key: 'nutritionalRecommendations' as const, label: 'Nutritional recommendations' },
                { key: 'offloadingCompliance' as const, label: 'Off-loading compliance' },
                { key: 'compressionCompliance' as const, label: 'Compression therapy' },
              ].map((item) => (
                <label key={item.key} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={subjective[item.key]}
                    onChange={(e) => updateSubjective(item.key, e.target.checked)}
                  />
                  {item.label}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="new-concerns" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              New Concerns or Barriers
            </label>
            <textarea
              id="new-concerns"
              rows={2}
              value={subjective.newConcerns}
              onChange={(e) => updateSubjective('newConcerns', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>
        </div>
      )}

      {/* Objective Section */}
      {activeSection === 'O' && (
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', color: '#1976d2' }}>Objective</h3>
          <p style={{ color: '#666', fontSize: '14px' }}>
            Wound re-assessment measurements and vital signs are captured in the Wound Assessment and Vitals forms.
            Link wound assessments to this note after completing them.
          </p>
          <div
            style={{
              padding: '16px',
              background: '#fff3e0',
              borderRadius: '4px',
              fontSize: '14px',
            }}
          >
            Complete wound re-assessment to populate objective data including measurements, wound bed changes,
            photography, and comparison to previous visit.
          </div>
        </div>
      )}

      {/* Assessment Section */}
      {activeSection === 'A' && (
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', color: '#1976d2' }}>Assessment</h3>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label htmlFor="healing-status" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Healing Status
              </label>
              <select
                id="healing-status"
                value={assessment.healingStatus}
                onChange={(e) => updateAssessment('healingStatus', e.target.value as HealingStatus)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              >
                {Object.entries(HEALING_STATUS_DISPLAY).map(([value, display]) => (
                  <option key={value} value={value}>
                    {display.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="area-reduction" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Surface Area Reduction (%)
              </label>
              <input
                id="area-reduction"
                type="number"
                step="0.1"
                value={assessment.surfaceAreaReduction}
                onChange={(e) => updateAssessment('surfaceAreaReduction', e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              />
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="healing-factors" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Factors Affecting Healing (comma-separated)
            </label>
            <input
              id="healing-factors"
              type="text"
              value={assessment.healingFactors}
              onChange={(e) => updateAssessment('healingFactors', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              placeholder="e.g., Infection, Perfusion issues, Non-adherence"
            />
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="diagnoses" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              ICD-10 Diagnoses (comma-separated)
            </label>
            <input
              id="diagnoses"
              type="text"
              value={assessment.diagnoses}
              onChange={(e) => updateAssessment('diagnoses', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              placeholder="e.g., L89.153, E11.621"
            />
          </div>

          {/* Risk Stratification */}
          <div>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: 500 }}>Risk Stratification</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px' }}>
              {[
                { key: 'riskForDelayedHealing' as const, label: 'Delayed Healing' },
                { key: 'riskForInfection' as const, label: 'Infection' },
                { key: 'riskForRecurrence' as const, label: 'Recurrence' },
              ].map((risk) => (
                <div key={risk.key}>
                  <label
                    htmlFor={risk.key}
                    style={{ display: 'block', marginBottom: '4px', fontSize: '13px', color: '#666' }}
                  >
                    {risk.label}
                  </label>
                  <div style={{ display: 'flex', gap: '4px' }}>
                    {RISK_LEVELS.map((level) => (
                      <button
                        key={level.value}
                        type="button"
                        onClick={() => updateAssessment(risk.key, level.value)}
                        style={{
                          flex: 1,
                          padding: '6px',
                          border:
                            assessment[risk.key] === level.value
                              ? `2px solid ${level.color}`
                              : '1px solid #ccc',
                          borderRadius: '4px',
                          background: assessment[risk.key] === level.value ? level.color : '#fff',
                          color: assessment[risk.key] === level.value ? '#fff' : '#333',
                          cursor: 'pointer',
                          fontSize: '12px',
                          fontWeight: assessment[risk.key] === level.value ? 600 : 400,
                        }}
                      >
                        {level.label}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Plan Section */}
      {activeSection === 'P' && (
        <div style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <h3 style={{ margin: '0 0 16px 0', color: '#1976d2' }}>Plan</h3>
          <p style={{ color: '#666', fontSize: '14px', marginBottom: '16px' }}>
            Treatment plan details are managed via the Treatment Plan form. Add additional plan notes below.
          </p>
          <div>
            <label htmlFor="plan-notes" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Plan Notes
            </label>
            <textarea
              id="plan-notes"
              rows={6}
              value={planNotes}
              onChange={(e) => setPlanNotes(e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              placeholder="Document treatment interventions, orders, referrals, patient education, and follow-up plan..."
            />
          </div>
        </div>
      )}

      {/* Actions */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '20px' }}>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            style={{
              padding: '10px 20px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              background: '#fff',
              cursor: 'pointer',
            }}
          >
            Cancel
          </button>
        )}
        <button
          type="button"
          onClick={handleSave}
          style={{
            padding: '10px 20px',
            border: 'none',
            borderRadius: '4px',
            background: '#2e7d32',
            color: '#fff',
            cursor: 'pointer',
            fontWeight: 600,
          }}
        >
          Sign &amp; Save Note
        </button>
      </div>
    </div>
  );
}
