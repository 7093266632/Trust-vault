// Phase 1 Frontend Demonstration Data
// NOTE: This data exists strictly for Phase 1 UI demonstration.
// None of these entries are persisted to or fabricated inside the MongoDB AuditLog collection.

export const SAMPLE_USER = {
  id: 'usr_phase1_demo',
  name: 'Elena Vance',
  email: 'elena.vance@trustvault.io',
  role: 'Security Lead',
  organization: 'Northstar Financial Systems',
  createdAt: '2026-09-14T09:30:00Z',
};

export const INITIAL_MY_DOCUMENTS = [
  {
    id: 'doc-101',
    name: 'Q4_Zero_Trust_Architecture_Review.pdf',
    fileType: 'PDF',
    mimeType: 'application/pdf',
    sizeBytes: 2485120,
    uploadedAt: '2026-12-05T14:22:00Z',
    owner: 'Elena Vance',
    sharingStatus: 'Private',
    sharedWithCount: 0,
  },
  {
    id: 'doc-102',
    name: 'SOC2_TypeII_Compliance_Checklist.xlsx',
    fileType: 'XLSX',
    mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    sizeBytes: 842100,
    uploadedAt: '2026-12-04T10:15:00Z',
    owner: 'Elena Vance',
    sharingStatus: 'Shared',
    sharedWithCount: 2,
  },
  {
    id: 'doc-103',
    name: 'Incident_Response_Playbook_v3.docx',
    fileType: 'DOCX',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    sizeBytes: 1524000,
    uploadedAt: '2026-12-02T17:45:00Z',
    owner: 'Elena Vance',
    sharingStatus: 'Shared',
    sharedWithCount: 1,
  },
  {
    id: 'doc-104',
    name: 'Board_Risk_Briefing_2027.pdf',
    fileType: 'PDF',
    mimeType: 'application/pdf',
    sizeBytes: 4120000,
    uploadedAt: '2026-11-29T08:05:00Z',
    owner: 'Elena Vance',
    sharingStatus: 'Private',
    sharedWithCount: 0,
  },
  {
    id: 'doc-105',
    name: 'Encryption_Key_Rotation_Policy.pdf',
    fileType: 'PDF',
    mimeType: 'application/pdf',
    sizeBytes: 615400,
    uploadedAt: '2026-11-24T12:10:00Z',
    owner: 'Elena Vance',
    sharingStatus: 'Private',
    sharedWithCount: 0,
  },
];

export const INITIAL_SHARED_WITH_ME = [
  {
    id: 'swm-201',
    name: 'Vendor_Security_Assessment_2026.pdf',
    fileType: 'PDF',
    sizeBytes: 1980400,
    sharedBy: 'Marcus Chen (marcus.chen@northstar.io)',
    permission: 'Download',
    sharedAt: '2026-12-06T11:30:00Z',
  },
  {
    id: 'swm-202',
    name: 'Executive_Compensation_Audit_Draft.pdf',
    fileType: 'PDF',
    sizeBytes: 930200,
    sharedBy: 'Priya Nair (priya.nair@northstar.io)',
    permission: 'View',
    sharedAt: '2026-12-05T16:40:00Z',
  },
  {
    id: 'swm-203',
    name: 'Cloud_IAM_Permission_Matrix.csv',
    fileType: 'CSV',
    sizeBytes: 245000,
    sharedBy: 'Daniel Brooks (daniel.brooks@northstar.io)',
    permission: 'Download',
    sharedAt: '2026-12-03T09:20:00Z',
  },
  {
    id: 'swm-204',
    name: 'Merger_Due_Diligence_Summary.docx',
    fileType: 'DOCX',
    sizeBytes: 1185000,
    sharedBy: 'Sophia Alvarez (sophia.alvarez@legalvault.co)',
    permission: 'View',
    sharedAt: '2026-11-30T15:05:00Z',
  },
];

export const INITIAL_SHARE_RECORDS = [
  {
    id: 'shr-301',
    documentId: 'doc-102',
    documentName: 'SOC2_TypeII_Compliance_Checklist.xlsx',
    recipientEmail: 'auditor@kpmg-partner.example',
    permission: 'Download',
    status: 'Active',
    sharedAt: '2026-12-04T10:30:00Z',
  },
  {
    id: 'shr-302',
    documentId: 'doc-102',
    documentName: 'SOC2_TypeII_Compliance_Checklist.xlsx',
    recipientEmail: 'marcus.chen@northstar.io',
    permission: 'View',
    status: 'Active',
    sharedAt: '2026-12-04T11:12:00Z',
  },
  {
    id: 'shr-303',
    documentId: 'doc-103',
    documentName: 'Incident_Response_Playbook_v3.docx',
    recipientEmail: 'soc-oncall@northstar.io',
    permission: 'View',
    status: 'Active',
    sharedAt: '2026-12-02T18:00:00Z',
  },
  {
    id: 'shr-304',
    documentId: 'doc-104',
    documentName: 'Board_Risk_Briefing_2027.pdf',
    recipientEmail: 'contractor.temp@external.example',
    permission: 'View',
    status: 'Revoked',
    sharedAt: '2026-11-29T09:00:00Z',
    revokedAt: '2026-11-30T14:20:00Z',
  },
];

export const SAMPLE_AUDIT_LOGS = [
  {
    id: 'aud-401',
    actor: 'elena.vance@trustvault.io',
    action: 'DOCUMENT_UPLOADED',
    documentName: 'Q4_Zero_Trust_Architecture_Review.pdf',
    timestamp: '2026-12-05T14:22:00Z',
    status: 'Success',
    detail: 'Stored privately by default (UI sample event)',
  },
  {
    id: 'aud-402',
    actor: 'auditor@kpmg-partner.example',
    action: 'DOCUMENT_DOWNLOADED',
    documentName: 'SOC2_TypeII_Compliance_Checklist.xlsx',
    timestamp: '2026-12-05T09:41:00Z',
    status: 'Success',
    detail: 'Download permission verified (UI sample event)',
  },
  {
    id: 'aud-403',
    actor: 'contractor.temp@external.example',
    action: 'ACCESS_DENIED',
    documentName: 'Board_Risk_Briefing_2027.pdf',
    timestamp: '2026-12-04T18:10:00Z',
    status: 'Blocked',
    detail: 'Access attempted after share revocation (UI sample event)',
  },
  {
    id: 'aud-404',
    actor: 'elena.vance@trustvault.io',
    action: 'SHARE_CREATED',
    documentName: 'Incident_Response_Playbook_v3.docx',
    timestamp: '2026-12-02T18:00:00Z',
    status: 'Success',
    detail: 'Granted View-only access to soc-oncall@northstar.io',
  },
  {
    id: 'aud-405',
    actor: 'elena.vance@trustvault.io',
    action: 'SHARE_REVOKED',
    documentName: 'Board_Risk_Briefing_2027.pdf',
    timestamp: '2026-11-30T14:20:00Z',
    status: 'Revoked',
    detail: 'Immediately invalidated share for contractor.temp@external.example',
  },
  {
    id: 'aud-406',
    actor: 'priya.nair@northstar.io',
    action: 'DOCUMENT_VIEWED',
    documentName: 'Executive_Compensation_Audit_Draft.pdf',
    timestamp: '2026-12-05T16:45:00Z',
    status: 'Success',
    detail: 'In-browser view session recorded (UI sample event)',
  },
];

export const SAMPLE_RECENT_ACTIVITIES = [
  {
    id: 'act-1',
    title: 'Uploaded private document',
    description: 'Q4_Zero_Trust_Architecture_Review.pdf set to Private by default',
    time: '2 hours ago',
    type: 'upload',
  },
  {
    id: 'act-2',
    title: 'Received shared file',
    description: 'Marcus Chen shared Vendor_Security_Assessment_2026.pdf (Download)',
    time: 'Yesterday',
    type: 'receive',
  },
  {
    id: 'act-3',
    title: 'Revoked external access',
    description: 'Removed contractor.temp@external.example from Board_Risk_Briefing_2027.pdf',
    time: '3 days ago',
    type: 'revoke',
  },
  {
    id: 'act-4',
    title: 'Granted view-only permission',
    description: 'SOC on-call team granted View access to Incident_Response_Playbook_v3.docx',
    time: '4 days ago',
    type: 'share',
  },
];

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const units = ['KB', 'MB', 'GB'];
  let value = bytes / 1024;
  let unitIndex = 0;
  while (value >= 1024 && unitIndex < units.length - 1) {
    value /= 1024;
    unitIndex += 1;
  }
  return `${value.toFixed(value >= 10 ? 1 : 2)} ${units[unitIndex]}`;
}

export function formatDateTime(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
