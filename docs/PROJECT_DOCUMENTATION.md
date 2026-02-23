# MARKIT - Comprehensive Project Documentation

## Table of Contents
1. [Project Overview](#project-overview)
2. [Tech Stack](#tech-stack)
3. [Architecture](#architecture)
4. [Project Structure](#project-structure)
5. [Database Schema](#database-schema)
6. [API Documentation](#api-documentation)
7. [Frontend Structure](#frontend-structure)
8. [Installation & Setup](#installation--setup)
9. [Environment Configuration](#environment-configuration)
10. [Key Features](#key-features)
11. [User Roles & Permissions](#user-roles--permissions)
12. [Workflow & Use Cases](#workflow--use-cases)
13. [Deployment](#deployment)

---

## Project Overview

**MARKIT** is a comprehensive **Attendance Management System** designed for schools and educational institutions. It enables teachers to mark attendance efficiently using QR codes or manual entry, provides administrators with detailed analytics and reporting, and offers a structured approval workflow for attendance edits.

### Purpose
- Simplify attendance tracking in schools
- Enable QR code-based rapid attendance marking
- Provide detailed analytics and reporting
- Maintain attendance edit audit trails
- Support offline functionality for reliability

### Core Users
- **School Administrators** - Manage school, teachers, students, classes
- **Teachers** - Mark attendance, view analytics
- **System Admin** - Multi-school management (platform level)

---

## Tech Stack

### Backend
| Layer | Technology | Version |
|-------|-----------|---------|
| **Runtime** | Node.js | - |
| **Framework** | Express.js | 4.18.2 |
| **Database** | MongoDB | 8.0.3 (Mongoose) |
| **Authentication** | JWT (JsonWebToken) | 9.0.2 |
| **Security** | bcryptjs | 2.4.3 |
| **QR Generation** | qrcode | 1.5.3 |
| **ID Generation** | uuid | 9.0.1 |
| **HTTP Client** | axios | 1.13.5 |
| **Environment** | dotenv | 16.3.1 |

### Frontend
| Layer | Technology | Version |
|-------|-----------|---------|
| **Framework** | React | 19.0.0 |
| **Routing** | React Router | - |
| **UI Components** | Radix UI | Latest |
| **Styling** | Tailwind CSS | - |
| **Icons** | Lucide React | 0.507.0 |
| **QR Codes** | qrcode.react | 4.2.0 |
| **QR Reading** | html5-qrcode | 2.3.8 |
| **Charts** | Chart.js | 4.5.1 |
| **Forms** | React Hook Form | - |
| **PDF Export** | jsPDF | 4.1.0 |
| **Offline Storage** | Dexie.js | 4.3.0 |
| **Notifications** | Sonner | - |
| **HTTP Client** | axios | 1.8.4 |
| **JWT Decode** | jwt-decode | 4.0.0 |

### Python Backend (Optional)
| Component | Technology |
|-----------|-----------|
| Web Framework | FastAPI 0.110.1 |
| Server | uvicorn 0.25.0 |
| ORM | Motor 3.3.1 (async MongoDB) |
| Cloud Storage | boto3 1.34.129+ |
| Database | pymongo 4.5.0 |
| Testing | pytest 8.0.0 |
| Code Quality | black, isort, flake8, mypy |

---

## Architecture

### System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     CLIENT LAYER                             │
│  ┌──────────────────┐  ┌──────────────────────────────────┐ │
│  │  React Frontend  │  │  Offline Mode (Dexie.js/DB)      │ │
│  │  (Web Browser)   │  │  - Cache Students & Classes      │ │
│  └────────┬─────────┘  │  - Queue Attendance Records      │ │
│           │            │  - Sync on Connection            │ │
│           │            └──────────────────────────────────┘ │
└───────────┼───────────────────────────────────────────────────┘
            │ HTTPS/REST
            ▼
┌─────────────────────────────────────────────────────────────┐
│              API GATEWAY & MIDDLEWARE LAYER                  │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  Express.js Server (Node.js)                         │   │
│  │  - CORS Handler                                      │   │
│  │  - JWT Authentication Middleware                     │   │
│  │  - Authorization (Role-based)                        │   │
│  │  - Error Handling                                    │   │
│  └──────────────────────────────────────────────────────┘   │
└────────────────────────┬─────────────────────────────────────┘
                         │
        ┌────────────────┼────────────────┐
        ▼                ▼                ▼
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Auth Routes  │  │ Data Routes  │  │ Sync Routes  │
│ - Register   │  │ - CRUD Ops   │  │ - Offline    │
│ - Login      │  │ - Reports    │  │   Sync       │
│ - Refresh    │  │ - Analytics  │  │ - Offline    │
│ - Logout     │  │              │  │   Cache      │
└──────────────┘  └──────────────┘  └──────────────┘
        │                │                │
        └────────────────┼────────────────┘
                         ▼
        ┌────────────────────────────────────┐
        │  BUSINESS LOGIC LAYER              │
        │  - Entity Services                 │
        │  - Validation                      │
        │  - Authorization Checks            │
        │  - QR Generation                   │
        │  - Aggregations & Analytics        │
        └────────────────────────────────────┘
                         │
        ┌────────────────┴────────────────┐
        ▼                                 ▼
┌───────────────────────┐        ┌──────────────────┐
│   MONGODB DATABASE    │        │  Storage/Cache   │
│                       │        │  (Future: S3)    │
│  - Collections        │        │                  │
│  - Indexes            │        │  - QR Images     │
│  - Relationships      │        │  - Documents     │
│                       │        │  - Reports       │
└───────────────────────┘        └──────────────────┘
```

### Data Flow - QR Based Attendance

```
Teacher/Student          Frontend               Backend              Database
    │                       │                      │                     │
    ├─ Open Camera          │                      │                     │
    │────────────────────→  │                      │                     │
    │                       │  POST /mark-qr       │                     │
    │                       │  {sessionId, qrData} │                     │
    │                       │─────────────────────→│                     │
    │                       │                      │  Validate QR       │
    │                       │                      │  Find Student      │
    │                       │                      │  Check Session    │
    │                       │                      │                     │
    │                       │                      │  Create Record    │
    │                       │                      ├────────────────────→│
    │                       │                      │  Update Session   │
    │                       │                      ├────────────────────→│
    │                       │  200 + Record Data   │                     │
    │                       │←─────────────────────┤                     │
    │  ✓ Mark Successful    │                      │                     │
    │←───────────────────────│                      │                     │
```

---

## Project Structure

### Backend Directory Structure

```
backend/
├── server.js                 # Main Express server with all routes & schemas
├── model.js                  # (Legacy) Database models (duplicate of server.js)
├── seed.js                   # Database seeding script for demo data
├── package.json              # Node.js dependencies
├── requirements.txt          # Python dependencies (FastAPI backend)
├── server.py                 # (Optional) Python FastAPI server
├── vercel.json               # Vercel deployment configuration
├── .env                      # Environment variables (NOT in git)
├── .env.example              # Example environment template
├── .gitignore                # Git ignore rules
└── tests/
    ├── test_notifications_announcements.py  # Python tests
    └── __pycache__/          # Python cache
```

### Frontend Directory Structure

```
frontend/
├── package.json              # React app dependencies
├── jsconfig.json             # JavaScript configuration
├── craco.config.js           # Create React App overrides
├── tailwind.config.js        # Tailwind CSS configuration
├── postcss.config.js         # PostCSS configuration
├── components.json           # Component library config
├── public/
│   ├── index.html           # HTML template
│   ├── manifest.json        # PWA manifest
│   └── service-worker.js    # Service worker for offline/PWA
├── src/
│   ├── App.js               # Main app component & routes
│   ├── App.css              # Global styles
│   ├── index.js             # React entry point
│   ├── index.css            # Global CSS
│   ├── components/
│   │   ├── OfflineStatusBar.js    # Offline indicator
│   │   └── ui/              # Radix UI component wrappers
│   │       ├── button.jsx
│   │       ├── card.jsx
│   │       ├── dialog.jsx
│   │       ├── input.jsx
│   │       ├── table.jsx
│   │       ├── toast.jsx
│   │       ├── dropdown-menu.jsx
│   │       └── ... (40+ UI components)
│   ├── context/
│   │   ├── AuthContext.js        # Auth state & logic
│   │   └── OfflineContext.js     # Offline sync state
│   ├── hooks/
│   │   └── use-toast.js          # Toast notification hook
│   ├── lib/
│   │   └── utils.js              # Utility functions
│   ├── layouts/
│   │   ├── AdminLayout.js        # Admin page wrapper
│   │   └── TeacherLayout.js      # Teacher page wrapper
│   ├── pages/
│   │   ├── LandingPage.js        # Public landing page
│   │   ├── LoginPage.js          # Login form
│   │   ├── RegisterPage.js       # School registration
│   │   ├── admin/
│   │   │   ├── AdminDashboard.js         # Overview metrics
│   │   │   ├── TeacherManagement.js      # CRUD teachers
│   │   │   ├── StudentManagement.js      # CRUD students
│   │   │   ├── AttendanceManagement.js   # View/edit attendance
│   │   │   ├── ClassSubjectManagement.js # CRUD classes & subjects
│   │   │   ├── QRCodeManagement.js       # Generate/manage QR codes
│   │   │   ├── ReportsAnalytics.js       # Detailed reports
│   │   │   ├── CommunicationsPage.js     # Announcements
│   │   │   ├── ApprovalsPage.js          # Attendance edit approvals
│   │   │   ├── SettingsPage.js           # School settings
│   │   │   └── HelpPage.js               # Documentation
│   │   ├── teacher/
│   │   │   ├── TeacherDashboard.js       # Teacher overview
│   │   │   ├── AttendanceMarking.js      # QR & manual marking
│   │   │   ├── PastSessions.js           # Historical attendance
│   │   │   ├── StudentDirectory.js       # View students
│   │   │   ├── TeacherAnalytics.js       # Personal analytics
│   │   │   ├── TeacherNotifications.js   # Notifications
│   │   │   ├── TeacherSettings.js        # Profile settings
│   │   │   └── TeacherHelp.js            # Help & docs
│   │   └── shared/
│   │       └── StudentDetailPage.js      # Student details
│   └── assets/
│       └── site.webmanifest      # Web app manifest
├── plugins/
│   ├── health-check/
│   │   ├── health-endpoints.js   # Health check endpoints
│   │   └── webpack-health-plugin.js
│   └── visual-edits/
│       ├── babel-metadata-plugin.js
│       └── dev-server-setup.js
└── .gitignore, .env, etc.
```

---

## Database Schema

### 1. School Collection

```javascript
{
  schoolId: String (UUID, unique),
  name: String (required),
  address: String,
  phone: String,
  email: String,
  logo: String,
  academicYear: String,
  settings: {
    scanTimeWindow: Number (default: 30 minutes),
    lateMarkingPolicy: String (default: 'manual'),
    attendanceThreshold: Number (default: 75%)
  },
  createdAt: Date,
  updatedAt: Date
}
```

**Purpose:** Core entity representing a school/institution using the system.

---

### 2. User Collection (Admin/Teacher)

```javascript
{
  userId: String (UUID, unique),
  schoolId: String (reference to School),
  email: String (required, case-insensitive),
  password: String (bcrypt hash, required),
  name: String (required),
  role: String (enum: 'admin', 'teacher'),
  phone: String,
  avatar: String,
  assignedClasses: [String] (array of classIds),
  assignedSubjects: [String] (array of subjectIds),
  isActive: Boolean (default: true),
  refreshToken: String (for token refresh),
  createdAt: Date,
  updatedAt: Date
}
```

**Purpose:** User accounts for administrators and teachers.

**Indexes:**
- Composite: `{email, schoolId}`
- Single: `{schoolId}`

---

### 3. Class Collection

```javascript
{
  classId: String (UUID, unique),
  schoolId: String (reference to School),
  name: String (required, e.g., "10-A"),
  section: String,
  academicYear: String,
  teacherId: String (reference to User),
  totalStudents: Number (default: 0),
  createdAt: Date
}
```

**Purpose:** Represents a class/section within school.

---

### 4. Subject Collection

```javascript
{
  subjectId: String (UUID, unique),
  schoolId: String,
  name: String (required, e.g., "Mathematics"),
  code: String,
  classIds: [String],
  teacherIds: [String],
  createdAt: Date
}
```

**Purpose:** Tracks subjects taught in various classes.

---

### 5. Student Collection

```javascript
{
  studentId: String (UUID, unique),
  schoolId: String,
  uid: String (unique, e.g., "STU-1706123456-ab3cd"),
  name: String (required),
  rollNumber: String,
  classId: String (reference to Class, required),
  section: String,
  email: String,
  phone: String,
  parentPhone: String,
  address: String,
  avatar: String,
  qrCode: String (Data URL of generated QR),
  qrData: String (Base64 encoded: {uid, schoolId, timestamp}),
  isActive: Boolean (default: true),
  createdAt: Date,
  updatedAt: Date
}
```

**Purpose:** Student records with unique QR codes for attendance.

**Indexes:**
- Composite: `{schoolId, classId}`
- Single: `{uid}` (unique)

---

### 6. AttendanceSession Collection

```javascript
{
  sessionId: String (UUID, unique),
  schoolId: String,
  classId: String,
  teacherId: String,
  sessionType: String (enum: 'morning', 'afternoon'),
  date: Date (normalized to start of day),
  startTime: Date (default: now),
  endTime: Date,
  status: String (enum: 'active', 'ended', 'completed'),
  totalPresent: Number (default: 0),
  totalAbsent: Number (default: 0),
  syncStatus: String (enum: 'synced', 'pending'),
  createdAt: Date
}
```

**Purpose:** Represents a single attendance marking session.

**Indexes:**
- Composite: `{schoolId, classId, date, sessionType}`
- Single: `{status}`

---

### 7. AttendanceRecord Collection

```javascript
{
  recordId: String (UUID, unique),
  sessionId: String,
  schoolId: String,
  studentId: String,
  classId: String,
  teacherId: String,
  date: Date,
  sessionType: String (enum: 'morning', 'afternoon'),
  status: String (enum: 'present', 'absent', required),
  markedAt: Date (default: now),
  markedBy: String (teacher name),
  method: String (enum: 'qr', 'manual'),
  syncStatus: String (enum: 'synced', 'pending'),
  editHistory: [{
    editedBy: String,
    editedAt: Date,
    previousStatus: String,
    newStatus: String,
    reason: String,
    approvalStatus: String (enum: 'pending', 'approved', 'rejected'),
    approvedBy: String,
    approvedAt: Date
  }],
  createdAt: Date
}
```

**Purpose:** Individual attendance records with edit tracking.

**Indexes:**
- Composite: `{schoolId, studentId, date}`
- Composite: `{sessionId, studentId}` (unique constraint)

---

### 8. ApprovalRequest Collection

```javascript
{
  requestId: String (UUID, unique),
  schoolId: String,
  type: String (enum: 'attendance_edit'),
  recordId: String,
  requestedBy: String (teacher userId),
  requestedByName: String,
  studentId: String,
  studentName: String,
  classId: String,
  previousStatus: String,
  newStatus: String,
  reason: String,
  status: String (enum: 'pending', 'approved', 'rejected'),
  reviewedBy: String (admin userId),
  reviewedAt: Date,
  createdAt: Date
}
```

**Purpose:** Workflow for requesting attendance corrections.

**Indexes:**
- Composite: `{schoolId, status}`

---

### 9. Notification Collection

```javascript
{
  notificationId: String (UUID, unique),
  schoolId: String,
  userId: String (null means broadcast),
  type: String (e.g., 'approval_request', 'approval_response'),
  title: String (required),
  message: String,
  data: Object (additional context),
  isRead: Boolean (default: false),
  createdAt: Date
}
```

**Purpose:** Notifications for users.

---

### 10. Announcement Collection

```javascript
{
  announcementId: String (UUID, unique),
  schoolId: String,
  title: String (required),
  content: String,
  targetAudience: String (enum: 'all', 'teachers', 'specific_class'),
  targetClasses: [String] (when targetAudience is 'specific_class'),
  createdBy: String (userId),
  createdAt: Date
}
```

**Purpose:** School-wide announcements/communications.

---

### 11. AuditLog Collection

```javascript
{
  logId: String (UUID, unique),
  schoolId: String,
  userId: String,
  userName: String,
  action: String (e.g., 'CREATE_USER', 'SCHOOL_REGISTERED'),
  entityType: String (e.g., 'school', 'user', 'student'),
  entityId: String,
  details: Object (action-specific metadata),
  ipAddress: String,
  createdAt: Date
}
```

**Purpose:** Complete audit trail for compliance and debugging.

---

## API Documentation

### Base URL
```
http://localhost:8001/api
```

### Authentication

All endpoints (except `/auth/register` and `/auth/login`) require:
```
Authorization: Bearer <accessToken>
```

---

### Auth Endpoints

#### 1. Register School & Admin
```http
POST /auth/register
Content-Type: application/json

{
  "schoolName": "Green Valley School",
  "schoolAddress": "123 Main St",
  "schoolPhone": "555-1234",
  "schoolEmail": "school@example.com",
  "adminName": "John Principal",
  "adminEmail": "admin@gvps.edu",
  "adminPassword": "SecurePass123!"
}

Response (201):
{
  "message": "School registered successfully",
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": {
    "userId": "uuid",
    "email": "admin@gvps.edu",
    "name": "John Principal",
    "role": "admin",
    "schoolId": "school-xyz"
  },
  "school": {
    "schoolId": "school-xyz",
    "name": "Green Valley School",
    "academicYear": "2024-2025"
  }
}
```

#### 2. Login
```http
POST /auth/login
Content-Type: application/json

{
  "email": "admin@gvps.edu",
  "password": "SecurePass123!"
}

Response (200):
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "user": { ... },
  "school": { ... }
}
```

#### 3. Refresh Token
```http
POST /auth/refresh

{
  "refreshToken": "eyJhbGc..."
}

Response (200):
{
  "accessToken": "eyJhbGc..."
}
```

#### 4. Get Current User
```http
GET /auth/me
Authorization: Bearer <token>

Response (200):
{
  "user": { ... },
  "school": { ... }
}
```

#### 5. Logout
```http
POST /auth/logout
Authorization: Bearer <token>

Response (200):
{
  "message": "Logged out successfully"
}
```

---

### Dashboard Endpoints

#### Admin Dashboard Stats
```http
GET /api/dashboard/stats
Authorization: Bearer <token>

Response (200):
{
  "totalStudents": 150,
  "totalTeachers": 12,
  "totalClasses": 6,
  "todayAttendance": {
    "percentage": 95,
    "present": 142,
    "total": 150
  },
  "weekAttendance": { ... },
  "monthAttendance": { ... },
  "pendingApprovals": 3,
  "studentsBelow75": 5,
  "recentAnnouncements": [ ... ],
  "activeSessions": 2,
  "classWiseAttendance": [ ... ],
  "weeklyTrend": [ ... ]
}
```

---

### Student Endpoints

#### Get All Students
```http
GET /api/students?classId=class-123&search=John&limit=10&skip=0
Authorization: Bearer <token>

Response (200):
{
  "students": [ ... ],
  "total": 45
}
```

#### Create Student
```http
POST /api/students
Authorization: Bearer <token>

{
  "name": "Alice Smith",
  "rollNumber": "001",
  "classId": "class-123",
  "section": "A",
  "email": "alice@example.com",
  "phone": "+1234567890",
  "parentPhone": "+0987654321",
  "address": "123 Main St"
}

Response (201):
{
  "studentId": "uuid",
  "uid": "STU-1706123456-ab3cd",
  "name": "Alice Smith",
  "qrCode": "data:image/png;base64,...",
  ...
}
```

#### Bulk Create Students
```http
POST /api/students/bulk
Authorization: Bearer <token>

{
  "students": [
    { "name": "Student 1", "classId": "class-123", ... },
    { "name": "Student 2", "classId": "class-123", ... }
  ]
}

Response (201):
{
  "created": 2,
  "students": [ ... ]
}
```

#### Regenerate QR Code
```http
POST /api/students/:studentId/regenerate-qr
Authorization: Bearer <token>

Response (200):
{
  "qrCode": "data:image/png;base64,...",
  "qrData": "eyJ1aWQiOiAi..."
}
```

---

### Attendance Endpoints

#### Create Attendance Session
```http
POST /api/attendance/sessions
Authorization: Bearer <token>

{
  "classId": "class-123",
  "sessionType": "morning"
}

Response (201):
{
  "sessionId": "uuid",
  "status": "active",
  "date": "2025-02-19T00:00:00Z",
  "totalPresent": 0,
  "totalAbsent": 0,
  "className": "10-A",
  ...
}
```

#### Mark Attendance via QR
```http
POST /api/attendance/mark-qr
Authorization: Bearer <token>

{
  "sessionId": "session-123",
  "qrData": "eyJ1aWQiOiAiU1RVLTEyMzQ1Njc4LWFiY2RlIn0="
}

Response (201):
{
  "recordId": "uuid",
  "status": "present",
  "studentName": "Alice Smith",
  "method": "qr",
  ...
}
```

#### Mark Attendance Manually
```http
POST /api/attendance/mark-manual
Authorization: Bearer <token>

{
  "sessionId": "session-123",
  "studentId": "student-456",
  "status": "present"
}

Response (200):
{
  "recordId": "uuid",
  "status": "present",
  ...
}
```

#### Bulk Mark Attendance
```http
POST /api/attendance/mark-bulk
Authorization: Bearer <token>

{
  "sessionId": "session-123",
  "records": [
    { "studentId": "student-1", "status": "present" },
    { "studentId": "student-2", "status": "absent" }
  ]
}

Response (200):
{
  "updated": 2
}
```

#### End Attendance Session
```http
PUT /api/attendance/sessions/:sessionId/end
Authorization: Bearer <token>

Response (200):
{
  "sessionId": "uuid",
  "status": "ended",
  "totalPresent": 42,
  "totalAbsent": 8,
  ...
}
```

---

### Approval Endpoints

#### Request Attendance Edit
```http
POST /api/attendance/edit-request
Authorization: Bearer <token>

{
  "recordId": "record-123",
  "newStatus": "present",
  "reason": "Student was sick, now brought medical certificate"
}

Response (201):
{
  "requestId": "uuid",
  "status": "pending",
  "studentName": "Alice Smith",
  ...
}
```

#### Get Approval Requests (Admin only)
```http
GET /api/approvals?status=pending
Authorization: Bearer <admin-token>

Response (200):
[ ... list of approval requests ... ]
```

#### Review Approval
```http
PUT /api/approvals/:requestId
Authorization: Bearer <admin-token>

{
  "status": "approved"  // or "rejected"
}

Response (200):
{
  "requestId": "uuid",
  "status": "approved",
  ...
}
```

---

### User Management Endpoints

#### Create Teacher
```http
POST /api/users
Authorization: Bearer <admin-token>

{
  "name": "Mrs. Sarah",
  "email": "sarah@gvps.edu",
  "password": "Pass123!",
  "role": "teacher",
  "phone": "555-1234",
  "assignedClasses": ["class-1", "class-2"],
  "assignedSubjects": ["subject-1"]
}

Response (201):
{
  "userId": "uuid",
  "email": "sarah@gvps.edu",
  "name": "Mrs. Sarah",
  "role": "teacher",
  ...
}
```

---

### Offline Sync Endpoints

#### Get Offline Data
```http
GET /api/sync/offline-data
Authorization: Bearer <token>

Response (200):
{
  "students": [ ... ],
  "classes": [ ... ],
  "timestamp": "2025-02-19T10:30:00Z"
}
```

#### Sync Attendance Data
```http
POST /api/sync/attendance
Authorization: Bearer <token>

{
  "sessions": [ ... session data from offline ... ],
  "records": [ ... attendance records from offline ... ]
}

Response (200):
{
  "synced": true,
  "timestamp": "2025-02-19T10:30:00Z",
  "results": {
    "sessions": ["session-1", "session-2"],
    "records": ["record-1", "record-2", ...]
  }
}
```

---

## Frontend Structure

### Page Hierarchy

#### Authentication Pages
- **LandingPage** - Public home page
- **LoginPage** - Login form
- **RegisterPage** - School registration form

#### Admin Pages (Layout: AdminLayout)
- **AdminDashboard** - Overview, statistics, quick actions
- **StudentManagement** - View/add/edit/delete students
- **TeacherManagement** - Manage staff
- **ClassSubjectManagement** - Classes and subjects
- **AttendanceManagement** - View and edit attendance records
- **QRCodeManagement** - Generate and manage QR codes
- **ReportsAnalytics** - Detailed analytics and reports
- **CommunicationsPage** - Create announcements
- **ApprovalsPage** - Review attendance edit requests
- **SettingsPage** - School settings
- **HelpPage** - Help documentation

#### Teacher Pages (Layout: TeacherLayout)
- **TeacherDashboard** - Overview
- **AttendanceMarking** - QR scanning and manual marking
- **PastSessions** - History of attendance sessions
- **StudentDirectory** - View assigned students
- **TeacherAnalytics** - Personal attendance analytics
- **TeacherNotifications** - Notifications and messages
- **TeacherSettings** - Profile settings
- **TeacherHelp** - Help documentation

#### Shared Pages
- **StudentDetailPage** - Individual student details and attendance history

### Context & State Management

#### AuthContext
- **State:**
  - `user` - Current logged-in user
  - `school` - Current school info
  - `loading` - Initial load status
  - `error` - Auth errors

- **Methods:**
  - `login(email, password)` - Authenticate user
  - `register(schoolData, adminData)` - Register new school
  - `logout()` - Log out current user
  - `refreshToken()` - Refresh access token
  - `api(method, endpoint, data)` - Make authenticated API calls

#### OfflineContext
- **State:**
  - `isOnline` - Connection status
  - `pendingRecords` - Queued attendance
  - `lastSyncTime` - Last sync timestamp

- **Methods:**
  - `syncOfflineData()` - Sync pending records
  - `queueRecord(record)` - Queue offline record
  - `clearQueue()` - Clear sync queue

### UI Components

The frontend uses Radix UI components wrapped in custom React components:

**Form Components:**
- `Input` - Text input field
- `Button` - Clickable button
- `Checkbox` - Checkbox input
- `Radio` - Radio button group
- `Select` - Dropdown select
- `Textarea` - Multi-line text

**Layout Components:**
- `Card` - Content card container
- `Dialog` - Modal popup
- `Sheet` - Slide-out panel
- `Tabs` - Tab navigation
- `Accordion` - Collapsible sections

**Data Components:**
- `Table` - Data table with sorting
- `Pagination` - Page navigation
- `Badge` - Status badges
- `Progress` - Progress bars

**Feedback Components:**
- `Toast` / `Toaster` - Toast notifications (Sonner)
- `Alert` - Alert messages
- `Skeleton` - Loading placeholders

---

## Installation & Setup

### Backend Setup

#### Prerequisites
- Node.js (v14+)
- MongoDB (local or Atlas)
- npm or yarn

#### Steps

1. **Navigate to backend directory:**
   ```bash
   cd backend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create `.env` file:**
   ```bash
   cp .env.example .env
   ```

4. **Configure environment variables** (see next section)

5. **Seed database (optional):**
   ```bash
   npm run seed
   # or
   node seed.js
   ```

6. **Start server:**
   ```bash
   npm start
   # Development with auto-reload
   npm run dev
   ```

7. **Server runs on:**
   ```
   http://localhost:8001
   ```

### Frontend Setup

#### Prerequisites
- Node.js (v14+)
- npm or yarn

#### Steps

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Create `.env` file:**
   ```bash
   cp .env.example .env
   # or create new with:
   REACT_APP_BACKEND_URL=http://localhost:8001
   ```

4. **Start development server:**
   ```bash
   npm start
   ```

5. **App opens at:**
   ```
   http://localhost:3000
   ```

6. **Build for production:**
   ```bash
   npm run build
   ```

---

## Environment Configuration

### Backend `.env` File

```env
# Server
PORT=8001
NODE_ENV=development

# Database
MONGO_URL=mongodb://localhost:27017
DB_NAME=markit

# JWT
JWT_SECRET=your-secret-key-here
JWT_REFRESH_SECRET=your-refresh-secret-key

# Optional - File Storage
AWS_ACCESS_KEY_ID=your-aws-key
AWS_SECRET_ACCESS_KEY=your-aws-secret
AWS_REGION=us-east-1
AWS_S3_BUCKET=markit-uploads
```

### Frontend `.env` File

```env
REACT_APP_BACKEND_URL=http://localhost:8001
REACT_APP_ENV=development
```

### Frontend `.env.production` File

```env
REACT_APP_BACKEND_URL=https://api.markit-prod.com
REACT_APP_ENV=production
```

---

## Key Features

### 1. QR Code-Based Attendance

**How it works:**
1. Each student has a unique QR code
2. Teacher opens AttendanceMarking page
3. Teacher creates new attendance session
4. Teacher scans students using device camera
5. System decodes QR and marks attendance
6. Session ends when complete
7. Auto-syncs or queues if offline

**Benefits:**
- Faster than manual entry
- Accurate (prevents duplicate marking)
- Secure (encoded student data)
- Offline capable

---

### 2. Manual Attendance Marking

**How it works:**
1. Teacher selects class and session
2. System lists all students in class
3. Teacher marks present/absent for each
4. Bulk actions available
5. Submit to save

**Features:**
- Quick bulk actions (mark all present/absent)
- Search by name/roll number
- Undo capability
- Edit history

---

### 3. Attendance Edit Approval Workflow

**Process:**
```
Teacher requests edit
    ↓
Admin notified
    ↓
Admin reviews reason
    ↓
Admin approves/rejects
    ↓
Teacher notified
    ↓
If approved: records updated with edit history
If rejected: original record unchanged
```

---

### 4. Analytics & Reporting

**Available Reports:**
- **Attendance Summary** - By date, class, student
- **Class-wise Attendance** - Comparative analysis
- **Student Attendance Trends** - 30-day history
- **Below Threshold** - Students below 75% attendance
- **Teacher Performance** - Session completion rates
- **Export Options** - PDF, CSV

---

### 5. Offline Functionality

**Offline Mode:**
- Dexie.js indexes student/class data in IndexedDB
- Attendance records queued locally
- Watermarked UI indicates offline status
- Auto-syncs on reconnection

**Sync Process:**
```
Offline session created
    ↓
Records stored in IndexedDB
    ↓
User comes online
    ↓
Auto-sync triggered
    ↓
Conflict resolution (last-write-wins)
    ↓
Clear local queue
```

---

### 6. Multi-School Support

**Architecture:**
- Single code base, multi-tenant
- Data isolated by `schoolId`
- Each school has own admin
- Cross-school data not visible

---

### 7. Role-Based Access Control

**Admin:**
- Full system access
- Manage users, classes, students
- Review approvals
- View all analytics
- Configure settings

**Teacher:**
- Mark attendance (own classes)
- Request edits
- View personal analytics
- View assigned students
- Receive notifications

---

## User Roles & Permissions

### Admin Permissions Matrix

| Feature | Admin | Teacher |
|---------|-------|---------|
| Register School | ✓ | ✗ |
| Manage Teachers | ✓ | ✗ |
| Manage Students | ✓ | ✗ |
| Create Classes | ✓ | ✗ |
| View All Analytics | ✓ | ✗ |
| Review Approvals | ✓ | ✗ |
| Create Announcements | ✓ | ✗ |
| Mark Attendance | ✓ | ✓ |
| Request Edit | ✓ | ✓ |
| View Personal Analytics | ✓ | ✓ |
| Generate QR Codes | ✓ | ✗ |
| Manage Settings | ✓ | ✗ |

---

## Workflow & Use Cases

### Use Case 1: School Onboarding

```
1. Admin visits landing page
2. Clicks "Register School"
3. Enters school details:
   - School name, address, phone, email
   - Admin name, email, password
4. System creates:
   - School record
   - Admin user account
   - Welcome announcement
5. Admin logged in, redirected to dashboard
6. Admin sees empty state with onboarding hints
7. Admin can now:
   - Add teachers
   - Add classes
   - Add students
```

---

### Use Case 2: Daily Attendance Routine

**Morning:**
1. Teacher opens AttendanceMarking page
2. Selects class and "morning" session
3. Creates new session
4. Students line up to scan QR codes
5. System marks attendance in real-time
6. Teacher ends session when complete
7. System shows summary
8. Records sync to server

**Afternoon:**
- Same process with "afternoon" session

---

### Use Case 3: Correcting Attendance

**Scenario:** Teacher marked student absent, but they were actually present

```
1. Teacher opens PastSessions
2. Finds session and clicks attendance
3. Selects student record
4. Clicks "Request Edit"
5. Changes status from absent to present
6. Enters reason: "Student was late but arrived before end"
7. Submits request
8. Admin receives notification
9. Admin opens ApprovalsPage
10. Reviews request with context
11. Approves edit
12. Teacher notified
13. Attendance record updated with audit trail
```

---

### Use Case 4: Accessing Offline

**Scenario:** Internet goes down during class

```
1. Teacher is marking attendance
2. Internet drops
3. UI shows "Offline Mode" banner
4. Teacher continues marking attendance
5. Records stored in browser's IndexedDB
6. Submits session
7. System queues records locally
8. Internet returns
9. Sync notification appears
10. User clicks sync
11. All queued records upload
12. Conflict auto-resolved (last-write-wins)
```

---

## Deployment

### Option 1: Vercel (Frontend)

1. **Connect GitHub repository**
   ```bash
   git push to GitHub
   ```

2. **Configure Vercel:**
   - Set REACT_APP_BACKEND_URL to production API
   - Deploy automatically on push

3. **Frontend deploying to:** `https://markit.vercel.app`

### Option 2: Heroku (Backend)

1. **Install Heroku CLI:**
   ```bash
   npm install -g heroku
   heroku login
   ```

2. **Create Heroku app:**
   ```bash
   heroku create markit-api
   ```

3. **Set environment variables:**
   ```bash
   heroku config:set MONGO_URL=mongodb+srv://...
   heroku config:set JWT_SECRET=your-secret
   ```

4. **Deploy:**
   ```bash
   git push heroku main
   ```

### Option 3: Docker (Both)

**Build backend image:**
```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 8001
CMD ["npm", "start"]
```

**Build frontend image:**
```dockerfile
FROM node:18-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/build /usr/share/nginx/html
EXPOSE 80
```

### Option 4: AWS

**Option A: Using Amplify (Recommended for React)**
```bash
npm install -g @aws-amplify/cli
amplify init
amplify add hosting
amplify publish
```

**Option B: Using EC2 + RDS**
- Launch EC2 instance with Node.js
- Set up MongoDB Atlas or RDS
- Deploy backend via PM2 or systemd
- Deploy frontend as static site via CloudFront

---

## Performance Optimization

### Backend
- Connection pooling for MongoDB
- Indexed queries on frequently filtered fields
- Pagination for large datasets (limit/skip)
- Serverless-compatible configuration

### Frontend
- Code splitting with React.lazy()
- Offline caching with Dexie.js
- Service worker for PWA
- Image optimization
- Debounced search queries

---

## Security Considerations

### Authentication & Authorization
- ✓ JWT tokens with expiration (3 days access, 7 days refresh)
- ✓ bcryptjs password hashing
- ✓ Role-based access control (RBAC)
- ✓ Token refresh mechanism

### Data Protection
- ✓ Encrypted QR data (Base64 encoded)
- ✓ Audit logging of sensitive actions
- ✓ School-level data isolation
- ✓ HTTPS in production

### SQL/NoSQL Injection Prevention
- ✓ Mongoose schema validation
- ✓ No raw queries
- ✓ Input sanitization

### CORS Security
- ✓ Configurable CORS headers
- ✓ Credentials handling
- ✓ Preflight request support

---

## Troubleshooting

### Common Issues

**Issue:** MongoDB connection timeout
```bash
# Check MongoDB is running
mongod

# Or use MongoDB Atlas connection string
MONGO_URL=mongodb+srv://user:password@cluster.mongodb.net/
```

**Issue:** CORS errors
```
Solution: Ensure REACT_APP_BACKEND_URL matches server origin
in backend CORS configuration
```

**Issue:** QR scanning not working
```
Solution: 
- Ensure camera permissions granted
- Check browser supports WebRTC
- Try refreshing page
```

**Issue:** Offline sync not working
```
Solution:
- Clear browser storage
- Check IndexedDB in DevTools
- Verify backend is reachable
```

---

## Contributing Guidelines

1. Fork the repository
2. Create feature branch: `git checkout -b feature/feature-name`
3. Make changes and test
4. Commit with clear messages: `git commit -m "Add feature description"`
5. Push to branch: `git push origin feature/feature-name`
6. Open Pull Request

---

## License

MIT License - Open source project

---

## Support & Contact

For issues, questions, or suggestions:
- GitHub Issues: [project-issues]
- Email: support@markit.edu
- Documentation: [project-wiki]

---

## Changelog

### v1.0.0 (Current)
- ✓ Core attendance system
- ✓ QR code generation and scanning
- ✓ Admin and teacher dashboards
- ✓ Offline mode with sync
- ✓ Approval workflow
- ✓ Analytics and reporting
- ✓ Multi-school support

### Planned (v1.1.0)
- Mobile app (React Native)
- SMS notifications
- Advanced reporting (PDF export)
- Integration with student management systems
- Biometric attendance support

---

## Appendix

### A. Database Indexes

For optimal performance, ensure these indexes exist:

```javascript
// Users
db.users.createIndex({ email: 1, schoolId: 1 }, { unique: true });
db.users.createIndex({ schoolId: 1 });

// Students
db.students.createIndex({ schoolId: 1, classId: 1 });
db.students.createIndex({ uid: 1 }, { unique: true });

// Attendance Records
db.attendancerecords.createIndex({ schoolId: 1, studentId: 1, date: 1 });
db.attendancerecords.createIndex({ sessionId: 1, studentId: 1 }, { unique: true });
db.attendancerecords.createIndex({ status: 1 });

// Attendance Sessions
db.attendancesessions.createIndex({ schoolId: 1, classId: 1, date: 1, sessionType: 1 });
db.attendancesessions.createIndex({ status: 1 });

// Approval Requests
db.approvalrequests.createIndex({ schoolId: 1, status: 1 });
```

### B. Default Credentials (After Seeding)

```
Email: admin@gvps.edu
Password: password123
School: Green Valley Public School
```

### C. Development Tips

**View real-time logs:**
```bash
cd backend
npm start | grep -E "POST|GET|PUT|DELETE|Error"
```

**Check MongoDB data:**
```bash
mongo
use markit
db.schools.find().pretty()
db.users.find().pretty()
```

**Test API endpoints:**
```bash
# Using curl
curl -X GET http://localhost:8001/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"

# Using Postman
Import: backend/{{ collection file if provided }}
```

---

**End of Documentation**
