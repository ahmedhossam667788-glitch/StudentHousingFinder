
import { useState } from 'react'

import Login from './pages/auth/Login'
import Register from './pages/auth/Register'

import StudentDashboard from './pages/student/StudentDashboard'
import RoomDetails from './pages/student/RoomDetails'
import MyFavorites from './pages/student/MyFavorites'
import MyReservations from './pages/student/MyReservations'
import PaymentResult from './pages/student/PaymentResult'
import StudentProfile from './pages/student/StudentProfile'

import AdminDashboard from './pages/admin/AdminDashboard'
import ManageListings from './pages/admin/ManageListings'
import ManageUsers from './pages/admin/ManageUsers'
import ApprovalHistory from './pages/admin/ApprovalHistory'
import ManageUniversities from './pages/admin/ManageUniversities'

import LandlordDashboard from './pages/landlord/LandlordDashboard'
import LandlordReservations from './pages/landlord/LandlordReservations'

import './App.css'

function AppLayout({
  user,
  title,
  subtitle,
  items,
  activePage,
  onNavigate,
  onLogout,
  children
}) {
  return (
    <div className="app-layout">
      <aside className="app-sidebar">
        <div className="sidebar-brand">
          <div className="brand-icon">S</div>
          <div>
            <h2>Student Housing</h2>
            <span>Finder</span>
          </div>
        </div>

        <div className="sidebar-user">
          <div className="user-avatar">
            {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
          </div>

          <div className="user-info">
            <strong>{user.full_name}</strong>
            <span>{user.role}</span>
          </div>
        </div>

        <div className="sidebar-section-label">MENU</div>

        <nav className="sidebar-nav">
          {items.map((item) => (
            <button
              key={item.id}
              className={`sidebar-link ${
                activePage === item.id ? 'active' : ''
              }`}
              onClick={() => onNavigate(item.id)}
            >
              <span className="sidebar-link-icon">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button className="sidebar-logout" onClick={onLogout}>
            <span>↪</span>
            Logout
          </button>

          <p>Student Housing Finder</p>
        </div>
      </aside>

      <main className="app-main">
        <header className="app-topbar">
          <div>
            <h1>{title}</h1>
            <p>{subtitle}</p>
          </div>

          <div className="topbar-profile">
            <div className="topbar-avatar">
              {user.full_name?.charAt(0)?.toUpperCase() || 'U'}
            </div>

            <div>
              <strong>{user.full_name}</strong>
              <span>{user.role}</span>
            </div>
          </div>
        </header>

        <section className="app-content">
          {children}
        </section>
      </main>
    </div>
  )
}

function App() {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user')
      return savedUser ? JSON.parse(savedUser) : null
    } catch {
      localStorage.removeItem('user')
      localStorage.removeItem('token')
      return null
    }
  })

  const [authPage, setAuthPage] = useState('login')
  const [studentPage, setStudentPage] = useState('dashboard')
  const [selectedRoom, setSelectedRoom] = useState(null)
  const [adminPage, setAdminPage] = useState('dashboard')
  const [landlordPage, setLandlordPage] = useState('dashboard')

  const handleLoginSuccess = (data) => {
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
  }

  const handleProfileUpdated = (updatedUser) => {
    localStorage.setItem('user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')

    setUser(null)
    setAuthPage('login')
    setStudentPage('dashboard')
    setSelectedRoom(null)
    setAdminPage('dashboard')
    setLandlordPage('dashboard')
  }

  const handleStudentNavigation = (page) => {
    setSelectedRoom(null)
    setStudentPage(page)
  }

  // Handle return from Kashier before normal authentication routing
  if (window.location.pathname === '/payment-result') {
    return <PaymentResult />
  }

  if (!user) {
    return authPage === 'login' ? (
      <Login
        onLoginSuccess={handleLoginSuccess}
        onSwitchToRegister={() => setAuthPage('register')}
      />
    ) : (
      <Register onSwitchToLogin={() => setAuthPage('login')} />
    )
  }

  // STUDENT
  if (user.role === 'student') {
    const items = [
      { id: 'dashboard', label: 'Find Rooms', icon: '⌕' },
      { id: 'favorites', label: 'My Favorites', icon: '♡' },
      { id: 'reservations', label: 'My Reservations', icon: '▣' },
      { id: 'profile', label: 'My Profile', icon: '♙' }
    ]

    const pageTitle = selectedRoom
      ? 'Room Details & Booking'
      : items.find(item => item.id === studentPage)?.label || 'Dashboard'

    return (
      <AppLayout
        user={user}
        title={pageTitle}
        subtitle="Find your perfect student accommodation"
        items={items}
        activePage={selectedRoom ? 'dashboard' : studentPage}
        onNavigate={handleStudentNavigation}
        onLogout={handleLogout}
      >
        {selectedRoom ? (
          <RoomDetails
            listing={selectedRoom}
            onBack={() => setSelectedRoom(null)}
          />
        ) : studentPage === 'profile' ? (
          <StudentProfile
            user={user}
            onProfileUpdated={handleProfileUpdated}
          />
        ) : studentPage === 'favorites' ? (
          <MyFavorites />
        ) : studentPage === 'reservations' ? (
          <MyReservations />
        ) : (
          <StudentDashboard
            user={user}
            onViewRoom={setSelectedRoom}
          />
        )}
      </AppLayout>
    )
  }

  // ADMIN
  if (user.role === 'admin') {
    const items = [
      { id: 'dashboard', label: 'Dashboard', icon: '▦' },
      { id: 'listings', label: 'Manage Listings', icon: '⌂' },
      { id: 'users', label: 'Manage Users', icon: '♙' },
      { id: 'history', label: 'Approval History', icon: '◷' },
      { id: 'universities', label: 'Manage Universities', icon: '🎓' }
    ]

    return (
      <AppLayout
        user={user}
        title={items.find(item => item.id === adminPage)?.label || 'Dashboard'}
        subtitle="Manage and monitor the platform"
        items={items}
        activePage={adminPage}
        onNavigate={setAdminPage}
        onLogout={handleLogout}
      >
        {adminPage === 'listings' ? (
          <ManageListings />
        ) : adminPage === 'users' ? (
          <ManageUsers />
        ) : adminPage === 'history' ? (
          <ApprovalHistory />
        ) : adminPage === 'universities' ? (
          <ManageUniversities />
        ) : (
          <AdminDashboard user={user} />
        )}
      </AppLayout>
    )
  }

  // LANDLORD
  if (user.role === 'landlord') {
    const items = [
      { id: 'dashboard', label: 'My Rooms', icon: '⌂' },
      { id: 'reservations', label: 'Manage Reservations', icon: '▣' }
    ]

    return (
      <AppLayout
        user={user}
        title={items.find(item => item.id === landlordPage)?.label || 'Dashboard'}
        subtitle="Manage your properties and bookings"
        items={items}
        activePage={landlordPage}
        onNavigate={setLandlordPage}
        onLogout={handleLogout}
      >
        {landlordPage === 'reservations' ? (
          <LandlordReservations />
        ) : (
          <LandlordDashboard user={user} />
        )}
      </AppLayout>
    )
  }

  return (
    <div className="dashboard">
      <h1>Welcome to Student Housing Finder</h1>
      <p>Hello, {user.full_name}</p>
      <p>Your role: {user.role}</p>
      <button onClick={handleLogout}>Logout</button>
    </div>
  )
}

export default App
