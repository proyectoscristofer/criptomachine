import type { CryptoDepositAsset, CryptoDepositAssetStored } from '../../types';
import binanceIcon from '../../assets/crypto/binance.png';
import bitcoinIcon from '../../assets/crypto/bitcoin.png';

type NetworkIconId = CryptoDepositAsset | CryptoDepositAssetStored | 'USDT';

const ICONS: Record<string, string> = {
  USDT_BSC: binanceIcon,
  USDT: binanceIcon,
  USDT_TRC20: binanceIcon,
  TRX: binanceIcon,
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
    USDT_BSC: 'Binance Smart Chain',
    USDT: 'Binance Smart Chain',
    USDT_TRC20: 'Binance Smart Chain',
    TRX: 'Binance Smart Chain',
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
