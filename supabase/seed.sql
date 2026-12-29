-- Sample seed data for Company Registry Portal
WITH c1 AS (
  INSERT INTO public.companies (
    org_number, name, company_form, status, registration_date,
    registered_office, municipality, county, address, postal_code, city,
    business_activity, sni_code, share_capital, signatory_power,
    fiscal_year, latest_update_note
  )
  VALUES (
    '556891-2340',
    'Nordic Cloud Solutions AB',
    'Aktiebolag',
    'Active',
    '2018-04-12',
    'Stockholm, Stockholms län',
    'Stockholm',
    'Stockholms län',
    'Sveavägen 44',
    '111 34',
    'Stockholm',
    'Software development, cloud infrastructure consulting, and enterprise IT services.',
    '62010 - Computer programming activities',
    '500 000 SEK',
    'The board of directors acts jointly or two board members jointly.',
    '0101 - 1231',
    'Registered new board member and annual report for 2025.'
  )
  ON CONFLICT (org_number) DO UPDATE SET name = EXCLUDED.name
  RETURNING id
),
c2 AS (
  INSERT INTO public.companies (
    org_number, name, company_form, status, registration_date,
    registered_office, municipality, county, address, postal_code, city,
    business_activity, sni_code, share_capital, signatory_power,
    fiscal_year, latest_update_note
  )
  VALUES (
    '556712-8891',
    'Scandia Maritime Logistics AB',
    'Aktiebolag',
    'Active',
    '2014-09-22',
    'Göteborg, Västra Götalands län',
    'Göteborg',
    'Västra Götalands län',
    'Skeppsbron 4',
    '411 21',
    'Göteborg',
    'Freight forwarding, marine logistics, and customs brokerage services.',
    '52290 - Other transportation support activities',
    '250 000 SEK',
    'Managing Director alone or any two board members jointly.',
    '0101 - 1231',
    'Updated registered office address and signatory power.'
  )
  ON CONFLICT (org_number) DO UPDATE SET name = EXCLUDED.name
  RETURNING id
)
INSERT INTO public.board_members (company_id, full_name, role, appointed_date, residence)
SELECT id, 'Johan Andersson', 'Chairperson & Board Member', '2021-05-10'::date, 'Stockholm' FROM c1
UNION ALL
SELECT id, 'Maria Lindqvist', 'Managing Director (VD)', '2023-01-15'::date, 'Solna' FROM c1
UNION ALL
SELECT id, 'Karin Söderberg', 'Board Member', '2024-03-01'::date, 'Nacka' FROM c1
UNION ALL
SELECT id, 'Anders Holm', 'Managing Director (VD)', '2019-06-20'::date, 'Göteborg' FROM c2;

INSERT INTO public.shareholders (company_id, name, holder_type, shares_count, ownership_percent, voting_percent)
SELECT id, 'Johan Andersson', 'Person', 3000, 60.00, 60.00 FROM public.companies WHERE org_number = '556891-2340'
UNION ALL
SELECT id, 'Maria Lindqvist', 'Person', 2000, 40.00, 40.00 FROM public.companies WHERE org_number = '556891-2340'
UNION ALL
SELECT id, 'Scandia Holding AB', 'Organization', 2500, 100.00, 100.00 FROM public.companies WHERE org_number = '556712-8891';

INSERT INTO public.cases (case_number, company_id, org_number, company_name, case_type, status, submitted_date, decision_date, summary)
SELECT
  '2026-104821',
  id,
  org_number,
  name,
  'Change of Board of Directors',
  'Completed',
  '2026-02-10',
  '2026-02-14',
  'Registration of newly elected board member approved and entered into the companies register.'
FROM public.companies WHERE org_number = '556891-2340'
ON CONFLICT (case_number) DO NOTHING;

INSERT INTO public.cases (case_number, company_id, org_number, company_name, case_type, status, submitted_date, decision_date, summary)
SELECT
  '2026-119340',
  id,
  org_number,
  name,
  'Annual Report 2025',
  'In Progress',
  '2026-04-02',
  NULL,
  'Annual financial statement received electronically and currently under automated verification.'
FROM public.companies WHERE org_number = '556712-8891'
ON CONFLICT (case_number) DO NOTHING;

INSERT INTO public.operational_notices (title_en, title_sv, description_en, description_sv, category, notice_date)
VALUES
  (
    'Scheduled database indexing maintenance completed',
    'Planerat databasunderhåll slutfört',
    'Search performance upgrades were completed without extended downtime.',
    'Uppgradering av sökprestanda slutfördes utan längre driftstopp.',
    'ended',
    '2026-02-12'
  ),
  (
    'E-service login upgrade completed',
    'Uppgradering av inloggningstjänst slutförd',
    'Authentication improvements for registry administrators are now active.',
    'Förbättringar av inloggningen för registeradministratörer är nu aktiva.',
    'ended',
    '2026-01-18'
  );
