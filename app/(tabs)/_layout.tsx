import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '@/context/AuthContext';
import { colors } from '@/theme/colors';

export default function TabLayout() {
  const { isOrganizer } = useAuth();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: '#8A978E',
        tabBarStyle: { height: 68, paddingTop: 8, paddingBottom: 9, borderTopColor: colors.line, backgroundColor: '#FFFFFF' },
        tabBarLabelStyle: { fontSize: 10, fontWeight: '700' },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Explorar', tabBarIcon: ({ color, size }) => <Ionicons name="compass-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="inscricoes" options={{ title: 'Minhas vagas', tabBarIcon: ({ color, size }) => <Ionicons name="ticket-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="avisos" options={{ title: 'Avisos', tabBarIcon: ({ color, size }) => <Ionicons name="notifications-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="perfil" options={{ title: 'Perfil', tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size} color={color} /> }} />
      <Tabs.Screen name="organizar" options={{ title: 'Organizar', href: isOrganizer ? undefined : null, tabBarIcon: ({ color, size }) => <Ionicons name="add-circle-outline" size={size} color={color} /> }} />
    </Tabs>
  );
}
