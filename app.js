// app.js — ResiVault 3D Main Application Logic
// Role-based access: Owner (full control) | Tenant (personal view) | Guest (read-only)

import {
  GOOGLE_PROFILES,
  OWNER_PIN,
  getCurrentUser,
  isOwner,
  isTenant,
  isPending,
  isPastTenant,
  loadSession,
  saveSession,
  clearSession,
  saveProfilePhoto,
  getProfilePhoto,
  verifyOwnerPin,
  completeOwnerLogin,
  completeTenantLogin,
  completePendingLogin,
  completePastTenantLogin
} from './auth.js';

import { auth, db, googleProvider, signInWithPopup, collection, doc, getDoc, getDocs, setDoc, updateDoc, deleteDoc, query, where } from './firebase-config.js';
// ==========================================
// 1. Data Definitions
// ==========================================

// Clear corrupted profile photos on app load
function cleanupCorruptedPhotos() {
  const allKeys = Object.keys(localStorage);
  allKeys.forEach(key => {
    if (key.startsWith('resivault_photo_')) {
      const data = localStorage.getItem(key);
      if (data) {
        // Validate the data
        if (!data.startsWith('data:image/') || !data.includes('base64,')) {
          localStorage.removeItem(key);
          console.log('Cleared corrupted photo:', key);
        } else if (data.length > 10 * 1024 * 1024) {
          localStorage.removeItem(key);
          console.log('Cleared oversized photo:', key);
        }
      }
    }
  });
}

// Run cleanup on load
cleanupCorruptedPhotos();

const ownerData = {
  name: "Rajesh Sharma",
  phone: "+91 98765 43210",
  email: "rajesh.residence@gmail.com",
};

const initialRoomsData = [
  // Floor 1
  { roomNo: "101", floor: 1, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "102", floor: 1, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "103", floor: 1, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "104", floor: 1, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "105", floor: 1, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  // Floor 2
  { roomNo: "201", floor: 2, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "202", floor: 2, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "203", floor: 2, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "204", floor: 2, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "205", floor: 2, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  // Floor 3
  { roomNo: "301", floor: 3, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "302", floor: 3, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "303", floor: 3, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "304", floor: 3, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" },
  { roomNo: "305", floor: 3, tenant: "Vacant", moveInDate: "-", appliedDate: "-", meterInitial: 0, meterCurrent: 0, amountPaid: 0, amountDue: 0, extraCharges: 0, extraChargesNotes: "", electricityBill: 0, status: "vacant" }
];

const initialReviews = [
  { id: crypto.randomUUID(), author: "Aravind Swamy", roomNo: "101", date: "2025-05-10", text: "Excellent facilities and prompt service. The owner, Rajesh, stays on Floor 2 and is always helpful. Maintenance issues fixed within 24 hours.", ratings: { service: 5, facilities: 5, cleanliness: 5, behavior: 5 } },
  { id: crypto.randomUUID(), author: "Deepa Krishnan", roomNo: "303", date: "2025-04-18", text: "Very comfortable rooms. The new WiFi upgrade is great! Rent is fair for the location. Common areas are regularly swept. Highly recommended.", ratings: { service: 4, facilities: 5, cleanliness: 4, behavior: 5 } },
  { id: crypto.randomUUID(), author: "Anonymous", roomNo: "102", date: "2025-03-05", text: "Decent room size. Shared laundry kept in good condition. Owner handles bills transparently, though electricity can run high in summers.", ratings: { service: 4, facilities: 4, cleanliness: 4, behavior: 4 } }
];

const initialComplaints = [
  { id: crypto.randomUUID(), roomNo: "102", category: "Plumbing", urgency: "medium", desc: "Minor water leakage in the bathroom washbasin joint.", status: "pending", date: "2026-06-16" },
  { id: crypto.randomUUID(), roomNo: "301", category: "Electrical", urgency: "high", desc: "Ceiling fan making squeaking noise and running extremely slow.", status: "resolved", date: "2026-06-12" }
];

// Payment History Data Structure - Monthly records for each room
const initialPaymentHistory = [
  // Room 101 - Aravind Swamy
  { roomNo: "101", month: "2024-03", amountPaid: 18000, amountDue: 0, electricityBill: 450, extraCharges: 0, notes: "Move-in month" },
  { roomNo: "101", month: "2024-04", amountPaid: 18000, amountDue: 0, electricityBill: 520, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2024-05", amountPaid: 18000, amountDue: 0, electricityBill: 480, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2024-06", amountPaid: 18000, amountDue: 0, electricityBill: 610, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2024-07", amountPaid: 18000, amountDue: 0, electricityBill: 540, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2024-08", amountPaid: 18000, amountDue: 0, electricityBill: 490, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2024-09", amountPaid: 18000, amountDue: 0, electricityBill: 560, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2024-10", amountPaid: 18000, amountDue: 0, electricityBill: 520, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2024-11", amountPaid: 18000, amountDue: 0, electricityBill: 580, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2024-12", amountPaid: 18000, amountDue: 0, electricityBill: 620, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2025-01", amountPaid: 18000, amountDue: 0, electricityBill: 550, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2025-02", amountPaid: 18000, amountDue: 0, electricityBill: 510, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2025-03", amountPaid: 18000, amountDue: 0, electricityBill: 570, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2025-04", amountPaid: 18000, amountDue: 0, electricityBill: 530, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2025-05", amountPaid: 18000, amountDue: 0, electricityBill: 590, extraCharges: 0, notes: "" },
  { roomNo: "101", month: "2025-06", amountPaid: 18000, amountDue: 0, electricityBill: 540, extraCharges: 0, notes: "" },
  // Room 102 - Priya Nair
  { roomNo: "102", month: "2024-07", amountPaid: 18000, amountDue: 0, electricityBill: 420, extraCharges: 0, notes: "Move-in month" },
  { roomNo: "102", month: "2024-08", amountPaid: 18000, amountDue: 0, electricityBill: 480, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2024-09", amountPaid: 18000, amountDue: 0, electricityBill: 510, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2024-10", amountPaid: 18000, amountDue: 0, electricityBill: 490, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2024-11", amountPaid: 18000, amountDue: 0, electricityBill: 520, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2024-12", amountPaid: 18000, amountDue: 0, electricityBill: 550, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2025-01", amountPaid: 18000, amountDue: 0, electricityBill: 480, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2025-02", amountPaid: 18000, amountDue: 0, electricityBill: 510, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2025-03", amountPaid: 18000, amountDue: 0, electricityBill: 530, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2025-04", amountPaid: 18000, amountDue: 0, electricityBill: 490, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2025-05", amountPaid: 18000, amountDue: 0, electricityBill: 520, extraCharges: 0, notes: "" },
  { roomNo: "102", month: "2025-06", amountPaid: 9500, amountDue: 8500, electricityBill: 980, extraCharges: 0, notes: "Partial payment" },
];

let rooms = JSON.parse(localStorage.getItem('resivault_rooms')) || initialRoomsData;
let reviews = JSON.parse(localStorage.getItem('resivault_reviews')) || initialReviews;
let complaints = JSON.parse(localStorage.getItem('resivault_complaints')) || initialComplaints;
let paymentHistory = JSON.parse(localStorage.getItem('resivault_payment_history')) || initialPaymentHistory;
let profileEditRequests = JSON.parse(localStorage.getItem('resivault_profile_requests')) || [];
let notifications = JSON.parse(localStorage.getItem('resivault_notifications')) || [];

// Asynchronously load all data from Firestore, with fallback to initial data if empty.
export const loadDataFromFirestore = async () => {
  try {
    const collections = ['rooms', 'reviews', 'complaints', 'payment_history', 'profile_requests', 'notifications'];
    const results = await Promise.all(collections.map(c => getDoc(doc(db, 'appData', c))));
    
    let needsSeeding = false;

    if (results[0].exists()) rooms = results[0].data().data; else needsSeeding = true;
    if (results[1].exists()) reviews = results[1].data().data; else needsSeeding = true;
    if (results[2].exists()) complaints = results[2].data().data; else needsSeeding = true;
    if (results[3].exists()) paymentHistory = results[3].data().data; else needsSeeding = true;
    if (results[4].exists()) profileEditRequests = results[4].data().data; else needsSeeding = true;
    if (results[5].exists()) notifications = results[5].data().data; else needsSeeding = true;

    if (needsSeeding) {
      console.log("Seeding empty Firestore database with default data...");
      await saveData(); // This will push the initial data to Firestore
    }

    // Cache to localStorage for synchronous readers (like house3d.js)
    localStorage.setItem('resivault_rooms', JSON.stringify(rooms));
    localStorage.setItem('resivault_reviews', JSON.stringify(reviews));
    localStorage.setItem('resivault_complaints', JSON.stringify(complaints));
    localStorage.setItem('resivault_payment_history', JSON.stringify(paymentHistory));
    localStorage.setItem('resivault_profile_requests', JSON.stringify(profileEditRequests));
    localStorage.setItem('resivault_notifications', JSON.stringify(notifications));
  } catch (error) {
    console.error("Error loading data from Firestore:", error);
  }
};

const saveData = async () => {
  // Sync to local cache
  localStorage.setItem('resivault_rooms', JSON.stringify(rooms));
  localStorage.setItem('resivault_reviews', JSON.stringify(reviews));
  localStorage.setItem('resivault_complaints', JSON.stringify(complaints));
  localStorage.setItem('resivault_payment_history', JSON.stringify(paymentHistory));
  localStorage.setItem('resivault_profile_requests', JSON.stringify(profileEditRequests));
  localStorage.setItem('resivault_notifications', JSON.stringify(notifications));

  // Sync to Firestore
  try {
    await Promise.all([
      setDoc(doc(db, 'appData', 'rooms'), { data: rooms }),
      setDoc(doc(db, 'appData', 'reviews'), { data: reviews }),
      setDoc(doc(db, 'appData', 'complaints'), { data: complaints }),
      setDoc(doc(db, 'appData', 'payment_history'), { data: paymentHistory }),
      setDoc(doc(db, 'appData', 'profile_requests'), { data: profileEditRequests }),
      setDoc(doc(db, 'appData', 'notifications'), { data: notifications })
    ]);
  } catch (error) {
    console.error("Error saving data to Firestore:", error);
  }
};

// ==========================================
// 2. Auth Modal Controller
// ==========================================

function initAuthModal() {
  const modal = document.getElementById('google-auth-modal');
  const steps = {
    role: document.getElementById('auth-step-role'),
    owner: document.getElementById('auth-step-owner'),
    tenant: document.getElementById('auth-step-tenant')
  };

  function showStep(name) {
    Object.values(steps).forEach(s => s.classList.remove('active'));
    if (steps[name]) steps[name].classList.add('active');
    modal.style.display = 'flex';
  }

  function closeModal() {
    modal.style.display = 'none';
  }

  // Open modal triggers
  document.getElementById('landing-login-btn')?.addEventListener('click', () => showStep('role'));
  document.getElementById('hero-login-btn')?.addEventListener('click', () => showStep('role'));

  // Close buttons
  ['auth-modal-close-1','auth-modal-close-2','auth-modal-close-3'].forEach(id => {
    document.getElementById(id)?.addEventListener('click', closeModal);
  });

  // Close on overlay click
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });

  // Role selection
  document.getElementById('choice-owner')?.addEventListener('click', () => showStep('owner'));
  document.getElementById('choice-tenant')?.addEventListener('click', () => {
    showStep('tenant');
  });

  document.getElementById('firebase-google-login-btn')?.addEventListener('click', async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const user = result.user;
      
      const userDocRef = doc(db, 'users', user.uid);
      const userDoc = await getDoc(userDocRef);
      
      let profile;
      
      if (userDoc.exists()) {
        profile = userDoc.data();
      } else {
        profile = {
          uid: user.uid,
          name: user.displayName || user.email.split('@')[0],
          email: user.email,
          photo: user.photoURL,
          initials: user.displayName ? user.displayName.split(' ').map(n=>n[0]).join('').substring(0,2).toUpperCase() : user.email.substring(0,2).toUpperCase(),
          role: "pending",
          roomNo: null,
          mobile: "",
          requestedRoom: "",
          vehicle: "",
          vehicleNo: "",
          aadhar: "",
          createdAt: new Date().toISOString()
        };
        await setDoc(userDocRef, profile);
      }
      
      document.getElementById('google-auth-modal').style.display = 'none';
      
      let finalUser;
      if (profile.role === 'owner') {
        finalUser = completeOwnerLogin(profile);
      } else if (profile.role === 'tenant') {
        finalUser = completeTenantLogin(profile);
      } else if (profile.role === 'pending') {
        finalUser = completePendingLogin(profile);
      } else if (profile.role === 'past_tenant') {
        alert("Your tenancy has ended. You no longer have access.");
        return;
      }
      
      launchPortal(finalUser);
    } catch (error) {
      console.error("Google Sign-In Error:", error);
      showToast("Authentication failed. " + error.message, "error");
    }
  });

  // Back buttons
  document.getElementById('back-to-role-from-owner')?.addEventListener('click', () => showStep('role'));
  document.getElementById('back-to-role-from-tenant')?.addEventListener('click', () => showStep('role'));

  // Owner PIN submit
  document.getElementById('owner-pin-submit')?.addEventListener('click', () => {
    const pinInput = document.getElementById('owner-pin-input');
    const enteredPin = pinInput.value.trim();

    if (!enteredPin) {
      showToast('Please enter your PIN.', 'error');
      pinInput.focus();
      return;
    }

    if (verifyOwnerPin(enteredPin)) {
      const ownerProfile = GOOGLE_PROFILES.find(p => p.role === 'owner');
      const user = completeOwnerLogin(ownerProfile);
      closeModal();
      pinInput.value = '';
      launchPortal(user);
    } else {
      showToast('Incorrect PIN. Please try again.', 'error');
      pinInput.value = '';
      pinInput.focus();
    }
  });

  // Allow Enter key to submit PIN
  document.getElementById('owner-pin-input')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('owner-pin-submit')?.click();
    }
  });
}



// ==========================================
// 3. Portal Launch & Session
// ==========================================

function launchPortal(user) {
  document.getElementById('landing-screen').style.display = 'none';
  const portal = document.getElementById('app-portal-screen');
  portal.style.display = 'flex';
  
  // Force a resize event so that house3d.js calculates the correct canvas dimensions
  // now that the portal container is visible.
  setTimeout(() => window.dispatchEvent(new Event('resize')), 100);

  updateSidebarUserWidget(user);
  applyRolePermissions(user);

  initOwnerDetails();
  initNavigation();
  initStats();
  initLedger();
  initComplaintsTab();
  initReviewsTab();
  initEditRoomModal();
  initHistoryTab();
  initRentalProfilesTab();
  initTenantProfileEdit();
  initNotifications(user);
  initBuildingAnnouncements(user);

  if (user.role === 'tenant') {
    loadTenantDashboard(user);
  } else if (user.role === 'pending') {
    loadPendingDashboard(user);
  }

  showToast(`Welcome back, ${user.name.split(' ')[0]}! 👋`, 'success');
}

function loadPendingDashboard(user) {
  // Hide all sections, show pending
  document.querySelectorAll('.view-section').forEach(sec => sec.classList.remove('active'));
  document.getElementById('view-pending').classList.add('active');
  
  // Hide standard sidebar nav items
  document.querySelectorAll('.nav-item').forEach(item => {
    if (item.id !== 'nav-item-logout') {
      item.style.display = 'none';
    }
  });

  const vehicleSelect = document.getElementById('pending-vehicle');
  const vehicleNo = document.getElementById('pending-vehicle-no');
  
  vehicleSelect.addEventListener('change', () => {
    if (vehicleSelect.value === 'Yes') {
      vehicleNo.disabled = false;
      vehicleNo.required = true;
    } else {
      vehicleNo.disabled = true;
      vehicleNo.required = false;
      vehicleNo.value = '';
    }
  });

  const form = document.getElementById('pending-registration-form');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const mobile = document.getElementById('pending-mobile').value;
    const aadhar = document.getElementById('pending-aadhar').value;
    const room = document.getElementById('pending-room').value;
    const vehicle = vehicleSelect.value;
    const vNo = vehicleNo.value;

    const btn = form.querySelector('button');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Submitting...';

    try {
      const userDocRef = doc(db, 'users', user.uid);
      await updateDoc(userDocRef, {
        mobile: mobile,
        aadhar: aadhar,
        requestedRoom: room,
        vehicle: vehicle,
        vehicleNo: vNo
      });
      form.style.display = 'none';
      document.getElementById('pending-success-msg').style.display = 'block';
    } catch (err) {
      console.error(err);
      alert('Failed to submit details.');
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-paper-plane"></i> Submit Details';
    }
  });
}

function updateSidebarUserWidget(user) {
  const photo = getProfilePhoto(user.uid) || user.photo;

  const photoEl = document.getElementById('sidebar-user-photo');
  const initialsEl = document.getElementById('sidebar-user-initials');
  const nameEl = document.getElementById('sidebar-user-name');
  const roleEl = document.getElementById('sidebar-user-role');

  if (photo) {
    photoEl.src = photo;
    photoEl.style.display = 'block';
    initialsEl.style.display = 'none';
  } else {
    photoEl.style.display = 'none';
    initialsEl.style.display = 'block';
    initialsEl.textContent = user.initials || user.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  }

  nameEl.textContent = user.name;
  roleEl.textContent = user.role === 'owner' ? 'Property Owner' : `Tenant · Room ${user.roomNo}`;
}

function applyRolePermissions(user) {
  const role = user.role;

  // Nav item visibility
  const ledgerNav = document.getElementById('nav-item-ledger');
  const tenantDashNav = document.getElementById('nav-item-tenant-dash');
  const tenantProfileNav = document.getElementById('nav-item-tenant-profile');
  const rentalProfilesNav = document.getElementById('nav-item-rental-profiles');
  const pendingApprovalsNav = document.getElementById('nav-item-pending-approvals');

  if (role === 'owner') {
    ledgerNav.style.display = '';
    tenantDashNav.style.display = 'none';
    tenantProfileNav.style.display = 'none';
    rentalProfilesNav.style.display = '';
    if (pendingApprovalsNav) pendingApprovalsNav.style.display = '';
  } else if (role === 'tenant') {
    ledgerNav.style.display = 'none';
    tenantDashNav.style.display = '';
    tenantProfileNav.style.display = '';
    rentalProfilesNav.style.display = 'none';
    if (pendingApprovalsNav) pendingApprovalsNav.style.display = 'none';
  } else {
    // guest
    ledgerNav.style.display = 'none';
    tenantDashNav.style.display = 'none';
    tenantProfileNav.style.display = 'none';
    rentalProfilesNav.style.display = 'none';
    if (pendingApprovalsNav) pendingApprovalsNav.style.display = 'none';
  }

  if (role === 'guest' || role === 'past_tenant') {
    document.body.classList.add('guest-mode');
    const paidStat = document.getElementById('stat-item-paid');
    const issuesStat = document.getElementById('stat-item-issues');
    if (paidStat) paidStat.style.display = 'none';
    if (issuesStat) issuesStat.style.display = 'none';
  } else {
    document.body.classList.remove('guest-mode');
    const paidStat = document.getElementById('stat-item-paid');
    const issuesStat = document.getElementById('stat-item-issues');
    if (paidStat) paidStat.style.display = '';
    if (issuesStat) issuesStat.style.display = '';
  }

  // Show/hide owner-only elements throughout
  document.querySelectorAll('.owner-only-element').forEach(el => {
    el.style.display = role === 'owner' ? '' : 'none';
  });
}

// ==========================================
// 4. Navigation
// ==========================================

function initNavigation() {
  const navItems = document.querySelectorAll('.nav-item[data-view]');
  const sections = document.querySelectorAll('.view-section');
  const pageTitle = document.getElementById('page-title');

  navItems.forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const targetView = item.getAttribute('data-view');

      navItems.forEach(n => n.classList.remove('active'));
      item.classList.add('active');

      sections.forEach(s => {
        s.classList.remove('active');
        if (s.id === `view-${targetView}`) s.classList.add('active');
      });

      pageTitle.textContent = item.querySelector('span').textContent;

      if (targetView === 'ledger') renderLedgerTable();
      else if (targetView === 'reviews') renderReviewsPanel();
      else if (targetView === 'complaints') renderComplaintsList();
      else if (targetView === 'pending-approvals') renderPendingApprovals();
      else if (targetView === 'tenant-dashboard') loadTenantDashboard(getCurrentUser());
      else if (targetView === 'dashboard') {
        setTimeout(() => window.dispatchEvent(new Event('resize')), 50);
      }
      else if (targetView === 'history') {
        const currentUser = getCurrentUser();
        const historyControls = document.getElementById('history-controls');
        const helpBtn = document.getElementById('tenant-history-help');
        if (currentUser && currentUser.role === 'tenant') {
          if (historyControls) historyControls.style.display = 'none';
          if (helpBtn) helpBtn.style.display = 'block';
          renderRoomHistory(currentUser.roomNo);
        } else {
          if (historyControls) historyControls.style.display = 'flex';
          if (helpBtn) helpBtn.style.display = 'none';
          const query = document.getElementById('history-search')?.value?.toLowerCase() || '';
          const activeFilter = document.querySelector('.history-filter-tabs .filter-btn.active')?.dataset.filter || 'all';
          filterHistoryRooms(query, activeFilter);
        }
      }

      // Close mobile sidebar on nav click
      closeMobileSidebar();
    });
  });

  // Logout
  document.getElementById('logout-link')?.addEventListener('click', (e) => {
    e.preventDefault();
    clearSession();
    document.getElementById('app-portal-screen').style.display = 'none';
    document.getElementById('landing-screen').style.display = 'block';
    showToast('Logged out successfully.', 'info');
    closeMobileSidebar();
  });

  // Mobile hamburger
  const hamburger = document.getElementById('hamburger-btn');
  const sidebar = document.getElementById('main-sidebar');
  const backdrop = document.getElementById('sidebar-backdrop');

  hamburger?.addEventListener('click', () => {
    sidebar.classList.add('open');
    backdrop.classList.add('visible');
    document.body.style.overflow = 'hidden';
  });

  backdrop?.addEventListener('click', closeMobileSidebar);
  document.getElementById('sidebar-close-btn')?.addEventListener('click', closeMobileSidebar);
}

function closeMobileSidebar() {
  document.getElementById('main-sidebar')?.classList.remove('open');
  document.getElementById('sidebar-backdrop')?.classList.remove('visible');
  document.body.style.overflow = '';
}

// ==========================================
// 5. Stats Strip
// ==========================================

function initStats() {
  const user = getCurrentUser();
  const statsStrip = document.getElementById('house-stats-strip');

  if (!user || user.role === 'pending' || user.role === 'past_tenant') {
    if (statsStrip) statsStrip.style.display = 'none';
    return;
  }

  if (statsStrip) statsStrip.style.display = 'flex';

  const rentableRooms = rooms.filter(r => r.status !== 'personal');

  if (user.role === 'owner') {
    const occItem = document.getElementById('stat-item-occupancy');
    if (occItem) occItem.style.display = 'flex';

    const occupiedRooms = rentableRooms.filter(r => r.status === 'occupied').length;
    document.getElementById('stat-occupancy').textContent = `${occupiedRooms}/${rentableRooms.length}`;

    const totalPayments = rentableRooms.reduce((acc, r) => acc + r.amountPaid, 0);
    document.getElementById('stat-total-paid').textContent = `₹${(totalPayments / 1000).toFixed(0)}k`;

    const pendingCount = complaints.filter(c => c.status === 'pending').length;
    document.getElementById('stat-complaints').textContent = pendingCount;
  } else if (user.role === 'tenant') {
    const occItem = document.getElementById('stat-item-occupancy');
    if (occItem) occItem.style.display = 'none';

    const myRoom = rooms.find(r => r.roomNo === user.roomNo);
    const myPaid = myRoom ? myRoom.amountPaid : 0;
    
    // If the amount is less than 1000, show the full amount, else show in 'k'
    if (myPaid >= 1000) {
      document.getElementById('stat-total-paid').textContent = `₹${(myPaid / 1000).toFixed(0)}k`;
    } else {
      document.getElementById('stat-total-paid').textContent = `₹${myPaid}`;
    }

    const myPendingCount = complaints.filter(c => c.status === 'pending' && c.roomNo === user.roomNo).length;
    document.getElementById('stat-complaints').textContent = myPendingCount;
  }
}

// ==========================================
// 6. Room Selection (shared with 3D)
// ==========================================

window.selectRoom = function(roomNo) {
  const room = rooms.find(r => r.roomNo === roomNo);
  const emptyState = document.getElementById('room-details-empty');
  const contentState = document.getElementById('room-details-content');
  const user = getCurrentUser();

  if (!room) {
    emptyState.style.display = 'flex';
    contentState.style.display = 'none';
    return;
  }

  // For tenants, restrict to their room
  if (user && user.role === 'tenant' && room.roomNo !== user.roomNo && room.status !== 'personal') {
    // Still show the panel but with limited info
  }

  emptyState.style.display = 'none';
  contentState.style.display = 'block';

  document.getElementById('detail-room-no').textContent = `Room ${room.roomNo}`;
  document.getElementById('detail-room-floor').textContent = `Floor ${room.floor}`;

  const statusBadge = document.getElementById('detail-room-status');
  statusBadge.className = 'room-status-indicator';
  const statusIcon = statusBadge.querySelector('i');
  const statusText = statusBadge.querySelector('span');

  if (room.status === 'occupied') {
    statusBadge.classList.add('occupied');
    statusIcon.className = 'fa-solid fa-circle-check';
    statusText.textContent = 'Occupied';
    document.getElementById('detail-tenant-name').textContent = room.tenant;
    document.getElementById('detail-move-in-date').textContent = formatDate(room.moveInDate);
    document.getElementById('detail-electricity-bill').textContent = `₹${room.electricityBill.toLocaleString('en-IN')}`;
    document.getElementById('detail-amount-paid').textContent = `₹${room.amountPaid.toLocaleString('en-IN')}`;
    document.getElementById('detail-amount-due').textContent = `₹${room.amountDue.toLocaleString('en-IN')}`;
    document.getElementById('detail-extra-charges').textContent = room.extraCharges > 0
      ? `₹${room.extraCharges.toLocaleString('en-IN')} (${room.extraChargesNotes})`
      : 'None';
  } else if (room.status === 'vacant') {
    statusBadge.classList.add('vacant');
    statusIcon.className = 'fa-solid fa-circle-minus';
    statusText.textContent = 'Vacant (Available)';
    document.getElementById('detail-tenant-name').textContent = 'N/A';
    document.getElementById('detail-move-in-date').textContent = '—';
    document.getElementById('detail-electricity-bill').textContent = '₹0';
    document.getElementById('detail-amount-paid').textContent = '₹0';
    document.getElementById('detail-amount-due').textContent = '₹0';
    document.getElementById('detail-extra-charges').textContent = 'None';
  } else {
    statusBadge.classList.add('owner-floor');
    statusIcon.className = 'fa-solid fa-user-shield';
    statusText.textContent = "Owner's Personal Use";
    document.getElementById('detail-tenant-name').textContent = 'Rajesh Sharma';
    document.getElementById('detail-move-in-date').textContent = 'May 2020';
    document.getElementById('detail-electricity-bill').textContent = 'N/A';
    document.getElementById('detail-amount-paid').textContent = 'N/A';
    document.getElementById('detail-amount-due').textContent = 'N/A';
    document.getElementById('detail-extra-charges').textContent = 'Private Floor';
  }

  // Show owner edit button only for owner
  const editBtn = document.getElementById('owner-edit-room-btn');
  if (editBtn) {
    editBtn.style.display = isOwner() ? 'inline-flex' : 'none';
    editBtn.onclick = () => openEditRoomModal(room.roomNo);
  }

  // Add view history button for all logged-in users
  let historyBtn = document.getElementById('view-history-btn');
  if (!historyBtn) {
    historyBtn = document.createElement('button');
    historyBtn.id = 'view-history-btn';
    historyBtn.className = 'btn';
    historyBtn.innerHTML = '<i class="fa-solid fa-clock-rotate-left"></i><span>View Payment History</span>';
    historyBtn.style.marginTop = '15px';
    historyBtn.style.padding = '8px 16px';
    historyBtn.style.fontSize = '0.8rem';
    const panelHeader = document.querySelector('#room-details-content .panel-header');
    if (panelHeader) {
      panelHeader.appendChild(historyBtn);
    }
  }

  if (historyBtn) {
    historyBtn.onclick = () => {
      if (window.showRoomHistory) {
        window.showRoomHistory(room.roomNo);
      }
    };
  }
};

// ==========================================
// 7. Tenant Personal Dashboard
// ==========================================

function loadTenantDashboard(user) {
  if (!user || user.role !== 'tenant') return;

  const room = rooms.find(r => r.roomNo === user.roomNo);
  if (!room) return;

  // Profile info
  document.getElementById('tenant-profile-name').textContent = user.name;
  document.getElementById('tenant-profile-room').textContent = `Room ${room.roomNo} · Floor ${room.floor}`;
  document.getElementById('tenant-profile-email').textContent = user.email || '—';
  document.getElementById('tenant-uid-display').textContent = user.uid?.slice(0, 16) + '…' || '—';

  // Avatar
  const photo = getProfilePhoto(user.uid) || user.photo;
  const avatarImg = document.getElementById('tenant-avatar-img');
  const avatarFallback = document.getElementById('tenant-avatar-fallback');

  if (photo) {
    avatarImg.src = photo;
    avatarImg.style.display = 'block';
    avatarFallback.style.display = 'none';
  } else {
    avatarImg.style.display = 'none';
    avatarFallback.style.display = 'flex';
    avatarFallback.textContent = user.initials || user.name.split(' ').map(n => n[0]).join('').slice(0, 2);
  }

  // Photo upload
  const photoUpload = document.getElementById('tenant-photo-upload');
  if (photoUpload) {
    photoUpload.onchange = (e) => {
      const file = e.target.files[0];
      if (file) {
        handleImageUpload(file, 'tenant', user);
      }
      e.target.value = '';
    };
  }

  // Financial data
  document.getElementById('tenant-meter-initial').textContent = `${room.meterInitial || 0} kWh`;
  document.getElementById('tenant-meter-current').textContent = `${room.meterCurrent || 0} kWh`;
  document.getElementById('tenant-total-paid').textContent = `₹${room.amountPaid.toLocaleString('en-IN')}`;
  document.getElementById('tenant-outstanding-due').textContent = `₹${room.amountDue.toLocaleString('en-IN')}`;
  document.getElementById('tenant-electricity-bill').textContent = `₹${room.electricityBill.toLocaleString('en-IN')}`;
  document.getElementById('tenant-extra-charges').textContent = room.extraCharges > 0
    ? `₹${room.extraCharges.toLocaleString('en-IN')} (${room.extraChargesNotes})`
    : '₹0';
  document.getElementById('tenant-move-in-date').textContent = formatDate(room.moveInDate);

  // Tenant complaint form (pre-fills room)
  initTenantComplaintForm(user.roomNo);
}

function initTenantComplaintForm(roomNo) {
  const form = document.getElementById('tenant-complaint-form');
  if (!form) return;

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const category = document.getElementById('tenant-complaint-category').value;
    const urgency = document.getElementById('tenant-complaint-urgency').value;
    const desc = document.getElementById('tenant-complaint-desc').value;

    const newComplaint = {
      id: crypto.randomUUID(),
      roomNo,
      category,
      urgency,
      desc,
      status: 'pending',
      date: new Date().toISOString().split('T')[0]
    };

    complaints.unshift(newComplaint);
    saveData();
    initStats();
    showToast('Complaint submitted successfully!', 'success');
    form.reset();
  });
}

// ==========================================
// 8. Ledger
// ==========================================

let ledgerFilter = 'all';
let ledgerSearchQuery = '';

function initLedger() {
  const searchInput = document.getElementById('ledger-search');
  const filterBtns = document.querySelectorAll('.filter-btn');

  searchInput?.addEventListener('input', (e) => {
    ledgerSearchQuery = e.target.value.toLowerCase();
    renderLedgerTable();
  });

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      ledgerFilter = btn.getAttribute('data-filter');
      renderLedgerTable();
    });
  });

  renderLedgerTable();
}

function renderLedgerTable() {
  const tableBody = document.getElementById('ledger-table-body');
  const cardsContainer = document.getElementById('ledger-cards-container');
  if (!tableBody || !cardsContainer) return;

  tableBody.innerHTML = '';
  cardsContainer.innerHTML = '';

  const filteredRooms = rooms.filter(room => {
    if (ledgerFilter !== 'all' && room.status !== ledgerFilter) return false;
    const q = ledgerSearchQuery;
    return room.roomNo.includes(q) || room.tenant.toLowerCase().includes(q) || room.status.includes(q);
  });

  if (filteredRooms.length === 0) {
    const msg = `<tr><td colspan="10" style="text-align:center;color:var(--text-dark);padding:30px;">No matching records found</td></tr>`;
    tableBody.innerHTML = msg;
    cardsContainer.innerHTML = `<div style="text-align:center;color:var(--text-dark);padding:30px;">No records found.</div>`;
    return;
  }

  const ownerLoggedIn = isOwner();

  filteredRooms.forEach(room => {
    let badgeClass = 'room-status-indicator vacant';
    let iconClass = 'fa-solid fa-circle-minus';
    let statusText = 'Vacant';

    if (room.status === 'occupied') {
      badgeClass = 'room-status-indicator occupied';
      iconClass = 'fa-solid fa-circle-check';
      statusText = 'Occupied';
    } else if (room.status === 'personal') {
      badgeClass = 'room-status-indicator owner-floor';
      iconClass = 'fa-solid fa-user-shield';
      statusText = 'Personal';
    }

    const isPersonal = room.status === 'personal';
    const paidStr = isPersonal ? 'N/A' : `₹${room.amountPaid.toLocaleString('en-IN')}`;
    const dueStr = isPersonal ? 'N/A' : `₹${room.amountDue.toLocaleString('en-IN')}`;
    const extraStr = isPersonal ? 'N/A' : `₹${room.extraCharges.toLocaleString('en-IN')}`;
    const elecStr = isPersonal ? 'N/A' : `₹${room.electricityBill.toLocaleString('en-IN')}`;

    const actionsHtml = ownerLoggedIn ? `
      <div style="display:flex;gap:6px;">
        <button class="action-btn action-btn-edit" data-room="${room.roomNo}" onclick="event.stopPropagation()">
          <i class="fa-solid fa-pen"></i> Edit
        </button>
        <button class="action-btn action-btn-delete" data-room="${room.roomNo}" onclick="event.stopPropagation()">
          <i class="fa-solid fa-trash"></i>
        </button>
      </div>
    ` : '';

    // Desktop table row
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td style="font-weight:800;color:var(--secondary);">${room.roomNo}</td>
      <td>Floor ${room.floor}</td>
      <td><strong>${room.tenant}</strong></td>
      <td>${formatDate(room.moveInDate)}</td>
      <td class="financial paid">${paidStr}</td>
      <td class="financial due">${dueStr}</td>
      <td class="financial">${extraStr}</td>
      <td class="financial">${elecStr}</td>
      <td><span class="${badgeClass}" style="padding:3px 10px;font-size:0.72rem;"><i class="${iconClass}"></i> ${statusText}</span></td>
      <td>${actionsHtml}</td>
    `;

    tr.style.cursor = 'pointer';
    tr.addEventListener('click', () => {
      document.querySelector('[data-view="dashboard"]')?.click();
      window.selectRoom(room.roomNo);
      window.dispatchEvent(new CustomEvent('roomSelectTrigger', { detail: { roomNo: room.roomNo } }));
    });

    // Bind edit/delete in row
    const editBtn = tr.querySelector('.action-btn-edit');
    const deleteBtn = tr.querySelector('.action-btn-delete');
    editBtn?.addEventListener('click', () => openEditRoomModal(room.roomNo));
    deleteBtn?.addEventListener('click', () => confirmDeleteRoom(room.roomNo));

    tableBody.appendChild(tr);

    // Mobile card
    const card = document.createElement('div');
    card.className = 'ledger-mobile-card glass';
    card.innerHTML = `
      <div class="ledger-card-header">
        <span class="ledger-card-room">Room ${room.roomNo}</span>
        <span class="${badgeClass}" style="padding:3px 10px;font-size:0.72rem;"><i class="${iconClass}"></i> ${statusText}</span>
      </div>
      <div class="ledger-card-body">
        <div class="ledger-card-field">
          <span class="ledger-card-label">Tenant</span>
          <span class="ledger-card-value">${room.tenant}</span>
        </div>
        <div class="ledger-card-field">
          <span class="ledger-card-label">Move-in</span>
          <span class="ledger-card-value">${formatDate(room.moveInDate)}</span>
        </div>
        <div class="ledger-card-field">
          <span class="ledger-card-label">Paid</span>
          <span class="ledger-card-value financial paid">${paidStr}</span>
        </div>
        <div class="ledger-card-field">
          <span class="ledger-card-label">Due</span>
          <span class="ledger-card-value financial due">${dueStr}</span>
        </div>
        <div class="ledger-card-field">
          <span class="ledger-card-label">Electricity</span>
          <span class="ledger-card-value financial">${elecStr}</span>
        </div>
        <div class="ledger-card-field">
          <span class="ledger-card-label">Floor</span>
          <span class="ledger-card-value">Floor ${room.floor}</span>
        </div>
      </div>
      ${ownerLoggedIn ? `
      <div style="display:flex;gap:8px;padding-top:8px;border-top:1px solid var(--border-light);">
        <button class="action-btn action-btn-edit" style="flex:1;" data-room="${room.roomNo}"><i class="fa-solid fa-pen"></i> Edit</button>
        <button class="action-btn action-btn-delete" data-room="${room.roomNo}"><i class="fa-solid fa-trash"></i></button>
      </div>` : ''}
    `;

    card.addEventListener('click', (e) => {
      if (e.target.closest('.action-btn')) return;
      document.querySelector('[data-view="dashboard"]')?.click();
      window.selectRoom(room.roomNo);
      window.dispatchEvent(new CustomEvent('roomSelectTrigger', { detail: { roomNo: room.roomNo } }));
    });

    card.querySelector('.action-btn-edit')?.addEventListener('click', (e) => { e.stopPropagation(); openEditRoomModal(room.roomNo); });
    card.querySelector('.action-btn-delete')?.addEventListener('click', (e) => { e.stopPropagation(); confirmDeleteRoom(room.roomNo); });

    cardsContainer.appendChild(card);
  });
}

function confirmDeleteRoom(roomNo) {
  if (!isOwner()) return;
  const room = rooms.find(r => r.roomNo === roomNo);
  if (!room) return;

  if (confirm(`Are you sure you want to reset Room ${roomNo} (${room.tenant}) to Vacant? This will clear all billing data.`)) {
    const idx = rooms.findIndex(r => r.roomNo === roomNo);
    rooms[idx] = {
      ...rooms[idx],
      tenant: 'Vacant',
      moveInDate: '-',
      appliedDate: '-',
      amountPaid: 0,
      amountDue: 0,
      extraCharges: 0,
      extraChargesNotes: 'None',
      electricityBill: 0,
      meterInitial: 0,
      meterCurrent: 0,
      status: 'vacant'
    };
    saveData();
    initStats();
    renderLedgerTable();
    window.dispatchEvent(new CustomEvent('roomDataUpdated'));
    showToast(`Room ${roomNo} reset to vacant.`, 'success');
  }
}

// ==========================================
// 9. Owner Edit Room Modal
// ==========================================

function initEditRoomModal() {
  const modal = document.getElementById('edit-room-modal');
  const form = document.getElementById('edit-room-form');

  document.getElementById('edit-modal-close')?.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  document.getElementById('edit-modal-cancel')?.addEventListener('click', () => {
    modal.style.display = 'none';
  });

  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.style.display = 'none';
  });

  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const roomNo = document.getElementById('edit-target-room-no').value;
    const idx = rooms.findIndex(r => r.roomNo === roomNo);
    if (idx === -1) return;

    rooms[idx] = {
      ...rooms[idx],
      status: document.getElementById('edit-room-status').value,
      tenant: document.getElementById('edit-tenant-name-val').value || 'Vacant',
      moveInDate: document.getElementById('edit-move-in-date-val').value || '-',
      appliedDate: document.getElementById('edit-applied-date-val').value || '-',
      meterInitial: parseFloat(document.getElementById('edit-meter-initial-val').value) || 0,
      meterCurrent: parseFloat(document.getElementById('edit-meter-current-val').value) || 0,
      amountPaid: parseFloat(document.getElementById('edit-amount-paid-val').value) || 0,
      amountDue: parseFloat(document.getElementById('edit-amount-due-val').value) || 0,
      extraCharges: parseFloat(document.getElementById('edit-extra-val-val').value) || 0,
      extraChargesNotes: document.getElementById('edit-extra-notes-val').value || 'None',
      electricityBill: parseFloat(document.getElementById('edit-meter-current-val').value || 0) - parseFloat(document.getElementById('edit-meter-initial-val').value || 0)
    };

    saveData();
    initStats();
    renderLedgerTable();
    window.selectRoom(roomNo);
    window.dispatchEvent(new CustomEvent('roomDataUpdated'));
    modal.style.display = 'none';
    showToast(`Room ${roomNo} details updated!`, 'success');
  });
}

function openEditRoomModal(roomNo) {
  if (!isOwner()) return;

  const room = rooms.find(r => r.roomNo === roomNo);
  if (!room) return;

  document.getElementById('edit-room-title').textContent = roomNo;
  document.getElementById('edit-target-room-no').value = roomNo;
  document.getElementById('edit-room-status').value = room.status;
  document.getElementById('edit-tenant-name-val').value = room.tenant !== 'Vacant' ? room.tenant : '';
  document.getElementById('edit-move-in-date-val').value = room.moveInDate !== '-' ? room.moveInDate : '';
  document.getElementById('edit-applied-date-val').value = room.appliedDate !== '-' ? room.appliedDate : '';
  document.getElementById('edit-meter-initial-val').value = room.meterInitial || '';
  document.getElementById('edit-meter-current-val').value = room.meterCurrent || '';
  document.getElementById('edit-amount-paid-val').value = room.amountPaid || '';
  document.getElementById('edit-amount-due-val').value = room.amountDue || '';
  document.getElementById('edit-extra-val-val').value = room.extraCharges || '';
  document.getElementById('edit-extra-notes-val').value = room.extraChargesNotes || '';

  document.getElementById('edit-room-modal').style.display = 'flex';
}

window.openEditRoomModal = openEditRoomModal;

// ==========================================
// 10. Complaints
// ==========================================

function initComplaintsTab() {
  const form = document.getElementById('complaint-form');
  const roomDropdown = document.getElementById('complaint-room');
  const user = getCurrentUser();

  if (!form || !roomDropdown) return;

  roomDropdown.innerHTML = `<option value="" disabled selected>Select Room</option>`;
  rooms.forEach(r => {
    if (r.status === 'occupied') {
      const opt = document.createElement('option');
      opt.value = r.roomNo;
      opt.textContent = `Room ${r.roomNo} (${r.tenant})`;
      roomDropdown.appendChild(opt);
    }
  });

  // If tenant, pre-select their room and disable change
  if (user && user.role === 'tenant') {
    roomDropdown.value = user.roomNo;
    roomDropdown.disabled = true;
  } else {
    roomDropdown.disabled = false;
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const roomNo = roomDropdown.value;
    const category = document.getElementById('complaint-category').value;
    const urgency = document.getElementById('complaint-urgency').value;
    const desc = document.getElementById('complaint-desc').value;

    const newComplaint = {
      id: crypto.randomUUID(),
      roomNo,
      category,
      urgency,
      desc,
      status: 'pending',
      date: new Date().toISOString().split('T')[0]
    };

    complaints.unshift(newComplaint);
    saveData();
    initStats();
    renderComplaintsList();
    showToast('Complaint registered!', 'success');
    form.reset();

    // Restore tenant's room after reset
    if (user && user.role === 'tenant') {
      roomDropdown.value = user.roomNo;
      roomDropdown.disabled = true;
    }
  });

  renderComplaintsList();
}

function renderComplaintsList() {
  const container = document.getElementById('complaints-list');
  if (!container) return;
  container.innerHTML = '';

  if (complaints.length === 0) {
    container.innerHTML = `<div style="text-align:center;color:var(--text-dark);padding:30px;">No registered complaints.</div>`;
    return;
  }

  const ownerLoggedIn = isOwner();

  complaints.forEach(item => {
    const card = document.createElement('div');
    card.className = 'complaint-card glass';

    const urgencyColors = { low: 'var(--success)', medium: 'var(--warning)', high: 'var(--danger)' };

    const ownerActions = ownerLoggedIn ? `
      <div class="complaint-actions">
        ${item.status === 'pending' ? `
          <button class="action-btn action-btn-edit resolve-btn" data-id="${item.id}">
            <i class="fa-solid fa-check"></i> Resolve
          </button>
        ` : ''}
        <button class="action-btn action-btn-delete delete-complaint-btn" data-id="${item.id}">
          <i class="fa-solid fa-trash"></i> Delete
        </button>
      </div>
    ` : '';

    card.innerHTML = `
      <div class="complaint-card-header">
        <div class="complaint-meta">
          <span class="complaint-room">Room ${item.roomNo}</span>
          <span class="complaint-urgency-badge ${item.urgency}">${item.urgency} Priority</span>
        </div>
        <div class="complaint-status ${item.status}">
          <span>${item.status === 'pending' ? '🔍 Investigating' : '✅ Resolved'}</span>
        </div>
      </div>
      <p class="complaint-desc">${item.desc}</p>
      <div class="complaint-footer">
        <span class="complaint-category"><i class="fa-solid fa-toolbox"></i> ${item.category}</span>
        <span>${formatDate(item.date)}</span>
      </div>
      ${ownerActions}
    `;

    card.querySelector('.resolve-btn')?.addEventListener('click', () => resolveComplaint(item.id));
    card.querySelector('.delete-complaint-btn')?.addEventListener('click', () => deleteComplaint(item.id));

    container.appendChild(card);
  });
}

function resolveComplaint(id) {
  const idx = complaints.findIndex(c => c.id === id);
  if (idx !== -1) {
    complaints[idx].status = 'resolved';
    saveData();
    initStats();
    renderComplaintsList();
    showToast('Complaint marked as resolved.', 'success');
  }
}

function deleteComplaint(id) {
  if (!isOwner()) return;
  if (confirm('Delete this complaint record permanently?')) {
    complaints = complaints.filter(c => c.id !== id);
    saveData();
    initStats();
    renderComplaintsList();
    showToast('Complaint deleted.', 'info');
  }
}

// ==========================================
// 11. Reviews
// ==========================================

const activeRatingDraft = { service: 5, facilities: 5, cleanliness: 5, behavior: 5 };

function initReviewsTab() {
  const starsGroup = document.querySelectorAll('.stars-interactive');
  const reviewForm = document.getElementById('review-form');
  if (!reviewForm) return;

  starsGroup.forEach(group => {
    const type = group.getAttribute('data-rating-type');
    const stars = group.querySelectorAll('i');

    stars.forEach((s, idx) => {
      if (idx < activeRatingDraft[type]) s.classList.add('active');
    });

    stars.forEach(star => {
      star.addEventListener('click', () => {
        const val = parseInt(star.getAttribute('data-value'));
        activeRatingDraft[type] = val;
        stars.forEach(s => {
          s.classList.toggle('active', parseInt(s.getAttribute('data-value')) <= val);
        });
      });
    });
  });

  // Auto-fill name/room if logged in
  const user = getCurrentUser();
  if (user && user.role === 'tenant') {
    const authorInput = document.getElementById('review-author');
    const roomInput = document.getElementById('review-room-no');
    if (authorInput && !authorInput.value) authorInput.value = user.name;
    if (roomInput && !roomInput.value) roomInput.value = user.roomNo;
  }

  reviewForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const authorVal = document.getElementById('review-author').value.trim();
    const roomNoVal = document.getElementById('review-room-no').value.trim();
    const reviewText = document.getElementById('review-text').value.trim();

    const newReview = {
      id: crypto.randomUUID(),
      author: authorVal || 'Anonymous Tenant',
      roomNo: roomNoVal || 'N/A',
      date: new Date().toISOString().split('T')[0],
      text: reviewText,
      ratings: { ...activeRatingDraft }
    };

    reviews.unshift(newReview);
    saveData();
    renderReviewsPanel();
    showToast('Review submitted!', 'success');
    reviewForm.reset();
    Object.keys(activeRatingDraft).forEach(k => { activeRatingDraft[k] = 5; });
    starsGroup.forEach(group => {
      group.querySelectorAll('i').forEach(s => s.classList.add('active'));
    });
  });

  renderReviewsPanel();
}

function renderReviewsPanel() {
  const listContainer = document.getElementById('reviews-list');
  if (!listContainer) return;
  listContainer.innerHTML = '';

  if (reviews.length === 0) {
    listContainer.innerHTML = `<div style="text-align:center;color:var(--text-dark);padding:30px;">No reviews yet. Be the first!</div>`;
    document.getElementById('reviews-avg-rating').textContent = '—';
    return;
  }

  let totals = { service: 0, facilities: 0, cleanliness: 0, behavior: 0 };
  reviews.forEach(rev => {
    totals.service += rev.ratings.service;
    totals.facilities += rev.ratings.facilities;
    totals.cleanliness += rev.ratings.cleanliness;
    totals.behavior += rev.ratings.behavior;
  });

  const count = reviews.length;
  const avgs = {
    service: (totals.service / count).toFixed(1),
    facilities: (totals.facilities / count).toFixed(1),
    cleanliness: (totals.cleanliness / count).toFixed(1),
    behavior: (totals.behavior / count).toFixed(1),
  };
  const overallAvg = ((parseFloat(avgs.service) + parseFloat(avgs.facilities) + parseFloat(avgs.cleanliness) + parseFloat(avgs.behavior)) / 4).toFixed(1);

  document.getElementById('reviews-avg-rating').textContent = overallAvg;
  document.getElementById('reviews-count').textContent = count;

  const starsContainer = document.getElementById('reviews-avg-stars');
  starsContainer.innerHTML = '';
  const full = Math.floor(overallAvg);
  const half = overallAvg % 1 >= 0.5 ? 1 : 0;
  for (let i = 0; i < full; i++) starsContainer.innerHTML += `<i class="fa-solid fa-star"></i>`;
  if (half) starsContainer.innerHTML += `<i class="fa-solid fa-star-half-stroke"></i>`;
  for (let i = 0; i < 5 - full - half; i++) starsContainer.innerHTML += `<i class="fa-regular fa-star" style="color:var(--text-dark);"></i>`;

  ['service', 'facilities', 'cleanliness', 'behavior'].forEach(k => {
    document.getElementById(`bar-val-${k}`).textContent = `${avgs[k]}/5`;
    document.getElementById(`bar-fill-${k}`).style.width = `${(avgs[k] / 5) * 100}%`;
  });

  const ownerLoggedIn = isOwner();

  reviews.forEach(item => {
    const card = document.createElement('div');
    card.className = 'review-card glass';
    const itemAvg = ((item.ratings.service + item.ratings.facilities + item.ratings.cleanliness + item.ratings.behavior) / 4).toFixed(1);
    let starsHtml = '';
    for (let i = 1; i <= 5; i++) {
      starsHtml += i <= Math.round(itemAvg)
        ? `<i class="fa-solid fa-star"></i>`
        : `<i class="fa-regular fa-star" style="color:var(--text-dark);"></i>`;
    }

    card.innerHTML = `
      <div class="review-card-header">
        <div class="reviewer-identity">
          <div class="reviewer-avatar-mini">${item.author[0].toUpperCase()}</div>
          <div>
            <div class="reviewer-name">${item.author}</div>
            <div class="review-stars" style="margin-top:2px;">${starsHtml}<span style="font-size:0.72rem;color:var(--text-muted);margin-left:5px;">(${itemAvg}/5)</span></div>
          </div>
        </div>
        <div class="review-date">
          <div>Room ${item.roomNo}</div>
          <div style="font-size:0.68rem;color:var(--text-dark);margin-top:2px;">${formatDate(item.date)}</div>
          ${ownerLoggedIn ? `<button class="action-btn action-btn-delete" style="margin-top:6px;font-size:0.7rem;" data-id="${item.id}"><i class="fa-solid fa-trash"></i></button>` : ''}
        </div>
      </div>
      <p class="review-text">${item.text}</p>
    `;

    card.querySelector('.action-btn-delete')?.addEventListener('click', () => deleteReview(item.id));
    listContainer.appendChild(card);
  });
}

function deleteReview(id) {
  if (!isOwner()) return;
  if (confirm('Delete this review permanently?')) {
    reviews = reviews.filter(r => r.id !== id);
    saveData();
    renderReviewsPanel();
    showToast('Review deleted.', 'info');
  }
}

// ==========================================
// 12. Owner Details
// ==========================================

function initOwnerDetails() {
  const _currentUser = getCurrentUser();
  document.getElementById('owner-name-display').textContent = ownerData.name;
  document.getElementById('owner-phone').textContent = ownerData.phone;
  document.getElementById('owner-email').textContent = ownerData.email;
  document.getElementById('owner-avatar-fallback').textContent = 'RS';

  // Clear any existing corrupted data
  const ownerAvatarImg = document.getElementById('owner-avatar-img');
  const ownerAvatarFallback = document.getElementById('owner-avatar-fallback');
  ownerAvatarImg.src = '';
  ownerAvatarImg.style.display = 'none';
  ownerAvatarFallback.style.display = 'flex';

  // Load owner profile photo
  const ownerProfile = GOOGLE_PROFILES.find(p => p.role === 'owner');
  if (ownerProfile) {
    const savedPhoto = getProfilePhoto(ownerProfile.uid);
    if (savedPhoto && savedPhoto.startsWith('data:')) {
      ownerAvatarImg.src = savedPhoto;
      ownerAvatarImg.style.display = 'block';
      ownerAvatarFallback.style.display = 'none';
      if (_currentUser && _currentUser.role === 'owner') {
        document.getElementById('owner-remove-photo-btn').style.display = 'flex';
      }
    }
  }

  // Setup owner photo upload
  const ownerPhotoUploadBtn = document.querySelector('.owner-avatar-upload-btn');
  const ownerPhotoUpload = document.getElementById('owner-photo-upload');
  
  if (_currentUser && _currentUser.role !== 'owner') {
    if (ownerPhotoUploadBtn) ownerPhotoUploadBtn.style.display = 'none';
  } else {
    if (ownerPhotoUploadBtn) ownerPhotoUploadBtn.style.display = 'flex';
    if (ownerPhotoUpload) {
      ownerPhotoUpload.onchange = (e) => {
        const file = e.target.files[0];
        if (file) {
          handleImageUpload(file, 'owner');
        }
        e.target.value = '';
      };
    }
  }

  // Setup owner photo remove
  const ownerRemoveBtn = document.getElementById('owner-remove-photo-btn');
  ownerRemoveBtn?.addEventListener('click', () => {
    if (confirm('Remove your profile picture?')) {
      const ownerProfile = GOOGLE_PROFILES.find(p => p.role === 'owner');
      if (ownerProfile) {
        localStorage.removeItem(`resivault_photo_${ownerProfile.uid}`);
        ownerAvatarImg.src = '';
        ownerAvatarImg.style.display = 'none';
        ownerAvatarFallback.style.display = 'flex';
        ownerRemoveBtn.style.display = 'none';
        
        // Update current user if owner is logged in
        if (_currentUser && _currentUser.role === 'owner') {
          _currentUser.photo = null;
          saveSession(_currentUser);
          updateSidebarUserWidget(_currentUser);
        }
        
        showToast('Profile picture removed', 'info');
      }
    }
  });
}

// ==========================================
// 13. Helper — Format Date
// ==========================================

function formatDate(dateStr) {
  if (!dateStr || dateStr === '-') return '—';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ==========================================
// Image Upload Handler
// ==========================================

function handleImageUpload(file, userType, user = null) {
  const _currentUser = getCurrentUser();
  // Validate file type
  const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    showToast('Please upload a valid image file (JPG, PNG, GIF, or WebP)', 'error');
    return;
  }

  // Validate file size (max 5MB)
  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    showToast('Image size must be less than 5MB', 'error');
    return;
  }

  // Create image element to load and validate
  const img = new Image();
  const reader = new FileReader();

  reader.onload = (e) => {
    img.src = e.target.result;
  };

  img.onload = () => {
    // Create canvas to resize image if needed (max 500x500 for profile picture)
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    
    const maxSize = 500;
    let width = img.width;
    let height = img.height;

    if (width > height) {
      if (width > maxSize) {
        height *= maxSize / width;
        width = maxSize;
      }
    } else {
      if (height > maxSize) {
        width *= maxSize / height;
        height = maxSize;
      }
    }

    canvas.width = width;
    canvas.height = height;

    // Draw and resize image
    ctx.drawImage(img, 0, 0, width, height);

    // Convert to compressed JPEG
    const compressedDataUrl = canvas.toDataURL('image/jpeg', 0.85);

    // Save based on user type
    if (userType === 'owner') {
      const ownerProfile = GOOGLE_PROFILES.find(p => p.role === 'owner');
      if (ownerProfile) {
        saveProfilePhoto(ownerProfile.uid, compressedDataUrl);
        const ownerAvatarImg = document.getElementById('owner-avatar-img');
        const ownerAvatarFallback = document.getElementById('owner-avatar-fallback');
        ownerAvatarImg.src = compressedDataUrl;
        ownerAvatarImg.style.display = 'block';
        ownerAvatarFallback.style.display = 'none';
        
        const removeBtn = document.getElementById('owner-remove-photo-btn');
        if (removeBtn) removeBtn.style.display = 'flex';
        
        // Update sidebar if owner is logged in
        if (_currentUser && _currentUser.role === 'owner') {
          _currentUser.photo = compressedDataUrl;
          saveSession(_currentUser);
          updateSidebarUserWidget(_currentUser);
        }
        
        showToast('Profile picture updated!', 'success');
      }
    } else if (userType === 'tenant' && user) {
      saveProfilePhoto(user.uid, compressedDataUrl);
      const avatarImg = document.getElementById('tenant-avatar-img');
      const avatarFallback = document.getElementById('tenant-avatar-fallback');
      avatarImg.src = compressedDataUrl;
      avatarImg.style.display = 'block';
      avatarFallback.style.display = 'none';
      if (_currentUser && _currentUser.uid === user.uid) {
        _currentUser.photo = compressedDataUrl;
        saveSession(_currentUser);
      }
      updateSidebarUserWidget({ ...user, photo: compressedDataUrl });
      showToast('Profile photo updated!', 'success');
    } else if (userType === 'tenant-profile-edit' && user) {
      saveProfilePhoto(user.uid, compressedDataUrl);
      const avatarImg = document.getElementById('profile-edit-avatar-img');
      const avatarFallback = document.getElementById('profile-edit-avatar-fallback');
      avatarImg.src = compressedDataUrl;
      avatarImg.style.display = 'block';
      avatarFallback.style.display = 'none';
      
      const removeBtn = document.getElementById('profile-edit-remove-photo-btn');
      if (removeBtn) removeBtn.style.display = 'flex';
      
      // Update current user
      _currentUser.photo = compressedDataUrl;
      saveSession(_currentUser);
      updateSidebarUserWidget(_currentUser);
      
      showToast('Profile picture updated!', 'success');
    }
  };

  img.onerror = () => {
    showToast('Failed to load image. Please try another file.', 'error');
  };

  reader.readAsDataURL(file);
}

function formatMonth(monthStr) {
  if (!monthStr) return '—';
  const [year, month] = monthStr.split('-');
  const date = new Date(year, month - 1);
  return date.toLocaleDateString('en-IN', { year: 'numeric', month: 'long' });
}

// ==========================================
// 15. Payment History Tab
// ==========================================

let currentHistoryRoomNo = null;

function initHistoryTab() {
  const searchInput = document.getElementById('history-search');
  const filterBtns = document.querySelectorAll('.history-filter-tabs .filter-btn');

  searchInput?.addEventListener('input', (e) => {
    const query = e.target.value.toLowerCase();
    filterHistoryRooms(query);
  });

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const filter = btn.dataset.filter;
      filterHistoryRooms(searchInput?.value?.toLowerCase() || '', filter);
    });
  });

  // Expose function to global scope for room selection from 3D view
  window.showRoomHistory = (roomNo) => {
    const currentUser = getCurrentUser();
    // Restrict access for tenants
    if (currentUser && currentUser.role === 'tenant' && currentUser.roomNo !== roomNo) {
      showToast('You can only view history for your own room.', 'error');
      return;
    }
    currentHistoryRoomNo = roomNo;
    renderRoomHistory(roomNo);
    // Switch to history view
    document.querySelector('[data-view="history"]')?.click();
  };
}

function filterHistoryRooms(query, filter = 'all') {
  const _currentUser = getCurrentUser();
  let filteredRooms = rooms.filter(room => {
    // If tenant, only search their own room
    if (_currentUser && _currentUser.role === 'tenant' && room.roomNo !== _currentUser.roomNo) return false;

    const matchesQuery = room.tenant.toLowerCase().includes(query) ||
                        room.roomNo.toLowerCase().includes(query);
    const matchesFilter = filter === 'all' ||
                         (filter === 'occupied' && room.status === 'occupied') ||
                         (filter === 'vacant' && room.status === 'vacant');
    return matchesQuery && matchesFilter;
  });

  if (filteredRooms.length === 1) {
    renderRoomHistory(filteredRooms[0].roomNo);
  } else if (filteredRooms.length > 1) {
    // Show room selection if multiple matches
    showHistoryRoomSelection(filteredRooms);
  } else {
    showHistoryEmptyState();
  }
}

function showHistoryRoomSelection(roomList) {
  const container = document.getElementById('history-records-container');
  const emptyState = document.getElementById('history-empty-state');
  const content = document.getElementById('history-content');

  emptyState.style.display = 'none';
  content.style.display = 'none';

  container.innerHTML = `
    <div class="history-room-selection glass">
      <h3 style="margin-bottom: 15px;">Select a Room</h3>
      <div class="history-room-list">
        ${roomList.map(room => `
          <div class="history-room-item" onclick="showRoomHistory('${room.roomNo}')">
            <div class="history-room-badge">${room.roomNo}</div>
            <div class="history-room-info">
              <div class="history-room-tenant">${room.tenant}</div>
              <div class="history-room-status ${room.status}">${room.status}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function showHistoryEmptyState() {
  const container = document.getElementById('history-records-container');
  const emptyState = document.getElementById('history-empty-state');
  const content = document.getElementById('history-content');

  container.innerHTML = `
    <div id="history-empty-state" style="text-align: center; padding: 40px; color: var(--text-muted);">
      <i class="fa-solid fa-clock-rotate-left" style="font-size: 3rem; margin-bottom: 15px;"></i>
      <h3>Select a Room to View Payment History</h3>
      <p style="font-size: 0.85rem; margin-top: 5px;">Click on a room in the 3D visualizer or search above to view monthly payment records.</p>
    </div>
    <div id="history-content" style="display: none;"></div>
  `;
}

function renderRoomHistory(roomNo) {
  const room = rooms.find(r => r.roomNo === roomNo);
  if (!room) return;

  const container = document.getElementById('history-records-container');
  const emptyState = document.getElementById('history-empty-state');
  const content = document.getElementById('history-content');

  if (!container) return;

  container.innerHTML = `
    <div id="history-empty-state" style="text-align: center; padding: 40px; color: var(--text-muted); display: none;">
      <i class="fa-solid fa-clock-rotate-left" style="font-size: 3rem; margin-bottom: 15px;"></i>
      <h3>Select a Room to View Payment History</h3>
      <p style="font-size: 0.85rem; margin-top: 5px;">Click on a room in the 3D visualizer or search above to view monthly payment records.</p>
    </div>
    <div id="history-content" style="display: block;">
      <div class="history-room-header glass" style="margin-bottom: 24px; display: flex; justify-content: space-between; align-items: center; padding: 20px; border-radius: var(--radius-md);">
        <div>
          <h2 class="room-badge-large" id="history-room-no" style="font-size: 2rem;">${room.roomNo}</h2>
          <span class="room-floor-badge" id="history-room-floor" style="margin-left: 12px; font-size: 0.9rem;">Floor ${room.floor}</span>
        </div>
        <div class="history-tenant-info" style="text-align: right;">
          <div style="font-size: 0.85rem; color: var(--text-muted); text-transform: uppercase; font-weight: 600;">Current Tenant</div>
          <span id="history-tenant-name" style="font-size: 1.2rem; font-weight: 700; color: var(--text-main);">${room.tenant}</span>
        </div>
      </div>
      <div class="history-monthly-records" id="history-monthly-records"></div>
    </div>
  `;

  const recordsContainer = document.getElementById('history-monthly-records');
  const roomHistory = paymentHistory.filter(h => h.roomNo === roomNo).sort((a, b) => b.month.localeCompare(a.month));

  if (roomHistory.length === 0) {
    recordsContainer.innerHTML = `
      <div class="glass" style="padding: 40px; text-align: center; color: var(--text-muted); border-radius: var(--radius-md);">
        <i class="fa-solid fa-file-invoice" style="font-size: 2.5rem; margin-bottom: 15px; color: var(--primary);"></i>
        <h3 style="color: var(--text-main); margin-bottom: 5px;">No Records Yet</h3>
        <p>No payment history records found for this room.</p>
      </div>
    `;
    return;
  }

  // Calculate totals
  let totalPaid = 0;
  let totalDue = 0;
  let totalExpected = 0;

  roomHistory.forEach(record => {
    totalPaid += record.amountPaid;
    totalDue += record.amountDue;
    totalExpected += (record.amountPaid + record.amountDue);
  });

  recordsContainer.innerHTML = `
    <div class="history-summary-cards">
      <div class="history-summary-card glass">
        <div class="history-summary-label">Total Paid</div>
        <div class="history-summary-value paid">₹${totalPaid.toLocaleString()}</div>
      </div>
      <div class="history-summary-card glass">
        <div class="history-summary-label">Total Billed</div>
        <div class="history-summary-value">₹${totalExpected.toLocaleString()}</div>
      </div>
      <div class="history-summary-card glass" style="border-left: 4px solid var(--danger);">
        <div class="history-summary-label">Pending Balance</div>
        <div class="history-summary-value due">₹${totalDue.toLocaleString()}</div>
      </div>
    </div>

    <div class="table-container glass">
      <table class="excel-table">
        <thead>
          <tr>
            <th>Month</th>
            <th>Status</th>
            <th>Base Rent</th>
            <th>Electricity</th>
            <th>Extra</th>
            <th>Total Billed</th>
            <th>Amount Paid</th>
            <th>Pending Due</th>
            <th>Notes</th>
          </tr>
        </thead>
        <tbody>
          ${roomHistory.map(record => {
            const monthlyTotal = record.amountPaid + record.amountDue;
            const isDue = record.amountDue > 0;
            return `
              <tr>
                <td style="font-weight: 700;">${formatMonth(record.month)}</td>
                <td>
                  <span class="history-record-status ${isDue ? 'due' : 'paid'}">
                    ${isDue ? 'Pending' : 'Paid'}
                  </span>
                </td>
                <td>₹${(monthlyTotal - record.electricityBill - record.extraCharges).toLocaleString()}</td>
                <td>₹${record.electricityBill.toLocaleString()}</td>
                <td>₹${record.extraCharges.toLocaleString()}</td>
                <td style="font-weight: 600;">₹${monthlyTotal.toLocaleString()}</td>
                <td class="paid">₹${record.amountPaid.toLocaleString()}</td>
                <td class="${isDue ? 'due' : ''}" style="font-weight: 600;">
                  ${isDue ? `₹${record.amountDue.toLocaleString()}` : '-'}
                </td>
                <td style="max-width: 200px; font-size: 0.8rem; color: var(--text-muted);">
                  ${record.notes || '-'}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    </div>
  `;
}

// ==========================================
// 16. Rental Profiles Tab (Owner Only)
// ==========================================

function initRentalProfilesTab() {
  if (!isOwner()) return;

  renderRentalProfiles();
  renderProfileRequests();
}

function renderProfileRequests() {
  const reqContainer = document.getElementById('rental-profiles-requests');
  if (!reqContainer) return;
  const pendingRequests = profileEditRequests.filter(r => r.status === 'pending');
  
  if (pendingRequests.length === 0) {
    reqContainer.style.display = 'none';
    return;
  }
  
  reqContainer.style.display = 'block';
  reqContainer.innerHTML = `
    <h3 style="margin-bottom: 12px; color: var(--warning);"><i class="fa-solid fa-code-pull-request"></i> Pending Profile Update Requests</h3>
    <div style="display: flex; flex-direction: column; gap: 12px;">
      ${pendingRequests.map(req => `
        <div class="glass" style="padding: 16px; display: flex; justify-content: space-between; align-items: center; border-left: 4px solid var(--warning);">
          <div>
            <div style="font-weight: 600;">Room ${req.roomNo} - ${req.newName}</div>
            <div style="font-size: 0.85rem; color: var(--text-muted);">
              Requested Email: ${req.newEmail} | Phone: ${req.newPhone || 'N/A'}
            </div>
          </div>
          <div style="display: flex; gap: 8px;">
            <button class="btn" style="background: var(--success);" onclick="approveProfileRequest('${req.id}')">Approve</button>
            <button class="btn" style="background: var(--danger);" onclick="rejectProfileRequest('${req.id}')">Reject</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

window.approveProfileRequest = function(id) {
  const reqIndex = profileEditRequests.findIndex(r => r.id === id);
  if (reqIndex === -1) return;
  const req = profileEditRequests[reqIndex];
  
  // Update Room
  const room = rooms.find(r => r.roomNo === req.roomNo);
  if (room) {
    room.tenant = req.newName;
    room.contact = req.newPhone;
  }
  
  // Update Global User Profile (if it exists)
  const userProfile = GOOGLE_PROFILES.find(p => p.uid === req.uid);
  if (userProfile) {
    userProfile.name = req.newName;
    userProfile.email = req.newEmail;
    userProfile.phone = req.newPhone;
    userProfile.initials = req.newName.split(' ').map(n => n[0]).join('').slice(0, 2);
  }
  
  req.status = 'approved';
  saveData();
  
  // Notify tenant (will implement next)
  addNotification(req.uid, 'Profile Update Approved', 'Your profile update request has been approved by the owner.', 'success');
  
  renderProfileRequests();
  renderRentalProfiles();
  showToast('Profile request approved', 'success');
};

window.rejectProfileRequest = function(id) {
  const reqIndex = profileEditRequests.findIndex(r => r.id === id);
  if (reqIndex === -1) return;
  const req = profileEditRequests[reqIndex];
  
  req.status = 'rejected';
  saveData();
  
  addNotification(req.uid, 'Profile Update Rejected', 'Your profile update request has been rejected by the owner.', 'error');
  
  renderProfileRequests();
  showToast('Profile request rejected', 'info');
};

async function renderRentalProfiles() {
  const container = document.getElementById('rental-profiles-list');
  if (!container) return;

  container.innerHTML = '<p style="text-align:center; padding: 20px;">Loading tenant profiles...</p>';

  try {
    const q = query(collection(db, "users"), where("role", "==", "tenant"));
    const querySnapshot = await getDocs(q);
    
    const tenantProfiles = [];
    querySnapshot.forEach((doc) => {
      tenantProfiles.push(doc.data());
    });

    if (tenantProfiles.length === 0) {
      container.innerHTML = `
        <div class="glass" style="padding: 30px; text-align: center; color: var(--text-muted);">
          <i class="fa-solid fa-users" style="font-size: 2rem; margin-bottom: 10px;"></i>
          <p>No tenant profiles found.</p>
        </div>
      `;
      return;
    }
    

    container.innerHTML = `
      <div class="table-container glass">
        <table class="excel-table">
          <thead>
            <tr>
              <th style="width: 60px; text-align: center;">Photo</th>
              <th>Tenant Name</th>
              <th>Room No</th>
              <th>Status</th>
              <th>Move-in Date</th>
              <th>Email</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            ${tenantProfiles.map(profile => {
              const room = rooms.find(r => r.roomNo === profile.roomNo);
              const savedPhoto = getProfilePhoto(profile.uid);
              const avatarContent = savedPhoto
                ? `<img src="${savedPhoto}" style="width:100%;height:100%;object-fit:cover;">`
                : profile.initials;
              
              const moveInDate = room && room.moveInDate ? new Date(room.moveInDate).toLocaleDateString('en-IN', {day:'numeric', month:'short', year:'numeric'}) : '-';
              const statusClass = room?.status === 'occupied' ? 'paid' : 'warn';

              return `
                <tr>
                  <td style="text-align: center;">
                    <div class="rental-avatar-sm" style="margin: 0 auto;">${avatarContent}</div>
                  </td>
                  <td style="font-weight: 600; color: var(--text-main);">${profile.name}</td>
                  <td style="font-weight: 700;">${profile.roomNo}</td>
                  <td><span class="history-record-status ${statusClass}">${room?.status || 'Vacant'}</span></td>
                  <td>${moveInDate}</td>
                  <td style="color: var(--text-muted); font-size: 0.8rem;">${profile.email}</td>
                  <td>
                    ${savedPhoto ? `
                      <button class="rental-btn-delete" onclick="deleteTenantPhoto('${profile.uid}', '${profile.name}')">
                        <i class="fa-solid fa-trash-can"></i> Remove Photo
                      </button>
                    ` : `<span style="font-size: 0.75rem; color: var(--text-muted); font-style: italic;">No Photo</span>`}
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p style="color:var(--danger);text-align:center;">Failed to load profiles.</p>';
  }
}

window.deleteTenantPhoto = function(uid, name) {
  const _currentUser = getCurrentUser();
  if (!isOwner()) return;
  if (confirm(`Delete profile picture for ${name}? This action cannot be undone.`)) {
    localStorage.removeItem(`resivault_photo_${uid}`);
    // Update current user if it's the same
    if (_currentUser && _currentUser.uid === uid) {
      _currentUser.photo = null;
      saveSession(_currentUser);
    }
    renderRentalProfiles();
    showToast('Profile picture deleted.', 'info');
  }
};

// ==========================================
// 17. Tenant Profile Edit (Tenant Only)
// ==========================================

function initTenantProfileEdit() {
  if (!isTenant()) return;

  // Load current user data into form
  loadTenantProfileFormData();

  // Setup photo upload
  const photoUpload = document.getElementById('profile-edit-photo-upload');
  photoUpload?.addEventListener('change', (e) => {
    const _currentUser = getCurrentUser();
    const file = e.target.files[0];
    if (file) {
      handleImageUpload(file, 'tenant-profile-edit', _currentUser);
    }
  });

  // Setup photo remove
  const removeBtn = document.getElementById('profile-edit-remove-photo-btn');
  removeBtn?.addEventListener('click', () => {
    const _currentUser = getCurrentUser();
    if (confirm('Remove your profile picture?')) {
      localStorage.removeItem(`resivault_photo_${_currentUser.uid}`);
      _currentUser.photo = null;
      saveSession(_currentUser);
      updateSidebarUserWidget(_currentUser);
      loadTenantProfileFormData();
      showToast('Profile picture removed', 'info');
    }
  });

  // Setup form submission
  const form = document.getElementById('tenant-profile-edit-form');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    saveTenantProfileChanges();
  });
}

function loadTenantProfileFormData() {
  const _currentUser = getCurrentUser();
  if (!_currentUser) return;

  const room = rooms.find(r => r.roomNo === _currentUser.roomNo);
  if (!room) return;

  // Load avatar
  const photo = getProfilePhoto(_currentUser.uid) || _currentUser.photo;
  const avatarImg = document.getElementById('profile-edit-avatar-img');
  const avatarFallback = document.getElementById('profile-edit-avatar-fallback');
  const removeBtn = document.getElementById('profile-edit-remove-photo-btn');

  if (photo && photo.startsWith('data:')) {
    avatarImg.src = photo;
    avatarImg.style.display = 'block';
    avatarFallback.style.display = 'none';
    removeBtn.style.display = 'flex';
  } else {
    avatarImg.style.display = 'none';
    avatarFallback.style.display = 'flex';
    avatarFallback.textContent = _currentUser.initials || _currentUser.name.split(' ').map(n => n[0]).join('').slice(0, 2);
    removeBtn.style.display = 'none';
  }

  // Load form fields
  document.getElementById('profile-edit-name').value = _currentUser.name;
  document.getElementById('profile-edit-email').value = _currentUser.email || '';
  document.getElementById('profile-edit-phone').value = _currentUser.phone || '';

  // Load read-only info
  document.getElementById('profile-edit-room').textContent = room.roomNo;
  document.getElementById('profile-edit-movein').textContent = formatDate(room.moveInDate);
  document.getElementById('profile-edit-uid').textContent = _currentUser.uid?.slice(0, 16) + '…' || '—';
}

function saveTenantProfileChanges() {
  const _currentUser = getCurrentUser();
  if (!_currentUser) return;

  const newName = document.getElementById('profile-edit-name').value.trim();
  const newEmail = document.getElementById('profile-edit-email').value.trim();
  const newPhone = document.getElementById('profile-edit-phone').value.trim();

  if (!newName || !newEmail) {
    showToast('Name and email are required', 'error');
    return;
  }

  // Create a profile edit request
  const newRequest = {
    id: Date.now().toString(),
    uid: _currentUser.uid,
    roomNo: _currentUser.roomNo,
    newName: newName,
    newEmail: newEmail,
    newPhone: newPhone,
    timestamp: new Date().toISOString(),
    status: 'pending'
  };

  // Remove existing pending request for this user if any
  profileEditRequests = profileEditRequests.filter(req => req.uid !== _currentUser.uid || req.status !== 'pending');
  profileEditRequests.push(newRequest);
  saveData();

  showToast('Profile update request sent to Owner for approval', 'success');
  // Refresh the UI to reset back to original
  loadTenantProfileFormData();
}

// ==========================================
// 14. Toast Notifications
// ==========================================

function showToast(message, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${type} glass`;

  const icons = { success: 'fa-solid fa-circle-check', error: 'fa-solid fa-circle-xmark', info: 'fa-solid fa-circle-info' };
  toast.innerHTML = `<i class="${icons[type] || icons.info}"></i><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'slideIn 0.3s ease reverse forwards';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

window.showToast = showToast;

// ==========================================
// 15. Notification System
// ==========================================

function addNotification(uid, title, message, type = 'info') {
  const newNotif = {
    id: Date.now().toString(),
    uid: uid,
    title: title,
    message: message,
    type: type,
    timestamp: new Date().toISOString(),
    read: false
  };
  notifications.unshift(newNotif); // Add to beginning
  saveData();
  renderNotifications();
}
window.addNotification = addNotification;

function renderNotifications() {
  const _currentUser = getCurrentUser();
  if (!_currentUser) return;
  
  const notifBtn = document.getElementById('notification-btn');
  const notifBadge = document.getElementById('notification-badge');
  const notifList = document.getElementById('notification-list');
  
  if (!notifBtn || !notifList) return;
  
  // Filter notifications for current user (or broadcast if uid is 'all')
  const userNotifs = notifications.filter(n => n.uid === _currentUser.uid || n.uid === 'all');
  const unreadCount = userNotifs.filter(n => !n.read).length;
  
  if (unreadCount > 0) {
    notifBadge.textContent = unreadCount > 9 ? '9+' : unreadCount;
    notifBadge.style.display = 'block';
  } else {
    notifBadge.style.display = 'none';
  }
  
  if (userNotifs.length === 0) {
    notifList.innerHTML = `<div style="padding: 20px; text-align: center; color: var(--text-muted); font-size: 0.9rem;">No notifications</div>`;
    return;
  }
  
  notifList.innerHTML = userNotifs.map(n => {
    const iconColor = n.type === 'error' ? 'var(--danger)' : n.type === 'success' ? 'var(--success)' : n.type === 'warning' ? 'var(--warning)' : 'var(--primary)';
    const iconClass = n.type === 'error' ? 'fa-circle-xmark' : n.type === 'success' ? 'fa-circle-check' : n.type === 'warning' ? 'fa-triangle-exclamation' : 'fa-circle-info';
    
    return `
      <div class="notification-item ${n.read ? 'read' : 'unread'}" style="padding: 12px 15px; border-bottom: 1px solid var(--border-light); display: flex; gap: 12px; align-items: flex-start; background: ${n.read ? 'transparent' : 'rgba(99, 102, 241, 0.05)'}; transition: var(--transition-fast);">
        <div style="color: ${iconColor}; font-size: 1.2rem; margin-top: 2px;"><i class="fa-solid ${iconClass}"></i></div>
        <div style="flex: 1;">
          <div style="font-weight: 600; font-size: 0.9rem; margin-bottom: 2px; color: var(--text-main);">${n.title}</div>
          <div style="font-size: 0.8rem; color: var(--text-muted); line-height: 1.4;">${n.message}</div>
          <div style="font-size: 0.7rem; color: var(--text-muted); margin-top: 6px; opacity: 0.7;">${new Date(n.timestamp).toLocaleString()}</div>
        </div>
      </div>
    `;
  }).join('');
}

function initNotifications(user) {
  renderNotifications();
  
  const notifBtn = document.getElementById('notification-btn');
  const notifDropdown = document.getElementById('notification-dropdown');
  const markReadBtn = document.getElementById('mark-all-read-btn');
  const sendRemindersBtn = document.getElementById('send-reminders-btn');
  
  if (notifBtn && notifDropdown) {
    // Remove old listeners by cloning
    const newBtn = notifBtn.cloneNode(true);
    notifBtn.parentNode.replaceChild(newBtn, notifBtn);
    
    newBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      notifDropdown.style.display = notifDropdown.style.display === 'none' ? 'block' : 'none';
    });
    
    document.addEventListener('click', (e) => {
      if (!newBtn.contains(e.target) && !notifDropdown.contains(e.target)) {
        notifDropdown.style.display = 'none';
      }
    });
  }
  
  if (markReadBtn) {
    const newMarkBtn = markReadBtn.cloneNode(true);
    markReadBtn.parentNode.replaceChild(newMarkBtn, markReadBtn);
    
    newMarkBtn.addEventListener('click', () => {
      const _currentUser = getCurrentUser();
      if (!_currentUser) return;
      let modified = false;
      notifications.forEach(n => {
        if ((n.uid === _currentUser.uid || n.uid === 'all') && !n.read) {
          n.read = true;
          modified = true;
        }
      });
      if (modified) {
        saveData();
        renderNotifications();
      }
    });
  }
  
  if (sendRemindersBtn) {
    const newSendBtn = sendRemindersBtn.cloneNode(true);
    sendRemindersBtn.parentNode.replaceChild(newSendBtn, sendRemindersBtn);
    
    newSendBtn.addEventListener('click', () => {
      if (!isOwner()) return;
      if (confirm('Send rent and electricity reminders to all tenants based on their current dues?')) {
        let sentCount = 0;
        rooms.forEach(r => {
          if (r.status === 'occupied' && r.tenant !== 'Owner') {
            // Find tenant uid
            const tenantProfile = GOOGLE_PROFILES.find(p => p.roomNo === r.roomNo && p.role === 'tenant');
            if (tenantProfile) {
              const hist = paymentHistory.filter(h => h.roomNo === r.roomNo).sort((a,b) => new Date(b.month) - new Date(a.month));
              const latest = hist[0];
              const dueAmount = latest ? latest.amountDue : 0;
              const elec = latest ? latest.electricityBill : 0;
              
              addNotification(
                tenantProfile.uid,
                'Monthly Payment Reminder',
                `Please pay your pending dues. Rent Due: ₹${dueAmount.toLocaleString()}, Electricity: ₹${elec.toLocaleString()}.`,
                'warning'
              );
              sentCount++;
            }
          }
        });
        showToast(`Sent reminders to ${sentCount} tenants.`, 'success');
        renderAnnouncements(getCurrentUser());
      }
    });
  }
}

// ==========================================
// 16. App Boot
// ==========================================

document.addEventListener('DOMContentLoaded', async () => {
  // Wait for Firestore data to load before rendering anything
  await loadDataFromFirestore();

  // Initialize the auth modal
  initAuthModal();

  // "Explore as Guest" button — loads portal in read-only mode
  document.getElementById('explore-btn')?.addEventListener('click', () => {
    const guestUser = { uid: 'guest', name: 'Guest', initials: 'G', role: 'guest', roomNo: null };
    saveSession(guestUser);
    launchPortal(guestUser);
  });

  // Check for existing session
  const existingSession = loadSession();
  if (existingSession) {
    document.getElementById('landing-screen').style.display = 'none';
    document.getElementById('app-portal-screen').style.display = 'flex';
    launchPortal(existingSession);
  }
});

function initBuildingAnnouncements(user) {
  const formContainer = document.getElementById('notification-form-container');
  const targetSelect = document.getElementById('notification-target');
  const sendBtn = document.getElementById('notification-send-btn');
  const ownerAnnouncementsCard = document.getElementById('owner-announcements-card');
  
  if (ownerAnnouncementsCard) {
    if (user && user.role === 'owner') {
      ownerAnnouncementsCard.style.display = 'block';
    } else {
      ownerAnnouncementsCard.style.display = 'none';
      return; // Tenants do not need the rest of this function
    }
  }

  if (formContainer) {
    if (user && user.role === 'owner') {
      formContainer.style.display = 'flex';
      
      if (targetSelect) {
        targetSelect.innerHTML = '<option value="all">Broadcast to All Tenants</option>';
        const tenants = GOOGLE_PROFILES.filter(p => p.role === 'tenant');
        tenants.forEach(t => {
          const opt = document.createElement('option');
          opt.value = t.uid;
          opt.textContent = `Tenant: ${t.name} (Room ${t.roomNo})`;
          targetSelect.appendChild(opt);
        });
      }
      
      if (sendBtn) {
        // use cloning to remove old listeners
        const newBtn = sendBtn.cloneNode(true);
        sendBtn.parentNode.replaceChild(newBtn, sendBtn);
        
        newBtn.addEventListener('click', () => {
          const title = document.getElementById('notification-title').value.trim();
          const msg = document.getElementById('notification-msg').value.trim();
          const target = document.getElementById('notification-target').value;
          
          if (!title || !msg) {
            showToast('Please enter both title and message.', 'error');
            return;
          }
          
          addNotification(target, title, msg, 'info');
          showToast('Notification sent successfully.', 'success');
          
          document.getElementById('notification-title').value = '';
          document.getElementById('notification-msg').value = '';
          
          renderAnnouncements(user);
        });
      }
    } else {
      formContainer.style.display = 'none';
    }
  }
  
  renderAnnouncements(user);
}

function renderAnnouncements(user) {
  if (!user) return;
  const isOwner = user.role === 'owner';
  const container = document.getElementById(isOwner ? 'announcements-container' : 'tenant-announcements-container');
  
  if (!container) return;
  
  // Filter notifications for this view
  let visibleNotifs = notifications;
  if (!isOwner) {
    visibleNotifs = notifications.filter(n => n.uid === 'all' || n.uid === user.uid);
  } else {
    // Owner can see all notifications they sent (all of them since owner sends all in this app)
  }
  
  container.innerHTML = '';
  if (visibleNotifs.length === 0) {
    container.innerHTML = '<p style="color:var(--text-muted); font-size:0.9rem;">No recent announcements.</p>';
    return;
  }
  
  // Take top 5
  visibleNotifs.slice(0, 5).forEach(n => {
    let targetLabel = '';
    if (isOwner) {
      if (n.uid === 'all') targetLabel = '(All Tenants)';
      else {
        const targetUser = GOOGLE_PROFILES.find(p => p.uid === n.uid);
        targetLabel = targetUser ? `(To: ${targetUser.name})` : '';
      }
    }
    
    const div = document.createElement('div');
    div.style.cssText = 'background: rgba(255,255,255,0.01); border: 1px solid var(--border-light); padding: 14px; border-radius: var(--radius-md);';
    div.innerHTML = `
      <div style="display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 0.8rem; flex-wrap: wrap; gap: 4px;">
        <span style="font-weight: 700; color: var(--secondary);">${n.title} <span style="color:var(--text-dark); font-weight:normal; font-size:0.75rem;">${targetLabel}</span></span>
        <span style="color: var(--text-dark);">${formatDate(n.timestamp)}</span>
      </div>
      <p style="font-size: 0.85rem; color: var(--text-muted); line-height: 1.4;">${n.message}</p>
    `;
    container.appendChild(div);
  });
}

// ==========================================
// 17. Pending Approvals & Move Out
// ==========================================

async function renderPendingApprovals() {
  const container = document.getElementById('pending-approvals-list');
  if (!container) return;
  container.innerHTML = '<p>Loading pending requests...</p>';
  
  try {
    const q = query(collection(db, "users"), where("role", "==", "pending"));
    const querySnapshot = await getDocs(q);
    
    if (querySnapshot.empty) {
      container.innerHTML = '<p style="color:var(--text-muted);">No pending approvals.</p>';
      return;
    }
    
    let html = '';
    const pendingUsers = [];
    querySnapshot.forEach((doc) => {
      pendingUsers.push(doc.data());
    });
    
    pendingUsers.forEach(u => {
      html += `
        <div class="glass" style="padding: 15px; border-radius: var(--radius-md); display: flex; flex-direction: column; gap: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center;">
            <h3 style="margin: 0; color: var(--secondary);">${u.name}</h3>
            <span style="font-size: 0.8rem; background: var(--bg-dark); padding: 3px 8px; border-radius: 10px;">${u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}</span>
          </div>
          <div style="font-size: 0.85rem; color: var(--text-main); display: grid; grid-template-columns: 1fr 1fr; gap: 8px;">
            <div><strong>Email:</strong> ${u.email}</div>
            <div><strong>Mobile:</strong> ${u.mobile || '-'}</div>
            <div><strong>Aadhar:</strong> ${u.aadhar || '-'}</div>
            <div><strong>Vehicle:</strong> ${u.vehicle === 'Yes' ? u.vehicleNo : 'No'}</div>
            <div><strong>Requested Room:</strong> <span style="color:var(--primary); font-weight:bold;">${u.requestedRoom || 'Any'}</span></div>
          </div>
          
          <div style="margin-top: 10px; display: flex; gap: 10px; align-items: flex-end;">
            <div class="form-group" style="flex: 1; margin: 0;">
              <label>Assign Room</label>
              <select id="assign-room-${u.uid}" class="form-input">
                ${rooms.filter(r => r.status === 'vacant').map(r => `<option value="${r.roomNo}">Room ${r.roomNo} (Floor ${r.floor})</option>`).join('')}
              </select>
            </div>
            <button class="btn approve-btn" data-uid="${u.uid}" style="padding: 8px 16px;">Approve & Assign</button>
          </div>
        </div>
      `;
    });
    
    container.innerHTML = html;
    
    document.querySelectorAll('.approve-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const uid = e.target.getAttribute('data-uid');
        const roomNo = document.getElementById(`assign-room-${uid}`).value;
        if (!roomNo) {
          alert("Please select a vacant room to assign.");
          return;
        }
        await approveTenant(uid, roomNo);
      });
    });
    
  } catch (err) {
    console.error(err);
    container.innerHTML = '<p style="color:var(--danger);">Failed to load pending requests.</p>';
  }
}

async function approveTenant(uid, roomNo) {
  try {
    const userDocRef = doc(db, 'users', uid);
    const userDocSnap = await getDoc(userDocRef);
    const userData = userDocSnap.data();
    
    await updateDoc(userDocRef, {
      role: 'tenant',
      roomNo: roomNo
    });
    
    const roomIdx = rooms.findIndex(r => r.roomNo === roomNo);
    if (roomIdx !== -1) {
      rooms[roomIdx].status = 'occupied';
      rooms[roomIdx].tenant = userData.name;
      rooms[roomIdx].tenantUid = uid;
      rooms[roomIdx].moveInDate = new Date().toISOString().split('T')[0];
      await saveData();
    }
    
    alert(`Successfully approved and assigned to Room ${roomNo}!`);
    renderPendingApprovals(); // Refresh list
  } catch (err) {
    console.error(err);
    alert('Failed to approve tenant.');
  }
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('owner-move-out-btn')?.addEventListener('click', async () => {
    const roomNoText = document.getElementById('detail-room-no').textContent;
    if (!roomNoText) return;
    const roomNo = roomNoText.replace('Room ', '').trim();
    const roomIdx = rooms.findIndex(r => r.roomNo === roomNo);
    
    if (roomIdx === -1 || rooms[roomIdx].status !== 'occupied') return;
    
    const confirmMoveOut = confirm(`Are you sure you want to move out the tenant from Room ${roomNo}? Their past data will be saved, but they will lose access.`);
    if (!confirmMoveOut) return;
    
    const tenantUid = rooms[roomIdx].tenantUid;
    
    if (tenantUid) {
      try {
        await updateDoc(doc(db, 'users', tenantUid), {
          role: 'past_tenant',
          moveOutDate: new Date().toISOString().split('T')[0]
        });
      } catch (err) {
        console.error("Failed to update user doc:", err);
      }
    }
    
    rooms[roomIdx].status = 'vacant';
    rooms[roomIdx].tenant = 'Vacant';
    rooms[roomIdx].tenantUid = null;
    rooms[roomIdx].moveInDate = '-';
    rooms[roomIdx].appliedDate = '-';
    rooms[roomIdx].amountDue = 0;
    rooms[roomIdx].amountPaid = 0;
    rooms[roomIdx].electricityBill = 0;
    rooms[roomIdx].extraCharges = 0;
    
    await saveData();
    initStats();
    renderLedgerTable();
    if (typeof window.selectRoom === 'function') window.selectRoom(roomNo);
    window.dispatchEvent(new CustomEvent('roomDataUpdated'));
    
    alert('Tenant successfully moved out.');
  });
});

// ==========================================
// Guest Login Prompt
// ==========================================
window.promptGuestLogin = function() {
  localStorage.removeItem('resivault_session');
  sessionStorage.removeItem('resivault_session');
  document.getElementById('app-portal-screen').style.display = 'none';
  document.getElementById('landing-screen').style.display = 'block';
  const loginBtn = document.getElementById('landing-login-btn');
  if (loginBtn) loginBtn.click();
};