import { useCallback, useEffect, useState } from "react";
import api from "./api";

export default function useDashboard() {
  const [state, setState] = useState({ data: null, loading: true, error: "" });

  const load = useCallback(async () => {
    setState((s) => ({ ...s, loading: true, error: "" }));
    try {
      const { data } = await api.get("/dashboard");
      setState({ data, loading: false, error: "" });
    } catch {
      setState({ data: null, loading: false, error: "Data dashboard gagal dimuat." });
    }
  }, []);

  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load };
}