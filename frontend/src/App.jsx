
import { useState } from 'react'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import StudentDashboard from './pages/student/StudentDashboard'
import MyFavorites from './pages/student/MyFavorites'
import MyReservations from './pages/student/MyReservations'
import './App.css'
import LandlordDashboard from './pages/Landlord/LandlordDashboard'
import MyListings from './pages/Landlord/MyListings'
import CreateListing from './pages/Landlord/CreateListing'
import EditListing from './pages/Landlord/EditListing'
import ManageImages from './pages/Landlord/ManageImages'
import ManageAvailability from './pages/Landlord/ManageAvailability'
import LandlordReservations from './pages/Landlord/LandlordReservations'

function App() {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('user')
    return savedUser ? JSON.parse(savedUser) : null
  })

  const [authPage, setAuthPage] = useState('login')
  const [studentPage, setStudentPage] = useState('dashboard')
const [landlordPage, setLandlordPage] = useState('dashboard')
const [selectedListingId, setSelectedListingId] = useState(null)

const handleLandlordNavigate = (page, listingId = null) => {
  setLandlordPage(page)
  setSelectedListingId(listingId)
}


  const handleLoginSuccess = (data) => {
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    setUser(data.user)
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setUser(null)
    setAuthPage('login')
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

  if (user.role === 'student') {
    return (
      <>
        <nav className="student-nav">
          <button onClick={() => setStudentPage('dashboard')}>
            Find Rooms
          </button>

          <button onClick={() => setStudentPage('favorites')}>
            My Favorites
          </button>

          <button onClick={() => setStudentPage('reservations')}>
            My Reservations
          </button>

          <button onClick={handleLogout}>
            Logout
          </button>
        </nav>

        {studentPage === 'favorites' ? (
          <MyFavorites />
        ) : studentPage === 'reservations' ? (
          <MyReservations />
        ) : (
          <StudentDashboard user={user} />
        )}
      </>
    )
  }

 if (user.role === 'landlord') {

  if (landlordPage === 'listings') {
    return <MyListings onNavigate={handleLandlordNavigate} />
  }

  if (landlordPage === 'create') {
    return <CreateListing onNavigate={handleLandlordNavigate} />
  }
if (landlordPage === 'edit') {
  return (
    <EditListing
      listingId={selectedListingId}
      onNavigate={handleLandlordNavigate}
    />
  )
}


if (landlordPage === 'images') {
  return (
    <ManageImages
      listingId={selectedListingId}
      onNavigate={handleLandlordNavigate}
    />
  )
}

if (landlordPage === 'availability') {
  return <ManageAvailability onNavigate={handleLandlordNavigate} />
}

if (landlordPage === 'reservations') {
  return <LandlordReservations onNavigate={handleLandlordNavigate} />
}


 return (
  <LandlordDashboard
    user={user}
    onNavigate={handleLandlordNavigate}
    onLogout={handleLogout}
  />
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
