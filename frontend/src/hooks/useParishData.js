import { useState, useEffect } from "react";
import Papa from "papaparse";

function parseCSV(url) {
  return new Promise((resolve, reject) => {
    Papa.parse(url, {
      download: true,
      header: true,
      dynamicTyping: true,
      skipEmptyLines: true,
      complete: (results) => resolve(results.data),
      error: reject,
    });
  });
}

export function useParishData() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    async function load() {
      try {
        const [master, scores, recommendations] = await Promise.all([
          parseCSV("/data/master_parish_data.csv"),
          parseCSV("/data/parish_scores.csv"),
          parseCSV("/data/parish_recommendations.csv"),
        ]);

        const scoresMap = Object.fromEntries(scores.map((r) => [r.parish, r]));
        const recsMap = Object.fromEntries(recommendations.map((r) => [r.parish, r]));

        const merged = master.map((row) => ({
          ...row,
          ...(scoresMap[row.parish] || {}),
          ...(recsMap[row.parish] || {}),
        }));

        merged.sort((a, b) => a.parish.localeCompare(b.parish));
        setData(merged);
      } catch (e) {
        setError(e);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  return { data, loading, error };
}
