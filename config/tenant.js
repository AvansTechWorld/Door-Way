/*
 * Active client profile.
 *
 * This is the only file you normally edit when shipping Door-Way to a new
 * customer. Everything here can also be produced from Setup > White label
 * ("Download tenant"): paste that file over this one and redeploy.
 *
 * Full reference: docs/BRANDING.md
 */
export default {
  schema: 2,

  brand: {
    name: 'Door-Way',
    tagline: 'Offline check-in, occupancy and attendance',
    theme: 'lagoon',     // lagoon | sunset | forest | berry | slate | night
    primary: '',         // overrides the theme colour, e.g. '#0a5560'
    accent: '',          // highlight colour used for focus rings, e.g. '#f2b705'
    vendor: '',          // your company name, shown in Setup > License
    supportEmail: '',    // where customers ask for help
    customCss: ''        // optional extra CSS for enterprise deployments
  },

  // starter | professional | enterprise. A valid license key overrides this.
  edition: 'enterprise',

  // Vocabulary pack: generic | education | library | gym | coworking | conference | workplace | club
  vocabulary: 'education',

  // Per-client wording on top of the vocabulary pack.
  terms: {},

  // Modules turned off even when the edition includes them.
  disabled: [],

  defaults: {
    areas: ['Library'],
    events: [],
    groups: [
      'Foundation Studies (CHEFS)',
      'BA International Business Management',
      'BSc Computer Programming',
      'BSc Computer Networks',
      'BSc Cybersecurity',
      'Bachelor in Aviation Management',
      'BSc Game Design & Development',
      'Master of Cybersecurity Management',
      'Computing & ICT',
      'Business',
      'Library',
      'Administration',
      'Student Affairs'
    ],
    closing: '',      // e.g. '17:00' to auto check-out everyone still inside
    sparePin: ''      // recovery PIN for staff; keep private
  },

  license: {
    key: ''           // paste an issued license key here to lock the edition
  }
};
