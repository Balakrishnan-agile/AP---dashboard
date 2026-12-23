import type { TourStep } from "./components/Tour";

export const TOUR_STEPS: Record<string, TourStep[]> = {
  "Dashboard": [
    { title: "Your fund at a glance", text: "The four cards show the bank balance, what is still owed, the net position and what is overdue." },
    { title: "When bills are due", text: "The donut and the list show how much is due in each time band, from overdue to over 90 days." },
    { title: "Ageing and next 14 days", text: "Ageing shows how old unpaid bills are. The chart shows payments due each day. Hover a bar to see the vendors." },
    { title: "Oldest bills first", text: "The table lists the eight oldest unpaid bills, so you can chase them first." },
  ],
  "Bank Accounts": [
    { title: "Bank balances", text: "Each row is a bank account. The total at the top is the sum of all balances." },
    { title: "Keep balances current", text: "Balances are entered by hand from the bank statement. Update them after payments." },
  ],
  "Pending Bills": [
    { title: "Bills still to pay", text: "Every bill that has not been paid yet, with its due date and status." },
    { title: "Pay a bill", text: "Use Pay to record a payment. Edit changes the bill details only, and does not mark it paid." },
    { title: "Days and status", text: "Days shows how many days until the due date. Negative means overdue." },
  ],
  "Paid Register": [
    { title: "Payment history", text: "Every payment made, with its reference, bank and due date." },
    { title: "On time or late", text: "Each payment shows whether it was paid before its due date." },
  ],
  "Vendor Summary": [
    { title: "Totals per vendor", text: "Each vendor's bill count, overdue, outstanding and total paid." },
    { title: "See the bills", text: "Click a vendor row to see its pending bills and payments." },
  ],
  "Import Excel": [
    { title: "Upload a file", text: "Choose the upload type, pick an Excel file and press Preview." },
    { title: "Check before saving", text: "Preview shows each row as New, Update, Unchanged or Rejected. Nothing is saved until you press Confirm import." },
  ],
  "Audit Log": [
    { title: "Every change recorded", text: "Each add, edit, delete and payment is listed, with who made it and the old and new values." },
    { title: "Read only", text: "Audit entries cannot be edited or deleted." },
  ],
  "Export CSV": [
    { title: "Download your data", text: "Choose a list and download it as a CSV file to open in Excel." },
  ],
};