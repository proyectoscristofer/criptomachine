import { useEffect, useState } from 'react';
import { db } from '../config/firebase';
import {
  collection,
  onSnapshot,
  type Query,
  type DocumentData,
} from 'firebase/firestore';

export const useFirestore = <T extends DocumentData>(
  collectionName: string,
  queryConstraint?: Query<DocumentData>
) => {
  const [data, setData] = useState<T[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!queryConstraint) {
      const collectionRef = collection(db, collectionName);
      const unsubscribe = onSnapshot(
        collectionRef,
        (snapshot) => {
          const docs = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          } as unknown as T));
          setData(docs);
          setLoading(false);
        },
        (error) => {
          setError(error.message);
          setLoading(false);
        }
      );
      return () => unsubscribe();
    } else {
      const unsubscribe = onSnapshot(
        queryConstraint,
        (snapshot) => {
          const docs = snapshot.docs.map((doc) => ({
            id: doc.id,
            ...doc.data(),
          } as unknown as T));
          setData(docs);
          setLoading(false);
        },
        (error) => {
          setError(error.message);
          setLoading(false);
        }
      );
      return () => unsubscribe();
    }
  }, [collectionName, queryConstraint]);

  return { data, loading, error };
};
