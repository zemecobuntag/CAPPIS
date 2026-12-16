// Sample roster of a closed past cycle, copied from Figma H3.7 (Applicants · Closed cycle).
// shortcut: demo data only; the app does not save each year's roster when a cycle closes.
const CELS = 'College of Environment and Life Sciences';
const CESS = 'College of Education and Social Sciences';
const CFMS = 'College of Fisheries and Marine Science';
const CBAS = 'College of Business and Allied Sciences';
const EXPIRED = 'Orientation sent Nov 26, 2025 · link expired Dec 15, 2025';
const row = (id, name, employeeId, college, rank, appliedRank, account) => ({
  id: `past-${id}`, name, email: `${id.replace('-', '.')}@msunaawan.edu.ph`, employeeId, college, rank, appliedRank,
  activated: account === 'active', orientationSent: account !== 'not-sent',
  accountText: account === 'active' ? 'Existing account' : account === 'not-sent' ? 'Orientation not sent' : EXPIRED,
});
const UP = ['Instructor III', 'Asst. Professor I'];
const MID = ['Instructor II', 'Instructor III'];

export const PAST_CYCLES = [{
  ay: 'AY 2025–2026',
  applicants: [
    row('m-cruz', 'M. Cruz', '2012-0311', CELS, ...UP, 'expired'),
    row('l-dizon', 'L. Dizon', '2013-0348', CESS, ...UP, 'active'),
    row('r-mendoza', 'R. Mendoza', '2014-0385', CELS, ...UP, 'active'),
    row('t-ramos', 'T. Ramos', '2015-0422', CFMS, ...MID, 'not-sent'),
    row('d-flores', 'D. Flores', '2016-0459', CBAS, ...MID, 'active'),
    row('a-santos', 'A. Santos', '2017-0496', CBAS, ...MID, 'expired'),
    row('p-garcia', 'P. Garcia', '2018-0533', CELS, ...MID, 'active'),
    row('n-villanueva', 'N. Villanueva', '2019-0570', CESS, ...MID, 'active'),
    row('f-mercado', 'F. Mercado', '2020-0607', CELS, ...MID, 'active'),
    row('j-pascual', 'J. Pascual', '2012-0644', CFMS, ...MID, 'active'),
    row('k-uy', 'K. Uy', '2013-0681', CFMS, ...MID, 'active'),
    row('c-lim', 'C. Lim', '2014-0718', CFMS, ...MID, 'active'),
  ],
}];