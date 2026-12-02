import { useMemo, useState } from 'react';
import { FlatList, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { glossary, pack, type GlossaryTerm } from '@/content';
import { useTheme } from '@/hooks/use-theme';

const topicName = new Map(pack.blueprint.map((b) => [b.code, b.topic]));

/** Searchable key terms (free). Matches the term first, then the definition. */
export default function GlossaryScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState('');

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...glossary];
    const inTerm = glossary.filter((t) => t.term.toLowerCase().includes(q));
    const inDefinition = glossary.filter(
      (t) => !t.term.toLowerCase().includes(q) && t.definition.toLowerCase().includes(q),
    );
    return [...inTerm, ...inDefinition];
  }, [query]);

  return (
    <ThemedView style={styles.screen}>
      <FlatList
        data={results}
        keyExtractor={(t) => t.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.five }]}
        ListHeaderComponentStyle={styles.header}
        ListHeaderComponent={
          <View style={styles.column}>
            <TextInput
              accessibilityLabel="Search key terms"
              value={query}
              onChangeText={setQuery}
              placeholder={`Search ${glossary.length} terms`}
              placeholderTextColor={theme.textSecondary}
              autoCorrect={false}
              clearButtonMode="while-editing"
              returnKeyType="search"
              style={[
                styles.search,
                { color: theme.text, backgroundColor: theme.backgroundElement },
              ]}
            />
            <ThemedText type="small" themeColor="textSecondary" accessibilityLiveRegion="polite">
              {query ? `${results.length} match${results.length === 1 ? '' : 'es'}` : ''}
            </ThemedText>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.column}>
            <ThemedText themeColor="textSecondary">
              {glossary.length ? 'No terms match your search.' : 'Key terms are coming soon.'}
            </ThemedText>
          </View>
        }
        renderItem={({ item }) => <TermCard term={item} />}
      />
    </ThemedView>
  );
}

function TermCard({ term }: { term: GlossaryTerm }) {
  return (
    <View style={styles.column}>
      <ThemedView type="backgroundElement" style={styles.card}>
        <ThemedText type="smallBold">{term.term}</ThemedText>
        <ThemedText type="small">{term.definition}</ThemedText>
        <ThemedText type="small" themeColor="textSecondary">
          {topicName.get(term.topic) ?? term.topic}
        </ThemedText>
      </ThemedView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  content: { padding: Spacing.three, gap: Spacing.two, alignItems: 'center' },
  header: { width: '100%', alignItems: 'center' },
  column: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.two },
  search: {
    minHeight: 44,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    fontSize: 16,
  },
  card: { gap: Spacing.one, padding: Spacing.three, borderRadius: Spacing.three },
});
