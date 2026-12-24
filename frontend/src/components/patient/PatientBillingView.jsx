import { useState } from 'react';
import { CheckCircle2, Clock, CreditCard, Download } from 'lucide-react';
import { billingApi } from '../../services/hmsApi';
import StatCard from '../StatCard';
import StatusBadge from '../StatusBadge';
import AlertBanner from '../AlertBanner';

export default function PatientBillingView({ bills, payments, onPaid }) {
  const [payModal, setPayModal] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const paidBills = bills.filter((b) => b.paymentStatus === 'SUCCESS');
  const pendingBills = bills.filter((b) => b.paymentStatus === 'PENDING');

  const handlePay = async () => {
    if (!payModal) return;
    setError('');
    setSuccess('');
    setSubmitting(true);
    try {
      const idemKey = `pay-${payModal.billId}-${Date.now()}`;
      const res = await billingApi.payBill(
        { billId: payModal.billId, paymentMethod },
        idemKey
      );
      setSuccess(`Payment successful! Receipt: ${res.data.payment.receipt.receiptNumber}`);
      setPayModal(null);
      if (onPaid) await onPaid();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const downloadInvoice = (bill) => {
    const text = [
      'MEDCORE HMS — INVOICE',
      `Invoice ID: ${bill.billId}`,
      `Appointment ID: ${bill.appointmentId}`,
      `Consultation Fee: ₹${bill.consultationFee}`,
      `Total Amount: ₹${bill.totalAmount}`,
      `Status: ${bill.paymentStatus}`,
      `Transaction ID: ${bill.transactionId || 'N/A'}`,
    ].join('\n');
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${bill.billId}-invoice.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <div className="grid-stats">
        <StatCard label="Total Bills" value={bills.length} icon={CreditCard} />
        <StatCard label="Paid Bills" value={paidBills.length} icon={CheckCircle2} />
        <StatCard label="Pending Bills" value={pendingBills.length} icon={Clock} />
      </div>

      <AlertBanner type="error" message={error} onClose={() => setError('')} />
      <AlertBanner type="success" message={success} onClose={() => setSuccess('')} />

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>
          Invoices & Bills
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Invoice ID</th>
                <th>Appointment</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Method</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {bills.map((bill) => (
                <tr key={bill.billId}>
                  <td>{bill.billId}</td>
                  <td>{bill.appointmentId}</td>
                  <td>₹{bill.totalAmount}</td>
                  <td>
                    <StatusBadge status={bill.paymentStatus} />
                  </td>
                  <td>{bill.paymentMethod || '—'}</td>
                  <td style={{ display: 'flex', gap: '0.4rem' }}>
                    {bill.paymentStatus === 'PENDING' && (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => setPayModal(bill)}
                      >
                        Pay Now
                      </button>
                    )}
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => downloadInvoice(bill)}
                    >
                      <Download size={13} /> Invoice
                    </button>
                  </td>
                </tr>
              ))}
              {bills.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No bills found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2 className="card-title" style={{ marginBottom: '1rem' }}>
          Payment Transaction History
        </h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Payment ID</th>
                <th>Bill ID</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Transaction ID</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {payments.map((p) => (
                <tr key={p.paymentId}>
                  <td>{p.paymentId}</td>
                  <td>{p.billId}</td>
                  <td>₹{p.amount}</td>
                  <td>{p.paymentMethod}</td>
                  <td>{p.transactionId}</td>
                  <td>
                    <StatusBadge status={p.paymentStatus} />
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No payment transactions yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {payModal && (
        <div className="modal-backdrop">
          <div className="modal-card">
            <h3 className="card-title" style={{ marginBottom: '0.5rem' }}>
              Pay Invoice {payModal.billId}
            </h3>
            <p style={{ fontSize: '0.9rem', marginBottom: '1rem' }}>
              Amount Due: <strong>₹{payModal.totalAmount}</strong>
            </p>
            <div className="form-group">
              <label>Payment Method</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <option value="UPI">UPI</option>
                <option value="CARD">Card (Tokenized)</option>
                <option value="NETBANKING">Net Banking</option>
                <option value="CASH">Cash at Desk</option>
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="btn btn-outline" onClick={() => setPayModal(null)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={submitting}
                onClick={handlePay}
              >
                {submitting ? 'Processing...' : 'Confirm Payment'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
