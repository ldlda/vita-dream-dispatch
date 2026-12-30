import { releaseAssetUrl } from '@/lib/urls';

const asset = (file: `${string}.${'mp4' | 'mp3' | 'webp'}`) =>
  releaseAssetUrl('day-8-sgc-training-assets', file);

export const media = {
  before: asset('vid-v23-before.mp4'),
  after: asset('vid-v24-after.mp4'),
  oldBrief: asset('briefing-v23-vi.mp3'),
  newBrief: asset('briefing-v24-vi.mp3'),
  specialist: asset('specialist-en.mp3'),
  crewVoice: asset('specialist-vi.mp3'),
  crew: asset('specialist-crew-vi.mp4'),
  wrong: asset('vid-wrong.mp4'),
  right: asset('vid-right.mp4'),
  jingle: asset('morning-jingle-4s.mp3'),
  voice: asset('morning-radio-vi.mp3'),
  radio: asset('morning-radio-full.mp3'),
  poster: asset('ref-yard-poster.webp'),
  freeze: asset('decision-freeze.webp'),
  canvas: asset('dream-workflow-live.webp'),
  sgcGantry: asset('sgc-gantry-crew.webp'),
  sgcPour: asset('sgc-girder-pour.webp'),
} as const;

const brand = 'https://dream.vita.day/brands/383e44ca-9059-449a-9237-34e5ba2caa83';
export const workflow = brand + '/workflows/b6d182db-61f8-49e0-a65c-dd367b57d4f7';
export const playbook = brand + '/playbooks';
export const scenes = [
  ['sgc-dossier', 'SGC'], ['change', 'Change'], ['translation', 'Translation'], ['decision', 'Decision'],
  ['radio', 'Radio'], ['workflow', 'Workflow'], ['priorities', 'Value'], ['pilot', 'Pilot'],
] as const;

export const diff = {
  en: {
    title: 'Digital Handover Procedure', yard: 'Girder Yard', section: 'Section 4.2',
    start: 'Select the girder number in the app.',
    remove: 'Attach one wide photograph of the girder and submit the record.',
    add: ['Take a wide photograph of the girder and a close-up of its identification plate.',
      'Check the plate number against the app. If they match, attach both photos and submit.'],
    stop: 'If the numbers differ, stop and call the supervisor.',
    cue: 'Watch the plate check',
  },
  vi: {
    title: 'Quy trình bàn giao điện tử', yard: 'Bãi đúc dầm', section: 'Mục 4.2',
    start: 'Chọn mã dầm trên ứng dụng.',
    remove: 'Đính kèm một ảnh toàn cảnh dầm rồi gửi phiếu.',
    add: ['Chụp một ảnh toàn cảnh dầm và một ảnh cận cảnh biển mã dầm.',
      'Đối chiếu mã trên biển với mã trên ứng dụng. Nếu trùng khớp, đính kèm đủ hai ảnh rồi gửi phiếu.'],
    stop: 'Nếu mã không khớp, dừng lại và báo cho tổ trưởng.',
    cue: 'Xem bước đối chiếu mã',
  },
};

export const pilot = { days: 30, yards: 2, procedures: 3 };

// Relative speech levels sampled from the released voice tracks.
export const levels = {
  oldBrief: [70, 93, 82, 81, 66, 6, 25, 96, 87, 81, 74, 65, 45, 73, 71, 76, 86, 68, 62, 8, 5, 86, 81, 74, 74, 72, 71, 19, 17, 86, 79, 82, 79, 65, 69, 80, 67, 62, 10, 5, 94, 89, 75, 74, 71, 76, 23, 9, 96, 81, 67, 76, 86, 49, 73, 71, 89, 85, 19, 5, 85, 100, 37, 74, 69, 82, 72, 72, 56, 5],
  newBrief: [83, 94, 86, 73, 5, 12, 100, 76, 59, 70, 75, 70, 64, 68, 52, 70, 45, 5, 5, 5, 88, 71, 74, 67, 56, 72, 62, 10, 13, 82, 81, 65, 61, 55, 66, 68, 59, 69, 34, 5, 36, 96, 77, 68, 68, 72, 50, 75, 59, 65, 58, 5, 5, 88, 84, 66, 75, 77, 40, 51, 82, 68, 71, 72, 58, 62, 73, 72, 67, 5],
  specialist: [84, 89, 70, 85, 67, 83, 82, 62, 37, 60, 87, 93, 84, 73, 62, 66, 53, 26, 71, 62, 19, 5, 88, 84, 77, 78, 78, 54, 59, 84, 39, 11, 5, 67, 93, 90, 81, 53, 71, 80, 56, 69, 74, 62, 76, 53, 67, 70, 20, 5, 54, 88, 69, 76, 72, 38, 91, 91, 78, 85, 64, 68, 26, 100, 64, 68, 62, 55, 40, 17],
  voice: [92, 85, 41, 5, 90, 84, 77, 72, 64, 73, 21, 5, 91, 79, 69, 71, 78, 67, 70, 69, 73, 70, 32, 5, 100, 63, 86, 75, 62, 70, 70, 76, 66, 63, 5, 5, 85, 83, 8, 87, 86, 62, 81, 64, 72, 67, 72, 28, 5, 99, 86, 39, 79, 79, 69, 75, 68, 70, 15, 5, 80, 91, 5, 80, 80, 76, 57, 68, 66, 70, 52, 5, 57, 89, 89, 27, 76, 70, 70, 62, 76, 73, 43, 5, 78, 78, 44, 71, 80, 82, 37, 81, 68, 68, 78, 63, 66, 67, 44, 5, 76, 87, 88, 59, 31, 91, 82, 64, 78, 57, 76, 67, 66, 59, 67, 48, 5, 83, 90, 74, 73, 75, 69, 42, 83, 79, 54, 66, 5, 77, 70, 68, 62, 57, 74, 22, 5, 86, 79, 82, 74, 5, 64, 93, 57, 13, 95, 80, 45, 91, 75, 33, 5, 84, 88, 68, 5, 72, 82, 65, 76, 58, 64, 11],
};

export const chapters = [
  { at: 4, name: 'The change' }, { at: 15, name: 'Two required photos' },
  { at: 29, name: 'Mismatch rule' }, { at: 38, name: 'Recap' },
];

export const transcript = [
  [4, 'Chào anh em. Đây là bản tin đầu ca sáng nay. Hôm nay có một thay đổi trong quy trình bàn giao dầm. Anh em phụ trách nhập liệu và bàn giao chú ý giúp tôi.'],
  [13, 'Trước đây, mỗi phiếu chỉ cần một ảnh toàn cảnh dầm. Từ hôm nay, mỗi phiếu cần đủ hai ảnh.'],
  [19, 'Ảnh thứ nhất, chụp toàn cảnh để thấy rõ cả dầm.'],
  [22, 'Ảnh thứ hai, chụp cận cảnh biển mã dầm. Chụp thẳng, tránh bị lóa để đọc rõ từng chữ và từng số.'],
  [29, 'Trước khi nhấn gửi, đối chiếu mã trên biển với mã đang hiển thị trên ứng dụng.'],
  [33.5, 'Nếu hai mã không trùng nhau, anh em chưa gửi phiếu. Báo cho tổ trưởng để kiểm tra lại.'],
  [38, 'Nhắc lại một lần nữa, hai ảnh, đúng mã, rồi mới gửi. Cảm ơn anh em. Chúc cả đội một ca làm việc thuận lợi.'],
] as const;

export const scripts = {
  specialist: 'Before you submit a girder handover, photograph the identification plate straight on. Make sure every character is readable. Compare the identification number with the selected record in the app. If the numbers differ, leave the record unsubmitted and notify your supervisor.',
  vi: 'Trước khi gửi phiếu bàn giao, anh em chụp thẳng vào biển mã dầm. Nhớ kiểm tra để nhìn rõ từng chữ, từng số. Sau đó, đối chiếu mã trên biển với mã trên phiếu đang mở trên ứng dụng. Nếu hai mã không trùng nhau, chưa gửi phiếu. Báo ngay cho tổ trưởng để kiểm tra lại.',
  back: 'Before sending the handover form, take a straight-on photo of the girder number plate. Check that every letter and digit is clear. Compare the number on the plate with the one on the form open in the app. If they differ, hold the form and tell the team leader immediately so they can check.',
};

export const vocabulary = [
  ['Identification plate', 'biển mã dầm'], ['Handover record', 'phiếu bàn giao'],
  ['Compare the numbers', 'đối chiếu mã'], ['Supervisor', 'tổ trưởng'],
];
