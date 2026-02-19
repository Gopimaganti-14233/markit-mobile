import React, { useEffect } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../styles/theme';
import useStore from '../store';

export default function Layout() {
  const { initializeApp, isLoading, isAuthenticated } = useStore();

  useEffect(() => {
    initializeApp();
  }, []);

  return (
    <SafeAreaProvider>
      <SafeAreaView style={{ flex: 1 }} edges={['top']}>
        <StatusBar style="auto" />
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.bg },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="login" />
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="notifications/index" />
          <Stack.Screen name="(admin)" />
        </Stack>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
