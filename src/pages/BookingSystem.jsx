import { useState, useEffect, useRef, useCallback } from 'react';
import { formatDate } from '../utils/dateFormatter';
import { Plus, CalendarCheck, Trash2, AlertTriangle, Search, Calendar } from 'lucide-react';
import { bookingAPI, guestAPI, roomAPI, staffAPI } from '../services/api';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

const BOOKING_SEARCH_MODES = [
  { key: 'booking_id', label: 'Booking ID' },
  { key: 'guest', label: 'Guest' },
  { key: 'room', label: 'Room' },
  { key: 'check_in', label: 'Check-in Date', type: 'date' },
  { key: 'check_out', label: 'Check-out Date', type: 'date' },
];

const initialForm = {
  guest_id: '',
  room_id: '',
  staff_id: '',
  check_in_date: '',
  check_out_date: '',
};

export default function BookingSystem() {
  const [bookings, setBookings] = useState([]);
  const [guests, setGuests] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [staff, setStaff] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');
  const [searchMode, setSearchMode] = useState('booking_id');
  const [searchExpanded, setSearchExpanded] = useState(false);
  const [conflict, setConflict] = useState(false);
  const searchContainerRef = useRef(null);
  const searchInputRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target)) {
        setSearchExpanded(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const fetchReferenceData = async () => {
    try {
      const [guestsRes, roomsRes, staffRes] = await Promise.all([
        guestAPI.getAll(),
        roomAPI.getAll(),
        staffAPI.getAll(),
      ]);
      setGuests(guestsRes.data);
      setRooms(roomsRes.data);
      setStaff(staffRes.data);
    } catch (err) {
      toast.error('Failed to fetch reference data');
    }
  };

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};

      if (search.trim()) {
        params.field = searchMode;
        params.value = search.trim();
      }

      const res = await bookingAPI.search(params);
      setBookings(res.data);
    } catch (err) {
      toast.error('Failed to fetch bookings');
    } finally {
      setLoading(false);
    }
  }, [search, searchMode]);

  const activeMode = BOOKING_SEARCH_MODES.find(m => m.key === searchMode);
  const isDateMode = activeMode?.type === 'date';

  const handleSearchModeChange = (mode) => {
    setSearchMode(mode);
    setSearch('');
    searchInputRef.current?.focus();
  };

  useEffect(() => {
    fetchReferenceData();
  }, []);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchBookings();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchBookings]);

  const fetchData = async () => {
    await Promise.all([fetchBookings(), fetchReferenceData()]);
  };

  const handleChange = (e) => {
    const updatedForm = { ...form, [e.target.name]: e.target.value };
    setForm(updatedForm);
    if (e.target.name === 'room_id' || e.target.name === 'check_in_date' || e.target.name === 'check_out_date') {
      checkConflict(updatedForm);
    }
  };

  const checkConflict = (f) => {
    if (!f.room_id || !f.check_in_date || !f.check_out_date) {
      setConflict(false);
      return;
    }
    const room = rooms.find(r => String(r.room_id) === String(f.room_id));
    if (room && room.status !== 'Available') {
      setConflict(true);
      return;
    }
    const hasOverlap = bookings.some((b) => {
      if (String(b.room_id) !== String(f.room_id)) return false;
      const existStart = new Date(b.check_in_date);
      const existEnd = new Date(b.check_out_date);
      const newStart = new Date(f.check_in_date);
      const newEnd = new Date(f.check_out_date);
      return newStart < existEnd && newEnd > existStart;
    });
    setConflict(hasOverlap);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.guest_id || !form.room_id || !form.staff_id || !form.check_in_date || !form.check_out_date) {
      toast.error('All fields are required');
      return;
    }
    if (new Date(form.check_out_date) <= new Date(form.check_in_date)) {
      toast.error('Check-out must be after check-in');
      return;
    }
    if (conflict) {
      toast.error('Room is unavailable for selected dates');
      return;
    }
    try {
      const bookingData = {
        ...form,
        guest_id: form.guest_id,
        room_id: form.room_id,
        staff_id: form.staff_id,
      };
      await bookingAPI.create(bookingData);
      toast.success('Booking created successfully!');
      setForm(initialForm);
      setShowModal(false);
      setConflict(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to create booking');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Cancel this booking?')) return;
    try {
      await bookingAPI.delete(id);
      toast.success('Booking cancelled');
      fetchData();
    } catch (err) {
      toast.error('Failed to cancel booking');
    }
  };

  const getGuestName = (guestId) => {
    const guest = guests.find(g => g.guest_id === guestId);
    if (!guest) return 'Unknown';
    return guest.type === 'individual' ? guest.name : guest.booking_name;
  };

  const getRoomInfo = (roomId) => {
    const room = rooms.find(r => r.room_id === roomId);
    return room ? `${room.room_no} (${room.room_type})` : '-';
  };

  const getStaffName = (staffId) => {
    const s = staff.find(st => st.staff_id === staffId);
    return s ? s.staff_name : '-';
  };


  const getDays = (checkIn, checkOut) => {
    const diff = new Date(checkOut) - new Date(checkIn);
    return Math.max(1, Math.ceil(diff / (1000 * 60 * 60 * 24)));
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h2>Booking System</h2>
        <p>Create and manage room bookings</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div
            className={`guest-search-container ${searchExpanded ? 'expanded' : ''}`}
            ref={searchContainerRef}
          >
            <div className="guest-search-toggle-section">
              <span className="guest-search-label">Search by:</span>
              <div className="guest-search-toggles">
                {BOOKING_SEARCH_MODES.map((mode) => (
                  <button
                    key={mode.key}
                    type="button"
                    className={`guest-search-toggle-btn ${searchMode === mode.key ? 'active' : ''}`}
                    onClick={() => handleSearchModeChange(mode.key)}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="search-bar" style={{ maxWidth: '100%' }}>
              {isDateMode ? <Calendar /> : <Search />}
              <input
                ref={searchInputRef}
                type={isDateMode ? 'date' : 'text'}
                className="form-control"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onFocus={() => setSearchExpanded(true)}
                placeholder={isDateMode ? '' : `Search by ${activeMode?.label}...`}
              />
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={18} />
            New Booking
          </button>
        </div>

        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: 20 }}>
              {[1, 2, 3].map(i => (
                <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8 }} />
              ))}
            </div>
          ) : bookings.length === 0 ? (
            <EmptyState icon={CalendarCheck} message="No bookings found" />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Booking ID</th>
                  <th>Guest</th>
                  <th>Room</th>
                  <th>Staff</th>
                  <th>Check-in</th>
                  <th>Check-out</th>
                  <th>Days</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((b) => (
                  <tr key={b.booking_id}>
                    <td><strong>#{b.booking_id}</strong></td>
                    <td style={{ fontWeight: 600 }}>{getGuestName(b.guest_id)}</td>
                    <td>{getRoomInfo(b.room_id)}</td>
                    <td>{getStaffName(b.staff_id)}</td>
                    <td>{formatDate(b.check_in_date)}</td>
                    <td>{b.check_out_date ? formatDate(b.check_out_date) : 'Not checked out'}</td>
                    <td>
                      <span className="badge badge-info">
                        {getDays(b.check_in_date, b.check_out_date)} nights
                      </span>
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => handleDelete(b.booking_id)}
                        title="Cancel Booking"
                      >
                        <Trash2 size={16} color="var(--danger)" />
                      </button>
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
        onClose={() => { setShowModal(false); setForm(initialForm); setConflict(false); }}
        title="Create New Booking"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setForm(initialForm); setConflict(false); }}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSubmit} disabled={conflict}>
              <Plus size={16} /> Create Booking
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Guest <span className="required">*</span></label>
              <select
                className="form-control"
                name="guest_id"
                value={form.guest_id}
                onChange={handleChange}
              >
                <option value="">Select guest</option>
                {guests.map((g) => (
                  <option key={g.guest_id} value={g.guest_id}>
                    {g.type === 'individual' ? g.name : g.booking_name} ({g.email})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Room <span className="required">*</span></label>
              <select
                className="form-control"
                name="room_id"
                value={form.room_id}
                onChange={handleChange}
              >
                <option value="">Select room</option>
                {rooms.map((r) => (
                  <option key={r.room_id} value={r.room_id} disabled={r.status !== 'Available'}>
                    {r.room_no} - {r.room_type} (₹{r.price_per_day}/day) {r.status !== 'Available' ? `[${r.status}]` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Assigned Staff <span className="required">*</span></label>
              <select
                className="form-control"
                name="staff_id"
                value={form.staff_id}
                onChange={handleChange}
              >
                <option value="">Select staff</option>
                {staff.map((s) => (
                  <option key={s.staff_id} value={s.staff_id}>
                    {s.staff_name} ({s.role})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Check-in Date <span className="required">*</span></label>
              <input
                className="form-control"
                type="date"
                name="check_in_date"
                value={form.check_in_date}
                onChange={handleChange}
              />
            </div>

            <div className="form-group">
              <label>Check-out Date <span className="required">*</span></label>
              <input
                className="form-control"
                type="date"
                name="check_out_date"
                value={form.check_out_date}
                onChange={handleChange}
              />
            </div>
          </div>

          {conflict && (
            <div
              style={{
                marginTop: 16,
                padding: '12px 16px',
                background: 'var(--danger-light)',
                borderRadius: 'var(--radius)',
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                color: '#dc2626',
                fontSize: 14,
                fontWeight: 500,
              }}
            >
              <AlertTriangle size={18} />
              This room is unavailable for the selected dates. Please choose a different room or dates.
            </div>
          )}

          {form.room_id && form.check_in_date && form.check_out_date && !conflict && (
            <div
              style={{
                marginTop: 16,
                padding: '14px 16px',
                background: 'var(--primary-50)',
                borderRadius: 'var(--radius)',
                border: '1px solid var(--primary-200)',
              }}
            >
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>
                Estimated Cost Preview
              </p>
              {(() => {
                const room = rooms.find(r => String(r.room_id) === String(form.room_id));
                const days = getDays(form.check_in_date, form.check_out_date);
                const base = room ? room.price_per_day * days : 0;
                return (
                  <p style={{ fontSize: 18, fontWeight: 700, color: 'var(--primary-700)' }}>
                    {days} night{days > 1 ? 's' : ''} × ₹{room?.price_per_day.toLocaleString()} = ₹{base.toLocaleString()}
                  </p>
                );
              })()}
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
