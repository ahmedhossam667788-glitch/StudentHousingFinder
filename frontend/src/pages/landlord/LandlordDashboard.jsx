
import { useEffect, useState } from 'react'
import {
  getLandlordListings,
  createLandlordListing,
  updateLandlordListing,
  getListingImages,
  uploadListingImages,
  deleteListingImage,
  getListingAvailability,
  updateListingAvailability,
  addUnavailablePeriod,
  deleteUnavailablePeriod,
} from '../../api/landlordApi'

function LandlordDashboard({ user }) {
  const token = localStorage.getItem('token')

  const emptyForm = {
    title: '',
    description: '',
    address: '',
    city: 'Cairo',
    price: '',
    gender_policy: 'any',
    latitude: '',
    longitude: '',
    house_rules: '',
  }

  const [listings, setListings] = useState([])
  const [notifications, setNotifications] = useState([])
  const [notificationsLoading, setNotificationsLoading] = useState(false)
  const [form, setForm] = useState(emptyForm)
  const [editingId, setEditingId] = useState(null)
  const [showForm, setShowForm] = useState(false)

  const [selectedListing, setSelectedListing] = useState(null)
  const [images, setImages] = useState([])
  const [selectedFiles, setSelectedFiles] = useState([])

  const [availability, setAvailability] = useState(null)
  const [unavailablePeriods, setUnavailablePeriods] = useState([])
  const [periodForm, setPeriodForm] = useState({
    start_date: '',
    end_date: '',
    reason: '',
  })

  const [activeSection, setActiveSection] = useState(null)

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  const loadListings = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getLandlordListings(token)
      setListings(data.listings || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load listings')
    } finally {
      setLoading(false)
    }
  }

  const loadNotifications = async () => {
    try {
      setNotificationsLoading(true)

      const response = await fetch('http://localhost:5000/api/notifications', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load notifications')
      }

      setNotifications(data.notifications || [])
    } catch (err) {
      console.error('Load notifications error:', err.message)
    } finally {
      setNotificationsLoading(false)
    }
  }

  useEffect(() => {
    loadListings()
    loadNotifications()
  }, [])

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const data = {
        ...form,
        price: Number(form.price),
        latitude: Number(form.latitude),
        longitude: Number(form.longitude),
      }

      if (editingId) {
        await updateLandlordListing(editingId, data, token)
        setMessage('Listing updated successfully')
      } else {
        await createLandlordListing(data, token)
        setMessage('Listing created successfully')
      }

      setForm(emptyForm)
      setEditingId(null)
      setShowForm(false)

      await loadListings()
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save listing')
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (listing) => {
    setError('')
    setMessage('')

    setForm({
      title: listing.title || '',
      description: listing.description || '',
      address: listing.address || '',
      city: listing.city || 'Cairo',
      price: listing.price ?? '',
      gender_policy: listing.gender_policy || 'any',
      latitude: listing.latitude ?? '',
      longitude: listing.longitude ?? '',
      house_rules: listing.house_rules || '',
    })

    setEditingId(listing.listing_id)
    setShowForm(true)
    setActiveSection(null)
    setSelectedListing(null)
  }

  const closeForm = () => {
    setForm(emptyForm)
    setEditingId(null)
    setShowForm(false)
  }

  const handleShowImages = async (listing) => {
    try {
      setError('')
      setMessage('')
      setSelectedListing(listing)
      setActiveSection('images')
      setSelectedFiles([])
      setImages([])

      const data = await getListingImages(listing.listing_id, token)
      setImages(data.images || [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load images')
    }
  }

  const handleUpload = async () => {
    if (!selectedFiles.length || !selectedListing) return

    try {
      setSaving(true)
      setError('')
      setMessage('')

      await uploadListingImages(
        selectedListing.listing_id,
        selectedFiles,
        token
      )

      const data = await getListingImages(selectedListing.listing_id, token)
      setImages(data.images || [])
      setSelectedFiles([])

      setMessage('Images uploaded successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to upload images')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteImage = async (imageId) => {
    if (!window.confirm('Are you sure you want to delete this image?')) return

    try {
      setSaving(true)
      setError('')
      setMessage('')

      await deleteListingImage(selectedListing.listing_id, imageId, token)

      const data = await getListingImages(selectedListing.listing_id, token)
      setImages(data.images || [])

      setMessage('Image deleted successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete image')
    } finally {
      setSaving(false)
    }
  }

  const handleShowAvailability = async (listing) => {
    try {
      setError('')
      setMessage('')
      setSelectedListing(listing)
      setActiveSection('availability')
      setAvailability(null)
      setUnavailablePeriods([])

      const data = await getListingAvailability(listing.listing_id, token)

      setAvailability(data.is_available)
      setUnavailablePeriods(
        data.periods || data.unavailable_periods || []
      )
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load availability')
    }
  }

  const handleToggleAvailability = async () => {
    if (!selectedListing || availability === null) return

    try {
      setSaving(true)
      setError('')
      setMessage('')

      const newValue = !availability

      await updateListingAvailability(
        selectedListing.listing_id,
        newValue,
        token
      )

      setAvailability(newValue)
      setMessage(newValue ? 'Room is now available' : 'Room is now unavailable')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update availability')
    } finally {
      setSaving(false)
    }
  }

  const handlePeriodChange = (e) => {
    setPeriodForm({
      ...periodForm,
      [e.target.name]: e.target.value,
    })
  }

  const handleAddPeriod = async (e) => {
    e.preventDefault()

    if (!selectedListing) return

    if (periodForm.end_date < periodForm.start_date) {
      setError('End date cannot be before start date')
      return
    }

    try {
      setSaving(true)
      setError('')
      setMessage('')

      await addUnavailablePeriod(
        selectedListing.listing_id,
        periodForm,
        token
      )

      const data = await getListingAvailability(
        selectedListing.listing_id,
        token
      )

      setUnavailablePeriods(
        data.periods || data.unavailable_periods || []
      )

      setPeriodForm({
        start_date: '',
        end_date: '',
        reason: '',
      })

      setMessage('Unavailable period added successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add period')
    } finally {
      setSaving(false)
    }
  }

  const handleDeletePeriod = async (periodId) => {
    if (!window.confirm('Delete this unavailable period?')) return

    try {
      setSaving(true)
      setError('')
      setMessage('')

      await deleteUnavailablePeriod(
        selectedListing.listing_id,
        periodId,
        token
      )

      const data = await getListingAvailability(
        selectedListing.listing_id,
        token
      )

      setUnavailablePeriods(
        data.periods || data.unavailable_periods || []
      )

      setMessage('Unavailable period deleted successfully')
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete period')
    } finally {
      setSaving(false)
    }
  }
  const markNotificationAsRead = async (notificationId) => {
  try {
    const response = await fetch(
      `http://localhost:5000/api/notifications/${notificationId}/read`,
      {
        method: 'PATCH',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    )

    const data = await response.json()

    if (!response.ok) {
      throw new Error(data.message || 'Failed to mark notification as read')
    }

    setNotifications((previousNotifications) =>
      previousNotifications.map((notification) =>
        notification.notification_id === notificationId
          ? { ...notification, is_read: true }
          : notification
      )
    )
  } catch (err) {
    console.error('Mark notification as read error:', err.message)
  }
}

  const closeManager = () => {
    setSelectedListing(null)
    setActiveSection(null)
    setImages([])
    setSelectedFiles([])
    setAvailability(null)
    setUnavailablePeriods([])
    setError('')
    setMessage('')
  }

  const approvedCount = listings.filter(
    (listing) => listing.status === 'approved'
  ).length

  const pendingCount = listings.filter(
    (listing) => listing.status === 'pending'
  ).length

  const rejectedCount = listings.filter(
    (listing) => listing.status === 'rejected'
  ).length

  const getStatusLabel = (status) => {
    const labels = {
      approved: 'Approved',
      pending: 'Pending Review',
      rejected: 'Rejected',
    }

    return labels[status] || status || 'Unknown'
  }

  if (loading) {
    return (
      <main className="landlord-dashboard-page">
        <div className="landlord-loading">
          <div className="loading-spinner"></div>
          <p>Loading your rooms...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="landlord-dashboard-page">

      <section className="landlord-welcome">
        <div>
          <span className="landlord-eyebrow">LANDLORD SPACE</span>
          <h1>Welcome back, {user?.full_name || 'Landlord'}!</h1>
          <p>
            Manage your room listings, photos, and availability
            from one place.
          </p>
        </div>

        <button
          className="landlord-add-button"
          onClick={() => {
            closeManager()
            closeForm()
            setShowForm(true)
          }}
        >
          + Add New Room
        </button>
      </section>

      {error && (
        <div className="landlord-alert landlord-alert-error">
          ⚠️ {error}
        </div>
      )}

      {message && (
        <div className="landlord-alert landlord-alert-success">
          ✓ {message}
        </div>
      )}

      <section className="landlord-panel">
        <div className="landlord-panel-heading">
          <div>
            <span className="landlord-eyebrow">UPDATES</span>
            <h2>
              Notifications (
              {notifications.filter((notification) => !notification.is_read).length}{' '}
              unread)
            </h2>
            <p>Updates about your room listings and admin decisions.</p>
          </div>

          <button
            className="landlord-manage-button"
            onClick={loadNotifications}
            disabled={notificationsLoading}
          >
            {notificationsLoading ? 'Refreshing...' : '↻ Refresh'}
          </button>
        </div>

        {notificationsLoading && notifications.length === 0 ? (
          <p>Loading notifications...</p>
        ) : notifications.length > 0 ? (
          <div className="landlord-period-list">
            {notifications.map((notification) => (
              <article
                key={notification.notification_id}
                className="landlord-period-card"
              >
                <div>
                  <strong>{notification.title}</strong>
                  <p>{notification.message}</p>
                  <small>
                    {new Date(notification.created_at).toLocaleString()}
                  </small>
                </div>

             <div className="landlord-notification-actions">
  <span
    className={`landlord-availability-badge ${
      notification.is_read ? 'available' : 'unavailable'
    }`}
  >
    {notification.is_read ? 'Read' : 'New'}
  </span>

  {!notification.is_read && (
    <button
      type="button"
      className="landlord-manage-button"
      onClick={() =>
        markNotificationAsRead(notification.notification_id)
      }
    >
      Mark as Read
    </button>
  )}
</div>
              </article>
            ))}
          </div>
        ) : (
          <div className="landlord-empty-state">
            <span>🔔</span>
            <p>You don't have any notifications yet.</p>
          </div>
        )}
      </section>

      <section className="landlord-stats">
        <article className="landlord-stat-card">
          <div className="landlord-stat-icon purple">⌂</div>
          <div>
            <p>Total Rooms</p>
            <h3>{listings.length}</h3>
          </div>
        </article>

        <article className="landlord-stat-card">
          <div className="landlord-stat-icon green">✓</div>
          <div>
            <p>Approved</p>
            <h3>{approvedCount}</h3>
          </div>
        </article>

        <article className="landlord-stat-card">
          <div className="landlord-stat-icon orange">◷</div>
          <div>
            <p>Pending Review</p>
            <h3>{pendingCount}</h3>
          </div>
        </article>

        <article className="landlord-stat-card">
          <div className="landlord-stat-icon red">✕</div>
          <div>
            <p>Rejected</p>
            <h3>{rejectedCount}</h3>
          </div>
        </article>
      </section>

      {showForm && (
        <section className="landlord-panel">
          <div className="landlord-panel-heading">
            <div>
              <span className="landlord-eyebrow">ROOM DETAILS</span>
              <h2>{editingId ? 'Edit Room Listing' : 'Create New Listing'}</h2>
              <p>Enter the information about your room.</p>
            </div>

            <button className="landlord-close-button" onClick={closeForm}>
              ✕
            </button>
          </div>

          <form className="landlord-listing-form" onSubmit={handleSubmit}>
            <div className="landlord-form-grid">
              <div className="landlord-field">
                <label>Room Title *</label>
                <input
                  name="title"
                  placeholder="e.g. Furnished room near BUE"
                  value={form.title}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="landlord-field">
                <label>Monthly Price (EGP) *</label>
                <input
                  name="price"
                  type="number"
                  min="1"
                  placeholder="Monthly price"
                  value={form.price}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="landlord-field landlord-field-full">
                <label>Description</label>
                <textarea
                  name="description"
                  placeholder="Describe the room and its facilities..."
                  value={form.description}
                  onChange={handleChange}
                  rows="4"
                />
              </div>

              <div className="landlord-field landlord-field-full">
                <label>Address *</label>
                <input
                  name="address"
                  placeholder="Full address"
                  value={form.address}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="landlord-field">
                <label>City *</label>
                <input
                  name="city"
                  placeholder="City"
                  value={form.city}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="landlord-field">
                <label>Gender Policy *</label>
                <select
                  name="gender_policy"
                  value={form.gender_policy}
                  onChange={handleChange}
                >
                  <option value="any">Any</option>
                  <option value="male">Male only</option>
                  <option value="female">Female only</option>
                </select>
              </div>

              <div className="landlord-field">
                <label>Latitude *</label>
                <input
                  name="latitude"
                  type="number"
                  step="any"
                  placeholder="e.g. 29.9753"
                  value={form.latitude}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="landlord-field">
                <label>Longitude *</label>
                <input
                  name="longitude"
                  type="number"
                  step="any"
                  placeholder="e.g. 31.2820"
                  value={form.longitude}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="landlord-field landlord-field-full">
                <label>House Rules</label>
                <textarea
                  name="house_rules"
                  placeholder="Enter house rules..."
                  value={form.house_rules}
                  onChange={handleChange}
                  rows="3"
                />
              </div>
            </div>

            <div className="landlord-form-actions">
              <button type="button" className="landlord-cancel-button" onClick={closeForm}>
                Cancel
              </button>

              <button type="submit" className="landlord-save-button" disabled={saving}>
                {saving
                  ? 'Saving...'
                  : editingId
                    ? 'Update Listing'
                    : 'Create Listing'}
              </button>
            </div>
          </form>
        </section>
      )}

      {selectedListing && activeSection === 'images' && (
        <section className="landlord-panel">
          <div className="landlord-panel-heading">
            <div>
              <span className="landlord-eyebrow">MEDIA MANAGEMENT</span>
              <h2>Manage Images</h2>
              <p>{selectedListing.title}</p>
            </div>

            <button className="landlord-close-button" onClick={closeManager}>
              ✕
            </button>
          </div>

          <div className="landlord-upload-area">
            <div className="landlord-upload-icon">☁</div>
            <h3>Upload Room Photos</h3>
            <p>JPEG, PNG or WebP. Maximum 5 images per upload, 5 MB per image.</p>

            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) =>
                setSelectedFiles(Array.from(e.target.files || []))
              }
            />

            {selectedFiles.length > 0 && (
              <p>{selectedFiles.length} file(s) selected</p>
            )}

            <button
              className="landlord-save-button"
              onClick={handleUpload}
              disabled={saving || !selectedFiles.length}
            >
              {saving ? 'Uploading...' : 'Upload Images'}
            </button>
          </div>

          <h3 className="landlord-subheading">Uploaded Images ({images.length})</h3>

          {images.length > 0 ? (
            <div className="landlord-images-grid">
              {images.map((image) => (
                <div key={image.image_id} className="landlord-image-card">
                  <img src={image.image_url} alt={selectedListing.title} />

                  <button
                    onClick={() => handleDeleteImage(image.image_id)}
                    disabled={saving}
                  >
                    Delete Image
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="landlord-empty-state">
              <span>🖼️</span>
              <p>No images uploaded yet.</p>
            </div>
          )}
        </section>
      )}

      {selectedListing && activeSection === 'availability' && (
        <section className="landlord-panel">
          <div className="landlord-panel-heading">
            <div>
              <span className="landlord-eyebrow">BOOKING SETTINGS</span>
              <h2>Manage Availability</h2>
              <p>{selectedListing.title}</p>
            </div>

            <button className="landlord-close-button" onClick={closeManager}>
              ✕
            </button>
          </div>

          {availability !== null ? (
            <div className="landlord-availability-box">
              <div>
                <h3>Current Room Status</h3>
                <p>
                  This room is currently{' '}
                  <strong>{availability ? 'Available' : 'Unavailable'}</strong>.
                </p>
              </div>

              <span className={`landlord-availability-badge ${availability ? 'available' : 'unavailable'}`}>
                {availability ? '● Available' : '● Unavailable'}
              </span>

              <button
                className="landlord-save-button"
                onClick={handleToggleAvailability}
                disabled={saving}
              >
                {saving
                  ? 'Updating...'
                  : availability
                    ? 'Mark as Unavailable'
                    : 'Mark as Available'}
              </button>
            </div>
          ) : (
            <p>Loading availability...</p>
          )}

          <div className="landlord-period-section">
            <h3>Add Unavailable Period</h3>
            <p>Block specific dates when the room cannot be reserved.</p>

            <form className="landlord-period-form" onSubmit={handleAddPeriod}>
              <div className="landlord-field">
                <label>Start Date *</label>
                <input
                  type="date"
                  name="start_date"
                  value={periodForm.start_date}
                  onChange={handlePeriodChange}
                  required
                />
              </div>

              <div className="landlord-field">
                <label>End Date *</label>
                <input
                  type="date"
                  name="end_date"
                  value={periodForm.end_date}
                  onChange={handlePeriodChange}
                  required
                />
              </div>

              <div className="landlord-field">
                <label>Reason</label>
                <input
                  name="reason"
                  placeholder="e.g. Maintenance"
                  value={periodForm.reason}
                  onChange={handlePeriodChange}
                />
              </div>

              <button type="submit" className="landlord-save-button" disabled={saving}>
                {saving ? 'Saving...' : '+ Add Period'}
              </button>
            </form>
          </div>

          <div className="landlord-period-section">
            <h3>Unavailable Periods ({unavailablePeriods.length})</h3>

            {unavailablePeriods.length > 0 ? (
              <div className="landlord-period-list">
                {unavailablePeriods.map((period) => (
                  <article
                    key={period.period_id || period.id}
                    className="landlord-period-card"
                  >
                    <div>
                      <strong>
                        {period.start_date} — {period.end_date}
                      </strong>
                      <p>{period.reason || 'No reason specified'}</p>
                    </div>

                    <button
                      onClick={() =>
                        handleDeletePeriod(period.period_id || period.id)
                      }
                      disabled={saving}
                    >
                      Delete
                    </button>
                  </article>
                ))}
              </div>
            ) : (
              <div className="landlord-empty-state">
                <span>📅</span>
                <p>No unavailable periods registered.</p>
              </div>
            )}
          </div>
        </section>
      )}

      <section className="landlord-listings-section">
        <div className="landlord-listings-heading">
          <div>
            <span className="landlord-eyebrow">YOUR PROPERTIES</span>
            <h2>My Room Listings</h2>
            <p>View and manage all the rooms you have listed.</p>
          </div>

          <span className="landlord-listing-count">
            {listings.length} Rooms
          </span>
        </div>

        {listings.length > 0 ? (
          <div className="landlord-listings-grid">
            {listings.map((listing) => (
              <article className="landlord-listing-card" key={listing.listing_id}>
                <div className="landlord-listing-card-top">
                  <div className="landlord-room-icon">⌂</div>

                  <span className={`landlord-status-badge ${listing.status}`}>
                    {getStatusLabel(listing.status)}
                  </span>
                </div>

                <h3>{listing.title}</h3>

                <p className="landlord-listing-description">
                  {listing.description || 'No description provided.'}
                </p>

                <div className="landlord-listing-price">
                  <strong>{Number(listing.price).toLocaleString()} EGP</strong>
                  <span>/ month</span>
                </div>

                <div className="landlord-listing-info">
                  <p>📍 {listing.address}, {listing.city}</p>
                  <p>👥 Gender policy: {listing.gender_policy}</p>
                </div>

                <div className="landlord-listing-actions">
                  <button
                    className="landlord-edit-button"
                    onClick={() => handleEdit(listing)}
                  >
                    Edit Details
                  </button>

                  <button
                    className="landlord-manage-button"
                    onClick={() => handleShowImages(listing)}
                  >
                    🖼 Images
                  </button>

                  <button
                    className="landlord-manage-button"
                    onClick={() => handleShowAvailability(listing)}
                  >
                    📅 Availability
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="landlord-empty-state landlord-no-listings">
            <span>🏠</span>
            <h3>No Rooms Yet</h3>
            <p>You haven't added any rooms. Create your first listing to get started.</p>
            <button
              className="landlord-save-button"
              onClick={() => setShowForm(true)}
            >
              + Add Your First Room
            </button>
          </div>
        )}
      </section>
    </main>
  )
}

export default LandlordDashboard
