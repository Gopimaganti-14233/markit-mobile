# MARKIT Mobile Project Documentation

## Overview
MARKIT is a React Native (Expo) attendance app that supports offline-first marking, background sync, role-based experiences for teachers and admins, and QR-based attendance capture. Navigation is handled by Expo Router with tabbed flows for teacher and admin users.

## Tech Stack
- React Native + Expo (Expo Router)
- State: Zustand
- Storage: Expo SQLite, AsyncStorage, SecureStore
- Networking: Axios + fetch with retry
- Background tasks: Expo Background Fetch + Task Manager
- UI: Lucide icons, custom theme tokens

## Project Structure
- App entry and routing: [app/_layout.js](app/_layout.js), [app/index.js](app/index.js)
- Auth entry: [app/login.js](app/login.js) -> [screens/LoginScreen.js](screens/LoginScreen.js)
- Teacher tabs: [app/(tabs)/_layout.js](app/(tabs)/_layout.js) and screens under [app/(tabs)](app/(tabs))
- Admin tabs: [app/(admin)/_layout.js](app/(admin)/_layout.js) and screens under [app/(admin)](app/(admin))
- Shared notifications entry: [app/notifications/index.js](app/notifications/index.js)
- Services: [services/api.js](services/api.js), [services/database.js](services/database.js), [services/sync.js](services/sync.js)
- Store: [store/index.js](store/index.js)
- Components: [components/NetworkBanner.js](components/NetworkBanner.js), [components/QRScanner.js](components/QRScanner.js)
- Theme tokens: [styles/theme.js](styles/theme.js)
- App config: [app.json](app.json), [package.json](package.json)
- Backend (included in repo): [server.js](server.js)

## App Routing and Flows
- Root router bootstraps and chooses routes based on auth/role in [app/index.js](app/index.js).
- Teacher flow uses tabs in [app/(tabs)/_layout.js](app/(tabs)/_layout.js): Home, Attendance, Analytics, Students, Profile.
- Admin flow uses tabs in [app/(admin)/_layout.js](app/(admin)/_layout.js): Dashboard, Teachers, Classes, Students, Analytics, Profile.
- Notifications are accessed via [app/notifications/index.js](app/notifications/index.js) (shared route).

## Screens (Teacher)
- Home: [app/(tabs)/index.js](app/(tabs)/index.js)
  - Shows quick actions, session status, and cached overview stats.
- Attendance: [app/(tabs)/attendance.js](app/(tabs)/attendance.js)
  - Wraps [screens/AttendanceMarking.js](screens/AttendanceMarking.js).
- Analytics: [app/(tabs)/analytics.js](app/(tabs)/analytics.js)
  - Loads teacher stats from API with local cache fallback.
- Students: [app/(tabs)/students/index.js](app/(tabs)/students/index.js)
  - Reads from local database and filters by assigned classes.
- Student detail (shared): [app/(tabs)/students/[studentId].js](app/(tabs)/students/[studentId].js)
  - Reuses admin student detail view.
- Profile: [app/(tabs)/profile.js](app/(tabs)/profile.js)
  - Sync controls, account info, logout.

## Screens (Admin)
- Dashboard: [app/(admin)/dashboard.js](app/(admin)/dashboard.js)
  - Admin KPIs and alerts.
- Teachers: [app/(admin)/teachers.js](app/(admin)/teachers.js)
  - Create/activate/deactivate teachers and assign classes/subjects.
- Classes: [app/(admin)/classes.js](app/(admin)/classes.js)
  - CRUD for classes.
- Students: [app/(admin)/students.js](app/(admin)/students.js)
  - Search + list students and navigate to details.
- Student detail: [app/(admin)/students/[studentId].js](app/(admin)/students/[studentId].js)
  - Local DB lookup and QR display.
- Analytics: [app/(admin)/analytics.js](app/(admin)/analytics.js)
  - Admin analytics dashboard with charts.
- Notifications admin: [app/(admin)/notifications.js](app/(admin)/notifications.js)
  - Create announcements and manage existing ones.
- Profile: [app/(admin)/profile.js](app/(admin)/profile.js)
  - Reuses teacher profile screen.

## Shared Screens
- Login: [screens/LoginScreen.js](screens/LoginScreen.js)
- Notifications: [screens/NotificationsScreen.js](screens/NotificationsScreen.js)
- API Debug (standalone): [screens/ApiDebugScreen.js](screens/ApiDebugScreen.js)

## Components
- Network status banner: [components/NetworkBanner.js](components/NetworkBanner.js)
  - Shows connectivity, sync state, and pending records.
- QR scanner modal: [components/QRScanner.js](components/QRScanner.js)
  - Camera-based scan with manual UID entry fallback.

## State Management (Zustand)
- Store definition: [store/index.js](store/index.js)
- Key state domains:
  - Auth: `user`, `school`, `isAuthenticated`, `isLoading`
  - Network/sync: `isOnline`, `lastSyncTime`, `pendingSyncCount`, `isSyncing`
  - Attendance: `activeSession`, `sessionStudents`, `attendanceRecords`
- Key actions:
  - App init: `initializeApp()`
  - Auth: `login()`, `logout()`
  - Sync: `checkNetworkAndSync()`, `syncNow()`
  - Attendance: `startAttendanceSession()`, `endAttendanceSession()`, `toggleAttendance()`, `markAttendanceByQR()`

## Data Layer
### API Service
- Client implementation: [services/api.js](services/api.js)
- Base URL config: [config/api.config.js](config/api.config.js)
- Token storage: SecureStore (`access_token`, `refresh_token`)
- Request features:
  - Authorization header on all requests
  - Retry with exponential backoff on network errors
  - Refresh-token flow on 401 responses
  - Timeouts with `fetch` + `AbortController`

### API Endpoints (Client-Side)
- Auth
  - POST `/auth/login`
  - POST `/auth/logout`
  - POST `/auth/refresh`
- Sync
  - GET `/sync/offline-data`
  - POST `/sync/attendance`
- Attendance
  - POST `/attendance/sessions`
  - PUT `/attendance/sessions/:sessionId/end`
- Dashboards and Reports
  - GET `/dashboard/stats`
  - GET `/dashboard/teacher-stats`
  - GET `/reports/class-wise`
  - GET `/reports/student-wise`
- Users / Teachers
  - GET `/users?role=teacher`
  - POST `/users` (role=teacher)
  - PUT `/users/:userId`
  - DELETE `/users/:userId`
- Students
  - GET `/students`
  - GET `/students/:studentId`
- Classes
  - GET `/classes`
  - POST `/classes`
  - PUT `/classes/:classId`
  - DELETE `/classes/:classId`
- Subjects
  - GET `/subjects`
  - POST `/subjects`
  - PUT `/subjects/:subjectId`
  - DELETE `/subjects/:subjectId`
- Announcements
  - GET `/announcements`
  - POST `/announcements`
  - DELETE `/announcements/:announcementId`
- Notifications (legacy API)
  - GET `/notifications`
  - PUT `/notifications/:notificationId/read`
  - PUT `/notifications/read-all`
  - POST `/notifications`
  - PUT `/notifications/:notificationId`
  - DELETE `/notifications/:notificationId`

### Local Database (SQLite)
- Schema and CRUD: [services/database.js](services/database.js)
- Tables:
  - `students`
  - `classes`
  - `attendance_sessions`
  - `attendance_records`
  - `analytics_cache`
- Key behaviors:
  - Students/classes are cached for offline use
  - Attendance records are stored locally and marked as synced after upload
  - Analytics cache stores dashboard/class/student summaries with expiry

### Sync Service
- Background sync and periodic refresh: [services/sync.js](services/sync.js)
- Responsibilities:
  - Upload unsynced attendance sessions/records
  - Download offline data (students/classes)
  - Cache analytics snapshots for quick load
  - Register a background task (24h interval)

## Offline-First Flow
- App initializes local DB and attempts API auth.
- Data download populates local tables for classes/students.
- Attendance is recorded locally first, then synced when online.
- Sync status is exposed through the store and surfaced in UI.

## Notifications
- Admins create announcements in [app/(admin)/notifications.js](app/(admin)/notifications.js).
- Teachers view announcements in [screens/NotificationsScreen.js](screens/NotificationsScreen.js).
- Read status is persisted locally in AsyncStorage under `@read_notifications`.

## QR Attendance
- QR scanning component: [components/QRScanner.js](components/QRScanner.js)
- Attendance screen integrates scanner and manual UID entry in [screens/AttendanceMarking.js](screens/AttendanceMarking.js).
- QR data is resolved to a student UID by the local database lookup.

## Styling and Theme
- Tokens in [styles/theme.js](styles/theme.js): `colors`, `radii`, `shadow`.
- Screens rely on tokenized values for consistency across views.

## Configuration
- Expo config: [app.json](app.json)
  - App metadata, icons, permissions, background modes, camera permission strings.
- API configuration: [config/api.config.js](config/api.config.js)
  - Default base URL and support for custom API URL (stored in AsyncStorage).
- Package scripts and dependencies: [package.json](package.json)

## Scripts
- Start dev server: `npm run start`
- Run Android: `npm run android`
- Run iOS: `npm run ios`
- Run web: `npm run web`

## Notes for Development
- Background fetch requires a dev or production build (not available in Expo Go).
- API Debug screen exists but is not wired into navigation by default.
- The repo includes a backend server implementation in [server.js](server.js); the mobile app uses hosted API endpoints by default.
