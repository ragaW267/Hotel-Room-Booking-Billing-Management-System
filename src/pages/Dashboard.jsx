import { useState, useEffect } from 'react';
import { formatDate } from '../utils/dateFormatter';
import { useNavigate } from 'react-router-dom';
import {
  BedDouble, CalendarCheck,
  TrendingUp, ArrowRight
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { guestAPI, roomAPI, bookingAPI, paymentAPI } from '../services/api';
import StatusBadge from '../components/StatusBadge';
import './Dashboard.css';

const PIE_COLORS = {
  Available: '#10b981',
  Occupied: '#ef4444',
  Maintenance: '#f59e0b',
};

function ProgressRing({ radius = 90, stroke = 5, progress = 0 }) {
  const normalizedRadius = radius - stroke;
  const circumference = normalizedRadius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <svg
      className="progress-ring-svg"
      width={radius * 2}
      height={radius * 2}
      style={{ position: 'absolute', inset: -2 }}
    >
      <circle
        className="progress-ring-bg"
        cx={radius}
        cy={radius}
        r={normalizedRadius}
        strokeWidth={stroke}
      />
      <circle
        className="progress-ring-fill"
        cx={radius}
        cy={radius}
        r={normalizedRadius}
        strokeWidth={stroke}
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={offset}
      />
    </svg>
  );
}

export default function Dashboard() {
  const navigate = useNavigate();

  const [stats, setStats] = useState({
    totalRooms: 0,
    activeBookings: 0,
    totalRevenue: 0,
    availableRooms: 0,
    occupiedRooms: 0,
    maintenanceRooms: 0,
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [rooms, setRooms] = useState([]);
  const [guests, setGuests] = useState([]);
  const [loading, setLoading] = useState(true);

  const [bookingsExpanded, setBookingsExpanded] = useState(false);
  const [roomsExpanded, setRoomsExpanded] = useState(false);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [guestsRes, roomsRes, bookingsRes, paymentsRes] = await Promise.all([
        guestAPI.getAll(),
        roomAPI.getAll(),
        bookingAPI.getAll(),
        paymentAPI.getAll(),
      ]);

      setGuests(guestsRes.data);
      setRooms(roomsRes.data);
      setRecentBookings(bookingsRes.data.slice(-5).reverse());

      setStats({
        totalRooms: roomsRes.data.length,
        activeBookings: bookingsRes.data.length,
        totalRevenue: paymentsRes.data.reduce((sum, p) => sum + p.amount, 0),
        availableRooms: roomsRes.data.filter(r => r.status === 'Available').length,
        occupiedRooms: roomsRes.data.filter(r => r.status === 'Occupied').length,
        maintenanceRooms: roomsRes.data.filter(r => r.status === 'Maintenance').length,
      });
    } catch (err) {
      console.error('Dashboard fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  const getGuestName = (guestId) => {
    const guest = guests.find(g => g.guest_id === guestId);
    if (!guest) return 'Unknown';
    return guest.type === 'individual' ? guest.name : guest.booking_name;
  };

  const getRoomNo = (roomId) => {
    const room = rooms.find(r => r.room_id === roomId);
    return room ? room.room_no : '-';
  };

  const roomProgress = stats.totalRooms > 0
    ? Math.round((stats.availableRooms / stats.totalRooms) * 100)
    : 0;

  const pieData = [
    { name: 'Available', value: stats.availableRooms, color: PIE_COLORS.Available },
    { name: 'Occupied', value: stats.occupiedRooms, color: PIE_COLORS.Occupied },
    { name: 'Maintenance', value: stats.maintenanceRooms, color: PIE_COLORS.Maintenance },
  ].filter(d => d.value > 0);

  if (loading) {
    return (
      <div className="animate-in">
        <div className="page-header">
          <h2>Dashboard</h2>
          <p>Loading overview...</p>
        </div>
        <div className="dash-circles-row">
          {[1, 2, 3].map(i => (
            <div key={i} className="skeleton" style={{ width: 180, height: 180, borderRadius: '50%' }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="animate-in">
      <div className="page-header">
        <h2>Dashboard</h2>
        <p>Welcome back — here's what's happening at StayEase Hotel</p>
      </div>

      <div className="dash-circles-row">

        <div className="circle-card-wrapper">
          <div
            className="circle-card progress-circle-card"
            onClick={() => navigate('/rooms')}
          >
            <ProgressRing radius={117} stroke={5} progress={roomProgress} />
            <div className="circle-card-icon success">
              <BedDouble size={20} />
            </div>
            <span className="cc-value">{stats.availableRooms} / {stats.totalRooms}</span>
            <span className="cc-label">Rooms Available</span>
            <div className="circle-arrow">
              <ArrowRight size={14} />
            </div>
          </div>
          <span className="circle-tooltip">Click to view rooms</span>
        </div>

        <div className="circle-card-wrapper">
          <div
            className="circle-card"
            onClick={() => navigate('/bookings')}
          >
            <div className="circle-card-icon warning">
              <CalendarCheck size={20} />
            </div>
            <span className="cc-value">{stats.activeBookings}</span>
            <span className="cc-label">Active Bookings</span>
            <div className="circle-arrow">
              <ArrowRight size={14} />
            </div>
          </div>
          <span className="circle-tooltip">Click to view all bookings</span>
        </div>

        <div className="circle-card-wrapper">
          <div
            className="circle-card"
            onClick={() => navigate('/payments')}
          >
            <div className="circle-card-icon info">
              <TrendingUp size={18} />
            </div>
            <span className="cc-value">₹{stats.totalRevenue.toLocaleString()}</span>
            <span className="cc-label">Revenue Collected</span>
            <div className="circle-arrow">
              <ArrowRight size={14} />
            </div>
          </div>
          <span className="circle-tooltip">Click to view payments</span>
        </div>
      </div>

      <div className="dash-bottom-row">

        <div className="booking-circle-wrapper">
          <div
            className={`booking-circle ${bookingsExpanded ? 'expanded' : ''}`}
            onMouseEnter={() => setBookingsExpanded(true)}
            onMouseLeave={() => setBookingsExpanded(false)}
            onClick={() => navigate('/bookings')}
          >
            <div className="bc-inner">
              <div className="bc-icon">
                <CalendarCheck size={bookingsExpanded ? 16 : 24} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: bookingsExpanded ? 'flex-start' : 'center', gap: 3 }}>
                <span className="bc-title">Recent Bookings</span>
                <span className="bc-count">
                  {recentBookings.length} Booking{recentBookings.length !== 1 ? 's' : ''}
                </span>
              </div>
            </div>

            <div className="bc-table-area">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Guest</th>
                      <th>Room</th>
                      <th>Check-in</th>
                      <th>Check-out</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentBookings.length === 0 ? (
                      <tr>
                        <td colSpan="5" className="text-center text-muted" style={{ padding: 32 }}>
                          No bookings yet
                        </td>
                      </tr>
                    ) : (
                      recentBookings.map((b) => (
                        <tr key={b.booking_id}>
                          <td><strong>#{b.booking_id}</strong></td>
                          <td>{getGuestName(b.guest_id)}</td>
                          <td>{getRoomNo(b.room_id)}</td>
                          <td>{formatDate(b.check_in_date)}</td>
                          <td>{b.check_out_date ? formatDate(b.check_out_date) : 'Not checked out'}</td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        <div className="room-pie-wrapper">
          <div
            className={`room-pie-circle ${roomsExpanded ? 'expanded' : ''}`}
            onMouseEnter={() => setRoomsExpanded(true)}
            onMouseLeave={() => setRoomsExpanded(false)}
            onClick={() => navigate('/rooms')}
          >
            <div className="rp-header">
              <span>{roomsExpanded ? 'Room Details' : 'Room Status'}</span>
              {roomsExpanded && (
                <span className="badge badge-success" style={{ fontSize: 11 }}>
                  <BedDouble size={11} /> Live
                </span>
              )}
            </div>

            <div className="rp-chart">
              <ResponsiveContainer width={190} height={190}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={52}
                    outerRadius={80}
                    paddingAngle={4}
                    dataKey="value"
                    strokeWidth={0}
                    animationBegin={0}
                    animationDuration={800}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <text x="50%" y="46%" textAnchor="middle" dominantBaseline="middle" className="pie-center-label">
                    {stats.totalRooms}
                  </text>
                  <text x="50%" y="60%" textAnchor="middle" dominantBaseline="middle" className="pie-center-sublabel">
                    Total
                  </text>
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="rp-legend">
              {[
                { label: 'Available', count: stats.availableRooms, color: PIE_COLORS.Available },
                { label: 'Occupied', count: stats.occupiedRooms, color: PIE_COLORS.Occupied },
                { label: 'Maintenance', count: stats.maintenanceRooms, color: PIE_COLORS.Maintenance },
              ].map(item => (
                <div key={item.label} className="rp-legend-item">
                  <span className="rp-legend-dot" style={{ background: item.color }} />
                  {item.label} ({item.count})
                </div>
              ))}
            </div>

            <div className="rp-table-area">
              <div className="table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Room No</th>
                      <th>Type</th>
                      <th>Price/Day</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rooms.slice(0, 6).map((room) => (
                      <tr key={room.room_id}>
                        <td><strong>{room.room_no}</strong></td>
                        <td>{room.room_type}</td>
                        <td>₹{room.price_per_day.toLocaleString()}</td>
                        <td><StatusBadge status={room.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
