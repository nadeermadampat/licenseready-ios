import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ModalHeader } from '@/components/modal-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PRIVACY_URL, TERMS_URL } from '@/constants/links';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { glossary, pack, questions } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import { IS_STAND_IN, usePurchases } from '@/purchases';

/** One-time unlock sheet (ios/PLAN.md §3). */
export default function PaywallScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const purchases = usePurchases();

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const FEATURES = [
    `All ${questions.length} practice questions across the ${pack.topics.length} exam topics`,
    `Timed mock exams in the real format (${pack.mockExam.questions} questions, ${pack.mockExam.minutes} minutes)`,
    'Review queue that brings back what you missed until you know it',
    'Readiness score broken down by topic',
    `Free updates as the bank grows${glossary.length ? `, plus ${glossary.length} key terms` : ''}`,
    'Works offline. No account, no ads',
  ];

  return (
    <ThemedView style={[styles.screen, { paddingTop: insets.top }]}>
      <ModalHeader title="Full access" onClose={close} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        <View style={styles.column}>
          <View style={styles.hero}>
            <ThemedText type="subtitle" style={styles.center}>
              {pack.title}
            </ThemedText>
            <ThemedText themeColor="textSecondary" style={styles.center}>
              Pay once. No subscription.
            </ThemedText>
          </View>

          {purchases.isPro ? (
            <ThemedView type="backgroundElement" style={styles.card}>
              <ThemedText type="smallBold" style={{ color: theme.success }}>
                ✓ Full access is unlocked
              </ThemedText>
              <Button title="Continue" onPress={close} />
            </ThemedView>
          ) : null}

          <ThemedView type="backgroundElement" style={styles.card}>
            {FEATURES.map((f) => (
              <View key={f} style={styles.feature}>
                <ThemedText style={{ color: theme.success }}>✓</ThemedText>
                <ThemedText type="small" style={styles.flex}>
                  {f}
                </ThemedText>
              </View>
            ))}
          </ThemedView>

          {pack.earlyAccess ? (
            <ThemedText type="small" themeColor="textSecondary">
              Early-access price. The questions are original and written to the official outline;
              they are still being checked by a licensed Texas agent, and the price will rise once
              the review is complete. Everything you unlock now stays unlocked.
            </ThemedText>
          ) : null}

          {!purchases.isPro ? (
            <Button
              title={purchases.busy ? 'Please wait…' : `Unlock for ${purchases.price}`}
              disabled={purchases.busy}
              onPress={async () => {
                if (await purchases.buy()) close();
              }}
            />
          ) : null}
          <Button
            title="Restore purchase"
            variant="secondary"
            disabled={purchases.busy}
            onPress={purchases.restore}
          />
          {purchases.message ? (
            <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
              {purchases.message}
            </ThemedText>
          ) : null}
          {IS_STAND_IN && __DEV__ ? (
            <ThemedText type="small" themeColor="textSecondary">
              Development build: the App Store is not connected yet, so Unlock applies a free test
              unlock on this device only.
            </ThemedText>
          ) : null}

          <ThemedText type="small" themeColor="textSecondary" style={styles.center}>
            One-time purchase of {purchases.price} through the App Store. Not affiliated with the
            Texas Department of Insurance or any exam provider.
          </ThemedText>
          <View style={styles.links}>
            <LinkText label="Terms of Use" url={TERMS_URL} />
            <LinkText label="Privacy Policy" url={PRIVACY_URL} />
          </View>
        </View>
      </ScrollView>
    </ThemedView>
  );
}

function LinkText({ label, url }: { label: string; url: string }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={() => WebBrowser.openBrowserAsync(url)}
      style={styles.link}>
      <ThemedText type="small" style={{ color: theme.tint }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  flex: { flex: 1 },
  content: { padding: Spacing.three, alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  hero: { gap: Spacing.one, paddingVertical: Spacing.three },
  center: { textAlign: 'center' },
  card: { gap: Spacing.two, padding: Spacing.three, borderRadius: Spacing.three },
  feature: { flexDirection: 'row', gap: Spacing.two },
  links: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.four },
  link: { minHeight: 44, justifyContent: 'center' },
});
