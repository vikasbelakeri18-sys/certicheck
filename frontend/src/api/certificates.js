import { API_BASE_URL } from './users.js'

async function authenticatedRequest(user, path, options = {}) {
  const idToken = await user.getIdToken()
  let response
  try {
    response = await fetch(`${API_BASE_URL.replace(/\/+$/, '')}${path}`, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${idToken}`,
      },
    })
  } catch {
    throw new Error('Could not reach CertiCheck. Check the backend connection and retry.')
  }
  return response
}

async function readJson(response) {
  let body
  try {
    body = await response.json()
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error
  }
  if (!response.ok) {
    throw new Error(
      typeof body?.message === 'string'
        ? body.message
        : `The request failed (HTTP ${response.status}).`
    )
  }
  if (!body) {
    throw new Error('The backend returned an empty response.')
  }
  return body
}

export async function getDashboardSummary(user) {
  const response = await authenticatedRequest(user, '/api/dashboard/summary')
  return readJson(response)
}

export async function getCertificates(user) {
  const response = await authenticatedRequest(user, '/api/certificates')
  return readJson(response)
}

export async function getCertificate(user, id) {
  const response = await authenticatedRequest(user, `/api/certificates/${encodeURIComponent(id)}`)
  return readJson(response)
}

export async function getCertificateOcr(user, id) {
  const response = await authenticatedRequest(
    user,
    `/api/certificates/${encodeURIComponent(id)}/ocr`
  )
  return readJson(response)
}

export async function runCertificateOcr(user, id, attemptId) {
  const response = await authenticatedRequest(
    user,
    `/api/certificates/${encodeURIComponent(id)}/ocr`,
    {
      method: 'POST',
      headers: { 'Idempotency-Key': attemptId },
    }
  )
  return readJson(response)
}

export async function getCertificateQr(user, id) {
  const response = await authenticatedRequest(
    user,
    `/api/certificates/${encodeURIComponent(id)}/qr`
  )
  return readJson(response)
}

export async function runCertificateQr(user, id, attemptId) {
  const response = await authenticatedRequest(
    user,
    `/api/certificates/${encodeURIComponent(id)}/qr`,
    {
      method: 'POST',
      headers: { 'Idempotency-Key': attemptId },
    }
  )
  return readJson(response)
}

export async function deleteCertificate(user, id) {
  const response = await authenticatedRequest(
    user,
    `/api/certificates/${encodeURIComponent(id)}`,
    { method: 'DELETE' }
  )
  if (!response.ok) {
    return readJson(response)
  }
}

export async function uploadCertificate(user, file, details, onProgress) {
  const idToken = await user.getIdToken()
  const formData = new FormData()
  formData.append('file', file)
  if (details.certificateName.trim()) {
    formData.append('certificateName', details.certificateName.trim())
  }
  formData.append('issuingOrganization', details.issuingOrganization)

  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest()
    request.open('POST', `${API_BASE_URL.replace(/\/+$/, '')}/api/certificates/upload`)
    request.setRequestHeader('Authorization', `Bearer ${idToken}`)
    request.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    })
    request.addEventListener('load', () => {
      let body
      try {
        body = JSON.parse(request.responseText)
      } catch {
        reject(new Error('The backend returned an unreadable upload response.'))
        return
      }
      if (request.status < 200 || request.status >= 300) {
        reject(
          new Error(
            typeof body?.message === 'string'
              ? body.message
              : `Certificate upload failed (HTTP ${request.status}).`
          )
        )
        return
      }
      resolve(body)
    })
    request.addEventListener('error', () => {
      reject(new Error('Could not reach CertiCheck. Check the backend connection and retry.'))
    })
    request.addEventListener('abort', () => {
      reject(new Error('The certificate upload was interrupted. Please try again.'))
    })
    request.send(formData)
  })
}

export async function getCertificateForensics(user, id) {
  const response = await authenticatedRequest(user, `/api/certificates/${encodeURIComponent(id)}/forensics`)
  return readJson(response)
}
