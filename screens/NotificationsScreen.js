import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import AsyncStorage from '@react-native-async-storage/async-storage';

import ApiService from "../services/api";
import { colors, radii, shadow } from "../styles/theme";

const READ_NOTIFICATIONS_KEY = '@read_notifications';

export default function NotificationsScreen() {
  const router = useRouter();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  // Load read notification IDs from local storage
  const loadReadStatus = async () => {
    try {
      const stored = await AsyncStorage.getItem(READ_NOTIFICATIONS_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading read status:', error);
      return [];
    }
  };

  // Save read notification IDs to local storage
  const saveReadStatus = async (readIds) => {
    try {
      await AsyncStorage.setItem(READ_NOTIFICATIONS_KEY, JSON.stringify(readIds));
    } catch (error) {
      console.error('Error saving read status:', error);
    }
  };

  const loadNotifications = async () => {
    try {
      setLoading(true);
      const data = await ApiService.getAnnouncements();
      const notificationsList = Array.isArray(data) ? data : [];
      
      // Load read status from local storage
      const readIds = await loadReadStatus();
      
      // Merge with read status
      const notificationsWithReadStatus = notificationsList.map((item) => ({
        ...item,
        isRead: readIds.includes(item.announcementId),
      }));
      
      setNotifications(notificationsWithReadStatus);
    } catch (error) {
      Alert.alert("Error", "Unable to load notifications.");
    } finally {
      setLoading(false);
    }
  };

  const markRead = async (announcementId) => {
    // Mark as read in state
    setNotifications((prev) =>
      prev.map((item) =>
        item.announcementId === announcementId ? { ...item, isRead: true } : item
      )
    );
    
    // Save to local storage
    const readIds = await loadReadStatus();
    if (!readIds.includes(announcementId)) {
      await saveReadStatus([...readIds, announcementId]);
    }
  };

  const markAllRead = async () => {
    // Mark all as read in state
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    
    // Save all IDs to local storage
    const allIds = notifications.map((item) => item.announcementId);
    await saveReadStatus(allIds);
  };

  useEffect(() => {
    loadNotifications();
  }, []);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <Text style={styles.backText}>Back</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.title}>Notifications</Text>
            <Text style={styles.subtitle}>Updates from your school</Text>
          </View>
        </View>
        <TouchableOpacity onPress={markAllRead} style={styles.actionPill}>
          <Text style={styles.actionText}>Mark all read</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator size="large" color={colors.primary} />
      ) : (
        <ScrollView contentContainerStyle={styles.list}>
          {notifications.length === 0 ? (
            <Text style={styles.emptyText}>No notifications yet.</Text>
          ) : (
            notifications.map((item) => (
              <TouchableOpacity
                key={item.announcementId}
                style={[styles.card, !item.isRead && styles.cardUnread]}
                onPress={() => markRead(item.announcementId)}
                activeOpacity={0.8}
              >
                <View style={styles.cardHeader}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  {!item.isRead && <View style={styles.unreadDot} />}
                </View>
                <Text style={styles.cardBody} numberOfLines={3}>
                  {item.content || item.message}
                </Text>
                <Text style={styles.cardMeta}>
                  {new Date(item.createdAt).toLocaleDateString()}
                </Text>
              </TouchableOpacity>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  backButton: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: radii.md,
    backgroundColor: colors.primarySoft,
  },
  backText: {
    fontSize: 12,
    fontWeight: "600",
    color: colors.primaryDark,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    color: colors.text,
  },
  subtitle: {
    fontSize: 12,
    color: colors.muted,
    marginTop: 2,
  },
  actionPill: {
    backgroundColor: colors.accentSoft,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.pill,
  },
  actionText: {
    fontSize: 12,
    color: colors.primaryDark,
    fontWeight: "700",
  },
  list: {
    paddingBottom: 24,
  },
  card: {
    backgroundColor: colors.surface,
    padding: 14,
    borderRadius: radii.lg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  cardUnread: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: colors.text,
    marginBottom: 6,
  },
  cardBody: {
    fontSize: 14,
    color: colors.muted,
    marginBottom: 8,
  },
  cardMeta: {
    fontSize: 12,
    color: colors.muted,
  },
  unreadDot: {
    width: 8,
    height: 8,
    borderRadius: radii.pill,
    backgroundColor: colors.primary,
  },
  emptyText: {
    textAlign: "center",
    color: colors.muted,
    marginTop: 40,
  },
});
