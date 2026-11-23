import { useEffect, useState } from 'react'

function ManageImages({ listingId, onNavigate }) {
  const [images, setImages] = useState([])
  const [selectedFiles, setSelectedFiles] = useState([])
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [message, setMessage] = useState('')

  const fetchImages = async () => {
    try {
      const token = localStorage.getItem('token')

      const response = await fetch(
        'http://localhost:5000/api/landlord/images/${listingId}',
        {
          headers: {
            Authorization: 'Bearer ${token}'
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to load images')
      }

      setImages(data.images || [])
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchImages()
  }, [listingId])

  const handleUpload = async (e) => {
    e.preventDefault()

    if (selectedFiles.length === 0) {
      setMessage('Please select at least one image.')
      return
    }

    setUploading(true)
    setMessage('')

    try {
      const token = localStorage.getItem('token')
      const formData = new FormData()

      selectedFiles.forEach((file) => {
        formData.append('images', file)
      })

      const response = await fetch(
        'http://localhost:5000/api/landlord/images/${listingId}',
        {
          method: 'POST',
          headers: {
            Authorization: 'Bearer ${token}'
          },
          body: formData
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to upload images')
      }

      setMessage('Images uploaded successfully!')
      setSelectedFiles([])
      e.target.reset()
      await fetchImages()
    } catch (error) {
      setMessage(error.message)
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async (imageId) => {
    const confirmed = window.confirm('Are you sure you want to delete this photo?')

    if (!confirmed) return

    try {
      const token = localStorage.getItem('token')

      const response = await fetch(
        'http://localhost:5000/api/landlord/images/${listingId}/${imageId}',
        {
          method: 'DELETE',
          headers: {
            Authorization: 'Bearer ${token}'
          }
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || 'Failed to delete image')
      }

      setMessage('Photo deleted successfully!')
      await fetchImages()
    } catch (error) {
      setMessage(error.message)
    }
  }

  return (
    <div className="landlord-page">
      <h1>Manage Listing Photos</h1>

      <button onClick={() => onNavigate('listings')}>
        Back to My Listings
      </button>

      <h2>Upload Photos</h2>

      <form onSubmit={handleUpload}>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => setSelectedFiles(Array.from(e.target.files))}
        />

        <p>Maximum 10 photos per upload. Each photo must be 5 MB or less.</p>

        <button type="submit" disabled={uploading}>
          {uploading ? 'Uploading...' : 'Upload Photos'}
        </button>
      </form>

      {message && <p>{message}</p>}

      <h2>Your Photos</h2>

      {loading && <p>Loading photos...</p>}

      {!loading && images.length === 0 && (
        <p>No photos uploaded yet.</p>
      )}

      <div className="images-container">
        {images.map((image) => (
          <div className="image-card" key={image.image_id}>
            <img
              src={'http://localhost:5000${image.image_url}'}
              alt="Property"
              width="200"
            />

            <button onClick={() => handleDelete(image.image_id)}>
              Delete Photo
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

export default ManageImages