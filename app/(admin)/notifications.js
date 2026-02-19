import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
} from 'react-native';
import { Bell, Pencil, Trash2, Plus } from 'lucide-react-native';
import Toast from 'react-native-toast-message';
import ApiService from '../../services/api';
import { colors, shadow } from '../../styles/theme';

const emptyForm = {
  title: '',
  message: '',
  targetAudience: 'all', // 'all', 'teachers', or 'specific_class'
};

export default function NotificationsAdminScreen() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);

  const loadNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const data = await ApiService.getAnnouncements();
      // Announcements API returns array directly
      setNotifications(Array.isArray(data) ? data : []);
    } catch (error) {
      console.error('Load notifications error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: 'Failed to load notifications',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadNotifications();
    setRefreshing(false);
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      Toast.show({
        type: 'error',
        text1: 'Missing fields',
        text2: 'Title is required',
      });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        content: form.message.trim(), // message → content for announcements
        targetAudience: form.targetAudience || 'all',
      };

      if (editingId) {
        // Note: Update not implemented for announcements, would need to add to server
        Toast.show({
          type: 'info',
          text1: 'Not supported',
          text2: 'Editing announcements is not available',
        });
      } else {
        await ApiService.createAnnouncement(payload);
        Toast.show({
          type: 'success',
          text1: 'Created',
          text2: 'Notification created',
        });
      }

      setForm(emptyForm);
      setEditingId(null);
      await loadNotifications();
    } catch (error) {
      console.error('Notification save error:', error);
      Toast.show({
        type: 'error',
        text1: 'Error',
        text2: error.response?.data?.error || 'Failed to save notification',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (notification) => {
    setForm({
      title: notification.title || '',
      message: notification.content || '', // content → message for form
      targetAudience: notification.targetAudience || 'all',
    });
    setEditingId(notification.announcementId);
  };

  const handleDelete = (announcementId) => {
    Alert.alert('Delete Notification', 'Are you sure you want to delete this notification?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await ApiService.deleteAnnouncement(announcementId);
            Toast.show({
              type: 'success',
              text1: 'Deleted',
              text2: 'Notification removed',
            });
            await loadNotifications();
          } catch (error) {
            Toast.show({
              type: 'error',
              text1: 'Error',
              text2: 'Failed to delete notification',
            });
          }
        },
      },
    ]);
  };

  const handleCancelEdit = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} />
        }
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>Notifications</Text>
            <Text style={styles.subtitle}>Create and manage notifications</Text>
          </View>
          <View style={styles.headerIcon}>
            <Bell size={20} color={colors.primaryDark} />
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>
            {editingId ? 'Edit Notification' : 'New Notification'}
          </Text>

          <TextInput
            style={styles.input}
            placeholder="Title"
            value={form.title}
            onChangeText={(value) => setForm({ ...form, title: value })}
          />
          <TextInput
            style={[styles.input, styles.messageInput]}
            placeholder="Message"
            value={form.message}
            onChangeText={(value) => setForm({ ...form, message: value })}
            multiline
          />
          
          <Text style={styles.inputLabel}>Target Audience</Text>
          <View style={styles.radioGroup}>
            {['all', 'teachers'].map((option) => (
              <TouchableOpacity
                key={option}
                style={[
                  styles.radioOption,
                  form.targetAudience === option && styles.radioOptionActive
                ]}
                onPress={() => setForm({ ...form, targetAudience: option })}
              >
                <Text style={[
                  styles.radioText,
                  form.targetAudience === option && styles.radioTextActive
                ]}>
                  {option === 'all' ? 'All Users' : 'Teachers Only'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.actionRow}>
            {editingId && (
              <TouchableOpacity style={styles.cancelButton} onPress={handleCancelEdit}>
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[styles.primaryButton, saving && styles.buttonDisabled]}
              onPress={handleSubmit}
              disabled={saving}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Plus size={18} color="#fff" />
                  <Text style={styles.primaryButtonText}>
                    {editingId ? 'Update' : 'Create'}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>

        <Text style={styles.sectionTitle}>All Notifications</Text>
        {loading && <ActivityIndicator size="small" color={colors.muted} />}

        {notifications.map((notification) => (
          <View key={notification.announcementId} style={styles.notificationCard}>
            <View style={styles.notificationHeader}>
              <Text style={styles.notificationTitle}>{notification.title}</Text>
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{notification.targetAudience || 'all'}</Text>
              </View>
            </View>
            {notification.content ? (
              <Text style={styles.notificationMessage}>{notification.content}</Text>
            ) : null}
            <Text style={styles.notificationMeta}>
              {new Date(notification.createdAt).toLocaleDateString()}
            </Text>
            <View style={styles.notificationActions}>
              <TouchableOpacity
                style={styles.iconButton}
                onPress={() => handleDelete(notification.announcementId)}
              >
                <Trash2 size={16} color={colors.danger} />
              </TouchableOpacity>
            </View>
          </View>
        ))}

        {!loading && notifications.length === 0 && (
          <Text style={styles.emptyText}>No notifications yet.</Text>
        )}
      </ScrollView>

      <Toast />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  headerIcon: {
    backgroundColor: colors.primarySoft,
    padding: 10,
    borderRadius: 12,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 12,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 16,
    borderRadius: 12,
    marginBottom: 20,
    ...shadow,
  },
  input: {
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.text,
    marginBottom: 8,
  },
  radioGroup: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 16,
  },
  radioOption: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.bg,
    alignItems: 'center',
  },
  radioOptionActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  radioText: {
    fontSize: 13,
    color: colors.muted,
    fontWeight: '600',
  },
  radioTextActive: {
    color: colors.primaryDark,
  },
  messageInput: {
    height: 90,
    textAlignVertical: 'top',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 12,
    justifyContent: 'flex-end',
  },
  primaryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  primaryButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  cancelButton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
  },
  cancelButtonText: {
    fontWeight: '600',
    color: colors.primaryDark,
  },
  notificationCard: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    ...shadow,
  },
  notificationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  notificationTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.text,
    flex: 1,
  },
  notificationMessage: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 8,
  },
  notificationMeta: {
    fontSize: 11,
    color: colors.muted,
    marginTop: 8,
  },
  badge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.primaryDark,
  },
  notificationActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 10,
    marginTop: 10,
  },
  iconButton: {
    padding: 8,
    borderRadius: 8,
    backgroundColor: colors.bg,
  },
  emptyText: {
    fontSize: 12,
    color: colors.muted,
    textAlign: 'center',
    marginTop: 16,
  },
});
