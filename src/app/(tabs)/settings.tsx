import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Linking, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Button } from '@/components/button';
import { DateStepper } from '@/components/date-stepper';
import { EarlyAccessNotice } from '@/components/early-access-notice';
import { Card, Screen } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { PRIVACY_URL, SUPPORT_EMAIL, TERMS_URL } from '@/constants/links';
import { Spacing } from '@/constants/theme';
import { glossary, pack } from '@/content';
import { EXAM_DRAFT_KEY, useProgress } from '@/hooks/use-progress';
import { useTheme } from '@/hooks/use-theme';
import { IS_STAND_IN, usePurchases } from '@/purchases';
import { freeTopicName } from '@/purchases/access';
import { monitoringEnabled } from '@/services/monitoring';
import { flushReports, queuedReportCount } from '@/services/report';
import { setDevUnlocked, setExamDate, setOnboarded, useAppSettings } from '@/state/app-settings';
import { clearProgress } from '@/storage/progress';

export default function SettingsScreen() {
  const router = useRouter();
  const theme = useTheme();
  const appVersion = Constants.expoConfig?.version ?? 'unknown';
  const settings = useAppSettings();
  const purchases = usePurchases();
  const { attempts, exams, flags, reload } = useProgress();
  // Two-tap confirmation: Alert.alert is a no-op in the browser preview, so confirm inline.
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [queued, setQueued] = useState(0);

  useEffect(() => {
    queuedReportCount()
      .then(setQueued)
      .catch(() => {});
  }, [attempts]);

  useEffect(() => {
    if (!confirming) return;
    const timer = setTimeout(() => setConfirming(false), 5000);
    return () => clearTimeout(timer);
  }, [confirming]);

  const onReset = async () => {
    if (!confirming) {
      setConfirming(true);
      return;
    }
    setBusy(true);
    try {
      await clearProgress([EXAM_DRAFT_KEY]);
    } catch (error) {
      console.warn('Could not reset progress', error);
    } finally {
      setBusy(false);
      setConfirming(false);
      reload();
    }
  };

  const hasProgress = attempts.length + exams.length + flags.length > 0;

  return (
    <Screen title="Settings">
      <Card>
        <ThemedText type="smallBold">Full access</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {purchases.isPro
            ? '✓ Unlocked on this device.'
            : `Free: diagnostic, ${freeTopicName(pack)}, key terms. One-time unlock: ${purchases.price}.`}
        </ThemedText>
        {!purchases.isPro ? (
          <Button title="See what's included" onPress={() => router.push('/paywall')} />
        ) : null}
        <Button
          title={purchases.busy ? 'Please wait…' : 'Restore purchase'}
          variant="secondary"
          disabled={purchases.busy}
          onPress={purchases.restore}
        />
        {purchases.message ? (
          <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
            {purchases.message}
          </ThemedText>
        ) : null}
      </Card>

      <Card>
        <ThemedText type="smallBold">Exam date</ThemedText>
        <DateStepper value={settings.examDate} onChange={setExamDate} />
      </Card>

      <Card>
        <ThemedText type="smallBold">Progress</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {plural(attempts.length, 'answer')}, {plural(exams.length, 'mock exam')} and{' '}
          {plural(flags.length, 'flag')} saved on this device. Nothing is uploaded.
        </ThemedText>
        <Button
          title={confirming ? 'Tap again to erase all progress' : 'Reset progress'}
          variant="danger"
          disabled={busy || !hasProgress}
          onPress={onReset}
        />
      </Card>

      <Card>
        <ThemedText type="smallBold">Help & legal</ThemedText>
        <LinkRow
          label="Contact support"
          onPress={() => Linking.openURL(`mailto:${SUPPORT_EMAIL}?subject=LicenseReady%20support`)}
        />
        <LinkRow label="Privacy Policy" onPress={() => WebBrowser.openBrowserAsync(PRIVACY_URL)} />
        <LinkRow label="Terms of Use" onPress={() => WebBrowser.openBrowserAsync(TERMS_URL)} />
        <ThemedText type="small" themeColor="textSecondary">
          To report a problem with a question, use “Report a problem” under the question.
          {queued > 0
            ? ` ${queued} report${queued === 1 ? ' is' : 's are'} waiting to be sent.`
            : ''}
        </ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          LicenseReady is an independent study aid. It is not affiliated with or endorsed by the
          Texas Department of Insurance or any exam provider.
        </ThemedText>
      </Card>

      <EarlyAccessNotice />

      <Card>
        <ThemedText type="smallBold">About</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          App {appVersion} · Content {pack.id} v{pack.version} · {glossary.length} key terms
        </ThemedText>
      </Card>

      {__DEV__ ? (
        <Card>
          <ThemedText type="smallBold">Developer (development builds only)</ThemedText>
          <View style={styles.switchRow}>
            <ThemedText type="small" style={styles.flex}>
              Test unlock{IS_STAND_IN ? ' (stands in for the App Store purchase)' : ''}
            </ThemedText>
            <Switch
              accessibilityLabel="Test unlock"
              value={settings.devUnlocked}
              onValueChange={setDevUnlocked}
              trackColor={{ true: theme.tint }}
            />
          </View>
          <ThemedText type="small" themeColor="textSecondary">
            Crash reporting: {monitoringEnabled ? 'on' : 'off'} · install{' '}
            {settings.installId.slice(0, 8)}…
          </ThemedText>
          <Button
            title={`Send queued reports (${queued})`}
            variant="secondary"
            onPress={async () => setQueued(await flushReports())}
          />
          <Button
            title="Show onboarding again"
            variant="secondary"
            onPress={() => setOnboarded(false)}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function LinkRow({ label, onPress }: { label: string; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}>
      <ThemedText type="small" style={{ color: theme.tint }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, minHeight: 44 },
  link: { minHeight: 44, justifyContent: 'center' },
  pressed: { opacity: 0.6 },
});
