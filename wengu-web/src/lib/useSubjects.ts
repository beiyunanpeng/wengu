import { useEffect, useState } from "react";

import { listSubjects } from "../api/endpoints";
import { toSubjectOptions } from "./subjects";

export function useSubjects(): string[] {
  const [subjects, setSubjects] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    listSubjects()
      .then((response) => {
        if (active) {
          setSubjects(toSubjectOptions(response.subjects));
        }
      })
      .catch(() => {
        if (active) {
          setSubjects([]);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  return subjects;
}
