import { SITE_BASE, releaseAssetUrl } from '@/lib/urls';

export type TemplateId = 't03' | 't12';
export type UrgencyLevel = 'info' | 'action' | 'urgent';

export interface T03CardData {
  kind: 't03';
  brandName: string;
  primaryHex: string;
  accentHex: string;
  surface: 'light' | 'dark';
  kicker: string;
  headline: string;
  subtitle: string;
  tiers: Array<{
    name: string;
    price: string;
    tagline: string;
    recommended: boolean;
  }>;
  rows: Array<{
    label: string;
    values: string[];
  }>;
  footerNote: string;
  cta: string;
}

export interface T12CardData {
  kind: 't12';
  brandName: string;
  primaryHex: string;
  accentHex: string;
  urgencyLevel: UrgencyLevel;
  urgencyLabel: string;
  headline: string;
  subline: string;
  keyFacts: Array<{
    kicker: string;
    value: string;
    detail: string;
  }>;
  extraNote: string;
  hotline: string;
  issuingUnit: string;
}

export type CardPreviewData = T03CardData | T12CardData;

export interface BriefRun {
  id: string;
  briefIndex: 1 | 2 | 3;
  title: string;
  scenario: string;
  /** Exact Ask-node input payload to paste/run in Vita Dream without editing the workflow */
  askInputs: Record<string, string>;
  /** Exact verifiable facts checked between Ask input and rendered PNG */
  verifiedTokens: string[];
  /** Structured preview mirroring the Write -> Agent HTML->PNG output */
  preview: CardPreviewData;
  /** Populated once executed on dream.vita.day and uploaded to GitHub Release */
  liveImageUrl?: string;
  runSessionId?: string;
  artifactId?: string;
  actualCredits?: number;
}

export interface BrandGroup {
  id: string;
  name: string;
  industry: string;
  primaryHex: string;
  accentHex: string;
  briefs: BriefRun[];
}

export interface RoiPreset {
  id: string;
  templateId: TemplateId;
  industry: string;
  brandExample: string;
  monthlyBriefs: number;
  designerCostPerAssetUsd: number;
  reworkHoursPerMonth: number;
  hourlyStaffRateUsd: number;
  whyPay1000: string;
}

export interface TemplateSpec {
  id: TemplateId;
  promptNumber: number;
  shortTitle: string;
  vietnamesePrompt: string;
  reuseIndustries: string;
  workflowId: string;
  workflowUrl: string;
  workflowJsonUrl: string;
  version: number;
  accentHex: string;
  estCreditsPerRun: number;
  diffusionCreditsPerRun: number;
  nodes: Array<{
    id: string;
    type: 'ask' | 'text' | 'image' | 'agent';
    label: string;
    model: string;
    role: string;
  }>;
  brands: BrandGroup[];
}

export const DREAM_BRAND_ID = '844fdf64-8c4a-4644-a868-35cfcb0a5540';

export const TEMPLATES: Record<TemplateId, TemplateSpec> = {
  t03: {
    id: 't03',
    promptNumber: 3,
    shortTitle: 'Spec & Tier Comparison Card',
    vietnamesePrompt:
      'Khách phân vân giữa các phiên bản xe. Làm sao tạo ảnh so sánh dễ hiểu, đúng thông số? Dùng lại cho: Bệnh viện (gói khám) · khách sạn / nghỉ dưỡng (hạng phòng).',
    reuseIndustries: 'Automotive · Private Healthcare · Luxury Hospitality',
    workflowId: '42d74bf3-6b9d-4c56-9460-bec658018540',
    workflowUrl:
      'https://dream.vita.day/brands/844fdf64-8c4a-4644-a868-35cfcb0a5540/workflows/42d74bf3-6b9d-4c56-9460-bec658018540',
    workflowJsonUrl: `${SITE_BASE}workflows/t03-spec-comparison.json`,
    version: 4,
    accentHex: '#1E40AF',
    estCreditsPerRun: 195,
    diffusionCreditsPerRun: 258,
    nodes: [
      {
        id: 'ask-brief',
        type: 'ask',
        label: 'Brand, Logo & Spec Brief',
        model: 'User Input (0 cr)',
        role: '6 fixed fields including pixel-exact PNG logo upload (acceptsFile), brand hexes, tiers/specs, and CTA',
      },
      {
        id: 'write-spec-sheet',
        type: 'text',
        label: 'Lock Specs & Brand Tokens (JSON)',
        model: 'Claude Haiku 5.5 (~1.2 cr)',
        role: 'Validates and locks every price, unit, hex token, and Vietnamese NFC string into a strict JSON schema',
      },
      {
        id: 'agent-render-card',
        type: 'agent',
        label: 'Composite Logo & Spec Card (4:5 PNG)',
        model: 'Claude Sonnet 5.5 (~194 cr)',
        role: 'Embeds uploaded PNG logo pixel-exact + renders Be Vietnam Pro & JetBrains Mono HTML/CSS to crisp 1080×1350 PNG',
      },
    ],
    brands: [
      {
        id: 'vinfast',
        name: 'VinFast Auto',
        industry: 'Automotive (EV Dealership)',
        primaryHex: '#1E3A8A',
        accentHex: '#0284C7',
        briefs: [
          {
            id: 't03-vf-1',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-vf-1-v4.png'),
            runSessionId: '20a8c9ba-12bc-40cf-bf50-018273a5f18e',
            artifactId: '8c25ac8b-3d46-518c-ae94-29dd44a65315',
            actualCredits: 201,
            briefIndex: 1,
            title: 'VF 6 Eco vs VF 6 Plus',
            scenario: 'Monthly showroom trim comparison for young urban families',
            askInputs: {
              brand_logo: 'vinfast-logo.png (asset:046cf4e5-2c3f-4b98-bf46-184ababa46ce)',
              brand_name: 'VinFast Auto',
              brand_colors: '#1E3A8A primary, #0284C7 accent, light',
              headline_audience: 'So sánh VF 6 Eco & VF 6 Plus · SUV điện đô thị cho gia đình trẻ',
              tiers_and_specs:
                'VF 6 Eco (689 triệu VNĐ, Tiết kiệm tối ưu) vs VF 6 Plus [RECOMMENDED] (749 triệu VNĐ, Đầy đủ ADAS & hiệu năng). Thông số: Quãng đường WLTP: 480 km vs 460 km | Công suất tối đa: 174 HP vs 201 HP | La-zăng hợp kim: 17 inch vs 19 inch | Màn hình trung tâm: 12,9 inch vs 12,9 inch + HUD | Hỗ trợ lái ADAS: Cơ bản vs Cấp độ 2 (20+ tính năng) | Bảo hành xe: 7 năm / 160.000 km vs 7 năm / 160.000 km.',
              footer_cta: 'Áp dụng bảng giá Q1/2027 (kèm pin) · Hotline lái thử: 1900 23 23 89',
            },
            verifiedTokens: ['689 triệu VNĐ', '749 triệu VNĐ', '480 km', '201 HP', '1900 23 23 89'],
            preview: {
              kind: 't03',
              brandName: 'VinFast Auto',
              primaryHex: '#1E3A8A',
              accentHex: '#0284C7',
              surface: 'light',
              kicker: 'SO SÁNH PHIÊN BẢN · Q1/2027',
              headline: 'VF 6 Eco hay VF 6 Plus?',
              subtitle: 'SUV điện đô thị phân khúc B dành cho gia đình trẻ',
              tiers: [
                { name: 'VF 6 Eco', price: '689 triệu', tagline: 'Tiết kiệm tối ưu', recommended: false },
                { name: 'VF 6 Plus', price: '749 triệu', tagline: 'Đầy đủ ADAS & hiệu năng', recommended: true },
              ],
              rows: [
                { label: 'Quãng đường WLTP', values: ['480 km', '460 km'] },
                { label: 'Công suất tối đa', values: ['174 HP', '201 HP'] },
                { label: 'La-zăng hợp kim', values: ['17 inch', '19 inch'] },
                { label: 'Màn hình & HUD', values: ['12,9 inch', '12,9 inch + HUD'] },
                { label: 'Hỗ trợ lái ADAS', values: ['Cơ bản', 'Cấp độ 2 (20+ tính năng)'] },
                { label: 'Bảo hành xe', values: ['7 năm / 160.000 km', '7 năm / 160.000 km'] },
              ],
              footerNote: 'Giá niêm yết đã gồm pin, áp dụng Q1/2027 tại đại lý chính hãng.',
              cta: 'Đặt lịch lái thử · 1900 23 23 89',
            },
          },
          {
            id: 't03-vf-2',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-vf-2-v4.png'),
            runSessionId: '0ebe07c8-81f3-4daf-86a2-7be9627f3c36',
            artifactId: 'd833f86b-69ac-5bd1-a53c-a5a2554be0c9',
            actualCredits: 208,
            briefIndex: 2,
            title: 'VF 7 Eco vs VF 7 Plus (Trần kính)',
            scenario: 'Midsize C-SUV spec sheet for performance-minded upgraders',
            askInputs: {
              brand_logo: 'vinfast-logo.png (asset:046cf4e5-2c3f-4b98-bf46-184ababa46ce)',
              brand_name: 'VinFast Auto',
              brand_colors: '#1E3A8A primary, #0284C7 accent, light',
              headline_audience: 'So sánh VF 7 Eco & VF 7 Plus · SUV hạng C thiết kế Torino',
              tiers_and_specs:
                'VF 7 Eco (799 triệu VNĐ, Dẫn động cầu trước) vs VF 7 Plus Trần Kính [RECOMMENDED] (969 triệu VNĐ, 2 mô-tơ AWD). Thông số: Hệ dẫn động: FWD 1 mô-tơ vs AWD 2 mô-tơ | Công suất: 174 HP vs 349 HP | Dung lượng pin: 59,6 kWh vs 75,3 kWh | Quãng đường WLTP: 375 km vs 431 km | Túi khí an toàn: 6 túi khí vs 8 túi khí | Trần kính toàn cảnh: Không vs Có.',
              footer_cta: 'Ưu đãi miễn phí sạc V-GREEN đến 30/06/2027 · Hotline: 1900 23 23 89',
            },
            verifiedTokens: ['799 triệu VNĐ', '969 triệu VNĐ', '349 HP', '75,3 kWh', '431 km'],
            preview: {
              kind: 't03',
              brandName: 'VinFast Auto',
              primaryHex: '#1E3A8A',
              accentHex: '#0284C7',
              surface: 'light',
              kicker: 'SO SÁNH PHIÊN BẢN · C-SUV',
              headline: 'VF 7 Eco vs VF 7 Plus',
              subtitle: 'SUV điện hạng C thiết kế Torino Design',
              tiers: [
                { name: 'VF 7 Eco', price: '799 triệu', tagline: 'FWD 1 mô-tơ', recommended: false },
                { name: 'VF 7 Plus', price: '969 triệu', tagline: 'AWD 2 mô-tơ · Trần kính', recommended: true },
              ],
              rows: [
                { label: 'Hệ dẫn động', values: ['FWD 1 mô-tơ', 'AWD 2 mô-tơ'] },
                { label: 'Công suất cực đại', values: ['174 HP', '349 HP'] },
                { label: 'Dung lượng pin', values: ['59,6 kWh', '75,3 kWh'] },
                { label: 'Quãng đường WLTP', values: ['375 km', '431 km'] },
                { label: 'An toàn thụ động', values: ['6 túi khí', '8 túi khí'] },
                { label: 'Trần kính toàn cảnh', values: ['Tiêu chuẩn thép', 'Có (Full Panorama)'] },
              ],
              footerNote: 'Miễn phí sạc V-GREEN áp dụng đến 30/06/2027.',
              cta: 'Nhận báo giá lăn bánh · 1900 23 23 89',
            },
          },
          {
            id: 't03-vf-3',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-vf-3-v4.png'),
            runSessionId: '237998f6-9e8b-4f0f-a306-f562669739b0',
            artifactId: 'af4d08ff-ad60-53c2-9d03-90e3d5950a8e',
            actualCredits: 169,
            briefIndex: 3,
            title: 'VF 3: Gói Mua Đứt Pin vs Trả Góp 80%',
            scenario: 'Financing & ownership comparison for first-time city car buyers',
            askInputs: {
              brand_logo: 'vinfast-logo.png (asset:046cf4e5-2c3f-4b98-bf46-184ababa46ce)',
              brand_name: 'VinFast Auto',
              brand_colors: '#1E3A8A primary, #0284C7 accent, light',
              headline_audience: 'VF 3 Mini-SUV · Chọn phương án sở hữu phù hợp ngân sách',
              tiers_and_specs:
                'Thanh toán thẳng (299 triệu VNĐ, Nhận xe ngay) vs Trả góp 80% [RECOMMENDED] (Trả trước 60 triệu, Góp từ 3,9 triệu/tháng). Thông số: Giá niêm yết (gồm pin): 299 triệu VNĐ vs 299 triệu VNĐ | Số tiền trả ban đầu: 299 triệu VNĐ vs 60 triệu VNĐ | Kỳ hạn vay tối đa: Không vay vs 8 năm (96 tháng) | Quãng đường NEDC: 210 km/lần sạc vs 210 km/lần sạc | Thời gian sạc nhanh 10–70%: 36 phút vs 36 phút.',
              footer_cta: 'Lãi suất ưu đãi 4,8%/năm trong 24 tháng đầu · Hotline: 1900 23 23 89',
            },
            verifiedTokens: ['299 triệu VNĐ', '60 triệu', '3,9 triệu/tháng', '210 km', '36 phút'],
            preview: {
              kind: 't03',
              brandName: 'VinFast Auto',
              primaryHex: '#1E3A8A',
              accentHex: '#0284C7',
              surface: 'light',
              kicker: 'PHƯƠNG ÁN SỞ HỮU · VF 3',
              headline: 'Mua thẳng hay Trả góp VF 3?',
              subtitle: 'Mini-SUV điện 4 chỗ cho người mua xe lần đầu',
              tiers: [
                { name: 'Trả thẳng 100%', price: '299 triệu', tagline: 'Nhận xe & hồ sơ ngay', recommended: false },
                { name: 'Trả góp 80%', price: 'Từ 60 triệu', tagline: 'Góp từ 3,9 triệu/tháng', recommended: true },
              ],
              rows: [
                { label: 'Giá xe (gồm pin)', values: ['299 triệu VNĐ', '299 triệu VNĐ'] },
                { label: 'Trả trước tối thiểu', values: ['100% (299 tr)', '20% (60 tr)'] },
                { label: 'Kỳ hạn vay tối đa', values: ['Không áp dụng', '8 năm (96 tháng)'] },
                { label: 'Quãng đường NEDC', values: ['210 km/lần sạc', '210 km/lần sạc'] },
                { label: 'Sạc nhanh 10–70%', values: ['36 phút', '36 phút'] },
              ],
              footerNote: 'Lãi suất ưu đãi 4,8%/năm cố định 24 tháng đầu.',
              cta: 'Tính lịch trả góp · 1900 23 23 89',
            },
          },
        ],
      },
      {
        id: 'taman-hospital',
        name: 'Bệnh viện Đa khoa Tâm An',
        industry: 'Private Healthcare (Checkup Packages)',
        primaryHex: '#0F766E',
        accentHex: '#0D9488',
        briefs: [
          {
            id: 't03-ta-1',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-ta-1-v4.png'),
            runSessionId: 'cad6423b-2c52-43eb-a719-23066f471043',
            artifactId: '66b302ab-3321-58ad-bc10-e91d3a97546e',
            actualCredits: 211,
            briefIndex: 1,
            title: 'Gói Khám Tổng Quát: Tiêu Chuẩn · Nâng Cao · VIP',
            scenario: 'Annual executive & family health checkup tier card',
            askInputs: {
              brand_logo: 'tam-an-logo.png (asset:c540fd05-144d-4683-a5df-b2da494a290a)',
              brand_name: 'Bệnh viện Đa khoa Tâm An',
              brand_colors: '#0F766E primary, #0D9488 accent, light',
              headline_audience: 'So sánh 3 Gói Khám Sức Khỏe Tổng Quát · Độ tuổi 25–55',
              tiers_and_specs:
                'Tiêu Chuẩn (2.450.000đ, Cơ bản 28 hạng mục) vs Nâng Cao [RECOMMENDED] (4.900.000đ, Toàn diện 46 hạng mục) vs VIP Doanh Nhân (9.800.000đ, Chuyên sâu 68 hạng mục). Thông số: Xét nghiệm máu & sinh hóa: 18 chỉ số vs 30 chỉ số vs 44 chỉ số | Chẩn đoán hình ảnh: X-quang + Siêu âm bụng vs + Siêu âm tim, tuyến giáp vs + MRI toàn thân / CT liều thấp | Tầm soát ung thư sớm: Không vs 4 dấu ấn cơ bản vs 8 dấu ấn + Nội soi không đau | Thời gian trả kết quả: Trong ngày vs Trong ngày + Bác sĩ 1-1 vs Ưu tiên lối đi riêng VIP.',
              footer_cta: 'Áp dụng thanh toán bảo lãnh viện phí 35+ hãng · Tổng đài: 1900 6868',
            },
            verifiedTokens: ['2.450.000đ', '4.900.000đ', '9.800.000đ', '46 hạng mục', '1900 6868'],
            preview: {
              kind: 't03',
              brandName: 'Bệnh viện Đa khoa Tâm An',
              primaryHex: '#0F766E',
              accentHex: '#0D9488',
              surface: 'light',
              kicker: 'KHÁM SỨC KHỎE ĐỊNH KỲ · 2027',
              headline: 'Chọn Gói Khám Tổng Quát Phù Hợp',
              subtitle: 'Thiết kế riêng cho người trưởng thành từ 25–55 tuổi',
              tiers: [
                { name: 'Tiêu Chuẩn', price: '2,45 triệu', tagline: '28 hạng mục cơ bản', recommended: false },
                { name: 'Nâng Cao', price: '4,90 triệu', tagline: '46 hạng mục toàn diện', recommended: true },
                { name: 'VIP', price: '9,80 triệu', tagline: '68 hạng mục chuyên sâu', recommended: false },
              ],
              rows: [
                { label: 'Xét nghiệm máu', values: ['18 chỉ số', '30 chỉ số', '44 chỉ số'] },
                { label: 'Hình ảnh học', values: ['X-quang, SA bụng', '+ SA tim, giáp', '+ CT/MRI liều thấp'] },
                { label: 'Tầm soát ung thư', values: ['—', '4 dấu ấn sớm', '8 dấu ấn + Nội soi'] },
                { label: 'Tư vấn kết quả', values: ['Trong ngày', 'Bác sĩ 1-1', 'Lối đi riêng VIP'] },
              ],
              footerNote: 'Hỗ trợ bảo lãnh viện phí trực tiếp 35+ công ty bảo hiểm.',
              cta: 'Đặt lịch khám không chờ đợi · 1900 6868',
            },
          },
          {
            id: 't03-ta-2',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-ta-2-v4.png'),
            runSessionId: 'da8e49e7-d123-427f-9440-4b0a29dcccd3',
            artifactId: '3c7248c5-2562-522f-84f9-cdca17597e28',
            actualCredits: 189,
            briefIndex: 2,
            title: 'Gói Thai Sản Trọn Gói: 12 Tuần vs 28 Tuần',
            scenario: 'Maternity package comparison for expectant mothers',
            askInputs: {
              brand_logo: 'tam-an-logo.png (asset:c540fd05-144d-4683-a5df-b2da494a290a)',
              brand_name: 'Bệnh viện Đa khoa Tâm An',
              brand_colors: '#0F766E primary, #0D9488 accent, light',
              headline_audience: 'So sánh Gói Thai Sản Trọn Gói · Đăng ký tuần 12 vs tuần 28',
              tiers_and_specs:
                'Gói Tuần 12 [RECOMMENDED] (42.500.000đ, Theo dõi trọn thai kỳ) vs Gói Tuần 28 (34.900.000đ, Chuẩn bị vượt cạn). Thông số: Số lần khám thai định kỳ: 14 lần vs 8 lần | Siêu âm 4D/5D hình thái: 5 lần vs 2 lần | Xét nghiệm sàng lọc NIPT: Đã bao gồm gói cơ bản vs Tính riêng | Phòng lưu viện sau sinh: Phòng đơn tiêu chuẩn 3 ngày vs Phòng đơn tiêu chuẩn 3 ngày | Chiếu tia Plasma phục hồi: 3 lần miễn phí vs 2 lần miễn phí.',
              footer_cta: 'Trả góp 0% lãi suất qua thẻ tín dụng · Khoa Sản: 1900 6868 (nhánh 2)',
            },
            verifiedTokens: ['42.500.000đ', '34.900.000đ', '14 lần', '5 lần', '1900 6868'],
            preview: {
              kind: 't03',
              brandName: 'Bệnh viện Đa khoa Tâm An',
              primaryHex: '#0F766E',
              accentHex: '#0D9488',
              surface: 'light',
              kicker: 'KHOA SẢN PHỤ KHOA · TRỌN GÓI',
              headline: 'Thai Sản Tuần 12 hay Tuần 28?',
              subtitle: 'Minh bạch chi phí, đồng hành cùng mẹ và bé từ lúc mang thai',
              tiers: [
                { name: 'Gói Tuần 12', price: '42,5 triệu', tagline: 'Theo dõi trọn thai kỳ', recommended: true },
                { name: 'Gói Tuần 28', price: '34,9 triệu', tagline: 'Giai đoạn chuẩn bị sinh', recommended: false },
              ],
              rows: [
                { label: 'Khám thai định kỳ', values: ['14 lần', '8 lần'] },
                { label: 'Siêu âm 4D/5D', values: ['5 lần', '2 lần'] },
                { label: 'Sàng lọc NIPT', values: ['Đã gồm gói cơ bản', 'Đăng ký riêng'] },
                { label: 'Lưu viện sau sinh', values: ['Phòng đơn 3 ngày', 'Phòng đơn 3 ngày'] },
                { label: 'Chiếu tia Plasma', values: ['3 lần miễn phí', '2 lần miễn phí'] },
              ],
              footerNote: 'Áp dụng sinh thường (sinh mổ cộng thêm theo bảng giá niêm yết).',
              cta: 'Tư vấn Khoa Sản · 1900 6868 (nhánh 2)',
            },
          },
          {
            id: 't03-ta-3',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-ta-3-v4.png'),
            runSessionId: '306c5649-5449-459b-a0d3-acf566d4ab77',
            artifactId: '28c593fc-f508-5e47-ab76-8fc76fc3a2d1',
            actualCredits: 189,
            briefIndex: 3,
            title: 'Tầm Soát Tim Mạch & Đột Quỵ: Cơ Bản vs Chuyên Sâu',
            scenario: 'Preventive cardiology comparison for patients 40+',
            askInputs: {
              brand_logo: 'tam-an-logo.png (asset:c540fd05-144d-4683-a5df-b2da494a290a)',
              brand_name: 'Bệnh viện Đa khoa Tâm An',
              brand_colors: '#0F766E primary, #0D9488 accent, light',
              headline_audience: 'Tầm Soát Tim Mạch & Đột Quỵ · Bảo vệ chủ động tuổi 40+',
              tiers_and_specs:
                'Gói Cơ Bản (3.600.000đ, Đánh giá nguy cơ nền) vs Gói Chuyên Sâu [RECOMMENDED] (7.200.000đ, Chụp mạch não & mạch vành). Thông số: Điện tâm đồ & Siêu âm tim: Có vs Có + Siêu âm Doppler cảnh | Bộ mỡ máu & HbA1c: 8 chỉ số vs 14 chỉ số + Homocysteine | Chụp MRI mạch máu não 3.0T: Không vs Có (không cản quang) | Chụp CT mạch vành đánh giá vôi hóa: Không vs Có (CT 256 lát cắt) | Tư vấn phác đồ dự phòng: Bác sĩ Nội tim mạch vs Trưởng khoa Tim mạch.',
              footer_cta: 'Nhịn ăn 8 tiếng trước khi lấy máu · Đặt lịch: 1900 6868',
            },
            verifiedTokens: ['3.600.000đ', '7.200.000đ', 'MRI 3.0T', 'CT 256 lát cắt', '8 tiếng'],
            preview: {
              kind: 't03',
              brandName: 'Bệnh viện Đa khoa Tâm An',
              primaryHex: '#0F766E',
              accentHex: '#0D9488',
              surface: 'light',
              kicker: 'TRUNG TÂM TIM MẠCH · TUỔI 40+',
              headline: 'Tầm Soát Tim Mạch & Đột Quỵ',
              subtitle: 'Phát hiện sớm nguy cơ tắc mạch trước khi có triệu chứng',
              tiers: [
                { name: 'Cơ Bản', price: '3,6 triệu', tagline: 'Đánh giá nguy cơ nền', recommended: false },
                { name: 'Chuyên Sâu', price: '7,2 triệu', tagline: 'MRI mạch não & CT vành', recommended: true },
              ],
              rows: [
                { label: 'Điện tâm đồ & SA', values: ['ECG + SA tim', '+ Doppler động mạch cảnh'] },
                { label: 'Sinh hóa nguy cơ', values: ['8 chỉ số mỡ/đường', '14 chỉ số + Homocysteine'] },
                { label: 'MRI mạch máu não', values: ['Không', 'MRI 3.0T không cản quang'] },
                { label: 'CT mạch vành', values: ['Không', 'CT 256 lát cắt'] },
                { label: 'Bác sĩ đọc kết quả', values: ['BS Nội tim mạch', 'Trưởng khoa Tim mạch'] },
              ],
              footerNote: 'Quý khách vui lòng nhịn ăn ít nhất 8 tiếng trước khi lấy máu.',
              cta: 'Đặt lịch tầm soát · 1900 6868',
            },
          },
        ],
      },
      {
        id: 'anlam-resort',
        name: 'An Lam Retreats Nha Trang',
        industry: 'Luxury Hospitality (Room & Package Tiers)',
        primaryHex: '#7C2D12',
        accentHex: '#D97706',
        briefs: [
          {
            id: 't03-al-1',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-al-1-v4.png'),
            runSessionId: 'd3a8c973-8601-4aa2-98b1-660a90486195',
            artifactId: '4a966c43-6e19-5c6e-896c-9ef4ed1b7c58',
            actualCredits: 232,
            briefIndex: 1,
            title: '3 Hạng Villa: Jungle Rock · Lagoon Pool · Beachfront',
            scenario: 'Seasonal villa comparison for direct-booking guests',
            askInputs: {
              brand_logo: 'an-lam-logo.png (asset:5cce4a46-7098-4d39-883b-0c79629f000b)',
              brand_name: 'An Lam Retreats Nha Trang',
              brand_colors: '#1E3A2F primary, #C5A059 accent, light',
              headline_audience: 'So sánh 3 Hạng Villa Riêng Tư · Vịnh Ninh Vân Mùa Hè 2027',
              tiers_and_specs:
                'Jungle Rock Villa (7.800.000đ/đêm, Ẩn mình giữa rừng đá) vs Lagoon Pool Villa [RECOMMENDED] (10.500.000đ/đêm, Hồ bơi riêng hướng vịnh) vs Beachfront Pool Villa (14.200.000đ/đêm, Sát bãi cát riêng). Thông số: Diện tích biệt thự: 95 m² vs 135 m² vs 160 m² | Hồ bơi vô cực riêng: Bồn ngâm ngoài trời vs Hồ bơi riêng 24 m² vs Hồ bơi riêng 32 m² | Sức chứa tối đa: 2 người lớn vs 2 lớn + 1 trẻ em vs 3 lớn + 1 trẻ em | Quản gia riêng (Butler): Theo yêu cầu vs Quản gia 24/7 vs Quản gia 24/7 + Tàu riêng.',
              footer_cta: 'Đã gồm ăn sáng tại Sen Restaurant & tàu cao tốc đưa đón · Hotline: +84 258 3728 388',
            },
            verifiedTokens: ['7.800.000đ/đêm', '10.500.000đ/đêm', '14.200.000đ/đêm', '135 m²', '+84 258 3728 388'],
            preview: {
              kind: 't03',
              brandName: 'An Lam Retreats Nha Trang',
              primaryHex: '#7C2D12',
              accentHex: '#D97706',
              surface: 'light',
              kicker: 'NINH VAN BAY · SUMMER 2027',
              headline: 'Chọn Hạng Villa Riêng Tư',
              subtitle: 'Tất cả giá đã bao gồm ăn sáng & tàu cao tốc khứ hồi',
              tiers: [
                { name: 'Jungle Rock', price: '7,8 tr/đêm', tagline: 'Giữa rừng đá', recommended: false },
                { name: 'Lagoon Pool', price: '10,5 tr/đêm', tagline: 'Hồ bơi hướng vịnh', recommended: true },
                { name: 'Beachfront', price: '14,2 tr/đêm', tagline: 'Sát bãi cát riêng', recommended: false },
              ],
              rows: [
                { label: 'Diện tích', values: ['95 m²', '135 m²', '160 m²'] },
                { label: 'Hồ bơi riêng', values: ['Bồn ngâm đá', 'Hồ bơi 24 m²', 'Hồ bơi 32 m²'] },
                { label: 'Sức chứa', values: ['2 người lớn', '2 lớn + 1 bé', '3 lớn + 1 bé'] },
                { label: 'Quản gia', values: ['Theo yêu cầu', 'Butler 24/7', 'Butler + Tàu riêng'] },
              ],
              footerNote: 'Giá áp dụng đặt trực tiếp qua website đến 31/08/2027.',
              cta: 'Đặt phòng trực tiếp · +84 258 3728 388',
            },
          },
          {
            id: 't03-al-2',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-al-2-v4.png'),
            runSessionId: '745ed023-5399-4253-9dab-20db82eb5fe7',
            artifactId: '7e428878-0b47-556f-874d-723e11381c54',
            actualCredits: 187,
            briefIndex: 2,
            title: 'Combo 3N2Đ: Couple Escape vs Family Villa',
            scenario: 'Holiday package upsell graphic for Zalo OA & travel agents',
            askInputs: {
              brand_logo: 'an-lam-logo.png (asset:5cce4a46-7098-4d39-883b-0c79629f000b)',
              brand_name: 'An Lam Retreats Nha Trang',
              brand_colors: '#1E3A2F primary, #C5A059 accent, light',
              headline_audience: 'Combo Nghỉ Dưỡng 3N2Đ Trọn Gói · Cặp Đôi hay Gia Đình?',
              tiers_and_specs:
                'Couple Escape [RECOMMENDED] (22.900.000đ / 2 khách, Lãng mạn & Spa) vs Family Villa (38.500.000đ / 4 khách, Biệt thự 2 phòng ngủ). Thông số: Loại biệt thự: Lagoon Pool Villa 1 PN vs Two-Bedroom Pool Villa | Ẩm thực bao gồm: Ăn sáng + 1 bữa tối bãi biển vs Ăn sáng + 1 bữa BBQ tại villa | Trải nghiệm tặng kèm: 60 phút Spa cho 2 người vs Lớp làm bánh & chèo Kayak | Đưa đón sân bay Cam Ranh: Xe riêng 2 chiều vs Xe Limousine 2 chiều.',
              footer_cta: 'Miễn phí đổi ngày trước 7 ngày · Đặt gói: reservations@anlam.com',
            },
            verifiedTokens: ['22.900.000đ', '38.500.000đ', '60 phút Spa', '7 ngày', 'reservations@anlam.com'],
            preview: {
              kind: 't03',
              brandName: 'An Lam Retreats Nha Trang',
              primaryHex: '#7C2D12',
              accentHex: '#D97706',
              surface: 'light',
              kicker: 'COMBO TRỌN GÓI · 3 NGÀY 2 ĐÊM',
              headline: 'Couple Escape vs Family Villa',
              subtitle: 'Trọn gói nghỉ dưỡng, ẩm thực & đưa đón sân bay Cam Ranh',
              tiers: [
                { name: 'Couple Escape', price: '22,9 triệu', tagline: 'Trọn gói 2 khách', recommended: true },
                { name: 'Family Villa', price: '38,5 triệu', tagline: 'Trọn gói 4 khách', recommended: false },
              ],
              rows: [
                { label: 'Hạng biệt thự', values: ['Lagoon Pool 1 PN', '2-Bedroom Pool Villa'] },
                { label: 'Ẩm thực kèm theo', values: ['Ăn sáng + 1 tối bãi biển', 'Ăn sáng + 1 BBQ tại villa'] },
                { label: 'Trải nghiệm tặng', values: ['60 phút Spa (2 khách)', 'Làm bánh & Kayak gia đình'] },
                { label: 'Đưa đón Cam Ranh', values: ['Xe riêng 2 chiều', 'Limousine 2 chiều'] },
              ],
              footerNote: 'Miễn phí đổi ngày linh hoạt khi báo trước tối thiểu 7 ngày.',
              cta: 'Giữ ưu đãi · reservations@anlam.com',
            },
          },
          {
            id: 't03-al-3',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't03-al-3-v4.png'),
            runSessionId: '97738883-a446-43c1-8375-cf707e94dfd7',
            artifactId: '080b30d9-650d-56a1-be24-33a42bf9e966',
            actualCredits: 173,
            briefIndex: 3,
            title: 'Gói Retreat Doanh Nghiệp: Half-Day vs Full-Board',
            scenario: 'B2B MICE sales one-pager for executive leadership offsites',
            askInputs: {
              brand_logo: 'an-lam-logo.png (asset:5cce4a46-7098-4d39-883b-0c79629f000b)',
              brand_name: 'An Lam Retreats Nha Trang',
              brand_colors: '#1E3A2F primary, #C5A059 accent, light',
              headline_audience: 'Executive Offsite & Board Retreat · Đoàn 15–40 Lãnh Đạo',
              tiers_and_specs:
                'Half-Day Meeting (2.150.000đ/khách, Họp sáng + Tiệc trưa) vs Full-Board Retreat [RECOMMENDED] (4.850.000đ/khách, Họp cả ngày + Gala Dinner). Thông số: Không gian họp hướng vịnh: 4 tiếng + 1 Tea-break vs 8 tiếng + 2 Tea-break | Ẩm thực đoàn: Set menu trưa 4 món vs Trưa 4 món + Gala bãi biển | Thiết bị AV & LED: Màn LED 4K + âm thanh vs + Micro không dây & kỹ thuật trực | Hoạt động gắn kết: Không gồm vs Trekking suối + Sunset Cruise.',
              footer_cta: 'Tặng 1 đêm Villa cho trưởng đoàn khi đặt từ 20 khách · MICE: +84 258 3728 388',
            },
            verifiedTokens: ['2.150.000đ/khách', '4.850.000đ/khách', '15–40', 'Sunset Cruise', '20 khách'],
            preview: {
              kind: 't03',
              brandName: 'An Lam Retreats Nha Trang',
              primaryHex: '#7C2D12',
              accentHex: '#D97706',
              surface: 'light',
              kicker: 'CORPORATE MICE · 15–40 KHÁCH',
              headline: 'Executive Board Retreat 2027',
              subtitle: 'Không gian họp biệt lập hướng vịnh Ninh Vân cho ban lãnh đạo',
              tiers: [
                { name: 'Half-Day', price: '2,15 tr/khách', tagline: 'Họp sáng & tiệc trưa', recommended: false },
                { name: 'Full-Board', price: '4,85 tr/khách', tagline: 'Cả ngày + Gala + Cruise', recommended: true },
              ],
              rows: [
                { label: 'Phòng họp vịnh', values: ['4 tiếng · 1 Tea-break', '8 tiếng · 2 Tea-break'] },
                { label: 'Ẩm thực đoàn', values: ['Set trưa 4 món', 'Trưa + Gala bãi biển'] },
                { label: 'Âm thanh & LED', values: ['LED 4K tiêu chuẩn', '+ Kỹ thuật viên trực'] },
                { label: 'Team bonding', values: ['Tùy chọn thêm', 'Trekking + Sunset Cruise'] },
              ],
              footerNote: 'Tặng 1 đêm Villa cho trưởng đoàn với hợp đồng từ 20 khách.',
              cta: 'Nhận đề xuất MICE · +84 258 3728 388',
            },
          },
        ],
      },
    ],
  },

  t12: {
    id: 't12',
    promptNumber: 12,
    shortTitle: '5-Second Visual Notice',
    vietnamesePrompt:
      'Thông báo cư dân toàn chữ nên ít người đọc. Làm sao biến một thông báo thành ảnh đọc xong trong 5 giây? Dùng lại cho: Trường học (phụ huynh) · xe buýt (đổi tuyến).',
    reuseIndustries: 'Residential Property Mgmt · K–12 Schools · Public Transit',
    workflowId: '017b751b-5240-4330-9cc3-ccba3290fd5c',
    workflowUrl:
      'https://dream.vita.day/brands/844fdf64-8c4a-4644-a868-35cfcb0a5540/workflows/017b751b-5240-4330-9cc3-ccba3290fd5c',
    workflowJsonUrl: `${SITE_BASE}workflows/t12-5sec-notice.json`,
    version: 4,
    accentHex: '#C2410C',
    estCreditsPerRun: 154,
    diffusionCreditsPerRun: 258,
    nodes: [
      {
        id: 'ask-notice',
        type: 'ask',
        label: 'Brand, Logo & Raw Notice',
        model: 'User Input (0 cr)',
        role: '6 fixed fields including pixel-exact PNG logo upload (acceptsFile), brand hexes, urgency, raw notice, and CTA',
      },
      {
        id: 'write-5sec-distill',
        type: 'text',
        label: 'Distill 5-Second Notice (JSON)',
        model: 'Claude Haiku 5.5 (~1.2 cr)',
        role: 'Compresses wall-of-text into <=9-word headline + 3 verbatim fact cards (When / Where / Action) in strict JSON',
      },
      {
        id: 'agent-render-notice',
        type: 'agent',
        label: 'Composite Logo & 5s Notice (4:5 PNG)',
        model: 'Claude Sonnet 5.5 (~152 cr)',
        role: 'Embeds uploaded PNG logo pixel-exact + renders Be Vietnam Pro & JetBrains Mono HTML/CSS to crisp 1080×1350 PNG',
      },
    ],
    brands: [
      {
        id: 'vinhomes-gp',
        name: 'Vinhomes Grand Park',
        industry: 'Residential Property Management',
        primaryHex: '#1E40AF',
        accentHex: '#D97706',
        briefs: [
          {
            id: 't12-vh-1',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vh-1-v4.png'),
            runSessionId: '28efef34-fcb6-434e-82d9-2105ffbfe8e1',
            artifactId: '35c7f37f-89bb-5e7a-858e-9d52286e8ceb',
            actualCredits: 140,
            briefIndex: 1,
            title: 'Tạm ngừng cấp nước bảo trì bể ngầm The Rainbow',
            scenario: 'Scheduled utility maintenance notice sent to 4,000+ residents via Zalo',
            askInputs: {
              brand_logo: 'vinhomes-logo.png (asset:ebcaca03-e04c-492e-82ac-f97c56e76d1c)',
              brand_name: 'Vinhomes Grand Park',
              brand_colors: '#1E40AF primary, #D97706 accent',
              urgency: 'Action Required',
              raw_notice:
                'Kính gửi Quý Cư dân phân khu The Rainbow, nhằm đảm bảo chất lượng nguồn nước sinh hoạt theo quy chuẩn Bộ Y tế, Ban Quản Lý sẽ tiến hành thau rửa bể nước ngầm và kiểm định van tổng tại các tòa S1.01, S1.02, S1.03, S1.05 vào khung giờ 09:00 – 14:00 Thứ Bảy ngày 09/01/2027. Trong thời gian trên, hệ thống cấp nước sinh hoạt sẽ tạm ngưng. Kính đề nghị Quý Cư dân chủ động trữ nước sạch tối thiểu 24 giờ trước đó và khóa kín các vòi nước trước 09:00 để tránh tràn khi cấp nước trở lại.',
              contact_cta: 'Hotline BQL 24/7: 1900 232 389 · Ban Quản Lý Phân khu The Rainbow',
            },
            verifiedTokens: ['09:00 – 14:00', '09/01/2027', 'S1.01–S1.05', '1900 232 389'],
            preview: {
              kind: 't12',
              brandName: 'Vinhomes Grand Park',
              primaryHex: '#1E40AF',
              accentHex: '#D97706',
              urgencyLevel: 'action',
              urgencyLabel: 'CẦN CHUẨN BỊ TRƯỚC',
              headline: 'Tạm Ngừng Cấp Nước Bảo Trì Bể Ngầm',
              subline: 'Thau rửa định kỳ theo chuẩn Bộ Y tế tại phân khu The Rainbow',
              keyFacts: [
                { kicker: 'THỜI GIAN', value: '09:00 – 14:00 · Thứ Bảy 09/01/2027', detail: 'Cấp nước trở lại từ 14:00 cùng ngày' },
                { kicker: 'PHẠM VI ẢNH HƯỞNG', value: 'Tòa S1.01, S1.02, S1.03, S1.05', detail: 'Phân khu The Rainbow' },
                { kicker: 'CƯ DÂN CẦN LÀM GÌ', value: 'Trữ nước sạch & khóa kín vòi trước 09:00', detail: 'Tránh rò rỉ/tràn nước khi mở van lại' },
              ],
              extraNote: 'Nước có thể hơi đục nhẹ trong 5 phút đầu xả van sau bảo trì.',
              hotline: 'Hotline 24/7: 1900 232 389',
              issuingUnit: 'Ban Quản Lý The Rainbow',
            },
          },
          {
            id: 't12-vh-2',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vh-2-v4.png'),
            runSessionId: '5aef4f37-2b65-4079-8b14-5cc0582c2076',
            artifactId: '841cf743-3ab1-5ed3-b5eb-0b545d163964',
            actualCredits: 131,
            briefIndex: 2,
            title: 'Diễn tập PCCC Quý I — Tạm dừng thang máy 30 phút',
            scenario: 'High-urgency safety drill alert to prevent resident panic',
            askInputs: {
              brand_logo: 'vinhomes-logo.png (asset:ebcaca03-e04c-492e-82ac-f97c56e76d1c)',
              brand_name: 'Vinhomes Grand Park',
              brand_colors: '#1E40AF primary, #DC2626 accent',
              urgency: 'Urgent',
              raw_notice:
                'Thông báo khẩn về lịch diễn tập PCCC & CNCH định kỳ Quý I/2027 phối hợp Cảnh sát PCCC TP. Thủ Đức. Thời gian: 15:00 – 15:30 Chủ Nhật 17/01/2027 tại cụm tòa S6.01 – S6.06 phân khu The Origami. Còi báo cháy sẽ kích hoạt trong 15 phút và toàn bộ thang máy cư dân tạm đưa về tầng 1 để kiểm tra liên động. Cư dân không hoảng loạn; khuyến khích tham gia di chuyển bằng thang bộ xuống sân nội khu.',
              contact_cta: 'Trực chỉ huy PCCC: 028 7300 1140 · BQL The Origami',
            },
            verifiedTokens: ['15:00 – 15:30', '17/01/2027', 'S6.01 – S6.06', '028 7300 1140'],
            preview: {
              kind: 't12',
              brandName: 'Vinhomes Grand Park',
              primaryHex: '#1E40AF',
              accentHex: '#DC2626',
              urgencyLevel: 'urgent',
              urgencyLabel: 'LƯU Ý KHẨN · DIỄN TẬP PCCC',
              headline: 'Diễn Tập PCCC: Tạm Dừng Thang Máy 30 Phút',
              subline: 'Còi báo cháy sẽ vang thử nghiệm — Cư dân vui lòng không hoảng loạn',
              keyFacts: [
                { kicker: 'THỜI GIAN', value: '15:00 – 15:30 · Chủ Nhật 17/01/2027', detail: 'Còi báo cháy kích hoạt trong 15 phút' },
                { kicker: 'KHU VỰC', value: 'Cụm tòa S6.01 – S6.06 (The Origami)', detail: 'Phối hợp Cảnh sát PCCC TP. Thủ Đức' },
                { kicker: 'LƯU Ý DI CHUYỂN', value: 'Thang máy tự động về tầng 1', detail: 'Sử dụng thang bộ hoặc sắp xếp lịch trước 15:00' },
              ],
              extraNote: 'Khuyến khích cư dân tham gia tập huấn thoát nạn tại sân nội khu.',
              hotline: 'Trực PCCC: 028 7300 1140',
              issuingUnit: 'Ban Quản Lý The Origami',
            },
          },
          {
            id: 't12-vh-3',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vh-3-v4.png'),
            runSessionId: '5f1d29d6-d3bc-4670-b04c-790a609bedbf',
            artifactId: 'f3815d49-47bb-5d5b-80cb-b772bc9d775f',
            actualCredits: 148,
            briefIndex: 3,
            title: 'Hạn thanh toán phí quản lý & gửi xe tháng 01/2027',
            scenario: 'Monthly billing reminder replacing ignored 5-paragraph emails',
            askInputs: {
              brand_logo: 'vinhomes-logo.png (asset:ebcaca03-e04c-492e-82ac-f97c56e76d1c)',
              brand_name: 'Vinhomes Grand Park',
              brand_colors: '#1E40AF primary, #0284C7 accent',
              urgency: 'Info',
              raw_notice:
                'Ban Quản Lý kính gửi thông báo kỳ thu phí quản lý vận hành và phí trông giữ xe tháng 01/2027 cho toàn bộ cư dân. Thời hạn thanh toán trước 17:00 ngày 10/01/2027 qua ứng dụng VinID / OneHousing hoặc chuyển khoản theo mã căn hộ. Sau ngày 15/01/2027, hệ thống thẻ xe tự động sẽ tạm khóa cho đến khi hoàn tất công nợ.',
              contact_cta: 'CSKH & Hóa đơn: 1900 232 389 · Phòng Tài chính BQL',
            },
            verifiedTokens: ['17:00 ngày 10/01/2027', '15/01/2027', 'VinID / OneHousing', '1900 232 389'],
            preview: {
              kind: 't12',
              brandName: 'Vinhomes Grand Park',
              primaryHex: '#1E40AF',
              accentHex: '#0284C7',
              urgencyLevel: 'info',
              urgencyLabel: 'THÔNG BÁO ĐỊNH KỲ',
              headline: 'Hạn Đóng Phí Quản Lý & Gửi Xe Tháng 01',
              subline: 'Thanh toán nhanh trong 30 giây qua ứng dụng cư dân',
              keyFacts: [
                { kicker: 'HẠN CHÓT', value: 'Trước 17:00 · Ngày 10/01/2027', detail: 'Tạm khóa thẻ xe tự động sau 15/01/2027' },
                { kicker: 'ĐỐI TƯỢNG', value: 'Toàn bộ căn hộ Vinhomes Grand Park', detail: 'Phí quản lý + phí gửi xe tháng 01/2027' },
                { kicker: 'CÁCH THANH TOÁN', value: 'App VinID / OneHousing hoặc CK mã căn', detail: 'Hệ thống gạch nợ tự động sau 5 phút' },
              ],
              extraNote: 'Vui lòng bỏ qua thông báo nếu Quý Cư dân đã hoàn tất thanh toán.',
              hotline: 'CSKH Hóa đơn: 1900 232 389',
              issuingUnit: 'Phòng Tài chính · BQL',
            },
          },
        ],
      },
      {
        id: 'vinschool',
        name: 'Hệ thống Giáo dục Vinschool',
        industry: 'K–12 Education (Parent Alerts)',
        primaryHex: '#991B1B',
        accentHex: '#D97706',
        briefs: [
          {
            id: 't12-vs-1',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vs-1-v4.png'),
            runSessionId: '6ed3b758-16fe-46f7-8304-3b2fae0990e1',
            artifactId: 'f8d2095f-3d7e-5bb3-9521-3e3a0dcc16ee',
            actualCredits: 149,
            briefIndex: 1,
            title: 'Nghỉ học trực tiếp do áp thấp nhiệt đới — Học Online',
            scenario: '6:00 AM weather-closure alert for 12,000+ parents',
            askInputs: {
              brand_logo: 'vinschool-logo.png (asset:cf6ffa91-1aa0-450b-861e-c55aa73853db)',
              brand_name: 'Hệ thống Giáo dục Vinschool',
              brand_colors: '#991B1B primary, #DC2626 accent',
              urgency: 'Urgent',
              raw_notice:
                'Kính gửi Quý Phụ huynh các cơ sở Vinschool khu vực Hà Nội, do ảnh hưởng áp thấp nhiệt đới gây mưa lớn và ngập úng cục bộ theo công văn Sở GD&ĐT, Nhà trường quyết định cho toàn bộ học sinh Tiểu học, THCS & THPT nghỉ học trực tiếp trong ngày Thứ Năm 14/01/2027. Học sinh chuyển sang học trực tuyến trên LMS/MS Teams từ 08:30. Xe bus tuyến cố định tạm ngừng chạy trong ngày; bữa ăn bán trú được hoàn phí tự động vào kỳ sau.',
              contact_cta: 'Tổng đài Phụ huynh: 1800 6511 · Ban Giám Hiệu Vinschool Hà Nội',
            },
            verifiedTokens: ['Thứ Năm 14/01/2027', '08:30', 'LMS/MS Teams', '1800 6511'],
            preview: {
              kind: 't12',
              brandName: 'Hệ thống Giáo dục Vinschool',
              primaryHex: '#991B1B',
              accentHex: '#DC2626',
              urgencyLevel: 'urgent',
              urgencyLabel: 'THÔNG BÁO KHẨN · THỜI TIẾT',
              headline: 'Nghỉ Học Trực Tiếp — Chuyển Học Online',
              subline: 'Áp dụng do mưa lớn & ngập úng cục bộ theo khuyến cáo Sở GD&ĐT',
              keyFacts: [
                { kicker: 'THỜI GIAN', value: 'Thứ Năm 14/01/2027 · Vào lớp 08:30', detail: 'Xe bus trường tạm ngừng chạy trong ngày' },
                { kicker: 'PHẠM VI', value: 'Tiểu học, THCS & THPT · Khu vực Hà Nội', detail: 'Toàn bộ cơ sở Vinschool Hà Nội' },
                { kicker: 'PHỤ HUYNH CẦN LÀM', value: 'Cho con đăng nhập LMS / MS Teams lúc 08:30', detail: 'Phí ăn bán trú tự động hoàn vào kỳ sau' },
              ],
              extraNote: 'Lịch học Thứ Sáu 15/01 sẽ được cập nhật trước 18:00 hôm nay.',
              hotline: 'Tổng đài Phụ huynh: 1800 6511',
              issuingUnit: 'Ban Giám Hiệu Vinschool HN',
            },
          },
          {
            id: 't12-vs-2',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vs-2-v4.png'),
            runSessionId: '2e336961-821a-4eaa-9342-e24395712adc',
            artifactId: '6a0c4e17-5b4c-50fd-8e8c-d9bee8274cb4',
            actualCredits: 153,
            briefIndex: 2,
            title: 'Lịch Họp Phụ Huynh Cuối Học Kỳ I (1-on-1)',
            scenario: 'Parent-teacher conference booking reminder',
            askInputs: {
              brand_logo: 'vinschool-logo.png (asset:cf6ffa91-1aa0-450b-861e-c55aa73853db)',
              brand_name: 'Hệ thống Giáo dục Vinschool',
              brand_colors: '#991B1B primary, #D97706 accent',
              urgency: 'Action Required',
              raw_notice:
                'Nhà trường trân trọng kính mời Quý Phụ huynh khối Tiểu học & THCS tham dự buổi Họp Phụ huynh 1-1 tổng kết Học Kỳ I vào Thứ Bảy ngày 23/01/2027 (08:00 – 16:30) tại phòng học của từng lớp. Quý Phụ huynh vui lòng chọn khung giờ 15 phút trên ứng dụng VinschoolOne trước 20:00 Thứ Tư 20/01/2027 để giáo viên chủ nhiệm chuẩn bị hồ sơ học tập cá nhân.',
              contact_cta: 'Hỗ trợ VinschoolOne: 1800 6511 · Phòng Giáo vụ',
            },
            verifiedTokens: ['23/01/2027', '08:00 – 16:30', '20/01/2027', 'VinschoolOne'],
            preview: {
              kind: 't12',
              brandName: 'Hệ thống Giáo dục Vinschool',
              primaryHex: '#991B1B',
              accentHex: '#D97706',
              urgencyLevel: 'action',
              urgencyLabel: 'CẦN ĐĂNG KÝ KHUNG GIỜ',
              headline: 'Họp Phụ Huynh 1-1 Cuối Học Kỳ I',
              subline: 'Trao đổi trực tiếp hồ sơ học tập cá nhân cùng Giáo viên chủ nhiệm',
              keyFacts: [
                { kicker: 'NGÀY HỌP', value: 'Thứ Bảy 23/01/2027 · 08:00 – 16:30', detail: 'Mỗi phiên trao đổi 1-1 kéo dài 15 phút' },
                { kicker: 'ĐỊA ĐIỂM', value: 'Phòng học từng lớp · Khối Tiểu học & THCS', detail: 'Gửi xe tại cổng số 2 khuôn viên trường' },
                { kicker: 'CẦN LÀM NGAY', value: 'Đặt lịch trên app VinschoolOne trước 20/01', detail: 'Hạn đóng cổng chọn giờ: 20:00 Thứ Tư' },
              ],
              extraNote: 'Phụ huynh ở xa có thể chọn hình thức họp Online ngay trên app.',
              hotline: 'Hỗ trợ: 1800 6511',
              issuingUnit: 'Phòng Giáo vụ · Vinschool',
            },
          },
          {
            id: 't12-vs-3',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vs-3-v4.png'),
            runSessionId: 'e898d79c-ff4d-416c-bb7c-055435676401',
            artifactId: '420d7a12-bc1d-5d3e-8c8c-31fd08de7e77',
            actualCredits: 150,
            briefIndex: 3,
            title: 'Mở cổng đăng ký xe bus học sinh Học Kỳ II',
            scenario: 'Semester bus route enrollment window notice',
            askInputs: {
              brand_logo: 'vinschool-logo.png (asset:cf6ffa91-1aa0-450b-861e-c55aa73853db)',
              brand_name: 'Hệ thống Giáo dục Vinschool',
              brand_colors: '#991B1B primary, #0F766E accent',
              urgency: 'Info',
              raw_notice:
                'Thông báo mở cổng đăng ký mới và điều chỉnh điểm đón trả xe bus học sinh cho Học Kỳ II năm học 2026–2027. Thời gian mở cổng: từ 09:00 ngày 04/01/2027 đến 17:00 ngày 12/01/2027 trên cổng phụ huynh VinschoolOne. Học sinh đang đi tuyến cũ không đổi điểm đón không cần đăng ký lại.',
              contact_cta: 'Điều phối Xe bus: 1800 6511 (nhánh 3) · Phòng Vận hành',
            },
            verifiedTokens: ['04/01/2027', '12/01/2027', 'VinschoolOne', '1800 6511 (nhánh 3)'],
            preview: {
              kind: 't12',
              brandName: 'Hệ thống Giáo dục Vinschool',
              primaryHex: '#991B1B',
              accentHex: '#0F766E',
              urgencyLevel: 'info',
              urgencyLabel: 'MỞ CỔNG ĐĂNG KÝ',
              headline: 'Đăng Ký & Đổi Tuyến Xe Bus Học Kỳ II',
              subline: 'Áp dụng cho học sinh đăng ký mới hoặc thay đổi điểm đón/trả',
              keyFacts: [
                { kicker: 'THỜI GIAN MỞ CỔNG', value: '04/01 – 12/01/2027 (Đóng lúc 17:00)', detail: 'Xếp tuyến cố định công bố ngày 16/01' },
                { kicker: 'ĐỐI TƯỢNG', value: 'Học sinh đăng ký mới hoặc đổi điểm đón', detail: 'Tuyến cũ không đổi không cần đăng ký lại' },
                { kicker: 'THAO TÁC', value: 'Đăng ký tại mục Dịch vụ trên VinschoolOne', detail: 'Cập nhật số điện thoại người đón dự phòng' },
              ],
              extraNote: 'Lộ trình & giám sát GPS trực tiếp hiển thị trên VinschoolOne.',
              hotline: 'Xe bus: 1800 6511 (nhánh 3)',
              issuingUnit: 'Phòng Vận hành · Vinschool',
            },
          },
        ],
      },
      {
        id: 'vinbus',
        name: 'VinBus',
        industry: 'Public Electric Transit (Route Alerts)',
        primaryHex: '#047857',
        accentHex: '#D97706',
        briefs: [
          {
            id: 't12-vb-1',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vb-1-v4.png'),
            runSessionId: '5453ecb7-bcc2-42a3-bcd0-d650fe6758ab',
            artifactId: '8d6f2453-5183-57b2-8d4d-2bb3033231dd',
            actualCredits: 193,
            briefIndex: 1,
            title: 'Điều chỉnh tạm lộ trình tuyến E03 & E05 (Phố đi bộ)',
            scenario: 'Weekend street-closure detour alert for commuters',
            askInputs: {
              brand_logo: 'vinbus-logo.png (asset:71eba1a0-e5af-467e-8971-3445e614c790)',
              brand_name: 'VinBus',
              brand_colors: '#047857 primary, #DC2626 accent',
              urgency: 'Urgent',
              raw_notice:
                'Thông báo điều chỉnh tạm thời lộ trình 2 tuyến xe buýt điện E03 và E05 nhằm phục vụ sự kiện Lễ hội Phố đi bộ Hồ Hoàn Kiếm. Thời gian áp dụng: từ 18:00 Thứ Sáu 08/01 đến 23:00 Chủ Nhật 10/01/2027. Tạm dừng đón trả khách tại 2 điểm: Đinh Tiên Hoàng và Bờ Hồ. Hành khách vui lòng di chuyển ra điểm dừng thay thế tại 45 Trần Quang Khải hoặc Nhà Hát Lớn (cách 250m).',
              contact_cta: 'Tổng đài VinBus: 1900 866 663 · Trung tâm Điều hành Hà Nội',
            },
            verifiedTokens: ['E03 & E05', '18:00 08/01 – 23:00 10/01', '45 Trần Quang Khải', '1900 866 663'],
            preview: {
              kind: 't12',
              brandName: 'VinBus',
              primaryHex: '#047857',
              accentHex: '#DC2626',
              urgencyLevel: 'urgent',
              urgencyLabel: 'ĐIỀU CHỈNH LỘ TRÌNH',
              headline: 'Tuyến E03 & E05 Tạm Đổi Điểm Dừng Bờ Hồ',
              subline: 'Phục vụ phân luồng Lễ hội Phố đi bộ Hồ Hoàn Kiếm cuối tuần',
              keyFacts: [
                { kicker: 'THỜI GIAN ÁP DỤNG', value: '18:00 T6 (08/01) – 23:00 CN (10/01)', detail: 'Hoạt động bình thường lại từ 05:00 T2' },
                { kicker: 'ĐIỂM TẠM NGƯNG', value: 'Đinh Tiên Hoàng & Bờ Hồ (E03, E05)', detail: 'Các điểm dừng khác trên tuyến giữ nguyên' },
                { kicker: 'ĐIỂM ĐÓN THAY THẾ', value: '45 Trần Quang Khải hoặc Nhà Hát Lớn', detail: 'Cách điểm cũ ~250m · Xem GPS trên app' },
              ],
              extraNote: 'Theo dõi vị trí xe thời gian thực trên ứng dụng VinBus.',
              hotline: 'Tổng đài: 1900 866 663',
              issuingUnit: 'Trung tâm Điều hành VinBus HN',
            },
          },
          {
            id: 't12-vb-2',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vb-2-v4.png'),
            runSessionId: '3ba0908f-9eed-43f0-b7be-a11115e3ae1c',
            artifactId: '5f3cd65d-3e64-542f-a712-6afd416015fc',
            actualCredits: 154,
            briefIndex: 2,
            title: 'Tăng tần suất 10 phút/chuyến tuyến E09 dịp nghỉ lễ',
            scenario: 'Holiday service frequency boost announcement',
            askInputs: {
              brand_logo: 'vinbus-logo.png (asset:71eba1a0-e5af-467e-8971-3445e614c790)',
              brand_name: 'VinBus',
              brand_colors: '#047857 primary, #0D9488 accent',
              urgency: 'Info',
              raw_notice:
                'Tin vui cho hành khách dịp nghỉ Tết Dương Lịch 2027! Tuyến xe buýt điện E09 (Smart City – Công viên nước Hồ Tây) tăng cường thêm 8 xe hoạt động liên tục, rút ngắn giãn cách còn 10 phút/chuyến từ ngày 01/01 đến hết 03/01/2027 (khung giờ 05:00 – 21:30). Giá vé giữ nguyên 8.000đ/lượt, miễn phí cho người cao tuổi và trẻ em dưới 6 tuổi.',
              contact_cta: 'Tra cứu chuyến: App VinBus · Tổng đài: 1900 866 663',
            },
            verifiedTokens: ['E09', '10 phút/chuyến', '01/01 – 03/01/2027', '8.000đ/lượt'],
            preview: {
              kind: 't12',
              brandName: 'VinBus',
              primaryHex: '#047857',
              accentHex: '#0D9488',
              urgencyLevel: 'info',
              urgencyLabel: 'TĂNG CƯỜNG CHUYẾN LỄ',
              headline: 'Tuyến E09 Tăng Tần Suất 10 Phút/Chuyến',
              subline: 'Bổ sung thêm 8 xe buýt điện phục vụ hành khách dịp Tết Dương Lịch',
              keyFacts: [
                { kicker: 'THỜI GIAN', value: '01/01 – 03/01/2027 · 05:00 – 21:30', detail: 'Giãn cách 10 phút/chuyến cả ngày' },
                { kicker: 'TUYẾN ÁP DỤNG', value: 'E09: Smart City ↔ Công viên nước Hồ Tây', detail: 'Kết nối thẳng các điểm vui chơi trung tâm' },
                { kicker: 'GIÁ VÉ', value: 'Giữ nguyên 8.000đ/lượt (Không phụ thu)', detail: 'Miễn phí người cao tuổi & trẻ dưới 6 tuổi' },
              ],
              extraNote: 'Hỗ trợ thanh toán không tiền mặt bằng QR, thẻ NAPAS, Visa/Master.',
              hotline: 'Tổng đài: 1900 866 663',
              issuingUnit: 'VinBus · Vận tải Xanh',
            },
          },
          {
            id: 't12-vb-3',
            liveImageUrl: releaseAssetUrl('day-9-template-foundry-assets', 't12-vb-3-v4.png'),
            runSessionId: 'db7aac3a-2cd6-402a-bfbe-0a78fd2b4f37',
            artifactId: '00f84ea3-db86-5ca6-87a1-392ffb9f94ab',
            actualCredits: 153,
            briefIndex: 3,
            title: 'Gia hạn vé tháng điện tử liên tuyến tháng 01/2027',
            scenario: 'Monthly commuter pass renewal cutoff notice',
            askInputs: {
              brand_logo: 'vinbus-logo.png (asset:71eba1a0-e5af-467e-8971-3445e614c790)',
              brand_name: 'VinBus',
              brand_colors: '#047857 primary, #D97706 accent',
              urgency: 'Action Required',
              raw_notice:
                'Nhắc lịch gia hạn tem vé tháng điện tử liên tuyến (200.000đ/tháng; học sinh – sinh viên 100.000đ/tháng) để tiếp tục quẹt QR lên xe không gián đoạn trong tháng 01/2027. Hạn gia hạn tự động: trước 22:00 ngày 31/12/2026 ngay trên ứng dụng VinBus hoặc thẻ vé ảo Hà Nội. Không cần ra điểm bán vé trực tiếp.',
              contact_cta: 'Hỗ trợ Vé tháng: 1900 866 663 · VinBus Customer Care',
            },
            verifiedTokens: ['200.000đ/tháng', '100.000đ/tháng', '22:00 ngày 31/12/2026', '1900 866 663'],
            preview: {
              kind: 't12',
              brandName: 'VinBus',
              primaryHex: '#047857',
              accentHex: '#D97706',
              urgencyLevel: 'action',
              urgencyLabel: 'NHẮC GIA HẠN VÉ THÁNG',
              headline: 'Gia Hạn Vé Tháng Điện Tử Trước 22:00',
              subline: 'Quẹt QR lên xe mượt mà ngay ngày đầu tháng 01/2027',
              keyFacts: [
                { kicker: 'HẠN GIA HẠN', value: 'Trước 22:00 · Ngày 31/12/2026', detail: 'Áp dụng cho kỳ sử dụng tháng 01/2027' },
                { kicker: 'MỨC PHÍ LIÊN TUYẾN', value: '200.000đ (Thường) · 100.000đ (HS-SV)', detail: 'Đi không giới hạn toàn mạng lưới liên tuyến' },
                { kicker: 'CÁCH GIA HẠN', value: 'Mở App VinBus → Vé của tôi → Gia hạn', detail: 'Xong trong 15 giây, không cần ra quầy' },
              ],
              extraNote: 'Vé điện tử tự động kích hoạt từ 00:00 ngày 01/01/2027.',
              hotline: 'Hỗ trợ vé: 1900 866 663',
              issuingUnit: 'VinBus Customer Care',
            },
          },
        ],
      },
    ],
  },
};

export const ROI_PRESETS: RoiPreset[] = [
  {
    id: 'roi-auto',
    templateId: 't03',
    industry: 'Automotive Dealership',
    brandExample: 'VinFast Auto',
    monthlyBriefs: 12,
    designerCostPerAssetUsd: 35,
    reworkHoursPerMonth: 6,
    hourlyStaffRateUsd: 18,
    whyPay1000:
      'Dealerships change trim promos, financing rates, and EV charging perks every month. One typo in a price sheet kills buyer trust; generating verified trim cards in 30s pays for $1,000/yr in under 8 weeks.',
  },
  {
    id: 'roi-hospital',
    templateId: 't03',
    industry: 'Private Healthcare',
    brandExample: 'Bệnh viện Đa khoa Tâm An',
    monthlyBriefs: 10,
    designerCostPerAssetUsd: 45,
    reworkHoursPerMonth: 8,
    hourlyStaffRateUsd: 22,
    whyPay1000:
      'Medical checkup, maternity, and screening packages require strict clinical accuracy. Locking specs via schema eliminates back-and-forth between doctors and designers across dozens of seasonal campaigns.',
  },
  {
    id: 'roi-resort',
    templateId: 't03',
    industry: 'Luxury Hospitality',
    brandExample: 'An Lam Retreats Nha Trang',
    monthlyBriefs: 14,
    designerCostPerAssetUsd: 40,
    reworkHoursPerMonth: 5,
    hourlyStaffRateUsd: 20,
    whyPay1000:
      'Room rates, seasonal combos, and B2B MICE proposals shift weekly. Direct-booking sales reps close faster when they can send a bespoke, on-brand comparison card via Zalo/email on the spot.',
  },
  {
    id: 'roi-property',
    templateId: 't12',
    industry: 'Residential Property Mgmt',
    brandExample: 'Vinhomes Grand Park',
    monthlyBriefs: 28,
    designerCostPerAssetUsd: 18,
    reworkHoursPerMonth: 12,
    hourlyStaffRateUsd: 15,
    whyPay1000:
      'Mega-urban complexes push 300+ maintenance, drill, and billing notices/year. Turning ignored Zalo text walls into 5-second visual cards slashes repetitive hotline calls by 30–50%.',
  },
  {
    id: 'roi-school',
    templateId: 't12',
    industry: 'K–12 School System',
    brandExample: 'Hệ thống Giáo dục Vinschool',
    monthlyBriefs: 22,
    designerCostPerAssetUsd: 20,
    reworkHoursPerMonth: 10,
    hourlyStaffRateUsd: 16,
    whyPay1000:
      'Weather closures at 6:00 AM, parent conferences, and bus deadlines cannot wait for an agency. Admin staff generate parent-ready visual alerts in 20 seconds with zero misread dates.',
  },
  {
    id: 'roi-transit',
    templateId: 't12',
    industry: 'Public Electric Transit',
    brandExample: 'VinBus',
    monthlyBriefs: 24,
    designerCostPerAssetUsd: 20,
    reworkHoursPerMonth: 9,
    hourlyStaffRateUsd: 16,
    whyPay1000:
      'Weekend detours, holiday frequency boosts, and e-pass cutoffs happen every week across dozens of routes. Exact route codes and stop names without designer bottlenecks easily clear $1,000+/yr.',
  },
];
