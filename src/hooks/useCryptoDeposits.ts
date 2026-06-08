import { useEffect, useState } from 'react';
import { collection, query, where, orderBy, limit } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useFirestore } from './useFirestore';
import type { CryptoDeposit } from '../types';

export function useCryptoDeposits(uid: string | undefined) {
  const [queryRef, setQueryRef] = useState<ReturnType<typeof query> | undefined>();

  useEffect(() => {
    if (!uid) {
      setQueryRef(undefined);
      return;
    }
    setQueryRef(
      query(
        collection(db, 'crypto_deposits'),
        where('uid', '==', uid),
        orderBy('createdAt', 'desc'),
        limit(20)
      )
    );
  }, [uid]);

  return useFirestore<CryptoDeposit>('crypto_deposits', queryRef);
}
