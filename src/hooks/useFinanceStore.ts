import { useState, useEffect, useCallback } from 'react';
import { FinanceEntry } from '@/types/finance';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, query, addDoc, updateDoc, deleteDoc, doc } from 'firebase/firestore';

export function useFinanceStore() {
  const [entries, setEntries] = useState<FinanceEntry[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Escuta em tempo real a coleção 'entries' sem filtros de usuário
    const q = query(collection(db, 'entries'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const docs = snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          date: data.date,
          description: data.description,
          type: data.type,
          totalAmount: data.totalAmount,
          installments: data.installments,
        } as FinanceEntry;
      });
      
      // Ordenar por data em memória
      setEntries(docs.sort((a, b) => a.date.localeCompare(b.date)));
      setLoading(false);
    }, (error) => {
      console.error("Erro ao carregar dados do Firebase:", error);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const addEntry = useCallback(async (entry: Omit<FinanceEntry, 'id'>) => {
    try {
      await addDoc(collection(db, 'entries'), {
        ...entry,
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error("Erro ao adicionar entrada:", error);
    }
  }, []);

  const updateEntry = useCallback(async (id: string, updates: Partial<Omit<FinanceEntry, 'id'>>) => {
    try {
      await updateDoc(doc(db, 'entries', id), updates);
    } catch (error) {
      console.error("Erro ao atualizar entrada:", error);
    }
  }, []);

  const deleteEntry = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'entries', id));
    } catch (error) {
      console.error("Erro ao deletar entrada:", error);
    }
  }, []);

  return { entries, loading, addEntry, updateEntry, deleteEntry };
}


