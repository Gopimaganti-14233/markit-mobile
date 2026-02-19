import React, { useEffect, useMemo, useState } from 'react';
import { Dimensions, View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { TrendingUp, Users, School, AlertTriangle } from 'lucide-react-native';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import ApiService from '../../services/api';
import { colors, shadow } from '../../styles/theme';

const CHART_HEIGHT = 140;
const BAR_HEIGHT = 140;
const MAX_BARS = 6;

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

const ClassBarChart = ({ data, chartWidth }) => {
  const bars = useMemo(() => {
    if (!Array.isArray(data) || data.length === 0) return [];
    const sorted = [...data].sort((a, b) => (b.percentage || 0) - (a.percentage || 0));
    return sorted.slice(0, MAX_BARS);
  }, [data]);

  if (!bars.length) {
    return <Text style={styles.emptyText}>No class data yet.</Text>;
  }

  const maxValue = Math.max(...bars.map((item) => item.percentage || 0), 1);
  const barWidth = chartWidth / bars.length - 12;

  return (
    <View>
      <Svg width="100%" height={BAR_HEIGHT} viewBox={`0 0 ${chartWidth} ${BAR_HEIGHT}`}>
        {bars.map((item, index) => {
          const height = (item.percentage / maxValue) * (BAR_HEIGHT - 24);
          const x = index * (barWidth + 12) + 6;
          const y = BAR_HEIGHT - height - 12;
          return (
            <G key={item.classId || item.className || index}>
              <Rect
                x={x}
                y={y}
                width={barWidth}
                height={height}
                rx={8}
                fill={colors.primary}
              />
            </G>
          );
        })}
      </Svg>
      <View style={styles.axisRow}>
        {bars.map((item) => (
          <Text
            key={item.classId || item.className}
            style={[styles.axisLabel, { width: chartWidth / bars.length }]}
            numberOfLines={1}
          >
            {item.className || 'Class'}
          </Text>
        ))}
      </View>
    </View>
  );
};

export default function AdminAnalytics() {
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const chartWidth = useMemo(() => {
    const screenWidth = Dimensions.get('window').width;
    return Math.max(240, screenWidth - 64);
  }, []);

  const loadStats = async () => {
    try {
      const data = await ApiService.getAdminStats();
      setStats(data);
    } catch (error) {
      console.error('Admin analytics error:', error);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadStats();
    setRefreshing(false);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.title}>School Analytics</Text>

        <View style={styles.summaryGrid}>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <Users size={18} color={colors.primary} />
            </View>
            <Text style={styles.summaryValue}>{stats?.totalStudents || 0}</Text>
            <Text style={styles.summaryLabel}>Students</Text>
          </View>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <School size={18} color={colors.success} />
            </View>
            <Text style={styles.summaryValue}>{stats?.totalClasses || 0}</Text>
            <Text style={styles.summaryLabel}>Classes</Text>
          </View>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <TrendingUp size={18} color={colors.warning} />
            </View>
            <Text style={styles.summaryValue}>{stats?.totalTeachers || 0}</Text>
            <Text style={styles.summaryLabel}>Teachers</Text>
          </View>
          <View style={styles.summaryCard}>
            <View style={styles.summaryIcon}>
              <AlertTriangle size={18} color={colors.danger} />
            </View>
            <Text style={styles.summaryValue}>{stats?.studentsBelow75 || 0}</Text>
            <Text style={styles.summaryLabel}>Below 75%</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Attendance Snapshots</Text>
          <View style={styles.ringRow}>
            <AttendanceRing
              label="Today"
              percentage={stats?.todayAttendance?.percentage || 0}
              color={colors.primary}
            />
            <AttendanceRing
              label="This Week"
              percentage={stats?.weekAttendance?.percentage || 0}
              color={colors.success}
            />
            <AttendanceRing
              label="This Month"
              percentage={stats?.monthAttendance?.percentage || 0}
              color={colors.warning}
            />
          </View>
          <View style={styles.summaryRow}>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryTitle}>Present Today</Text>
              <Text style={styles.summaryNumber}>{stats?.todayAttendance?.present || 0}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryTitle}>Active Sessions</Text>
              <Text style={styles.summaryNumber}>{stats?.activeSessions || 0}</Text>
            </View>
            <View style={styles.summaryItem}>
              <Text style={styles.summaryTitle}>Pending Approvals</Text>
              <Text style={styles.summaryNumber}>{stats?.pendingApprovals || 0}</Text>
            </View>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <Text style={styles.cardTitle}>Weekly Attendance Trend</Text>
            <View style={styles.legendSpacer} />
            <View style={styles.legendDot} />
            <Text style={styles.legendText}>% Present</Text>
          </View>
          <WeeklyTrendChart data={stats?.weeklyTrend || []} chartWidth={chartWidth} />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Class-wise Attendance</Text>
          <ClassBarChart data={stats?.classWiseAttendance || []} chartWidth={chartWidth} />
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
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginBottom: 16,
  },
  summaryCard: {
    width: '47%',
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 16,
    ...shadow,
  },
  summaryIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  summaryValue: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  summaryLabel: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...shadow,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  ringRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 6,
    marginBottom: 12,
  },
  ringCard: {
    alignItems: 'center',
    width: '33.33%',
  },
  ringGraphic: {
    width: 86,
    height: 86,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    position: 'absolute',
    textAlign: 'center',
  },
  ringLabel: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 4,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 8,
  },
  summaryItem: {
    flex: 1,
    backgroundColor: colors.primarySoft,
    borderRadius: 12,
    padding: 12,
  },
  summaryTitle: {
    fontSize: 11,
    color: colors.muted,
  },
  summaryNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: colors.primary,
  },
  legendText: {
    fontSize: 12,
    color: colors.muted,
  },
  legendSpacer: {
    flex: 1,
  },
  axisRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  axisLabel: {
    fontSize: 10,
    color: colors.muted,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    paddingVertical: 16,
  },
});
