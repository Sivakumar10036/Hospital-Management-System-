import { useState } from 'react';
import { CheckCircle2, Clock, CreditCard, Download } from 'lucide-react';
import { doctorApi } from '../../services/hmsApi';
import StatCard from '../StatCard';
import StatusBadge from '../StatusBadge';
import AlertBanner from '../AlertBanner';

export function DoctorEarningsView({ bills, appointments }) {
  const paidBills = bills.filter((b) => b.paymentStatus === 'SUCCESS');
  const pendingBills = bills.filter((b) => b.paymentStatus === 'PENDING');
  const totalEarnings = paidBills.reduce((s, b) => s + Number(b.totalAmount || 0), 0);

  const thisMonth = new Date().toISOString().slice(0, 7);
  const monthlyEarnings = paidBills
    .filter((b) => (b.createdAt || '').startsWith(thisMonth))
    .reduce((s, b) => s + Number(b.totalAmount || 0), 0);

  const completedConsultations = appointments.filter((a) => a.status === 'COMPLETED').length;

  const downloadStatement = () => {
    const lines = [
      'MEDCORE HMS — DOCTOR EARNINGS STATEMENT (READ-ONLY)',
      `Total Earnings: ₹${totalEarnings}`,
      `This Month: ₹${monthlyEarnings}`,
      `Completed Consultations: ${completedConsultations}`,
      '',
      ...bills.map(
        (b) => `${b.billId} | Patient: ${b.patientId} | ₹${b.totalAmount} | ${b.paymentStatus}`
      ),
    ].join('\n');
    const blob = new Blob([lines], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'doctor-earnings-statement.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="grid-stats">
        <StatCard label="Total Earnings" value={`₹${totalEarnings}`} icon={CreditCard} />
        <StatCard label="Monthly Earnings" value={`₹${monthlyEarnings}`} icon={CreditCard} />
        <StatCard label="Completed Visits" value={completedConsultations} icon={CheckCircle2} />
        <StatCard label="Pending Payments" value={pendingBills.length} icon={Clock} />
      </div>

      <div className="card">
        <div className="card-header">
          <h2 className="card-title">Consultation Billing History (Read-Only)</h2>
          <button type="button" className="btn btn-outline btn-sm" onClick={downloadStatement}>
            <Download size={14} /> Download Statement
          </button>
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Bill ID</th>
                <th>Patient</th>
                <th>Appointment</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((b) => (
                <tr key={b.billId}>
                  <td>{b.billId}</td>
                  <td>{b.patientId}</td>
                  <td>{b.appointmentId}</td>
                  <td>₹{b.totalAmount}</td>
                  <td>
                    <StatusBadge status={b.paymentStatus} />
                  </td>
                </tr>
              ))}
              {bills.length === 0 && (
                <tr>
                  <td colSpan={5} className="empty-state">
                    No billing records found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export function DoctorProfileView({ doctor, onUpdated }) {
  const [form, setForm] = useState({
    phone: doctor?.phone || '',
    qualification: doctor?.qualification || '',
    experience: doctor?.experience || 0,
    consultationFee: doctor?.consultationFee || 500,
    consultationType: doctor?.consultationType || 'Both',
    bio: doctor?.bio || '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    if (!doctor) return;
    setError('');
    setSuccess('');
    try {
      await doctorApi.update(doctor.doctorId, {
        ...form,
        experience: Number(form.experience),
        consultationFee: Number(form.consultationFee),
      });
      setSuccess('Doctor profile updated.');
      if (onUpdated) await onUpdated();
    } catch (err) {
      setError(err.message);
    }
  };

  if (!doctor) {
    return <div className="card empty-state">Doctor profile is not registered yet. Contact Admin.</div>;
  }

  return (
    <div className="card">
      <div className="card-header">
        <h2 className="card-title">My Doctor Profile</h2>
        <span className="badge badge-info">{doctor.doctorId}</span>
      </div>
      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <form onSubmit={handleSave}>
        <div className="form-grid">
          <div className="form-group">
            <label>Full Name (Admin Verified)</label>
            <input disabled value={doctor.fullName} />
          </div>
          <div className="form-group">
            <label>Specialization (Admin Verified)</label>
            <input disabled value={doctor.specialization} />
          </div>
          <div className="form-group">
            <label>Department (Admin Verified)</label>
            <input disabled value={doctor.department || doctor.specialization} />
          </div>
          <div className="form-group">
            <label>Email (Admin Verified)</label>
            <input disabled value={doctor.email} />
          </div>
          <div className="form-group">
            <label>Phone Number</label>
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Qualification</label>
            <input
              required
              value={form.qualification}
              onChange={(e) => setForm({ ...form, qualification: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Experience (Years)</label>
            <input
              type="number"
              min="0"
              value={form.experience}
              onChange={(e) => setForm({ ...form, experience: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Consultation Fee (₹)</label>
            <input
              type="number"
              min="0"
              value={form.consultationFee}
              onChange={(e) => setForm({ ...form, consultationFee: e.target.value })}
            />
          </div>
          <div className="form-group">
            <label>Consultation Type</label>
            <select
              value={form.consultationType}
              onChange={(e) => setForm({ ...form, consultationType: e.target.value })}
            >
              <option value="Both">Both (In-person & Online)</option>
              <option value="In-person">In-person</option>
              <option value="Online">Online</option>
            </select>
          </div>
        </div>
        <div className="form-group">
          <label>Professional Bio</label>
          <textarea
            rows={2}
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
          />
        </div>
        <button type="submit" className="btn btn-primary">
          Save Permitted Profile Fields
        </button>
      </form>
    </div>
  );
}
