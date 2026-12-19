import { useEffect, useState } from 'react';
import {
  collection,
  query,
  where,
  orderBy,
  limit,
  type DocumentData,
  type Query,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { useFirestore } from './useFirestore';
import type { CryptoDeposit } from '../types';

export function useCryptoDeposits(uid: string | undefined) {
  const [queryRef, setQueryRef] = useState<Query<DocumentData, DocumentData> | undefined>();
  const [skipped, setSkipped] = useState(!uid);

  useEffect(() => {
    if (!uid) {
      setQueryRef(undefined);
      setSkipped(true);
      return;
    }
    setSkipped(false);
    setQueryRef(
      query(
        collection(db, 'crypto_deposits'),
        where('uid', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(20)
      )
    );
  }, [uid]);

  const snapshot = useFirestore<CryptoDeposit>('crypto_deposits', queryRef);
  if (skipped) {
    return { data: [], loading: false, error: null as string | null };
  }
  return snapshot;
}
