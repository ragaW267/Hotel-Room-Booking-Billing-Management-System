import { useState, useEffect, useCallback } from 'react';
import { Receipt, FileText, Plus } from 'lucide-react';
import { invoiceAPI, bookingAPI, roomAPI, guestAPI } from '../services/api';
import Modal from '../components/Modal';
import AdvancedSearch from '../components/AdvancedSearch';
import EmptyState from '../components/EmptyState';
import config from '../config';
import toast from 'react-hot-toast';

const BILLING_SEARCH_MODES = [
  { key: 'invoice_no', label: 'Invoice No' },
  { key: 'guest', label: 'Guest' },
  { key: 'booking_id', label: 'Booking ID' },
];

export default function BillingSystem() {
  const [invoices, setInvoices] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showGenerate, setShowGenerate] = useState(false);
  const [showInvoice, setShowInvoice] = useState(null);
  const [search, setSearch] = useState('');
  const [searchMode, setSearchMode] = useState('invoice_no');

  const handleSearchModeChange = (mode) => {
    setSearchMode(mode);
    setSearch('');
  };
  const [selectedBooking, setSelectedBooking] = useState('');
  const [taxRate, setTaxRate] = useState('0.18');

  const fetchReferenceData = async () => {
    try {
      const [bookingsRes, roomsRes, guestsRes] = await Promise.all([
        bookingAPI.getAll(),
        roomAPI.getAll(),
        guestAPI.getAll(),
      ]);
      setBookings(bookingsRes.data);
      setRooms(roomsRes.data);
      setGuests(guestsRes.data);
    } catch (err) {
      toast.error('Failed to fetch reference data');
    }
  };

  const fetchInvoices = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};

      if (search.trim()) {
        params.field = searchMode;
        params.value = search.trim();
      }

      const res = await invoiceAPI.search(params);
      setInvoices(res.data);
    } catch (err) {
      toast.error('Failed to fetch invoices');
    } finally {
      setLoading(false);
    }
  }, [search, searchMode]);

  useEffect(() => {
    fetchReferenceData();
  }, []);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchInvoices();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchInvoices]);

  const fetchData = async () => {
    await Promise.all([fetchInvoices(), fetchReferenceData()]);
  };

  const getBookingDetails = (bookingId) => {
    const booking = bookings.find(b => b.booking_id === bookingId);
    if (!booking) return null;
    const room = rooms.find(r => r.room_id === booking.room_id);
    const guest = guests.find(g => g.guest_id === booking.guest_id);
    const days = Math.max(1, Math.ceil(
      (new Date(booking.check_out_date) - new Date(booking.check_in_date)) / (1000 * 60 * 60 * 24)
    ));
    return { booking, room, guest, days };
  };

  const getGuestName = (guestId) => {
    const guest = guests.find(g => g.guest_id === guestId);
    if (!guest) return 'Unknown';
    return guest.type === 'individual' ? guest.name : guest.booking_name;
  };

  const calculateInvoice = (bookingId) => {
    const details = getBookingDetails(bookingId);
    if (!details) return null;
    const { room, days } = details;
    const baseAmount = room ? room.price_per_day * days : 0;
    const tax = baseAmount * Number(taxRate);
    const totalAmount = baseAmount + tax;
    return { baseAmount, tax, totalAmount, days };
  };

  const handleGenerate = async () => {
    if (!selectedBooking) {
      toast.error('Please select a booking');
      return;
    }

    const existing = invoices.find(i => String(i.booking_id) === String(selectedBooking));
    if (existing) {
      toast.error('Invoice already exists for this booking');
      return;
    }

    const calc = calculateInvoice(selectedBooking);
    if (!calc) {
      toast.error('Unable to calculate invoice');
      return;
    }

    try {
      await invoiceAPI.create({
        booking_id: selectedBooking,
        total_amount: calc.totalAmount,
        tax: calc.tax,
      });
      toast.success('Invoice generated successfully!');
      setShowGenerate(false);
      setSelectedBooking('');
      fetchData();
    } catch (err) {
      toast.error('Failed to generate invoice');
    }
  };

  const unbilledBookings = bookings.filter(
    b => !invoices.some(i => i.booking_id === b.booking_id)
  );

  return (
    <div className="animate-in">
      <div className="page-header">
        <h2>Billing & Invoices</h2>
        <p>Generate invoices and manage billing</p>
      </div>

      <div className="card">
        <div className="card-header">
          <AdvancedSearch
            value={search}
            onChange={setSearch}
            searchMode={searchMode}
            onModeChange={handleSearchModeChange}
            modes={BILLING_SEARCH_MODES}
          />
          <button className="btn btn-success" onClick={() => setShowGenerate(true)}>
            <FileText size={18} />
            Generate Invoice
          </button>
        </div>

        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: 20 }}>
              {[1, 2, 3].map(i => (
                <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8 }} />
              ))}
            </div>
          ) : invoices.length === 0 ? (
            <EmptyState icon={Receipt} message="No invoices found" />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Invoice No</th>
                  <th>Booking ID</th>
                  <th>Guest</th>
                  <th>Base Amount</th>
                  <th>Tax</th>
                  <th>Total</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => {
                  const details = getBookingDetails(inv.booking_id);
                  return (
                    <tr key={`${inv.invoice_no}-${inv.booking_id}`}>
                      <td><strong>#{inv.invoice_no}</strong></td>
                      <td>#{inv.booking_id}</td>
                      <td style={{ fontWeight: 600 }}>
                        {details?.guest
                          ? (details.guest.type === 'individual'
                            ? details.guest.name
                            : details.guest.booking_name)
                          : (inv.guest_name || inv.group_name || '-')}
                      </td>
                      <td>₹{(inv.total_amount - inv.tax).toLocaleString()}</td>
                      <td>₹{inv.tax.toLocaleString()}</td>
                      <td style={{ fontWeight: 700, color: 'var(--primary-600)' }}>
                        ₹{inv.total_amount.toLocaleString()}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => setShowInvoice(inv)}
                        >
                          <FileText size={14} /> View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>

      <Modal
        isOpen={showGenerate}
        onClose={() => { setShowGenerate(false); setSelectedBooking(''); }}
        title="Generate Invoice"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowGenerate(false); setSelectedBooking(''); }}>
              Cancel
            </button>
            <button className="btn btn-success" onClick={handleGenerate}>
              <FileText size={16} /> Generate
            </button>
          </>
        }
      >
        <div className="form-group mb-4">
          <label>Select Booking <span className="required">*</span></label>
          <select
            className="form-control"
            value={selectedBooking}
            onChange={(e) => setSelectedBooking(e.target.value)}
          >
            <option value="">Choose a booking</option>
            {unbilledBookings.map((b) => (
              <option key={b.booking_id} value={b.booking_id}>
                Booking #{b.booking_id} — {getGuestName(b.guest_id)} ({b.check_in_date} to {b.check_out_date})
              </option>
            ))}
          </select>
        </div>

        <div className="form-group mb-4">
          <label>Tax Rate</label>
          <select
            className="form-control"
            value={taxRate}
            onChange={(e) => setTaxRate(e.target.value)}
          >
            <option value="0.10">GST 10%</option>
            <option value="0.18">GST 18%</option>
          </select>
        </div>

        {selectedBooking && (() => {
          const calc = calculateInvoice(selectedBooking);
          const details = getBookingDetails(selectedBooking);
          if (!calc || !details) return null;

          return (
            <div
              style={{
                background: 'var(--gray-50)',
                borderRadius: 'var(--radius-lg)',
                padding: 20,
                border: '1px solid var(--border-color)',
              }}
            >
              <p style={{ fontSize: 14, fontWeight: 600, marginBottom: 12, color: 'var(--text-primary)' }}>
                Invoice Preview
              </p>
              <div className="invoice-row">
                <span className="invoice-label">Guest</span>
                <span className="invoice-value">
                  {details.guest?.type === 'individual' ? details.guest.name : details.guest?.booking_name}
                </span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Room</span>
                <span className="invoice-value">
                  {details.room?.room_no} ({details.room?.room_type})
                </span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Duration</span>
                <span className="invoice-value">{calc.days} night(s)</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Rate</span>
                <span className="invoice-value">₹{details.room?.price_per_day.toLocaleString()} / night</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Base Amount</span>
                <span className="invoice-value">₹{calc.baseAmount.toLocaleString()}</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Tax ({(Number(taxRate) * 100)}%)</span>
                <span className="invoice-value">₹{calc.tax.toLocaleString()}</span>
              </div>
              <div className="invoice-row total">
                <span>Total Amount</span>
                <span>₹{calc.totalAmount.toLocaleString()}</span>
              </div>
            </div>
          );
        })()}
      </Modal>

      <Modal
        isOpen={!!showInvoice}
        onClose={() => setShowInvoice(null)}
        title="Invoice Details"
      >
        {showInvoice && (() => {
          const details = getBookingDetails(showInvoice.booking_id);
          if (!details) return <p>Loading...</p>;

          return (
            <div className="invoice-card" style={{ border: 'none', padding: 0, maxWidth: '100%' }}>
              <div className="invoice-header">
                <h3>StayEase Hotel</h3>
                <p>Tax Invoice</p>
                <p style={{ marginTop: 4, fontWeight: 600, fontSize: 14 }}>
                  Invoice #{showInvoice.invoice_no}
                </p>
              </div>

              <div className="invoice-row">
                <span className="invoice-label">Guest</span>
                <span className="invoice-value">
                  {details.guest?.type === 'individual' ? details.guest.name : details.guest?.booking_name}
                </span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Email</span>
                <span className="invoice-value">{details.guest?.email}</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Room</span>
                <span className="invoice-value">{details.room?.room_no} ({details.room?.room_type})</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Check-in</span>
                <span className="invoice-value">{details.booking.check_in_date}</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Check-out</span>
                <span className="invoice-value">{details.booking.check_out_date}</span>
              </div>
              <div className="invoice-row">
                <span className="invoice-label">Nights</span>
                <span className="invoice-value">{details.days}</span>
              </div>

              <div style={{ borderTop: '1px dashed var(--border-color)', marginTop: 12, paddingTop: 12 }}>
                <div className="invoice-row">
                  <span className="invoice-label">Base Amount</span>
                  <span className="invoice-value">
                    ₹{(showInvoice.total_amount - showInvoice.tax).toLocaleString()}
                  </span>
                </div>
                <div className="invoice-row">
                  <span className="invoice-label">Tax</span>
                  <span className="invoice-value">₹{showInvoice.tax.toLocaleString()}</span>
                </div>
                <div className="invoice-row total">
                  <span>Total Amount</span>
                  <span>₹{showInvoice.total_amount.toLocaleString()}</span>
                </div>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
