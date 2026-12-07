/*
 * Vocabulary packs. A tenant picks one with `vocabulary` and may override any
 * key through `terms`. These are the words customers see; the internal model
 * stays the same (people, places, events, groups).
 */
export const VOCABULARIES = {
  generic: {},

  education: {
    person: 'Student',
    people: 'Students',
    group: 'Programme',
    groups: 'Programmes and departments',
    area: 'Library',
    areas: 'Libraries',
    event: 'Event',
    events: 'Events',
    modeArea: 'Library in / out',
    inside: 'Inside now',
    kiosk: 'Student view',
    roleLabels: { student: 'Student', lecturer: 'Lecturer', staff: 'Staff', guest: 'Guest' }
  },

  library: {
    person: 'Visitor',
    people: 'Visitors',
    group: 'Membership',
    groups: 'Memberships',
    area: 'Library',
    areas: 'Libraries',
    event: 'Event',
    events: 'Events',
    modeArea: 'Library in / out',
    inside: 'Inside now',
    kiosk: 'Visitor view',
    roleLabels: { student: 'Member', lecturer: 'Researcher', staff: 'Librarian', guest: 'Guest' }
  },

  gym: {
    person: 'Member',
    people: 'Members',
    group: 'Plan',
    groups: 'Membership plans',
    area: 'Studio',
    areas: 'Studios',
    event: 'Class',
    events: 'Classes',
    modeArea: 'Studio in / out',
    modeEvent: 'Class attendance',
    inside: 'In the building',
    kiosk: 'Member view',
    roleLabels: { student: 'Member', lecturer: 'Trainer', staff: 'Coach', guest: 'Guest' }
  },

  coworking: {
    person: 'Member',
    people: 'Members',
    group: 'Team',
    groups: 'Teams and plans',
    area: 'Space',
    areas: 'Spaces',
    event: 'Event',
    events: 'Events',
    modeArea: 'Space in / out',
    modeEvent: 'Event attendance',
    inside: 'In the space',
    kiosk: 'Member view',
    roleLabels: { student: 'Member', lecturer: 'Host', staff: 'Community manager', guest: 'Guest' }
  },

  conference: {
    person: 'Attendee',
    people: 'Attendees',
    group: 'Track',
    groups: 'Tracks',
    area: 'Venue',
    areas: 'Venues',
    event: 'Session',
    events: 'Sessions',
    modeArea: 'Venue in / out',
    modeEvent: 'Session attendance',
    inside: 'On site',
    kiosk: 'Attendee view',
    roleLabels: { student: 'Attendee', lecturer: 'Speaker', staff: 'Organiser', guest: 'Guest' }
  },

  workplace: {
    person: 'Employee',
    people: 'Employees',
    group: 'Team',
    groups: 'Teams and departments',
    area: 'Office',
    areas: 'Offices',
    event: 'Meeting',
    events: 'Meetings',
    modeArea: 'Office in / out',
    modeEvent: 'Meeting attendance',
    inside: 'On site',
    kiosk: 'Kiosk view',
    roleLabels: { student: 'Employee', lecturer: 'Manager', staff: 'Reception', guest: 'Visitor' }
  },

  club: {
    person: 'Member',
    people: 'Members',
    group: 'Section',
    groups: 'Sections',
    area: 'Club',
    areas: 'Clubs',
    event: 'Training',
    events: 'Training sessions',
    modeArea: 'Club in / out',
    modeEvent: 'Training attendance',
    inside: 'At the club',
    kiosk: 'Member view',
    roleLabels: { student: 'Member', lecturer: 'Coach', staff: 'Volunteer', guest: 'Guest' }
  }
};
