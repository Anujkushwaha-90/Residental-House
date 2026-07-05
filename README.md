# ResiVault 3D

**ResiVault 3D** is a premium tri-level residence management portal. It offers an elite 3-floor villa residency experience with an interactive 3D viewer, tenant billing management, complaint filing, and public reviews.

## 🚀 Features

- **Interactive 3D Viewer:** Explore the architecture and rooms in real-time 3D powered by Three.js.
- **Tenant Dashboard:** Residents can log in to manage their billing, view their smart meter readings, and submit maintenance complaints.
- **Owner Controls:** Secure owner portal for managing tenants, assigning rooms, and tracking overall premises status.
- **Guest Access:** Prospective tenants can explore the residence and read public reviews as a guest.
- **Premium Amenities Tracking:** Showcases facilities like Gigabit WiFi, smart metering, and 24/7 security.

## 🛠️ Technologies Used

- **Frontend:** HTML5, CSS3, JavaScript (Vanilla)
- **3D Graphics:** [Three.js](https://threejs.org/)
- **Backend/Database:** Firebase (Authentication, Firestore Database, Hosting)
- **Icons:** FontAwesome

## 💻 Getting Started

### Running Locally

Modern browsers block 3D assets from loading when a file is opened directly due to CORS (Cross-Origin Resource Sharing) security policies. Therefore, **you cannot just double-click `index.html`**. 

To run the project on Windows:
1. Navigate to the project folder.
2. Double-click the `Start-Website.bat` file.
3. The script will automatically spin up a local development server and open the website correctly in your default browser.

### Firebase Setup

This project is connected to Firebase for authentication and database management. 
- Configuration settings are stored in `firebase-config.js`.
- Authentication logic is handled in `auth.js`.
- If you are setting this up as a new project, ensure you add your own Firebase configuration keys inside `firebase-config.js`.

## 📁 Project Structure

- `index.html`: The main entry point and UI structure.
- `index.css`: Styling and design system.
- `app.js`: Core application logic and UI interactions.
- `house3d.js`: Three.js logic for rendering the 3D villa.
- `auth.js`: Firebase authentication handlers.
- `Start-Website.bat`: Convenience script to launch a local server for testing.
