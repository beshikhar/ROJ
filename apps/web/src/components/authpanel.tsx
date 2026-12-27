import { useEffect, useState, type FormEvent } from 'react'

type Account = {
  id: string
  email: string
}

type AuthResponse = {
  account?: Account
  error?: string
}

function AuthPanel() {
  const [mode, setMode] = useState<'register' | 'login'>('register')
  const [account, setAccount] = useState<Account | null>(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function checkSession() {
      try {
        const response = await fetch('/api/auth/me', {
          credentials: 'include',
        })

        if (response.status === 401) return
        if (!response.ok) throw new Error(`Request failed (${response.status})`)

        const result: AuthResponse = await response.json()
        setAccount(result.account ?? null)
      } catch (error) {
        setError(error instanceof Error ? error.message : 'Could not check login')
      } finally {
        setLoading(false)
      }
    }

    void checkSession()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setBusy(true)

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })

      const result: AuthResponse = await response.json()
      if (!response.ok) {
        throw new Error(result.error ?? `Request failed (${response.status})`)
      }

      setAccount(result.account ?? null)
      setPassword('')
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  async function handleLogout() {
    setError(null)

    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })

      if (!response.ok) throw new Error(`Request failed (${response.status})`)
      setAccount(null)
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not log out')
    }
  }

  if (loading) return <p>Checking login...</p>

  return (
    <section style={{ border: '1px solid #ccc', borderRadius: 8, padding: 16 }}>
      {account ? (
        <>
          <p>Signed in as {account.email}</p>
          <button type="button" onClick={handleLogout}>Log out</button>
        </>
      ) : (
        <>
          <h2>{mode === 'register' ? 'Create account' : 'Log in'}</h2>
          <form onSubmit={handleSubmit}>
            <label style={{ display: 'block', margin: '12px 0' }}>
              Email
              <input
                required
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>

            <label style={{ display: 'block', margin: '12px 0' }}>
              Password (at least 12 characters)
              <input
                required
                type="password"
                minLength={12}
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            <button type="submit" disabled={busy}>
              {busy ? 'Please wait...' : mode === 'register' ? 'Register' : 'Log in'}
            </button>
          </form>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'register' ? 'login' : 'register')
              setError(null)
            }}
          >
            {mode === 'register' ? 'Already registered? Log in' : 'Need an account? Register'}
          </button>
        </>
      )}

      {error && <p role="alert">{error}</p>}
    </section>
  )
}

export default AuthPanel