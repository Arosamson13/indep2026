<?php
/**
 * INDEP 2026 - Reference Seed Data (Events & Shift I / Shift II Teams)
 * Source: https://indep2026.github.io/indep/
 */

declare(strict_types=1);

function getIndepReferenceEvents(): array {
    $one = 'Only one participant per team.';
    return [
        ['id' => 'evt_off_1', 'name' => 'Poetry Writing in Tamil', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-14', 'time' => '11:30 AM', 'venue' => 'Rev. Fr. K. P. Joseph Hall', 'duration' => '1 hour', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, 'Duration: 1 hour.', 'Topic will be given on the spot.']],
        ['id' => 'evt_off_2', 'name' => 'Poetry Writing in English', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-14', 'time' => '11:30 AM', 'venue' => 'Rev. Fr. K. P. Joseph Hall', 'duration' => '1 hour', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, 'Duration: 1 hour.', 'Topic will be given on the spot.']],
        ['id' => 'evt_off_3', 'name' => 'Cartooning', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-14', 'time' => '11:30 AM', 'venue' => 'Rev. Fr. K. P. Joseph Hall', 'duration' => '1 hour', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, 'Only chart will be provided; bring other necessary things.', 'Theme will be announced on the spot.', 'Duration: 1 hour.']],
        ['id' => 'evt_off_4', 'name' => 'Dancing Brush', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-14', 'time' => '02:30 PM', 'venue' => 'Rev. Fr. K. P. Joseph Hall', 'duration' => '2 hours', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => ['Only one participant is allowed.', 'Duration: 2 hours.', 'Bring your own materials (only watercolours).', 'Only chart paper will be given.', 'Topics will be given on the spot.']],
        ['id' => 'evt_off_5', 'name' => 'Poster Making', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-15', 'time' => '11:30 AM', 'venue' => 'Rev. Fr. K. P. Joseph Hall', 'duration' => '2 hours', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, 'Duration: 2 hours.', 'Bring necessary materials; only chart paper is provided.', 'Topic given on the spot.', 'Paper cuttings are not allowed.', 'Judged on Caption, Presentation, and Creativity & Overall effect.']],
        ['id' => 'evt_off_6', 'name' => 'Collage', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-15', 'time' => '11:30 AM', 'venue' => 'Fr K P Joseph Hall', 'duration' => '2 hours', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, 'Duration: 2 hours.', 'Bring articles like blade, gum and scissors.', 'Only chart paper is provided; only paper materials may be used.', 'Topic given on the spot.']],
        ['id' => 'evt_off_7', 'name' => 'Rangoli', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-17', 'time' => '02:00 PM', 'venue' => 'In front of Lawley Hall', 'duration' => '1 hour', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, 'Bring the necessary things.', 'Theme announced on the spot.', 'Duration: 1 hour.']],
        ['id' => 'evt_off_8', 'name' => 'Essay Writing in Tamil', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-16', 'time' => '11:30 AM', 'venue' => 'Fr. K. P. Joseph Hall', 'duration' => '1 hour', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => ['Topic given on the spot.', 'Time: one hour.', 'Maximum three pages.']],
        ['id' => 'evt_off_9', 'name' => 'Essay Writing in English', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-16', 'time' => '11:30 AM', 'venue' => 'Fr. K. P. Joseph Hall', 'duration' => '1 hour', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => ['Topic given on the spot.', 'Time: one hour.', 'Maximum three pages.']],
        ['id' => 'evt_off_10', 'name' => 'Quiz - Prelims', 'category' => 'Off-stage', 'participationType' => 'Team', 'date' => '2026-12-16', 'time' => '10:00 AM', 'venue' => 'JCICT Centre', 'duration' => '1 hour', 'minParticipants' => 2, 'maxParticipants' => 2, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => ['Two candidates from each team.', 'Computer Based Test (CBT) for 100 marks.', 'General Knowledge questions of degree standard.', 'Finals the same day at 3.30 pm in Commerce AV Hall.']],
        ['id' => 'evt_off_11', 'name' => 'Spot Photography', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-16', 'time' => '03:00 PM', 'venue' => 'In front of Arrupe Library Building', 'duration' => '1 hour', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => ['Only one participant from each team.', 'Bring your own camera.', 'Show the camera storage before the event to confirm no photos are preloaded.', 'Submit only one photo for judging.']],
        ['id' => 'evt_off_12', 'name' => 'Reels Contest', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-14', 'time' => '05:00 PM', 'venue' => 'INDEP Portal', 'duration' => '1 min', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'MP4', 'status' => 'active', 'rules' => ['Reel should emphasise the importance of Placement.', 'Duration: one minute.', 'Submit the MP4 file on the portal by 14.12.2026 (5.00 pm).', 'Orientation: 9:16 or 16:9.']],
        ['id' => 'evt_off_13', 'name' => 'INDEP Director', 'category' => 'Off-stage', 'participationType' => 'Individual', 'date' => '2026-12-14', 'time' => '05:00 PM', 'venue' => 'Screened only for judges', 'duration' => '5 min', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'URL', 'status' => 'active', 'rules' => ['Only one participant (Director of the film) from each department.', 'The short film must be original.', 'Duration: 5 minutes; Tamil or English.', 'Upload to YouTube in Private mode, share with indep@mail.sjctni.edu and submit the URL on the portal by 14-12-2026, 5.00 pm.']],
        ['id' => 'evt_on_1', 'name' => 'Elocution in Tamil', 'category' => 'On-stage', 'participationType' => 'Individual', 'date' => '2026-12-18', 'time' => '11:00 AM', 'venue' => 'Commerce AV Hall', 'duration' => '3 min', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, 'Duration: 3 minutes.', 'Topic is sent in the official WhatsApp group at 9:30 am the same day.']],
        ['id' => 'evt_on_2', 'name' => 'Elocution in English', 'category' => 'On-stage', 'participationType' => 'Individual', 'date' => '2026-12-18', 'time' => '02:00 PM', 'venue' => 'Commerce AV Hall', 'duration' => '3 min', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, 'Duration: 3 minutes.', 'Topic is sent in the official WhatsApp group at 12:30 pm the same day.']],
        ['id' => 'evt_on_3', 'name' => 'Classical Dance', 'category' => 'On-stage', 'participationType' => 'Individual', 'date' => '2026-12-18', 'time' => '10:00 AM', 'venue' => 'Toulouse Arena', 'duration' => '4 min', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'MP3', 'status' => 'active', 'rules' => ['Only one dancer per team.', 'Duration: 4 minutes.', 'No film song.', 'Upload music on the portal by 10-12-2026, 11.59 pm.']],
        ['id' => 'evt_on_4', 'name' => 'Folk Dance', 'category' => 'On-stage', 'participationType' => 'Team', 'date' => '2026-12-18', 'time' => '11:30 AM', 'venue' => 'Toulouse Arena', 'duration' => '4 min', 'minParticipants' => 6, 'maxParticipants' => 8, 'docFormatRequired' => 'MP3', 'status' => 'active', 'rules' => ['Team of 6 to 8 students.', 'No accompanists or professionals.', '4 minutes per team.', 'Upload MP3 by 09-12-2026, 11.59 pm.']],
        ['id' => 'evt_on_5', 'name' => 'Western Dance', 'category' => 'On-stage', 'participationType' => 'Team', 'date' => '2026-12-18', 'time' => '02:00 PM', 'venue' => 'Toulouse Arena', 'duration' => '4 min', 'minParticipants' => 6, 'maxParticipants' => 8, 'docFormatRequired' => 'MP3', 'status' => 'active', 'rules' => ['Team of 6 to 8 students.', '4 minutes per team.', 'Upload music by 09-12-2026, 11.59 pm.']],
        ['id' => 'evt_on_6', 'name' => 'Adz Up', 'category' => 'On-stage', 'participationType' => 'Team', 'date' => '2026-12-18', 'time' => '10:30 AM', 'venue' => 'Lawley Hall', 'duration' => '3 min', 'minParticipants' => 4, 'maxParticipants' => 6, 'docFormatRequired' => 'PDF', 'status' => 'active', 'rules' => ['Team of 4 to 6 participants.', 'Duration: 3 minutes.', 'Upload the script by 10-12-2026, 11.59 pm.']],
        ['id' => 'evt_on_7', 'name' => 'Mimicry', 'category' => 'On-stage', 'participationType' => 'Individual', 'date' => '2026-12-18', 'time' => '01:00 PM', 'venue' => 'Lawley Hall', 'duration' => '3 min', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => ['Only one participant.', 'Duration: 3 minutes.', 'Criticising others leads to disqualification.']],
        ['id' => 'evt_on_8', 'name' => 'Skit', 'category' => 'On-stage', 'participationType' => 'Team', 'date' => '2026-12-18', 'time' => '02:15 PM', 'venue' => 'Lawley Hall', 'duration' => '5 min', 'minParticipants' => 4, 'maxParticipants' => 6, 'docFormatRequired' => 'PDF', 'status' => 'active', 'rules' => ['Team of 4 to 6 students; one team per department.', 'Duration: 5 minutes.', 'Upload the script by 10.12.2026, 11.59 pm.']],
        ['id' => 'evt_on_9', 'name' => 'Group Song - Indian', 'category' => 'On-stage', 'participationType' => 'Team', 'date' => '2026-12-18', 'time' => '01:30 PM', 'venue' => 'Fr K P Joseph Hall', 'duration' => '5 min', 'minParticipants' => 4, 'maxParticipants' => 4, 'accompanistsAllowed' => true, 'maxAccompanists' => 3, 'docFormatRequired' => 'PDF, MP3', 'status' => 'active', 'rules' => ['One team per department.', '4 singers and 3 accompanists.', '5 minutes including arrangements.', 'Upload lyrics (PDF) and tone/track (MP3) by 10-12-2026, 11.59 pm.']],
        ['id' => 'evt_on_10', 'name' => 'Group Song - Western', 'category' => 'On-stage', 'participationType' => 'Team', 'date' => '2026-12-18', 'time' => '10:30 AM', 'venue' => 'Fr K P Joseph Hall', 'duration' => '5 min', 'minParticipants' => 4, 'maxParticipants' => 4, 'accompanistsAllowed' => true, 'maxAccompanists' => 3, 'docFormatRequired' => 'PDF, MP3', 'status' => 'active', 'rules' => ['4 singers and 3 accompanists.', '5 minutes including stage arrangements.', 'The song must be in English.', 'Upload lyrics (PDF) and tone/track (MP3) by 10-12-2026, 11.59 pm.']],
        ['id' => 'evt_on_11', 'name' => 'Instrophony', 'category' => 'On-stage', 'participationType' => 'Individual', 'date' => '2026-12-18', 'time' => '01:30 PM', 'venue' => 'SAIL Hall', 'duration' => '4 min', 'minParticipants' => 1, 'maxParticipants' => 1, 'docFormatRequired' => 'None', 'status' => 'active', 'rules' => [$one, '4 minutes per department.', 'Pre-recorded music pieces in keyboards are not allowed.']]
    ];
}

function getIndepReferenceDepartments(): array {
    $teams = [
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
        ['Mathematics', 's2_maths', 'MAT2', 'Shift II'],
        ['Physics', 's2_physics', 'PHY2', 'Shift II'],
        ['Psychology', 's2_psychology', 'PSY', 'Shift II'],
        ['Strategic Finance', 's2_sf', 'SF', 'Shift II'],
    ];

    $out = [];
    foreach ($teams as [$name, $username, $code, $shift]) {
        $out[] = [
            'id' => 'dept_' . $username,
            'name' => "Department of {$name} ({$shift})",
            'code' => $code,
            'shift' => $shift,
            'username' => $username,
            'tempPassword' => 'indep@2026',
            'status' => 'active',
            'presidentName' => 'Not Set',
            'presidentContact' => '',
            'secretaryName' => 'Not Set',
            'secretaryContact' => '',
            'email' => $username . '@mail.sjctni.edu',
            'firstLogin' => true
        ];
    }
    return $out;
}
