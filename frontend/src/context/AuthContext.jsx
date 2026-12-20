import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { auth } from '../firebase/firebase.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [authFlow, setAuthFlow] = useState('')

  useEffect(
    () =>
      onAuthStateChanged(
        auth,
        (currentUser) => {
          setUser(currentUser)
          setError('')
          setLoading(false)
        },
        () => {
          setError('We could not verify your sign-in session. Refresh and try again.')
          setLoading(false)
        }
      ),
    []
  )

  return (
    <AuthContext.Provider value={{ user, loading, error, authFlow, setAuthFlow }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within AuthProvider.')
  return context
}
