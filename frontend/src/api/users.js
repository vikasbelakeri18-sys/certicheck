export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'

export async function syncUserProfile(user, profile = {}) {
  const idToken = await user.getIdToken()
  let response
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/api/users/sync`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        fullName: profile.fullName || null,
        profilePicture: profile.profilePicture || null,
      }),
    })
  } catch {
    throw new Error('Could not reach the profile service. Check the backend connection and retry.')
  }

  if (!response.ok) {
    let responseBody
    try {
      responseBody = await response.json()
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error
    }
    throw new Error(
      typeof responseBody?.message === 'string'
        ? responseBody.message
        : `Profile synchronization failed (HTTP ${response.status}).`
    )
  }

  let responseBody
  try {
    responseBody = await response.json()
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
    throw new Error('The backend did not confirm that the profile was saved.')
  }
  if (!responseBody?.user || responseBody.user.firebaseUid !== user.uid) {
    throw new Error('The backend did not confirm the expected Firebase user profile.')
  }
}

async function requestUserProfile(user, method, profile) {
  const idToken = await user.getIdToken()
  let response
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}/api/users/profile`, {
      method,
      headers: {
        Authorization: `Bearer ${idToken}`,
        ...(profile ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(profile ? { body: JSON.stringify(profile) } : {}),
    })
  } catch {
    throw new Error('Could not reach the profile service. Check the backend connection and retry.')
  }

  let responseBody
  try {
    responseBody = await response.json()
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
  }
  if (!response.ok) {
    throw new Error(
      typeof responseBody?.message === 'string'
        ? responseBody.message
        : `Profile request failed (HTTP ${response.status}).`
    )
  }
  if (!responseBody || responseBody.firebaseUid !== user.uid) {
    throw new Error('The backend did not confirm the expected Firebase user profile.')
  }
  return responseBody
}

export function getUserProfile(user) {
  return requestUserProfile(user, 'GET')
}

export function updateUserProfile(user, profile) {
  return requestUserProfile(user, 'PUT', {
    fullName: profile.fullName,
    phoneNumber: profile.phoneNumber,
  })
}
