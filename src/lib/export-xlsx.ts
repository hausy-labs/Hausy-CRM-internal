import * as XLSX from "xlsx";
import {
  FollowUp,
  Lead,
  LeadContact,
  LeadDocument,
  LeadPayment,
  Meeting,
} from "@/types/crm";
import { formatDate, sanitizeSpreadsheetCell } from "./utils";

interface ExportParams {
  leads: Lead[];
  contacts: LeadContact[];
  documents: LeadDocument[];
  followUps: FollowUp[];
  meetings: Meeting[];
  payments?: LeadPayment[];
  filename?: string;
}

export function exportLeadsToXlsx({
  leads,
  contacts,
  documents,
  followUps,
  meetings,
  payments = [],
  filename = `hausy-leads-${new Date().toISOString().split("T")[0]}.xlsx`,
}: ExportParams) {
  const rows = leads.map((lead) => {
    const leadContacts = contacts.filter((c) => c.lead_id === lead.id);
    const primaryContact =
      leadContacts.find((c) => c.is_primary) ?? leadContacts[0];
    const allPhones = leadContacts.map((c) => c.phone_number).join(", ");

    const leadDocs = documents.filter((d) => d.lead_id === lead.id);
    const docStatus =
      leadDocs.length === 0
        ? "Not Sent"
        : leadDocs.some((d) => d.document_status === "Sent")
        ? "Sent"
        : "Pending";

    const nextFollowUp = followUps
      .filter((f) => f.lead_id === lead.id && f.status === "Pending")
      .sort((a, b) => a.due_date.localeCompare(b.due_date))[0];

    const nextMeeting = meetings
      .filter((m) => m.lead_id === lead.id && m.status === "Scheduled")
      .sort((a, b) => a.meeting_date.localeCompare(b.meeting_date))[0];

    const totalQuoted = leadDocs
      .filter((d) => d.document_type === "Quotation" && d.quote_amount)
      .reduce((sum, d) => sum + Number(d.quote_amount ?? 0), 0);

    const totalPaid = payments
      .filter((p) => p.lead_id === lead.id)
      .reduce((sum, p) => sum + Number(p.amount), 0);

    const milestonesDone = [
      lead.quote_uploaded_at,
      lead.advance_received_at,
      lead.project_completed_at,
      lead.project_handover_at,
      lead.full_payment_received_at,
    ].filter(Boolean).length;

    return {
      "Lead ID": sanitizeSpreadsheetCell(lead.lead_number),
      Company: sanitizeSpreadsheetCell(lead.company_name),
      Brand: sanitizeSpreadsheetCell(lead.brand_name ?? ""),
      Business: sanitizeSpreadsheetCell(lead.business_category_name),
      Location: sanitizeSpreadsheetCell(lead.location),
      "Primary Contact": sanitizeSpreadsheetCell(
        primaryContact?.contact_person ?? ""
      ),
      "Phone Numbers": sanitizeSpreadsheetCell(allPhones),
      "Lead Source": sanitizeSpreadsheetCell(lead.lead_source_name),
      "First Call Date": sanitizeSpreadsheetCell(
        formatDate(lead.first_contacted_at)
      ),
      "Current Status": sanitizeSpreadsheetCell(lead.lead_status),
      "Document Status": sanitizeSpreadsheetCell(docStatus),
      "Client Response": sanitizeSpreadsheetCell(lead.client_response ?? ""),
      "Rejection Reason": sanitizeSpreadsheetCell(lead.rejection_reason ?? ""),
      "Last Contact": sanitizeSpreadsheetCell(
        formatDate(lead.last_contacted_at)
      ),
      "Next Action": sanitizeSpreadsheetCell(lead.next_action ?? ""),
      "Follow-up Date": sanitizeSpreadsheetCell(
        nextFollowUp?.due_date ?? lead.next_action_date ?? ""
      ),
      "Meeting Date": sanitizeSpreadsheetCell(nextMeeting?.meeting_date ?? ""),
      "Total Quoted": sanitizeSpreadsheetCell(totalQuoted || ""),
      "Total Paid": sanitizeSpreadsheetCell(totalPaid || ""),
      "Balance Due": sanitizeSpreadsheetCell(
        totalQuoted ? Math.max(0, totalQuoted - totalPaid) : ""
      ),
      "Delivery Milestones": sanitizeSpreadsheetCell(`${milestonesDone}/5`),
      "Created Date": sanitizeSpreadsheetCell(formatDate(lead.created_at)),
    };
  });

  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Leads");
  XLSX.writeFile(workbook, filename);
}
