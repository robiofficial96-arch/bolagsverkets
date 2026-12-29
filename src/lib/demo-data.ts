import type {
  BoardMemberRecord,
  CaseRecord,
  CompanyRecord,
  OperationalNoticeRecord,
  ShareholderRecord,
} from "@/types/registry";

export const DEMO_COMPANIES: CompanyRecord[] = [
  {
    id: "demo-comp-1",
    org_number: "556891-2340",
    name: "Nordic Cloud Solutions AB",
    company_form: "Aktiebolag",
    status: "Active",
    registration_date: "2018-04-12",
    registered_office: "Stockholm, Stockholms län",
    municipality: "Stockholm",
    county: "Stockholms län",
    address: "Sveavägen 44",
    postal_code: "111 34",
    city: "Stockholm",
    business_activity:
      "Software development, cloud infrastructure consulting, and enterprise IT services.",
    sni_code: "62010 - Computer programming activities",
    share_capital: "500 000 SEK",
    signatory_power:
      "The board of directors acts jointly or two board members jointly.",
    fiscal_year: "0101 - 1231",
    latest_update_note:
      "Registered new board member and annual report for 2025.",
  },
  {
    id: "demo-comp-2",
    org_number: "556712-8891",
    name: "Scandia Maritime Logistics AB",
    company_form: "Aktiebolag",
    status: "Active",
    registration_date: "2014-09-22",
    registered_office: "Göteborg, Västra Götalands län",
    municipality: "Göteborg",
    county: "Västra Götalands län",
    address: "Skeppsbron 4",
    postal_code: "411 21",
    city: "Göteborg",
    business_activity:
      "Freight forwarding, marine logistics, and customs brokerage services.",
    sni_code: "52290 - Other transportation support activities",
    share_capital: "250 000 SEK",
    signatory_power:
      "Managing Director alone or any two board members jointly.",
    fiscal_year: "0101 - 1231",
    latest_update_note:
      "Updated registered office address and signatory power.",
  },
];

export const DEMO_BOARD_MEMBERS: BoardMemberRecord[] = [
  {
    id: "demo-bm-1",
    company_id: "demo-comp-1",
    full_name: "Johan Andersson",
    role: "Chairperson & Board Member",
    appointed_date: "2021-05-10",
    resigned_date: null,
    residence: "Stockholm",
  },
  {
    id: "demo-bm-2",
    company_id: "demo-comp-1",
    full_name: "Maria Lindqvist",
    role: "Managing Director (VD)",
    appointed_date: "2023-01-15",
    resigned_date: null,
    residence: "Solna",
  },
  {
    id: "demo-bm-3",
    company_id: "demo-comp-1",
    full_name: "Karin Söderberg",
    role: "Board Member",
    appointed_date: "2024-03-01",
    resigned_date: null,
    residence: "Nacka",
  },
  {
    id: "demo-bm-4",
    company_id: "demo-comp-2",
    full_name: "Anders Holm",
    role: "Managing Director (VD)",
    appointed_date: "2019-06-20",
    resigned_date: null,
    residence: "Göteborg",
  },
];

export const DEMO_SHAREHOLDERS: ShareholderRecord[] = [
  {
    id: "demo-sh-1",
    company_id: "demo-comp-1",
    name: "Johan Andersson",
    holder_type: "Person",
    shares_count: 3000,
    ownership_percent: 60,
    voting_percent: 60,
  },
  {
    id: "demo-sh-2",
    company_id: "demo-comp-1",
    name: "Maria Lindqvist",
    holder_type: "Person",
    shares_count: 2000,
    ownership_percent: 40,
    voting_percent: 40,
  },
  {
    id: "demo-sh-3",
    company_id: "demo-comp-2",
    name: "Scandia Holding AB",
    holder_type: "Organization",
    shares_count: 2500,
    ownership_percent: 100,
    voting_percent: 100,
  },
];

export const DEMO_CASES: CaseRecord[] = [
  {
    id: "demo-case-1",
    case_number: "2026-104821",
    company_id: "demo-comp-1",
    org_number: "556891-2340",
    company_name: "Nordic Cloud Solutions AB",
    case_type: "Change of Board of Directors",
    status: "Completed",
    submitted_date: "2026-02-10",
    decision_date: "2026-02-14",
    summary:
      "Registration of newly elected board member approved and entered into the companies register.",
  },
  {
    id: "demo-case-2",
    case_number: "2026-119340",
    company_id: "demo-comp-2",
    org_number: "556712-8891",
    company_name: "Scandia Maritime Logistics AB",
    case_type: "Annual Report 2025",
    status: "In Progress",
    submitted_date: "2026-04-02",
    decision_date: null,
    summary:
      "Annual financial statement received electronically and currently under verification.",
  },
];

export const DEMO_NOTICES: OperationalNoticeRecord[] = [
  {
    id: "demo-notice-1",
    title_en: "Scheduled database indexing maintenance completed",
    title_sv: "Planerat databasunderhåll slutfört",
    description_en:
      "Search performance upgrades were completed without extended downtime.",
    description_sv:
      "Uppgradering av sökprestanda slutfördes utan längre driftstopp.",
    category: "ended",
    notice_date: "2026-02-12",
  },
  {
    id: "demo-notice-2",
    title_en: "E-service authentication upgrade completed",
    title_sv: "Uppgradering av inloggningstjänst slutförd",
    description_en:
      "Security enhancements for registry administrators are now live.",
    description_sv:
      "Säkerhetsförbättringar för registeradministratörer är nu aktiva.",
    category: "ended",
    notice_date: "2026-01-18",
  },
];
