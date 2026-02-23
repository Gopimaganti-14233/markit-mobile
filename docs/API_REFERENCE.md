# MARKIT API Reference & Examples

## API Overview

- **Base URL:** `http://localhost:8001/api` (development)
- **Authentication:** JWT Bearer Token (except auth endpoints)
- **Request Format:** JSON
- **Response Format:** JSON

---

## Table of Contents

1. [Authentication](#authentication)
2. [Dashboard](#dashboard)
3. [Students](#students)
4. [Teachers/Users](#teachersusers)
5. [Classes & Subjects](#classes--subjects)
6. [Attendance Sessions](#attendance-sessions)
7. [Attendance Records](#attendance-records)
8. [Approvals](#approvals)
9. [Notifications](#notifications)
10. [Announcements](#announcements)
11. [Reports & Analytics](#reports--analytics)
12. [Sync (Offline)](#sync-offline)

---

## Authentication

### 1. Register School & Admin

Creates a new school and registers the admin user.

```http
POST /api/auth/register
Content-Type: application/json

{
  "schoolName": "Green Valley School",
  "schoolAddress": "123 Main Street, New York, NY",
  "schoolPhone": "+1-555-123-4567",
  "schoolEmail": "info@greenvalley.edu",
  "adminName": "Dr. John Principal",
  "adminEmail": "admin@greenvalley.edu",
  "adminPassword": "SecurePassword123!"
}
```

**Response (201 Created):**
```json
{
  "message": "School registered successfully",
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "email": "admin@greenvalley.edu",
    "name": "Dr. John Principal",
    "role": "admin",
    "schoolId": "school-1708345234567-abcde"
  },
  "school": {
    "schoolId": "school-1708345234567-abcde",
    "name": "Green Valley School",
    "academicYear": "2024-2025"
  }
}
```

**JavaScript/Axios Example:**
```javascript
const response = await axios.post('http://localhost:8001/api/auth/register', {
  schoolName: 'Green Valley School',
  schoolAddress: '123 Main Street',
  schoolPhone: '+1-555-123-4567',
  schoolEmail: 'info@greenvalley.edu',
  adminName: 'Dr. John Principal',
  adminEmail: 'admin@greenvalley.edu',
  adminPassword: 'SecurePassword123!'
});

localStorage.setItem('accessToken', response.data.accessToken);
localStorage.setItem('refreshToken', response.data.refreshToken);
console.log('School registered:', response.data.school);
```

---

### 2. Login

Authenticates a user and returns tokens.

```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "admin@greenvalley.edu",
  "password": "SecurePassword123!"
}
```

**Response (200 OK):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "email": "admin@greenvalley.edu",
    "name": "Dr. John Principal",
    "role": "admin",
    "schoolId": "school-1708345234567-abcde",
    "avatar": null,
    "assignedClasses": [],
    "assignedSubjects": []
  },
  "school": {
    "schoolId": "school-1708345234567-abcde",
    "name": "Green Valley School",
    "logo": null,
    "academicYear": "2024-2025"
  }
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:8001/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@greenvalley.edu",
    "password": "SecurePassword123!"
  }'
```

---

### 3. Refresh Token

Generates a new access token using refresh token.

```http
POST /api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Response (200 OK):**
```json
{
  "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

---

### 4. Get Current User

Fetches logged-in user details.

```http
GET /api/auth/me
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "user": {
    "userId": "550e8400-e29b-41d4-a716-446655440000",
    "email": "admin@greenvalley.edu",
    "name": "Dr. John Principal",
    "role": "admin",
    "schoolId": "school-1708345234567-abcde",
    "avatar": null,
    "phone": "+1-555-123-4567",
    "assignedClasses": [],
    "assignedSubjects": []
  },
  "school": {
    "schoolId": "school-1708345234567-abcde",
    "name": "Green Valley School",
    "logo": null,
    "academicYear": "2024-2025",
    "settings": {
      "scanTimeWindow": 30,
      "lateMarkingPolicy": "manual",
      "attendanceThreshold": 75
    }
  }
}
```

**React Hook Example:**
```javascript
import { useAuth } from './context/AuthContext';

function Profile() {
  const { user, school } = useAuth();
  
  return (
    <div>
      <h1>Welcome, {user?.name}</h1>
      <p>School: {school?.name}</p>
    </div>
  );
}
```

---

### 5. Logout

Invalidates the user's refresh token.

```http
POST /api/auth/logout
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "message": "Logged out successfully"
}
```

---

## Dashboard

### Get Admin Dashboard Stats

Fetches comprehensive statistics for admin dashboard.

```http
GET /api/dashboard/stats
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "totalStudents": 456,
  "totalTeachers": 28,
  "totalClasses": 12,
  "todayAttendance": {
    "percentage": 94,
    "present": 428,
    "total": 456
  },
  "weekAttendance": {
    "percentage": 92,
    "present": 2856,
    "total": 3120
  },
  "monthAttendance": {
    "percentage": 91,
    "present": 11440,
    "total": 12570
  },
  "pendingApprovals": 5,
  "studentsBelow75": 12,
  "studentsBelowThreshold": [
    {
      "studentId": "student-123",
      "percentage": 72,
      "name": "John Doe"
    }
  ],
  "recentAnnouncements": [
    {
      "announcementId": "ann-001",
      "title": "Mid-term Exams Schedule",
      "content": "Mid-term exams will be held...",
      "createdAt": "2025-02-18T10:30:00Z"
    }
  ],
  "activeSessions": 2,
  "classWiseAttendance": [
    {
      "classId": "class-1",
      "percentage": 95,
      "className": "10-A"
    }
  ],
  "weeklyTrend": [
    {
      "date": "2025-02-13",
      "day": "Thu",
      "percentage": 91,
      "present": 410,
      "total": 450
    }
  ]
}
```

---

### Get Teacher Dashboard Stats

Fetches statistics for teacher dashboard.

```http
GET /api/dashboard/teacher-stats
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "totalStudents": 45,
  "assignedClasses": [
    {
      "classId": "class-1",
      "name": "10-A",
      "section": "A",
      "totalStudents": 45
    }
  ],
  "todayAttendance": {
    "percentage": 96,
    "present": 43,
    "total": 45
  },
  "weekAttendance": {
    "percentage": 94,
    "present": 213,
    "total": 225
  },
  "recentSessions": [
    {
      "sessionId": "session-123",
      "date": "2025-02-19",
      "sessionType": "morning",
      "status": "ended",
      "totalPresent": 44,
      "totalAbsent": 1
    }
  ],
  "announcements": [
    {
      "title": "Important Notice",
      "content": "Please note...",
      "createdAt": "2025-02-19T08:00:00Z"
    }
  ],
  "weeklyTrend": [ /* ... */ ]
}
```

---

## Students

### List Students

Fetches students with optional filtering.

```http
GET /api/students?classId=class-1&search=John&limit=20&skip=0
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Query Parameters:**
- `classId` - Filter by class
- `search` - Search by name, roll number, or UID
- `limit` - Results per page (default: all)
- `skip` - Pagination offset (default: 0)

**Response (200 OK):**
```json
{
  "students": [
    {
      "studentId": "student-123",
      "schoolId": "school-xyz",
      "uid": "STU-1708345234-ab3cd",
      "name": "John Doe",
      "rollNumber": "001",
      "classId": "class-1",
      "section": "A",
      "email": "john@example.com",
      "phone": "+1-555-123-4567",
      "parentPhone": "+1-555-123-4568",
      "address": "123 Main Street",
      "avatar": null,
      "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAY...",
      "isActive": true,
      "createdAt": "2025-02-19T10:00:00Z"
    }
  ],
  "total": 45
}
```

---

### Create Student

Adds a new student with generated QR code.

```http
POST /api/students
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "name": "Alice Smith",
  "rollNumber": "002",
  "classId": "class-1",
  "section": "A",
  "email": "alice@example.com",
  "phone": "+1-555-987-6543",
  "parentPhone": "+1-555-987-6544",
  "address": "456 Oak Avenue"
}
```

**Response (201 Created):**
```json
{
  "studentId": "student-456",
  "schoolId": "school-xyz",
  "uid": "STU-1708345890-xy1z2",
  "name": "Alice Smith",
  "rollNumber": "002",
  "classId": "class-1",
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAY...",
  "qrData": "eyJ1aWQiOiAiU1RVLTEwMzQ1Njc4OC14eTF6MiIsICJzY2hvb2xJZCI6ICJzY2hvb2wteHl6In0=",
  "isActive": true,
  "createdAt": "2025-02-19T11:30:00Z"
}
```

**React Example:**
```javascript
async function addStudent() {
  const response = await api('POST', '/students', {
    name: 'Alice Smith',
    rollNumber: '002',
    classId: selectedClass,
    section: 'A',
    email: 'alice@example.com',
    phone: '+1-555-987-6543',
    parentPhone: '+1-555-987-6544',
    address: '456 Oak Avenue'
  });
  
  console.log('Student created:', response.studentId);
}
```

---

### Bulk Create Students

Adds multiple students at once.

```http
POST /api/students/bulk
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "students": [
    {
      "name": "Student 1",
      "rollNumber": "003",
      "classId": "class-1",
      "section": "A",
      "email": "student1@example.com"
    },
    {
      "name": "Student 2",
      "rollNumber": "004",
      "classId": "class-1",
      "section": "A",
      "email": "student2@example.com"
    }
  ]
}
```

**Response (201 Created):**
```json
{
  "created": 2,
  "students": [
    { /* student 1 object */ },
    { /* student 2 object */ }
  ]
}
```

---

### Get Student Details

Fetches detailed student info with attendance history.

```http
GET /api/students/student-123
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "studentId": "student-123",
  "name": "John Doe",
  "rollNumber": "001",
  "classId": "class-1",
  "email": "john@example.com",
  "attendanceStats": {
    "present": 24,
    "absent": 4,
    "total": 28,
    "percentage": 86
  }
}
```

---

### Regenerate QR Code

Generates a new QR code for a student.

```http
POST /api/students/student-123/regenerate-qr
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAY...",
  "qrData": "eyJ1aWQiOiAiU1RVLTEwMzQ1Njc4OC14eTF6MiJ9"
}
```

---

### Bulk Generate QR Codes

Regenerates QR codes for all students in a class.

```http
POST /api/students/bulk-qr
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "classId": "class-1"
}
```

**Response (200 OK):**
```json
{
  "generated": 45,
  "students": [
    {
      "studentId": "student-123",
      "name": "John Doe",
      "uid": "STU-1708345234-ab3cd",
      "qrCode": "data:image/png;base64,..."
    }
  ]
}
```

---

## Teachers/Users

### List Users

Fetches all users (teachers/admins) for the school.

```http
GET /api/users?role=teacher
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Query Parameters:**
- `role` - Filter by 'admin' or 'teacher'

**Response (200 OK):**
```json
[
  {
    "userId": "user-789",
    "schoolId": "school-xyz",
    "email": "teacher1@greenvalley.edu",
    "name": "Mrs. Sarah",
    "role": "teacher",
    "phone": "+1-555-222-3333",
    "avatar": null,
    "assignedClasses": ["class-1", "class-2"],
    "assignedSubjects": ["subject-1"],
    "isActive": true,
    "createdAt": "2025-02-15T09:00:00Z"
  }
]
```

---

### Create Teacher

Adds a new teacher to the school.

```http
POST /api/users
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "name": "Mr. David Chen",
  "email": "david@greenvalley.edu",
  "password": "TeacherPass123!",
  "role": "teacher",
  "phone": "+1-555-333-4444",
  "assignedClasses": ["class-1", "class-2"],
  "assignedSubjects": ["subject-5"]
}
```

**Response (201 Created):**
```json
{
  "userId": "user-999",
  "email": "david@greenvalley.edu",
  "name": "Mr. David Chen",
  "role": "teacher",
  "schoolId": "school-xyz"
}
```

---

### Update User

Updates user profile or assignments.

```http
PUT /api/users/user-789
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "phone": "+1-555-222-5555",
  "avatar": "data:image/jpeg;base64,...",
  "assignedClasses": ["class-1", "class-3"]
}
```

**Response (200 OK):**
```json
{
  "userId": "user-789",
  "name": "Mrs. Sarah",
  "phone": "+1-555-222-5555",
  "assignedClasses": ["class-1", "class-3"]
}
```

---

## Classes & Subjects

### List Classes

```http
GET /api/classes
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
[
  {
    "classId": "class-1",
    "schoolId": "school-xyz",
    "name": "10-A",
    "section": "A",
    "academicYear": "2024-2025",
    "teacherId": "user-789",
    "totalStudents": 45,
    "createdAt": "2025-01-15T08:00:00Z"
  }
]
```

---

### Create Class

```http
POST /api/classes
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "name": "11",
  "section": "B",
  "academicYear": "2024-2025",
  "teacherId": "user-789"
}
```

**Response (201 Created):**
```json
{
  "classId": "class-new",
  "name": "11",
  "section": "B",
  "totalStudents": 0
}
```

---

### Create Subject

```http
POST /api/subjects
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "name": "Mathematics",
  "code": "MATH101",
  "classIds": ["class-1", "class-2"],
  "teacherIds": ["user-789"]
}
```

---

## Attendance Sessions

### Create Session

Begins a new attendance marking session.

```http
POST /api/attendance/sessions
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "classId": "class-1",
  "sessionType": "morning"
}
```

**Response (201 Created):**
```json
{
  "sessionId": "session-2025-02-19-001",
  "schoolId": "school-xyz",
  "classId": "class-1",
  "teacherId": "user-789",
  "sessionType": "morning",
  "date": "2025-02-19T00:00:00Z",
  "startTime": "2025-02-19T09:05:32Z",
  "status": "active",
  "totalPresent": 0,
  "totalAbsent": 0,
  "className": "10-A",
  "classSection": "A"
}
```

---

### List Sessions

```http
GET /api/attendance/sessions?classId=class-1&status=active&date=2025-02-19
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
[
  {
    "sessionId": "session-2025-02-19-001",
    "status": "active",
    "date": "2025-02-19T00:00:00Z",
    "totalPresent": 12,
    "totalAbsent": 0,
    "createdAt": "2025-02-19T09:05:32Z"
  }
]
```

---

### End Session

Closes attendance marking for a session.

```http
PUT /api/attendance/sessions/session-2025-02-19-001/end
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "sessionId": "session-2025-02-19-001",
  "status": "ended",
  "endTime": "2025-02-19T10:15:45Z",
  "totalPresent": 43,
  "totalAbsent": 2
}
```

---

## Attendance Records

### Mark Attendance via QR

Marks student as present using scanned QR code.

```http
POST /api/attendance/mark-qr
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "sessionId": "session-2025-02-19-001",
  "qrData": "eyJ1aWQiOiAiU1RVLTEwMzQ1Njc4OC14eTF6MiIsICJzY2hvb2xJZCI6ICJzY2hvb2wteHl6In0="
}
```

**Response (201 Created):**
```json
{
  "recordId": "record-123",
  "sessionId": "session-2025-02-19-001",
  "studentId": "student-456",
  "status": "present",
  "method": "qr",
  "markedAt": "2025-02-19T09:07:15Z",
  "markedBy": "Mrs. Sarah",
  "studentName": "Alice Smith",
  "rollNumber": "002"
}
```

---

### Mark Attendance Manually

```http
POST /api/attendance/mark-manual
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "sessionId": "session-2025-02-19-001",
  "studentId": "student-123",
  "status": "present"
}
```

**Response (200 OK):**
```json
{
  "recordId": "record-124",
  "studentId": "student-123",
  "status": "present",
  "method": "manual",
  "markedBy": "Mrs. Sarah",
  "studentName": "John Doe"
}
```

---

### Bulk Mark Attendance

Marks multiple students at once.

```http
POST /api/attendance/mark-bulk
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "sessionId": "session-2025-02-19-001",
  "records": [
    { "studentId": "student-1", "status": "present" },
    { "studentId": "student-2", "status": "present" },
    { "studentId": "student-3", "status": "absent" },
    { "studentId": "student-4", "status": "present" }
  ]
}
```

**Response (200 OK):**
```json
{
  "updated": 4
}
```

---

### Get Attendance Records

```http
GET /api/attendance/records?sessionId=session-2025-02-19-001&limit=50
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "records": [
    {
      "recordId": "record-123",
      "sessionId": "session-2025-02-19-001",
      "studentId": "student-456",
      "status": "present",
      "method": "qr",
      "markedAt": "2025-02-19T09:07:15Z",
      "studentName": "Alice Smith"
    }
  ],
  "total": 45
}
```

---

## Approvals

### Request Attendance Edit

Teacher requests to modify an attendance record.

```http
POST /api/attendance/edit-request
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "recordId": "record-123",
  "newStatus": "present",
  "reason": "Student was marked absent but arrived before session ended with valid medical certificate"
}
```

**Response (201 Created):**
```json
{
  "requestId": "approval-001",
  "schoolId": "school-xyz",
  "type": "attendance_edit",
  "recordId": "record-123",
  "requestedBy": "user-789",
  "requestedByName": "Mrs. Sarah",
  "studentId": "student-456",
  "studentName": "Alice Smith",
  "previousStatus": "absent",
  "newStatus": "present",
  "reason": "Student was marked absent but arrived before session ended...",
  "status": "pending",
  "createdAt": "2025-02-19T11:30:00Z"
}
```

---

### List Approval Requests (Admin)

```http
GET /api/approvals?status=pending
Authorization: Bearer <admin-token>
```

**Response (200 OK):**
```json
[
  {
    "requestId": "approval-001",
    "studentName": "Alice Smith",
    "previousStatus": "absent",
    "newStatus": "present",
    "reason": "Student had medical certificate",
    "status": "pending",
    "createdAt": "2025-02-19T11:30:00Z"
  }
]
```

---

### Review Approval (Admin)

```http
PUT /api/approvals/approval-001
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "status": "approved"
}
```

**Response (200 OK):**
```json
{
  "requestId": "approval-001",
  "status": "approved",
  "reviewedBy": "admin-user-id",
  "reviewedAt": "2025-02-19T12:00:00Z"
}
```

---

## Notifications

### Get Notifications

```http
GET /api/notifications?unreadOnly=true&limit=20
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "notifications": [
    {
      "notificationId": "notif-001",
      "type": "approval_response",
      "title": "Attendance Edit Approved",
      "message": "Your request to edit Alice Smith's attendance has been approved",
      "isRead": false,
      "createdAt": "2025-02-19T12:00:00Z"
    }
  ],
  "unreadCount": 3
}
```

---

### Mark Notification as Read

```http
PUT /api/notifications/notif-001/read
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Announcements

### Get Announcements

```http
GET /api/announcements
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
[
  {
    "announcementId": "ann-001",
    "title": "Mid-Term Exams Schedule",
    "content": "Mid-term exams will be held from March 1-15, 2025...",
    "targetAudience": "all",
    "createdBy": "admin-user-id",
    "createdAt": "2025-02-18T10:30:00Z"
  }
]
```

---

### Create Announcement (Admin)

```http
POST /api/announcements
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "title": "Sports Day 2025",
  "content": "Annual sports day on March 20th at school ground...",
  "targetAudience": "all"
}
```

---

## Reports & Analytics

### Get Attendance Summary Report

```http
GET /api/reports/attendance-summary?startDate=2025-02-01&endDate=2025-02-28&classId=class-1
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "dailyData": [
    {
      "date": "2025-02-19",
      "present": 42,
      "absent": 3,
      "total": 45,
      "percentage": 93
    }
  ],
  "totalPresent": 420,
  "totalAbsent": 30,
  "totalRecords": 450,
  "overallPercentage": 93,
  "classReport": [ /* per-class breakdown */ ],
  "studentReport": [ /* per-student breakdown */ ]
}
```

---

## Sync (Offline)

### Get Offline Data

Fetches data for offline caching.

```http
GET /api/sync/offline-data
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Response (200 OK):**
```json
{
  "students": [
    {
      "studentId": "student-123",
      "uid": "STU-1708345234-ab3cd",
      "name": "John Doe",
      "classId": "class-1",
      "qrData": "eyJ1aWQiOiAi..."
    }
  ],
  "classes": [
    {
      "classId": "class-1",
      "name": "10-A",
      "section": "A"
    }
  ],
  "timestamp": "2025-02-19T10:30:00Z"
}
```

---

### Sync Attendance Data

Uploads offline-created records to server.

```http
POST /api/sync/attendance
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
Content-Type: application/json

{
  "sessions": [
    {
      "sessionId": "local-session-1",
      "classId": "class-1",
      "sessionType": "morning",
      "date": "2025-02-19",
      "status": "ended"
    }
  ],
  "records": [
    {
      "recordId": "local-record-1",
      "sessionId": "local-session-1",
      "studentId": "student-456",
      "status": "present",
      "markedAt": "2025-02-19T09:07:15Z"
    }
  ]
}
```

**Response (200 OK):**
```json
{
  "synced": true,
  "timestamp": "2025-02-19T10:30:00Z",
  "results": {
    "sessions": ["local-session-1"],
    "records": ["local-record-1"]
  }
}
```

---

## Error Responses

All endpoints return consistent error formats:

```json
{
  "error": "Description of what went wrong"
}
```

**Common Status Codes:**
- `200` - Success
- `201` - Created
- `400` - Bad Request (validation error)
- `401` - Unauthorized (missing/invalid token)
- `403` - Forbidden (insufficient permissions)
- `404` - Not Found
- `500` - Server Error

---

## Rate Limiting

No strict rate limiting implemented, but consider adding for production:
- Auth endpoints: 5 requests/hour per IP
- API endpoints: 100 requests/minute per user
- Sync endpoints: 10 requests/minute per session

---

## Pagination

For large datasets, use `limit` and `skip`:

```http
GET /api/students?limit=20&skip=40
```

This returns items 40-59 (third page with 20 items per page).

---

## Common Integration Patterns

### React Hook for API Calls
```javascript
const { api } = useAuth();

async function markAttendance(sessionId, studentId, status) {
  try {
    const response = await api('POST', '/attendance/mark-manual', {
      sessionId,
      studentId,
      status
    });
    toast.success('Attendance marked');
  } catch (error) {
    toast.error(error.message);
  }
}
```

### cURL Quick Test
```bash
TOKEN="your-access-token"

curl -H "Authorization: Bearer $TOKEN" \
  http://localhost:8001/api/auth/me
```

### Postman Setup
1. Import this documentation as collection
2. Set `{{token}}` variable from login response
3. All endpoints will use this token automatically

---

**API Documentation Complete - Version 1.0**
