import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator, StyleSheet, Image } from 'react-native';
import { useRouter } from 'expo-router';
import useStore from '../store';
import { colors, shadow } from '../styles/theme';

const MARKIT_LOGO = require('../assets/logos/markit.png');

export default function Index() {
  const router = useRouter();
  const { isLoading, isAuthenticated, user } = useStore();

  useEffect(() => {
    if (!isLoading) {
      if (isAuthenticated) {
        if (user?.role === 'admin') {
          router.replace('/(admin)/dashboard');
        } else {
          router.replace('/(tabs)/attendance');
        }
      } else {
        router.replace('/login');
      }
    }
  }, [isLoading, isAuthenticated, user, router]);

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <Image
          source={MARKIT_LOGO}
          style={styles.logoImage}
          resizeMode="contain"
        />
      </View>
      <ActivityIndicator size="large" color="#222831" style={styles.loader} />
      <Text style={styles.loadingText}>Initializing...</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
    justifyContent: 'center',
    alignItems: 'center',
  },
  logoContainer: {
    width: 100,
    height: 100,
    borderRadius: 24,
    backgroundColor: colors.primaryDark,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 24,
    overflow: 'hidden',
    ...shadow,
  },
  logoImage: {
    width: '90%',
    height: '90%',
    transform: [{ scale: 1.1 }],
  },
  loader: {
    marginTop: 16,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: colors.muted,
    paddingHorizontal: 16,
  },
});
