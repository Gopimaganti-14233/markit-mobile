import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { UserPlus, UserX, CheckCircle } from 'lucide-react-native';
import ApiService from '../../services/api';
import { colors, shadow } from '../../styles/theme';

const emptyForm = {
  name: '',
  email: '',
  password: '',
  phone: '',
};

export default function TeachersScreen() {
  const [teachers, setTeachers] = useState([]);
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [activeTeacherId, setActiveTeacherId] = useState(null);
  const [selectedClasses, setSelectedClasses] = useState([]);
  const [selectedSubjects, setSelectedSubjects] = useState([]);

  const getClassId = (cls) => cls?.classId || cls?._id || cls?.id;
  const getSubjectId = (subject) => subject?.subjectId || subject?._id || subject?.id;

  const normalizeIdList = (items, keyResolver) =>
    (items || [])
      .map((item) => (typeof item === 'string' ? item : keyResolver(item)))
      .filter(Boolean);

  const loadData = async () => {
    try {
      setLoading(true);
      const [teacherData, classData, subjectData] = await Promise.all([
        ApiService.getTeachers(),
        ApiService.getAllClasses(),
        ApiService.getSubjects(),
      ]);
      setTeachers(teacherData || []);
      setClasses(classData || []);
      setSubjects(subjectData || []);
    } catch (error) {
      console.error('Load teachers error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateTeacher = async () => {
    if (!form.name || !form.email || !form.password) {
      Alert.alert('Missing info', 'Name, email, and password are required.');
      return;
    }

    try {
      setSaving(true);
      await ApiService.createTeacher({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        phone: form.phone.trim(),
      });
      setForm(emptyForm);
      await loadData();
    } catch (error) {
      Alert.alert('Create failed', error.message || 'Unable to create teacher');
    } finally {
      setSaving(false);
    }
  };

  const handleDeactivate = async (teacher) => {
    Alert.alert(
      teacher.isActive ? 'Deactivate Teacher' : 'Activate Teacher',
      `Are you sure you want to ${teacher.isActive ? 'deactivate' : 'activate'} ${teacher.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: teacher.isActive ? 'Deactivate' : 'Activate',
          style: teacher.isActive ? 'destructive' : 'default',
          onPress: async () => {
            if (teacher.isActive) {
              await ApiService.deactivateTeacher(teacher.userId);
            } else {
              await ApiService.updateTeacher(teacher.userId, { isActive: true });
            }
            await loadData();
          },
        },
      ]
    );
  };

  const openAssignments = (teacher) => {
    setActiveTeacherId(teacher.userId);
    setSelectedClasses(normalizeIdList(teacher.assignedClasses, getClassId));
    setSelectedSubjects(normalizeIdList(teacher.assignedSubjects, getSubjectId));
  };

  const toggleItem = (list, value) => {
    if (list.includes(value)) {
      return list.filter((item) => item !== value);
    }
    return [...list, value];
  };

  const saveAssignments = async () => {
    const teacher = teachers.find((t) => t.userId === activeTeacherId);
    if (!teacher) return;

    try {
      setSaving(true);
      await ApiService.updateTeacher(teacher.userId, {
        assignedClasses: selectedClasses,
        assignedSubjects: selectedSubjects,
      });
      setActiveTeacherId(null);
      await loadData();
    } catch (error) {
      Alert.alert('Update failed', error.message || 'Unable to update assignments');
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Teachers</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add Teacher</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Full name"
              value={form.name}
              onChangeText={(value) => setForm({ ...form, name: value })}
            />
            <TextInput
              style={styles.input}
              placeholder="Email"
              value={form.email}
              onChangeText={(value) => setForm({ ...form, email: value })}
              autoCapitalize="none"
            />
          </View>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Password"
              value={form.password}
              onChangeText={(value) => setForm({ ...form, password: value })}
              secureTextEntry
            />
            <TextInput
              style={styles.input}
              placeholder="Phone"
              value={form.phone}
              onChangeText={(value) => setForm({ ...form, phone: value })}
              keyboardType="phone-pad"
            />
          </View>
          <TouchableOpacity style={styles.primaryButton} onPress={handleCreateTeacher} disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <UserPlus size={16} color="#fff" />
                <Text style={styles.primaryButtonText}>Create Teacher</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Teacher List</Text>
          {loading && <ActivityIndicator size="small" color={colors.muted} />}
        </View>

        {teachers.map((teacher) => (
          <View key={teacher.userId} style={styles.teacherCard}>
            <View style={styles.teacherHeader}>
              <View>
                <Text style={styles.teacherName}>{teacher.name}</Text>
                <Text style={styles.teacherEmail}>{teacher.email}</Text>
              </View>
              <View style={styles.statusRow}>
                {teacher.isActive ? (
                  <View style={styles.statusActive}>
                    <CheckCircle size={14} color="#10b981" />
                    <Text style={styles.statusText}>Active</Text>
                  </View>
                ) : (
                  <View style={styles.statusInactive}>
                    <UserX size={14} color="#ef4444" />
                    <Text style={styles.statusText}>Inactive</Text>
                  </View>
                )}
              </View>
            </View>

            <View style={styles.teacherMeta}>
              <Text style={styles.metaLabel}>Classes:</Text>
              <Text style={styles.metaValue}>{teacher.assignedClasses?.length || 0}</Text>
              <Text style={styles.metaLabel}>Subjects:</Text>
              <Text style={styles.metaValue}>{teacher.assignedSubjects?.length || 0}</Text>
            </View>

            <View style={styles.assignmentSummary}>
              <Text style={styles.summaryLabel}>Assigned classes</Text>
              <Text style={styles.summaryValue}>
                {normalizeIdList(teacher.assignedClasses, getClassId)
                  .map((classId) => {
                    const cls = classes.find((item) => getClassId(item) === classId);
                    return cls ? `${cls.name}${cls.section ? `-${cls.section}` : ''}` : classId;
                  })
                  .join(', ') || 'None'}
              </Text>
            </View>

            <View style={styles.assignmentSummary}>
              <Text style={styles.summaryLabel}>Assigned subjects</Text>
              <Text style={styles.summaryValue}>
                {normalizeIdList(teacher.assignedSubjects, getSubjectId)
                  .map((subjectId) => {
                    const subject = subjects.find((item) => getSubjectId(item) === subjectId);
                    return subject ? subject.name : subjectId;
                  })
                  .join(', ') || 'None'}
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => openAssignments(teacher)}>
                <Text style={styles.secondaryButtonText}>Assign</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryButton, teacher.isActive ? styles.dangerButton : styles.successButton]}
                onPress={() => handleDeactivate(teacher)}
              >
                <Text style={styles.secondaryButtonText}>
                  {teacher.isActive ? 'Deactivate' : 'Activate'}
                </Text>
              </TouchableOpacity>
            </View>

            {activeTeacherId === teacher.userId && (
              <View style={styles.assignments}>
                <Text style={styles.assignTitle}>Assign Classes</Text>
                <View style={styles.chipRow}>
                  {classes.map((cls) => (
                    <TouchableOpacity
                      key={getClassId(cls)}
                      style={[
                        styles.chip,
                        selectedClasses.includes(getClassId(cls)) && styles.chipSelected,
                      ]}
                      onPress={() => setSelectedClasses(toggleItem(selectedClasses, getClassId(cls)))}
                    >
                      <Text
                        style={
                          selectedClasses.includes(getClassId(cls))
                            ? styles.chipTextSelected
                            : styles.chipText
                        }
                      >
                        {cls.name}{cls.section ? `-${cls.section}` : ''}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={styles.assignTitle}>Assign Subjects</Text>
                <View style={styles.chipRow}>
                  {subjects.map((subject) => (
                    <TouchableOpacity
                      key={getSubjectId(subject)}
                      style={[
                        styles.chip,
                        selectedSubjects.includes(getSubjectId(subject)) && styles.chipSelected,
                      ]}
                      onPress={() => setSelectedSubjects(toggleItem(selectedSubjects, getSubjectId(subject)))}
                    >
                      <Text
                        style={
                          selectedSubjects.includes(getSubjectId(subject))
                            ? styles.chipTextSelected
                            : styles.chipText
                        }
                      >
                        {subject.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <View style={styles.actionsRow}>
                  <TouchableOpacity style={styles.secondaryButton} onPress={() => setActiveTeacherId(null)}>
                    <Text style={styles.secondaryButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.primaryButton} onPress={saveAssignments} disabled={saving}>
                    <Text style={styles.primaryButtonText}>Save Assignments</Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </View>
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
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    ...shadow,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  inputRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  input: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '700',
    paddingHorizontal: 4,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  teacherCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  teacherHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  teacherName: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  teacherEmail: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  statusRow: {
    alignItems: 'flex-end',
  },
  statusActive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusInactive: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusText: {
    fontSize: 12,
    color: colors.muted,
  },
  teacherMeta: {
    flexDirection: 'row',
    color: colors.muted,
    marginTop: 12,
  },
  metaLabel: {
    color: colors.muted,
  },
  metaValue: {
    fontSize: 12,
    backgroundColor: colors.primarySoft,
    marginRight: 8,
  },
  assignmentSummary: {
    marginTop: 10,
  },
  summaryLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 2,
  },
  summaryValue: {
    fontSize: 12,
    color: colors.muted,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 12,
  },
  secondaryButton: {
    flex: 1,
    backgroundColor: colors.accentSoft,
    paddingVertical: 10,
    paddingHorizontal: 12,
    alignItems: 'center',
    borderRadius: 8,
  },
  secondaryButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
    paddingHorizontal: 4,
  },
  dangerButton: {
    backgroundColor: '#fee2e2',
  },
  successButton: {
    backgroundColor: '#dcfce7',
  },
  assignments: {
    marginTop: 16,
  },
  assignTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 8,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 999,
    backgroundColor: colors.primarySoft,
  },
  chipSelected: {
    backgroundColor: colors.primary,
  },
  chipText: {
    fontSize: 12,
    color: colors.primaryDark,
  },
  chipTextSelected: {
    fontSize: 12,
    color: '#fff',
  },
});
