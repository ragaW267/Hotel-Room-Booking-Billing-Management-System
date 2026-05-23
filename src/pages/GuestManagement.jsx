import { useState, useEffect, useRef, useCallback } from 'react';
import { Plus, Users, Trash2, User, UsersRound, Search } from 'lucide-react';
import { guestAPI } from '../services/api';
import Modal from '../components/Modal';
import StatusBadge from '../components/StatusBadge';
import EmptyState from '../components/EmptyState';
import toast from 'react-hot-toast';

const initialForm = {
  phone: '',
  email: '',
  type: 'individual',
  name: '',
  id_proof: '',
  booking_name: '',
  booking_person_id: '',
  no_of_people: '',
};

export default function GuestManagement() {
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(initialForm);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [searchMode, setSearchMode] = useState('name');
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

  const fetchGuests = useCallback(async () => {
    try {
      setLoading(true);
      const params = {};

      if (filter !== 'all') {
        params.type = filter;
      }

      if (search.trim()) {
        params.field = searchMode === 'name' ? 'name' : 'guest_id';
        params.value = search.trim();
      }

      const res = await guestAPI.search(params);
      setGuests(res.data);
    } catch (err) {
      toast.error('Failed to fetch guests');
    } finally {
      setLoading(false);
    }
  }, [search, filter, searchMode]);

  useEffect(() => {
    const debounce = setTimeout(() => {
      fetchGuests();
    }, 300);
    return () => clearTimeout(debounce);
  }, [fetchGuests]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.phone || !form.email) {
      toast.error('Phone and email are required');
      return;
    }
    if (form.type === 'individual' && (!form.name || !form.id_proof)) {
      toast.error('Name and ID proof are required for individual');
      return;
    }
    if (form.type === 'group' && (!form.booking_name || !form.booking_person_id || !form.no_of_people)) {
      toast.error('All group booking fields are required');
      return;
    }

    try {
      await guestAPI.create(form);
      toast.success('Guest added successfully!');
      setForm(initialForm);
      setShowModal(false);
      fetchGuests();
    } catch (err) {
      toast.error('Failed to add guest');
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Delete this guest?')) return;
    try {
      await guestAPI.delete(id);
      toast.success('Guest deleted');
      fetchGuests();
    } catch (err) {
      toast.error('Failed to delete guest');
    }
  };

  const handleSearchModeChange = (mode) => {
    setSearchMode(mode);
    setSearch('');
    searchInputRef.current?.focus();
  };

  return (
    <div className="animate-in">
      <div className="page-header">
        <h2>Guest Management</h2>
        <p>Manage individual and group bookings</p>
      </div>

      <div className="card">
        <div className="card-header">
          <div className="flex items-center gap-3">
            <div
              className={`guest-search-container ${searchExpanded ? 'expanded' : ''}`}
              ref={searchContainerRef}
            >
              <div className="guest-search-toggle-section">
                <span className="guest-search-label">Search by:</span>
                <div className="guest-search-toggles">
                  <button
                    type="button"
                    className={`guest-search-toggle-btn ${searchMode === 'name' ? 'active' : ''}`}
                    onClick={() => handleSearchModeChange('name')}
                  >
                    Name
                  </button>
                  <button
                    type="button"
                    className={`guest-search-toggle-btn ${searchMode === 'id' ? 'active' : ''}`}
                    onClick={() => handleSearchModeChange('id')}
                  >
                    ID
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
                  placeholder={searchMode === 'name' ? 'Search by name...' : 'Search by ID...'}
                />
              </div>
            </div>
            <div className="tabs" style={{ marginBottom: 0 }}>
              <button
                className={`tab-btn ${filter === 'all' ? 'active' : ''}`}
                onClick={() => setFilter('all')}
              >
                All
              </button>
              <button
                className={`tab-btn ${filter === 'individual' ? 'active' : ''}`}
                onClick={() => setFilter('individual')}
              >
                <User size={14} style={{ marginRight: 4 }} />
                Individual
              </button>
              <button
                className={`tab-btn ${filter === 'group' ? 'active' : ''}`}
                onClick={() => setFilter('group')}
              >
                <UsersRound size={14} style={{ marginRight: 4 }} />
                Group
              </button>
            </div>
          </div>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={18} />
            Add Guest
          </button>
        </div>

        <div className="table-wrapper">
          {loading ? (
            <div style={{ padding: 20 }}>
              {[1, 2, 3].map(i => (
                <div key={i} className="skeleton" style={{ height: 44, marginBottom: 8 }} />
              ))}
            </div>
          ) : guests.length === 0 ? (
            <EmptyState icon={Users} message="No guests found" />
          ) : (
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Type</th>
                  <th>Name / Booking</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Details</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {guests.map((guest) => (
                  <tr key={guest.guest_id}>
                    <td><strong>#{guest.guest_id}</strong></td>
                    <td>
                      <StatusBadge status={guest.type === 'individual' ? 'Individual' : 'Group'} />
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {guest.type === 'individual' ? guest.name : guest.booking_name}
                    </td>
                    <td>{guest.phone}</td>
                    <td>{guest.email}</td>
                    <td className="text-sm text-muted">
                      {guest.type === 'individual'
                        ? `ID: ${guest.id_proof}`
                        : `${guest.no_of_people} people · Contact: ${guest.booking_person_id}`}
                    </td>
                    <td>
                      <button
                        className="btn btn-ghost btn-icon"
                        onClick={() => handleDelete(guest.guest_id)}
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
        title="Add New Guest"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => { setShowModal(false); setForm(initialForm); }}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={handleSubmit}>
              <Plus size={16} /> Add Guest
            </button>
          </>
        }
      >
        <form onSubmit={handleSubmit}>
          <div className="form-group mb-4">
            <label>Guest Type <span className="required">*</span></label>
            <div className="radio-group">
              <label
                className={`radio-option ${form.type === 'individual' ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="type"
                  value="individual"
                  checked={form.type === 'individual'}
                  onChange={handleChange}
                />
                <User size={16} />
                Individual
              </label>
              <label
                className={`radio-option ${form.type === 'group' ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="type"
                  value="group"
                  checked={form.type === 'group'}
                  onChange={handleChange}
                />
                <UsersRound size={16} />
                Group Booking
              </label>
            </div>
          </div>

          <div className="form-grid">
            <div className="form-group">
              <label>Phone <span className="required">*</span></label>
              <input
                className="form-control"
                name="phone"
                value={form.phone}
                onChange={handleChange}
                placeholder="Phone number"
              />
            </div>
            <div className="form-group">
              <label>Email <span className="required">*</span></label>
              <input
                className="form-control"
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Email address"
              />
            </div>
          </div>

          {form.type === 'individual' ? (
            <div className="form-grid mt-4">
              <div className="form-group">
                <label>Full Name <span className="required">*</span></label>
                <input
                  className="form-control"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Guest full name"
                />
              </div>
              <div className="form-group">
                <label>ID Proof <span className="required">*</span></label>
                <input
                  className="form-control"
                  name="id_proof"
                  value={form.id_proof}
                  onChange={handleChange}
                  placeholder="e.g. Passport - A12345"
                />
              </div>
            </div>
          ) : (
            <div className="form-grid mt-4">
              <div className="form-group">
                <label>Booking Name <span className="required">*</span></label>
                <input
                  className="form-control"
                  name="booking_name"
                  value={form.booking_name}
                  onChange={handleChange}
                  placeholder="Group / Company name"
                />
              </div>
              <div className="form-group">
                <label>Contact Person ID <span className="required">*</span></label>
                <input
                  className="form-control"
                  name="booking_person_id"
                  value={form.booking_person_id}
                  onChange={handleChange}
                  placeholder="Employee / Person ID"
                />
              </div>
              <div className="form-group">
                <label>Number of People <span className="required">*</span></label>
                <input
                  className="form-control"
                  name="no_of_people"
                  type="number"
                  min="1"
                  value={form.no_of_people}
                  onChange={handleChange}
                  placeholder="Number of people"
                />
              </div>
            </div>
          )}
        </form>
      </Modal>
    </div>
  );
}
