import { useEffect, useState } from "react";
import axios from "axios";

export function errorMessage(error, fallback) {
  return error.response?.data?.message || fallback;
}

// Both the list and the detail endpoint return an array of questions.
export default function useQuestions(id) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
    if (id !== undefined && !/^[a-f\d]{24}$/i.test(id)) {
      setError("Question not found.");
      return;
    }

    let active = true;
    const url = id ? "/api/question/" + id : "/api/question";
    axios.get(url, { timeout: 15000 })
      .then(({ data }) => {
        if (!active) return;
        if (!Array.isArray(data)) {
          setError("Unexpected response. Check the local server and refresh.");
        } else if (id && !data.length) {
          setError("Question not found.");
        } else {
          setData(id ? data[0] : data);
        }
      })
      .catch((err) => {
        if (active) {
          setError(errorMessage(err, "Unable to load questions. Check the local server and refresh."));
        }
      });
    return () => { active = false; };
  }, [id]);

  return { data, setData, error };
}
