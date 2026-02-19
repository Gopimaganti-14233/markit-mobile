import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Calendar, Users, TrendingUp, Clock, Bell } from 'lucide-react-native';
import { colors, shadow } from '../../styles/theme';
import useStore from '../../store';
import DatabaseService from '../../services/database';

const MARKIT_LOGO = require('../../assets/logos/markit.png');

export default function HomeScreen() {
  const router = useRouter();
  const { user, school, activeSession, lastSyncTime } = useStore();
  const [refreshing, setRefreshing] = React.useState(false);
  const [overview, setOverview] = React.useState({
    classes: 0,
    students: 0,
    attendance: null,
  });

  const loadOverview = React.useCallback(async () => {
    const [classCount, studentCount, dashboardStats] = await Promise.all([
      DatabaseService.getClassesCount(user?.schoolId || null),
      DatabaseService.getStudentsCount(),
      DatabaseService.getAnalyticsCache('dashboard_stats'),
    ]);

    setOverview({
      classes: classCount,
      students: studentCount,
      attendance: dashboardStats?.todayAttendance?.percentage ?? null,
    });
  }, [user?.schoolId]);

  React.useEffect(() => {
    loadOverview();
  }, [loadOverview, lastSyncTime]);

  const onRefresh = React.useCallback(async () => {
    setRefreshing(true);
    await loadOverview();
    setRefreshing(false);
  }, [loadOverview]);

  const attendanceValue =
    overview.attendance === null || overview.attendance === undefined
      ? '-'
      : `${overview.attendance}%`;

  const quickActions = [
    {
      id: 'mark-attendance',
      title: 'Mark Attendance',
      icon: Calendar,
      color: colors.primary,
      onPress: () => router.push('/(tabs)/attendance'),
    },
    {
      id: 'view-analytics',
      title: 'View Analytics',
      icon: TrendingUp,
      color: colors.success,
      onPress: () => router.push('/(tabs)/analytics'),
    },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.userName}>{user?.name || 'Teacher'}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => router.push('/notifications')}
            >
              <Bell size={18} color={colors.primaryDark} />
            </TouchableOpacity>
            <View style={styles.logoSmall}>
              <Image
                source={MARKIT_LOGO}
                style={styles.logoSmallImage}
                resizeMode="contain"
              />
            </View>
          </View>
        </View>

        {school && (
          <View style={styles.schoolBadge}>
            <Text style={styles.schoolName}>{school.name}</Text>
          </View>
        )}

        {/* Active Session Alert */}
        {activeSession && (
          <View style={styles.activeSessionAlert}>
            <View style={styles.alertIcon}>
              <Clock size={20} color="#fff" />
            </View>
            <View style={styles.alertContent}>
              <Text style={styles.alertTitle}>Session in Progress</Text>
              <Text style={styles.alertText}>
                You have an active {activeSession.sessionType} session
              </Text>
            </View>
            <TouchableOpacity
              style={styles.alertButton}
              onPress={() => router.push('/(tabs)/attendance')}
            >
              <Text style={styles.alertButtonText}>Continue</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <View style={styles.quickActionsGrid}>
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <TouchableOpacity
                  key={action.id}
                  style={styles.quickActionCard}
                  onPress={action.onPress}
                  activeOpacity={0.7}
                >
                  <View
                    style={[
                      styles.quickActionIcon,
                      { backgroundColor: action.color + '20' },
                    ]}
                  >
                    <Icon size={24} color={action.color} />
                  </View>
                  <Text style={styles.quickActionTitle}>{action.title}</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        {/* Today's Overview */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Today's Overview</Text>
          <View style={styles.card}>
            <View style={styles.overviewRow}>
              <View style={styles.overviewItem}>
                <Text style={styles.overviewValue}>{overview.classes}</Text>
                <Text style={styles.overviewLabel}>Classes</Text>
              </View>
              <View style={styles.overviewDivider} />
              <View style={styles.overviewItem}>
                <Text style={styles.overviewValue}>{overview.students}</Text>
                <Text style={styles.overviewLabel}>Students</Text>
              </View>
              <View style={styles.overviewDivider} />
              <View style={styles.overviewItem}>
                <Text style={styles.overviewValue}>{attendanceValue}</Text>
                <Text style={styles.overviewLabel}>Attendance</Text>
              </View>
            </View>
          </View>
        </View>

        {/* Info Cards */}
        <View style={styles.section}>
          <View style={styles.infoCard}>
            <View style={styles.infoIcon}>
              <Users size={20} color={colors.primary} />
            </View>
            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Offline-First</Text>
              <Text style={styles.infoText}>
                Mark attendance even without internet. Data syncs automatically
                every 24 hours.
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingRight: 0,
  },
  headerLeft: {
    flex: 1,
    paddingRight: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  notificationButton: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoSmall: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
    overflow: 'hidden',
  },
  logoSmallImage: {
    width: '85%',
    height: '85%',    transform: [{ scale: 1.08 }],  },
  greeting: {
    fontSize: 14,
    color: colors.muted,
    paddingBottom: 2,
  },
  userName: {
    fontSize: 22,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
    paddingBottom: 2,
  },
  schoolBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    marginBottom: 16,
  },
  schoolName: {
    color: colors.primaryDark,
    fontSize: 12,
    fontWeight: '600',
  },
  activeSessionAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    padding: 16,
    borderRadius: 12,
    marginBottom: 24,
    gap: 12,
  },
  alertIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  alertContent: {
    flex: 1,
  },
  alertTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 2,
  },
  alertText: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.9,
  },
  alertButton: {
    backgroundColor: colors.surface,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  alertButtonText: {
    color: colors.primaryDark,
    fontSize: 14,
    fontWeight: '600',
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
  quickActionsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 0,
  },
  quickActionCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 22,
    borderRadius: 12,
    alignItems: 'center',
    ...shadow,
  },
  quickActionIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  quickActionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
    paddingHorizontal: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    marginHorizontal: 0,
    ...shadow,
  },
  overviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  overviewItem: {
    flex: 1,
    alignItems: 'center',
  },
  overviewValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    paddingHorizontal: 4,
  },
  overviewLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  overviewDivider: {
    width: 1,
    height: 40,
    backgroundColor: colors.border,
  },
  infoCard: {
    flexDirection: 'row',
    backgroundColor: colors.primarySoft,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  infoIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.primaryDark,
    marginBottom: 6,
    paddingHorizontal: 4,
  },
  infoText: {
    fontSize: 12,
    color: colors.primaryDark,
    lineHeight: 18,
  },
});
