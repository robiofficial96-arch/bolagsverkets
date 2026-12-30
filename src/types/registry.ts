export type Language = "en" | "sv";

export type CompanyStatus =
  | "Active"
  | "Dissolved"
  | "In Liquidation"
  | "Deregistered";

export interface CompanyRecord {
  id: string;
  org_number: string;
  name: string;
  company_form: string;
  status: CompanyStatus;
  registration_date: string;
  registered_office: string;
  municipality: string | null;
  county: string | null;
  address: string | null;
  postal_code: string | null;
  city: string | null;
  business_activity: string | null;
  sni_code: string | null;
  share_capital: string | null;
  signatory_power: string | null;
  fiscal_year: string | null;
  latest_update_note: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface BoardMemberRecord {
  id: string;
  company_id: string;
  full_name: string;
  role: string;
  appointed_date: string | null;
  resigned_date: string | null;
  residence: string | null;
}

export interface ShareholderRecord {
  id: string;
  company_id: string;
  name: string;
  holder_type: "Person" | "Organization";
  shares_count: number | null;
  ownership_percent: number | null;
  voting_percent: number | null;
}

export interface CaseRecord {
  id: string;
  case_number: string;
  company_id: string | null;
  org_number: string | null;
  company_name: string;
  case_type: string;
  status:
    | "Received"
    | "In Progress"
    | "Completed"
    | "Rejected"
    | "Supplement Requested";
  submitted_date: string;
  decision_date: string | null;
  summary: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface OperationalNoticeRecord {
  id: string;
  title_en: string;
  title_sv: string;
  description_en: string;
  description_sv: string;
  category: "ongoing" | "upcoming" | "ended";
  notice_date: string;
}

export interface PersonSearchMatch {
  id: string;
  name: string;
  match_type: "board_member" | "shareholder";
  role_or_share: string;
  company_id: string;
  company_name: string;
  org_number: string;
  registered_office: string;
}

export interface CompanyDetailData {
  company: CompanyRecord;
  boardMembers: BoardMemberRecord[];
  shareholders: ShareholderRecord[];
  cases: CaseRecord[];
}

export interface PdfWatermarkSettings {
  mode: "image" | "text";
  image_data_url: string | null;
  file_name: string;
  text: string;
  image_width_pt: number;
  text_size_pt: number;
  opacity_pct: number;
  angle: number;
  skip_first_page: boolean;
}

export interface PortalSettings {
  id: string;
  brand_name: string;
  subtitle_en: string;
  subtitle_sv: string;
  header_logo_url: string | null;
  footer_logo_url: string | null;
  contact_phone: string;
  contact_email: string;
  contact_address: string;
  contact_city: string;
  updated_at?: string;
}

export interface AdminStats {
  totalCompanies: number;
  activeCompanies: number;
  totalPeopleLinks: number;
  totalCases: number;
}
