import { create } from 'zustand';
import * as Network from 'expo-network';
import ApiService from '../services/api';
import DatabaseService from '../services/database';
import SyncService from '../services/sync';

const useStore = create((set, get) => ({
  // ==================== AUTH STATE ====================
  user: null,
  school: null,
  isAuthenticated: false,
  isLoading: true,

  // ==================== NETWORK STATE ====================
  isOnline: true,
  lastSyncTime: null,
  pendingSyncCount: 0,
  isSyncing: false,
  syncProgress: 0,
  syncMessage: '',

  // ==================== ATTENDANCE STATE ====================
  activeSession: null,
  sessionStudents: [],
  attendanceRecords: {},

  // ==================== ACTIONS ====================

  // Initialize app
  initializeApp: async () => {
    try {
      set({ isLoading: true });

      // Initialize database
      await DatabaseService.init();

      // Initialize API service
      const hasToken = await ApiService.init();

      if (hasToken) {
        // Load user data
        const user = await ApiService.getCurrentUser();
        const school = await ApiService.getSchoolData();

        if (user && school) {
          set({
            user,
            school,
            isAuthenticated: true
          });

          // Register background sync and run a sync check on startup
          await SyncService.registerBackgroundSync();
          await get().checkNetworkAndSync();
        }
      }

      // Monitor network status
      get().startNetworkMonitoring();

      // Setup sync listener
      SyncService.addListener((data) => {
        set({
          isSyncing: data.syncing,
          syncProgress: data.progress || 0,
          syncMessage: data.message || ''
        });

        if (data.result && data.result.success) {
          get().updatePendingSyncCount();
          get().updateLastSyncTime();
        }
      });

      // Update pending sync count
      await get().updatePendingSyncCount();
      await get().updateLastSyncTime();

    } catch (error) {
      console.error('Error initializing app:', error);
    } finally {
      set({ isLoading: false });
    }
  },

  // Login
  login: async (email, password) => {
    const result = await ApiService.login(email, password);

    if (result.success) {
      set({
        user: result.user,
        school: result.school,
        isAuthenticated: true
      });

      // Register background sync
      await SyncService.registerBackgroundSync();

      // Initial sync
      await get().syncNow();
    }

    return result;
  },

  // Logout
  logout: async () => {
    await ApiService.logout();
    await DatabaseService.clearAllData();
    await SyncService.unregisterBackgroundSync();

    set({
      user: null,
      school: null,
      isAuthenticated: false,
      activeSession: null,
      sessionStudents: [],
      attendanceRecords: {},
      pendingSyncCount: 0
    });
  },

  // Network monitoring
  startNetworkMonitoring: () => {
    const checkNetwork = async () => {
      const networkState = await Network.getNetworkStateAsync();
      const wasOnline = get().isOnline;
      const isNowOnline = networkState.isConnected && networkState.isInternetReachable;

      set({ isOnline: isNowOnline });

      // If just came online, trigger sync
      if (!wasOnline && isNowOnline) {
        console.log('Network restored, triggering sync...');
        get().checkNetworkAndSync();
      }
    };

    // Check immediately
    checkNetwork();

    // Check every 30 seconds
    setInterval(checkNetwork, 30000);
  },

  // Check network and sync if conditions are met
  checkNetworkAndSync: async () => {
    const { isOnline, isSyncing, pendingSyncCount } = get();

    if (isOnline && !isSyncing) {
      const shouldSync = await SyncService.shouldSync();
      
      if (shouldSync || pendingSyncCount > 0) {
        await get().syncNow();
      }
    }
  },

  // Manual sync
  syncNow: async () => {
    if (get().isSyncing) {
      return { success: false, error: 'Sync already in progress' };
    }

    if (!get().isOnline) {
      return { success: false, error: 'No internet connection' };
    }

    const result = await SyncService.performSync();
    
    if (result.success) {
      await get().updatePendingSyncCount();
      await get().updateLastSyncTime();
    }

    return result;
  },

  // Update pending sync count
  updatePendingSyncCount: async () => {
    const count = await DatabaseService.getPendingSyncCount();
    set({ pendingSyncCount: count });
  },

  // Update last sync time
  updateLastSyncTime: async () => {
    const lastSync = await DatabaseService.getLastSyncTime();
    set({ lastSyncTime: lastSync });
  },

  // ==================== ATTENDANCE ACTIONS ====================

  // Start attendance session
  startAttendanceSession: async (classId, sessionType) => {
    const { user } = get();
    const session = get().createOfflineSession(classId, sessionType, user);

    // Save session to local DB
    await DatabaseService.saveAttendanceSession(session);

    // Load students for this class
    const students = await DatabaseService.getStudents(classId);

    // Initialize attendance records (all absent by default)
    const records = {};
    students.forEach(student => {
      records[student.studentId] = 'absent';
    });

    set({
      activeSession: session,
      sessionStudents: students,
      attendanceRecords: records
    });

    await get().updatePendingSyncCount();

    return { success: true, session };
  },

  // Create offline session helper
  createOfflineSession: (classId, sessionType, user) => {
    const now = new Date();
    return {
      sessionId: `offline-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      schoolId: user.schoolId,
      classId,
      teacherId: user.userId,
      sessionType,
      date: now.toISOString().split('T')[0],
      startTime: now.toISOString(),
      status: 'active',
      totalPresent: 0,
      totalAbsent: 0,
      synced: false
    };
  },

  // Mark student attendance
  markAttendance: async (studentId, status, method = 'manual') => {
    const { activeSession, attendanceRecords, user } = get();
    if (!activeSession) return { success: false, error: 'No active session' };

    // Check if already marked
    const exists = await DatabaseService.checkAttendanceExists(
      activeSession.sessionId,
      studentId
    );

    if (exists) {
      const updated = await DatabaseService.updateAttendanceStatus(
        activeSession.sessionId,
        studentId,
        status,
        method,
        user.name
      );

      if (!updated) {
        return { success: false, error: 'Failed to update attendance' };
      }

      const updatedRecords = { ...attendanceRecords, [studentId]: status };
      set({ attendanceRecords: updatedRecords });

      const present = Object.values(updatedRecords).filter(s => s === 'present').length;
      const absent = Object.values(updatedRecords).filter(s => s === 'absent').length;
      await DatabaseService.updateSessionCounts(activeSession.sessionId, present, absent);

      await get().updatePendingSyncCount();

      return { success: true, updated: true };
    }

    // Create attendance record
    const record = {
      recordId: `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      sessionId: activeSession.sessionId,
      schoolId: user.schoolId,
      studentId,
      classId: activeSession.classId,
      teacherId: user.userId,
      date: activeSession.date,
      sessionType: activeSession.sessionType,
      status,
      markedAt: new Date().toISOString(),
      markedBy: user.name,
      method,
      synced: false
    };

    // Save to local DB
    await DatabaseService.saveAttendanceRecord(record);

    // Update local state
    const newRecords = { ...attendanceRecords, [studentId]: status };
    set({ attendanceRecords: newRecords });

    // Update session counts
    const present = Object.values(newRecords).filter(s => s === 'present').length;
    const absent = Object.values(newRecords).filter(s => s === 'absent').length;
    await DatabaseService.updateSessionCounts(activeSession.sessionId, present, absent);

    await get().updatePendingSyncCount();

    return { success: true, record };
  },

  // Hydrate active session students and records from local DB
  hydrateActiveSession: async (sessionId, classId) => {
    if (!sessionId || !classId) return { success: false, error: 'Missing session info' };
    const students = await DatabaseService.getStudents(classId);
    const records = await DatabaseService.getAttendanceRecords(sessionId);
    const recordMap = {};

    students.forEach(student => {
      recordMap[student.studentId] = 'absent';
    });

    records.forEach(record => {
      recordMap[record.studentId] = record.status;
    });

    set({
      sessionStudents: students,
      attendanceRecords: recordMap
    });

    return { success: true, students };
  },

  // Toggle attendance (for manual marking)
  toggleAttendance: async (studentId) => {
    const { attendanceRecords } = get();
    const currentStatus = attendanceRecords[studentId] || 'absent';
    const newStatus = currentStatus === 'present' ? 'absent' : 'present';
    
    return await get().markAttendance(studentId, newStatus, 'manual');
  },

  // Mark attendance by QR
  markAttendanceByQR: async (qrData) => {
    const { activeSession, sessionStudents, attendanceRecords } = get();

    if (!activeSession) {
      return { success: false, error: 'No active session' };
    }

    // Find student by QR data
    const student = await DatabaseService.findStudentByQRData(qrData);
    
    if (!student) {
      return { success: false, error: 'Student not found' };
    }

    if (student.classId !== activeSession.classId) {
      return { success: false, error: 'Student is not in this class' };
    }

    const isInSession = sessionStudents.some(s => s.studentId === student.studentId);
    if (!isInSession) {
      set({
        sessionStudents: [...sessionStudents, student],
        attendanceRecords: {
          ...attendanceRecords,
          [student.studentId]: attendanceRecords[student.studentId] || 'absent'
        }
      });
    }

    const result = await get().markAttendance(student.studentId, 'present', 'qr');
    
    if (result.success) {
      result.student = student;
    }

    return result;
  },

  // End attendance session
  endAttendanceSession: async () => {
    const { activeSession, attendanceRecords, sessionStudents, isOnline, user } = get();
    if (!activeSession) return { success: false, error: 'No active session' };

    const existingRecords = await DatabaseService.getAttendanceRecords(activeSession.sessionId);
    const existingRecordIds = new Set(existingRecords.map(record => record.studentId));

    for (const student of sessionStudents) {
      if (existingRecordIds.has(student.studentId)) {
        continue;
      }

      const status = attendanceRecords[student.studentId] || 'absent';
      await DatabaseService.saveAttendanceRecord({
        recordId: `record-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
        sessionId: activeSession.sessionId,
        schoolId: user.schoolId,
        studentId: student.studentId,
        classId: activeSession.classId,
        teacherId: user.userId,
        date: activeSession.date,
        sessionType: activeSession.sessionType,
        status,
        markedAt: new Date().toISOString(),
        markedBy: user.name,
        method: 'manual',
        synced: false
      });
    }

    // Calculate final counts
    const present = Object.values(attendanceRecords).filter(s => s === 'present').length;
    const absent = Object.values(attendanceRecords).filter(s => s === 'absent').length;

    // Update session in local DB
    await DatabaseService.endSession(activeSession.sessionId);
    await DatabaseService.updateSessionCounts(activeSession.sessionId, present, absent);

    // Try to end session on server if online and server session exists
    const isOfflineSession = activeSession.sessionId?.startsWith('offline-');
    if (isOnline && !isOfflineSession) {
      try {
        await ApiService.endAttendanceSession(activeSession.sessionId);
        await DatabaseService.markSessionSynced(activeSession.sessionId);
        await SyncService.performSync();
      } catch (error) {
        console.log('Could not end session on server, will sync later');
      }
    }

    // Clear session state
    set({
      activeSession: null,
      sessionStudents: [],
      attendanceRecords: {}
    });

    await get().updatePendingSyncCount();

    return { success: true };
  },

  // ==================== UTILITY ====================

  // Get students for a class
  getStudentsForClass: async (classId) => {
    return await DatabaseService.getStudents(classId);
  },

  // Get classes
  getClasses: async () => {
    return await DatabaseService.getClasses(get().user?.schoolId);
  }
}));

export default useStore;
