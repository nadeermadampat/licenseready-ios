import type { ReactNode } from 'react';
import { Platform, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type ScreenProps = {
  title: string;
  subtitle?: string;
  children?: ReactNode;
};

/** Scrollable tab screen with a large title, padded clear of the notch and tab bar. */
export function Screen({ title, subtitle, children }: ScreenProps) {
  const safeAreaInsets = useSafeAreaInsets();
  const theme = useTheme();
  const insets = {
    ...safeAreaInsets,
    bottom: safeAreaInsets.bottom + BottomTabInset + Spacing.three,
  };

  // iOS uses contentInset (keeps the native scroll-under-bars behaviour); other platforms pad.
  const platformPadding = Platform.select({
    ios: undefined,
    web: { paddingTop: Spacing.six, paddingBottom: Spacing.six + Spacing.four },
    default: { paddingTop: insets.top, paddingBottom: insets.bottom },
  });

  return (
    <ScrollView
      style={[styles.scrollView, { backgroundColor: theme.background }]}
      contentInset={insets}
      contentContainerStyle={[styles.content, platformPadding]}>
      <ThemedView style={styles.container}>
        <ThemedText type="subtitle" accessibilityRole="header">
          {title}
        </ThemedText>
        {subtitle ? <ThemedText themeColor="textSecondary">{subtitle}</ThemedText> : null}
        {children}
      </ThemedView>
    </ScrollView>
  );
}

/** Rounded card used for list rows and placeholders. */
export function Card({ children }: { children: ReactNode }) {
  return (
    <ThemedView type="backgroundElement" style={styles.card}>
      {children}
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  scrollView: { flex: 1 },
  // Column + width 100%: a row parent let the column grow to its longest unwrapped line.
  content: { alignItems: 'center' },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    gap: Spacing.three,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  card: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
});
