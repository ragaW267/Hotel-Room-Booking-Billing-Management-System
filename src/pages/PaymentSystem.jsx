import { useState, useEffect, useCallback } from 'react';
import { formatDate } from '../utils/dateFormatter';
import { CreditCard, Plus, Wallet, CheckCircle2, Receipt } from 'lucide-react';
import { paymentAPI, invoiceAPI, guestAPI, bookingAPI } from '../services/api';
import Modal from '../components/Modal';
import AdvancedSearch from '../components/AdvancedSearch';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

const PAYMENT_SEARCH_MODES = [
  { key: 'payment_id', label: 'Payment ID' },
  { key: 'guest', label: 'Guest' },
  { key: 'invoice_no', label: 'Invoice No' },
  { key: 'booking_id', label: 'Booking ID' },
  { key: 'date', label: 'Date', type: 'date' },
];

const initialForm = {
  guest_id: '',
  invoice_no: '',
  booking_id: '',
  payment_date: '',
  amount: '',
};

export default function PaymentSystem() {
  const [payments, setPayments] = useState([]);
  const [allPayments, setAllPayments] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [guests, setGuests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');
  const [searchMode, setSearchMode] = useState('payment_id');

  const handleSearchModeChange = (mode) => {
    setSearchMode(mode);
    setSearch('');
  };

  const fetchReferenceData = async () => {
    try {
      const [invoicesRes, guestsRes, bookingsRes] = await Promise.all([
        invoiceAPI.getAll(),
        guestAPI.getAll(),
        bookingAPI.getAll(),
      ]);
      setInvoices(invoicesRes.data);
      setGuests(guestsRes.data);
      setBookings(bookingsRes.data);
    } catch (err) {
      toast.error('Failed to fetch reference data');
    }
  };

  const fetchAllPayments = async () => {
    try {
      const res = await paymentAPI.getAll();
      setAllPayments(res.data);
    } catch (err) {
    }
  };

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};

      if (search.trim()) {
        params.field = searchMode;
        params.value = search.trim();
      }

      const res = await paymentAPI.search(params);
      setPayments(res.data);
    } catch (err) {
      toast.error('Failed to fetch payments');
    } finally {
      setLoading(false);
    }
  }, [search, searchMode]);

  useEffect(() => {
    fetchReferenceData();
    fetchAllPayments();
  }, []);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchPayments();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchPayments]);

  const fetchData = async () => {
    await Promise.all([fetchPayments(), fetchReferenceData(), fetchAllPayments()]);
  };

  const getGuestName = (guestId) => {
    const guest = guests.find(g => g.guest_id === guestId);
    if (!guest) return 'Unknown';
    return guest.type === 'individual' ? guest.name : guest.booking_name;
  };

  const getInvoiceBalance = (invoiceNo) => {
    const invoice = invoices.find(i => i.invoice_no === invoiceNo);
    if (!invoice) return { total: 0, paid: 0, remaining: 0 };
    const totalPaid = allPayments
      .filter(p => p.invoice_no === invoiceNo)
      .reduce((sum, p) => sum + p.amount, 0);
    return {
      total: invoice.total_amount,
      paid: totalPaid,
      remaining: invoice.total_amount - totalPaid,
    };
  };

  const getPaymentStatus = (invoiceNo) => {
    const bal = getInvoiceBalance(invoiceNo);
    if (bal.remaining <= 0) return 'Paid';
    if (bal.paid > 0) return 'Partial';
    return 'Unpaid';
  };

  const handleChange = (e) => {
    const updatedForm = { ...form, [e.target.name]: e.target.value };

    if (e.target.name === 'invoice_no') {
      const invoice = invoices.find(i => String(i.invoice_no) === String(e.target.value));
      if (invoice) {
        const booking = bookings.find(b => b.booking_id === invoice.booking_id);
        updatedForm.booking_id = invoice.booking_id;
        updatedForm.guest_id = booking ? booking.guest_id : '';
      }
    }

    setForm(updatedForm);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.invoice_no || !form.amount || !form.payment_date) {
      toast.error('All fields are required');
      return;
    }

    const balance = getInvoiceBalance(form.invoice_no);
    if (Number(form.amount) > balance.remaining) {
      toast.error(`Payment exceeds remaining balance of ₹${balance.remaining.toLocaleString()}`);
      return;
    }

    try {
      await paymentAPI.create({
        guest_id: form.guest_id,
        invoice_no: form.invoice_no,
        booking_id: form.booking_id,
        payment_date: form.payment_date,
        amount: Number(form.amount),
      });
      toast.success('Payment recorded successfully!');
      setForm(initialForm);
      setShowModal(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to record payment');
    }
  };

  const totalCollected = allPayments.reduce((sum, p) => sum + p.amount, 0);
  const totalOutstanding = invoices.reduce((sum, inv) => {
    const bal = getInvoiceBalance(inv.invoice_no);
    return sum + Math.max(0, bal.remaining);
  }, 0);

  return (
    <div className="animate-in">
      <div className="page-header">
        <h2>Payment System</h2>
        <p>Record and track payments</p>
      </div>

      <div className="stats-grid" style={{ marginBottom: 24 }}>
        <div className="stat-card">
          <div className="stat-icon success">
            <Wallet size={22} />
          </div>
          <div className="stat-info">
            <h4>₹{totalCollected.toLocaleString()}</h4>
            <p>Total Collected</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon warning">
            <CreditCard size={22} />
          </div>
          <div className="stat-info">
            <h4>₹{totalOutstanding.toLocaleString()}</h4>
            <p>Outstanding Balance</p>
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-icon info">
            <CheckCircle2 size={22} />
          </div>
          <div className="stat-info">
            <h4>{allPayments.length}</h4>
            <p>Transactions</p>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <div className="card-header">
          <h3>Invoice Balances</h3>
        </div>
        <div className="table-wrapper">
          {invoices.length === 0 ? (
            <EmptyState icon={Receipt} message="No invoices yet" />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Guest</th>
                  <th>Total</th>
                  <th>Paid</th>
                  <th>Remaining</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const bal = getInvoiceBalance(inv.invoice_no);
                  const booking = bookings.find(b => b.booking_id === inv.booking_id);
                  return (
                    <tr key={inv.invoice_no}>
                      <td><strong>#{inv.invoice_no}</strong></td>
                      <td>{booking ? getGuestName(booking.guest_id) : '-'}</td>
                      <td>₹{inv.total_amount.toLocaleString()}</td>
                      <td style={{ color: 'var(--success)' }}>₹{bal.paid.toLocaleString()}</td>
                      <td style={{ fontWeight: 600, color: bal.remaining > 0 ? 'var(--danger)' : 'var(--success)' }}>
                        ₹{Math.max(0, bal.remaining).toLocaleString()}
                      </td>
                      <td><StatusBadge status={getPaymentStatus(inv.invoice_no)} /></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <AdvancedSearch
            value={search}
            onChange={setSearch}
            searchMode={searchMode}
            onModeChange={handleSearchModeChange}
            modes={PAYMENT_SEARCH_MODES}
          />
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={18} />
            Record Payment
          </button>
        </div>

        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: 20 }}>
              {[1, 2, 3].map(i => (
                <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8 }} />
              ))}
            </div>
          ) : payments.length === 0 ? (
            <EmptyState icon={CreditCard} message="No payments found" />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Payment ID</th>
                  <th>Guest</th>
                  <th>Invoice No</th>
                  <th>Booking ID</th>
                  <th>Date</th>
                  <th>Amount</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.payment_id}>
                    <td><strong>#{p.payment_id}</strong></td>
                    <td style={{ fontWeight: 600 }}>{getGuestName(p.guest_id)}</td>
                    <td>#{p.invoice_no}</td>
                    <td>#{p.booking_id}</td>
                    <td>{formatDate(p.payment_date)}</td>
                    <td style={{ fontWeight: 700, color: 'var(--success)' }}>
                      ₹{p.amount.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        isOpen={showModal}
        onClose={() => { setShowModal(false); setForm(initialForm); }}
        title="Record Payment"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setForm(initialForm); }}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSubmit}>
              <Plus size={16} /> Record Payment
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Invoice <span className="required">*</span></label>
              <select
                className="form-control"
                name="invoice_no"
                value={form.invoice_no}
                onChange={handleChange}
              >
                <option value="">Select invoice</option>
                {invoices.map((inv) => {
                  const bal = getInvoiceBalance(inv.invoice_no);
                  const booking = bookings.find(b => b.booking_id === inv.booking_id);
                  return (
                    <option key={inv.invoice_no} value={inv.invoice_no} disabled={bal.remaining <= 0}>
                      Invoice #{inv.invoice_no} — {booking ? getGuestName(booking.guest_id) : 'Unknown'}
                      {' '}(Remaining: ₹{Math.max(0, bal.remaining).toLocaleString()})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="form-group">
              <label>Payment Date <span className="required">*</span></label>
              <input
                className="form-control"
                type="date"
                name="payment_date"
                value={form.payment_date}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Amount (₹) <span className="required">*</span></label>
              <input
                className="form-control"
                type="number"
                name="amount"
                min="1"
                value={form.amount}
                onChange={handleChange}
                placeholder="Payment amount"
              />
            </div>
          </div>

          {form.invoice_no && (() => {
            const bal = getInvoiceBalance(form.invoice_no);
            return (
              <div
                style={{
                  marginTop: 16,
                  padding: '14px 16px',
                  background: 'var(--gray-50)',
                  borderRadius: 'var(--radius)',
                  border: '1px solid var(--border-color)',
                }}
              >
                <div className="invoice-row">
                  <span className="invoice-label">Total Invoice</span>
                  <span className="invoice-value">₹{bal.total.toLocaleString()}</span>
                </div>
                <div className="invoice-row">
                  <span className="invoice-label">Already Paid</span>
                  <span className="invoice-value" style={{ color: 'var(--success)' }}>
                    ₹{bal.paid.toLocaleString()}
                  </span>
                </div>
                <div className="invoice-row" style={{ fontWeight: 700 }}>
                  <span>Remaining Balance</span>
                  <span style={{ color: bal.remaining > 0 ? 'var(--danger)' : 'var(--success)' }}>
                    ₹{Math.max(0, bal.remaining).toLocaleString()}
                  </span>
                </div>

                <div style={{
                  marginTop: 10,
                  height: 8,
                  background: 'var(--gray-200)',
                  borderRadius: 'var(--radius-full)',
                  overflow: 'hidden',
                }}>
                  <div style={{
                    height: '100%',
                    width: `${Math.min(100, (bal.paid / bal.total) * 100)}%`,
                    background: bal.paid >= bal.total
                      ? 'var(--success)'
                      : 'linear-gradient(90deg, var(--primary-400), var(--primary-600))',
                    borderRadius: 'var(--radius-full)',
                    transition: 'width 0.3s ease',
                  }} />
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                  {Math.round((bal.paid / bal.total) * 100)}% paid
                </p>
              </div>
            );
          })()}
        </form>
      </Modal>
    </div>
  );
}
