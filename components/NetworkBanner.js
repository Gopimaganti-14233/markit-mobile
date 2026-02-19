import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Animated } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, shadow } from '../styles/theme';
import { Wifi, WifiOff, RefreshCw, CheckCircle, AlertCircle, Clock } from 'lucide-react-native';
import useStore from '../store';
import { formatDistanceToNow } from 'date-fns';

const NetworkBanner = () => {
  const insets = useSafeAreaInsets();
  const { 
    isOnline, 
    isSyncing, 
    syncProgress, 
    syncMessage,
    pendingSyncCount,
    lastSyncTime,
    syncNow 
  } = useStore();

  const [expanded, setExpanded] = useState(false);
  const [slideAnim] = useState(new Animated.Value(0));

  useEffect(() => {
    Animated.timing(slideAnim, {
      toValue: expanded ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [expanded]);

  const bannerHeight = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [56, 120],
  });

  const handleSync = () => {
    if (!isSyncing && isOnline) {
      syncNow();
    }
  };

  const getBannerStyle = () => {
    if (isSyncing) return styles.bannerSyncing;
    if (!isOnline) return styles.bannerOffline;
    if (pendingSyncCount > 0) return styles.bannerPending;
    return styles.bannerOnline;
  };

  const getStatusIcon = () => {
    if (isSyncing) return <RefreshCw size={18} color="#fff" style={styles.spinningIcon} />;
    if (!isOnline) return <WifiOff size={18} color="#fff" />;
    if (pendingSyncCount > 0) return <Clock size={18} color="#fff" />;
    return <Wifi size={18} color="#fff" />;
  };

  const getStatusText = () => {
    if (isSyncing) return `Syncing... ${syncProgress}%`;
    if (!isOnline) return 'Offline Mode';
    if (pendingSyncCount > 0) return `${pendingSyncCount} pending`;
    return 'Online';
  };

  const getLastSyncText = () => {
    if (!lastSyncTime) return 'Never synced';
    return `Last sync: ${formatDistanceToNow(lastSyncTime, { addSuffix: true })}`;
  };

  const shouldHideBanner = isOnline && !isSyncing && pendingSyncCount === 0;

  if (shouldHideBanner) {
    return null;
  }

  return (
    <SafeAreaView style={styles.safeArea} edges={['top']}>
      <Animated.View style={[styles.container, { height: bannerHeight, paddingTop: insets.top > 0 ? 4 : 8 }]}>
        <TouchableOpacity
          style={[styles.pillButton, getBannerStyle()]}
          onPress={() => setExpanded(!expanded)}
          activeOpacity={0.8}
        >
          <View style={styles.dot} />
          <Text style={styles.pillText}>{isOnline ? 'Online' : 'Offline'}</Text>
        </TouchableOpacity>

        {expanded && (
          <View style={styles.expandedContent}>
            {isSyncing && (
              <>
                <View style={styles.progressBarContainer}>
                  <View style={[styles.progressBar, { width: `${syncProgress}%` }]} />
                </View>
                {syncMessage && (
                  <Text style={styles.syncMessageText}>{syncMessage}</Text>
                )}
              </>
            )}

            {!isSyncing && (
              <>
                <View style={styles.infoRow}>
                  {isOnline ? (
                    <CheckCircle size={14} color="#4ade80" />
                  ) : (
                    <AlertCircle size={14} color="#fb923c" />
                  )}
                  <Text style={styles.infoText}>
                    {isOnline ? 'Connected to server' : 'Working offline'}
                  </Text>
                </View>

                <View style={styles.infoRow}>
                  <Clock size={14} color={colors.muted} />
                  <Text style={styles.infoText}>{getLastSyncText()}</Text>
                </View>

                {pendingSyncCount > 0 && (
                  <View style={styles.infoRow}>
                    <AlertCircle size={14} color="#fbbf24" />
                    <Text style={styles.infoText}>
                      {pendingSyncCount} record{pendingSyncCount > 1 ? 's' : ''} waiting to sync
                    </Text>
                  </View>
                )}
              </>
            )}

            {!isSyncing && isOnline && pendingSyncCount > 0 && (
              <TouchableOpacity
                style={styles.syncButton}
                onPress={handleSync}
              >
                <RefreshCw size={16} color="#fff" />
                <Text style={styles.syncButtonText}>Sync Now</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </Animated.View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: {
    position: 'absolute',
    top: 0,
    right: 0,
    left: 0,
    zIndex: 20,
    pointerEvents: 'box-none',
  },
  container: {
    alignItems: 'flex-end',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 8,
    overflow: 'hidden',
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    ...shadow,
  },
  pillText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.3,
    textTransform: 'uppercase',
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    backgroundColor: '#fff',
    marginRight: 6,
  },
  bannerOnline: {
    backgroundColor: colors.success,
  },
  bannerOffline: {
    backgroundColor: colors.danger,
  },
  bannerPending: {
    backgroundColor: colors.warning,
  },
  bannerSyncing: {
    backgroundColor: colors.primary,
  },
  mainRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    height: 40,
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  syncButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  expandedContent: {
    marginTop: 12,
    gap: 8,
  },
  progressBarContainer: {
    height: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: '#fff',
    borderRadius: 2,
  },
  syncMessageText: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.9,
    marginTop: 4,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  infoText: {
    color: '#fff',
    fontSize: 12,
    opacity: 0.9,
  },
  spinningIcon: {
    // Animation would be added separately
  },
});

export default NetworkBanner;
