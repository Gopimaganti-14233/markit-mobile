import * as BackgroundFetch from 'expo-background-fetch';
import * as TaskManager from 'expo-task-manager';
import * as Network from 'expo-network';
import AsyncStorage from '@react-native-async-storage/async-storage';
import DatabaseService from './database';
import ApiService from './api';

const BACKGROUND_SYNC_TASK = 'MARKIT_BACKGROUND_SYNC';
const SYNC_INTERVAL = 24 * 60 * 60; // 24 hours in seconds

class SyncService {
  constructor() {
    this.isSyncing = false;
    this.syncProgress = 0;
    this.listeners = [];
  }

  // ==================== REGISTRATION ====================

  async registerBackgroundSync() {
    try {
      const status = await BackgroundFetch.getStatusAsync();

      if (status !== BackgroundFetch.BackgroundFetchStatus.Available) {
        console.log('Background fetch unavailable, skipping registration');
        return false;
      }

      // Check if task is already registered
      const isRegistered = await TaskManager.isTaskRegisteredAsync(BACKGROUND_SYNC_TASK);
      
      if (!isRegistered) {
        await BackgroundFetch.registerTaskAsync(BACKGROUND_SYNC_TASK, {
          minimumInterval: SYNC_INTERVAL, // 24 hours
          stopOnTerminate: false,
          startOnBoot: true,
        });
        console.log('Background sync registered successfully');
      }

      return true;
    } catch (error) {
      console.error('Error registering background sync:', error);
      return false;
    }
  }

  async unregisterBackgroundSync() {
    try {
      await BackgroundFetch.unregisterTaskAsync(BACKGROUND_SYNC_TASK);
      console.log('Background sync unregistered');
      return true;
    } catch (error) {
      console.error('Error unregistering background sync:', error);
      return false;
    }
  }

  // ==================== SYNC LOGIC ====================

  async checkAndSync(forceSync = false) {
    // Check network connectivity
    const networkState = await Network.getNetworkStateAsync();
    if (!networkState.isConnected || !networkState.isInternetReachable) {
      console.log('No internet connection, skipping sync');
      return { success: false, error: 'No internet connection' };
    }

    // Check if authenticated
    if (!ApiService.isAuthenticated()) {
      console.log('Not authenticated, skipping sync');
      return { success: false, error: 'Not authenticated' };
    }

    // Check last sync time (only if not forced)
    if (!forceSync) {
      const lastSync = await DatabaseService.getLastSyncTime();
      if (lastSync) {
        const hoursSinceSync = (Date.now() - lastSync.getTime()) / (1000 * 60 * 60);
        if (hoursSinceSync < 24) {
          console.log(`Last sync was ${hoursSinceSync.toFixed(1)} hours ago, skipping`);
          return { success: false, error: 'Sync not due yet' };
        }
      }
    }

    // Perform sync
    return await this.performSync();
  }

  async performSync() {
    if (this.isSyncing) {
      console.log('Sync already in progress');
      return { success: false, error: 'Sync in progress' };
    }

    this.isSyncing = true;
    this.syncProgress = 0;
    this.notifyListeners({ syncing: true, progress: 0 });

    const result = {
      success: false,
      downloadedStudents: 0,
      downloadedClasses: 0,
      uploadedSessions: 0,
      uploadedRecords: 0,
      errors: []
    };

    try {
      console.log('Starting sync operation...');

      // Step 1: Upload unsynced data (40% of progress)
      await this.updateProgress(10, 'Checking unsynced data...');
      const uploadResult = await this.uploadUnsyncedData();
      result.uploadedSessions = uploadResult.sessions;
      result.uploadedRecords = uploadResult.records;

      // Step 2: Download fresh data (60% of progress)
      await this.updateProgress(50, 'Downloading fresh data...');
      const downloadResult = await this.downloadFreshData();
      result.downloadedStudents = downloadResult.students;
      result.downloadedClasses = downloadResult.classes;

      // Step 3: Download analytics (last 30 days)
      await this.updateProgress(80, 'Syncing analytics...');
      await this.downloadAnalytics();

      // Step 4: Update last sync time
      await DatabaseService.setLastSyncTime();
      await this.updateProgress(100, 'Sync complete!');

      result.success = true;
      console.log('Sync completed successfully:', result);

    } catch (error) {
      console.error('Sync error:', error);
      result.errors.push(error.message);
    } finally {
      this.isSyncing = false;
      this.notifyListeners({ 
        syncing: false, 
        progress: 100, 
        result 
      });
    }

    return result;
  }

  async uploadUnsyncedData() {
    const result = { sessions: 0, records: 0 };

    try {
      // Get unsynced data
      const unsyncedSessions = await DatabaseService.getUnsyncedSessions();
      const unsyncedRecords = await DatabaseService.getUnsyncedRecords();

      console.log(`Found ${unsyncedSessions.length} unsynced sessions, ${unsyncedRecords.length} unsynced records`);

      if (unsyncedSessions.length === 0 && unsyncedRecords.length === 0) {
        return result;
      }

      // Upload to server
      const syncResponse = await ApiService.syncAttendanceData(
        unsyncedSessions,
        unsyncedRecords
      );

      if (syncResponse.success) {
        // Mark as synced in local DB
        for (const session of unsyncedSessions) {
          await DatabaseService.markSessionSynced(session.sessionId);
          result.sessions++;
        }

        for (const record of unsyncedRecords) {
          await DatabaseService.markRecordSynced(record.recordId);
          result.records++;
        }

        console.log(`Successfully synced ${result.sessions} sessions and ${result.records} records`);
      }

    } catch (error) {
      console.error('Error uploading unsynced data:', error);
      throw error;
    }

    return result;
  }

  async downloadFreshData() {
    const result = { students: 0, classes: 0 };

    try {
      const offlineData = await ApiService.downloadOfflineData();

      if (offlineData.success) {
        let qrMap = new Map();

        try {
          const studentsResponse = await ApiService.getAllStudents({ limit: 1000 });
          const fullStudents = studentsResponse?.students || [];
          qrMap = new Map(
            fullStudents.map((student) => [
              student.studentId || student._id || student.id,
              student.qrCode || ''
            ])
          );
        } catch (error) {
          console.warn('QR code fetch skipped:', error.message || error);
        }

        // Save classes first to ensure student -> class mapping can resolve
        if (offlineData.classes.length > 0) {
          await DatabaseService.saveClasses(offlineData.classes);
          result.classes = offlineData.classes.length;
        }

        // Save students
        if (offlineData.students.length > 0) {
          const enrichedStudents = offlineData.students.map((student) => {
            const key = student.studentId || student._id || student.id;
            const qrCode = student.qrCode || qrMap.get(key) || '';
            return qrCode ? { ...student, qrCode } : student;
          });
          await DatabaseService.saveStudents(enrichedStudents);
          result.students = enrichedStudents.length;
        }

        console.log(`Downloaded ${result.students} students and ${result.classes} classes`);
      }

    } catch (error) {
      console.error('Error downloading fresh data:', error);
      throw error;
    }

    return result;
  }

  async downloadAnalytics() {
    try {
      const user = await ApiService.getCurrentUser();
      if (!user) return;

      const analyticsData = await ApiService.fetchAnalyticsData(user.schoolId);

      if (analyticsData.success) {
        // Cache analytics for 24 hours
        await DatabaseService.saveAnalyticsCache('dashboard_stats', analyticsData.dashboardStats, 24);
        await DatabaseService.saveAnalyticsCache('class_wise', analyticsData.classWise, 24);
        await DatabaseService.saveAnalyticsCache('student_wise', analyticsData.studentWise, 24);

        console.log('Analytics data cached successfully');
      }

    } catch (error) {
      console.error('Error downloading analytics:', error);
      // Don't throw - analytics failure shouldn't fail the entire sync
    }
  }

  async updateProgress(progress, message = '') {
    this.syncProgress = progress;
    this.notifyListeners({ 
      syncing: true, 
      progress, 
      message 
    });
  }

  // ==================== LISTENERS ====================

  addListener(callback) {
    this.listeners.push(callback);
    return () => {
      this.listeners = this.listeners.filter(cb => cb !== callback);
    };
  }

  notifyListeners(data) {
    this.listeners.forEach(callback => {
      try {
        callback(data);
      } catch (error) {
        console.error('Error in sync listener:', error);
      }
    });
  }

  // ==================== UTILITY ====================

  async getPendingSyncInfo() {
    const count = await DatabaseService.getPendingSyncCount();
    const lastSync = await DatabaseService.getLastSyncTime();
    
    return {
      pendingCount: count,
      lastSyncTime: lastSync,
      isSyncing: this.isSyncing,
      syncProgress: this.syncProgress
    };
  }

  async shouldSync() {
    const lastSync = await DatabaseService.getLastSyncTime();
    if (!lastSync) return true;

    const hoursSinceSync = (Date.now() - lastSync.getTime()) / (1000 * 60 * 60);
    return hoursSinceSync >= 24;
  }
}

// Define the background task
TaskManager.defineTask(BACKGROUND_SYNC_TASK, async () => {
  try {
    console.log('Background sync task executing...');
    
    const syncService = new SyncService();
    const result = await syncService.checkAndSync(false);

    if (result.success) {
      console.log('Background sync successful');
      return BackgroundFetch.BackgroundFetchResult.NewData;
    } else {
      console.log('Background sync skipped or failed:', result.error);
      return BackgroundFetch.BackgroundFetchResult.NoData;
    }
  } catch (error) {
    console.error('Background sync task error:', error);
    return BackgroundFetch.BackgroundFetchResult.Failed;
  }
});

export default new SyncService();
