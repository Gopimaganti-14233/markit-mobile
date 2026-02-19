import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Search } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import ApiService from '../../services/api';
import { colors, shadow } from '../../styles/theme';

export default function StudentsScreen() {
  const router = useRouter();
  const [students, setStudents] = useState([]);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [classMap, setClassMap] = useState({});

  const loadStudents = async (query = '') => {
    try {
      setLoading(true);
      const [data, classes] = await Promise.all([
        ApiService.getAllStudents(query ? { search: query } : {}),
        ApiService.getAllClasses(),
      ]);
      setStudents(data.students || []);
      setTotal(data.total || 0);
      const nextClassMap = {};
      (classes || []).forEach((cls) => {
        nextClassMap[cls.classId] = `${cls.name}${cls.section ? `-${cls.section}` : ''}`;
      });
      setClassMap(nextClassMap);
    } catch (error) {
      console.error('Load students error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStudents();
  }, []);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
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
          <TouchableOpacity style={styles.searchButton} onPress={() => loadStudents(search)}>
            <Text style={styles.searchButtonText}>Search</Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.countText}>Total: {total}</Text>
        {loading && <ActivityIndicator size="small" color={colors.muted} />}

        {students.map((student) => (
          <TouchableOpacity
            key={student.studentId}
            style={styles.studentCard}
            onPress={() => router.push(`/(admin)/students/${student.studentId}`)}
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
  searchButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingHorizontal: 14,
    justifyContent: 'center',
  },
  searchButtonText: {
    color: '#fff',
    fontWeight: '700',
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
});
