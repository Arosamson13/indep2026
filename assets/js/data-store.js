/**
 * INDEP 2026 - Central LocalStorage Data Engine
 * Clean Production-Ready Store (No Sample Data)
 * Persists and coordinates State for Admin, Department, Validator & Operator Portals
 */

const STORAGE_KEYS = {
  CURRENT_USER: 'indep_current_user',
  DEPARTMENTS: 'indep_departments',
  EVENTS: 'indep_events',
  REGISTRATIONS: 'indep_registrations',
  SUBMISSIONS: 'indep_submissions',
  ANNOUNCEMENTS: 'indep_announcements',
  GALLERY: 'indep_gallery_albums',
  STAFF_USERS: 'indep_staff_users',
  ATTENDANCE: 'indep_attendance',
  NOTIFICATIONS: 'indep_notifications',
  ACTIVITIES: 'indep_activities',
  SETTINGS: 'indep_settings',
  JUDGE_RUBRICS: 'indep_judge_rubrics',
  JUDGE_SCORES: 'indep_judge_scores',
  CLEAN_VERSION: 'indep_clean_v2',
  REF_SEEDED: 'indep_ref_seeded_v3'
};

const REF_ONE = 'Only one participant per team.';
const DEFAULT_REF_EVENTS = [
  { id: 'evt_off_1', name: 'Poetry Writing in Tamil', category: 'Off-stage', participationType: 'Individual', date: '2026-12-14', time: '11:30 AM', venue: 'Rev. Fr. K. P. Joseph Hall', duration: '1 hour', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, 'Duration: 1 hour.', 'Topic will be given on the spot.'] },
  { id: 'evt_off_2', name: 'Poetry Writing in English', category: 'Off-stage', participationType: 'Individual', date: '2026-12-14', time: '11:30 AM', venue: 'Rev. Fr. K. P. Joseph Hall', duration: '1 hour', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, 'Duration: 1 hour.', 'Topic will be given on the spot.'] },
  { id: 'evt_off_3', name: 'Cartooning', category: 'Off-stage', participationType: 'Individual', date: '2026-12-14', time: '11:30 AM', venue: 'Rev. Fr. K. P. Joseph Hall', duration: '1 hour', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, 'Only chart will be provided; bring other necessary things.', 'Theme will be announced on the spot.', 'Duration: 1 hour.'] },
  { id: 'evt_off_4', name: 'Dancing Brush', category: 'Off-stage', participationType: 'Individual', date: '2026-12-14', time: '02:30 PM', venue: 'Rev. Fr. K. P. Joseph Hall', duration: '2 hours', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: ['Only one participant is allowed.', 'Duration: 2 hours.', 'Bring your own materials (only watercolours).', 'Only chart paper will be given.', 'Topics will be given on the spot.'] },
  { id: 'evt_off_5', name: 'Poster Making', category: 'Off-stage', participationType: 'Individual', date: '2026-12-15', time: '11:30 AM', venue: 'Rev. Fr. K. P. Joseph Hall', duration: '2 hours', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, 'Duration: 2 hours.', 'Bring necessary materials; only chart paper is provided.', 'Topic given on the spot.', 'Paper cuttings are not allowed.'] },
  { id: 'evt_off_6', name: 'Collage', category: 'Off-stage', participationType: 'Individual', date: '2026-12-15', time: '02:30 PM', venue: 'Fr K P Joseph Hall', duration: '2 hours', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, 'Duration: 2 hours.', 'Bring articles like blade, gum and scissors.', 'Only chart paper is provided; only paper materials may be used.'] },
  { id: 'evt_off_7', name: 'Rangoli', category: 'Off-stage', participationType: 'Individual', date: '2026-12-17', time: '02:00 PM', venue: 'In front of Lawley Hall', duration: '1 hour', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, 'Bring the necessary things.', 'Theme announced on the spot.', 'Duration: 1 hour.'] },
  { id: 'evt_off_8', name: 'Essay Writing in Tamil', category: 'Off-stage', participationType: 'Individual', date: '2026-12-16', time: '11:30 AM', venue: 'Fr. K. P. Joseph Hall', duration: '1 hour', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: ['Topic given on the spot.', 'Time: one hour.', 'Maximum three pages.'] },
  { id: 'evt_off_9', name: 'Essay Writing in English', category: 'Off-stage', participationType: 'Individual', date: '2026-12-16', time: '11:30 AM', venue: 'Fr. K. P. Joseph Hall', duration: '1 hour', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: ['Topic given on the spot.', 'Time: one hour.', 'Maximum three pages.'] },
  { id: 'evt_off_10', name: 'Quiz - Prelims', category: 'Off-stage', participationType: 'Team', date: '2026-12-16', time: '10:00 AM', venue: 'JCICT Centre', duration: '1 hour', minParticipants: 2, maxParticipants: 2, docFormatRequired: 'None', status: 'active', rules: ['Two candidates from each team.', 'Computer Based Test (CBT) for 100 marks.', 'Finals the same day at 3.30 pm in Commerce AV Hall.'] },
  { id: 'evt_off_11', name: 'Spot Photography', category: 'Off-stage', participationType: 'Individual', date: '2026-12-16', time: '03:00 PM', venue: 'In front of Arrupe Library Building', duration: '1 hour', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: ['Only one participant from each team.', 'Bring your own camera.', 'Submit only one photo for judging.'] },
  { id: 'evt_off_12', name: 'Reels Contest', category: 'Off-stage', participationType: 'Individual', date: '2026-12-14', time: '05:00 PM', venue: 'INDEP Portal', duration: '1 min', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'MP4', submissionEnabled: true, submissionDeadlineEnabled: true, submissionDeadlineAt: '2026-12-14T17:00', regDeadlineEnabled: true, regDeadlineAt: '2026-12-13T17:00', status: 'active', rules: ['Reel should emphasise the importance of Placement.', 'Duration: one minute.', 'Submit the MP4 file on the portal by 14.12.2026 (5.00 pm).'] },
  { id: 'evt_off_13', name: 'INDEP Director', category: 'Off-stage', participationType: 'Individual', date: '2026-12-14', time: '05:00 PM', venue: 'Screened only for judges', duration: '5 min', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'URL', submissionEnabled: true, submissionDeadlineEnabled: true, submissionDeadlineAt: '2026-12-14T17:00', regDeadlineEnabled: true, regDeadlineAt: '2026-12-13T17:00', status: 'active', rules: ['Only one participant (Director of the film) from each department.', 'Duration: 5 minutes; Tamil or English.', 'Upload to YouTube in Private mode, share with indep@mail.sjctni.edu and submit the URL on the portal by 14-12-2026, 5.00 pm.'] },
  { id: 'evt_on_1', name: 'Elocution in Tamil', category: 'On-stage', participationType: 'Individual', date: '2026-12-18', time: '11:00 AM', venue: 'Commerce AV Hall', duration: '3 min', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, 'Duration: 3 minutes.', 'Topic is sent in the official WhatsApp group at 9:30 am the same day.'] },
  { id: 'evt_on_2', name: 'Elocution in English', category: 'On-stage', participationType: 'Individual', date: '2026-12-18', time: '02:00 PM', venue: 'Commerce AV Hall', duration: '3 min', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, 'Duration: 3 minutes.', 'Topic is sent in the official WhatsApp group at 12:30 pm the same day.'] },
  { id: 'evt_on_3', name: 'Classical Dance', category: 'On-stage', participationType: 'Individual', date: '2026-12-18', time: '10:00 AM', venue: 'Toulouse Arena', duration: '4 min', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'MP3', submissionEnabled: true, submissionDeadlineEnabled: true, submissionDeadlineAt: '2026-12-10T23:59', regDeadlineEnabled: true, regDeadlineAt: '2026-12-16T17:00', status: 'active', rules: ['Only one dancer per team.', 'Duration: 4 minutes.', 'No film song.', 'Upload music on the portal by 10-12-2026, 11.59 pm.'] },
  { id: 'evt_on_4', name: 'Folk Dance', category: 'On-stage', participationType: 'Team', date: '2026-12-18', time: '11:30 AM', venue: 'Toulouse Arena', duration: '4 min', minParticipants: 6, maxParticipants: 8, docFormatRequired: 'TEXT, MP3', textSubmissionLabel: 'Song, Album or music', textSubmissionHint: 'Example: music name, Album — For multiple songs, separate with comma (,)', submissionEnabled: true, submissionDeadlinesByFormat: { text: { enabled: true, at: '2026-12-07T16:00', submissionEnabled: true }, mp3: { enabled: true, at: '2026-12-09T23:59', submissionEnabled: true } }, regDeadlineEnabled: true, regDeadlineAt: '2026-12-13T17:00', status: 'active', rules: ['Team of 6 to 8 students.', 'No accompanists or professionals.', '4 minutes per team.', 'Dance/song registration by 07-12-2026, 4.00 pm; upload MP3 by 09-12-2026, 11.59 pm.'] },
  { id: 'evt_on_5', name: 'Western Dance', category: 'On-stage', participationType: 'Team', date: '2026-12-18', time: '02:00 PM', venue: 'Toulouse Arena', duration: '4 min', minParticipants: 6, maxParticipants: 8, docFormatRequired: 'TEXT, MP3', textSubmissionLabel: 'Song, Album or music', textSubmissionHint: 'Example: music name, Album — For multiple songs, separate with comma (,)', submissionEnabled: true, submissionDeadlinesByFormat: { text: { enabled: true, at: '2026-12-07T23:59', submissionEnabled: true }, mp3: { enabled: true, at: '2026-12-09T23:59', submissionEnabled: true } }, regDeadlineEnabled: true, regDeadlineAt: '2026-12-13T17:00', status: 'active', rules: ['Team of 6 to 8 students.', '4 minutes per team.', 'Song registration by 07-12-2026, 11.59 pm; upload music by 09-12-2026, 11.59 pm.'] },
  { id: 'evt_on_6', name: 'Adz Up', category: 'On-stage', participationType: 'Team', date: '2026-12-18', time: '10:30 AM', venue: 'Lawley Hall', duration: '3 min', minParticipants: 4, maxParticipants: 6, docFormatRequired: 'PDF', submissionEnabled: true, submissionDeadlineEnabled: true, submissionDeadlineAt: '2026-12-10T23:59', regDeadlineEnabled: true, regDeadlineAt: '2026-12-16T17:00', status: 'active', rules: ['Team of 4 to 6 participants.', 'Duration: 3 minutes.', 'Upload the script by 10-12-2026, 11.59 pm.'] },
  { id: 'evt_on_7', name: 'Mimicry', category: 'On-stage', participationType: 'Individual', date: '2026-12-18', time: '01:00 PM', venue: 'Lawley Hall', duration: '3 min', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: ['Only one participant.', 'Duration: 3 minutes.', 'Criticising others leads to disqualification.'] },
  { id: 'evt_on_8', name: 'Skit', category: 'On-stage', participationType: 'Team', date: '2026-12-18', time: '02:15 PM', venue: 'Lawley Hall', duration: '5 min', minParticipants: 4, maxParticipants: 6, docFormatRequired: 'PDF', submissionEnabled: true, submissionDeadlineEnabled: true, submissionDeadlineAt: '2026-12-10T23:59', regDeadlineEnabled: true, regDeadlineAt: '2026-12-16T17:00', status: 'active', rules: ['Team of 4 to 6 students; one team per department.', 'Duration: 5 minutes.', 'Upload the script by 10.12.2026, 11.59 pm.'] },
  { id: 'evt_on_9', name: 'Group Song - Indian', category: 'On-stage', participationType: 'Team', date: '2026-12-18', time: '01:30 PM', venue: 'Fr K P Joseph Hall', duration: '5 min', minParticipants: 4, maxParticipants: 4, accompanistsAllowed: true, maxAccompanists: 3, docFormatRequired: 'TEXT, PDF, MP3', submissionEnabled: true, submissionDeadlinesByFormat: { text: { enabled: true, at: '2026-12-08T23:59', submissionEnabled: true }, pdf: { enabled: true, at: '2026-12-10T23:59', submissionEnabled: true }, mp3: { enabled: true, at: '2026-12-08T23:59', submissionEnabled: true } }, regDeadlineEnabled: true, regDeadlineAt: '2026-12-16T17:00', status: 'active', rules: ['One team per department.', '4 singers and 3 accompanists.', '5 minutes including arrangements.', 'Song/tune registration by 08-12-2026, 11.59 pm; upload lyrics/PDF by 10-12-2026, 11.59 pm.'] },
  { id: 'evt_on_10', name: 'Group Song - Western', category: 'On-stage', participationType: 'Team', date: '2026-12-18', time: '10:30 AM', venue: 'Fr K P Joseph Hall', duration: '5 min', minParticipants: 4, maxParticipants: 4, accompanistsAllowed: true, maxAccompanists: 3, docFormatRequired: 'TEXT, PDF, MP3', submissionEnabled: true, submissionDeadlinesByFormat: { text: { enabled: true, at: '2026-12-08T23:59', submissionEnabled: true }, pdf: { enabled: true, at: '2026-12-10T23:59', submissionEnabled: true }, mp3: { enabled: true, at: '2026-12-08T23:59', submissionEnabled: true } }, regDeadlineEnabled: true, regDeadlineAt: '2026-12-16T17:00', status: 'active', rules: ['4 singers and 3 accompanists.', '5 minutes including stage arrangements.', 'The song must be in English.', 'Song/tune registration by 08-12-2026, 11.59 pm; upload lyrics/PDF by 10-12-2026, 11.59 pm.'] },
  { id: 'evt_on_11', name: 'Instrophony', category: 'On-stage', participationType: 'Individual', date: '2026-12-18', time: '01:30 PM', venue: 'SAIL Hall', duration: '4 min', minParticipants: 1, maxParticipants: 1, docFormatRequired: 'None', status: 'active', rules: [REF_ONE, '4 minutes per department.', 'Pre-recorded music pieces in keyboards are not allowed.'] }
];

const DEFAULT_REF_DEPARTMENTS = [
  ['Botany', 's1_botany', 'BOT', 'Shift I'],
  ['Chemistry', 's1_chemistry', 'CHE', 'Shift I'],
  ['Commerce', 's1_commerce', 'COM1', 'Shift I'],
  ['Computer Science', 's1_cs', 'CS1', 'Shift I'],
  ['Economics', 's1_economics', 'ECO', 'Shift I'],
  ['English', 's1_english', 'ENG1', 'Shift I'],
  ['HRM', 's1_hrm', 'HRM', 'Shift I'],
  ['History', 's1_history', 'HIS', 'Shift I'],
  ['Mathematics', 's1_maths', 'MAT1', 'Shift I'],
  ['Physics', 's1_physics', 'PHY1', 'Shift I'],
  ['Statistics', 's1_statistics', 'STA', 'Shift I'],
  ['Tamil', 's1_tamil', 'TAM', 'Shift I'],
  ['Artificial Intelligence', 's2_ai', 'AI', 'Shift II'],
  ['B.Voc SD & SA', 's2_bvoc_sd', 'BVSD', 'Shift II'],
  ['B.Voc Visom & Vis.com Tech & Phy. Edn', 's2_bvoc_viscom', 'BVVC', 'Shift II'],
  ['Bio-Chemistry & Bio-Technology', 's2_biochem', 'BIO', 'Shift II'],
  ['Business Administration (BBA)', 's2_bba', 'BBA', 'Shift II'],
  ['Business Analytics', 's2_ba', 'BA', 'Shift II'],
  ['Commerce', 's2_commerce', 'COM2', 'Shift II'],
  ['Commerce CA', 's2_commerce_ca', 'CCA', 'Shift II'],
  ['Commerce Honours', 's2_commerce_hons', 'CHON', 'Shift II'],
  ['Computer Science', 's2_cs', 'CS2', 'Shift II'],
  ['Data Science', 's2_ds', 'DS', 'Shift II'],
  ['Electronics', 's2_electronics', 'ELE', 'Shift II'],
  ['English', 's2_english', 'ENG2', 'Shift II'],
  ['Information Technology', 's2_it', 'IT', 'Shift II'],
  ['Physics', 's2_physics', 'PHY2', 'Shift II'],
  ['Psychology', 's2_psychology', 'PSY', 'Shift II'],
  ['Strategic Finance', 's2_sf', 'SF', 'Shift II']
].map(([name, username, code, shift]) => ({
  id: 'dept_' + username,
  name: `Department of ${name} (${shift})`,
  code,
  shift,
  username,
  tempPassword: 'indep@2026',
  status: 'active',
  presidentName: 'Not Set',
  presidentContact: '',
  secretaryName: 'Not Set',
  secretaryContact: '',
  email: username + '@mail.sjctni.edu',
  firstLogin: true
}));

const PRESET_EVENT_LOTS = {"dept_s1_botany":{"evt_off_1":"14","evt_off_2":"5","evt_off_3":"28","evt_off_4":"27","evt_off_5":"27","evt_off_6":"9","evt_off_7":"1","evt_off_8":"1","evt_off_9":"12","evt_off_10":"14","evt_off_11":"26","evt_off_12":"10","evt_off_13":"16","evt_on_1":"3","evt_on_2":"5","evt_on_3":"5","evt_on_4":"3","evt_on_5":"NP","evt_on_6":"9","evt_on_7":"12","evt_on_8":"9","evt_on_9":"17","evt_on_10":"11","evt_on_11":"11"},"dept_s1_chemistry":{"evt_off_1":"25","evt_off_2":"23","evt_off_3":"29","evt_off_4":"13","evt_off_5":"19","evt_off_6":"17","evt_off_7":"18","evt_off_8":"17","evt_off_9":"27","evt_off_10":"4","evt_off_11":"19","evt_off_12":"6","evt_off_13":"9","evt_on_1":"21","evt_on_2":"7","evt_on_3":"3","evt_on_4":"4","evt_on_5":"3","evt_on_6":"27","evt_on_7":"8","evt_on_8":"7","evt_on_9":"14","evt_on_10":"26","evt_on_11":"17"},"dept_s1_commerce":{"evt_off_1":"5","evt_off_2":"26","evt_off_3":"15","evt_off_4":"23","evt_off_5":"3","evt_off_6":"26","evt_off_7":"9","evt_off_8":"12","evt_off_9":"29","evt_off_10":"3","evt_off_11":"1","evt_off_12":"15","evt_off_13":"11","evt_on_1":"15","evt_on_2":"16","evt_on_3":"12","evt_on_4":"13","evt_on_5":"16","evt_on_6":"2","evt_on_7":"3","evt_on_8":"11","evt_on_9":"12","evt_on_10":"24","evt_on_11":"8"},"dept_s1_cs":{"evt_off_1":"22","evt_off_2":"10","evt_off_3":"13","evt_off_4":"26","evt_off_5":"14","evt_off_6":"21","evt_off_7":"6","evt_off_8":"13","evt_off_9":"21","evt_off_10":"13","evt_off_11":"4","evt_off_12":"2","evt_off_13":"22","evt_on_1":"6","evt_on_2":"1","evt_on_3":"NP","evt_on_4":"NP","evt_on_5":"20","evt_on_6":"18","evt_on_7":"11","evt_on_8":"28","evt_on_9":"15","evt_on_10":"18","evt_on_11":"4"},"dept_s1_economics":{"evt_off_1":"4","evt_off_2":"8","evt_off_3":"12","evt_off_4":"9","evt_off_5":"21","evt_off_6":"12","evt_off_7":"27","evt_off_8":"9","evt_off_9":"11","evt_off_10":"25","evt_off_11":"22","evt_off_12":"22","evt_off_13":"24","evt_on_1":"16","evt_on_2":"26","evt_on_3":"NP","evt_on_4":"19","evt_on_5":"14","evt_on_6":"12","evt_on_7":"2","evt_on_8":"24","evt_on_9":"25","evt_on_10":"23","evt_on_11":"3"},"dept_s1_english":{"evt_off_1":"6","evt_off_2":"11","evt_off_3":"20","evt_off_4":"15","evt_off_5":"28","evt_off_6":"24","evt_off_7":"15","evt_off_8":"29","evt_off_9":"7","evt_off_10":"29","evt_off_11":"21","evt_off_12":"14","evt_off_13":"10","evt_on_1":"25","evt_on_2":"23","evt_on_3":"9","evt_on_4":"15","evt_on_5":"9","evt_on_6":"17","evt_on_7":"18","evt_on_8":"8","evt_on_9":"8","evt_on_10":"8","evt_on_11":"10"},"dept_s1_hrm":{"evt_off_1":"24","evt_off_2":"28","evt_off_3":"17","evt_off_4":"16","evt_off_5":"16","evt_off_6":"20","evt_off_7":"24","evt_off_8":"7","evt_off_9":"16","evt_off_10":"11","evt_off_11":"25","evt_off_12":"21","evt_off_13":"26","evt_on_1":"13","evt_on_2":"20","evt_on_3":"18","evt_on_4":"25","evt_on_5":"11","evt_on_6":"28","evt_on_7":"NP","evt_on_8":"18","evt_on_9":"4","evt_on_10":"4","evt_on_11":"18"},"dept_s1_history":{"evt_off_1":"10","evt_off_2":"18","evt_off_3":"23","evt_off_4":"5","evt_off_5":"2","evt_off_6":"18","evt_off_7":"25","evt_off_8":"5","evt_off_9":"24","evt_off_10":"7","evt_off_11":"5","evt_off_12":"5","evt_off_13":"19","evt_on_1":"7","evt_on_2":"4","evt_on_3":"7","evt_on_4":"10","evt_on_5":"1","evt_on_6":"16","evt_on_7":"6","evt_on_8":"6","evt_on_9":"18","evt_on_10":"3","evt_on_11":"14"},"dept_s1_maths":{"evt_off_1":"12","evt_off_2":"16","evt_off_3":"8","evt_off_4":"3","evt_off_5":"9","evt_off_6":"19","evt_off_7":"10","evt_off_8":"8","evt_off_9":"23","evt_off_10":"9","evt_off_11":"27","evt_off_12":"24","evt_off_13":"8","evt_on_1":"20","evt_on_2":"2","evt_on_3":"NP","evt_on_4":"18","evt_on_5":"22","evt_on_6":"6","evt_on_7":"5","evt_on_8":"10","evt_on_9":"5","evt_on_10":"9","evt_on_11":"20"},"dept_s1_physics":{"evt_off_1":"15","evt_off_2":"9","evt_off_3":"19","evt_off_4":"17","evt_off_5":"8","evt_off_6":"28","evt_off_7":"11","evt_off_8":"15","evt_off_9":"28","evt_off_10":"20","evt_off_11":"23","evt_off_12":"13","evt_off_13":"NP","evt_on_1":"12","evt_on_2":"9","evt_on_3":"13","evt_on_4":"23","evt_on_5":"NP","evt_on_6":"25","evt_on_7":"NP","evt_on_8":"3","evt_on_9":"11","evt_on_10":"10","evt_on_11":"22"},"dept_s1_statistics":{"evt_off_1":"13","evt_off_2":"13","evt_off_3":"26","evt_off_4":"6","evt_off_5":"26","evt_off_6":"6","evt_off_7":"2","evt_off_8":"27","evt_off_9":"3","evt_off_10":"22","evt_off_11":"10","evt_off_12":"26","evt_off_13":"NP","evt_on_1":"1","evt_on_2":"12","evt_on_3":"22","evt_on_4":"17","evt_on_5":"NP","evt_on_6":"3","evt_on_7":"4","evt_on_8":"22","evt_on_9":"21","evt_on_10":"12","evt_on_11":"NP"},"dept_s1_tamil":{"evt_off_1":"9","evt_off_2":"20","evt_off_3":"14","evt_off_4":"11","evt_off_5":"7","evt_off_6":"5","evt_off_7":"22","evt_off_8":"21","evt_off_9":"26","evt_off_10":"8","evt_off_11":"29","evt_off_12":"NP","evt_off_13":"NP","evt_on_1":"28","evt_on_2":"14","evt_on_3":"20","evt_on_4":"24","evt_on_5":"21","evt_on_6":"8","evt_on_7":"7","evt_on_8":"27","evt_on_9":"6","evt_on_10":"NP","evt_on_11":"5"},"dept_s2_ai":{"evt_off_1":"19","evt_off_2":"25","evt_off_3":"25","evt_off_4":"24","evt_off_5":"24","evt_off_6":"3","evt_off_7":"14","evt_off_8":"22","evt_off_9":"19","evt_off_10":"2","evt_off_11":"11","evt_off_12":"3","evt_off_13":"5","evt_on_1":"11","evt_on_2":"24","evt_on_3":"1","evt_on_4":"9","evt_on_5":"19","evt_on_6":"20","evt_on_7":"17","evt_on_8":"15","evt_on_9":"23","evt_on_10":"14","evt_on_11":"23"},"dept_s2_bvoc_sd":{"evt_off_1":"8","evt_off_2":"21","evt_off_3":"6","evt_off_4":"25","evt_off_5":"6","evt_off_6":"13","evt_off_7":"7","evt_off_8":"2","evt_off_9":"2","evt_off_10":"5","evt_off_11":"20","evt_off_12":"8","evt_off_13":"13","evt_on_1":"4","evt_on_2":"15","evt_on_3":"4","evt_on_4":"7","evt_on_5":"2","evt_on_6":"13","evt_on_7":"NP","evt_on_8":"20","evt_on_9":"20","evt_on_10":"NP","evt_on_11":"NP"},"dept_s2_bvoc_viscom":{"evt_off_1":"20","evt_off_2":"15","evt_off_3":"2","evt_off_4":"2","evt_off_5":"15","evt_off_6":"15","evt_off_7":"23","evt_off_8":"6","evt_off_9":"20","evt_off_10":"21","evt_off_11":"2","evt_off_12":"1","evt_off_13":"2","evt_on_1":"23","evt_on_2":"13","evt_on_3":"11","evt_on_4":"22","evt_on_5":"4","evt_on_6":"29","evt_on_7":"9","evt_on_8":"2","evt_on_9":"3","evt_on_10":"19","evt_on_11":"19"},"dept_s2_biochem":{"evt_off_1":"28","evt_off_2":"1","evt_off_3":"21","evt_off_4":"12","evt_off_5":"18","evt_off_6":"29","evt_off_7":"19","evt_off_8":"10","evt_off_9":"5","evt_off_10":"1","evt_off_11":"9","evt_off_12":"28","evt_off_13":"21","evt_on_1":"27","evt_on_2":"11","evt_on_3":"2","evt_on_4":"16","evt_on_5":"6","evt_on_6":"1","evt_on_7":"13","evt_on_8":"5","evt_on_9":"7","evt_on_10":"25","evt_on_11":"7"},"dept_s2_bba":{"evt_off_1":"23","evt_off_2":"2","evt_off_3":"27","evt_off_4":"28","evt_off_5":"25","evt_off_6":"23","evt_off_7":"NP","evt_off_8":"26","evt_off_9":"22","evt_off_10":"24","evt_off_11":"14","evt_off_12":"20","evt_off_13":"20","evt_on_1":"22","evt_on_2":"27","evt_on_3":"NP","evt_on_4":"6","evt_on_5":"NP","evt_on_6":"5","evt_on_7":"14","evt_on_8":"13","evt_on_9":"NP","evt_on_10":"17","evt_on_11":"21"},"dept_s2_ba":{"evt_off_1":"7","evt_off_2":"27","evt_off_3":"16","evt_off_4":"18","evt_off_5":"4","evt_off_6":"25","evt_off_7":"16","evt_off_8":"14","evt_off_9":"25","evt_off_10":"12","evt_off_11":"24","evt_off_12":"27","evt_off_13":"12","evt_on_1":"14","evt_on_2":"10","evt_on_3":"NP","evt_on_4":"5","evt_on_5":"15","evt_on_6":"7","evt_on_7":"NP","evt_on_8":"21","evt_on_9":"19","evt_on_10":"7","evt_on_11":"NP"},"dept_s2_commerce":{"evt_off_1":"3","evt_off_2":"3","evt_off_3":"9","evt_off_4":"29","evt_off_5":"5","evt_off_6":"2","evt_off_7":"20","evt_off_8":"23","evt_off_9":"14","evt_off_10":"23","evt_off_11":"8","evt_off_12":"4","evt_off_13":"18","evt_on_1":"9","evt_on_2":"19","evt_on_3":"NP","evt_on_4":"NP","evt_on_5":"5","evt_on_6":"15","evt_on_7":"16","evt_on_8":"1","evt_on_9":"16","evt_on_10":"1","evt_on_11":"16"},"dept_s2_commerce_ca":{"evt_off_1":"17","evt_off_2":"24","evt_off_3":"7","evt_off_4":"7","evt_off_5":"10","evt_off_6":"10","evt_off_7":"8","evt_off_8":"4","evt_off_9":"1","evt_off_10":"17","evt_off_11":"15","evt_off_12":"9","evt_off_13":"17","evt_on_1":"10","evt_on_2":"8","evt_on_3":"17","evt_on_4":"20","evt_on_5":"17","evt_on_6":"11","evt_on_7":"1","evt_on_8":"25","evt_on_9":"2","evt_on_10":"13","evt_on_11":"1"},"dept_s2_commerce_hons":{"evt_off_1":"16","evt_off_2":"6","evt_off_3":"4","evt_off_4":"20","evt_off_5":"23","evt_off_6":"14","evt_off_7":"17","evt_off_8":"3","evt_off_9":"15","evt_off_10":"18","evt_off_11":"13","evt_off_12":"18","evt_off_13":"3","evt_on_1":"24","evt_on_2":"17","evt_on_3":"19","evt_on_4":"26","evt_on_5":"13","evt_on_6":"14","evt_on_7":"10","evt_on_8":"14","evt_on_9":"10","evt_on_10":"20","evt_on_11":"NP"},"dept_s2_cs":{"evt_off_1":"2","evt_off_2":"7","evt_off_3":"11","evt_off_4":"8","evt_off_5":"12","evt_off_6":"8","evt_off_7":"12","evt_off_8":"20","evt_off_9":"13","evt_off_10":"27","evt_off_11":"18","evt_off_12":"16","evt_off_13":"25","evt_on_1":"18","evt_on_2":"3","evt_on_3":"NP","evt_on_4":"2","evt_on_5":"10","evt_on_6":"21","evt_on_7":"NP","evt_on_8":"26","evt_on_9":"26","evt_on_10":"22","evt_on_11":"6"},"dept_s2_ds":{"evt_off_1":"21","evt_off_2":"12","evt_off_3":"18","evt_off_4":"10","evt_off_5":"29","evt_off_6":"1","evt_off_7":"4","evt_off_8":"19","evt_off_9":"17","evt_off_10":"15","evt_off_11":"16","evt_off_12":"25","evt_off_13":"1","evt_on_1":"NP","evt_on_2":"25","evt_on_3":"15","evt_on_4":"11","evt_on_5":"23","evt_on_6":"24","evt_on_7":"NP","evt_on_8":"12","evt_on_9":"9","evt_on_10":"6","evt_on_11":"NP"},"dept_s2_electronics":{"evt_off_1":"27","evt_off_2":"14","evt_off_3":"24","evt_off_4":"1","evt_off_5":"13","evt_off_6":"27","evt_off_7":"NP","evt_off_8":"24","evt_off_9":"4","evt_off_10":"16","evt_off_11":"12","evt_off_12":"17","evt_off_13":"23","evt_on_1":"19","evt_on_2":"6","evt_on_3":"14","evt_on_4":"NP","evt_on_5":"12","evt_on_6":"26","evt_on_7":"NP","evt_on_8":"23","evt_on_9":"NP","evt_on_10":"21","evt_on_11":"2"},"dept_s2_english":{"evt_off_1":"11","evt_off_2":"4","evt_off_3":"1","evt_off_4":"14","evt_off_5":"20","evt_off_6":"7","evt_off_7":"21","evt_off_8":"16","evt_off_9":"10","evt_off_10":"19","evt_off_11":"17","evt_off_12":"11","evt_off_13":"14","evt_on_1":"5","evt_on_2":"28","evt_on_3":"16","evt_on_4":"1","evt_on_5":"18","evt_on_6":"19","evt_on_7":"NP","evt_on_8":"4","evt_on_9":"24","evt_on_10":"2","evt_on_11":"9"},"dept_s2_it":{"evt_off_1":"29","evt_off_2":"29","evt_off_3":"3","evt_off_4":"19","evt_off_5":"17","evt_off_6":"22","evt_off_7":"13","evt_off_8":"11","evt_off_9":"6","evt_off_10":"6","evt_off_11":"3","evt_off_12":"23","evt_off_13":"15","evt_on_1":"2","evt_on_2":"22","evt_on_3":"10","evt_on_4":"14","evt_on_5":"24","evt_on_6":"23","evt_on_7":"NP","evt_on_8":"19","evt_on_9":"13","evt_on_10":"16","evt_on_11":"12"},"dept_s2_physics":{"evt_off_1":"18","evt_off_2":"17","evt_off_3":"10","evt_off_4":"22","evt_off_5":"1","evt_off_6":"4","evt_off_7":"3","evt_off_8":"25","evt_off_9":"9","evt_off_10":"10","evt_off_11":"28","evt_off_12":"12","evt_off_13":"6","evt_on_1":"8","evt_on_2":"29","evt_on_3":"8","evt_on_4":"21","evt_on_5":"NP","evt_on_6":"10","evt_on_7":"NP","evt_on_8":"29","evt_on_9":"22","evt_on_10":"15","evt_on_11":"15"},"dept_s2_psychology":{"evt_off_1":"26","evt_off_2":"22","evt_off_3":"22","evt_off_4":"21","evt_off_5":"11","evt_off_6":"16","evt_off_7":"5","evt_off_8":"18","evt_off_9":"8","evt_off_10":"26","evt_off_11":"6","evt_off_12":"19","evt_off_13":"7","evt_on_1":"26","evt_on_2":"18","evt_on_3":"21","evt_on_4":"8","evt_on_5":"7","evt_on_6":"4","evt_on_7":"15","evt_on_8":"16","evt_on_9":"1","evt_on_10":"5","evt_on_11":"13"},"dept_s2_sf":{"evt_off_1":"1","evt_off_2":"19","evt_off_3":"5","evt_off_4":"4","evt_off_5":"22","evt_off_6":"11","evt_off_7":"26","evt_off_8":"28","evt_off_9":"18","evt_off_10":"28","evt_off_11":"7","evt_off_12":"7","evt_off_13":"4","evt_on_1":"17","evt_on_2":"21","evt_on_3":"6","evt_on_4":"12","evt_on_5":"8","evt_on_6":"22","evt_on_7":"NP","evt_on_8":"17","evt_on_9":"NP","evt_on_10":"NP","evt_on_11":"NP"}};

const DEFAULT_SETTINGS = {
  festivalTitle: 'INDEP 2026',
  tagline: 'Where Talent Meets Celebration',
  festivalDates: '24th & 25th January 2026',
  maxEventsPerStudent: 4,
  maxTeamsPerEventPerDept: 1,
  developerMode: false,
  systemStatus: 'open',
  contactPhone: '+91 98765 43210',
  contactEmail: 'indep@sjctni.edu',
  venueText: "St. Joseph's College, Tiruchirappalli - 620002"
};

class IndepDataEngine {
  static init() {
    // One-time clean migration to remove any legacy sample data
    if (!localStorage.getItem(STORAGE_KEYS.CLEAN_VERSION)) {
      [
        STORAGE_KEYS.DEPARTMENTS,
        STORAGE_KEYS.EVENTS,
        STORAGE_KEYS.REGISTRATIONS,
        STORAGE_KEYS.SUBMISSIONS,
        STORAGE_KEYS.ANNOUNCEMENTS,
        STORAGE_KEYS.GALLERY,
        STORAGE_KEYS.STAFF_USERS,
        STORAGE_KEYS.ATTENDANCE,
        STORAGE_KEYS.NOTIFICATIONS,
        STORAGE_KEYS.ACTIVITIES
      ].forEach(k => localStorage.removeItem(k));
      localStorage.setItem(STORAGE_KEYS.CLEAN_VERSION, 'true');
    }

    const arrayKeys = [
      STORAGE_KEYS.DEPARTMENTS,
      STORAGE_KEYS.EVENTS,
      STORAGE_KEYS.REGISTRATIONS,
      STORAGE_KEYS.SUBMISSIONS,
      STORAGE_KEYS.ANNOUNCEMENTS,
      STORAGE_KEYS.GALLERY,
      STORAGE_KEYS.STAFF_USERS,
      STORAGE_KEYS.ATTENDANCE,
      STORAGE_KEYS.NOTIFICATIONS,
      STORAGE_KEYS.ACTIVITIES,
      STORAGE_KEYS.JUDGE_SCORES
    ];

    arrayKeys.forEach(k => {
      if (!localStorage.getItem(k)) {
        localStorage.setItem(k, JSON.stringify([]));
      }
    });
    if (!localStorage.getItem(STORAGE_KEYS.JUDGE_RUBRICS)) {
      localStorage.setItem(STORAGE_KEYS.JUDGE_RUBRICS, JSON.stringify({}));
    }

    if (!localStorage.getItem(STORAGE_KEYS.SETTINGS)) {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(DEFAULT_SETTINGS));
    }

    // Non-destructive upgrade: ensure Group Song Indian & Western include both PDF & MP3,
    // enable submissions/registrations where not yet explicitly disabled, and apply missing PDF deadlines.
    try {
      const existingEvs = JSON.parse(localStorage.getItem(STORAGE_KEYS.EVENTS) || '[]');
      if (this.applyScheduleDefaultsToEvents(existingEvs)) {
        localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(existingEvs));
      }
    } catch (e) {}

    if (!localStorage.getItem(STORAGE_KEYS.REF_SEEDED)) {
      const curEvs = JSON.parse(localStorage.getItem(STORAGE_KEYS.EVENTS) || '[]');
      const evByName = new Map(curEvs.map(e => [(e.name || '').trim().toLowerCase(), e]));
      DEFAULT_REF_EVENTS.forEach(refEv => {
        const keyNm = refEv.name.trim().toLowerCase();
        if (!evByName.has(keyNm)) {
          curEvs.push(refEv);
          evByName.set(keyNm, refEv);
        } else {
          const existing = evByName.get(keyNm);
          if (refEv.id === 'evt_off_13') existing.docFormatRequired = 'URL';
          if (refEv.accompanistsAllowed) {
            existing.minParticipants = refEv.minParticipants;
            existing.maxParticipants = refEv.maxParticipants;
            existing.accompanistsAllowed = true;
            existing.maxAccompanists = refEv.maxAccompanists;
          }
        }
      });
      localStorage.setItem(STORAGE_KEYS.EVENTS, JSON.stringify(curEvs));

      const curDepts = JSON.parse(localStorage.getItem(STORAGE_KEYS.DEPARTMENTS) || '[]');
      const deptUsers = new Set(curDepts.map(d => (d.username || '').trim().toLowerCase()));
      DEFAULT_REF_DEPARTMENTS.forEach(refDept => {
        if (!deptUsers.has(refDept.username.trim().toLowerCase())) {
          curDepts.push(refDept);
          deptUsers.add(refDept.username.trim().toLowerCase());
        }
      });
      localStorage.setItem(STORAGE_KEYS.DEPARTMENTS, JSON.stringify(curDepts));

      localStorage.setItem(STORAGE_KEYS.REF_SEEDED, 'true');
    }

    // One-time cleanup: remove stray Shift II Mathematics (s2_maths) if unused so total Departments = 29
    if (!localStorage.getItem('indep2026_dept29_v1')) {
      try {
        const curDepts = JSON.parse(localStorage.getItem(STORAGE_KEYS.DEPARTMENTS) || '[]');
        const curRegs = JSON.parse(localStorage.getItem(STORAGE_KEYS.REGISTRATIONS) || '[]');
        const curSubs = JSON.parse(localStorage.getItem(STORAGE_KEYS.SUBMISSIONS) || '[]');
        const used = curRegs.some(r => r.departmentId === 'dept_s2_maths') || curSubs.some(s => s.departmentId === 'dept_s2_maths');
        if (!used && curDepts.some(d => d.id === 'dept_s2_maths' || d.username === 's2_maths')) {
          const cleaned = curDepts.filter(d => d.id !== 'dept_s2_maths' && d.username !== 's2_maths');
          localStorage.setItem(STORAGE_KEYS.DEPARTMENTS, JSON.stringify(cleaned));
        }
        localStorage.setItem('indep2026_dept29_v1', 'true');
      } catch (e) {}
    }
  }

  static get(key) {
    this.init();
    const storageKey = STORAGE_KEYS[key] || key;
    if (this._memoryFallback && Object.prototype.hasOwnProperty.call(this._memoryFallback, storageKey)) {
      return this._memoryFallback[storageKey];
    }
    try {
      const data = localStorage.getItem(storageKey);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('Error reading localStorage for key:', key, e);
      return [];
    }
  }

  static set(key, value) {
    const storageKey = STORAGE_KEYS[key] || key;
    if (!this._memoryFallback) this._memoryFallback = {};
    this._memoryFallback[storageKey] = value;

    let savedLocal = false;
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
      savedLocal = true;
    } catch (e) {
      console.warn('localStorage quota reached for key, using memory + server sync:', key, e);
    }

    if (key !== 'CURRENT_USER') {
      this.pushKeyToServer(key, value);
    }
    return savedLocal || key !== 'CURRENT_USER';
  }

  static async pushKeyToServer(key, value) {
    try {
      const bodyStr = JSON.stringify({ key, value });
      const res = await fetch('api/sync.php?action=save_key', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: bodyStr,
        keepalive: bodyStr.length < 60000
      });
      const ct = res.headers.get('content-type') || '';
      if (!ct.includes('application/json')) {
        this._dbConnected = false;
        return { ok: false, reason: 'no-php' };
      }
      const json = await res.json();
      const ok = Boolean(res.ok && json.success);
      this._dbConnected = ok;
      if (!ok) {
        window.dispatchEvent(new CustomEvent('indep:db-error', { detail: json.message || 'Database save failed' }));
      }
      return { ok, message: json.message || '' };
    } catch (e) {
      this._dbConnected = false;
      return { ok: false, reason: 'network' };
    }
  }

  static async pushAllToServer() {
    const keys = [
      'DEPARTMENTS', 'EVENTS', 'REGISTRATIONS', 'SUBMISSIONS',
      'ANNOUNCEMENTS', 'GALLERY', 'STAFF_USERS', 'ATTENDANCE',
      'NOTIFICATIONS', 'ACTIVITIES', 'SETTINGS', 'JUDGE_RUBRICS', 'JUDGE_SCORES'
    ];
    let synced = 0;
    let lastErr = '';
    for (const k of keys) {
      const val = this.get(k);
      const r = await this.pushKeyToServer(k, val);
      if (r.ok) synced++;
      else if (r.message) lastErr = r.message;
    }
    return { synced, total: keys.length, error: lastErr };
  }

  static async syncAuthFromServer() {
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 4000) : null;
    try {
      const res = await fetch('api/sync.php?action=load_auth', {
        cache: 'no-store',
        signal: ctrl ? ctrl.signal : undefined
      });
      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) return false;
      const json = await res.json();
      if (json && json.success && json.data) {
        this._dbConnected = true;
        if (!this._memoryFallback) this._memoryFallback = {};
        Object.keys(json.data).forEach(k => {
          if (STORAGE_KEYS[k] && k !== 'CURRENT_USER') {
            this._memoryFallback[STORAGE_KEYS[k]] = json.data[k];
            try { localStorage.setItem(STORAGE_KEYS[k], JSON.stringify(json.data[k])); } catch (e) {}
          }
        });
        return true;
      }
    } catch (e) {} finally {
      if (timer) clearTimeout(timer);
    }
    return false;
  }

  static applyScheduleDefaultsToEvents(existingEvs) {
    if (!Array.isArray(existingEvs) || existingEvs.length === 0) return false;
    const refById = new Map(DEFAULT_REF_EVENTS.map(e => [e.id, e]));
    let evUpdated = false;
    existingEvs.forEach(ev => {
      const nm = String(ev.name || '').trim().toLowerCase();
      if ((ev.id === 'evt_on_9' || ev.id === 'evt_on_10' || nm === 'group song - indian' || nm === 'group song - western') &&
          !/\btext\b/i.test(String(ev.docFormatRequired || ''))) {
        ev.docFormatRequired = 'TEXT, PDF, MP3';
        evUpdated = true;
      }
      if ((ev.id === 'evt_on_4' || ev.id === 'evt_on_5' || nm === 'folk dance' || nm === 'western dance')) {
        if (!/\btext\b/i.test(String(ev.docFormatRequired || ''))) {
          ev.docFormatRequired = 'TEXT, MP3';
          evUpdated = true;
        }
        const danceTextDone = localStorage.getItem('indep2026_dance_text_v1');
        if (!danceTextDone || !ev.textSubmissionLabel) {
          ev.textSubmissionLabel = 'Song, Album or music';
          evUpdated = true;
        }
        if (!danceTextDone || !ev.textSubmissionHint) {
          ev.textSubmissionHint = 'Example: music name, Album — For multiple songs, separate with comma (,)';
          evUpdated = true;
        }
      }
      const ref = refById.get(ev.id) || DEFAULT_REF_EVENTS.find(r => r.name.trim().toLowerCase() === nm);
      if (ref) {
        if (ref.id === 'evt_off_6' && ev.time === '11:30 AM') { ev.time = '02:30 PM'; evUpdated = true; }
        if (ref.submissionEnabled && ev.submissionEnabled === undefined) {
          ev.submissionEnabled = true;
          evUpdated = true;
        }
        if (ref.submissionDeadlineAt && !ev.submissionDeadlineAt && !ev.submissionDeadlineEnabled) {
          ev.submissionDeadlineEnabled = true;
          ev.submissionDeadlineAt = ref.submissionDeadlineAt;
          evUpdated = true;
        }
        if (ref.submissionDeadlinesByFormat) {
          if (!ev.submissionDeadlinesByFormat) {
            ev.submissionDeadlinesByFormat = JSON.parse(JSON.stringify(ref.submissionDeadlinesByFormat));
            evUpdated = true;
          } else {
            ['text', 'pdf', 'mp3'].forEach(fk => {
              if (ref.submissionDeadlinesByFormat[fk] && !ev.submissionDeadlinesByFormat[fk]) {
                ev.submissionDeadlinesByFormat[fk] = JSON.parse(JSON.stringify(ref.submissionDeadlinesByFormat[fk]));
                evUpdated = true;
              } else if (ev.submissionDeadlinesByFormat[fk] && ev.submissionDeadlinesByFormat[fk].submissionEnabled === undefined) {
                ev.submissionDeadlinesByFormat[fk].submissionEnabled = true;
                evUpdated = true;
              }
            });
          }
        }
      }
      if (!ev.regDeadlineAt && !ev.regDeadlineEnabled) {
        ev.regDeadlineEnabled = true;
        ev.regDeadlineAt = (ref && ref.regDeadlineAt) ? ref.regDeadlineAt : (ev.category === 'Off-stage' ? '2026-12-13T17:00' : '2026-12-16T17:00');
        evUpdated = true;
      }
    });
    if (!localStorage.getItem('indep2026_dance_text_v1')) {
      localStorage.setItem('indep2026_dance_text_v1', 'true');
    }
    return evUpdated;
  }

  static async syncFromServer() {
    if (this._syncPromise) return this._syncPromise;
    this._syncPromise = (async () => {
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), 20000) : null;
      try {
        const res = await fetch('api/sync.php?action=load_all', {
          cache: 'no-store',
          signal: ctrl ? ctrl.signal : undefined
        });
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return false;

        const json = await res.json();
        if (json && json.success && json.data) {
          this._dbConnected = true;
          if (Array.isArray(json.data.EVENTS) && this.applyScheduleDefaultsToEvents(json.data.EVENTS)) {
            this.pushKeyToServer('EVENTS', json.data.EVENTS);
          }

          // Rescue any local-only SUBMISSIONS not yet on server (non-destructive merge)
          try {
            const localSubs = this.get('SUBMISSIONS');
            const serverSubs = Array.isArray(json.data.SUBMISSIONS) ? json.data.SUBMISSIONS : [];
            if (Array.isArray(localSubs) && localSubs.length > 0) {
              const serverIds = new Set(serverSubs.map(s => s && s.id).filter(Boolean));
              const unsyncedSubs = localSubs.filter(s => s && s.id && !serverIds.has(s.id));
              if (unsyncedSubs.length > 0) {
                json.data.SUBMISSIONS = [...serverSubs, ...unsyncedSubs];
                unsyncedSubs.forEach(s => {
                  fetch('api/sync.php?action=upsert_item', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ key: 'SUBMISSIONS', item: s })
                  }).catch(() => {});
                });
              }
            }
          } catch (e) {}

          if (!this._memoryFallback) this._memoryFallback = {};
          Object.keys(json.data).forEach(k => {
            if (STORAGE_KEYS[k] && k !== 'CURRENT_USER') {
              this._memoryFallback[STORAGE_KEYS[k]] = json.data[k];
              try { localStorage.setItem(STORAGE_KEYS[k], JSON.stringify(json.data[k])); } catch (e) {}
            }
          });
          window.dispatchEvent(new CustomEvent('indep:db-synced', { detail: json.data }));
          return true;
        }
      } catch (e) {
        // Static preview fallback or timeout
      } finally {
        if (timer) clearTimeout(timer);
        this._syncPromise = null;
      }
      return false;
    })();
    return this._syncPromise;
  }

  static resetAllData() {
    Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
    localStorage.setItem(STORAGE_KEYS.CLEAN_VERSION, 'true');
    this.init();
    fetch('api/sync.php?action=reset_all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ confirm: 'INDEP_RESET_CONFIRMED' })
    }).catch(() => {});
  }

  static _applyLocalCache(key, value) {
    const storageKey = STORAGE_KEYS[key] || key;
    if (!this._memoryFallback) this._memoryFallback = {};
    this._memoryFallback[storageKey] = value;
    try {
      localStorage.setItem(storageKey, JSON.stringify(value));
    } catch (e) {}
  }

  static async upsertItem(key, item) {
    const cur = Array.isArray(this.get(key)) ? [...this.get(key)] : [];
    const idx = cur.findIndex(x => x && x.id === item.id);
    if (idx >= 0) cur[idx] = item;
    else cur.push(item);
    this._applyLocalCache(key, cur);

    try {
      const res = await fetch('api/sync.php?action=upsert_item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key, item })
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const json = await res.json();
        if (json && json.success && Array.isArray(json.data)) {
          this._dbConnected = true;
          this._applyLocalCache(key, json.data);
          return { ok: true, data: json.data };
        }
      }
    } catch (e) {}
    return { ok: false, data: cur };
  }

  static async appendActivity(item) {
    const cur = Array.isArray(this.get('ACTIVITIES')) ? [...this.get('ACTIVITIES')] : [];
    const next = [item, ...cur.filter(x => x && x.id !== item.id)].slice(0, 300);
    this._applyLocalCache('ACTIVITIES', next);

    try {
      const res = await fetch('api/sync.php?action=append_activity', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item })
      });
      const ct = res.headers.get('content-type') || '';
      if (res.ok && ct.includes('application/json')) {
        const json = await res.json();
        if (json && json.success && Array.isArray(json.data)) {
          this._dbConnected = true;
          this._applyLocalCache('ACTIVITIES', json.data);
          return { ok: true, data: json.data };
        }
      }
    } catch (e) {}
    return { ok: false, data: next };
  }

  static logActivity(text, type = 'general', actor = null, role = null) {
    const user = this.getCurrentUser();
    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' • ' + now.toLocaleDateString();
    const entry = {
      id: 'act_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
      text,
      time: timeStr,
      timestamp: now.toISOString(),
      type,
      actor: actor || (user ? (user.name || user.departmentName || user.username) : 'System'),
      role: role || (user ? user.role : 'system')
    };
    this.appendActivity(entry);
  }

  static pushNotification(title, message, forRole = 'all') {
    const notifs = this.get('NOTIFICATIONS');
    notifs.unshift({
      id: 'notif_' + Date.now(),
      title,
      message,
      time: 'Just now',
      read: false,
      forRole
    });
    this.set('NOTIFICATIONS', notifs);
  }

  static addNotification(text, type = 'info') {
    this.pushNotification('Festival Alert', text, 'all');
  }

  static countStudentEvents(rollNumber) {
    if (!rollNumber) return 0;
    const cleanRoll = rollNumber.trim().toUpperCase();
    const regs = this.get('REGISTRATIONS') || [];
    let count = 0;

    regs.forEach(r => {
      if (r.type === 'Individual') {
        if (r.participant && r.participant.rollNo && r.participant.rollNo.trim().toUpperCase() === cleanRoll) {
          count++;
        } else if (Array.isArray(r.participants) && r.participants.some(p => (p.roll || p.rollNo || '').trim().toUpperCase() === cleanRoll)) {
          count++;
        }
      } else if (r.type === 'Team') {
        const list = r.members || r.participants || [];
        if (Array.isArray(list) && list.some(m => (m.rollNo || m.roll || '').trim().toUpperCase() === cleanRoll)) {
          count++;
        }
      }
    });

    return count;
  }

  static getPresetLot(departmentId, eventId) {
    if (!departmentId || !eventId) return null;
    const deptLots = PRESET_EVENT_LOTS[departmentId];
    if (!deptLots) return null;
    return Object.prototype.hasOwnProperty.call(deptLots, eventId) ? String(deptLots[eventId]) : null;
  }

  static getCurrentUser() {
    try {
      const u = localStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      return u ? JSON.parse(u) : null;
    } catch (e) {
      return null;
    }
  }

  static setCurrentUser(user) {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  }
}

IndepDataEngine.init();
IndepDataEngine.syncFromServer();
window.IndepDataEngine = IndepDataEngine;
