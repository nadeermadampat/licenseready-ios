import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { DateStepper } from '@/components/date-stepper';
import { EarlyAccessNotice } from '@/components/early-access-notice';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getDiagnosticQuestions, pack, questions } from '@/content';
import { setExamDate, setOnboarded, useAppSettings } from '@/state/app-settings';

/** First launch, two steps: welcome → exam date (optional) → diagnostic or practice. */
export default function OnboardingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { examDate } = useAppSettings();
  const [step, setStep] = useState<1 | 2>(1);

  const finish = (then: 'diagnostic' | 'practice') => {
    setOnboarded(true);
    // The guard swaps onboarding for the tabs; then open the chosen start.
    setTimeout(() => {
      if (then === 'diagnostic') {
        router.replace('/');
        router.push({ pathname: '/session', params: { mode: 'diagnostic' } });
      } else {
        router.replace('/practice');
      }
    }, 0);
  };

  return (
    <ThemedView style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}>
        <View style={styles.column}>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            accessibilityLabel={`Step ${step} of 2`}>
            Step {step} of 2
          </ThemedText>
          {step === 1 ? (
            <>
              <ThemedText type="title" accessibilityRole="header">
                Pass the Texas Life & Health exam
              </ThemedText>
              <ThemedText themeColor="textSecondary">
                {questions.length} original practice questions written to the official {pack.title}{' '}
                outline, a timed mock exam in the real format, and a review queue that brings back
                what you miss. Everything works offline.
              </ThemedText>
              <EarlyAccessNotice />
              <Button title="Get started" onPress={() => setStep(2)} />
            </>
          ) : (
            <>
              <ThemedText type="title" accessibilityRole="header">
                When is your exam?
              </ThemedText>
              <ThemedText themeColor="textSecondary">
                We&apos;ll count down the days on the home screen. You can change this later in
                Settings.
              </ThemedText>
              <ThemedView type="backgroundElement" style={styles.card}>
                <DateStepper value={examDate} onChange={setExamDate} />
              </ThemedView>
              <ThemedText type="smallBold">How do you want to start?</ThemedText>
              <Button
                title={`Take the ${getDiagnosticQuestions().length}-question diagnostic`}
                onPress={() => finish('diagnostic')}
              />
              <Button
                title="Start practicing"
                variant="secondary"
                onPress={() => finish('practice')}
              />
            </>
          )}
        </View>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.four, alignItems: 'center', flexGrow: 1, justifyContent: 'center' },
  column: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  card: { padding: Spacing.three, borderRadius: Spacing.three },
});
