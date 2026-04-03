"use client";

import { useState, useEffect, useCallback } from "react";

interface Organization {
  domain: string;
  name: string;
  createdAt: string;
}

const STORAGE_KEY = "agentic-payroll-org";

export function useOrganization() {
  const [org, setOrg] = useState<Organization | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        setOrg(JSON.parse(stored));
      } catch {
        localStorage.removeItem(STORAGE_KEY);
      }
    }
    setIsReady(true);
  }, []);

  const setOrganization = useCallback((domain: string) => {
    const cleaned = domain.toLowerCase().trim();
    const name = cleaned.replace(/\.eth$/, "");
    const fullDomain = cleaned.endsWith(".eth") ? cleaned : `${cleaned}.eth`;
    const newOrg: Organization = {
      domain: fullDomain,
      name,
      createdAt: new Date().toISOString(),
    };
    setOrg(newOrg);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(newOrg));
  }, []);

  const clearOrganization = useCallback(() => {
    setOrg(null);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { org, isReady, setOrganization, clearOrganization };
}
