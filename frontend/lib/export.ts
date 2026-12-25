import { CaseItem, RoleCode, UserPersona } from './types';
import { getVisibleCases } from './permissions';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Generates permission-filtered CSV export (PERMISSIONS.md)
 * Strictly removes unauthorized W6 records before serialization.
 */
export function buildAuthorizedCsv(
  user: UserPersona,
  activeRole: RoleCode,
  allCases: CaseItem[]
): { filename: string; content: string; recordCount: number } {
  const visible = getVisibleCases(user, activeRole, allCases);
  const headers = [
    'Reference',
    'Category',
    'Letter Type',
    'Subject',
    'Status',
    'Timeliness',
    'Current Step',
    'Owner',
    'Assignee',
    'Custodian',
    'Due Date Target',
    'Revision',
  ];

  const rows = visible.map((c) => [
    c.reference,
    c.categoryCode,
    c.letterTypeName,
    c.subject,
    c.status,
    c.timeliness,
    c.currentStepLabel,
    c.ownerName,
    c.assigneeName,
    c.custodianName,
    c.dueDateTarget,
    c.revision,
  ]);

  const auditHeader = [
    `# TUGON Authorized Export`,
    `# Exported By: ${user.fullName} (${activeRole})`,
    `# Office Scope: ${user.officeName}`,
    `# Exported At: ${new Date().toISOString()}`,
    `# Record Count: ${visible.length} (permission-filtered)`,
  ].join('\n');

  const csvBody = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');

  return {
    filename: `tugon-export-${activeRole}-${new Date().toISOString().slice(0, 10)}.csv`,
    content: `${auditHeader}\n${csvBody}\n`,
    recordCount: visible.length,
  };
}

export function buildAuthorizedJson(
  user: UserPersona,
  activeRole: RoleCode,
  allCases: CaseItem[]
): { filename: string; content: string; recordCount: number } {
  const visible = getVisibleCases(user, activeRole, allCases);
  const payload = {
    exportMetadata: {
      system: 'TUGON',
      exportedBy: user.fullName,
      activeRole,
      officeScope: user.officeName,
      exportedAt: new Date().toISOString(),
      recordCount: visible.length,
      w6Filtered: true,
    },
    records: visible.map((c) => ({
      reference: c.reference,
      categoryCode: c.categoryCode,
      letterTypeName: c.letterTypeName,
      subject: c.subject,
      status: c.status,
      timeliness: c.timeliness,
      currentStepLabel: c.currentStepLabel,
      ownerName: c.ownerName,
      assigneeName: c.assigneeName,
      custodianName: c.custodianName,
      dueDateOriginal: c.dueDateOriginal,
      dueDateTarget: c.dueDateTarget,
      revision: c.revision,
    })),
  };

  return {
    filename: `tugon-export-${activeRole}-${new Date().toISOString().slice(0, 10)}.json`,
    content: JSON.stringify(payload, null, 2),
    recordCount: visible.length,
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
