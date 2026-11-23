function LandlordDashboard({ user, onNavigate, onLogout }) {
  return (
    <div className="landlord-dashboard">
      <header>
        <div>
          <h1>Landlord Dashboard</h1>
          <p>Welcome, {user.full_name}</p>
        </div>

        <button onClick={onLogout}>Logout</button>
      </header>

      <main>
        <h2>Manage Your Properties</h2>
        <p>Manage your accommodation listings and reservations.</p>

        <div className="landlord-menu">
          <button onClick={() => onNavigate('listings')}>
            My Listings
          </button>

          <button onClick={() => onNavigate('create')}>
            Create Listing
          </button>

          <button onClick={() => onNavigate('availability')}>
            Manage Availability
          </button>

          <button onClick={() => onNavigate('reservations')}>
            Reservation Requests
          </button>
        </div>
      </main>
    </div>
  )
}

export default LandlordDashboard