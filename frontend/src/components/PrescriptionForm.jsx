import { useState } from 'react';
import api, { errMsg } from '../services/api';
import Icon from './icons';
import { Alert, Modal } from './ui';

const COMMON = ['Paracetamol', 'Amoxicillin', 'Azithromycin', 'Cetirizine', 'Pantoprazole', 'Metformin', 'Amlodipine', 'Atorvastatin', 'Ibuprofen', 'ORS sachet', 'Vitamin D3', 'Omeprazole'];
const FREQ = ['1-0-0 (morning)', '0-0-1 (night)', '1-0-1 (morning & night)', '1-1-1 (three times a day)', 'SOS (only if needed)'];
const blankMed = () => ({ name: '', dosage: '', frequency: '', duration: '', instructions: '' });

/**
 * Doctor's consultation outcome. mode="complete" finishes the consultation (and raises the invoice);
 * mode="edit" updates the prescription of an already completed consultation.
 * Either way the patient receives the prescription in the app and by e-mail.
 */
export default function PrescriptionForm({ appointment, initial, mode = 'complete', onDone, onClose }) {
  const [diagnosis, setDiagnosis] = useState(initial?.diagnosis || '');
  const [meds, setMeds] = useState(initial?.medicines?.length ? initial.medicines.map((m) => ({ ...blankMed(), ...m })) : [blankMed()]);
  const [tests, setTests] = useState(initial?.tests || '');
  const [advice, setAdvice] = useState(initial?.advice || '');
  const [follow, setFollow] = useState(initial?.followUpDate || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const setMed = (i, k, v) => setMeds(meds.map((m, j) => (j === i ? { ...m, [k]: v } : m)));
  const body = () => ({
    diagnosis: diagnosis.trim() || null,
    medicines: meds.filter((m) => m.name.trim()).map((m) => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, v.trim() || null]))),
    tests: tests.trim() || null,
    advice: advice.trim() || null,
    followUpDate: follow || null,
  });
  const hasContent = () => {
    const b = body();
    return b.diagnosis || b.medicines.length || b.tests || b.advice;
  };

  const submit = async (withPrescription) => {
    setError('');
    if (withPrescription && !hasContent()) return setError('Add a diagnosis, at least one medicine, or advice — or complete without a prescription.');
    setBusy(true);
    try {
      if (mode === 'edit') await api.put(`/api/appointments/${appointment.id}/prescription`, body());
      else await api.patch(`/api/appointments/${appointment.id}/complete`, withPrescription ? body() : undefined);
      onDone?.();
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal title={mode === 'edit' ? 'Edit prescription' : `Complete consultation — ${appointment.patientName}`} onClose={onClose} wide>
      <p className="muted">
        {mode === 'edit' ? 'Changes are sent to the patient again.' : 'The prescription is delivered to the patient in the app and by e-mail, and the invoice is raised automatically.'}
        {' '}Consultation type: <strong>{String(appointment.consultationMode).toUpperCase() === 'ONLINE' ? 'Video' : 'In-person'}</strong>
      </p>
      <label>Diagnosis / findings
        <textarea rows={2} value={diagnosis} onChange={(e) => setDiagnosis(e.target.value)} maxLength={1000} placeholder="e.g. Viral fever with mild throat infection" />
      </label>

      <div className="rx-head"><h4>Medicines</h4><button type="button" className="btn small" onClick={() => setMeds([...meds, blankMed()])}><Icon name="plus" size={14} /> Add medicine</button></div>
      <datalist id="common-meds">{COMMON.map((m) => <option key={m} value={m} />)}</datalist>
      <datalist id="common-freq">{FREQ.map((m) => <option key={m} value={m} />)}</datalist>
      {meds.map((m, i) => (
        <div className="rx-row" key={i}>
          <input list="common-meds" placeholder="Medicine name" value={m.name} onChange={(e) => setMed(i, 'name', e.target.value)} />
          <input placeholder="Dose (500 mg)" value={m.dosage} onChange={(e) => setMed(i, 'dosage', e.target.value)} />
          <input list="common-freq" placeholder="How often" value={m.frequency} onChange={(e) => setMed(i, 'frequency', e.target.value)} />
          <input placeholder="Days (5 days)" value={m.duration} onChange={(e) => setMed(i, 'duration', e.target.value)} />
          <input placeholder="Notes (after food)" value={m.instructions} onChange={(e) => setMed(i, 'instructions', e.target.value)} />
          <button type="button" className="icon-btn" aria-label="Remove medicine" onClick={() => setMeds(meds.length > 1 ? meds.filter((_, j) => j !== i) : [blankMed()])}><Icon name="x" size={16} /></button>
        </div>
      ))}

      <div className="grid-form">
        <label>Tests advised<input value={tests} onChange={(e) => setTests(e.target.value)} maxLength={500} placeholder="CBC, Chest X-ray…" /></label>
        <label>Follow-up date<input type="date" value={follow} onChange={(e) => setFollow(e.target.value)} /></label>
      </div>
      <label>Advice for the patient
        <textarea rows={2} value={advice} onChange={(e) => setAdvice(e.target.value)} maxLength={1000} placeholder="Rest, fluids, avoid cold drinks…" />
      </label>
      <Alert>{error}</Alert>
      <div className="row end">
        {mode === 'complete' && <button type="button" className="btn ghost" disabled={busy} onClick={() => submit(false)}>Complete without prescription</button>}
        <button type="button" className="btn primary" disabled={busy} onClick={() => submit(true)}>
          {busy ? 'Saving…' : mode === 'edit' ? 'Save & resend' : 'Complete & send to patient'}
        </button>
      </div>
    </Modal>
  );
}
