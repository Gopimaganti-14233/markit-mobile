import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { TrendingUp, Users, Calendar } from 'lucide-react-native';
import useStore from '../../store';
import DatabaseService from '../../services/database';
import { colors, shadow } from '../../styles/theme';

export default function AnalyticsScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [analytics, setAnalytics] = useState(null);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      // Try to load from cache
      const cachedData = await DatabaseService.getAnalyticsCache('dashboard_stats');
      
      if (cachedData) {
        setAnalytics(cachedData);
      }

    } catch (error) {
      console.error('Error loading analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadAnalytics();
    setRefreshing(false);
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#222831" />
        <Text style={styles.loadingText}>Loading analytics...</Text>
      </View>
    );
  }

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
          <Text style={styles.title}>Analytics</Text>
        </View>

        {analytics ? (
          <>
            {/* Today's Stats */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Today's Overview</Text>
              <View style={styles.statsGrid}>
                <View style={styles.statCard}>
                  <View style={styles.statIcon}>
                    <Users size={20} color={colors.primary} />
                  </View>
                  <Text style={styles.statValue}>
                    {analytics.todayAttendance?.total || 0}
                  </Text>
                  <Text style={styles.statLabel}>Total Students</Text>
                </View>

                <View style={[styles.statCard, styles.statCardSuccess]}>
                  <View style={styles.statIcon}>
                    <TrendingUp size={20} color={colors.success} />
                  </View>
                  <Text style={[styles.statValue, styles.statValueSuccess]}>
                    {analytics.todayAttendance?.present || 0}
                  </Text>
                  <Text style={styles.statLabel}>Present</Text>
                </View>
              </View>

              <View style={styles.percentageCard}>
                <Text style={styles.percentageValue}>
                  {analytics.todayAttendance?.percentage || 0}%
                </Text>
                <Text style={styles.percentageLabel}>Attendance Rate Today</Text>
              </View>
            </View>

            {/* Weekly Stats */}
            {analytics.weekAttendance && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>This Week</Text>
                <View style={styles.card}>
                  <View style={styles.weekRow}>
                    <View style={styles.weekItem}>
                      <Text style={styles.weekValue}>
                        {analytics.weekAttendance.total || 0}
                      </Text>
                      <Text style={styles.weekLabel}>Total</Text>
                    </View>
                    <View style={styles.weekItem}>
                      <Text style={styles.weekValue}>
                        {analytics.weekAttendance.present || 0}
                      </Text>
                      <Text style={styles.weekLabel}>Present</Text>
                    </View>
                    <View style={styles.weekItem}>
                      <Text style={styles.weekValue}>
                        {analytics.weekAttendance.percentage || 0}%
                      </Text>
                      <Text style={styles.weekLabel}>Rate</Text>
                    </View>
                  </View>
                </View>
              </View>
            )}

            {/* Recent Sessions */}
            {analytics.recentSessions && analytics.recentSessions.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Recent Sessions</Text>
                {analytics.recentSessions.slice(0, 5).map((session, index) => (
                  <View key={session.sessionId || index} style={styles.sessionCard}>
                    <View style={styles.sessionInfo}>
                      <Text style={styles.sessionDate}>
                        {new Date(session.date).toLocaleDateString()}
                      </Text>
                      <Text style={styles.sessionType}>
                        {session.sessionType}
                      </Text>
                    </View>
                    <View style={styles.sessionStats}>
                      <Text style={styles.sessionStat}>
                        Present: {session.totalPresent || 0}
                      </Text>
                      <Text style={styles.sessionStat}>
                        Absent: {session.totalAbsent || 0}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        ) : (
          <View style={styles.emptyState}>
            <Calendar size={48} color={colors.muted} />
            <Text style={styles.emptyStateTitle}>No Analytics Available</Text>
            <Text style={styles.emptyStateText}>
              Analytics data will appear here after marking attendance
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: colors.muted,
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
    alignItems: 'center',
    marginBottom: 24,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: colors.text,
  },
  cachedBadge: {
    backgroundColor: colors.warning,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
  },
  cachedBadgeText: {
    color: '#fff',
    fontSize: 12,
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
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    ...shadow,
  },
  statCardSuccess: {
    backgroundColor: colors.primarySoft,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.infoSoft,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  statValueSuccess: {
    color: colors.success,
  },
  statLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  percentageCard: {
    backgroundColor: colors.primary,
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
  },
  percentageValue: {
    fontSize: 48,
    fontWeight: '700',
    color: '#fff',
  },
  percentageLabel: {
    fontSize: 14,
    color: '#fff',
    marginTop: 8,
    opacity: 0.9,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 20,
    ...shadow,
  },
  weekRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  weekItem: {
    alignItems: 'center',
  },
  weekValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  weekLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  sessionCard: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    ...shadow,
  },
  sessionInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  sessionDate: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  sessionType: {
    fontSize: 12,
    color: colors.muted,
    textTransform: 'capitalize',
  },
  sessionStats: {
    flexDirection: 'row',
    gap: 16,
  },
  sessionStat: {
    fontSize: 12,
    color: colors.muted,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  emptyStateTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginTop: 16,
  },
  emptyStateText: {
    fontSize: 14,
    color: colors.muted,
    marginTop: 8,
    textAlign: 'center',
  },
});
