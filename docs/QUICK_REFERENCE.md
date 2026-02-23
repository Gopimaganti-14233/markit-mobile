# MARKIT - Quick Reference Guide

## What is MARKIT?

A modern **Attendance Management System** for schools with QR code scanning, offline support, and comprehensive analytics.

---

## Quick Start

### Backend Setup (5 minutes)
```bash
cd backend
npm install
cp .env.example .env
# Edit .env with your MongoDB URL
npm start          # Runs on http://localhost:8001
```

### Frontend Setup (5 minutes)
```bash
cd frontend
npm install
npm start          # Runs on http://localhost:3000
# Creates .env automatically with REACT_APP_BACKEND_URL
```

---

## Tech Stack at a Glance

| Component | Stack |
|-----------|-------|
| **Backend** | Node.js + Express + MongoDB |
| **Frontend** | React 19 + Tailwind + Radix UI |
| **Auth** | JWT + bcryptjs |
| **QR** | qrcode + html5-qrcode |
| **Offline** | Dexie.js (IndexedDB) |
| **Database** | MongoDB (Mongoose ODM) |

---

## Project Structure Overview

```
markit/
├── backend/              # Express server + MongoDB schemas
│   ├── server.js        # Main file (2500+ lines)
│   ├── seed.js          # Demo data
│   └── package.json
│
├── frontend/            # React app
│   ├── src/
│   │   ├── pages/       # 15+ page components
│   │   ├── components/  # UI + custom components
│   │   ├── context/     # Auth + Offline state
│   │   └── layouts/     # Admin + Teacher wrappers
│   └── package.json
│
└── PROJECT_DOCUMENTATION.md  # Detailed docs (this file's parent)
```

---

## Core Features

### 1. QR-Based Attendance ✓
- Generate unique QR codes per student
- Scan with device camera
- Auto-decode and mark present
- Works offline, syncs online

### 2. Manual Marking ✓
- Bulk mark present/absent
- Search by name/roll number
- Undo capability

### 3. Edit Workflow ✓
- Teacher requests edit with reason
- Admin approves/rejects
- Complete audit trail
- Notifications sent

### 4. Analytics Dashboard ✓
- Real-time attendance stats
- Weekly/monthly trends
- Class-wise breakdown
- Students below threshold alerts
- Export to PDF

### 5. Offline Support ✓
- Full functionality offline
- IndexedDB local cache
- Auto-sync on reconnect
- Conflict resolution

### 6. Multi-Tenant ✓
- Unlimited schools
- Data isolation by schoolId
- Each school has own admin

---

## User Roles

```
ADMIN
├─ Manage teachers & students
├─ View all analytics & reports
├─ Review attendance edit requests
├─ Create announcements
└─ Configure school settings

TEACHER
├─ Mark attendance (QR + manual)
├─ Request attendance edits
├─ View personal analytics
└─ View assigned students
```

---

## Database Collections (11 total)

1. **School** - Schools/institutions
2. **User** - Admins & teachers
3. **Class** - Classes/sections
4. **Subject** - Subjects/courses
5. **Student** - Students with QR codes
6. **AttendanceSession** - Marking sessions (active/ended)
7. **AttendanceRecord** - Individual attendance marks
8. **ApprovalRequest** - Edit requests workflow
9. **Notification** - System notifications
10. **Announcement** - Communications
11. **AuditLog** - Compliance logging

---

## Key API Routes

### Auth (Public)
```
POST   /api/auth/register          - Register school + admin
POST   /api/auth/login             - User login
POST   /api/auth/refresh           - Refresh access token
GET    /api/auth/me                - Get current user
POST   /api/auth/logout            - Logout
```

### Attendance (Protected)
```
POST   /api/attendance/sessions    - Create session
POST   /api/attendance/mark-qr     - Mark via QR
POST   /api/attendance/mark-manual - Mark manually
PUT    /api/attendance/sessions/:id/end  - End session
GET    /api/attendance/records     - Get records
POST   /api/attendance/edit-request - Request edit
```

### Students (Protected)
```
GET    /api/students               - List students
POST   /api/students               - Create student
POST   /api/students/bulk          - Bulk create
PUT    /api/students/:id           - Update student
POST   /api/students/:id/regenerate-qr  - Regen QR
```

### Admin Features (Admin only)
```
GET    /api/approvals              - View requests
PUT    /api/approvals/:id          - Approve/reject
GET    /api/reports/attendance-summary  - Reports
GET    /api/audit-logs             - Audit trail
```

### Offline Sync
```
GET    /api/sync/offline-data      - Get cache data
POST   /api/sync/attendance        - Sync records
```

---

## Common Workflows

### 1. Register School
```
1. Visit http://localhost:3000
2. Click "Register School"
3. Enter school details + admin credentials
4. Submit
5. Auto-login + redirect to dashboard
```

### 2. Mark Attendance
```
1. Teacher opens AttendanceMarking
2. Select class and session type
3. Click "Create Session"
4. Scan student QR codes OR manually select students
5. Click "End Session"
6. Auto-syncs or queues offline
```

### 3. Request Edit
```
1. Teacher views past session
2. Clicks on record to edit
3. Changes status + adds reason
4. Clicks "Request Edit"
5. Admin receives notification
6. Admin approves → record updated
```

### 4. Access Offline
```
1. Browser auto-caches student/class data
2. Navigate to AttendanceMarking
3. Mark attendance normally
4. Returns to online → auto-syncs
```

---

## Environment Variables

### Backend `.env`
```env
PORT=8001
NODE_ENV=development
MONGO_URL=mongodb://localhost:27017
DB_NAME=markit
JWT_SECRET=your-secret-key
JWT_REFRESH_SECRET=your-refresh-secret
```

### Frontend `.env`
```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

---

## Deployment Checklist

- [ ] MongoDB set up (Atlas or self-hosted)
- [ ] JWT secrets configured
- [ ] CORS origins configured for production
- [ ] Frontend API URL points to production backend
- [ ] Environment variables in production
- [ ] Database indexes created
- [ ] HTTPS enabled
- [ ] Seed data cleaned up (or kept for demo)
- [ ] Backup strategy in place
- [ ] Monitoring/logging set up

---

## Common Issues & Fixes

| Issue | Solution |
|-------|----------|
| **CORS errors** | Check REACT_APP_BACKEND_URL matches server origin |
| **MongoDB timeout** | Ensure MongoDB running or use correct connection string |
| **QR scan not working** | Grant camera permissions, check browser supports WebRTC |
| **Offline not syncing** | Clear IndexedDB, verify backend reachable |
| **Duplicate attendance marks** | Check session is active, student not already marked |
| **Token expired** | Automatic refresh handled, clear localStorage if stuck |

---

## File Locations Quick Reference

| What | Where |
|-----|-------|
| Main API code | `backend/server.js` |
| Database schemas | `backend/server.js` (lines 60-230) |
| Auth routes | `backend/server.js` (lines 320-430) |
| Attendance logic | `backend/server.js` (lines 1200-1600) |
| Main app component | `frontend/src/App.js` |
| Auth context | `frontend/src/context/AuthContext.js` |
| Admin pages | `frontend/src/pages/admin/` |
| Teacher pages | `frontend/src/pages/teacher/` |
| UI components | `frontend/src/components/ui/` |

---

## Performance Tips

**Backend:**
- MongoDB indexes on frequent queries (status, schoolId, date)
- Pagination for large datasets (use `limit` & `skip`)
- Connection pooling for DB

**Frontend:**
- Dexie.js pre-caches students/classes
- Lazy load pages with React.lazy()
- Debounce search queries
- Service worker for offline PWA

---

## Security Highlights

✓ JWT with 3-day expiration + 7-day refresh token
✓ bcryptjs password hashing
✓ Role-based access control (RBAC)
✓ School-level data isolation
✓ QR data encoded in Base64
✓ Complete audit logging
✓ HTTPS recommended for production

---

## Monitoring & Logging

**Available logs:**
- Audit logs - All user actions
- API debug logs - Requests/errors
- Sync logs - Offline sync operations
- Session logs - Attendance sessions

**Access audit logs:**
```bash
GET /api/audit-logs (Admin only)
```

---

## Testing the System

### With Demo Data
```bash
cd backend
npm run seed  # Creates sample school + users + students
# Login: admin@gvps.edu / password123
```

### Manual QR Testing
```
Each student gets unique QR code with format:
{
  uid: "STU-1234567890-abcde",
  schoolId: "school-xyz",
  timestamp: 1708345234
}
Encoded in Base64 and converted to QR image
```

---

## Development Workflow

### Backend Development
```bash
cd backend
npm start              # Auto-reload with nodemon
# Modify server.js
# Changes auto-apply on save
```

### Frontend Development
```bash
cd frontend
npm start              # React dev server with HMR
# Modify src/ files
# Changes hot-reload instantly
```

### Testing API
```bash
# Using curl
curl -H "Authorization: Bearer YOUR_TOKEN" \
  http://localhost:8001/api/auth/me

# Using Postman
# Import collection from backend
```

---

## Next Steps

1. **Read Full Docs:** Open `PROJECT_DOCUMENTATION.md`
2. **Set Up Locally:** Follow Quick Start above
3. **Test Demo Flow:** Use seed data
4. **Deploy:** Choose AWS/Vercel/Heroku/Docker
5. **Customize:** Modify colors, add features
6. **Go Live:** Configure for production

---

## Support

For detailed information, see:
- **Architecture Details** → `PROJECT_DOCUMENTATION.md` / Architecture section
- **API Reference** → `PROJECT_DOCUMENTATION.md` / API Documentation section
- **Database Schema** → `PROJECT_DOCUMENTATION.md` / Database Schema section
- **Deployment Guides** → `PROJECT_DOCUMENTATION.md` / Deployment section

---

## Quick Cheat Sheet

```bash
# Start backend
cd backend && npm start

# Start frontend
cd frontend && npm start

# Seed database
cd backend && node seed.js

# Build for production
cd frontend && npm run build

# Check MongoDB
mongosh markit

# View logs
npm start 2>&1 | grep -E "POST|GET|Error"
```

---

**Last Updated:** February 19, 2025
**Project Version:** 1.0.0
**Status:** Production Ready
