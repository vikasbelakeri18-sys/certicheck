function profileReminderKey(user) {
  return `certicheck:profile-reminder:${user.uid}`
}

export function hasHandledProfileReminder(user) {
  return window.sessionStorage.getItem(profileReminderKey(user)) === 'handled'
}

export function markProfileReminderHandled(user) {
  window.sessionStorage.setItem(profileReminderKey(user), 'handled')
}

export function clearProfileReminderForLogin(user) {
  window.sessionStorage.removeItem(profileReminderKey(user))
}
