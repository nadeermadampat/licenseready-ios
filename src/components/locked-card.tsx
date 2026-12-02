import { useRouter } from 'expo-router';

import { Button } from '@/components/button';
import { Card } from '@/components/screen';
import { ThemedText } from '@/components/themed-text';
import { usePurchases } from '@/purchases';

/** Explains a paid feature and opens the paywall. */
export function LockedCard({ title, body }: { title: string; body: string }) {
  const router = useRouter();
  const { price } = usePurchases();
  return (
    <Card>
      <ThemedText type="smallBold">🔒 {title}</ThemedText>
      <ThemedText type="small" themeColor="textSecondary">
        {body}
      </ThemedText>
      <Button title={`Unlock full access · ${price}`} onPress={() => router.push('/paywall')} />
    </Card>
  );
}
