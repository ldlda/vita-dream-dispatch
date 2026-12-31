import { SITE_BASE, releaseAssetUrl } from '@/lib/urls';

export const RELEASE_TAG = 'day-9-alt-holiday-notice-assets';

export const WORKFLOW_URL =
  'https://dream.vita.day/brands/383e44ca-9059-449a-9237-34e5ba2caa83/workflows/9c720823-6b30-468f-af58-16562ff2d835';

export const WORKFLOW_JSON_URL = `${SITE_BASE}workflows/holiday-notice-2027.json`;

export const WORKFLOW_CANVAS_URL = releaseAssetUrl(RELEASE_TAG, 'workflow-canvas.png');

export interface QaPin {
  id: string;
  label: string;
  xPct: number;
  yPct: number;
  verdict: string;
  detail: string;
}

export interface DistilledCard {
  label: string;
  value: string;
  detail: string;
}

export interface BrandRun {
  id: 'lang-roastery' | 'nha-khoa-an-tam' | 'van-toc-cloud';
  name: string;
  industry: string;
  city: string;
  surfaceMode: 'light' | 'dark';
  surfaceLabel: string;
  palette: {
    primary: string;
    primaryName: string;
    accent: string;
    accentName: string;
    bg: string;
    bgName: string;
  };
  posterUrl: string;
  artifactId: string;
  rawWordCount: number;
  distilledWordCount: number;
  rawNotice: string;
  brandStyle: string;
  kickerBase: string;
  headlineBase: string;
  cards: DistilledCard[];
  wishLineTemplate: string;
  qaPins: QaPin[];
}

export const BRAND_RUNS: BrandRun[] = [
  {
    id: 'lang-roastery',
    name: 'Lặng Roastery',
    industry: 'F&B · Specialty Coffee',
    city: 'Đà Lạt & TP.HCM',
    surfaceMode: 'light',
    surfaceLabel: 'Nền sáng (logo màu tối)',
    palette: {
      primary: '#2B1D14',
      primaryName: 'Espresso',
      accent: '#D4A373',
      accentName: 'Crema Gold',
      bg: '#F6F1E9',
      bgName: 'Oat Paper',
    },
    posterUrl: releaseAssetUrl(RELEASE_TAG, 'lang-roastery-2027.png'),
    artifactId: '78ea26bc-5320-5c4b-86d5-46e2dab8ad0b',
    rawWordCount: 118,
    distilledWordCount: 31,
    brandStyle: 'Cà phê đặc sản thủ công (Đà Lạt & TP.HCM) — tối giản, ấm áp, sang trọng kiểu editorial',
    rawNotice:
      'Kính gửi Quý khách hàng thân mến của Lặng Roastery, nhân dịp chào đón năm mới Tết Dương lịch 2027, chúng tôi xin trân trọng thông báo lịch hoạt động như sau: Hệ thống quán cà phê Lặng Roastery tại Đà Lạt và TP.HCM vẫn mở cửa phục vụ bình thường ngày 01/01/2027 từ 08:00 đến 18:00. Riêng xưởng rang và bộ phận giao hàng cà phê hạt online sẽ tạm nghỉ từ thứ Sáu ngày 01/01/2027 đến hết Chủ nhật ngày 03/01/2027, và hoạt động giao hàng trở lại vào thứ Hai ngày 04/01/2027. Mọi đơn đặt hàng hoặc cần hỗ trợ gấp xin vui lòng liên hệ Hotline 0909 428 190 hoặc nhắn tin trực tiếp qua fanpage Lặng Roastery. Kính chúc Quý khách một năm mới 2027 an lành, nhiều năng lượng và những tách cà phê thật ngon!',
    kickerBase: 'THÔNG BÁO NGHỈ TẾT DƯƠNG LỊCH',
    headlineBase: 'Lịch nghỉ Tết Dương lịch',
    cards: [
      {
        label: 'Xưởng rang nghỉ',
        value: '01/01/2027 – 03/01/2027',
        detail: 'Quán Đà Lạt, TP.HCM mở 08:00–18:00 ngày 01/01/2027',
      },
      {
        label: 'Giao hàng trở lại',
        value: 'Thứ Hai, 04/01/2027',
        detail: 'Xưởng rang và giao hàng online hoạt động lại',
      },
      {
        label: 'Hỗ trợ gấp',
        value: 'Hotline 0909 428 190',
        detail: 'Hoặc nhắn tin qua fanpage Lặng Roastery',
      },
    ],
    wishLineTemplate: 'Lặng Roastery chúc bạn năm mới {year} an lành, đầy năng lượng.',
    qaPins: [
      {
        id: 'logo',
        label: 'Logo gốc 100%',
        xPct: 16,
        yPct: 7,
        verdict: 'Pass · Pixel-exact PNG',
        detail: 'Nhúng nguyên bản file PNG do người dùng tải lên qua Ask (acceptsFile) — không vẽ lại bằng diffusion, không sai chữ "LẶNG".',
      },
      {
        id: 'atmosphere',
        label: 'Tết Dương lịch',
        xPct: 72,
        yPct: 18,
        verdict: 'Pass · Zero Lunar tropes',
        detail: 'Tách cà phê gốm tối + pháo hoa bokeh vàng crema hòa vào nền oat paper — không hoa mai, không hoa đào, không lì xì.',
      },
      {
        id: 'diacritics',
        label: 'Chuẩn dấu Việt',
        xPct: 44,
        yPct: 44,
        verdict: 'Pass · 0 lỗi dấu NFC',
        detail: 'Render chữ bằng Be Vietnam Pro + JetBrains Mono sau bước Image — 100% đúng dấu "Lịch nghỉ Tết Dương lịch".',
      },
      {
        id: 'dates',
        label: 'Đúng ngày & giờ',
        xPct: 34,
        yPct: 57,
        verdict: 'Pass · Verbatim',
        detail: 'Giữ nguyên 01/01/2027 – 03/01/2027, giờ quán 08:00–18:00, ngày giao lại 04/01/2027 và hotline 0909 428 190.',
      },
      {
        id: 'year-param',
        label: 'Biến số năm',
        xPct: 86,
        yPct: 95,
        verdict: 'Pass · 1-field reuse',
        detail: 'Năm sau chỉ cần đổi trường "year" (2027 → 2028) trong Ask — badge, headline và footer tự cập nhật.',
      },
    ],
  },
  {
    id: 'nha-khoa-an-tam',
    name: 'Nha khoa An Tâm',
    industry: 'Healthcare · Dental Clinic',
    city: 'Hà Nội',
    surfaceMode: 'light',
    surfaceLabel: 'Nền sáng (logo màu tối)',
    palette: {
      primary: '#0F4C5C',
      primaryName: 'Clinical Teal',
      accent: '#E86A58',
      accentName: 'Coral',
      bg: '#E3F4F4',
      bgName: 'Soft Mint',
    },
    posterUrl: releaseAssetUrl(RELEASE_TAG, 'nha-khoa-an-tam-2027.png'),
    artifactId: '5758240d-caf2-5f19-b388-0a179376b9b5',
    rawWordCount: 109,
    distilledWordCount: 29,
    brandStyle: 'Phòng khám Nha khoa tiêu chuẩn quốc tế (Hà Nội) — sạch sẽ, tin cậy, hiện đại, nhẹ nhàng',
    rawNotice:
      'Kính gửi Quý khách hàng của Hệ thống Nha khoa An Tâm Hà Nội, nhân dịp Tết Dương lịch 2027, phòng khám xin thông báo lịch nghỉ lễ như sau: Toàn hệ thống tạm nghỉ khám định kỳ trong 02 ngày từ thứ Sáu 01/01/2027 đến hết thứ Bảy 02/01/2027. Phòng khám sẽ mở cửa đón khách và hoạt động bình thường trở lại từ 08:00 Chủ nhật ngày 03/01/2027. Trong thời gian nghỉ lễ, đội ngũ bác sĩ trực cấp cứu nha khoa và tổng đài tư vấn vẫn hoạt động 24/7 qua Hotline 1900 8827 (nhánh 1). Kính chúc Quý khách và gia đình năm mới 2027 sức khỏe dồi dào và nụ cười rạng rỡ!',
    kickerBase: 'THÔNG BÁO NGHỈ TẾT DƯƠNG LỊCH',
    headlineBase: 'Lịch nghỉ Tết Dương lịch',
    cards: [
      {
        label: 'Thời gian nghỉ',
        value: '01/01 – 02/01/2027',
        detail: 'Thứ Sáu đến hết thứ Bảy, nghỉ khám định kỳ',
      },
      {
        label: 'Mở cửa trở lại',
        value: '08:00 · 03/01/2027',
        detail: 'Chủ nhật, hoạt động bình thường toàn hệ thống',
      },
      {
        label: 'Cấp cứu nha khoa',
        value: '1900 8827 (nhánh 1)',
        detail: 'Bác sĩ trực và tổng đài 24/7',
      },
    ],
    wishLineTemplate: 'Chúc Quý khách năm mới {year} sức khỏe dồi dào, nụ cười rạng rỡ!',
    qaPins: [
      {
        id: 'logo',
        label: 'Logo gốc 100%',
        xPct: 17,
        yPct: 6,
        verdict: 'Pass · Pixel-exact PNG',
        detail: 'Biểu tượng răng + dấu cộng coral và chữ "NHA KHOA AN TÂM" giữ nguyên 100% đường nét gốc.',
      },
      {
        id: 'atmosphere',
        label: 'Tết Dương lịch',
        xPct: 77,
        yPct: 21,
        verdict: 'Pass · Zero Lunar tropes',
        detail: 'Ly champagne pha lê + pháo hoa xanh teal/coral sắc nét, sạch sẽ đúng chất y khoa — hoàn toàn không dính Tết Âm lịch.',
      },
      {
        id: 'diacritics',
        label: 'Chuẩn dấu Việt',
        xPct: 45,
        yPct: 48,
        verdict: 'Pass · 0 lỗi dấu NFC',
        detail: 'Mọi dấu thanh ("nghỉ", "Chủ nhật", "cấp cứu", "rạng rỡ") đều chính xác tuyệt đối.',
      },
      {
        id: 'dates',
        label: 'Đúng ngày & nhánh',
        xPct: 33,
        yPct: 81,
        verdict: 'Pass · Verbatim',
        detail: 'Giữ nguyên 01/01–02/01/2027, giờ mở lại 08:00 · 03/01/2027, và số cấp cứu 1900 8827 (nhánh 1).',
      },
      {
        id: 'year-param',
        label: 'Biến số năm',
        xPct: 88,
        yPct: 95,
        verdict: 'Pass · 1-field reuse',
        detail: 'Badge trên cùng, tiêu đề và chân trang đều nhận cùng biến số năm từ Ask.',
      },
    ],
  },
  {
    id: 'van-toc-cloud',
    name: 'Vận Tốc Cloud',
    industry: 'B2B Logistics SaaS',
    city: 'Cloud · 24/7 NOC',
    surfaceMode: 'dark',
    surfaceLabel: 'Nền tối (logo màu sáng)',
    palette: {
      primary: '#2563EB',
      primaryName: 'Electric Cobalt',
      accent: '#38BDF8',
      accentName: 'Ice Cyan',
      bg: '#0B132B',
      bgName: 'Midnight Slate',
    },
    posterUrl: releaseAssetUrl(RELEASE_TAG, 'van-toc-cloud-2027.png'),
    artifactId: 'ee2e9d6e-4e40-58f1-b07a-0c64b0459f33',
    rawWordCount: 112,
    distilledWordCount: 27,
    brandStyle: 'Nền tảng B2B Logistics SaaS & hạ tầng đám mây — công nghệ cao, sắc nét, tương lai, đáng tin cậy',
    rawNotice:
      'Kính gửi Quý đối tác và Khách hàng doanh nghiệp của Vận Tốc Cloud, nhân dịp Tết Dương lịch 2027, chúng tôi trân trọng thông báo lịch nghỉ văn phòng như sau: Khối văn phòng và tư vấn kinh doanh nghỉ từ thứ Sáu ngày 01/01/2027 đến hết Chủ nhật ngày 03/01/2027, làm việc trở lại vào 08:30 thứ Hai ngày 04/01/2027. Trong suốt kỳ nghỉ, hệ thống hạ tầng Vận Tốc Cloud duy trì cam kết uptime 99.99% và đội ngũ kỹ sư trực sự cố 24/7 sẵn sàng hỗ trợ qua support@vantoc.vn hoặc Hotline kỹ thuật 1800 6627. Chúc Quý đối tác năm mới 2027 tăng trưởng bứt phá và vận hành mượt mà!',
    kickerBase: 'THÔNG BÁO NGHỈ TẾT DƯƠNG LỊCH',
    headlineBase: 'Lịch nghỉ Tết Dương lịch',
    cards: [
      {
        label: 'Thời gian nghỉ',
        value: '01/01/2027 – 03/01/2027',
        detail: 'Thứ Sáu đến hết Chủ nhật · uptime 99.99%',
      },
      {
        label: 'Làm việc trở lại',
        value: '08:30 · 04/01/2027',
        detail: 'Thứ Hai, khối văn phòng và tư vấn',
      },
      {
        label: 'Hỗ trợ khẩn cấp',
        value: 'Hotline 1800 6627',
        detail: 'Kỹ sư trực 24/7',
      },
    ],
    wishLineTemplate: 'Chúc năm mới {year} tăng trưởng bứt phá, vận hành mượt mà!',
    qaPins: [
      {
        id: 'logo',
        label: 'Logo nền tối 100%',
        xPct: 17,
        yPct: 6,
        verdict: 'Pass · Auto dark-mode',
        detail: 'Chỉ cần chọn "Nền tối (logo màu sáng)" trong Ask — template tự đảo tương phản cho logo chữ trắng mà không sửa 1 dòng code nào.',
      },
      {
        id: 'atmosphere',
        label: 'Tết Dương lịch Tech',
        xPct: 45,
        yPct: 18,
        verdict: 'Pass · Zero Lunar tropes',
        detail: 'Pháo hoa xanh cobalt/cyan + skyline đêm công nghệ + ly champagne tinh tế — ra đúng chất B2B SaaS.',
      },
      {
        id: 'diacritics',
        label: 'Chuẩn dấu Việt',
        xPct: 42,
        yPct: 38,
        verdict: 'Pass · 0 lỗi dấu NFC',
        detail: 'Chữ trắng + cyan trên nền midnight slate sắc nét, không lỗi dấu ở "Vận Tốc", "bứt phá", "mượt mà".',
      },
      {
        id: 'dates',
        label: 'Đúng SLA & Hotline',
        xPct: 32,
        yPct: 54,
        verdict: 'Pass · Verbatim',
        detail: 'Giữ nguyên 01/01/2027 – 03/01/2027, uptime 99.99%, 08:30 · 04/01/2027 và Hotline 1800 6627.',
      },
      {
        id: 'year-param',
        label: 'Biến số năm',
        xPct: 87,
        yPct: 93,
        verdict: 'Pass · 1-field reuse',
        detail: 'Tự động đồng bộ năm mới ở badge, headline và footer chỉ qua 1 ô nhập.',
      },
    ],
  },
];

export function shiftYear(text: string, year: '2027' | '2028'): string {
  if (year === '2027') return text;
  return text.replace(/2027/g, '2028');
}
