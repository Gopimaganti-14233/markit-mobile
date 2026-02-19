import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator
} from 'react-native';
import { ChevronRight, AlertCircle } from 'lucide-react-native';
import ApiService from '../services/api';
import axios from 'axios';

/**
 * Debug API Settings Screen
 * This component allows testing and switching between API configurations
 * 
 * Usage: Add this to your app navigation for debugging
 * import ApiDebugScreen from './screens/ApiDebugScreen';
 */
export default function ApiDebugScreen() {
  const [config, setConfig] = useState(null);
  const [customUrl, setCustomUrl] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = () => {
    try {
      const info = ApiService.getApiConfigInfo();
      setConfig(info);
      setCustomUrl(info.baseUrl);
    } catch (error) {
      console.error('Error loading config:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetEnvironment = async (env) => {
    try {
      await ApiService.setApiEnvironment(env);
      Alert.alert('Success', `Environment set to: ${env}`);
      loadConfig();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleSetCustomUrl = async () => {
    if (!customUrl.trim()) {
      Alert.alert('Error', 'Please enter a valid URL');
      return;
    }

    try {
      await ApiService.setCustomApiUrl(customUrl);
      Alert.alert('Success', 'Custom URL set');
      loadConfig();
    } catch (error) {
      Alert.alert('Error', error.message);
    }
  };

  const handleTestConnection = async () => {
    setTesting(true);
    setTestResult(null);

    try {
      const baseUrl = config.baseUrl;
      const response = await axios.get(`${baseUrl}/health`, { timeout: 5000 });
      
      setTestResult({
        success: true,
        status: response.status,
        data: response.data
      });
      Alert.alert('✅ Connection Successful', `Status: ${response.status}`);
    } catch (error) {
      setTestResult({
        success: false,
        error: error.message,
        code: error.code,
        status: error.response?.status
      });
      Alert.alert('❌ Connection Failed', error.message);
    } finally {
      setTesting(false);
    }
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Configuration',
      'Reset API configuration to default (development)?',
      [
        { text: 'Cancel', onPress: () => {} },
        {
          text: 'Reset',
          onPress: async () => {
            try {
              await ApiService.resetApiConfig();
              Alert.alert('Success', 'Configuration reset to default');
              loadConfig();
            } catch (error) {
              Alert.alert('Error', error.message);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#222831" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>🔧 API Debug Settings</Text>
        <Text style={styles.subtitle}>Configure API endpoint & test connection</Text>
      </View>

      {/* Current Configuration */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Current Configuration</Text>
        <View style={styles.configBox}>
          <View style={styles.configRow}>
            <Text style={styles.label}>Environment:</Text>
            <Text style={[styles.value, { fontWeight: 'bold' }]}>
              {config?.isCustom ? 'Custom' : config?.environment}
            </Text>
          </View>
          <View style={styles.configRow}>
            <Text style={styles.label}>Base URL:</Text>
            <Text style={[styles.value, { fontSize: 12 }]} numberOfLines={2}>
              {config?.baseUrl}
            </Text>
          </View>
        </View>
      </View>

      {/* Environment Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Select Environment</Text>
        {config?.availableEnvironments?.map((env) => (
          <TouchableOpacity
            key={env.key}
            style={[
              styles.button,
              config?.environment === env.key && !config?.isCustom && styles.buttonActive
            ]}
            onPress={() => handleSetEnvironment(env.key)}
          >
            <View style={styles.buttonContent}>
              <Text style={styles.buttonText}>{env.name}</Text>
              <Text style={styles.buttonUrl}>{env.url}</Text>
            </View>
            <ChevronRight size={20} color="#666" />
          </TouchableOpacity>
        ))}
      </View>

      {/* Custom URL */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Custom URL</Text>
        <TextInput
          style={styles.input}
          placeholder="http://192.168.1.100:8001/api"
          value={customUrl}
          onChangeText={setCustomUrl}
          editable={!testing}
        />
        <TouchableOpacity
          style={[styles.button, styles.buttonCustom]}
          disabled={testing}
          onPress={handleSetCustomUrl}
        >
          <Text style={styles.buttonText}>Set Custom URL</Text>
        </TouchableOpacity>
      </View>

      {/* Test Connection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Test Connection</Text>
        <TouchableOpacity
          style={[styles.button, styles.buttonTest]}
          disabled={testing}
          onPress={handleTestConnection}
        >
          {testing ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Test Connection</Text>
          )}
        </TouchableOpacity>

        {testResult && (
          <View 
            style={[
              styles.testResult, 
              testResult.success ? styles.testResultSuccess : styles.testResultError
            ]}
          >
            <View style={styles.testResultHeader}>
              <AlertCircle 
                size={20} 
                color={testResult.success ? '#10b981' : '#ef4444'} 
              />
              <Text style={styles.testResultTitle}>
                {testResult.success ? 'Connection Successful' : 'Connection Failed'}
              </Text>
            </View>
            <Text style={styles.testResultText}>
              {testResult.success 
                ? `Status: ${testResult.status}\nServer is reachable!` 
                : `Error: ${testResult.error}\nCode: ${testResult.code || 'N/A'}`
              }
            </Text>
            {testResult.data && (
              <Text style={styles.testResultData}>
                {JSON.stringify(testResult.data, null, 2)}
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Reset Button */}
      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.button, styles.buttonReset]}
          onPress={handleReset}
        >
          <Text style={styles.buttonResetText}>Reset to Default</Text>
        </TouchableOpacity>
      </View>

      {/* Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>ℹ️ Quick Reference</Text>
        <View style={styles.infoBox}>
          <Text style={styles.infoText}>
            <Text style={{ fontWeight: 'bold' }}>Development (Local):</Text>{'\n'}
            Update IP in config/api.config.js{'\n\n'}
            <Text style={{ fontWeight: 'bold' }}>Production:</Text>{'\n'}
            Uses Vercel-hosted server{'\n\n'}
            <Text style={{ fontWeight: 'bold' }}>Custom:</Text>{'\n'}
            Set any endpoint manually
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5'
  },
  header: {
    backgroundColor: '#222831',
    paddingHorizontal: 20,
    paddingTop: 40,
    paddingBottom: 20
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8
  },
  subtitle: {
    fontSize: 14,
    color: '#aaa'
  },
  section: {
    marginBottom: 24,
    paddingHorizontal: 20,
    paddingTop: 16
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#222831',
    marginBottom: 12
  },
  configBox: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#3b82f6'
  },
  configRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee'
  },
  configRow: {
    marginBottom: 8
  },
  label: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500'
  },
  value: {
    fontSize: 14,
    color: '#222831'
  },
  button: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderColor: '#eee'
  },
  buttonActive: {
    backgroundColor: '#f0f9ff',
    borderColor: '#3b82f6',
    borderWidth: 2
  },
  buttonContent: {
    flex: 1
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#222831'
  },
  buttonUrl: {
    fontSize: 12,
    color: '#666',
    marginTop: 4
  },
  buttonCustom: {
    backgroundColor: '#3b82f6',
    marginTop: 12
  },
  buttonCustom: {
    backgroundColor: '#3b82f6'
  },
  buttonTest: {
    backgroundColor: '#10b981'
  },
  buttonReset: {
    backgroundColor: '#ef4444'
  },
  buttonResetText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600'
  },
  input: {
    backgroundColor: '#fff',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 14,
    marginBottom: 12
  },
  testResult: {
    borderRadius: 8,
    padding: 16,
    marginTop: 16,
    borderLeftWidth: 4
  },
  testResultSuccess: {
    backgroundColor: '#f0fdf4',
    borderLeftColor: '#10b981'
  },
  testResultError: {
    backgroundColor: '#fef2f2',
    borderLeftColor: '#ef4444'
  },
  testResultHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12
  },
  testResultTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginLeft: 12,
    color: '#222831'
  },
  testResultText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20
  },
  testResultData: {
    fontSize: 12,
    color: '#999',
    marginTop: 12,
    fontFamily: 'Courier New',
    backgroundColor: 'rgba(0,0,0,0.05)',
    padding: 12,
    borderRadius: 4
  },
  infoBox: {
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 16,
    borderLeftWidth: 4,
    borderLeftColor: '#f59e0b'
  },
  infoText: {
    fontSize: 13,
    color: '#666',
    lineHeight: 20
  }
});
