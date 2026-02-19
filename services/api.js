import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import ApiConfig from '../config/api.config';

class ApiService {
  constructor() {
    this.accessToken = null;
    this.refreshToken = null;
    this.isRefreshing = false;
    this.failedQueue = [];
  }

  normalizeToken(token) {
    if (!token) {
      return null;
    }

    // Tokens should not contain whitespace; strip to avoid header parsing issues.
    return token.replace(/\s+/g, '').trim();
  }

  async init() {
    try {
      // Initialize API configuration
      await ApiConfig.init();
      console.log('API Configuration:', ApiConfig.getInfo());

      const storedAccessToken = await SecureStore.getItemAsync('access_token');
      const storedRefreshToken = await SecureStore.getItemAsync('refresh_token');

      this.accessToken = this.normalizeToken(storedAccessToken);
      this.refreshToken = this.normalizeToken(storedRefreshToken);

      if (this.accessToken && this.accessToken !== storedAccessToken) {
        await SecureStore.setItemAsync('access_token', this.accessToken);
      }

      if (this.refreshToken && this.refreshToken !== storedRefreshToken) {
        await SecureStore.setItemAsync('refresh_token', this.refreshToken);
      }
      
      // Diagnostic: Test network connectivity to server
      await this.testNetworkConnectivity();
      
      return !!this.accessToken;
    } catch (error) {
      console.error('Error initializing API service:', error);
      return false;
    }
  }

  async testNetworkConnectivity() {
    try {
      const BASE_URL = ApiConfig.getBaseUrl();
      console.log(`[Network Diagnostics] Testing connectivity to: ${BASE_URL}`);
      
      const startTime = Date.now();
      const response = await axios.get(`${BASE_URL}/health`, {
        timeout: 10000
      });
      const duration = Date.now() - startTime;
      
      console.log(`[Network Diagnostics] ✅ Health check passed in ${duration}ms:`, response.data);
      
      // Wait a moment before making authenticated requests
      // This helps reset connection state between unauthenticated and authenticated requests
      await new Promise(resolve => setTimeout(resolve, 500));

      if (this.accessToken) {
        try {
          const authResponse = await axios.get(`${BASE_URL}/health`, {
            timeout: 10000,
            headers: {
              Authorization: `Bearer ${this.accessToken}`
            }
          });
          console.log('[Network Diagnostics] ✅ Auth health check OK:', authResponse.data);
        } catch (authError) {
          console.warn('[Network Diagnostics] ⚠️ Auth health check failed:', {
            message: authError.message,
            code: authError.code,
            statusCode: authError.response?.status
          });
        }

        await this.testAuthFetchEndpoint('/classes');
      }
    } catch (error) {
      console.warn(`[Network Diagnostics] ⚠️ Health check failed:`, {
        message: error.message,
        code: error.code,
        statusCode: error.response?.status
      });
    }
  }

  async testAuthFetchEndpoint(endpoint) {
    try {
      const BASE_URL = ApiConfig.getBaseUrl();
      const url = `${BASE_URL}${endpoint}`;
      console.log(`[Network Diagnostics] Testing fetch() with auth: ${url}`);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000);

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${this.accessToken}`
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      const responseText = await response.text();
      console.log(`[Network Diagnostics] fetch() status: ${response.status}`);
      console.log(`[Network Diagnostics] fetch() body (first 200 chars): ${responseText.slice(0, 200)}`);
    } catch (error) {
      console.warn('[Network Diagnostics] ⚠️ fetch() auth test failed:', {
        message: error.message,
        name: error.name
      });
    }
  }

  async saveTokens(accessToken, refreshToken) {
    try {
      const normalizedAccessToken = this.normalizeToken(accessToken);
      const normalizedRefreshToken = this.normalizeToken(refreshToken);

      await SecureStore.setItemAsync('access_token', normalizedAccessToken);
      await SecureStore.setItemAsync('refresh_token', normalizedRefreshToken);
      this.accessToken = normalizedAccessToken;
      this.refreshToken = normalizedRefreshToken;
      return true;
    } catch (error) {
      console.error('Error saving tokens:', error);
      return false;
    }
  }

  async clearTokens() {
    try {
      await SecureStore.deleteItemAsync('access_token');
      await SecureStore.deleteItemAsync('refresh_token');
      this.accessToken = null;
      this.refreshToken = null;
      return true;
    } catch (error) {
      console.error('Error clearing tokens:', error);
      return false;
    }
  }

  processQueue(error, token = null) {
    this.failedQueue.forEach(prom => {
      if (error) {
        prom.reject(error);
      } else {
        prom.resolve(token);
      }
    });
    this.failedQueue = [];
  }

  async refreshAccessToken() {
    if (!this.refreshToken) {
      throw new Error('No refresh token available');
    }

    if (this.isRefreshing) {
      return new Promise((resolve, reject) => {
        this.failedQueue.push({ resolve, reject });
      });
    }

    this.isRefreshing = true;

    try {
      const BASE_URL = ApiConfig.getBaseUrl();
      const response = await axios.post(`${BASE_URL}/auth/refresh`, {
        refreshToken: this.refreshToken
      });

      const { accessToken } = response.data;
      await SecureStore.setItemAsync('access_token', accessToken);
      this.accessToken = accessToken;
      
      this.processQueue(null, accessToken);
      return accessToken;
    } catch (error) {
      this.processQueue(error, null);
      await this.clearTokens();
      throw error;
    } finally {
      this.isRefreshing = false;
    }
  }

  async safeParseJson(response) {
    const text = await response.text();
    if (!text) {
      return null;
    }

    try {
      return JSON.parse(text);
    } catch (error) {
      return text;
    }
  }

  async fetchWithTimeout(url, options, timeoutMs) {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(url, {
        ...options,
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        const timeoutError = new Error('Timeout');
        timeoutError.code = 'ECONNABORTED';
        throw timeoutError;
      }

      const networkError = new Error(error.message || 'Network Error');
      networkError.code = error.code || 'ERR_NETWORK';
      throw networkError;
    }
  }

  async request(method, endpoint, data = null, config = {}) {
    if (!this.accessToken) {
      throw new Error('Not authenticated');
    }

    const BASE_URL = ApiConfig.getBaseUrl();
    const url = `${BASE_URL}${endpoint}`;
    
    // Log token for debugging
    const tokenHasWhitespace = this.accessToken ? /\s/.test(this.accessToken) : false;
    console.log(`[API Token Debug] Token exists: ${!!this.accessToken}, Token length: ${this.accessToken?.length || 0}, whitespace: ${tokenHasWhitespace}`);
    
    const headers = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${this.accessToken}`,
      ...config.headers
    };

    // Retry configuration
    const maxRetries = config._maxRetries || 3;
    const retryDelay = config._retryDelay || 1000;
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        console.log(`[API Request] Attempt ${attempt + 1}/${maxRetries + 1}: ${method} ${url}`);
        
        // Add a small delay before each request to let network settle
        if (attempt > 0) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        const response = await this.fetchWithTimeout(
          url,
          {
            method,
            headers,
            body: data ? JSON.stringify(data) : undefined
          },
          config.timeout || 30000
        );

        if (!response.ok) {
          const responseData = await this.safeParseJson(response);
          const httpError = new Error(`Request failed with status ${response.status}`);
          httpError.response = {
            status: response.status,
            data: responseData
          };
          throw httpError;
        }

        const responseData = await this.safeParseJson(response);
        return responseData;
      } catch (error) {
        lastError = error;

        // Enhanced error logging for network issues
        const errorInfo = {
          message: error.message,
          code: error.code,
          baseUrl: BASE_URL,
          endpoint: endpoint,
          method: method,
          hasResponse: !!error.response,
          statusCode: error.response?.status,
          responseData: error.response?.data,
          attempt: attempt + 1,
          maxAttempts: maxRetries + 1,
          // Network diagnostics
          isNetworkError: error.code === 'ERR_NETWORK',
          isTimeoutError: error.code === 'ECONNABORTED',
          isConnectionRefused: error.code === 'ECONNREFUSED',
          errorType: error.type || 'unknown',
          // Additional diagnostics for React Native
          authHeaderPresent: !!headers['Authorization'],
          tokenLength: headers['Authorization']?.length || 0
        };

        console.error('[API Error]', errorInfo);

        // Handle 401 - token expired
        if (error.response?.status === 401 && !config._retry) {
          config._retry = true;
          
          try {
            const newToken = await this.refreshAccessToken();
            headers['Authorization'] = `Bearer ${newToken}`;
            continue; // Retry with new token
          } catch (refreshError) {
            throw refreshError;
          }
        }

        // Retry logic: only retry on network errors (not on explicit authorization errors)
        const isNetworkError = error.code === 'ERR_NETWORK' || !error.response;
        const shouldRetry = isNetworkError && attempt < maxRetries;

        if (shouldRetry) {
          // Exponential backoff: wait 1s, 2s, 4s, etc.
          const delay = retryDelay * Math.pow(2, attempt);
          console.log(`[API Retry] Attempt ${attempt + 1}/${maxRetries + 1}, waiting ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          continue; // Retry
        }

        // Don't retry, throw error
        break;
      }
    }

    throw lastError;
  }

  // ==================== AUTH ====================

  async login(email, password) {
    const BASE_URL = ApiConfig.getBaseUrl();
    const url = `${BASE_URL}/auth/login`;
    
    try {
      console.log(`Attempting login at: ${url}`);
      const response = await axios.post(url, { email, password }, {
        timeout: 30000
      });
      const { accessToken, refreshToken, user, school } = response.data;
      
      await this.saveTokens(accessToken, refreshToken);
      
      // Save user data
      await AsyncStorage.setItem('@user_data', JSON.stringify(user));
      await AsyncStorage.setItem('@school_data', JSON.stringify(school));
      
      console.log('Login successful');
      return { success: true, user, school };
    } catch (error) {
      const errorInfo = {
        message: error.message,
        code: error.code,
        baseUrl: ApiConfig.getBaseUrl(),
        hasResponse: !!error.response,
        statusCode: error.response?.status
      };
      console.error('Login error:', errorInfo);
      return {
        success: false,
        error: error.response?.data?.error || error.message || 'Login failed'
      };
    }
  }

  async logout() {
    try {
      if (this.accessToken) {
        await this.request('POST', '/auth/logout');
      }
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      await this.clearTokens();
      await AsyncStorage.removeItem('@user_data');
      await AsyncStorage.removeItem('@school_data');
    }
  }

  async getCurrentUser() {
    try {
      const userData = await AsyncStorage.getItem('@user_data');
      return userData ? JSON.parse(userData) : null;
    } catch (error) {
      console.error('Error getting current user:', error);
      return null;
    }
  }

  async getSchoolData() {
    try {
      const schoolData = await AsyncStorage.getItem('@school_data');
      return schoolData ? JSON.parse(schoolData) : null;
    } catch (error) {
      console.error('Error getting school data:', error);
      return null;
    }
  }

  // ==================== DATA FETCHING ====================

  async downloadOfflineData() {
    try {
      // Fetch all necessary data for offline use with retries
      // Using sequential calls with delays to avoid overwhelming Vercel
      const studentsRes = await this.request('GET', '/sync/offline-data', null, {
        _maxRetries: 3,
        _retryDelay: 2000,
        timeout: 45000
      });

      // Add delay between requests to avoid overwhelming serverless
      await new Promise(resolve => setTimeout(resolve, 1000));

      const classesRes = await this.request('GET', '/classes', null, {
        _maxRetries: 3,
        _retryDelay: 2000,
        timeout: 45000
      });

      return {
        success: true,
        students: studentsRes.students || [],
        classes: classesRes || [],
        timestamp: studentsRes.timestamp || new Date().toISOString()
      };
    } catch (error) {
      console.error('Error downloading offline data:', error);
      return {
        success: false,
        error: error.message,
        students: [],
        classes: []
      };
    }
  }

  async fetchAnalyticsData(schoolId) {
    try {
      // Make sequential requests with delays to avoid overwhelming Vercel
      // This is more reliable for serverless cold starts
      const response = {
        success: true,
        dashboardStats: null,
        classWise: null,
        studentWise: null,
        errors: []
      };

      // Request 1: Dashboard stats (simpler query, 30s timeout)
      try {
        console.log('Fetching dashboardStats...');
        response.dashboardStats = await this.request('GET', '/dashboard/teacher-stats', null, {
          _maxRetries: 2,
          _retryDelay: 2000,
          timeout: 45000  // Longer timeout for Vercel
        });
        console.log('dashboardStats OK');
      } catch (err) {
        console.error('dashboardStats FAILED:', err.message);
        response.errors.push({
          endpoint: 'dashboard',
          error: err.message || 'Unknown error'
        });
      }

      // Add delay between requests
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Request 2: Class-wise report (complex aggregation, 60s timeout)
      try {
        console.log('Fetching classWise...');
        response.classWise = await this.request('GET', '/reports/class-wise', null, {
          _maxRetries: 2,
          _retryDelay: 3000,
          timeout: 60000  // Long timeout for Vercel aggregation
        });
        console.log('classWise OK');
      } catch (err) {
        console.error('classWise FAILED:', err.message);
        response.errors.push({
          endpoint: 'classWise',
          error: err.message || 'Unknown error'
        });
      }

      // Add delay between requests
      await new Promise(resolve => setTimeout(resolve, 1000));

      // Request 3: Student-wise report (complex aggregation, 60s timeout)
      try {
        console.log('Fetching studentWise...');
        response.studentWise = await this.request('GET', '/reports/student-wise', null, {
          _maxRetries: 2,
          _retryDelay: 3000,
          timeout: 60000  // Long timeout for Vercel aggregation
        });
        console.log('studentWise OK');
      } catch (err) {
        console.error('studentWise FAILED:', err.message);
        response.errors.push({
          endpoint: 'studentWise',
          error: err.message || 'Unknown error'
        });
      }

      if (response.errors.length > 0) {
        response.success = false;
      }

      return response;
    } catch (error) {
      console.error('Fatal analytics error:', error);
      return {
        success: false,
        dashboardStats: null,
        classWise: null,
        studentWise: null,
        errors: [{ endpoint: 'general', error: error.message }]
      };
    }
  }


  // ==================== SYNC ====================

  async syncAttendanceData(sessions, records) {
    try {
      const response = await this.request('POST', '/sync/attendance', {
        sessions: sessions.map(s => ({
          sessionId: s.sessionId,
          schoolId: s.schoolId,
          classId: s.classId,
          teacherId: s.teacherId,
          sessionType: s.sessionType,
          date: s.date,
          startTime: s.startTime,
          endTime: s.endTime,
          status: s.status,
          totalPresent: s.totalPresent,
          totalAbsent: s.totalAbsent
        })),
        records: records.map(r => ({
          recordId: r.recordId,
          sessionId: r.sessionId,
          schoolId: r.schoolId,
          studentId: r.studentId,
          classId: r.classId,
          teacherId: r.teacherId,
          date: r.date,
          sessionType: r.sessionType,
          status: r.status,
          markedAt: r.markedAt,
          markedBy: r.markedBy,
          method: r.method
        }))
      });

      return {
        success: true,
        synced: response.results
      };
    } catch (error) {
      console.error('Sync error:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // ==================== ATTENDANCE ====================

  async createAttendanceSession(classId, sessionType) {
    try {
      const response = await this.request('POST', '/attendance/sessions', {
        classId,
        sessionType
      });

      return {
        success: true,
        session: response
      };
    } catch (error) {
      console.error('Error creating session:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  async endAttendanceSession(sessionId) {
    try {
      const response = await this.request('PUT', `/attendance/sessions/${sessionId}/end`);

      return {
        success: true,
        session: response
      };
    } catch (error) {
      console.error('Error ending session:', error);
      return {
        success: false,
        error: error.response?.data?.error || error.message
      };
    }
  }

  // ==================== UTILITY ====================

  isAuthenticated() {
    return !!this.accessToken;
  }

  getBaseUrl() {
    return ApiConfig.getBaseUrl();
  }

  /**
   * Set custom API URL (for testing purposes only)
   */
  async setCustomApiUrl(url) {
    await ApiConfig.setCustomUrl(url);
  }

  async resetApiConfig() {
    await ApiConfig.reset();
  }

  getApiConfigInfo() {
    return ApiConfig.getInfo();
  }

  // ==================== ADMIN ====================

  async getAdminStats() {
    return this.request('GET', '/dashboard/stats');
  }

  async getTeacherStats() {
    return this.request('GET', '/dashboard/teacher-stats');
  }

  async getTeachers() {
    return this.request('GET', '/users?role=teacher');
  }

  async createTeacher(payload) {
    return this.request('POST', '/users', {
      ...payload,
      role: 'teacher'
    });
  }

  async updateTeacher(userId, payload) {
    return this.request('PUT', `/users/${userId}`, payload);
  }

  async deactivateTeacher(userId) {
    return this.request('DELETE', `/users/${userId}`);
  }

  async getAllStudents(params = {}) {
    const query = new URLSearchParams(params).toString();
    const endpoint = query ? `/students?${query}` : '/students';
    return this.request('GET', endpoint);
  }

  async getNotifications(params = {}) {
    const query = new URLSearchParams(params).toString();
    const endpoint = query ? `/notifications?${query}` : '/notifications';
    return this.request('GET', endpoint);
  }

  async markNotificationRead(notificationId) {
    return this.request('PUT', `/notifications/${notificationId}/read`);
  }

  async markAllNotificationsRead() {
    return this.request('PUT', '/notifications/read-all');
  }

  async createNotification(payload) {
    return this.request('POST', '/notifications', payload);
  }

  async updateNotification(notificationId, payload) {
    return this.request('PUT', `/notifications/${notificationId}`, payload);
  }

  async deleteNotification(notificationId) {
    return this.request('DELETE', `/notifications/${notificationId}`);
  }

  // Announcement methods
  async getAnnouncements() {
    return this.request('GET', '/announcements');
  }

  async createAnnouncement(payload) {
    return this.request('POST', '/announcements', payload);
  }

  async deleteAnnouncement(announcementId) {
    return this.request('DELETE', `/announcements/${announcementId}`);
  }

  async getStudentById(studentId) {
    return this.request('GET', `/students/${studentId}`);
  }

  async getAllClasses() {
    return this.request('GET', '/classes');
  }

  async createClass(payload) {
    return this.request('POST', '/classes', payload);
  }

  async updateClass(classId, payload) {
    return this.request('PUT', `/classes/${classId}`, payload);
  }

  async deleteClass(classId) {
    return this.request('DELETE', `/classes/${classId}`);
  }

  async getSubjects() {
    return this.request('GET', '/subjects');
  }

  async createSubject(payload) {
    return this.request('POST', '/subjects', payload);
  }

  async updateSubject(subjectId, payload) {
    return this.request('PUT', `/subjects/${subjectId}`, payload);
  }

  async deleteSubject(subjectId) {
    return this.request('DELETE', `/subjects/${subjectId}`);
  }
}

export default new ApiService();
