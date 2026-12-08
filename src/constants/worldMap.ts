// How the app's countries map onto the world-atlas geometry (Natural Earth,
// 1:50m). Features there are keyed by ISO 3166-1 numeric codes, while the app
// uses alpha-2, so this file is the bridge between the two.

/** ISO 3166-1 numeric code of every country in `countries.ts`, keyed by alpha-2. */
export const ISO_NUMERIC_BY_CODE: Record<string, string> = {
  NO: '578', SE: '752', DK: '208', FI: '246', IS: '352', EE: '233', LV: '428',
  LT: '440', GB: '826', IE: '372', FR: '250', BE: '056', NL: '528', LU: '442',
  MC: '492', DE: '276', PL: '616', CZ: '203', SK: '703', AT: '040', CH: '756',
  HU: '348', LI: '438', SI: '705', HR: '191', BA: '070', RS: '688', ME: '499',
  MK: '807', AL: '008', BG: '100', RO: '642', IT: '380', ES: '724', PT: '620',
  GR: '300', MT: '470', SM: '674', VA: '336', AD: '020', CY: '196', RU: '643',
  UA: '804', BY: '112', MD: '498', KZ: '398', UZ: '860', TM: '795', TJ: '762',
  KG: '417', GE: '268', AM: '051', AZ: '031', TR: '792', SY: '760', LB: '422',
  IL: '376', PS: '275', JO: '400', IQ: '368', IR: '364', SA: '682', YE: '887',
  OM: '512', AE: '784', QA: '634', BH: '048', KW: '414', IN: '356', PK: '586',
  BD: '050', NP: '524', BT: '064', LK: '144', MV: '462', AF: '004', CN: '156',
  JP: '392', KR: '410', KP: '408', MN: '496', TW: '158', TH: '764', VN: '704',
  LA: '418', KH: '116', MM: '104', MY: '458', SG: '702', ID: '360', BN: '096',
  PH: '608', TL: '626', MA: '504', DZ: '012', TN: '788', LY: '434', MR: '478',
  EG: '818', ML: '466', NE: '562', TD: '148', BF: '854', SD: '729', SN: '686',
  GM: '270', GW: '624', GN: '324', SL: '694', LR: '430', CI: '384', GH: '288',
  TG: '768', BJ: '204', NG: '566', CM: '120', CF: '140', GQ: '226', GA: '266',
  CG: '178', CD: '180', ET: '231', ER: '232', DJ: '262', SO: '706', SS: '728',
  KE: '404', UG: '800', TZ: '834', RW: '646', BI: '108', ZA: '710', NA: '516',
  BW: '072', ZW: '716', ZM: '894', MZ: '508', AO: '024', MW: '454', LS: '426',
  SZ: '748', MG: '450', MU: '480', SC: '690', KM: '174', CV: '132', ST: '678',
  CA: '124', US: '840', MX: '484', GT: '320', BZ: '084', HN: '340', SV: '222',
  NI: '558', CR: '188', PA: '591', CU: '192', JM: '388', HT: '332', DO: '214',
  BS: '044', BB: '052', TT: '780', AG: '028', DM: '212', GD: '308', KN: '659',
  LC: '662', VC: '670', CO: '170', VE: '862', EC: '218', PE: '604', BO: '068',
  GY: '328', SR: '740', BR: '076', CL: '152', AR: '032', UY: '858', PY: '600',
  AU: '036', NZ: '554', PG: '598', FJ: '242', SB: '090', VU: '548', FM: '583',
  PW: '585', MH: '584', KI: '296', NR: '520', WS: '882', TO: '776', TV: '798',
}

/**
 * Features with no numeric code, matched by their Natural Earth name instead.
 * Kosovo has no ISO code at all; Somaliland and Northern Cyprus are drawn
 * separately by Natural Earth but count as part of Somalia and Cyprus here.
 */
export const CODE_BY_FEATURE_NAME: Record<string, string> = {
  Kosovo: 'XK',
  Somaliland: 'SO',
  'N. Cyprus': 'CY',
}

/** Features left out of the map entirely. */
export const EXCLUDED_FEATURE_NAMES: ReadonlySet<string> = new Set(['Antarctica'])

/**
 * Countries too small for the 1:50m data, shown only as a marker at
 * [longitude, latitude].
 */
export const POINT_COUNTRIES: Record<string, [number, number]> = {
  TV: [179.2, -8.52],
}
