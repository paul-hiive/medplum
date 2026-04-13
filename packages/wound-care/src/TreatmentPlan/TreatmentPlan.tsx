// SPDX-FileCopyrightText: Copyright Orangebot, Inc. and Medplum contributors
// SPDX-License-Identifier: Apache-2.0

import type { ReactNode } from 'react';
import { useCallback, useState } from 'react';
import type { DebridementType, WoundTreatmentPlan } from '../types';

export interface TreatmentPlanProps {
  /** Wound ID this plan applies to. */
  readonly woundId?: string;
  /** Patient FHIR ID. */
  readonly patientId?: string;
  /** Existing plan to edit. */
  readonly existingPlan?: WoundTreatmentPlan;
  /** Called when the plan is saved. */
  readonly onSave?: (plan: WoundTreatmentPlan) => void;
  /** Called when the form is submitted. Alias for onSave. */
  readonly onSubmit?: (plan: WoundTreatmentPlan) => void;
  /** Called when cancelled. */
  readonly onCancel?: () => void;
}

interface PlanFormState {
  cleansingMethod: string;
  cleansingSolution: string;
  debridementType: DebridementType | '';
  debridementAmount: string;
  debridementTissue: string;
  primaryDressing: string;
  primaryDressingSize: string;
  secondaryDressing: string;
  skinProtectant: string;
  topicalMedications: string;
  dressingChangeFrequency: string;
  offloadingDevice: string;
  compressionType: string;
  compressionMmHg: string;
  advancedTherapies: string[];
  shortTermGoals: string[];
  longTermGoals: string[];
  nextVisitDate: string;
  nextVisitGoals: string;
}

const CLEANSING_METHODS = ['Irrigation', 'Spray', 'Swab', 'Whirlpool', 'Pulsed lavage'];
const CLEANSING_SOLUTIONS = ['Normal saline', 'Wound cleanser', 'Antiseptic solution', 'Sterile water'];
const DEBRIDEMENT_TYPES: { value: DebridementType; label: string }[] = [
  { value: 'sharp-surgical', label: 'Sharp/Surgical' },
  { value: 'enzymatic', label: 'Enzymatic' },
  { value: 'autolytic', label: 'Autolytic' },
  { value: 'mechanical', label: 'Mechanical' },
  { value: 'biological', label: 'Biological' },
];
const DRESSING_CHANGE_FREQUENCIES = [
  'Daily',
  'Every other day',
  'Twice weekly',
  'Three times weekly',
  'Weekly',
  'As needed',
  'With each visit',
];
const ADVANCED_THERAPY_OPTIONS = [
  'Negative Pressure Wound Therapy (NPWT)',
  'Biological skin substitute/graft',
  'Growth factors',
  'Hyperbaric oxygen therapy',
  'Electrical stimulation',
  'Ultrasound therapy',
];

const DEFAULT_SHORT_TERM_GOALS = [
  'Reduce wound size by 30%',
  'Achieve 100% granulation tissue',
  'Eliminate signs of infection',
  'Reduce pain to acceptable level',
  'Improve patient adherence',
];

const DEFAULT_LONG_TERM_GOALS = [
  'Complete wound closure',
  'Return to baseline function',
  'Prevent recurrence',
  'Patient independent with wound care',
];

/**
 * Treatment plan form for wound care management.
 * Covers wound cleansing, debridement, dressing selection,
 * advanced therapies, and short/long-term healing goals.
 * @param props - The component properties.
 * @returns The rendered component.
 */
export function TreatmentPlan(props: TreatmentPlanProps): ReactNode {
  const { woundId = '', patientId = '', existingPlan, onSave, onSubmit, onCancel } = props;
  const saveCallback = onSave ?? onSubmit;

  const [form, setForm] = useState<PlanFormState>(() => ({
    cleansingMethod: existingPlan?.cleansingMethod ?? '',
    cleansingSolution: existingPlan?.cleansingSolution ?? '',
    debridementType: existingPlan?.debridement?.type ?? '',
    debridementAmount: existingPlan?.debridement?.amount ?? '',
    debridementTissue: existingPlan?.debridement?.tissueRemoved ?? '',
    primaryDressing: existingPlan?.primaryDressing ?? '',
    primaryDressingSize: existingPlan?.primaryDressingSize ?? '',
    secondaryDressing: existingPlan?.secondaryDressing ?? '',
    skinProtectant: existingPlan?.skinProtectant ?? '',
    topicalMedications: existingPlan?.topicalMedications?.join(', ') ?? '',
    dressingChangeFrequency: existingPlan?.dressingChangeFrequency ?? '',
    offloadingDevice: existingPlan?.offloadingDevice ?? '',
    compressionType: existingPlan?.compressionTherapy?.type ?? '',
    compressionMmHg: existingPlan?.compressionTherapy?.mmHg ? String(existingPlan.compressionTherapy.mmHg) : '',
    advancedTherapies: existingPlan?.advancedTherapies ?? [],
    shortTermGoals: existingPlan?.shortTermGoals ?? [...DEFAULT_SHORT_TERM_GOALS],
    longTermGoals: existingPlan?.longTermGoals ?? [...DEFAULT_LONG_TERM_GOALS],
    nextVisitDate: existingPlan?.nextVisitDate ?? '',
    nextVisitGoals: existingPlan?.nextVisitGoals?.join(', ') ?? '',
  }));

  const updateField = useCallback(<K extends keyof PlanFormState>(key: K, value: PlanFormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  }, []);

  const toggleAdvancedTherapy = useCallback(
    (therapy: string) => {
      setForm((prev) => ({
        ...prev,
        advancedTherapies: prev.advancedTherapies.includes(therapy)
          ? prev.advancedTherapies.filter((t) => t !== therapy)
          : [...prev.advancedTherapies, therapy],
      }));
    },
    []
  );

  const toggleGoal = useCallback(
    (type: 'shortTermGoals' | 'longTermGoals', goal: string) => {
      setForm((prev) => ({
        ...prev,
        [type]: prev[type].includes(goal) ? prev[type].filter((g) => g !== goal) : [...prev[type], goal],
      }));
    },
    []
  );

  const handleSave = useCallback(() => {
    const plan: WoundTreatmentPlan = {
      woundId,
      patientId,
      date: new Date().toISOString(),
      cleansingMethod: form.cleansingMethod,
      cleansingSolution: form.cleansingSolution,
      debridement: form.debridementType
        ? {
            type: form.debridementType,
            amount: form.debridementAmount,
            tissueRemoved: form.debridementTissue,
          }
        : undefined,
      primaryDressing: form.primaryDressing,
      primaryDressingSize: form.primaryDressingSize,
      secondaryDressing: form.secondaryDressing || undefined,
      skinProtectant: form.skinProtectant || undefined,
      topicalMedications: form.topicalMedications
        ? form.topicalMedications.split(',').map((s) => s.trim()).filter(Boolean)
        : undefined,
      dressingChangeFrequency: form.dressingChangeFrequency,
      offloadingDevice: form.offloadingDevice || undefined,
      compressionTherapy:
        form.compressionType && form.compressionMmHg
          ? { type: form.compressionType, mmHg: parseInt(form.compressionMmHg, 10) }
          : undefined,
      advancedTherapies: form.advancedTherapies.length > 0 ? form.advancedTherapies : undefined,
      shortTermGoals: form.shortTermGoals,
      longTermGoals: form.longTermGoals,
      nextVisitDate: form.nextVisitDate,
      nextVisitGoals: form.nextVisitGoals
        ? form.nextVisitGoals.split(',').map((s) => s.trim()).filter(Boolean)
        : [],
    };
    saveCallback?.(plan);
  }, [woundId, patientId, form, saveCallback]);

  return (
    <div data-testid="treatment-plan">
      <h2 style={{ marginBottom: '20px' }}>Treatment Plan</h2>

      {/* Wound Cleansing */}
      <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
        <legend style={{ fontWeight: 600 }}>Wound Cleansing</legend>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label htmlFor="cleansing-method" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Method
            </label>
            <select
              id="cleansing-method"
              value={form.cleansingMethod}
              onChange={(e) => updateField('cleansingMethod', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              <option value="">Select method...</option>
              {CLEANSING_METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cleansing-solution" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Solution
            </label>
            <select
              id="cleansing-solution"
              value={form.cleansingSolution}
              onChange={(e) => updateField('cleansingSolution', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              <option value="">Select solution...</option>
              {CLEANSING_SOLUTIONS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      {/* Debridement */}
      <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
        <legend style={{ fontWeight: 600 }}>Debridement</legend>
        <div style={{ marginBottom: '12px' }}>
          <label htmlFor="debride-type" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
            Type
          </label>
          <select
            id="debride-type"
            value={form.debridementType}
            onChange={(e) => updateField('debridementType', e.target.value as DebridementType | '')}
            style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
          >
            <option value="">None / Not applicable</option>
            {DEBRIDEMENT_TYPES.map((dt) => (
              <option key={dt.value} value={dt.value}>
                {dt.label}
              </option>
            ))}
          </select>
        </div>
        {form.debridementType && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
            <div>
              <label htmlFor="debride-amount" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Amount
              </label>
              <input
                id="debride-amount"
                type="text"
                value={form.debridementAmount}
                onChange={(e) => updateField('debridementAmount', e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              />
            </div>
            <div>
              <label htmlFor="debride-tissue" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
                Tissue Removed
              </label>
              <input
                id="debride-tissue"
                type="text"
                value={form.debridementTissue}
                onChange={(e) => updateField('debridementTissue', e.target.value)}
                style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              />
            </div>
          </div>
        )}
      </fieldset>

      {/* Dressings */}
      <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
        <legend style={{ fontWeight: 600 }}>Dressings</legend>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '12px' }}>
          <div>
            <label htmlFor="primary-dressing" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Primary Dressing
            </label>
            <input
              id="primary-dressing"
              type="text"
              value={form.primaryDressing}
              onChange={(e) => updateField('primaryDressing', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              placeholder="Product name"
            />
          </div>
          <div>
            <label htmlFor="primary-size" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Size
            </label>
            <input
              id="primary-size"
              type="text"
              value={form.primaryDressingSize}
              onChange={(e) => updateField('primaryDressingSize', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              placeholder='e.g., 4"x4"'
            />
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '12px' }}>
          <div>
            <label htmlFor="secondary-dressing" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Secondary Dressing
            </label>
            <input
              id="secondary-dressing"
              type="text"
              value={form.secondaryDressing}
              onChange={(e) => updateField('secondaryDressing', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              placeholder="Product name (optional)"
            />
          </div>
          <div>
            <label htmlFor="change-frequency" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Change Frequency
            </label>
            <select
              id="change-frequency"
              value={form.dressingChangeFrequency}
              onChange={(e) => updateField('dressingChangeFrequency', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            >
              <option value="">Select frequency...</option>
              {DRESSING_CHANGE_FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>
      </fieldset>

      {/* Advanced Therapies */}
      <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
        <legend style={{ fontWeight: 600 }}>Advanced Therapies</legend>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
          {ADVANCED_THERAPY_OPTIONS.map((therapy) => (
            <label key={therapy} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={form.advancedTherapies.includes(therapy)}
                onChange={() => toggleAdvancedTherapy(therapy)}
              />
              {therapy}
            </label>
          ))}
        </div>
      </fieldset>

      {/* Goals */}
      <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
        <legend style={{ fontWeight: 600 }}>Healing Goals</legend>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
          <div>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#666' }}>Short-term (1-2 weeks)</h4>
            {DEFAULT_SHORT_TERM_GOALS.map((goal) => (
              <label
                key={goal}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', cursor: 'pointer', fontSize: '14px' }}
              >
                <input
                  type="checkbox"
                  checked={form.shortTermGoals.includes(goal)}
                  onChange={() => toggleGoal('shortTermGoals', goal)}
                />
                {goal}
              </label>
            ))}
          </div>
          <div>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '14px', color: '#666' }}>Long-term (4-12 weeks)</h4>
            {DEFAULT_LONG_TERM_GOALS.map((goal) => (
              <label
                key={goal}
                style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', cursor: 'pointer', fontSize: '14px' }}
              >
                <input
                  type="checkbox"
                  checked={form.longTermGoals.includes(goal)}
                  onChange={() => toggleGoal('longTermGoals', goal)}
                />
                {goal}
              </label>
            ))}
          </div>
        </div>
      </fieldset>

      {/* Follow-up */}
      <fieldset style={{ border: '1px solid #e0e0e0', borderRadius: '8px', padding: '16px', marginBottom: '16px' }}>
        <legend style={{ fontWeight: 600 }}>Follow-up</legend>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
          <div>
            <label htmlFor="next-visit" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Next Visit Date
            </label>
            <input
              id="next-visit"
              type="date"
              value={form.nextVisitDate}
              onChange={(e) => updateField('nextVisitDate', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
            />
          </div>
          <div>
            <label htmlFor="next-goals" style={{ display: 'block', marginBottom: '4px', fontWeight: 500 }}>
              Goals for Next Visit (comma-separated)
            </label>
            <input
              id="next-goals"
              type="text"
              value={form.nextVisitGoals}
              onChange={(e) => updateField('nextVisitGoals', e.target.value)}
              style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ccc' }}
              placeholder="e.g., 20% size reduction, improved granulation"
            />
          </div>
        </div>
      </fieldset>

      {/* Actions */}
      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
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
          Save Treatment Plan
        </button>
      </div>
    </div>
  );
}
