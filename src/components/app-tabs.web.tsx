import {
  Tabs,
  TabList,
  TabTrigger,
  TabSlot,
  TabTriggerSlotProps,
  TabListProps,
} from 'expo-router/ui';
import { Pressable, View, StyleSheet, useWindowDimensions } from 'react-native';

import { MaxContentWidth, Spacing } from '@/constants/theme';

import { ThemedText } from './themed-text';
import { ThemedView } from './themed-view';

/**
 * Web-only tab bar. The product is iPhone-only; this exists so the screens can be
 * previewed in a browser (`npm run web`) on machines without the iOS Simulator.
 */
export default function AppTabs() {
  return (
    <Tabs>
      <TabSlot style={{ height: '100%' }} />
      <TabList asChild>
        <CustomTabList>
          <TabTrigger name="index" href="/" asChild>
            <TabButton>Home</TabButton>
          </TabTrigger>
          <TabTrigger name="practice" href="/practice" asChild>
            <TabButton>Practice</TabButton>
          </TabTrigger>
          <TabTrigger name="exam" href="/exam" asChild>
            <TabButton>Exam</TabButton>
          </TabTrigger>
          <TabTrigger name="review" href="/review" asChild>
            <TabButton>Review</TabButton>
          </TabTrigger>
          <TabTrigger name="settings" href="/settings" asChild>
            <TabButton>Settings</TabButton>
          </TabTrigger>
        </CustomTabList>
      </TabList>
    </Tabs>
  );
}

export function TabButton({ children, isFocused, ref, ...props }: TabTriggerSlotProps) {
  // TabTrigger's ref is typed for a View, not a Pressable; the button doesn't need it.
  void ref;
  const compact = useWindowDimensions().width < COMPACT_WIDTH;
  return (
    <Pressable
      {...props}
      style={({ pressed }) => [
        styles.tabButton,
        compact && styles.tabButtonCompact,
        pressed && styles.pressed,
      ]}>
      <ThemedView
        type={isFocused ? 'backgroundSelected' : 'backgroundElement'}
        style={[styles.tabButtonView, compact && styles.tabButtonViewCompact]}>
        <ThemedText
          type="small"
          numberOfLines={1}
          style={styles.tabLabel}
          themeColor={isFocused ? 'text' : 'textSecondary'}>
          {children}
        </ThemedText>
      </ThemedView>
    </Pressable>
  );
}

/** Below this width the brand is hidden and the five tabs share the bar evenly. */
const COMPACT_WIDTH = 600;

export function CustomTabList(props: TabListProps) {
  const compact = useWindowDimensions().width < COMPACT_WIDTH;

  return (
    <View {...props} style={[styles.tabListContainer, compact && styles.tabListCompact]}>
      <ThemedView
        type="backgroundElement"
        style={[styles.innerContainer, compact && styles.innerCompact]}>
        {compact ? null : (
          <ThemedText type="smallBold" style={styles.brandText}>
            LicenseReady
          </ThemedText>
        )}
        {props.children}
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  tabListContainer: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: Spacing.three,
    justifyContent: 'center',
    alignItems: 'center',
    flexDirection: 'row',
  },
  tabListCompact: {
    padding: Spacing.two,
  },
  innerContainer: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: Spacing.five,
    flexDirection: 'row',
    alignItems: 'center',
    flexGrow: 1,
    gap: Spacing.two,
    maxWidth: MaxContentWidth,
  },
  innerCompact: {
    width: '100%',
    paddingHorizontal: Spacing.one,
    gap: Spacing.half,
  },
  brandText: {
    marginRight: 'auto',
  },
  tabButton: {
    flexShrink: 1,
  },
  tabButtonCompact: {
    flexGrow: 1,
    flexBasis: 0,
    minWidth: 0,
  },
  tabButtonViewCompact: {
    paddingHorizontal: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
  tabButtonView: {
    minHeight: 44, // HIG minimum touch target
    justifyContent: 'center',
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
  },
  tabLabel: {
    textAlign: 'center',
  },
});
