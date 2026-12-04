import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import { radii, spacing } from '../../src/theme/spacing';
import { fontFamilies } from '../../src/theme/typography';

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>['tabBar']>
>[0];

function FloatingPillTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
  insets,
}: TabBarProps) {
  const { colors } = useAppTheme();

  return (
    <View
      style={[
        styles.dockOuter,
        {
          backgroundColor: colors.ground,
          paddingBottom: Math.max(insets.bottom, 10),
        },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          styles.dockPill,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key];
          const label =
            typeof options.title === 'string' ? options.title : route.name;
          const isFocused = state.index === index;

          const onPress = () => {
            const event = emitter.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });
            if (!isFocused && !event.defaultPrevented) {
              navigateToTab(route.key);
            }
          };

          const onLongPress = () => {
            emitter.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          const activeColor = isFocused ? colors.tabActiveInk : colors.muted;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityState={isFocused ? { selected: true } : {}}
              accessibilityLabel={options.tabBarAccessibilityLabel ?? label}
              testID={options.tabBarButtonTestID}
              onPress={onPress}
              onLongPress={onLongPress}
              style={({ pressed }) => [
                styles.tabItem,
                isFocused && { backgroundColor: colors.tabActiveBg },
                pressed && !isFocused && { backgroundColor: colors.raised },
              ]}
            >
              {options.tabBarIcon
                ? options.tabBarIcon({
                    focused: isFocused,
                    color: activeColor,
                    size: 19,
                  })
                : null}
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={[
                  styles.tabLabel,
                  {
                    color: activeColor,
                    fontFamily: isFocused
                      ? fontFamilies.semiBold
                      : fontFamilies.medium,
                  },
                ]}
              >
                {label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingPillTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Beranda',
          tabBarButtonTestID: 'tab-beranda',
          tabBarIcon: ({ color }) => (
            <Feather name="grid" size={19} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'Riwayat',
          tabBarButtonTestID: 'tab-riwayat',
          tabBarIcon: ({ color }) => (
            <Feather name="file-text" size={19} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="savings"
        options={{
          title: 'Tabungan',
          tabBarButtonTestID: 'tab-tabungan',
          tabBarIcon: ({ color }) => (
            <Feather name="target" size={19} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="budget"
        options={{
          title: 'Anggaran',
          tabBarButtonTestID: 'tab-anggaran',
          tabBarIcon: ({ color }) => (
            <Feather name="pie-chart" size={19} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Pengaturan',
          tabBarButtonTestID: 'tab-pengaturan',
          tabBarIcon: ({ color }) => (
            <Feather name="sliders" size={19} color={color as string} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  dockOuter: {
    paddingHorizontal: spacing.space3,
    paddingTop: spacing.space2,
    alignItems: 'center',
  },
  dockPill: {
    width: '100%',
    maxWidth: 520,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: 32,
    padding: 5,
    gap: 2,
  },
  tabItem: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    paddingHorizontal: 2,
    gap: 3,
  },
  tabLabel: {
    fontSize: 11,
    lineHeight: 14,
    textAlign: 'center',
  },
});
