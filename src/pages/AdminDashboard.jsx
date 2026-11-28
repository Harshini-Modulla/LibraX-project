
import { useState } from 'react'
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

function AdminDashboard() {
  const [books, setBooks] = useState(() => {
    const savedBooks = getSavedData('books', [])

    const existingTitles = new Set(
      savedBooks.map(book => String(book.title || '').trim().toLowerCase())
    )

    const missingBooks = defaultBooks.filter(
      book => !existingTitles.has(book.title.toLowerCase())
    )

    const updatedBooks = [...savedBooks, ...missingBooks]
    localStorage.setItem('books', JSON.stringify(updatedBooks))

    return updatedBooks
  })

  const [requests, setRequests] = useState(() =>
    getSavedData('requests', [])
  )

  const [borrowedBooks, setBorrowedBooks] = useState(() =>
    getSavedData('borrowedBooks', [])
  )

  const [returnRequests, setReturnRequests] = useState(() =>
    getSavedData('returnRequests', [])
  )

  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [category, setCategory] = useState('')
  const [visibleQR, setVisibleQR] = useState(null)

  function addBook(e) {
    e.preventDefault()

    const newBook = {
      id: Date.now(),
      title: title.trim(),
      author: author.trim(),
      category: category.trim()
    }

    const updatedBooks = [...books, newBook]
    setBooks(updatedBooks)
    localStorage.setItem('books', JSON.stringify(updatedBooks))

    setTitle('')
    setAuthor('')
    setCategory('')

    alert('Book added successfully!')
  }

  function deleteBook(id) {
    const updatedBooks = books.filter(book => book.id !== id)

    setBooks(updatedBooks)
    localStorage.setItem('books', JSON.stringify(updatedBooks))

    if (visibleQR === id) setVisibleQR(null)
  }

  function updateRequest(id, status) {
    const request = requests.find(item => item.id === id)

    if (!request || request.status !== 'Pending') return

    const updatedRequests = requests.map(item =>
      item.id === id ? { ...item, status } : item
    )

    setRequests(updatedRequests)
    localStorage.setItem('requests', JSON.stringify(updatedRequests))

    if (status === 'Approved') {
      const alreadyBorrowed = borrowedBooks.some(
        item => item.requestId === id
      )

      if (!alreadyBorrowed) {
        const newBorrowedBook = {
          id: Date.now(),
          requestId: id,
          bookTitle: request.bookTitle,
          userName: request.userName,
          userEmail: request.userEmail,
          borrowDate: new Date().toLocaleDateString(),
          status: 'Borrowed'
        }

        const updatedBorrowed = [...borrowedBooks, newBorrowedBook]

        setBorrowedBooks(updatedBorrowed)
        localStorage.setItem(
          'borrowedBooks',
          JSON.stringify(updatedBorrowed)
        )
      }
    }
  }

  function updateReturnRequest(id, status) {
    const returnRequest = returnRequests.find(
      item => item.id === id
    )

    if (!returnRequest || returnRequest.status !== 'Pending') return

    const updatedReturnRequests = returnRequests.map(item =>
      item.id === id ? { ...item, status } : item
    )

    setReturnRequests(updatedReturnRequests)
    localStorage.setItem(
      'returnRequests',
      JSON.stringify(updatedReturnRequests)
    )

    if (status === 'Approved') {
      const updatedBorrowed = borrowedBooks.map(book =>
        book.id === returnRequest.borrowedId
          ? { ...book, status: 'Returned' }
          : book
      )

      setBorrowedBooks(updatedBorrowed)
      localStorage.setItem(
        'borrowedBooks',
        JSON.stringify(updatedBorrowed)
      )
    }
  }

  function getQRData(book) {
    return JSON.stringify({
      id: book.id,
      title: book.title,
      author: book.author,
      category: book.category
    })
  }

  return (
    <div className="admin-dashboard">
      <h2>Admin Dashboard</h2>
      <p>Manage your library books here.</p>

      <h3>Add New Book</h3>

      <form onSubmit={addBook}>
        <input
          type="text"
          placeholder="Book Title"
          value={title}
          onChange={e => setTitle(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Author Name"
          value={author}
          onChange={e => setAuthor(e.target.value)}
          required
        />

        <input
          type="text"
          placeholder="Category"
          value={category}
          onChange={e => setCategory(e.target.value)}
          required
        />

        <button type="submit">Add Book</button>
      </form>

      <h3>Available Books ({books.length})</h3>

      {books.length === 0 ? (
        <p>No books available.</p>
      ) : (
        books.map(book => (
          <div key={book.id}>
            <h4>{book.title}</h4>
            <p>Author: {book.author}</p>
            <p>Category: {book.category}</p>

            <button onClick={() => deleteBook(book.id)}>
              Delete
            </button>

            <button
              onClick={() =>
                setVisibleQR(visibleQR === book.id ? null : book.id)
              }
            >
              {visibleQR === book.id ? 'Hide QR' : 'Show QR'}
            </button>

            {visibleQR === book.id && (
              <div>
                <h4>Book QR Code</h4>
                <QRCodeCanvas
                  value={getQRData(book)}
                  size={180}
                  level="H"
                />
                <p>Scan this QR code to view book details.</p>
              </div>
            )}
          </div>
        ))
      )}

      <hr />

      <h3>Book Requests ({requests.length})</h3>

      {requests.length === 0 ? (
        <p>No book requests yet.</p>
      ) : (
        requests.map(request => (
          <div key={request.id}>
            <h4>{request.bookTitle}</h4>
            <p>Student Name: {request.userName || 'Not available'}</p>
            <p>Student Email: {request.userEmail || 'Not available'}</p>
            <p>Status: {request.status}</p>

            {request.status === 'Pending' && (
              <>
                <button onClick={() => updateRequest(request.id, 'Approved')}>
                  Approve
                </button>

                <button onClick={() => updateRequest(request.id, 'Rejected')}>
                  Reject
                </button>
              </>
            )}
          </div>
        ))
      )}

      <hr />

      <h3>Borrowed Books ({borrowedBooks.filter(book => book.status === 'Borrowed').length})</h3>

      {borrowedBooks.length === 0 ? (
        <p>No borrowed books yet.</p>
      ) : (
        borrowedBooks.map(book => (
          <div key={book.id}>
            <h4>{book.bookTitle}</h4>
            <p>Student: {book.userName}</p>
            <p>Email: {book.userEmail}</p>
            <p>Borrow Date: {book.borrowDate}</p>
            <p>Status: {book.status}</p>
          </div>
        ))
      )}

      <hr />

      <h3>Return Requests ({returnRequests.length})</h3>

      {returnRequests.length === 0 ? (
        <p>No return requests yet.</p>
      ) : (
        returnRequests.map(request => (
          <div key={request.id}>
            <h4>{request.bookTitle}</h4>
            <p>Student: {request.userName}</p>
            <p>Email: {request.userEmail}</p>
            <p>Status: {request.status}</p>

            {request.status === 'Pending' && (
              <>
                <button
                  onClick={() => updateReturnRequest(request.id, 'Approved')}
                >
                  Approve Return
                </button>

                <button
                  onClick={() => updateReturnRequest(request.id, 'Rejected')}
                >
                  Reject Return
                </button>
              </>
            )}
          </div>
        ))
      )}
    </div>
  )
}

export default AdminDashboard
