/* Door-Way starting lists. Used the first time the app opens on a device; after that, edit in Setup. */
window.DW = {
  app: 'Door-Way',
  closing: '',   // optional, e.g. '17:00': anyone still "in" is checked out automatically
  pin: '',       // optional spare staff PIN that always works. Leave blank to skip.
  areas: ['Library'],
  events: [],
  groups: ['Foundation Studies (CHEFS)','BA International Business Management','BSc Computer Programming','BSc Computer Networks','BSc Cybersecurity','Bachelor in Aviation Management','BSc Game Design & Development','Master of Cybersecurity Management','Computing & ICT','Business','Library','Administration','Student Affairs']
};
