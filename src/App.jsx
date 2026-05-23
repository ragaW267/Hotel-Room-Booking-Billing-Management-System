import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import Sidebar from './components/Sidebar';
import Dashboard from './pages/Dashboard';
import GuestManagement from './pages/GuestManagement';
import RoomManagement from './pages/RoomManagement';
import BookingSystem from './pages/BookingSystem';
import BillingSystem from './pages/BillingSystem';
import PaymentSystem from './pages/PaymentSystem';

function App() {
  return (
    <Router>
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/guests" element={<GuestManagement />} />
            <Route path="/rooms" element={<RoomManagement />} />
            <Route path="/bookings" element={<BookingSystem />} />
            <Route path="/billing" element={<BillingSystem />} />
            <Route path="/payments" element={<PaymentSystem />} />
          </Routes>
        </main>
      </div>

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
          style: {
            fontFamily: "'Inter', sans-serif",
            borderRadius: '10px',
            padding: '12px 18px',
            fontSize: '14px',
            fontWeight: '500',
          },
          success: {
            iconTheme: { primary: '#10b981', secondary: '#fff' },
          },
          error: {
            iconTheme: { primary: '#ef4444', secondary: '#fff' },
          },
        }}
      />
    </Router>
  );
}

export default App;
