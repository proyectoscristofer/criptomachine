import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { UseShopExtraModal } from '../components/UseShopExtraModal';
import type { ShopExtraId } from '../config/shopExtrasCatalog';

interface ShopExtraActivationContextValue {
  showShopExtraActivation: (extraId: ShopExtraId) => void;
}

const ShopExtraActivationContext = createContext<ShopExtraActivationContextValue | null>(null);

export const ShopExtraActivationProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [extraId, setExtraId] = useState<ShopExtraId | null>(null);

  const showShopExtraActivation = useCallback((id: ShopExtraId) => {
    setExtraId(id);
  }, []);

  const value = useMemo(
    () => ({ showShopExtraActivation }),
    [showShopExtraActivation]
  );

  return (
    <ShopExtraActivationContext.Provider value={value}>
      {children}
      <UseShopExtraModal extraId={extraId} onClose={() => setExtraId(null)} />
    </ShopExtraActivationContext.Provider>
  );
};

export function useShopExtraActivation(): ShopExtraActivationContextValue {
  const ctx = useContext(ShopExtraActivationContext);
  if (!ctx) {
    throw new Error('useShopExtraActivation must be used within ShopExtraActivationProvider');
  }
  return ctx;
}
