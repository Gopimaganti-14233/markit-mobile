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
import { Plus } from 'lucide-react-native';
import ApiService from '../../services/api';
import { colors, shadow } from '../../styles/theme';

const emptyForm = {
  name: '',
  section: '',
  academicYear: '',
  teacherId: '',
};

export default function ClassesScreen() {
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingClassId, setEditingClassId] = useState(null);
  const [editingForm, setEditingForm] = useState(emptyForm);

  const loadData = async () => {
    try {
      setLoading(true);
      const [classData, teacherData] = await Promise.all([
        ApiService.getAllClasses(),
        ApiService.getTeachers(),
      ]);
      setClasses(classData || []);
      setTeachers(teacherData || []);
    } catch (error) {
      console.error('Load classes error:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateClass = async () => {
    if (!form.name || !form.academicYear) {
      Alert.alert('Missing info', 'Class name and academic year are required.');
      return;
    }

    try {
      setSaving(true);
      await ApiService.createClass({
        name: form.name.trim(),
        section: form.section.trim(),
        academicYear: form.academicYear.trim(),
        teacherId: form.teacherId || undefined,
      });
      setForm(emptyForm);
      await loadData();
    } catch (error) {
      Alert.alert('Create failed', error.message || 'Unable to create class');
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (classItem) => {
    setEditingClassId(classItem.classId);
    setEditingForm({
      name: classItem.name || '',
      section: classItem.section || '',
      academicYear: classItem.academicYear || '',
      teacherId: classItem.teacherId || '',
    });
  };

  const saveEdit = async (classId) => {
    try {
      setSaving(true);
      await ApiService.updateClass(classId, {
        name: editingForm.name.trim(),
        section: editingForm.section.trim(),
        academicYear: editingForm.academicYear.trim(),
        teacherId: editingForm.teacherId || null,
      });
      setEditingClassId(null);
      await loadData();
    } catch (error) {
      Alert.alert('Update failed', error.message || 'Unable to update class');
    } finally {
      setSaving(false);
    }
  };

  const deleteClass = (classItem) => {
    Alert.alert(
      'Delete class',
      `Delete ${classItem.name}${classItem.section ? `-${classItem.section}` : ''}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await ApiService.deleteClass(classItem.classId);
            await loadData();
          },
        },
      ]
    );
  };

  const findTeacherName = (teacherId) => {
    const teacher = teachers.find((t) => t.userId === teacherId);
    return teacher ? teacher.name : 'Unassigned';
  };

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title}>Classes</Text>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Add Class</Text>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Class name"
              value={form.name}
              onChangeText={(value) => setForm({ ...form, name: value })}
            />
            <TextInput
              style={styles.input}
              placeholder="Section"
              value={form.section}
              onChangeText={(value) => setForm({ ...form, section: value })}
            />
          </View>
          <View style={styles.inputRow}>
            <TextInput
              style={styles.input}
              placeholder="Academic year (2025-26)"
              value={form.academicYear}
              onChangeText={(value) => setForm({ ...form, academicYear: value })}
            />
            <TextInput
              style={styles.input}
              placeholder="Teacher ID (optional)"
              value={form.teacherId}
              onChangeText={(value) => setForm({ ...form, teacherId: value })}
            />
          </View>
          <TouchableOpacity style={styles.primaryButton} onPress={handleCreateClass} disabled={saving}>
            {saving ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Plus size={16} color="#fff" />
                <Text style={styles.primaryButtonText}>Create Class</Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Class List</Text>
          {loading && <ActivityIndicator size="small" color={colors.muted} />}
        </View>

        {classes.map((classItem) => (
          <View key={classItem.classId} style={styles.classCard}>
            <View style={styles.classHeader}>
              <View>
                <Text style={styles.className}>
                  {classItem.name}{classItem.section ? `-${classItem.section}` : ''}
                </Text>
                <Text style={styles.classMeta}>Year: {classItem.academicYear || 'N/A'}</Text>
                <Text style={styles.classMeta}>Teacher: {findTeacherName(classItem.teacherId)}</Text>
              </View>
              <TouchableOpacity style={styles.secondaryButton} onPress={() => startEdit(classItem)}>
                <Text style={styles.secondaryButtonText}>Edit</Text>
              </TouchableOpacity>
            </View>

            {editingClassId === classItem.classId && (
              <View style={styles.editSection}>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.input}
                    placeholder="Class name"
                    value={editingForm.name}
                    onChangeText={(value) => setEditingForm({ ...editingForm, name: value })}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Section"
                    value={editingForm.section}
                    onChangeText={(value) => setEditingForm({ ...editingForm, section: value })}
                  />
                </View>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.input}
                    placeholder="Academic year"
                    value={editingForm.academicYear}
                    onChangeText={(value) => setEditingForm({ ...editingForm, academicYear: value })}
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Teacher ID"
                    value={editingForm.teacherId}
                    onChangeText={(value) => setEditingForm({ ...editingForm, teacherId: value })}
                  />
                </View>
                <View style={styles.actionsRow}>
                  <TouchableOpacity style={styles.secondaryButton} onPress={() => setEditingClassId(null)}>
                    <Text style={styles.secondaryButtonText}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.primaryButton} onPress={() => saveEdit(classItem.classId)}>
                    <Text style={styles.primaryButtonText}>Save</Text>
                  </TouchableOpacity>
                  <TouchableOpacity style={[styles.secondaryButton, styles.dangerButton]} onPress={() => deleteClass(classItem)}>
                    <Text style={styles.secondaryButtonText}>Delete</Text>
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
    paddingVertical: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '700',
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
  classCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  classHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  className: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  classMeta: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  secondaryButton: {
    backgroundColor: colors.primarySoft,
    borderRadius: 8,
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'center',
  },
  secondaryButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.text,
  },
  editSection: {
    marginTop: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  dangerButton: {
    backgroundColor: colors.accentSoft,
  },
});
