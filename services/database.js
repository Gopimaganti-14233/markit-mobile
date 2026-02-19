import * as SQLite from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DB_NAME = 'markit.db';

class DatabaseService {
  constructor() {
    this.db = null;
  }

  async init() {
    try {
      this.db = await SQLite.openDatabaseAsync(DB_NAME);
      await this.createTables();
      console.log('Database initialized successfully');
      return true;
    } catch (error) {
      console.error('Database initialization error:', error);
      return false;
    }
  }

  async createTables() {
    if (!this.db) return;

    // Students table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS students (
        studentId TEXT PRIMARY KEY,
        schoolId TEXT NOT NULL,
        uid TEXT UNIQUE,
        name TEXT NOT NULL,
        rollNumber TEXT,
        classId TEXT NOT NULL,
        section TEXT,
        email TEXT,
        phone TEXT,
        qrData TEXT,
        qrCode TEXT,
        isActive INTEGER DEFAULT 1,
        syncedAt TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_students_classId ON students(classId);
      CREATE INDEX IF NOT EXISTS idx_students_uid ON students(uid);
      CREATE INDEX IF NOT EXISTS idx_students_schoolId ON students(schoolId);
    `);

    try {
      await this.db.execAsync('ALTER TABLE students ADD COLUMN qrCode TEXT');
    } catch (error) {
      // Column already exists or migration not needed.
    }

    // Classes table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS classes (
        classId TEXT PRIMARY KEY,
        schoolId TEXT NOT NULL,
        name TEXT NOT NULL,
        section TEXT,
        teacherId TEXT,
        totalStudents INTEGER DEFAULT 0,
        syncedAt TEXT,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_classes_schoolId ON classes(schoolId);
    `);

    // Attendance sessions table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS attendance_sessions (
        sessionId TEXT PRIMARY KEY,
        schoolId TEXT NOT NULL,
        classId TEXT NOT NULL,
        teacherId TEXT NOT NULL,
        sessionType TEXT NOT NULL,
        date TEXT NOT NULL,
        startTime TEXT,
        endTime TEXT,
        status TEXT DEFAULT 'active',
        totalPresent INTEGER DEFAULT 0,
        totalAbsent INTEGER DEFAULT 0,
        synced INTEGER DEFAULT 0,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_sessions_synced ON attendance_sessions(synced);
      CREATE INDEX IF NOT EXISTS idx_sessions_schoolId ON attendance_sessions(schoolId);
    `);

    // Attendance records table
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS attendance_records (
        recordId TEXT PRIMARY KEY,
        sessionId TEXT NOT NULL,
        schoolId TEXT NOT NULL,
        studentId TEXT NOT NULL,
        classId TEXT NOT NULL,
        teacherId TEXT NOT NULL,
        date TEXT NOT NULL,
        sessionType TEXT NOT NULL,
        status TEXT NOT NULL,
        markedAt TEXT,
        markedBy TEXT,
        method TEXT DEFAULT 'manual',
        synced INTEGER DEFAULT 0,
        createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(sessionId) REFERENCES attendance_sessions(sessionId)
      );
      CREATE INDEX IF NOT EXISTS idx_records_synced ON attendance_records(synced);
      CREATE INDEX IF NOT EXISTS idx_records_sessionId ON attendance_records(sessionId);
      CREATE INDEX IF NOT EXISTS idx_records_studentId ON attendance_records(studentId);
    `);

    // Analytics cache table for last 30 days data
    await this.db.execAsync(`
      CREATE TABLE IF NOT EXISTS analytics_cache (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        key TEXT UNIQUE NOT NULL,
        data TEXT NOT NULL,
        expiresAt TEXT NOT NULL,
        syncedAt TEXT DEFAULT CURRENT_TIMESTAMP
      );
      CREATE INDEX IF NOT EXISTS idx_analytics_key ON analytics_cache(key);
    `);
  }

  // ==================== STUDENTS ====================
  
  async saveStudents(students) {
    if (!this.db || !students || students.length === 0) return;
    
    try {
      const schoolDataRaw = await AsyncStorage.getItem('@school_data');
      const schoolData = schoolDataRaw ? JSON.parse(schoolDataRaw) : null;
      const fallbackSchoolId = schoolData?.schoolId || null;
      let skipped = 0;

      const classRows = await this.db.getAllAsync(
        'SELECT classId, name, section FROM classes'
      );
      const classMap = new Map();
      classRows.forEach(row => {
        const nameKey = (row.name || '').trim();
        const sectionKey = (row.section || '').trim();
        const key = `${nameKey}::${sectionKey}`.toLowerCase();
        if (!classMap.has(key)) {
          classMap.set(key, row.classId);
        }
      });

      await this.db.runAsync('BEGIN TRANSACTION');
      
      for (const student of students) {
        const resolvedStudentId =
          student.studentId ||
          student._id ||
          student.id ||
          student.userId ||
          null;
        const resolvedSchoolId =
          student.schoolId ||
          student.school?.schoolId ||
          student.school?.id ||
          student.school?._id ||
          student.schoolId?._id ||
          student.schoolId?.id ||
          fallbackSchoolId;
        const classIdObject =
          typeof student.classId === 'object' && student.classId !== null
            ? student.classId
            : null;
        const resolvedClassId =
          student.classId ||
          classIdObject?._id ||
          classIdObject?.id ||
          classIdObject?.classId ||
          student.class?.classId ||
          student.class?.id ||
          student.class?._id ||
          null;
        const className =
          student.className ||
          student.class?.name ||
          student.class?.className ||
          '';
        const classSection = student.section || student.class?.section || '';
        const classKey = `${className}`.trim() + '::' + `${classSection}`.trim();
        const classKeyNormalized = classKey.toLowerCase();
        const resolvedClassFallback = classMap.get(classKeyNormalized);
        const finalClassId = resolvedClassId || resolvedClassFallback;

        if (!resolvedStudentId || !resolvedSchoolId || !finalClassId) {
          skipped += 1;
          continue;
        }

        const isActiveValue = student.isActive === false || student.isActive === 0 ? 0 : 1;

        const qrCodeValue = typeof student.qrCode === 'string' ? student.qrCode.trim() : '';
        const normalizedQrCode = qrCodeValue
          ? (qrCodeValue.startsWith('data:image')
              ? qrCodeValue
              : `data:image/png;base64,${qrCodeValue}`)
          : '';

        await this.db.runAsync(
          `INSERT OR REPLACE INTO students 
          (studentId, schoolId, uid, name, rollNumber, classId, section, email, phone, qrData, qrCode, isActive, syncedAt)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            resolvedStudentId,
            resolvedSchoolId,
            student.uid,
            student.name,
            student.rollNumber || '',
            finalClassId,
            student.section || '',
            student.email || '',
            student.phone || '',
            student.qrData || '',
            normalizedQrCode,
            isActiveValue,
            new Date().toISOString()
          ]
        );
      }
      
      await this.db.runAsync('COMMIT');
      console.log(`Saved ${students.length} students to local DB`);
      if (skipped > 0) {
        console.warn(`Skipped ${skipped} students missing schoolId or classId`);
      }
      return true;
    } catch (error) {
      await this.db.runAsync('ROLLBACK');
      console.error('Error saving students:', error);
      return false;
    }
  }

  async getStudents(classId = null) {
    if (!this.db) return [];
    
    try {
      let query = 'SELECT * FROM students WHERE isActive = 1';
      const params = [];
      
      if (classId) {
        query += ' AND classId = ?';
        params.push(classId);
      }
      
      query += ' ORDER BY name ASC';
      
      const result = await this.db.getAllAsync(query, params);
      return result || [];
    } catch (error) {
      console.error('Error getting students:', error);
      return [];
    }
  }

  async getStudentsCount(classId = null) {
    if (!this.db) return 0;

    try {
      let query = 'SELECT COUNT(*) as count FROM students WHERE isActive = 1';
      const params = [];

      if (classId) {
        query += ' AND classId = ?';
        params.push(classId);
      }

      const result = await this.db.getFirstAsync(query, params);
      return result?.count || 0;
    } catch (error) {
      console.error('Error getting student count:', error);
      return 0;
    }
  }

  async findStudentByUID(uid) {
    if (!this.db || !uid) return null;
    
    try {
      const result = await this.db.getFirstAsync(
        'SELECT * FROM students WHERE LOWER(uid) = LOWER(?) AND isActive = 1',
        [uid]
      );
      return result || null;
    } catch (error) {
      console.error('Error finding student by UID:', error);
      return null;
    }
  }

  async getStudentById(studentId) {
    if (!this.db || !studentId) return null;

    try {
      const result = await this.db.getFirstAsync(
        'SELECT * FROM students WHERE studentId = ? LIMIT 1',
        [studentId]
      );
      return result || null;
    } catch (error) {
      console.error('Error getting student by id:', error);
      return null;
    }
  }

  async findStudentByQRData(qrData) {
    if (!this.db || !qrData) return null;
    
    try {
      // Try to decode QR data
      let uid = null;
      const rawData = String(qrData).trim();

      // 1) Base64 JSON payload
      try {
        const decoded = JSON.parse(Buffer.from(rawData, 'base64').toString());
        uid = decoded.uid || decoded.studentUid || decoded.studentId || null;
      } catch {
        // ignore
      }

      // 2) Plain JSON payload
      if (!uid) {
        try {
          const decoded = JSON.parse(rawData);
          uid = decoded.uid || decoded.studentUid || decoded.studentId || null;
        } catch {
          // ignore
        }
      }

      // 3) URL/query string payload
      if (!uid && rawData.includes('uid=')) {
        const match = rawData.match(/uid=([^&]+)/i);
        if (match?.[1]) {
          uid = decodeURIComponent(match[1]);
        }
      }

      // 4) Fallback to raw data
      if (!uid) {
        uid = rawData;
      }
      
      if (uid) {
        const foundByUid = await this.findStudentByUID(uid);
        if (foundByUid) {
          return foundByUid;
        }
      }

      const fallbackResult = await this.db.getFirstAsync(
        'SELECT * FROM students WHERE qrData = ? AND isActive = 1',
        [rawData]
      );

      if (fallbackResult) {
        return fallbackResult;
      }
      return null;
    } catch (error) {
      console.error('Error finding student by QR data:', error);
      return null;
    }
  }

  // ==================== CLASSES ====================
  
  async saveClasses(classes) {
    if (!this.db || !classes || classes.length === 0) return;
    
    try {
      const schoolDataRaw = await AsyncStorage.getItem('@school_data');
      const schoolData = schoolDataRaw ? JSON.parse(schoolDataRaw) : null;
      const fallbackSchoolId = schoolData?.schoolId || null;

      await this.db.runAsync('BEGIN TRANSACTION');
      
      for (const cls of classes) {
        const resolvedClassId = cls.classId || cls._id || cls.id || cls.class?.classId || cls.class?._id || cls.class?.id;
        const resolvedSchoolId = cls.schoolId || cls.school?.schoolId || cls.school?.id || cls.school?._id || fallbackSchoolId;

        if (!resolvedClassId || !resolvedSchoolId) {
          continue;
        }

        await this.db.runAsync(
          `INSERT OR REPLACE INTO classes 
          (classId, schoolId, name, section, teacherId, totalStudents, syncedAt)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            resolvedClassId,
            resolvedSchoolId,
            cls.name || cls.className || '',
            cls.section || '',
            cls.teacherId || cls.teacher?._id || cls.teacher?.id || '',
            cls.totalStudents || 0,
            new Date().toISOString()
          ]
        );
      }
      
      await this.db.runAsync('COMMIT');
      console.log(`Saved ${classes.length} classes to local DB`);
      return true;
    } catch (error) {
      await this.db.runAsync('ROLLBACK');
      console.error('Error saving classes:', error);
      return false;
    }
  }

  async getClasses(schoolId = null) {
    if (!this.db) return [];
    
    try {
      let query = 'SELECT * FROM classes';
      const params = [];
      
      if (schoolId) {
        query += ' WHERE schoolId = ?';
        params.push(schoolId);
      }
      
      query += ' ORDER BY name ASC';
      
      const result = await this.db.getAllAsync(query, params);
      return result || [];
    } catch (error) {
      console.error('Error getting classes:', error);
      return [];
    }
  }

  async getClassesCount(schoolId = null) {
    if (!this.db) return 0;

    try {
      let query = 'SELECT COUNT(*) as count FROM classes';
      const params = [];

      if (schoolId) {
        query += ' WHERE schoolId = ?';
        params.push(schoolId);
      }

      const result = await this.db.getFirstAsync(query, params);
      return result?.count || 0;
    } catch (error) {
      console.error('Error getting classes count:', error);
      return 0;
    }
  }

  // ==================== ATTENDANCE SESSIONS ====================
  
  async saveAttendanceSession(session) {
    if (!this.db || !session) return null;
    
    try {
      await this.db.runAsync(
        `INSERT OR REPLACE INTO attendance_sessions 
        (sessionId, schoolId, classId, teacherId, sessionType, date, startTime, endTime, status, totalPresent, totalAbsent, synced)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          session.sessionId,
          session.schoolId,
          session.classId,
          session.teacherId,
          session.sessionType,
          session.date,
          session.startTime || new Date().toISOString(),
          session.endTime || null,
          session.status || 'active',
          session.totalPresent || 0,
          session.totalAbsent || 0,
          session.synced ? 1 : 0
        ]
      );
      
      return session.sessionId;
    } catch (error) {
      console.error('Error saving attendance session:', error);
      return null;
    }
  }

  async getAttendanceSession(sessionId) {
    if (!this.db || !sessionId) return null;
    
    try {
      const result = await this.db.getFirstAsync(
        'SELECT * FROM attendance_sessions WHERE sessionId = ?',
        [sessionId]
      );
      return result || null;
    } catch (error) {
      console.error('Error getting attendance session:', error);
      return null;
    }
  }

  async updateSessionCounts(sessionId, totalPresent, totalAbsent) {
    if (!this.db || !sessionId) return false;
    
    try {
      await this.db.runAsync(
        'UPDATE attendance_sessions SET totalPresent = ?, totalAbsent = ? WHERE sessionId = ?',
        [totalPresent, totalAbsent, sessionId]
      );
      return true;
    } catch (error) {
      console.error('Error updating session counts:', error);
      return false;
    }
  }

  async endSession(sessionId) {
    if (!this.db || !sessionId) return false;
    
    try {
      await this.db.runAsync(
        'UPDATE attendance_sessions SET status = ?, endTime = ? WHERE sessionId = ?',
        ['ended', new Date().toISOString(), sessionId]
      );
      return true;
    } catch (error) {
      console.error('Error ending session:', error);
      return false;
    }
  }

  // ==================== ATTENDANCE RECORDS ====================
  
  async saveAttendanceRecord(record) {
    if (!this.db || !record) return null;
    
    try {
      await this.db.runAsync(
        `INSERT OR REPLACE INTO attendance_records 
        (recordId, sessionId, schoolId, studentId, classId, teacherId, date, sessionType, status, markedAt, markedBy, method, synced)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          record.recordId,
          record.sessionId,
          record.schoolId,
          record.studentId,
          record.classId,
          record.teacherId,
          record.date,
          record.sessionType,
          record.status,
          record.markedAt || new Date().toISOString(),
          record.markedBy || '',
          record.method || 'manual',
          record.synced ? 1 : 0
        ]
      );
      
      return record.recordId;
    } catch (error) {
      console.error('Error saving attendance record:', error);
      return null;
    }
  }

  async getAttendanceRecords(sessionId) {
    if (!this.db || !sessionId) return [];
    
    try {
      const result = await this.db.getAllAsync(
        'SELECT * FROM attendance_records WHERE sessionId = ?',
        [sessionId]
      );
      return result || [];
    } catch (error) {
      console.error('Error getting attendance records:', error);
      return [];
    }
  }

  async checkAttendanceExists(sessionId, studentId) {
    if (!this.db || !sessionId || !studentId) return false;
    
    try {
      const result = await this.db.getFirstAsync(
        'SELECT recordId FROM attendance_records WHERE sessionId = ? AND studentId = ?',
        [sessionId, studentId]
      );
      return !!result;
    } catch (error) {
      console.error('Error checking attendance:', error);
      return false;
    }
  }

  async updateAttendanceStatus(sessionId, studentId, status, method = 'manual', markedBy = '') {
    if (!this.db || !sessionId || !studentId || !status) return false;

    try {
      await this.db.runAsync(
        `UPDATE attendance_records
         SET status = ?, markedAt = ?, method = ?, markedBy = ?
         WHERE sessionId = ? AND studentId = ?`,
        [status, new Date().toISOString(), method, markedBy, sessionId, studentId]
      );
      return true;
    } catch (error) {
      console.error('Error updating attendance status:', error);
      return false;
    }
  }

  // ==================== SYNC MANAGEMENT ====================
  
  async getUnsyncedSessions() {
    if (!this.db) return [];
    
    try {
      const result = await this.db.getAllAsync(
        'SELECT * FROM attendance_sessions WHERE synced = 0 ORDER BY createdAt ASC'
      );
      return result || [];
    } catch (error) {
      console.error('Error getting unsynced sessions:', error);
      return [];
    }
  }

  async getUnsyncedRecords() {
    if (!this.db) return [];
    
    try {
      const result = await this.db.getAllAsync(
        'SELECT * FROM attendance_records WHERE synced = 0 ORDER BY createdAt ASC'
      );
      return result || [];
    } catch (error) {
      console.error('Error getting unsynced records:', error);
      return [];
    }
  }

  async markSessionSynced(sessionId) {
    if (!this.db || !sessionId) return false;
    
    try {
      await this.db.runAsync(
        'UPDATE attendance_sessions SET synced = 1 WHERE sessionId = ?',
        [sessionId]
      );
      return true;
    } catch (error) {
      console.error('Error marking session synced:', error);
      return false;
    }
  }

  async markRecordSynced(recordId) {
    if (!this.db || !recordId) return false;
    
    try {
      await this.db.runAsync(
        'UPDATE attendance_records SET synced = 1 WHERE recordId = ?',
        [recordId]
      );
      return true;
    } catch (error) {
      console.error('Error marking record synced:', error);
      return false;
    }
  }

  async getPendingSyncCount() {
    if (!this.db) return 0;
    
    try {
      const sessions = await this.db.getFirstAsync(
        'SELECT COUNT(*) as count FROM attendance_sessions WHERE synced = 0'
      );
      const records = await this.db.getFirstAsync(
        'SELECT COUNT(*) as count FROM attendance_records WHERE synced = 0'
      );
      
      return (sessions?.count || 0) + (records?.count || 0);
    } catch (error) {
      console.error('Error getting pending sync count:', error);
      return 0;
    }
  }

  // ==================== ANALYTICS CACHE ====================
  
  async saveAnalyticsCache(key, data, expiryHours = 24) {
    if (!this.db || !key) return false;
    
    try {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + expiryHours);
      
      await this.db.runAsync(
        'INSERT OR REPLACE INTO analytics_cache (key, data, expiresAt) VALUES (?, ?, ?)',
        [key, JSON.stringify(data), expiresAt.toISOString()]
      );
      return true;
    } catch (error) {
      console.error('Error saving analytics cache:', error);
      return false;
    }
  }

  async getAnalyticsCache(key) {
    if (!this.db || !key) return null;
    
    try {
      const result = await this.db.getFirstAsync(
        'SELECT data, expiresAt FROM analytics_cache WHERE key = ?',
        [key]
      );
      
      if (!result) return null;
      
      // Check if expired
      if (new Date(result.expiresAt) < new Date()) {
        await this.db.runAsync('DELETE FROM analytics_cache WHERE key = ?', [key]);
        return null;
      }
      
      return JSON.parse(result.data);
    } catch (error) {
      console.error('Error getting analytics cache:', error);
      return null;
    }
  }

  async clearExpiredCache() {
    if (!this.db) return;
    
    try {
      await this.db.runAsync(
        'DELETE FROM analytics_cache WHERE expiresAt < ?',
        [new Date().toISOString()]
      );
    } catch (error) {
      console.error('Error clearing expired cache:', error);
    }
  }

  // ==================== UTILITY ====================
  
  async getLastSyncTime() {
    try {
      const lastSync = await AsyncStorage.getItem('@last_sync_time');
      return lastSync ? new Date(lastSync) : null;
    } catch (error) {
      console.error('Error getting last sync time:', error);
      return null;
    }
  }

  async setLastSyncTime() {
    try {
      await AsyncStorage.setItem('@last_sync_time', new Date().toISOString());
      return true;
    } catch (error) {
      console.error('Error setting last sync time:', error);
      return false;
    }
  }

  async clearAllData() {
    if (!this.db) return false;
    
    try {
      await this.db.runAsync('BEGIN TRANSACTION');
      await this.db.runAsync('DELETE FROM students');
      await this.db.runAsync('DELETE FROM classes');
      await this.db.runAsync('DELETE FROM attendance_sessions');
      await this.db.runAsync('DELETE FROM attendance_records');
      await this.db.runAsync('DELETE FROM analytics_cache');
      await this.db.runAsync('COMMIT');
      
      await AsyncStorage.removeItem('@last_sync_time');
      console.log('All local data cleared');
      return true;
    } catch (error) {
      await this.db.runAsync('ROLLBACK');
      console.error('Error clearing data:', error);
      return false;
    }
  }
}

export default new DatabaseService();
