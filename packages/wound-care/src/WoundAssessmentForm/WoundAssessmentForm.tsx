// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import {
  BODY_SITES,
  EXUDATE_AMOUNT_LABELS,
  EXUDATE_TYPE_LABELS,
  LATERALITY_LABELS,
  WOUND_CLASSIFICATION_LABELS,
} from '../constants';
import { calculateSurfaceArea } from '../fhir-utils';
import type {
  ExudateAmount,
  ExudateType,
  Laterality,
  WoundAssessment,
  WoundBedComposition,
  WoundClassification,
  WoundEdge,
  WoundOdor,
} from '../types';
import { InfectionAssessment } from '../InfectionAssessment/InfectionAssessment';
import { PainAssessment } from '../PainAssessment/PainAssessment';
import { WoundBedCompositionInput } from '../WoundBedComposition/WoundBedComposition';

export interface WoundAssessmentFormProps {
  /** Patient FHIR ID. */
  readonly patientId?: string;
  /** Clinician FHIR ID. */
  readonly clinicianId?: string;
  /** Existing assessment to edit, or undefined for a new assessment. */
  readonly existingAssessment?: WoundAssessment;
  /** Called when the form is submitted with a complete assessment. */
  readonly onSubmit: (assessment: WoundAssessment) => void;
  /** Called when the form is cancelled. */
  readonly onCancel?: () => void;
}

interface FormState {
  classification: WoundClassification;
  bodysite: string;
  laterality: Laterality;
  lengthCm: string;
  widthCm: string;
  depthCm: string;
  bedComposition: WoundBedComposition;
  exudateAmount: ExudateAmount;
  exudateType: ExudateType;
  woundEdges: WoundEdge[];
  odor: WoundOdor;
  notes: string;
}

const defaultBedComposition: WoundBedComposition = {
  granulation: 0,
  epithelial: 0,
  slough: 0,
  eschar: 0,
  boneOrTendon: 0,
};

function getInitialState(existing?: WoundAssessment): FormState {
  if (existing) {
    return {
      classification: existing.classification,
      bodysite: existing.bodysite,
      laterality: existing.laterality,
      lengthCm: String(existing.measurement.lengthCm),
      widthCm: String(existing.measurement.widthCm),
      depthCm: String(existing.measurement.depthCm),
      bedComposition: existing.bedComposition,
      exudateAmount: existing.exudateAmount,
      exudateType: existing.exudateType,
      woundEdges: [...existing.woundEdges],
      odor: existing.odor,
      notes: existing.notes ?? '',
    };
  }
  return {
    classification: 'pressure-injury',
    bodysite: '',
    laterality: 'left',
    lengthCm: '',
    widthCm: '',
    depthCm: '',
    bedComposition: defaultBedComposition,
    exudateAmount: 'none',
    exudateType: 'serous',
    woundEdges: [],
    odor: 'none',
    notes: '',
  };
}

/**
 * Comprehensive wound assessment form covering wound identification,
 * measurements, wound bed composition, exudate, infection, and pain.
 *
 * Maps to FHIR Condition + Observation resources.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function WoundAssessmentForm(props: WoundAssessmentFormProps): ReactNode {
  const { patientId = '', clinicianId = '', existingAssessment, onSubmit, onCancel } = props;
  const [form, setForm] = useState<FormState>(() => getInitialState(existingAssessment));
  const [painData, setPainData] = useState(
    existingAssessment?.pain ?? { score: 0, character: [], timing: 'intermittent' as const, withDressingChanges: false }
  );
  const [infectionData, setInfectionData] = useState(
    existingAssessment?.infection ?? {
      increasedWarmth: false,
      increasedErythema: false,
      increasedPain: false,
      increasedSwelling: false,
      purulentDrainage: false,
      delayedHealing: false,
      friableGranulation: false,
      foulOdor: false,
      fever: false,
      cultureOrdered: false,
      biofilmSuspected: false,
    }
  );
  const [currentSection, setCurrentSection] = useState(0);

  const sections = ['Identification', 'Measurements', 'Wound Bed', 'Exudate & Edges', 'Infection', 'Pain', 'Review'];

  const updateField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev: FormState) => ({ ...prev, [key]: value }));
  }, []);

  const bodySitesByRegion = BODY_SITES.reduce<Record<string, typeof BODY_SITES>>((acc, site) => {
    if (!acc[site.region]) {
      acc[site.region] = [];
    }
    acc[site.region].push(site);
    return acc;
  }, {});

  const handleSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const length = parseFloat(form.lengthCm) || 0;
      const width = parseFloat(form.widthCm) || 0;
      const depth = parseFloat(form.depthCm) || 0;
      const surfaceArea = calculateSurfaceArea(length, width);

      const assessment: WoundAssessment = {
        woundId: existingAssessment?.woundId ?? crypto.randomUUID(),
        patientId,
        date: new Date().toISOString(),
        clinicianId,
        visitType: existingAssessment ? 'follow-up' : 'initial-evaluation',
        classification: form.classification,
        bodysite: form.bodysite,
        laterality: form.laterality,
        measurement: {
          date: new Date().toISOString(),
          lengthCm: length,
          widthCm: width,
          depthCm: depth,
          surfaceAreaCm2: surfaceArea,
        },
        bedComposition: form.bedComposition,
        exudateAmount: form.exudateAmount,
        exudateType: form.exudateType,
        woundEdges: form.woundEdges,
        periwoundConditions: [],
        odor: form.odor,
        pain: painData,
        infection: infectionData,
        healingStatus: 'healing-appropriately',
        notes: form.notes || undefined,
      };

      onSubmit(assessment);
    },
    [form, painData, infectionData, patientId, clinicianId, existingAssessment, onSubmit]
  );

  const woundEdgeOptions: WoundEdge[] = ['attached', 'not-attached', 'rolled-under', 'callused', 'fibrotic', 'macerated'];
  const odorOptions: WoundOdor[] = ['none', 'faint', 'moderate', 'strong'];

  const toggleWoundEdge = (edge: WoundEdge): void => {
    setForm((prev: FormState) => ({
      ...prev,
      woundEdges: prev.woundEdges.includes(edge)
        ? prev.woundEdges.filter((e: WoundEdge) => e !== edge)
        : [...prev.woundEdges, edge],
    }));
  };

  return (
    <form onSubmit={handleSubmit} data-testid="wound-assessment-form">
      {/* Section Navigation */}
      <nav aria-label="Assessment sections" style={{ display: 'flex', gap: '4px', marginBottom: '24px', flexWrap: 'wrap' }}>
        {sections.map((section, idx) => (
          <button
            key={section}
            type="button"
            onClick={() => setCurrentSection(idx)}
            style={{
              padding: '8px 16px',
              border: '1px solid #ccc',
              borderRadius: '4px',
              background: currentSection === idx ? '#1976d2' : '#fff',
              color: currentSection === idx ? '#fff' : '#333',
              cursor: 'pointer',
              fontSize: '14px',
            }}
          >
            {section}
          </button>
        ))}
      </nav>

      {/* Section 0: Identification */}
      {currentSection === 0 && (
        <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <legend style={{ fontSize: '18px', fontWeight: 600 }}>Wound Identification</legend>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="classification" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Classification
            </label>
            <select
              id="classification"
              value={form.classification}
              onChange={(e) => updateField('classification', e.target.value as WoundClassification)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              {Object.entries(WOUND_CLASSIFICATION_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="bodysite" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Body Site
            </label>
            <select
              id="bodysite"
              value={form.bodysite}
              onChange={(e) => updateField('bodysite', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              <option value="">Select body site...</option>
              {Object.entries(bodySitesByRegion).map(([region, sites]) => (
                <optgroup key={region} label={region}>
                  {sites.map((site) => (
                    <option key={site.code} value={site.code}>
                      {site.display}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="laterality" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Laterality
            </label>
            <select
              id="laterality"
              value={form.laterality}
              onChange={(e) => updateField('laterality', e.target.value as Laterality)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              {Object.entries(LATERALITY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </fieldset>
      )}

      {/* Section 1: Measurements */}
      {currentSection === 1 && (
        <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <legend style={{ fontSize: '18px', fontWeight: 600 }}>Wound Measurements</legend>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label htmlFor="length" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Length (cm)
              </label>
              <input
                id="length"
                type="number"
                step="0.1"
                min="0"
                value={form.lengthCm}
                onChange={(e) => updateField('lengthCm', e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              />
            </div>
            <div>
              <label htmlFor="width" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Width (cm)
              </label>
              <input
                id="width"
                type="number"
                step="0.1"
                min="0"
                value={form.widthCm}
                onChange={(e) => updateField('widthCm', e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              />
            </div>
            <div>
              <label htmlFor="depth" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Depth (cm)
              </label>
              <input
                id="depth"
                type="number"
                step="0.1"
                min="0"
                value={form.depthCm}
                onChange={(e) => updateField('depthCm', e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              />
            </div>
          </div>

          {form.lengthCm && form.widthCm && (
            <div
              style={{
                padding: '12px',
                background: '#e3f2fd',
                borderRadius: '4px',
                fontSize: '14px',
              }}
            >
              Calculated Surface Area:{' '}
              <strong>{calculateSurfaceArea(parseFloat(form.lengthCm) || 0, parseFloat(form.widthCm) || 0)} cm²</strong>
            </div>
          )}
        </fieldset>
      )}

      {/* Section 2: Wound Bed */}
      {currentSection === 2 && (
        <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <legend style={{ fontSize: '18px', fontWeight: 600 }}>Wound Bed Composition</legend>
          <WoundBedCompositionInput
            value={form.bedComposition}
            onChange={(composition) => updateField('bedComposition', composition)}
          />
        </fieldset>
      )}

      {/* Section 3: Exudate & Edges */}
      {currentSection === 3 && (
        <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <legend style={{ fontSize: '18px', fontWeight: 600 }}>Exudate, Edges &amp; Odor</legend>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label htmlFor="exudateAmount" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Exudate Amount
              </label>
              <select
                id="exudateAmount"
                value={form.exudateAmount}
                onChange={(e) => updateField('exudateAmount', e.target.value as ExudateAmount)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              >
                {Object.entries(EXUDATE_AMOUNT_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="exudateType" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Exudate Type
              </label>
              <select
                id="exudateType"
                value={form.exudateType}
                onChange={(e) => updateField('exudateType', e.target.value as ExudateType)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              >
                {Object.entries(EXUDATE_TYPE_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>Wound Edges</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {woundEdgeOptions.map((edge) => (
                <label key={edge} style={{ display: 'flex', alignItems: 'center', gap: '4px', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={form.woundEdges.includes(edge)}
                    onChange={() => toggleWoundEdge(edge)}
                  />
                  {edge.replace(/-/g, ' ')}
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="odor" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Odor
            </label>
            <select
              id="odor"
              value={form.odor}
              onChange={(e) => updateField('odor', e.target.value as WoundOdor)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              {odorOptions.map((option) => (
                <option key={option} value={option}>
                  {option.charAt(0).toUpperCase() + option.slice(1)}
                </option>
              ))}
            </select>
          </div>
        </fieldset>
      )}

      {/* Section 4: Infection */}
      {currentSection === 4 && (
        <InfectionAssessment value={infectionData} onChange={setInfectionData} />
      )}

      {/* Section 5: Pain */}
      {currentSection === 5 && <PainAssessment value={painData} onChange={setPainData} />}

      {/* Section 6: Review */}
      {currentSection === 6 && (
        <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '20px' }}>
          <legend style={{ fontSize: '18px', fontWeight: 600 }}>Review &amp; Notes</legend>

          <div style={{ marginBottom: '16px' }}>
            <label htmlFor="notes" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Additional Notes
            </label>
            <textarea
              id="notes"
              rows={4}
              value={form.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>

          <div
            style={{
              background: '#f5f5f5',
              borderRadius: '8px',
              padding: '16px',
              marginBottom: '16px',
              fontSize: '14px',
            }}
          >
            <h4 style={{ margin: '0 0 8px 0' }}>Assessment Summary</h4>
            <p>
              <strong>Classification:</strong> {WOUND_CLASSIFICATION_LABELS[form.classification]}
            </p>
            <p>
              <strong>Location:</strong> {form.bodysite} ({LATERALITY_LABELS[form.laterality]})
            </p>
            <p>
              <strong>Size:</strong> {form.lengthCm} x {form.widthCm} x {form.depthCm} cm
            </p>
            <p>
              <strong>Exudate:</strong> {EXUDATE_AMOUNT_LABELS[form.exudateAmount]} -{' '}
              {EXUDATE_TYPE_LABELS[form.exudateType]}
            </p>
            <p>
              <strong>Pain:</strong> {painData.score}/10
            </p>
          </div>
        </fieldset>
      )}

      {/* Navigation & Submit */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '20px' }}>
        <div style={{ display: 'flex', gap: '8px' }}>
          {currentSection > 0 && (
            <button
              type="button"
              onClick={() => setCurrentSection((s) => s - 1)}
              style={{
                padding: '10px 20px',
                border: '1px solid #ccc',
                borderRadius: '4px',
                background: '#fff',
                cursor: 'pointer',
              }}
            >
              Previous
            </button>
          )}
          {currentSection < sections.length - 1 && (
            <button
              type="button"
              onClick={() => setCurrentSection((s) => s + 1)}
              style={{
                padding: '10px 20px',
                border: 'none',
                borderRadius: '4px',
                background: '#1976d2',
                color: '#fff',
                cursor: 'pointer',
              }}
            >
              Next
            </button>
          )}
        </div>
        <div style={{ display: 'flex', gap: '8px' }}>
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
          {currentSection === sections.length - 1 && (
            <button
              type="submit"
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
              Save Assessment
            </button>
          )}
        </div>
      </div>
    </form>
  );
}
