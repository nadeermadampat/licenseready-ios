import { useState } from 'react';

import { pack } from '@/content';
import { setDevUnlocked, useAppSettings } from '@/state/app-settings';

/**
 * Purchases, STAND-IN VERSION for the browser preview and Expo Go.
 *
 * RevenueCat (react-native-purchases) needs native code, so the real store arrives with the
 * Mac / development build in Sprint S3. Swap this file's internals then and keep the same
 * `usePurchases()` shape, so no screen changes:
 *   isPro    = customerInfo.entitlements.active['tx_lah'] != null
 *   buy()    = Purchases.purchasePackage(offering.availablePackages[0])
 *   restore()= Purchases.restorePurchases()
 *   price    = the package's product.priceString (localised)
 *
 * Until then, in development builds "Buy" flips a local test unlock (also in Settings →
 * Developer). Release builds without RevenueCat refuse to sell, so this can't ship by mistake.
 */
export const PRODUCT_ID = pack.iapProductId;
/** Shown until the store returns the localised price. Early-access price (EXECUTION_PLAN D5). */
export const FALLBACK_PRICE = '$14.99';
export const IS_STAND_IN = true;

export type PurchaseState = {
  isPro: boolean;
  ready: boolean;
  price: string;
  busy: boolean;
  /** Last error or confirmation to show under the buttons. */
  message: string | null;
  buy: () => Promise<boolean>;
  restore: () => Promise<boolean>;
};

export function usePurchases(): PurchaseState {
  const settings = useAppSettings();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = async (action: 'buy' | 'restore') => {
    setBusy(true);
    setMessage(null);
    try {
      await new Promise((r) => setTimeout(r, 400)); // feels like a store round-trip
      if (!__DEV__) {
        setMessage('Purchases are not available in this build yet.');
        return false;
      }
      if (action === 'buy') {
        setDevUnlocked(true);
        setMessage('Test unlock applied (development build only, no money involved).');
        return true;
      }
      setMessage(
        settings.devUnlocked
          ? 'Your purchase is active.'
          : 'No previous purchase found. (Test store: use Buy to unlock.)',
      );
      return settings.devUnlocked;
    } finally {
      setBusy(false);
    }
  };

  return {
    isPro: settings.devUnlocked,
    ready: settings.loaded,
    price: FALLBACK_PRICE,
    busy,
    message,
    buy: () => run('buy'),
    restore: () => run('restore'),
  };
}
