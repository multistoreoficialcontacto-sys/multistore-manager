import { useCallback, useEffect, useState } from "react";
import { brandRepository } from "../repositories/brandRepository";

export function useBrands(ownerId) {
  const [brands, setBrands] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const refresh = useCallback(async () => {
    if (!ownerId) return;
    setLoading(true);
    setError("");
    try {
      setBrands(await brandRepository.getAllByOwner(ownerId));
    } catch (err) {
      setError(err.message || "No se pudieron cargar las marcas.");
    } finally {
      setLoading(false);
    }
  }, [ownerId]);

  useEffect(() => { refresh(); }, [refresh]);
  return { brands, loading, error, refresh };
}
