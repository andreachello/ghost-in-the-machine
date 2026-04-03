import type { AgentDecision } from "@/types/decision";
import type { Employee } from "@/types/employee";
import type { Payment } from "@/types/payment";

/**
 * In-memory store for the agent's runtime state.
 * In production, replace with a database.
 */
class AgentStore {
  private decisions: AgentDecision[] = [];
  private approvalQueue: AgentDecision[] = [];
  private payments: Payment[] = [];
  private employees: Employee[] = [];
  private notifications: Notification[] = [];

  // Decisions
  addDecision(decision: AgentDecision): void {
    this.decisions.push(decision);
  }

  getDecisions(): AgentDecision[] {
    return [...this.decisions];
  }

  getDecisionById(id: string): AgentDecision | undefined {
    return this.decisions.find((d) => d.id === id);
  }

  updateDecision(id: string, update: Partial<AgentDecision>): void {
    const idx = this.decisions.findIndex((d) => d.id === id);
    if (idx !== -1) {
      this.decisions[idx] = { ...this.decisions[idx], ...update };
    }
  }

  // Approval queue
  addToApprovalQueue(decision: AgentDecision): void {
    this.approvalQueue.push(decision);
  }

  getPendingApprovals(): AgentDecision[] {
    return this.approvalQueue.filter(
      (d) => d.action === "hold" || d.action === "escalate"
    );
  }

  removeFromApprovalQueue(decisionId: string): void {
    const idx = this.approvalQueue.findIndex((d) => d.id === decisionId);
    if (idx !== -1) {
      this.approvalQueue.splice(idx, 1);
    }
  }

  // Payments
  addPayment(payment: Payment): void {
    this.payments.push(payment);
  }

  getPayments(): Payment[] {
    return [...this.payments];
  }

  getPaymentsByEmployee(subdomain: string): Payment[] {
    return this.payments.filter((p) => p.employeeSubdomain === subdomain);
  }

  updatePayment(id: string, update: Partial<Payment>): void {
    const idx = this.payments.findIndex((p) => p.id === id);
    if (idx !== -1) {
      this.payments[idx] = { ...this.payments[idx], ...update };
    }
  }

  // Employees (cache of ENS data for faster lookups)
  setEmployees(employees: Employee[]): void {
    this.employees = employees;
  }

  addEmployee(employee: Employee): void {
    const idx = this.employees.findIndex(
      (e) => e.subdomain === employee.subdomain
    );
    if (idx !== -1) {
      this.employees[idx] = employee;
    } else {
      this.employees.push(employee);
    }
  }

  getEmployees(): Employee[] {
    return [...this.employees];
  }

  getEmployeeBySubdomain(subdomain: string): Employee | undefined {
    return this.employees.find((e) => e.subdomain === subdomain);
  }

  // Notifications
  addNotification(notification: Notification): void {
    this.notifications.push(notification);
  }

  getNotifications(): Notification[] {
    return [...this.notifications];
  }
}

interface Notification {
  id: string;
  type: "info" | "warning" | "approval_needed" | "payment_executed";
  title: string;
  message: string;
  decisionId?: string;
  timestamp: number;
  read: boolean;
}

// Singleton
export const store = new AgentStore();
