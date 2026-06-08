import React from 'react';
import type { CryptoDepositAsset } from '../../types';
import binanceIcon from '../../assets/crypto/binance.png';
import tronIcon from '../../assets/crypto/tron.png';
import bitcoinIcon from '../../assets/crypto/bitcoin.png';

type NetworkIconId = CryptoDepositAsset | 'USDT';

const ICONS: Record<string, string> = {
  TRX: tronIcon,
  USDT_BSC: binanceIcon,
  USDT_TRC20: tronIcon,
  USDT: tronIcon,
  BTC: bitcoinIcon,
};

interface CryptoNetworkIconProps {
  assetId: NetworkIconId;
  size?: number;
  className?: string;
  alt?: string;
}

export function CryptoNetworkIcon({
  assetId,
  size = 40,
  className = '',
  alt,
}: CryptoNetworkIconProps) {
  const src = ICONS[assetId];
  if (!src) return null;

  const labels: Record<string, string> = {
    TRX: 'Tron',
    USDT_BSC: 'Binance Smart Chain',
    USDT_TRC20: 'Tron',
    USDT: 'Tron',
    BTC: 'Bitcoin',
  };

  return (
    <img
      src={src}
      alt={alt ?? labels[assetId] ?? 'Crypto'}
      width={size}
      height={size}
      className={`rounded-full object-cover shrink-0 ${className}`}
      draggable={false}
    />
  );
}
