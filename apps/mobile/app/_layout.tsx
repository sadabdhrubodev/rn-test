import { Redirect, Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AnimatedSplash from '../components/AnimatedSplash';
import UpdatePrompt from '../components/UpdatePrompt';
import { AuthProvider, useAuth } from '../lib/auth';

SplashScreen.preventAutoHideAsync().catch(() => {});

function AuthGate() {
  const { status } = useAuth();
  const segments = useSegments();
  const inDrawer = segments[0] === '(drawer)';

  if (status === 'loading') return null;
  if (status === 'guest' && inDrawer) return <Redirect href="/login" />;
  if (status === 'authed' && !inDrawer) return <Redirect href="/" />;
  return null;
}

export default function RootLayout() {
  const [splashDone, setSplashDone] = useState(false);
  const hideNativeSplash = useCallback(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);
  const finishSplash = useCallback(() => {
    setSplashDone(true);
  }, []);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <Stack
          screenOptions={{
            headerStyle: {
              backgroundColor: '#6200ee',
            },
            headerTintColor: '#fff',
            headerTitleStyle: {
              fontWeight: 'bold',
            },
          }}
        >
          {/* Every page lives inside the drawer navigator now, so the header
              menu button works everywhere. */}
          <Stack.Screen
            name="(drawer)"
            options={{
              headerShown: false,
            }}
          />
          <Stack.Screen name="login" options={{ headerShown: false }} />
          <Stack.Screen name="signup" options={{ headerShown: false }} />
        </Stack>
        <AuthGate />
        <StatusBar style="light" />
        {splashDone && <UpdatePrompt />}
        {!splashDone && <AnimatedSplash onReady={hideNativeSplash} onFinished={finishSplash} />}
      </AuthProvider>
    </SafeAreaProvider>
  );
}
