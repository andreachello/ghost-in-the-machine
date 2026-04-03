"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { Employee } from "@/types/employee";
import type { Signal } from "@/types/signal";
import type { Payment } from "@/types/payment";
import type { AgentDecision } from "@/types/decision";

// --- Store API routes (we'll add a unified store endpoint) ---

export function useEmployees() {
  return useQuery<Employee[]>({
    queryKey: ["employees"],
    queryFn: async () => {
      const res = await fetch("/api/store/employees");
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 10000,
  });
}

export function useSignals() {
  return useQuery<Signal[]>({
    queryKey: ["signals"],
    queryFn: async () => {
      const res = await fetch("/api/store/signals");
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 5000,
  });
}

export function usePayments() {
  return useQuery<Payment[]>({
    queryKey: ["payments"],
    queryFn: async () => {
      const res = await fetch("/api/store/payments");
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 5000,
  });
}

export function useDecisions() {
  return useQuery<AgentDecision[]>({
    queryKey: ["decisions"],
    queryFn: async () => {
      const res = await fetch("/api/store/decisions");
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 5000,
  });
}

export function useApprovals() {
  return useQuery<
    Array<{
      decision: AgentDecision;
      payment: Payment | null;
      employee: Employee | null;
    }>
  >({
    queryKey: ["approvals"],
    queryFn: async () => {
      const res = await fetch("/api/payments/approve");
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 5000,
  });
}

export function useNotifications() {
  return useQuery<
    Array<{
      id: string;
      type: string;
      title: string;
      message: string;
      timestamp: number;
      read: boolean;
    }>
  >({
    queryKey: ["notifications"],
    queryFn: async () => {
      const res = await fetch("/api/store/notifications");
      if (!res.ok) return [];
      return res.json();
    },
    refetchInterval: 5000,
  });
}

export function useSendSignal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      targetSubdomain: string;
      type: string;
      data?: Record<string, unknown>;
    }) => {
      const res = await fetch("/api/signals/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed to send signal");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["signals"] });
      queryClient.invalidateQueries({ queryKey: ["decisions"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["agent-status"] });
    },
  });
}

export function useApprovePayment() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      decisionId: string;
      approverAddress?: string;
    }) => {
      const res = await fetch("/api/payments/approve", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed to approve");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["approvals"] });
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["agent-status"] });
    },
  });
}

export function useRegisterEmployee() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (body: {
      parentDomain: string;
      label: string;
      address: string;
      role: string;
      type: string;
      payStructure: string;
      payRate: number;
      payCurrency: string;
      jurisdiction: string;
      startDate: string;
    }) => {
      const res = await fetch("/api/store/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error("Failed to register");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["employees"] });
    },
  });
}
