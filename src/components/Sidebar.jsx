import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Users,
  BedDouble,
  CalendarCheck,
  Receipt,
  CreditCard,
  Menu,
  X,
  Hotel
} from 'lucide-react';

const navItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/guests', label: 'Guests', icon: Users },
  { path: '/rooms', label: 'Rooms', icon: BedDouble },
  { path: '/bookings', label: 'Bookings', icon: CalendarCheck },
  { path: '/billing', label: 'Billing', icon: Receipt },
  { path: '/payments', label: 'Payments', icon: CreditCard },
];

export default function Sidebar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggle = () => setMobileOpen(!mobileOpen);
  const close = () => setMobileOpen(false);

  return (
    <>
      <div className="mobile-header">
        <button onClick={toggle} aria-label="Toggle menu">
          <Menu size={24} />
        </button>
        <span style={{ fontWeight: 700, fontSize: 16 }}>StayEase Hotel</span>
      </div>

      <div
        className={`sidebar-overlay ${mobileOpen ? 'open' : ''}`}
        onClick={close}
      />

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="sidebar-logo">
            <Hotel size={20} />
          </div>
          <div className="sidebar-brand">
            <h1>StayEase</h1>
            <span>Hotel Management</span>
          </div>
          <button
            className="btn-ghost"
            onClick={close}
            style={{ marginLeft: 'auto', display: 'none' }}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.path === '/'}
              className={({ isActive }) =>
                `sidebar-nav-item ${isActive ? 'active' : ''}`
              }
              onClick={close}
            >
              <item.icon size={20} />
              {item.label}
            </NavLink>
          ))}
        </nav>


      </aside>
    </>
  );
}
