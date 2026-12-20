const PROVIDER_NAMES = {
  'google.com': 'Google',
  password: 'Email/Password',
}

// Firebase Auth supplies this server-maintained provider list after a user is authenticated.
export function getAuthProviderLabels(user) {
  const providerIds = new Set((user?.providerData || []).map(({ providerId }) => providerId))
  return [...providerIds].map((providerId) => PROVIDER_NAMES[providerId] || 'Other')
}

export function hasAuthProvider(user, providerId) {
  return (user?.providerData || []).some((provider) => provider.providerId === providerId)
}
