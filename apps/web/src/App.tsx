import { useEffect, useState, type FormEvent } from 'react'
import AuthPanel from './components/authpanel'
import './App.css'

type WorkRequest = {
  id: string
  title: string
  workersRequired: number
  location: string
  workDate: string
  dailyPay: number
  prerequisites: string[]

}

type NewWorkRequest = Omit<WorkRequest, 'id'>

type FormValues = {
  title: string
  workersRequired: string
  location: string
  workDate: string
  dailyPay: string
  prerequisites: string
  
}

const emptyForm: FormValues = {
  title: '',
  workersRequired: '',
  location: '',
  workDate: '',
  dailyPay: '',
  prerequisites: '',
  
}

function App() {
  const [requests, setRequests] = useState<WorkRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [form, setForm] = useState<FormValues>(emptyForm)

  useEffect(() => {
    async function loadRequests() {
      try {
        const response = await fetch('/api/work-requests')
        if (!response.ok) {
          throw new Error(`Request failed (${response.status})`)
        }
        const data: WorkRequest[] = await response.json()
        setRequests(data)
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Could not load requests')
      } finally {
        setLoading(false)
      }
    }

    void loadRequests()
  }, [])

  function updateField(field: keyof FormValues, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    const newRequest: NewWorkRequest = {
      title: form.title.trim(),
      workersRequired: Number(form.workersRequired),
      location: form.location.trim(),
      workDate: form.workDate,
      dailyPay: Number(form.dailyPay),
      prerequisites: form.prerequisites
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      
    }

    try {
      const response = await fetch('/api/work-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newRequest),
      })

      if (!response.ok) {
        const result: { error?: string } = await response.json()
        throw new Error(result.error ?? `Request failed (${response.status})`)
      }

      const createdRequest: WorkRequest = await response.json()
      setRequests((current) => [createdRequest, ...current])
      setForm(emptyForm)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not submit request')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main style={{ maxWidth: 720, margin: '40px auto', padding: 24 }}>
      <h1>Daily work</h1>
      <AuthPanel />

      <form
        onSubmit={handleSubmit}
        style={{ border: '1px solid #ccc', borderRadius: 8, padding: 16 }}
      >
        <h2>Post a work request</h2>

        <label style={{ display: 'block', margin: '12px 0' }}>
          Work needed
          <input
            required
            value={form.title}
            onChange={(event) => updateField('title', event.target.value)}
          />
        </label>

        <label style={{ display: 'block', margin: '12px 0' }}>
          Number of workers
          <input
            required
            type="number"
            min="1"
            step="1"
            value={form.workersRequired}
            onChange={(event) =>
              updateField('workersRequired', event.target.value)
            }
          />
        </label>

        <label style={{ display: 'block', margin: '12px 0' }}>
          City or location
          <input
            required
            value={form.location}
            onChange={(event) => updateField('location', event.target.value)}
          />
        </label>

        <label style={{ display: 'block', margin: '12px 0' }}>
          Work date
          <input
            required
            type="date"
            value={form.workDate}
            onChange={(event) => updateField('workDate', event.target.value)}
          />
        </label>

        <label style={{ display: 'block', margin: '12px 0' }}>
          Daily pay in rupees
          <input
            required
            type="number"
            min="1"
            step="1"
            value={form.dailyPay}
            onChange={(event) => updateField('dailyPay', event.target.value)}
          />
        </label>

        <label style={{ display: 'block', margin: '12px 0' }}>
          Prerequisites (separate with commas)
          <input
            value={form.prerequisites}
            onChange={(event) =>
              updateField('prerequisites', event.target.value)
            }
          />
        </label>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Posting...' : 'Post request'}
        </button>
      
      </form>

      {error && <p role="alert">{error}</p>}
      {loading && <p>Loading work requests...</p>}

      <h2>Available work</h2>
      {requests.map((request) => (
        <article
          key={request.id}
          style={{
            border: '1px solid #ccc',
            borderRadius: 8,
            padding: 16,
            marginBottom: 12,
          }}
        >
          <h3>{request.title}</h3>
          <p>Workers needed: {request.workersRequired}</p>
          <p>Location: {request.location}</p>
          <p>Work date: {request.workDate}</p>
          <p>Daily pay: ₹{request.dailyPay}</p>
          <p>Prerequisites: {request.prerequisites.join(', ') || 'None specified'}</p>
        </article>
      ))}
    </main>
  )
}

export default App