import { useState, useEffect, useRef, useCallback } from 'react';
import { Plus, BedDouble, Trash2, Search, ChevronDown, Check } from 'lucide-react';
import { roomAPI } from '../services/api';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import config from '../config';
import toast from 'react-hot-toast';

const initialForm = {
  room_no: '',
  room_type: '',
  status: 'Available',
  price_per_day: '',
};

function RoomStatusPill({ room, onStatusChange }) {
  const [open, setOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [showTooltip, setShowTooltip] = useState(false);
  const wrapperRef = useRef(null);

  const isOccupied = room.status === 'Occupied';

  useEffect(() => {
    const handle = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    if (open) {
      document.addEventListener('mousedown', handle);
      return () => document.removeEventListener('mousedown', handle);
    }
  }, [open]);

  const handlePillClick = () => {
    if (isOccupied || updating) return;
    setOpen((prev) => !prev);
  };

  const handleSelect = async (newStatus) => {
    if (newStatus === room.status) {
      setOpen(false);
      return;
    }
    setUpdating(true);
    setOpen(false);
    try {
      await roomAPI.updateStatus(room.room_id, newStatus);
      toast.success(`Room ${room.room_no} → ${newStatus}`);
      onStatusChange();
    } catch (err) {
      const msg = err.response?.data?.error || 'Failed to update status';
      toast.error(msg);
    } finally {
      setUpdating(false);
    }
  };

  const statusClass = room.status.toLowerCase();

  const options = [
    { value: 'Available', dotClass: 'dot-available', label: 'Available' },
    { value: 'Maintenance', dotClass: 'dot-maintenance', label: 'Maintenance' },
  ];

  return (
    <div className="room-status-wrapper" ref={wrapperRef}>
      <button
        type="button"
        className={`room-status-pill status-${statusClass} ${isOccupied ? 'occupied' : ''} ${updating ? 'loading' : ''}`}
        onClick={handlePillClick}
        onMouseEnter={() => isOccupied && setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <span className="badge-dot" />
        {room.status}
        {updating ? (
          <span className="status-spinner" />
        ) : (
          <ChevronDown size={14} className="status-chevron" />
        )}
      </button>

      {isOccupied && showTooltip && (
        <div className="room-status-tooltip" style={{ opacity: 1 }}>
          Room is currently occupied
        </div>
      )}

      {open && !isOccupied && (
        <div className="room-status-dropdown">
          {options.map((opt) => (
            <button
              key={opt.value}
              type="button"
              className={`room-status-dropdown-item ${room.status === opt.value ? 'active' : ''}`}
              onClick={() => handleSelect(opt.value)}
            >
              <span className={`dd-dot ${opt.dotClass}`} />
              {opt.label}
              {room.status === opt.value && <Check size={14} className="dd-check" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function RoomManagement() {
  const [rooms, setRooms] = useState([]);
  const [allRooms, setAllRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [searchMode, setSearchMode] = useState('room_no');
  const [searchExpanded, setSearchExpanded] = useState(false);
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

  const fetchAllRooms = async () => {
    try {
      const res = await roomAPI.getAll();
      setAllRooms(res.data);
    } catch (err) {
    }
  };

  const fetchRooms = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};

      if (typeFilter !== 'all') {
        params.type = typeFilter;
      }

      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }

      if (search.trim()) {
        params.field = searchMode;
        params.value = search.trim();
      }

      const res = await roomAPI.search(params);
      setRooms(res.data);
    } catch (err) {
      toast.error('Failed to fetch rooms');
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter, searchMode]);

  useEffect(() => {
    fetchAllRooms();
  }, []);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchRooms();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchRooms]);

  const refreshRooms = () => {
    fetchRooms();
    fetchAllRooms();
  };

  const handleChange = (e) => {
    const value = e.target.name === 'price_per_day' ? Number(e.target.value) : e.target.value;
    setForm({ ...form, [e.target.name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.room_no || !form.room_type || !form.price_per_day) {
      toast.error('All fields are required');
      return;
    }
    try {
      await roomAPI.create(form);
      toast.success('Room added successfully!');
      setForm(initialForm);
      setShowModal(false);
      refreshRooms();
    } catch (err) {
      toast.error('Failed to add room');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this room?')) return;
    try {
      await roomAPI.delete(id);
      toast.success('Room deleted');
      refreshRooms();
    } catch (err) {
      toast.error('Failed to delete room');
    }
  };

  const handleSearchModeChange = (mode) => {
    setSearchMode(mode);
    setSearch('');
    searchInputRef.current?.focus();
  };

  const roomCounts = {
    all: allRooms.length,
    Available: allRooms.filter(r => r.status === 'Available').length,
    Occupied: allRooms.filter(r => r.status === 'Occupied').length,
    Maintenance: allRooms.filter(r => r.status === 'Maintenance').length,
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h2>Room Management</h2>
        <p>Manage hotel rooms and availability</p>
      </div>

      <div className="stats-grid" style={{ marginBottom: 24 }}>
        {[
          { label: 'Total Rooms', count: roomCounts.all, variant: 'primary' },
          { label: 'Available', count: roomCounts.Available, variant: 'success' },
          { label: 'Occupied', count: roomCounts.Occupied, variant: 'danger' },
          { label: 'Maintenance', count: roomCounts.Maintenance, variant: 'warning' },
        ].map((s) => (
          <div
            key={s.label}
            className="stat-card"
            style={{ cursor: 'pointer' }}
            onClick={() => setStatusFilter(s.label === 'Total Rooms' ? 'all' : s.label)}
          >
            <div className={`stat-icon ${s.variant}`}>
              <BedDouble size={22} />
            </div>
            <div className="stat-info">
              <h4>{s.count}</h4>
              <p>{s.label}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="room-controls">
          <div className="room-controls-top">
            <div
              className={`guest-search-container ${searchExpanded ? 'expanded' : ''}`}
              ref={searchContainerRef}
            >
              <div className="guest-search-toggle-section">
                <span className="guest-search-label">Search by:</span>
                <div className="guest-search-toggles">
                  <button
                    type="button"
                    className={`guest-search-toggle-btn ${searchMode === 'room_no' ? 'active' : ''}`}
                    onClick={() => handleSearchModeChange('room_no')}
                  >
                    Room Number
                  </button>
                  <button
                    type="button"
                    className={`guest-search-toggle-btn ${searchMode === 'room_id' ? 'active' : ''}`}
                    onClick={() => handleSearchModeChange('room_id')}
                  >
                    Room ID
                  </button>
                </div>
              </div>
              <div className="search-bar" style={{ maxWidth: '100%' }}>
                <Search />
                <input
                  ref={searchInputRef}
                  type="text"
                  className="form-control"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onFocus={() => setSearchExpanded(true)}
                  placeholder={searchMode === 'room_no' ? 'Search by Room Number...' : 'Search by Room ID...'}
                />
              </div>
            </div>
            <button className="btn btn-primary" onClick={() => setShowModal(true)}>
              <Plus size={18} />
              Add Room
            </button>
          </div>

          <div className="room-filter-rows">
            <div className="room-filter-group">
              <span className="room-filter-label">Type:</span>
              <div className="room-filter-pills">
                <button
                  className={`room-filter-pill ${typeFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setTypeFilter('all')}
                >
                  All
                </button>
                {config.ROOM_TYPES.map((type) => (
                  <button
                    key={type}
                    className={`room-filter-pill ${typeFilter === type ? 'active' : ''}`}
                    onClick={() => setTypeFilter(type)}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            <div className="room-filter-group">
              <span className="room-filter-label">Status:</span>
              <div className="room-filter-pills">
                <button
                  className={`room-filter-pill ${statusFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setStatusFilter('all')}
                >
                  All
                </button>
                {Object.values(config.ROOM_STATUS).map((status) => (
                  <button
                    key={status}
                    className={`room-filter-pill ${statusFilter === status ? 'active' : ''}`}
                    onClick={() => setStatusFilter(status)}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: 20 }}>
              {[1, 2, 3].map(i => (
                <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8 }} />
              ))}
            </div>
          ) : rooms.length === 0 ? (
            <EmptyState icon={BedDouble} message="No rooms found" />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Room ID</th>
                  <th>Room No</th>
                  <th>Type</th>
                  <th>Price / Day</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.room_id}>
                    <td><strong>#{room.room_id}</strong></td>
                    <td style={{ fontWeight: 600 }}>{room.room_no}</td>
                    <td>{room.room_type}</td>
                    <td>₹{room.price_per_day.toLocaleString()}</td>
                    <td>
                      <RoomStatusPill
                        room={room}
                        onStatusChange={refreshRooms}
                      />
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => handleDelete(room.room_id)}
                        title="Delete"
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
        onClose={() => { setShowModal(false); setForm(initialForm); }}
        title="Add New Room"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setForm(initialForm); }}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSubmit}>
              <Plus size={16} /> Add Room
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div className="form-grid">
            <div className="form-group">
              <label>Room Number <span className="required">*</span></label>
              <input
                className="form-control"
                name="room_no"
                value={form.room_no}
                onChange={handleChange}
                placeholder="e.g. 101"
              />
            </div>
            <div className="form-group">
              <label>Room Type <span className="required">*</span></label>
              <select
                className="form-control"
                name="room_type"
                value={form.room_type}
                onChange={handleChange}
              >
                <option value="">Select type</option>
                {config.ROOM_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label>Price Per Day (₹) <span className="required">*</span></label>
              <input
                className="form-control"
                name="price_per_day"
                type="number"
                min="0"
                value={form.price_per_day}
                onChange={handleChange}
                placeholder="Price per day"
              />
            </div>
            <div className="form-group">
              <label>Status <span className="required">*</span></label>
              <select
                className="form-control"
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                {Object.values(config.ROOM_STATUS).map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
}
