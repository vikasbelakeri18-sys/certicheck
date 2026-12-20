export function getFirebaseAuthErrorMessage(error) {
  switch (error?.code) {
    case 'auth/email-already-in-use':
      return 'An account already exists for this email. Please sign in using your original method. Accounts are not linked automatically.'
    case 'auth/account-exists-with-different-credential':
      return 'This email is already registered with a different sign-in method. Please use your original method. Accounts are not linked automatically.'
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/weak-password':
      return 'This password is too weak. Choose a stronger password.'
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email or password. If you registered with Google, choose Google Sign In.'
    case 'auth/popup-closed-by-user':
      return 'The Google sign-in window was closed before sign-in finished.'
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in window. Allow pop-ups and try again.'
    case 'auth/cancelled-popup-request':
      return 'Another Google sign-in window is already open. Finish it or try again.'
    case 'auth/network-request-failed':
      return 'A network error interrupted authentication. Check your connection and try again.'
    case 'auth/operation-not-allowed':
      return 'This sign-in method is not enabled for CertiCheck.'
    case 'auth/too-many-requests':
      return 'There have been too many attempts. Please wait a while and try again.'
    case 'auth/user-disabled':
      return 'This account has been disabled. Contact the CertiCheck administrator.'
    default:
      return 'Authentication could not be completed. Please try again.'
  }
}

export function getPasswordResetErrorMessage(error) {
  switch (error?.code) {
    case 'auth/invalid-email':
      return 'Enter a valid email address.'
    case 'auth/network-request-failed':
      return 'A network error interrupted the request. Check your connection and try again.'
    case 'auth/too-many-requests':
      return 'There have been too many attempts. Please wait a while and try again.'
    case 'auth/operation-not-allowed':
      return 'Password reset is not enabled for this Firebase project.'
    default:
      return 'We could not send a password reset email. Please try again.'
  }
}
