/**
 * Contract helper & printable template generator
 */
export const CONTRACT_CLAUSES = {
  TITLE_EN: 'DOMESTIC WORKER EMPLOYMENT AGREEMENT',
  TITLE_AM: 'የቤት ውስጥ ሠራተኛ የሥራ ውል ስምምነት',
  PREAMBLE_EN: 'Standardized under Ethiopian Labor Proclamation No. 1156/2019.',
  PREAMBLE_AM: 'በኢትዮጵያ የሠራተኛ ሕግ አዋጅ ቁጥር 1156/2011 መሠረት የተዘጋጀ።',
  SECTIONS: [
    {
      id: 1,
      title_en: '1. PARTIES / ተዋዋይ ወገኖች',
      title_am: '1. ተዋዋይ ወገኖች',
      details: [
        'Employer (Household): Family Head',
        'Employee (Worker): Domestic Candidate',
        'Broker Agency: Licensed Witness',
      ],
    },
    {
      id: 2,
      title_en: '2. TERMS / የሥራ ውል ሁኔታዎች',
      title_am: '2. የሥራ ውል ሁኔታዎች',
      details: [
        'Monthly Salary payable by end of month',
        'Max 48 working hours/week with 1 rest day',
        '60-day probation period per Ethiopian law',
      ],
    },
  ],
};

export function generateContractHTML(data = {}) {
  const agencyName = data.agency_name || data.broker_name || 'Besew Placement Agency';
  const licenseNo = data.license_number || data.broker_license_no || 'LIC-ET-2024';
  const householdName = data.household_name || data.employer_name || 'Household Head';
  const householdPhone = data.household_phone || '+251 900 000000';
  
  const workerName = data.worker_name || 'Domestic Worker';

  const salary = data.salary || data.monthly_salary || '4,500';
  const role = data.role || data.job_title || 'Housemaid';
  const arrangement = data.arrangement || 'Live-in';
  const startDate = data.start_date || new Date().toISOString().slice(0, 10);
  const contractCode = data.contract_code || `CTR-${Math.floor(100000 + Math.random() * 900000)}`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Employment Contract - ${contractCode}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; color: #0F172A; font-size: 13px; line-height: 1.4; }
    .header { text-align: center; border-bottom: 2px solid #1E3A8A; padding-bottom: 10px; margin-bottom: 15px; }
    .header h1 { margin: 0; font-size: 18px; color: #1E3A8A; }
    .header h2 { margin: 3px 0; font-size: 13px; color: #475569; }
    .badge { font-size: 11px; font-weight: bold; color: #1D4ED8; background: #EFF6FF; padding: 2px 8px; border-radius: 4px; display: inline-block; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 15px; }
    th, td { border: 1px solid #CBD5E1; padding: 6px 8px; text-align: left; font-size: 12px; }
    th { background: #F8FAFC; color: #334155; }
    .terms-box { background: #F8FAFC; border: 1px solid #E2E8F0; padding: 10px; border-radius: 6px; margin-bottom: 15px; font-size: 11px; }
    .terms-box ul { margin: 5px 0 0 0; padding-left: 18px; }
    .signatures { margin-top: 35px; display: flex; justify-content: space-between; }
    .sig-box { width: 30%; border-top: 1px solid #0F172A; padding-top: 5px; text-align: center; font-size: 11px; font-weight: bold; }
    .sig-space { height: 40px; }
    .footer { margin-top: 20px; text-align: center; font-size: 9px; color: #94A3B8; }
  </style>
</head>
<body>

  <div class="header">
    <h1>${agencyName}</h1>
    <h2>Domestic Employment Contract / የሥራ ውል ስምምነት</h2>
    <div class="badge">Ref: ${contractCode} | License: ${licenseNo}</div>
  </div>

  <table>
    <tr>
      <th colspan="2">1. PARTIES / ተዋዋይ ወገኖች</th>
    </tr>
    <tr>
      <td><b>Employer (አሠሪ):</b> ${householdName} (${householdPhone})</td>
      <td><b>Employee (ሠራተኛ):</b> ${workerName}</td>
    </tr>
    <tr>
      <td colspan="2"><b>Broker Witness (ደላላ):</b> ${agencyName} (${licenseNo})</td>
    </tr>
  </table>

  <table>
    <tr>
      <th colspan="2">2. KEY TERMS / ዋና ዋና የውል ነጥቦች</th>
    </tr>
    <tr>
      <td><b>Position / የሥራ መደብ:</b> ${role}</td>
      <td><b>Monthly Salary / ደመወዝ:</b> ${salary} ETB</td>
    </tr>
    <tr>
      <td><b>Work Type / የሥራ ሁኔታ:</b> ${arrangement}</td>
      <td><b>Start Date / መጀመሪያ ቀን:</b> ${startDate}</td>
    </tr>
    <tr>
      <td><b>Working Hours:</b> Max 48 Hours/Week</td>
      <td><b>Rest Day / ዕረፍት:</b> 1 Day per week</td>
    </tr>
  </table>

  <div class="terms-box">
    <b>Legal Rules (Ethiopian Labor Law 1156/2019):</b>
    <ul>
      <li>Salary must be paid on or before the last day of each month.</li>
      <li>60-day probation period applies; either party may terminate with 7 days notice during probation.</li>
      <li>Employer provides safe conditions, meals (if live-in), and medical care for work-related injuries.</li>
    </ul>
  </div>

  <div class="signatures">
    <div class="sig-box">
      <div class="sig-space"></div>
      Employer Signature (አሠሪ)<br>${householdName}
    </div>
    <div class="sig-box">
      <div class="sig-space"></div>
      Employee Signature (ሠራተኛ)<br>${workerName}
    </div>
    <div class="sig-box">
      <div class="sig-space"></div>
      Broker Stamp (ደላላ)<br>${agencyName}
    </div>
  </div>

  <div class="footer">
    Besew Placement Platform · Printed copy must be physically signed with pen and uploaded.
  </div>

</body>
</html>
  `;
}

export const generatePrintableContractHTML = generateContractHTML;
export const ETHIOPIAN_CONTRACT_CLAUSES = CONTRACT_CLAUSES;
