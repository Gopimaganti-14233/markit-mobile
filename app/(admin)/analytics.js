import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl } from 'react-native';
import { TrendingUp, Users, Calendar } from 'lucide-react-native';
import NetworkBanner from '../../components/NetworkBanner';
import ApiService from '../../services/api';
import { colors, shadow } from '../../styles/theme';

export default function AdminAnalytics() {
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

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
      <NetworkBanner />
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <Text style={styles.title}>School Analytics</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Today</Text>
          <View style={styles.row}>
            <Users size={18} color={colors.primary} />
            <Text style={styles.value}>{stats?.todayAttendance?.total || 0}</Text>
            <Text style={styles.label}>Total</Text>
          </View>
          <View style={styles.row}>
            <TrendingUp size={18} color={colors.success} />
            <Text style={styles.value}>{stats?.todayAttendance?.present || 0}</Text>
            <Text style={styles.label}>Present</Text>
          </View>
          <View style={styles.row}>
            <Calendar size={18} color={colors.warning} />
            <Text style={styles.value}>{stats?.todayAttendance?.percentage || 0}%</Text>
            <Text style={styles.label}>Rate</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>This Week</Text>
          <View style={styles.row}>
            <Text style={styles.value}>{stats?.weekAttendance?.total || 0}</Text>
            <Text style={styles.label}>Total</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.value}>{stats?.weekAttendance?.present || 0}</Text>
            <Text style={styles.label}>Present</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.value}>{stats?.weekAttendance?.percentage || 0}%</Text>
            <Text style={styles.label}>Rate</Text>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    ...shadow,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  value: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  label: {
    fontSize: 12,
    color: colors.muted,
  },
});
