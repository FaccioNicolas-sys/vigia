export type CategoryId = 'rrhh' | 'flota' | 'habilitaciones' | 'contratos';

export type Role = 'admin' | 'operativo' | 'auditoria';

export type ItemStatus = 'expired' | 'critical' | 'upcoming' | 'ok';

export type CurrencyCode = 'ARS' | 'USD';

export type NotificationChannel = 'email' | 'whatsapp' | 'webhook';

export interface Company {
  id: string;
  name: string;
  industry: string;
  cuit?: string;
  currency: CurrencyCode;
  initials: string;
  logoColor: string;
  notificationsEnabled: boolean;
  webhookUrl: string;
  adminEmail: string;
  adminPassword: string;
  responsibleName: string;
  enabledCategories: CategoryId[];
  isDemo?: boolean;
  createdAt: string;
}

export interface TeamMember {
  id: string;
  company_id: string;
  name: string;
  email: string;
  phone?: string;
  role: Role;
  department: string;
  active: boolean;
  createdAt: string;
}

export interface AttachmentMeta {
  name: string;
  size: number;
  type: string;
  uploadedAt: string;
  dataUrl?: string;
  previewOmitted?: boolean;
}

export interface DocumentHistoryEntry {
  id: string;
  archivedAt: string;
  archivedBy: string;
  issueDate: string;
  dueDate: string;
  notes?: string;
  attachment?: AttachmentMeta;
  source: 'manual_renewal' | 'external_portal' | 'initial_edit';
}

export interface ComplianceItem {
  id: string;
  company_id: string;
  title: string;
  category: CategoryId;
  entityName: string;
  issueDate: string;
  dueDate: string;
  autoRenewal: boolean;
  autoRenewalNoticeDays: number;
  estimatedCost: number;
  ownerName: string;
  ownerEmail: string;
  ownerPhone?: string;
  notes?: string;
  attachment?: AttachmentMeta;
  history: DocumentHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface AutomationRule {
  id: string;
  company_id: string;
  category: CategoryId;
  enabled: boolean;
  daysBefore: number[];
  postDueEscalationDays: number;
  channels: NotificationChannel[];
  ccManagement: boolean;
  managementEmail: string;
  updatedAt: string;
}

export interface AutomationLog {
  id: string;
  company_id: string;
  itemId?: string;
  itemTitle: string;
  category?: CategoryId;
  channel: NotificationChannel;
  triggerLabel: string;
  recipient: string;
  subject: string;
  messagePreview: string;
  whatsappPhone?: string;
  webhookPayload?: string;
  status: 'programada' | 'enviada' | 'simulada';
  createdAt: string;
}

export type UploadRequestStatus = 'pendiente_envio' | 'pendiente_revision' | 'aprobado' | 'rechazado';

export interface ExternalSubmission {
  submittedAt: string;
  submittedByName: string;
  submittedByContact?: string;
  newIssueDate?: string;
  newDueDate: string;
  notes?: string;
  attachment: AttachmentMeta;
}

export interface UploadRequest {
  id: string;
  company_id: string;
  token: string;
  itemId: string;
  itemTitle: string;
  entityName: string;
  category: CategoryId;
  currentDueDate: string;
  recipientName: string;
  recipientEmail?: string;
  recipientPhone?: string;
  instructions?: string;
  status: UploadRequestStatus;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  submission?: ExternalSubmission;
  reviewedBy?: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface SessionState {
  companyId: string;
  activeRole: Role;
  userEmail: string;
  userName: string;
}

export type ToastVariant = 'success' | 'warning' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

export interface ServiceResult<T = void> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface DatabaseState {
  seedVersion?: number;
  companies: Company[];
  teamMembers: TeamMember[];
  items: ComplianceItem[];
  automationRules: AutomationRule[];
  automationLogs: AutomationLog[];
  uploadRequests: UploadRequest[];
}
