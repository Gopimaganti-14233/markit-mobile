import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Search } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import DatabaseService from '../../../services/database';
import useStore from '../../../store';
import { colors, shadow } from '../../../styles/theme';

export default function StudentsScreen() {
  const router = useRouter();
  const { user } = useStore();
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadStudents = async () => {
    try {
      setLoading(true);
      const [studentsData, classesData] = await Promise.all([
        DatabaseService.getStudents(),
        DatabaseService.getClasses(user?.schoolId || null),
      ]);

      const assignedClassIds = new Set(user?.assignedClasses || []);
      const filtered = assignedClassIds.size > 0
        ? studentsData.filter((student) => assignedClassIds.has(student.classId))
        : studentsData;

      setStudents(filtered);
      setClasses(classesData || []);
    } catch (error) {
      console.error('Load students error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadStudents();
    setRefreshing(false);
  };

  const classMap = useMemo(() => {
    const nextMap = {};
    (classes || []).forEach((cls) => {
      nextMap[cls.classId] = `${cls.name}${cls.section ? `-${cls.section}` : ''}`;
    });
    return nextMap;
  }, [classes]);

  const filteredStudents = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return students;

    return students.filter((student) => {
      return (
        student.name?.toLowerCase().includes(query) ||
        student.rollNumber?.toLowerCase().includes(query) ||
        student.uid?.toLowerCase().includes(query)
      );
    });
  }, [students, search]);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <Text style={styles.title}>Students</Text>

        <View style={styles.searchRow}>
          <View style={styles.searchInputWrapper}>
            <Search size={16} color={colors.muted} />
            <TextInput
              style={styles.searchInput}
              placeholder="Search name, roll, UID"
              value={search}
              onChangeText={setSearch}
            />
          </View>
        </View>

        <Text style={styles.countText}>Total: {filteredStudents.length}</Text>
        {loading && <ActivityIndicator size="small" color={colors.muted} />}

        {filteredStudents.map((student) => (
          <TouchableOpacity
            key={student.studentId}
            style={styles.studentCard}
            onPress={() => router.push(`/(tabs)/students/${student.studentId}`)}
            activeOpacity={0.7}
          >
            <View>
              <Text style={styles.studentName}>{student.name}</Text>
              <Text style={styles.studentMeta}>Roll: {student.rollNumber || 'N/A'}</Text>
              <Text style={styles.studentMeta}>
                Class: {classMap[student.classId] || student.classId || 'N/A'}
              </Text>
            </View>
            <Text style={styles.studentUid}>{student.uid}</Text>
          </TouchableOpacity>
        ))}

        {!loading && filteredStudents.length === 0 && (
          <Text style={styles.emptyText}>No students found.</Text>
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
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  searchInputWrapper: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
  },
  countText: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 8,
  },
  studentCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    ...shadow,
  },
  studentName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  studentMeta: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  studentUid: {
    fontSize: 10,
    color: colors.muted,
  },
  emptyText: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 12,
  },
});
