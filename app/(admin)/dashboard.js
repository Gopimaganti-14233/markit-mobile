import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, Image, TouchableOpacity } from 'react-native';
import { Users, GraduationCap, School, AlertCircle, Bell } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import { colors, shadow } from '../../styles/theme';
import ApiService from '../../services/api';
import useStore from '../../store';

const MARKIT_LOGO = require('../../assets/logos/markit.png');

export default function AdminDashboard() {
  const router = useRouter();
  const { user, school } = useStore();
  const [stats, setStats] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const loadStats = async () => {
    try {
      const data = await ApiService.getAdminStats();
      setStats(data);
    } catch (error) {
      console.error('Admin stats error:', error);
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
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.greeting}>Welcome back,</Text>
            <Text style={styles.name}>{user?.name || 'Principal'}</Text>
            <Text style={styles.role}>PRINCIPAL</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity
              style={styles.notificationButton}
              onPress={() => router.push('/(admin)/notifications')}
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

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <View style={styles.grid}>
            <View style={styles.card}>
              <Users size={20} color={colors.primary} />
              <Text style={styles.value}>{stats?.totalTeachers ?? '-'}</Text>
              <Text style={styles.label}>Teachers</Text>
            </View>
            <View style={styles.card}>
              <GraduationCap size={20} color={colors.success} />
              <Text style={styles.value}>{stats?.totalStudents ?? '-'}</Text>
              <Text style={styles.label}>Students</Text>
            </View>
            <View style={styles.card}>
              <School size={20} color={colors.warning} />
              <Text style={styles.value}>{stats?.totalClasses ?? '-'}</Text>
              <Text style={styles.label}>Classes</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Alerts</Text>
          <View style={styles.alertCard}>
            <AlertCircle size={18} color={colors.danger} />
            <Text style={styles.alertText}>
              Students below 75%: {stats?.studentsBelow75 ?? 0}
            </Text>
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
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  greeting: {
    fontSize: 14,
    color: colors.muted,
    paddingBottom: 2,
  },
  name: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
    marginTop: 4,
    paddingBottom: 2,
  },
  role: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primaryDark,
    marginTop: 4,
    paddingTop: 2,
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
    width: 60,
    height: 60,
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
  schoolBadge: {
    backgroundColor: colors.primaryDark,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 16,
    marginBottom: 16,
  },
  schoolName: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  grid: {
    flexDirection: 'row',
    gap: 12,
    marginHorizontal: 0,
  },
  card: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 18,
    alignItems: 'center',
    ...shadow,
  },
  value: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginTop: 10,
  },
  label: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 6,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.accentSoft,
    borderRadius: 12,
    padding: 14,
  },
  alertText: {
    color: colors.danger,
    fontWeight: '600',
    paddingHorizontal: 4,
  },
});
