
import { useState, useEffect, useCallback } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'
import { QRCodeCanvas } from 'qrcode.react'

const defaultBooks = [
  { id: 'default-1', title: 'Python Programming', author: 'John Zelle', category: 'Programming' },
  { id: 'default-2', title: 'Java Programming', author: 'Herbert Schildt', category: 'Programming' },
  { id: 'default-3', title: 'Head First Java', author: 'Kathy Sierra', category: 'Programming' },
  { id: 'default-4', title: 'Grokking Algorithms', author: 'Aditya Bhargava', category: 'Algorithms' },
  { id: 'default-5', title: 'Database System Concepts', author: 'Abraham Silberschatz', category: 'Database' },
  { id: 'default-6', title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', category: 'Technology' },
  { id: 'default-7', title: 'Artificial Intelligence: A Modern Approach', author: 'Stuart Russell', category: 'Artificial Intelligence' },
  { id: 'default-8', title: 'HTML and CSS', author: 'Jon Duckett', category: 'Web Development' }
]

function getSavedData(key, fallback) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return Array.isArray(saved) ? saved : fallback
  } catch {
    return fallback
  }
}

// QR Scanner Component
function QRScanner({ onScan }) {
  useEffect(() => {
    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 250, height: 250 }
      },
      false
    )

    scanner.render(
      decodedText => onScan(decodedText),
      () => {}
    )

    return () => {
      scanner.clear().catch(() => {})
    }
  }, [onScan])

  return <div id="qr-reader"></div>
}

function UserDashboard({ currentUser }) {
  const [books] = useState(() => {
    const savedBooks = getSavedData('books', [])
      .filter(book => book && typeof book === 'object')

    const existingTitles = new Set(
      savedBooks.map(book =>
        String(book?.title || '').trim().toLowerCase()
      )
    )

    const missingBooks = defaultBooks.filter(
      book => !existingTitles.has(book.title.toLowerCase())
    )

    const updatedBooks = [...savedBooks, ...missingBooks]

    localStorage.setItem('books', JSON.stringify(updatedBooks))

    return updatedBooks
  })

  const [search, setSearch] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')

  const [requests, setRequests] = useState(() =>
    getSavedData('requests', [])
      .filter(request => request && typeof request === 'object')
  )

  const [borrowedBooks, setBorrowedBooks] = useState(() =>
    getSavedData('borrowedBooks', [])
  )

  const [returnRequests, setReturnRequests] = useState(() =>
    getSavedData('returnRequests', [])
  )

  const [showScanner, setShowScanner] = useState(false)
  const [scannedBook, setScannedBook] = useState(null)
  const [scanError, setScanError] = useState('')

  const categories = [
    'All',
    ...new Set(books.map(book => book.category).filter(Boolean))
  ]

  const filteredBooks = books.filter(book => {
    const matchesSearch = String(book?.title || '')
      .toLowerCase()
      .includes(search.toLowerCase())

    const matchesCategory =
      selectedCategory === 'All' ||
      book.category === selectedCategory

    return matchesSearch && matchesCategory
  })

  const myRequests = requests.filter(
    request => request.userEmail === currentUser?.email
  )

  const pendingBooks = myRequests.filter(
    request => request.status === 'Pending'
  )

  const approvedBooks = myRequests.filter(
    request => request.status === 'Approved'
  )

  const rejectedBooks = myRequests.filter(
    request => request.status === 'Rejected'
  )

  const myBorrowedBooks = borrowedBooks.filter(
    book =>
      book.userEmail === currentUser?.email &&
      book.status === 'Borrowed'
  )

  const myReturnRequests = returnRequests.filter(
    request => request.userEmail === currentUser?.email
  )

  // QR Scanner Function
  const handleQRScan = useCallback((decodedText) => {
    try {
      const qrData = JSON.parse(decodedText)

      const foundBook = books.find(
        book =>
          String(book.id) === String(qrData.id) ||
          book.title === qrData.title
      )

      if (foundBook) {
        setScannedBook(foundBook)
        setScanError('')
        setShowScanner(false)
      } else {
        setScanError('Book not found in library!')
      }
    } catch {
      setScanError('Invalid QR Code! Please scan a LibraX book QR.')
    }
  }, [books])

  // Request Book Function
  function requestBook(book) {
    const alreadyRequested = requests.some(
      request =>
        request.bookTitle === book.title &&
        request.userEmail === currentUser?.email &&
        ['Pending', 'Approved'].includes(request.status)
    )

    const alreadyBorrowed = myBorrowedBooks.some(
      borrowed => borrowed.bookTitle === book.title
    )

    if (alreadyRequested || alreadyBorrowed) {
      alert('You have already requested or borrowed this book!')
      return
    }

    const newRequest = {
      id: Date.now(),
      bookTitle: book.title,
      userName: currentUser?.name || 'Student',
      userEmail: currentUser?.email || '',
      status: 'Pending'
    }

    const updatedRequests = [...requests, newRequest]

    setRequests(updatedRequests)

    localStorage.setItem(
      'requests',
      JSON.stringify(updatedRequests)
    )

    alert('Book request submitted successfully!')
  }

  // Return Book Function
  function returnBook(book) {
    const alreadyReturning = returnRequests.some(
      request =>
        request.borrowedId === book.id &&
        request.status === 'Pending'
    )

    if (alreadyReturning) {
      alert('Return request already submitted!')
      return
    }

    const newReturnRequest = {
      id: Date.now(),
      borrowedId: book.id,
      bookTitle: book.bookTitle,
      userName: currentUser?.name || 'Student',
      userEmail: currentUser?.email || '',
      status: 'Pending'
    }

    const updatedReturnRequests = [
      ...returnRequests,
      newReturnRequest
    ]

    setReturnRequests(updatedReturnRequests)

    localStorage.setItem(
      'returnRequests',
      JSON.stringify(updatedReturnRequests)
    )

    alert('Return request submitted successfully!')
  }

  // Book Cover Function
  function getBookCover(title) {
    if (title.trim().toLowerCase() === 'python crash course') {
      return 'https://covers.openlibrary.org/b/olid/OL34011705M-L.jpg'
    }

    return `https://covers.openlibrary.org/b/title/${encodeURIComponent(title)}-L.jpg`
  }

  return (
    <div className="user-dashboard">

      {/* Welcome Section */}
      <div className="user-hero">
        <div>
          <span className="user-tag">LIBRAX DIGITAL LIBRARY</span>
          <h1>Welcome, {currentUser?.name || 'Student'}!</h1>
          <p>Discover knowledge. Explore books. Grow every day.</p>
        </div>

        <div className="hero-book-icon">📚</div>
      </div>

      {/* Dashboard Statistics */}
      <div className="user-stats">

        <div className="user-stat-card">
          <span>📚</span>
          <h2>{books.length}</h2>
          <p>Available Books</p>
        </div>

        <div className="user-stat-card">
          <span>📋</span>
          <h2>{myRequests.length}</h2>
          <p>Total Requests</p>
        </div>

        <div className="user-stat-card">
          <span>⏳</span>
          <h2>{pendingBooks.length}</h2>
          <p>Pending Books</p>
        </div>

        <div className="user-stat-card">
          <span>✅</span>
          <h2>{approvedBooks.length}</h2>
          <p>Approved Books</p>
        </div>

        <div className="user-stat-card">
          <span>📖</span>
          <h2>{myBorrowedBooks.length}</h2>
          <p>My Borrowed Books</p>
        </div>

      </div>

      {/* QR Scanner Section */}
      <section className="user-section">

        <span className="user-section-label">
          QR BOOK SCANNER
        </span>

        <h2>Scan Book QR Code 📷</h2>

        <p>Scan a book QR code to identify the book.</p>

        <button
          className="user-request-button"
          onClick={() => {
            setScannedBook(null)
            setScanError('')
            setShowScanner(!showScanner)
          }}
        >
          {showScanner ? 'Close Scanner' : 'Open QR Scanner'}
        </button>

        {showScanner && (
          <div style={{ maxWidth: '400px', margin: '20px auto' }}>
            <QRScanner onScan={handleQRScan} />
          </div>
        )}

        {scanError && (
          <p style={{ color: 'red' }}>{scanError}</p>
        )}

        {scannedBook && (
          <div className="my-request-card">

            <div className="request-book-icon">📕</div>

            <div className="request-book-info">
              <h3>{scannedBook.title}</h3>
              <p>Author: {scannedBook.author}</p>
              <p>Category: {scannedBook.category}</p>

              <button
                className="user-request-button"
                onClick={() => requestBook(scannedBook)}
              >
                Request This Book
              </button>
            </div>

          </div>
        )}

      </section>

      {/* Available Books with Separate QR Codes */}
      <section className="user-section">

        <span className="user-section-label">
          EXPLORE LIBRARY
        </span>

        <h2>Available Books</h2>

        <p>Find your next favourite book.</p>

        <input
          className="book-search"
          type="text"
          placeholder="🔍 Search books by title..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />

        <select
          className="book-search"
          value={selectedCategory}
          onChange={e => setSelectedCategory(e.target.value)}
        >
          {categories.map(category => (
            <option key={category} value={category}>
              {category === 'All' ? 'All Categories' : category}
            </option>
          ))}
        </select>

        <div className="user-book-grid">

          {filteredBooks.length === 0 ? (
            <p className="user-empty">No books found.</p>
          ) : (

            filteredBooks.map(book => (

              <div className="user-book-card" key={book.id}>

                <div className="user-book-cover">
                  <img
                    src={getBookCover(String(book.title || ''))}
                    alt={book.title || 'Book cover'}
                    onError={e => {
                      e.currentTarget.style.display = 'none'

                      if (e.currentTarget.nextElementSibling) {
                        e.currentTarget.nextElementSibling.style.display = 'flex'
                      }
                    }}
                  />

                  <div className="book-cover-fallback">
                    📚
                    <span>{book.title}</span>
                  </div>
                </div>

                <div className="user-book-info">
                  <h3>{book.title}</h3>
                  <p>✍️ {book.author}</p>
                  <span>{book.category}</span>
                </div>

                {/* Unique QR Code for Each Book */}
                <div style={{
                  textAlign: 'center',
                  padding: '15px',
                  margin: '10px'
                }}>

                  <h4>Book QR Code</h4>

                  <QRCodeCanvas
                    value={JSON.stringify({
                      id: book.id,
                      title: book.title,
                      author: book.author,
                      category: book.category
                    })}
                    size={130}
                    level="H"
                    includeMargin={true}
                  />

                  <p>Scan to identify this book</p>

                </div>

                <button
                  className="user-request-button"
                  onClick={() => requestBook(book)}
                >
                  Request Book →
                </button>

              </div>

            ))
          )}

        </div>

      </section>

      {/* My Borrowed Books */}
      <section className="user-section">

        <span className="user-section-label">
          YOUR BOOKS
        </span>

        <h2>My Borrowed Books 📚</h2>

        <p>Books approved by the library admin.</p>

        <div className="my-request-list">

          {myBorrowedBooks.length === 0 ? (
            <p className="user-empty">
              You have no borrowed books yet.
            </p>
          ) : (

            myBorrowedBooks.map(book => {

              const returnRequest = myReturnRequests.find(
                request =>
                  request.borrowedId === book.id &&
                  request.status === 'Pending'
              )

              const rejectedReturn = myReturnRequests.find(
                request =>
                  request.borrowedId === book.id &&
                  request.status === 'Rejected'
              )

              return (
                <div className="my-request-card" key={book.id}>

                  <div className="request-book-icon">📕</div>

                  <div className="request-book-info">
                    <h3>{book.bookTitle}</h3>
                    <p>Borrow Date: {book.borrowDate}</p>

                    {returnRequest ? (
                      <p style={{ color: 'orange' }}>
                        Return Status: Pending
                      </p>
                    ) : (
                      <button
                        className="user-request-button"
                        onClick={() => returnBook(book)}
                      >
                        {rejectedReturn
                          ? 'Request Return Again'
                          : 'Return Book'}
                      </button>
                    )}
                  </div>

                </div>
              )
            })
          )}

        </div>

      </section>

      {/* My Book Requests */}
      <section className="user-section">

        <span className="user-section-label">
          YOUR ACTIVITY
        </span>

        <h2>My Book Requests</h2>

        <p>Track the status of your book requests.</p>

        <div className="my-request-list">

          {myRequests.length === 0 ? (

            <p className="user-empty">
              You have not requested any books yet.
            </p>

          ) : (

            myRequests.map(request => (

              <div className="my-request-card" key={request.id}>

                <div className="request-book-icon">📕</div>

                <div className="request-book-info">
                  <h3>{request.bookTitle}</h3>
                  <p>Request Status</p>
                </div>

                <span
                  className={`request-status ${
                    request.status === 'Approved'
                      ? 'status-approved'
                      : request.status === 'Rejected'
                      ? 'status-rejected'
                      : 'status-pending'
                  }`}
                >
                  {request.status}
                </span>

              </div>

            ))

          )}

        </div>

      </section>

      {/* My Return Requests */}
      <section className="user-section">

        <h2>My Return Requests</h2>

        {myReturnRequests.length === 0 ? (
          <p className="user-empty">
            No return requests yet.
          </p>
        ) : (
          myReturnRequests.map(request => (
            <div className="my-request-card" key={request.id}>
              <h3>{request.bookTitle}</h3>
              <p>Return Status: {request.status}</p>
            </div>
          ))
        )}

      </section>

      {/* Footer */}
      <div className="user-footer">
        <p>📚 LibraX — Your Gateway to Knowledge</p>
      </div>

    </div>
  )
}

export default UserDashboard
