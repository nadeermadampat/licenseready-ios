import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/button';
import { ModalHeader } from '@/components/modal-header';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { getQuestion } from '@/content';
import { useTheme } from '@/hooks/use-theme';
import { NOTE_MAX, REPORT_REASONS, submitReport, type ReportReason } from '@/services/report';

/** "Report a problem" sheet for one question. Works offline (queued, sent later). */
export default function ReportScreen() {
  const { questionId } = useLocalSearchParams<{ questionId?: string }>();
  const question = questionId ? getQuestion(questionId) : undefined;
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = useTheme();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [note, setNote] = useState('');
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'queued'>('idle');

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  const send = async () => {
    if (!question || !reason) return;
    setState('sending');
    try {
      setState((await submitReport(question.id, reason, note)) ? 'sent' : 'queued');
    } catch (error) {
      console.warn('Could not save report', error);
      setState('queued');
    }
  };

  return (
    <ThemedView style={[styles.screen, { paddingTop: insets.top }]}>
      <ModalHeader title="Report a problem" onClose={close} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}
        keyboardShouldPersistTaps="handled">
        <View style={styles.column}>
          {!question ? (
            <ThemedText themeColor="textSecondary">This question could not be found.</ThemedText>
          ) : state === 'sent' || state === 'queued' ? (
            <View style={styles.done} accessibilityLiveRegion="polite">
              <ThemedText type="subtitle">Thank you</ThemedText>
              <ThemedText themeColor="textSecondary">
                {state === 'sent'
                  ? 'Your report was sent. We check every report and fix confirmed problems in a content update.'
                  : 'You seem to be offline. Your report is saved and will be sent automatically next time the app opens with a connection.'}
              </ThemedText>
              <Button title="Done" onPress={close} />
            </View>
          ) : (
            <>
              <ThemedView type="backgroundElement" style={styles.quote}>
                <ThemedText type="small" themeColor="textSecondary">
                  Question {question.id}
                </ThemedText>
                <ThemedText type="small" numberOfLines={4}>
                  {question.q}
                </ThemedText>
              </ThemedView>

              <ThemedText type="smallBold">What is wrong?</ThemedText>
              <View accessibilityRole="radiogroup" style={styles.reasons}>
                {REPORT_REASONS.map((r) => {
                  const selected = reason === r.value;
                  return (
                    <Pressable
                      key={r.value}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: selected }}
                      onPress={() => setReason(r.value)}
                      style={({ pressed }) => [
                        styles.reason,
                        {
                          borderColor: selected ? theme.tint : theme.backgroundSelected,
                          backgroundColor: theme.backgroundElement,
                        },
                        pressed && styles.pressed,
                      ]}>
                      <ThemedText style={{ color: selected ? theme.tint : theme.textSecondary }}>
                        {selected ? '●' : '○'}
                      </ThemedText>
                      <ThemedText type="small" style={styles.flex}>
                        {r.label}
                      </ThemedText>
                    </Pressable>
                  );
                })}
              </View>

              <ThemedText type="smallBold">Details (optional)</ThemedText>
              <TextInput
                accessibilityLabel="Details"
                value={note}
                onChangeText={(t) => setNote(t.slice(0, NOTE_MAX))}
                placeholder="e.g. the statute changed the period to 61 days"
                placeholderTextColor={theme.textSecondary}
                multiline
                maxLength={NOTE_MAX}
                style={[
                  styles.input,
                  {
                    color: theme.text,
                    backgroundColor: theme.backgroundElement,
                    borderColor: theme.backgroundSelected,
                  },
                ]}
              />
              <ThemedText type="small" themeColor="textSecondary">
                {note.length}/{NOTE_MAX}. Please don&apos;t include personal details. Links are
                removed.
              </ThemedText>

              <Button
                title={state === 'sending' ? 'Sending…' : 'Send report'}
                disabled={!reason || state === 'sending'}
                onPress={send}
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
  flex: { flex: 1 },
  content: { padding: Spacing.three, alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.three },
  quote: { gap: Spacing.one, padding: Spacing.three, borderRadius: Spacing.three },
  reasons: { gap: Spacing.two },
  reason: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1.5,
  },
  pressed: { opacity: 0.6 },
  input: {
    minHeight: 100,
    padding: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 1,
    fontSize: 16,
    textAlignVertical: 'top',
  },
  done: { gap: Spacing.three, paddingTop: Spacing.four },
});
