import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  RefreshControl,
  Dimensions,
} from 'react-native';
import { TrendingUp, Users, Calendar } from 'lucide-react-native';
import Svg, { Circle, G, Line, Path } from 'react-native-svg';
import useStore from '../../store';
import DatabaseService from '../../services/database';
import ApiService from '../../services/api';
import { colors, shadow } from '../../styles/theme';

const CHART_HEIGHT = 140;

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

const AttendanceRing = ({ label, percentage, color }) => {
  const size = 86;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress = clamp(percentage || 0, 0, 100);
  const offset = circumference - (progress / 100) * circumference;

  return (
    <View style={styles.ringCard}>
      <View style={styles.ringGraphic}>
        <Svg width={size} height={size}>
          <G rotation="-90" origin={`${size / 2}, ${size / 2}`}>
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={colors.border}
              strokeWidth={strokeWidth}
              fill="none"
            />
            <Circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              stroke={color}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              fill="none"
              strokeDasharray={`${circumference} ${circumference}`}
              strokeDashoffset={offset}
            />
          </G>
        </Svg>
        <Text style={styles.ringValue}>{progress}%</Text>
      </View>
      <Text style={styles.ringLabel}>{label}</Text>
    </View>
  );
};

const WeeklyTrendChart = ({ data, chartWidth }) => {
  const points = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    const maxValue = Math.max(...data.map((item) => item.percentage || 0), 1);
    return data.map((item, index) => {
      const x = (chartWidth / (data.length - 1 || 1)) * index;
      const y = CHART_HEIGHT - (item.percentage / maxValue) * (CHART_HEIGHT - 12) - 6;
      return { x, y, label: item.day, value: item.percentage || 0 };
    });
  }, [chartWidth, data]);

  if (!points.length) {
    return <Text style={styles.emptyText}>No weekly data yet.</Text>;
  }

  const path = points
    .map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`)
    .join(' ');

  return (
    <View>
      <Svg width="100%" height={CHART_HEIGHT} viewBox={`0 0 ${chartWidth} ${CHART_HEIGHT}`}>
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = CHART_HEIGHT - (tick / 100) * (CHART_HEIGHT - 12) - 6;
          return (
            <Line
              key={tick}
              x1={0}
              y1={y}
              x2={chartWidth}
              y2={y}
              stroke={colors.border}
              strokeWidth={1}
              opacity={0.4}
            />
          );
        })}
        <Path d={path} stroke={colors.primary} strokeWidth={3} fill="none" />
        {points.map((point, index) => (
          <Circle
            key={`${point.x}-${index}`}
            cx={point.x}
            cy={point.y}
            r={4}
            fill={colors.primaryDark}
          />
        ))}
      </Svg>
      <View style={styles.axisRow}>
        {points.map((point) => (
          <Text
            key={point.label}
            style={[styles.axisLabel, { width: chartWidth / points.length }]}
          >
            {point.label}
          </Text>
        ))}
      </View>
    </View>
  );
};

export default function AnalyticsScreen() {
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [analytics, setAnalytics] = useState(null);
  const chartWidth = useMemo(() => {
    const screenWidth = Dimensions.get('window').width;
    return Math.max(240, screenWidth - 64);
  }, []);

  useEffect(() => {
    loadAnalytics();
  }, []);

  const loadAnalytics = async () => {
    try {
      setLoading(true);

      // Try to load from API
      const data = await ApiService.getTeacherStats();
      
      if (data) {
        setAnalytics(data);
        // Cache the data
        await DatabaseService.saveAnalyticsCache('dashboard_stats', data);
      } else {
        // Fallback to cache if API fails
        const cachedData = await DatabaseService.getAnalyticsCache('dashboard_stats');
        if (cachedData) {
          setAnalytics(cachedData);
        }
      }

    } catch (error) {
      console.error('Error loading analytics:', error);
      // Try to load from cache on error
      try {
        const cachedData = await DatabaseService.getAnalyticsCache('dashboard_stats');
        if (cachedData) {
          setAnalytics(cachedData);
        }
      } catch (cacheError) {
        console.error('Cache error:', cacheError);
      }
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
            {/* Summary Cards */}
            <View style={styles.summaryGrid}>
              <View style={styles.summaryCard}>
                <Users size={20} color={colors.primary} />
                <Text style={styles.summaryValue}>{analytics.totalStudents || 0}</Text>
                <Text style={styles.summaryLabel}>Total Students</Text>
              </View>
              <View style={styles.summaryCard}>
                <TrendingUp size={20} color={colors.success} />
                <Text style={styles.summaryValue}>{analytics.assignedClasses?.length || 0}</Text>
                <Text style={styles.summaryLabel}>Classes</Text>
              </View>
            </View>

            {/* Attendance Rings */}
            {analytics.todayAttendance && analytics.weekAttendance && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Attendance Overview</Text>
                <View style={styles.ringsRow}>
                  <AttendanceRing
                    label="Today"
                    percentage={analytics.todayAttendance.percentage || 0}
                    color={colors.primary}
                  />
                  <AttendanceRing
                    label="This Week"
                    percentage={analytics.weekAttendance.percentage || 0}
                    color={colors.success}
                  />
                </View>
              </View>
            )}

            {/* Weekly Trend Chart */}
            {analytics.weeklyTrend && analytics.weeklyTrend.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Weekly Attendance Trend</Text>
                <View style={styles.chartCard}>
                  <WeeklyTrendChart data={analytics.weeklyTrend} chartWidth={chartWidth} />
                </View>
              </View>
            )}

            {/* Today's Stats */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Today's Summary</Text>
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
            </View>

            {/* Assigned Classes */}
            {analytics.assignedClasses && analytics.assignedClasses.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Your Classes</Text>
                {analytics.assignedClasses.map((cls) => (
                  <View key={cls.classId} style={styles.classCard}>
                    <Text style={styles.className}>
                      {cls.name} {cls.section ? `- ${cls.section}` : ''}
                    </Text>
                    <Text style={styles.classStudents}>
                      {cls.totalStudents || 0} students
                    </Text>
                  </View>
                ))}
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  summaryCard: {
    flex: 1,
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    ...shadow,
  },
  summaryValue: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginTop: 8,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  ringsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    ...shadow,
  },
  ringCard: {
    alignItems: 'center',
  },
  ringGraphic: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    position: 'absolute',
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  ringLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 8,
  },
  chartCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    ...shadow,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  axisLabel: {
    fontSize: 11,
    color: colors.muted,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 13,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: 20,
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
  classCard: {
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: 12,
    marginBottom: 8,
    ...shadow,
  },
  className: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  classStudents: {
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
