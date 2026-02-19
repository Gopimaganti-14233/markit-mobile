import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft, User, School, Mail, Phone, BookOpen, ClipboardList } from 'lucide-react-native';
import DatabaseService from '../../../services/database';
import { colors, shadow } from '../../../styles/theme';

export default function StudentDetailScreen() {
  const { studentId } = useLocalSearchParams();
  const router = useRouter();
  const [student, setStudent] = useState(null);
  const [loading, setLoading] = useState(true);
  const [classMap, setClassMap] = useState({});

  const loadStudent = async () => {
    try {
      setLoading(true);
      const [data, classes] = await Promise.all([
        DatabaseService.getStudentById(studentId),
        DatabaseService.getClasses(),
      ]);
      setStudent(data);
      const nextClassMap = {};
      (classes || []).forEach((cls) => {
        nextClassMap[cls.classId] = `${cls.name}${cls.section ? `-${cls.section}` : ''}`;
      });
      setClassMap(nextClassMap);
    } catch (error) {
      console.error('Student details error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (studentId) {
      loadStudent();
    }
  }, [studentId]);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#222831" />
        <Text style={styles.loadingText}>Loading student...</Text>
      </View>
    );
  }

  if (!student) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.loadingText}>Student not found.</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.topBar}>
          <Text style={styles.pageTitle}>Student Details</Text>
          <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
            <ArrowLeft size={18} color={colors.primaryDark} />
            <Text style={styles.backButtonText}>Back</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.headerCard}>
          <View style={styles.avatar}>
            <User size={28} color="#fff" />
          </View>
          <View>
            <Text style={styles.name}>{student.name}</Text>
            <Text style={styles.subTitle}>{student.rollNumber || 'Roll N/A'}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Personal Details</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <Mail size={16} color={colors.muted} />
              <Text style={styles.rowLabel}>Email</Text>
              <Text style={styles.rowValue}>{student.email || 'N/A'}</Text>
            </View>
            <View style={styles.row}>
              <Phone size={16} color={colors.muted} />
              <Text style={styles.rowLabel}>Phone</Text>
              <Text style={styles.rowValue}>{student.phone || 'N/A'}</Text>
            </View>
            <View style={styles.row}>
              <ClipboardList size={16} color={colors.muted} />
              <Text style={styles.rowLabel}>UID</Text>
              <Text style={styles.rowValue}>{student.uid || 'N/A'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Academic Details</Text>
          <View style={styles.card}>
            <View style={styles.row}>
              <School size={16} color={colors.muted} />
              <Text style={styles.rowLabel}>Class</Text>
              <Text style={styles.rowValue}>
                {classMap[student.classId] || student.classId || 'N/A'}
              </Text>
            </View>
            <View style={styles.row}>
              <BookOpen size={16} color={colors.muted} />
              <Text style={styles.rowLabel}>Section</Text>
              <Text style={styles.rowValue}>{student.section || 'N/A'}</Text>
            </View>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Student QR Code</Text>
          <View style={styles.cardCenter}>
            {student.qrCode ? (
              <Image
                source={{ uri: student.qrCode }}
                style={styles.qrImage}
                resizeMode="contain"
              />
            ) : (
              <Text style={styles.emptyText}>QR data not available.</Text>
            )}
          </View>
        </View>

        {student.attendanceStats && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Attendance (Last 30 Days)</Text>
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Total</Text>
                <Text style={styles.rowValue}>{student.attendanceStats.total || 0}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Present</Text>
                <Text style={styles.rowValue}>{student.attendanceStats.present || 0}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Absent</Text>
                <Text style={styles.rowValue}>{student.attendanceStats.absent || 0}</Text>
              </View>
              <View style={styles.row}>
                <Text style={styles.rowLabel}>Percentage</Text>
                <Text style={styles.rowValue}>{student.attendanceStats.percentage || 0}%</Text>
              </View>
            </View>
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
  content: {
    padding: 16,
    paddingBottom: 32,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  pageTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.text,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: colors.primarySoft,
    borderRadius: 10,
  },
  backButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.bg,
  },
  loadingText: {
    marginTop: 12,
    color: colors.muted,
  },
  headerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primaryDark,
    borderRadius: 16,
    padding: 16,
    gap: 12,
    marginBottom: 20,
  },
  avatar: {
    backgroundColor: colors.primary,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontSize: 20,
    color: '#fff',
    paddingRight: 8,
  },
  subTitle: {
    color: colors.border,
    marginTop: 4,
    paddingRight: 8,
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    backgroundColor: colors.surface,
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    ...shadow,
    marginBottom: 12,
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 16,
    gap: 10,
    borderRadius: 12,
    ...shadow,
  },
  cardCenter: {
    backgroundColor: colors.surface,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    ...shadow,
  },
  qrImage: {
    width: 180,
    height: 180,
  },
  emptyText: {
    fontSize: 12,
    color: colors.muted,
  },
  row: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  rowLabel: {
    minWidth: 80,
    fontSize: 12,
    color: colors.muted,
    paddingRight: 4,
  },
  rowValue: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    paddingRight: 4,
  },
});
