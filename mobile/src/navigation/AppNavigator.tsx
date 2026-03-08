/**
 * Navigation principale — Bottom Tabs
 * Scan | Mes tenues | Mon profil
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Text } from 'react-native';

import ScanScreen from '../screens/ScanScreen';
import OutfitScreen from '../screens/OutfitScreen';
import SavedOutfitsScreen from '../screens/SavedOutfitsScreen';
import ProfileScreen from '../screens/ProfileScreen';
import AuthScreen from '../screens/AuthScreen';
import StoreSelectScreen from '../screens/StoreSelectScreen';
import ReceiptScanScreen from '../screens/ReceiptScanScreen';
import { useAuthStore } from '../store/authStore';
import { colors } from '../utils/theme';

const Tab = createBottomTabNavigator();
const Stack = createStackNavigator();

// ─── Tab icons (emoji fallback — remplace par react-native-vector-icons) ──────
const TAB_ICONS: Record<string, string> = {
  Scan: '📷',
  'Mes tenues': '❤️',
  Profil: '👤',
};

// ─── Scan stack (Scan → Outfit) ───────────────────────────────────────────────
function ScanStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="ScanMain" component={ScanScreen} />
      <Stack.Screen
        name="Outfit"
        component={OutfitScreen}
        options={{ headerShown: true, title: 'Ta tenue', headerTintColor: colors.primary }}
      />
      <Stack.Screen
        name="ReceiptScan"
        component={ReceiptScanScreen}
        options={{ headerShown: true, title: 'Scanner mon ticket', headerTintColor: colors.primary }}
      />
    </Stack.Navigator>
  );
}

// ─── Main tabs ────────────────────────────────────────────────────────────────
function MainTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: () => (
          <Text style={{ fontSize: 22 }}>{TAB_ICONS[route.name] ?? '●'}</Text>
        ),
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textSecondary,
        tabBarStyle: {
          borderTopColor: colors.border,
          paddingTop: 6,
          height: 60,
        },
        tabBarLabelStyle: { fontSize: 11, marginBottom: 4 },
      })}
    >
      <Tab.Screen name="Scan" component={ScanStack} />
      <Tab.Screen name="Mes tenues" component={SavedOutfitsScreen} />
      <Tab.Screen name="Profil" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

// ─── Auth stack ───────────────────────────────────────────────────────────────
function AuthStack() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      <Stack.Screen name="StoreSelect" component={StoreSelectScreen} />
      <Stack.Screen name="Auth" component={AuthScreen} />
    </Stack.Navigator>
  );
}

// ─── Root navigator ───────────────────────────────────────────────────────────
export function AppNavigator() {
  const { isAuthenticated } = useAuthStore();

  return (
    <NavigationContainer>
      {isAuthenticated ? <MainTabs /> : <AuthStack />}
    </NavigationContainer>
  );
}
