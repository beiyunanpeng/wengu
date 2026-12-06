import { useEffect, useState } from "react";

import { listSubjects } from "../api/endpoints";
import {
  toEligibleSubjectOptions,
  toSubjectOptions,
  type SubjectEligibility,
} from "./subjects";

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

export function useEligibleSubjects(eligibility: SubjectEligibility): string[] {
  const [subjects, setSubjects] = useState<string[]>([]);
  useEffect(() => {
    let active = true;
    listSubjects()
      .then((response) => {
        if (active) {
          setSubjects(toEligibleSubjectOptions(response.subjects, eligibility));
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
  }, [eligibility]);
  return subjects;
}
