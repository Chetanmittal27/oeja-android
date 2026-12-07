import React from "react";
import { View } from "react-native";
import { createBottomTabNavigator, type BottomTabBarProps } from "@react-navigation/bottom-tabs";
import type { MainTabParamList } from "./navigationTypes";
import { TabBarView } from "@/components/kit/TabBar";
import { withScreenProtection } from "@/security/ScreenProtection";
import { HomeScreen } from "@/features/home/screens/HomeScreen";
import { ScanHomeScreen } from "@/features/scan/screens/ScanHomeScreen";
import { VaultScreen } from "@/features/vault/screens/VaultScreen";
import { ProfileScreen } from "@/features/profile/screens/ProfileScreen";

const Tab = createBottomTabNavigator<MainTabParamList>();

// The Vault lists medical records, so it is protected from screenshots like the other record screens.
const ProtectedVaultScreen = withScreenProtection(VaultScreen);

function RekhaPlaceholder() {
  // The Rekha tab opens the Rekha landing screen (a stack screen); this view is never shown.
  return <View />;
}

function CustomTabBar({ state, navigation }: BottomTabBarProps) {
  const active = state.routes[state.index].name;
  return (
    <TabBarView
      active={active}
      onPress={(name) => {
        if (name === "Rekha") {
          navigation.getParent()?.navigate("RekhaHome");
          return;
        }
        navigation.navigate(name as never);
      }}
    />
  );
}

export function MainTabNavigator() {
  return (
    <Tab.Navigator tabBar={(props) => <CustomTabBar {...props} />} screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="ScanHome" component={ScanHomeScreen} />
      <Tab.Screen name="Rekha" component={RekhaPlaceholder} />
      <Tab.Screen name="Vault" component={ProtectedVaultScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}
