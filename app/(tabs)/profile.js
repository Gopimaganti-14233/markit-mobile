import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import {
  User,
  Mail,
  Phone,
  School,
  LogOut,
  RefreshCw,
  Database,
  Info,
} from 'lucide-react-native';
import useStore from '../../store';
import { formatDistanceToNow } from 'date-fns';
import Toast from 'react-native-toast-message';
import { colors, shadow } from '../../styles/theme';

const MARKIT_LOGO = require('../../assets/logos/markit.png');

export default function ProfileScreen() {
  const router = useRouter();
  const {
    user,
    school,
    logout,
    syncNow,
    isSyncing,
    pendingSyncCount,
    lastSyncTime,
  } = useStore();

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            await logout();
            router.replace('/login');
          },
        },
      ]
    );
  };

  const handleSync = async () => {
    if (isSyncing) return;

    const result = await syncNow();
    
    if (result.success) {
      Toast.show({
        type: 'success',
        text1: 'Sync Complete',
        text2: `Synced ${result.uploadedSessions + result.uploadedRecords} records`,
      });
    } else {
      Toast.show({
        type: 'error',
        text1: 'Sync Failed',
        text2: result.error || 'Could not sync data',
      });
    }
  };

  const getLastSyncText = () => {
    if (!lastSyncTime) return 'Never';
    return formatDistanceToNow(lastSyncTime, { addSuffix: true });
  };

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerContent}>
            <View style={styles.avatar}>
              <Image
                source={MARKIT_LOGO}
                style={styles.logoImage}
                resizeMode="contain"
              />
            </View>
            <Text style={styles.name}>{user?.name || 'Teacher'}</Text>
            <Text style={styles.role}>{user?.role?.toUpperCase() || 'TEACHER'}</Text>
          </View>
        </View>

        {/* User Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Account Information</Text>

          <View style={styles.card}>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Mail size={20} color={colors.muted} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Email</Text>
                <Text style={styles.infoValue}>{user?.email || 'N/A'}</Text>
              </View>
            </View>

            {user?.phone && (
              <View style={styles.infoRow}>
                <View style={styles.infoIcon}>
                  <Phone size={20} color={colors.muted} />
                </View>
                <View style={styles.infoContent}>
                  <Text style={styles.infoLabel}>Phone</Text>
                  <Text style={styles.infoValue}>{user.phone}</Text>
                </View>
              </View>
            )}

            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <School size={20} color={colors.muted} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>School</Text>
                <Text style={styles.infoValue}>{school?.name || 'N/A'}</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Sync Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data Sync</Text>

          <View style={styles.card}>
            <View style={styles.syncRow}>
              <View style={styles.syncInfo}>
                <View style={styles.syncIcon}>
                  <Database size={20} color="#3b82f6" />
                </View>
                <View>
                  <Text style={styles.syncLabel}>Last Sync</Text>
                  <Text style={styles.syncValue}>{getLastSyncText()}</Text>
                </View>
              </View>

              <TouchableOpacity
                style={[
                  styles.syncButton,
                  isSyncing && styles.syncButtonDisabled,
                ]}
                onPress={handleSync}
                disabled={isSyncing}
              >
                <RefreshCw size={18} color="#fff" />
                <Text style={styles.syncButtonText}>
                  {isSyncing ? 'Syncing...' : 'Sync'}
                </Text>
              </TouchableOpacity>
            </View>

            {pendingSyncCount > 0 && (
              <View style={styles.pendingBadge}>
                <Text style={styles.pendingText}>
                  {pendingSyncCount} record{pendingSyncCount > 1 ? 's' : ''} pending sync
                </Text>
              </View>
            )}

            <Text style={styles.syncNote}>
              Auto-sync runs every 24 hours when online.
            </Text>
          </View>
        </View>

        {/* App Info */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>

          <View style={styles.card}>
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Info size={20} color={colors.muted} />
              </View>
              <View style={styles.infoContent}>
                <Text style={styles.infoLabel}>Version</Text>
                <Text style={styles.infoValue}>1.0.0</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <TouchableOpacity style={styles.logoutButton} onPress={handleLogout}>
          <LogOut size={20} color="#ef4444" />
          <Text style={styles.logoutButtonText}>Logout</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>MARKIT</Text>
          <Text style={styles.footerSubtext}>
            Offline-First Attendance Management
          </Text>
        </View>
      </ScrollView>

      <Toast />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  headerContent: {
    alignItems: 'center',
    paddingVertical: 8,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    overflow: 'hidden',
  },
  logoImage: {
    width: '85%',
    height: '85%',
    transform: [{ scale: 1.06 }],
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
    paddingHorizontal: 8,
  },
  role: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 12,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    ...shadow,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    paddingHorizontal: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.infoSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  infoContent: {
    flex: 1,
  },
  infoLabel: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    paddingHorizontal: 2,
  },
  syncRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  syncInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  syncIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.primarySoft,
    justifyContent: 'center',
    alignItems: 'center',
  },
  syncLabel: {
    fontSize: 12,
    color: colors.muted,
    paddingHorizontal: 2,
  },
  syncValue: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginTop: 4,
    paddingHorizontal: 2,
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 8,
  },
  syncButtonDisabled: {
    opacity: 0.6,
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  pendingBadge: {
    marginTop: 14,
    padding: 14,
    backgroundColor: colors.accentSoft,
    borderRadius: 8,
  },
  pendingText: {
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
  syncNote: {
    marginTop: 12,
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
  },
  logoutButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    paddingVertical: 16,
    paddingHorizontal: 16,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: colors.danger,
    marginBottom: 24,
    marginHorizontal: 0,
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.danger,
    paddingHorizontal: 4,
  },
  footer: {
    alignItems: 'center',
    paddingBottom: 24,
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
    marginBottom: 4,
  },
  footerSubtext: {
    fontSize: 11,
    color: colors.muted,
  },
});
