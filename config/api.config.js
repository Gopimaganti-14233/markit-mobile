// API Configuration
// Centralized API endpoint configuration

import AsyncStorage from '@react-native-async-storage/async-storage';

const BASE_URL = 'https://markit-server-omega.vercel.app/api';

class ApiConfig {
  constructor() {
    this.baseUrl = BASE_URL;
  }

  /**
   * Initialize configuration from storage
   */
  async init() {
    try {
      // Check if custom URL is saved (for testing purposes)
      const customUrl = await AsyncStorage.getItem('@api_custom_url');
      if (customUrl) {
        this.baseUrl = customUrl;
        console.log('Using custom API URL:', customUrl);
        return;
      }
      
      console.log('Using default API URL:', BASE_URL);
    } catch (error) {
      console.error('Error loading API config:', error);
    }
  }

  /**
   * Set custom API URL (for testing purposes only)
   */
  async setCustomUrl(url) {
    if (!url || typeof url !== 'string') {
      throw new Error('Invalid URL');
    }
    
    // Validate URL format
    try {
      new URL(url);
    } catch (error) {
      throw new Error('Invalid URL format');
    }

    this.baseUrl = url;
    await AsyncStorage.setItem('@api_custom_url', url);
    
    console.log('API custom URL set to:', url);
  }

  /**
   * Reset to default URL
   */
  async reset() {
    this.baseUrl = BASE_URL;
    await AsyncStorage.removeItem('@api_custom_url');
    
    console.log('API configuration reset to default');
  }

  /**
   * Get current API URL
   */
  getBaseUrl() {
    return this.baseUrl;
  }

  /**
   * Get configuration info
   */
  getInfo() {
    return {
      baseUrl: this.baseUrl,
      isDefault: this.baseUrl === BASE_URL,
      defaultUrl: BASE_URL
    };
  }
}

export default new ApiConfig();
