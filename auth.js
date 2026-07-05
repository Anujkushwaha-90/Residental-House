// auth.js — ResiVault 3D Authentication Engine
// Handles simulated Google OAuth, role-based session, and profile management

// ==========================================
// 1. Simulated Google Profile Registry
// These represent tenants + owner as Google profiles
// ==========================================

export const GOOGLE_PROFILES = [
  {
    uid: "goog_owner_001",
    name: "Anuj Kushwaha",
    email: "rajesh.residence@gmail.com",
    photo: null,
    initials: "RS",
    role: "owner"
  }
];

// Owner security PIN
export const OWNER_PIN = "admin2026";

// ==========================================
// 2. Session State
// ==========================================

let _currentUser = null;

/**
 * Returns the current logged-in user object or null.
 * { uid, name, email, photo, initials, role, roomNo }
 */
export function getCurrentUser() {
  return _currentUser;
}

export function isOwner() {
  return _currentUser?.role === "owner";
}

export function isTenant() {
  return _currentUser?.role === "tenant";
}

export function isPending() {
  return _currentUser?.role === "pending";
}

export function isPastTenant() {
  return _currentUser?.role === "past_tenant";
}

// ==========================================
// 3. Session Persistence
// ==========================================

const SESSION_KEY = "resivault_session";

export function saveSession(user) {
  _currentUser = user;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

export function loadSession() {
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    _currentUser = JSON.parse(raw);
    return _currentUser;
  } catch {
    return null;
  }
}

export function clearSession() {
  _currentUser = null;
  sessionStorage.removeItem(SESSION_KEY);
}

// ==========================================
// 4. Custom Profile Photo Storage
// ==========================================

export function saveProfilePhoto(uid, base64DataUrl) {
  localStorage.setItem(`resivault_photo_${uid}`, base64DataUrl);
  if (_currentUser && _currentUser.uid === uid) {
    _currentUser.photo = base64DataUrl;
    saveSession(_currentUser);
  }
}

export function getProfilePhoto(uid) {
  const data = localStorage.getItem(`resivault_photo_${uid}`);
  if (!data) return null;

  if (!data.startsWith('data:image/') || !data.includes('base64,')) {
    localStorage.removeItem(`resivault_photo_${uid}`);
    return null;
  }

  if (data.length > 10 * 1024 * 1024) {
    localStorage.removeItem(`resivault_photo_${uid}`);
    return null;
  }

  return data;
}

// ==========================================
// 5. Auth Flow Helpers
// ==========================================

export function verifyOwnerPin(enteredPin) {
  return enteredPin.trim() === OWNER_PIN;
}

export function completeOwnerLogin(profile) {
  const savedPhoto = getProfilePhoto(profile.uid);
  const user = {
    ...profile,
    photo: savedPhoto || null,
    role: "owner"
  };
  saveSession(user);
  return user;
}

export function completeTenantLogin(profile) {
  const savedPhoto = getProfilePhoto(profile.uid);
  const user = {
    ...profile,
    photo: savedPhoto || null,
    role: "tenant"
  };
  saveSession(user);
  return user;
}

export function completePendingLogin(profile) {
  const savedPhoto = getProfilePhoto(profile.uid);
  const user = {
    ...profile,
    photo: savedPhoto || null,
    role: "pending"
  };
  saveSession(user);
  return user;
}

export function completePastTenantLogin(profile) {
  const savedPhoto = getProfilePhoto(profile.uid);
  const user = {
    ...profile,
    photo: savedPhoto || null,
    role: "past_tenant"
  };
  saveSession(user);
  return user;
}

