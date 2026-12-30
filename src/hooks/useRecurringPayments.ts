"use client";

import { useCallback, useEffect, useState } from "react";

import { listRecurringPayments } from "@/lib/actions/recurring";
import type { Area, RecurringPayment } from "@/lib/types";

/** TK-0010: Wiederkehrende Zahlungen eines Bereichs laden. */
export function useRecurringPayments(area: Area) {
  const [payments, setPayments] = useState<RecurringPayment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    setError(null);
    try {
      setPayments(await listRecurringPayments(area));
    } catch {
      setError("Wiederkehrende Zahlungen konnten nicht geladen werden.");
    } finally {
      setLoading(false);
    }
  }, [area]);

  useEffect(() => { refetch(); }, [refetch]);

  return { payments, loading, error, refetch };
}
