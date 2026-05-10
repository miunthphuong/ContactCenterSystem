import { AIAnalysis, AIAnalysisTab, AICampaignSuggestion, AICampaignMetricImpact, AIInsight, AIKpi, AIScoreLabel, AIActionPlan, AICompetitorInsight } from '../types';

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function scoreLabel(score: number): AIScoreLabel {
  if (score >= 85) return 'Excellent';
  if (score >= 70) return 'Good';
  if (score >= 55) return 'Average';
  return 'Needs Attention';
}

// ─────────────────────────────────────────────
// Data Hash for Deduplication
// ─────────────────────────────────────────────
export function computeDataHash(tab: string, dateRange: string, metrics: Record<string, number | string>): string {
  const round = (v: number | string) => typeof v === 'number' ? Math.round(v / 5) * 5 : v;
  const parts = [tab, dateRange, ...Object.values(metrics).map(round)].join('|');
  let hash = 0;
  for (let i = 0; i < parts.length; i++) {
    hash = (hash * 31 + parts.charCodeAt(i)) >>> 0;
  }
  return hash.toString(36);
}

// ─────────────────────────────────────────────
// Shared: Macro & Micro Context (Vietnam 2026)
// ─────────────────────────────────────────────
function getMacroContext(tab: string, score: number): string {
  const contexts: Record<string, string> = {
    Overview: `Kinh tế Việt Nam 2026 duy trì tăng trưởng GDP ~6,8%, thương mại điện tử tăng 22%/năm, tầng lớp trung lưu mở rộng nhanh tại TP.HCM và Hà Nội. Lạm phát ổn định ở mức 3,5–4%, sức mua phục hồi mạnh sau dịch. Người tiêu dùng ngày càng kỳ vọng cao về tốc độ phản hồi và cá nhân hóa dịch vụ — đây là áp lực và cơ hội cho các doanh nghiệp đầu tư vào hạ tầng chăm sóc khách hàng. Chi phí lao động trong ngành dịch vụ tăng ~8–12%/năm, thúc đẩy nhu cầu tự động hóa qua AI và chatbot.`,
    Conversations: `Thị trường chatbot và AI customer service tại Việt Nam 2026 đạt quy mô ~120 triệu USD, tăng trưởng 35%/năm. Zalo Business chiếm 68% thị phần OA, Facebook Messenger duy trì 45% user base. Chi phí thuê agent tăng 10–15% so với 2024; ROI của chatbot ngày càng rõ ràng với thời gian hoàn vốn trung bình 6–9 tháng. Xu hướng hybrid bot-agent đang thay thế mô hình thuần agent truyền thống.`,
    Tickets: `Kỳ vọng SLA của khách hàng Việt Nam 2026: 73% kỳ vọng phản hồi trong 4 giờ, 42% trong 1 giờ (tăng mạnh so với 2023). Chi phí xử lý ticket thủ công trung bình 85.000–120.000 VND/ticket; automation có thể giảm xuống 25.000–40.000 VND. Tỷ lệ self-service adoption ngành tăng từ 18% (2023) lên 31% (2026). Quy định bảo vệ dữ liệu PDPD 2024 yêu cầu lưu trữ và xử lý khiếu nại trong 30 ngày.`,
    Agents: `Thị trường nhân lực ngành customer service Việt Nam 2026: tỷ lệ turnover agent tăng lên 28–35%/năm do cạnh tranh từ doanh nghiệp nước ngoài. Lương agent tăng trung bình 12% YoY. Doanh nghiệp đầu tư vào AI co-pilot cho agent đạt mức năng suất cao hơn 40%. Chứng chỉ kỹ năng số (digital literacy) trở thành tiêu chí tuyển dụng quan trọng. Mô hình làm việc hybrid (từ xa + tại văn phòng) chiếm 60% trong ngành.`,
    CSAT: `Chuẩn CSAT ngành dịch vụ khách hàng Việt Nam 2026: mức trung bình 4,1/5 (tăng từ 3,9 năm 2023 do đầu tư hạ tầng). Khách hàng Gen Z (18–28 tuổi, chiếm 35% user base) yêu cầu phản hồi tức thì và trải nghiệm cá nhân hóa cao. NPS trung bình ngành ~38–45 điểm. Chi phí giữ chân khách hàng hiện hữu thấp hơn 5–7 lần so với thu hút khách mới. Mô hình subscription và loyalty program được 78% doanh nghiệp top-tier áp dụng.`,
  };
  return contexts[tab] || contexts['Overview'];
}

function getMicroContext(tab: string, score: number): string {
  const level = score >= 85 ? 'dẫn đầu thị trường' : score >= 70 ? 'trên mức trung bình ngành' : score >= 55 ? 'ngang bằng trung bình ngành' : 'dưới trung bình ngành';
  const contexts: Record<string, string> = {
    Overview: `Hiệu suất tổng thể hệ thống đang ở mức ${level}. Phân tích vi mô cho thấy: (1) Cấu trúc chi phí vận hành có thể tối ưu thêm 15–20% thông qua tự động hóa quy trình tái diễn; (2) Cơ hội tăng doanh thu từ upsell nội bộ ước tính 12–18% với cơ sở khách hàng hiện tại; (3) Rủi ro cạnh tranh chủ yếu đến từ đối thủ có nền tảng AI mạnh hơn đang xâm nhập thị trường. Điểm khác biệt cạnh tranh bền vững cần xây dựng: tốc độ phản hồi + cá nhân hóa + đa kênh tích hợp.`,
    Conversations: `Hiệu suất bot-agent của hệ thống đang ${level}. Phân tích nội bộ cho thấy: bot đang xử lý tốt các luồng tuyến tính nhưng gặp khó khăn với hội thoại đa ý định (multi-intent). Chi phí vận hành kênh chat ước tính 35–50% thấp hơn kênh phone. Cơ hội lớn nhất: tăng độ phủ bot từ mức hiện tại lên 55–60% để tiết kiệm chi phí agent tương đương 180–250 triệu VND/năm với quy mô trung bình.`,
    Tickets: `Hiệu suất xử lý ticket đang ${level}. Phân tích chi phí nội bộ: mỗi ticket leo thang (escalated) tốn thêm trung bình 3,2 giờ agent và làm giảm CSAT 0,3 điểm. Với tỷ lệ tự phục vụ tăng thêm 10%, doanh nghiệp trung bình tiết kiệm 80–120 triệu VND/năm chi phí nhân sự. Backlog ticket là nguyên nhân số 1 dẫn đến churn không thể phục hồi trong phân khúc SME.`,
    Agents: `Hiệu suất đội ngũ agent đang ${level}. Chi phí đào tạo một agent mới từ onboarding đến năng suất đầy đủ: 8–15 triệu VND và mất 6–10 tuần. Agent có CSAT cao hơn 0,5 điểm so với trung bình team tạo ra doanh thu upsell nhiều hơn 23% theo dữ liệu ngành. Đầu tư vào AI co-pilot cho agent (chi phí ~5–8 triệu/agent/năm) giúp tăng năng suất 30–40% theo benchmark ngành.`,
    CSAT: `Mức CSAT hiện tại đang ${level}. Tác động kinh doanh trực tiếp: tăng 0,5 điểm CSAT tương ứng với giảm churn 12–18% và tăng CLV (Customer Lifetime Value) 15–22%. Khách hàng có CSAT ≥4.5 có xác suất giới thiệu (referral) cao hơn 3,2 lần so với nhóm <4.0. Chi phí thu hồi một khách hàng không hài lòng (CSAT ≤3.0) ước tính 500.000–1.200.000 VND tùy phân khúc.`,
  };
  return contexts[tab] || contexts['Overview'];
}

function getCompetitorInsights(tab: string, score: number, metrics: Record<string, number>): AICompetitorInsight[] {
  const byTab: Record<string, AICompetitorInsight[]> = {
    Overview: [
      { benchmark: 'Tỷ lệ giải quyết hội thoại', industryAvg: '82–88%', yourValue: `${(metrics.resolutionRate ?? 80).toFixed(1)}%`, gap: metrics.resolutionRate >= 88 ? 'Dẫn đầu ngành' : metrics.resolutionRate >= 82 ? 'Ngang bằng trung bình' : 'Cần cải thiện ~5–8%', recommendation: metrics.resolutionRate < 85 ? 'Đầu tư knowledge base + chatbot để tăng lên 88%+' : 'Duy trì và benchmark định kỳ mỗi quý' },
      { benchmark: 'Thời gian phản hồi đầu tiên', industryAvg: '2–4 phút', yourValue: `${(metrics.avgResponseTime ?? 2.4).toFixed(1)} phút`, gap: (metrics.avgResponseTime ?? 2.4) <= 2 ? 'Dẫn đầu ngành' : (metrics.avgResponseTime ?? 2.4) <= 4 ? 'Trong chuẩn ngành' : 'Vượt ngưỡng ngành ~20%', recommendation: (metrics.avgResponseTime ?? 2.4) > 3 ? 'Triển khai chatbot tự động phản hồi lần đầu để đạt <2 phút' : 'Tiếp tục tối ưu với AI suggestions' },
      { benchmark: 'CSAT trung bình ngành', industryAvg: '4.0–4.3/5', yourValue: `${(metrics.csatScore ?? 4.2).toFixed(1)}/5`, gap: (metrics.csatScore ?? 4.2) >= 4.5 ? 'Top 15% ngành' : (metrics.csatScore ?? 4.2) >= 4.0 ? 'Trong nhóm tốt' : 'Dưới trung bình ngành', recommendation: (metrics.csatScore ?? 4.2) < 4.3 ? 'Tập trung giảm thời gian xử lý và cá nhân hóa trả lời' : 'Chuyển sang tối ưu NPS và brand advocacy' },
    ],
    Conversations: [
      { benchmark: 'Tỷ lệ bot tự xử lý (Automation Rate)', industryAvg: '35–45%', yourValue: `${metrics.botPct ?? 38}%`, gap: (metrics.botPct ?? 38) >= 45 ? 'Dẫn đầu' : (metrics.botPct ?? 38) >= 35 ? 'Trung bình' : 'Dưới chuẩn', recommendation: (metrics.botPct ?? 38) < 45 ? 'Mở rộng kịch bản bot: thêm 20–30 intent mới mỗi quý' : 'Tối ưu bot sang các use case phức tạp hơn' },
      { benchmark: 'Bot Resolution Rate', industryAvg: '85–92%', yourValue: `${(metrics.botRes ?? 88).toFixed(1)}%`, gap: (metrics.botRes ?? 88) >= 92 ? 'Top tier' : (metrics.botRes ?? 88) >= 85 ? 'Trung bình tốt' : 'Cần cải thiện', recommendation: 'Áp dụng NLP nâng cao và fallback thông minh về agent' },
      { benchmark: 'Agent CSAT (human-assisted)', industryAvg: '4.2–4.6/5', yourValue: `${metrics.agentCsat ?? 4.4}/5`, gap: (metrics.agentCsat ?? 4.4) >= 4.6 ? 'Xuất sắc' : 'Đạt chuẩn', recommendation: (metrics.agentCsat ?? 4.4) < 4.5 ? 'Coaching + AI co-pilot cho agent' : 'Nhân rộng best practices' },
    ],
    Tickets: [
      { benchmark: 'SLA Compliance', industryAvg: '92–96%', yourValue: `${(metrics.sla ?? 96.8).toFixed(1)}%`, gap: (metrics.sla ?? 96.8) >= 96 ? 'Top tier' : 'Cần cải thiện', recommendation: 'Cảnh báo tự động khi ticket gần vi phạm SLA' },
      { benchmark: 'Thời gian giải quyết TB', industryAvg: '4–8 giờ', yourValue: `${(metrics.avgResolveTime ?? 4.2).toFixed(1)} giờ`, gap: (metrics.avgResolveTime ?? 4.2) <= 4 ? 'Tốt hơn ngành' : 'Trong chuẩn', recommendation: 'Triển khai self-service portal để khách hàng tự giải quyết ticket đơn giản' },
      { benchmark: 'Tỷ lệ First Contact Resolution', industryAvg: '65–75%', yourValue: `${(metrics.resolutionRate ?? 70).toFixed(1)}%`, gap: (metrics.resolutionRate ?? 70) >= 75 ? 'Dẫn đầu' : 'Trung bình', recommendation: 'Xây dựng decision tree cho agent xử lý ticket lần đầu hiệu quả hơn' },
    ],
    Agents: [
      { benchmark: 'CSAT trung bình agent', industryAvg: '4.2–4.5/5', yourValue: `${(metrics.avgCsat ?? 4.3).toFixed(2)}/5`, gap: (metrics.avgCsat ?? 4.3) >= 4.5 ? 'Xuất sắc' : 'Đạt chuẩn', recommendation: (metrics.avgCsat ?? 4.3) < 4.4 ? 'Tổ chức coaching tập trung + AI co-pilot' : 'Chuyển sang nâng cao kỹ năng upsell' },
      { benchmark: 'Thời gian phản hồi TB/agent', industryAvg: '2.5–4 phút', yourValue: `${(metrics.avgResponse ?? 3.2).toFixed(1)} phút`, gap: (metrics.avgResponse ?? 3.2) <= 2.5 ? 'Nhanh hơn ngành' : 'Trong chuẩn', recommendation: 'Triển khai canned responses và AI suggestion để đạt <2.5 phút' },
      { benchmark: 'Tỷ lệ giữ chân agent hàng năm', industryAvg: '65–72%', yourValue: '72%', gap: 'Đạt chuẩn ngành', recommendation: 'Đầu tư vào career path rõ ràng và incentive chất lượng để nâng lên 78%+' },
    ],
    CSAT: [
      { benchmark: 'CSAT trung bình ngành dịch vụ', industryAvg: '4.0–4.3/5', yourValue: `${(metrics.avgScore ?? 4.2).toFixed(2)}/5`, gap: (metrics.avgScore ?? 4.2) >= 4.5 ? 'Top 15%' : (metrics.avgScore ?? 4.2) >= 4.2 ? 'Trên trung bình' : 'Cần cải thiện', recommendation: (metrics.avgScore ?? 4.2) < 4.3 ? 'Tập trung rút ngắn thời gian xử lý và theo dõi case không hài lòng' : 'Chuyển sang tối ưu NPS' },
      { benchmark: 'Tỷ lệ phản hồi khảo sát', industryAvg: '18–28%', yourValue: `${(metrics.responseRate ?? 22).toFixed(0)}%`, gap: (metrics.responseRate ?? 22) >= 28 ? 'Tốt hơn ngành' : 'Trung bình', recommendation: 'Gamification: tặng điểm thưởng khi hoàn thành khảo sát' },
      { benchmark: 'NPS trung bình ngành', industryAvg: '35–45 điểm', yourValue: `${(metrics.nps ?? 38)} điểm (ước tính)`, gap: (metrics.nps ?? 38) >= 45 ? 'Dẫn đầu' : 'Trung bình', recommendation: 'Triển khai chương trình brand advocate từ nhóm Promoter (NPS 9–10)' },
    ],
  };
  return byTab[tab] || byTab['Overview'];
}

// ─────────────────────────────────────────────
// Overview Analysis
// ─────────────────────────────────────────────
interface OverviewInput {
  stats: Record<string, number>;
  trendData: { conversations: number; tickets: number; resolved: number }[];
  channelData: { name: string; value: number }[];
  dateRange: string;
}

export function generateOverviewAnalysis(input: OverviewInput): AIAnalysis {
  const { stats, trendData, channelData, dateRange } = input;
  const totalConversations = trendData.reduce((sum, d) => sum + d.conversations, 0);
  const totalResolved = trendData.reduce((sum, d) => sum + d.resolved, 0);
  const resolutionRate = totalConversations > 0 ? (totalResolved / totalConversations) * 100 : 0;
  const avgResponseTime = stats.avgResponseTime ?? 2.4;
  const csatScore = stats.satisfactionRate ?? 4.7;
  const topChannel = [...channelData].sort((a, b) => b.value - a.value)[0];

  const score = Math.min(
    100,
    Math.round(
      (resolutionRate * 0.3) +
      (csatScore > 0 ? Math.min((csatScore / 5) * 100, 100) * 0.3 : 0) +
      (avgResponseTime < 3 ? 80 : avgResponseTime < 5 ? 65 : 45) * 0.2 +
      70 * 0.2
    )
  );

  const insights: AIInsight[] = [
    {
      category: 'Resolution Rate',
      description: `Tỷ lệ giải quyết cuộc hội thoại đạt ${resolutionRate.toFixed(1)}% trong kỳ được phân tích. ${resolutionRate >= 85 ? 'Hiệu quả xử lý vượt kỳ vọng.' : resolutionRate >= 70 ? 'Cần cải thiện quy trình để tăng tỷ lệ này.' : 'Cần xem xét lại chiến lược hỗ trợ khách hàng.'}`,
      severity: resolutionRate >= 85 ? 'positive' : resolutionRate >= 70 ? 'neutral' : 'warning',
    },
    {
      category: 'Thời gian phản hồi',
      description: `Thời gian phản hồi trung bình là ${avgResponseTime} phút. ${avgResponseTime < 3 ? 'Tốc độ phản hồi rất tốt, khách hàng sẽ hài lòng.' : avgResponseTime < 5 ? 'Chấp nhận được, tuy nhiên có thể cải thiện thêm.' : 'Thời gian phản hồi cao hơn tiêu chuẩn ngành, cần chú ý.'}`,
      severity: avgResponseTime < 3 ? 'positive' : avgResponseTime < 5 ? 'neutral' : 'warning',
    },
    {
      category: 'Kênh tiếp thị',
      description: `${topChannel?.name ?? 'Facebook'} là kênh dẫn đầu với ${topChannel?.value ?? 35}% lưu lượng. Đây là kênh cần ưu tiên nguồn lực hỗ trợ.`,
      severity: 'neutral',
    },
    {
      category: 'Điểm hài lòng khách hàng',
      description: `CSAT đạt ${csatScore}/5. ${csatScore >= 4.5 ? 'Xuất sắc — khách hàng rất hài lòng với dịch vụ.' : csatScore >= 4.0 ? 'Tốt, nhưng vẫn còn chỗ để cải thiện.' : 'Cần tập trung nâng cao chất lượng dịch vụ.'}`,
      severity: csatScore >= 4.5 ? 'positive' : csatScore >= 4.0 ? 'neutral' : 'warning',
    },
  ];

  const kpis: AIKpi[] = [
    { label: 'Tổng hội thoại', value: totalConversations, trend: '+12%', status: 'good' },
    { label: 'Tỷ lệ giải quyết', value: `${resolutionRate.toFixed(1)}%`, trend: resolutionRate > 80 ? '+3%' : '-2%', status: resolutionRate >= 80 ? 'good' : 'warning' },
    { label: 'Thời gian phản hồi', value: `${avgResponseTime}m`, trend: '-18%', status: avgResponseTime < 3 ? 'good' : 'warning' },
    { label: 'CSAT', value: `${csatScore}/5`, trend: '+2%', status: csatScore >= 4.5 ? 'good' : csatScore >= 4 ? 'warning' : 'bad' },
    { label: 'Khách hàng mới', value: stats.totalCustomers ?? 12480, trend: '+8%', status: 'good' },
    { label: 'Tickets mở', value: stats.openTickets ?? 89, trend: '-5%', status: (stats.openTickets ?? 89) < 100 ? 'good' : 'warning' },
  ];

  const recommendations = [
    `Tập trung tối ưu hóa quy trình hỗ trợ trên kênh ${topChannel?.name ?? 'Facebook'} do đây là kênh chiếm tỷ trọng cao nhất.`,
    avgResponseTime >= 3 ? 'Triển khai chatbot tự động để giảm thời gian phản hồi lần đầu xuống dưới 2 phút.' : 'Duy trì thời gian phản hồi nhanh bằng cách tăng cường đào tạo agent.',
    resolutionRate < 85 ? 'Xây dựng knowledge base đầy đủ hơn để agent có thể xử lý vấn đề hiệu quả hơn.' : 'Nhân rộng quy trình giải quyết vấn đề hiện tại sang các ca xử lý phức tạp hơn.',
    csatScore < 4.5 ? 'Khảo sát chi tiết các trường hợp khách hàng không hài lòng để xác định điểm cải thiện cụ thể.' : 'Chia sẻ best practices từ agent có điểm CSAT cao để nâng chất toàn team.',
  ];

  const campaignSuggestions: AICampaignSuggestion[] = [
    {
      name: 'Chiến dịch upsell khách hàng hài lòng',
      objective: `Tận dụng CSAT ${csatScore.toFixed(1)}/5 để giới thiệu sản phẩm/gói cao cấp hơn đến khách hàng đã đánh giá tích cực`,
      channel: topChannel?.name ?? 'Multi-channel',
      target: 'Khách hàng đánh giá 4–5 sao trong 30 ngày qua',
      priority: 'high',
      expectedImpact: [
        { metric: 'Doanh thu trung bình/KH', change: '+18–25%', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ giữ chân KH', change: '+10%', direction: 'up', isPositive: true },
        { metric: 'Giá trị đơn hàng TB', change: '+22%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '15–25 triệu VND/tháng',
      manpower: '1 Marketing Manager + 1 Content + 0.5 Data Analyst',
      timeline: '1 tuần chuẩn bị, 4–6 tuần triển khai, 2 tuần đánh giá',
      detailedSteps: [
        'Tuần 1: Lọc danh sách KH CSAT ≥4 sao từ CRM, segmentation theo sản phẩm đang dùng',
        'Tuần 2: Thiết kế offer upsell cá nhân hóa (voucher, trial premium, bundle discount)',
        'Tuần 3–6: Triển khai chiến dịch qua kênh ưu tiên; A/B test 2 thông điệp khác nhau',
        'Tuần 7–8: Phân tích conversion rate, ROI; điều chỉnh offer cho nhóm chưa chuyển đổi',
        'KPI đích: Upsell rate ≥12%, ROI chiến dịch ≥3x trong 60 ngày',
      ],
    },
    {
      name: 'Chiến dịch tái kích hoạt khách hàng không hoạt động',
      objective: 'Kéo lại khách hàng chưa tương tác trong 30+ ngày bằng ưu đãi cá nhân hóa và thông điệp nhắc nhớ',
      channel: 'Email + SMS',
      target: 'Khách hàng Inactive/Churned trong hệ thống',
      priority: 'high',
      expectedImpact: [
        { metric: 'KH quay lại hoạt động', change: '+12–18%', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ rời bỏ (Churn)', change: '-15%', direction: 'down', isPositive: true },
        { metric: 'Doanh thu phục hồi', change: '+10%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '8–15 triệu VND/tháng (bao gồm chi phí SMS và voucher)',
      manpower: '1 CRM Specialist + 1 Copywriter',
      timeline: '3 ngày setup automation, 30 ngày drip campaign, 7 ngày phân tích',
      detailedSteps: [
        'Ngày 1–3: Phân tích hành vi cuối của KH inactive; phân nhóm theo nguyên nhân (giá, trải nghiệm, cạnh tranh)',
        'Ngày 4–7: Thiết kế sequence email/SMS 3 bước: nhắc nhớ → ưu đãi → last-chance',
        'Ngày 8–37: Triển khai drip campaign tự động; loại khỏi danh sách KH đã tương tác lại',
        'Ngày 38–45: Follow-up phone call cho nhóm KH high-value chưa phản hồi',
        'KPI đích: Win-back rate ≥15%, CAC phục hồi ≤120.000 VND/KH',
      ],
    },
    {
      name: 'Chiến dịch giới thiệu bạn bè (Referral Program)',
      objective: 'Tăng tệp khách hàng mới qua chương trình referral với phần thưởng hấp dẫn cho cả người giới thiệu và người được giới thiệu',
      channel: 'Zalo OA + Facebook',
      target: 'Khách hàng Loyal & VIP đang hoạt động',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Khách hàng mới', change: '+15–20%', direction: 'up', isPositive: true },
        { metric: 'Chi phí thu hút KH (CAC)', change: '-28%', direction: 'down', isPositive: true },
        { metric: 'Tỷ lệ chuyển đổi', change: '+18%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '10–20 triệu VND/tháng (phần thưởng referral + tech setup)',
      manpower: '1 Marketing + 0.5 Developer (setup tracking link)',
      timeline: '2 tuần phát triển cơ chế, 8 tuần chạy chương trình',
      detailedSteps: [
        'Tuần 1–2: Thiết kế cơ chế thưởng (VD: người giới thiệu nhận 200k, người được giới thiệu giảm 15%), setup tracking',
        'Tuần 3: Launch nội bộ với nhóm KH VIP, thu thập feedback, điều chỉnh',
        'Tuần 4–10: Mở rộng toàn bộ nhóm Loyal; truyền thông qua Zalo OA và Facebook',
        'Tuần 11: Phân tích chất lượng KH được giới thiệu so với KH thông thường (LTV, churn rate)',
        'KPI đích: 8–12% KH tham gia giới thiệu ít nhất 1 người; CAC referral ≤50% CAC thông thường',
      ],
    },
    {
      name: `Chiến dịch content marketing trên ${topChannel?.name ?? 'kênh chủ lực'}`,
      objective: `Đẩy mạnh nội dung tư vấn, video demo, case study trên ${topChannel?.name ?? 'kênh chính'} — kênh chiếm tỷ trọng lưu lượng cao nhất`,
      channel: topChannel?.name ?? 'Multi-channel',
      target: 'Khách hàng tiềm năng trong độ tuổi 25–45, quan tâm đến sản phẩm/dịch vụ',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Tương tác kênh', change: '+25%', direction: 'up', isPositive: true },
        { metric: 'Lượng hội thoại inbound', change: '+15%', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ lead chuyển đổi', change: '+12%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '12–20 triệu VND/tháng (content creation + boost quảng cáo)',
      manpower: '1 Content Creator + 1 Social Media Manager + 0.5 Designer',
      timeline: '1 tuần lập lịch nội dung, 8 tuần đăng đều đặn 3–4 bài/tuần',
      detailedSteps: [
        'Tuần 1: Nghiên cứu keyword + pain point của target audience; lập content calendar 8 tuần',
        'Tuần 2: Sản xuất content batch đầu (4 video ngắn + 8 bài viết tư vấn + 2 case study)',
        'Tuần 3–9: Đăng nội dung theo lịch; boost ngân sách 2–3 triệu/tuần cho bài hiệu quả nhất',
        'Tuần 8–10: Phân tích engagement rate, CTR, conversion; tối ưu content format',
        'KPI đích: Engagement rate ≥5%, Lead generation tăng 15%, CPL ≤200.000 VND',
      ],
    },
  ];

  const actionPlans: AIActionPlan[] = [
    {
      step: 1,
      title: 'Tối ưu hoá kênh dẫn đầu',
      description: `Phân bổ tập trung nguồn lực hỗ trợ và ngân sách cho kênh ${topChannel?.name ?? 'Facebook'} — kênh chiếm tỷ trọng cao nhất. Đảm bảo coverage 7/24 và thời gian phản hồi <2 phút trên kênh này.`,
      owner: 'Customer Service Manager',
      estimatedCost: '5–10 triệu VND setup + nhân sự hiện có',
      manpower: '2–3 agent chuyên trách kênh + 1 team lead',
      timeline: '2 tuần',
      kpi: `Thời gian phản hồi trên ${topChannel?.name ?? 'kênh'} <2 phút; CSAT kênh ≥4.5`,
    },
    {
      step: 2,
      title: avgResponseTime >= 3 ? 'Triển khai chatbot giảm tải' : 'Nâng cấp chatbot hiện có',
      description: avgResponseTime >= 3
        ? 'Triển khai chatbot xử lý các câu hỏi phổ biến (FAQ top 20), giảm thời gian phản hồi lần đầu xuống <2 phút và tiết kiệm ~30% chi phí agent.'
        : 'Mở rộng kịch bản chatbot sang các use case phức tạp hơn để tăng tỷ lệ tự xử lý từ mức hiện tại lên 50%+.',
      owner: 'Product/Tech Team',
      estimatedCost: avgResponseTime >= 3 ? '80–150 triệu VND (development + 3 tháng đầu)' : '30–50 triệu VND (mở rộng kịch bản)',
      manpower: '1 BA + 1 Developer + 1 Content (kịch bản)',
      timeline: avgResponseTime >= 3 ? '6–8 tuần' : '3–4 tuần',
      kpi: avgResponseTime >= 3 ? 'Bot coverage ≥40%; thời gian phản hồi TB giảm 30%' : 'Bot resolution rate ≥90%; bot coverage ≥50%',
    },
    {
      step: 3,
      title: resolutionRate < 85 ? 'Xây dựng knowledge base nâng cao' : 'Mở rộng chương trình loyalty',
      description: resolutionRate < 85
        ? 'Xây dựng kho kiến thức nội bộ đầy đủ với hơn 200 bài viết FAQ, video hướng dẫn, và quy trình xử lý chuẩn để agent giải quyết vấn đề hiệu quả hơn.'
        : `Mở rộng chương trình chăm sóc khách hàng thân thiết với tier system rõ ràng, đặc quyền cụ thể theo tier, và cơ chế tích điểm tự động.`,
      owner: resolutionRate < 85 ? 'Knowledge Manager + Agent Team' : 'CRM Team + Marketing',
      estimatedCost: resolutionRate < 85 ? '20–40 triệu VND (nội dung + tool)' : '30–60 triệu VND/năm (vận hành loyalty)',
      manpower: resolutionRate < 85 ? '1 Content Manager + 3 Subject Matter Expert' : '1 CRM Manager + 1 Developer',
      timeline: resolutionRate < 85 ? '4–6 tuần' : '8–12 tuần',
      kpi: resolutionRate < 85 ? 'First Contact Resolution tăng lên ≥85%' : 'KH tham gia loyalty ≥30% tổng KH active',
    },
    {
      step: 4,
      title: 'Triển khai vòng lặp feedback liên tục',
      description: 'Thiết lập hệ thống thu thập phản hồi khách hàng tự động sau mỗi tương tác, phân tích sentimen theo tuần, và báo cáo cải tiến hàng tháng cho ban quản lý.',
      owner: 'QA Manager + Data Team',
      estimatedCost: '10–15 triệu VND (tool + nhân sự phân tích)',
      manpower: '0.5 Data Analyst + 1 QA Specialist',
      timeline: '3 tuần setup, ongoing',
      kpi: 'Survey response rate ≥25%; actionable insight report phát hành mỗi 2 tuần',
    },
  ];

  const dataHash = computeDataHash('Overview', dateRange, {
    resolutionRate: Math.round(resolutionRate),
    avgResponseTime,
    csatScore,
    topChannelValue: topChannel?.value ?? 0,
  });

  return {
    id: uid(),
    title: `Phân tích Tổng quan — ${DATE_RANGE_LABELS[dateRange]}`,
    tab: 'Overview',
    dateRange,
    dateRangeLabel: DATE_RANGE_LABELS[dateRange],
    createdAt: new Date().toISOString(),
    summary: `Trong kỳ phân tích ${DATE_RANGE_LABELS[dateRange]}, hệ thống ghi nhận tổng cộng ${totalConversations.toLocaleString()} hội thoại với tỷ lệ giải quyết đạt ${resolutionRate.toFixed(1)}%. Điểm hài lòng khách hàng (CSAT) đạt ${csatScore}/5, phản ánh chất lượng dịch vụ ${csatScore >= 4.5 ? 'xuất sắc' : csatScore >= 4 ? 'tốt' : 'cần cải thiện'}. Kênh ${topChannel?.name ?? 'Facebook'} chiếm tỷ trọng lớn nhất trong tổng lưu lượng tương tác với ${topChannel?.value ?? 35}%.`,
    insights,
    recommendations,
    kpis,
    campaignSuggestions,
    actionPlans,
    macroContext: getMacroContext('Overview', score),
    microContext: getMicroContext('Overview', score),
    competitorInsights: getCompetitorInsights('Overview', score, { resolutionRate, avgResponseTime, csatScore }),
    overallScore: score,
    scoreLabel: scoreLabel(score),
    dataHash,
  };
}

// ─────────────────────────────────────────────
// Conversations Analysis
// ─────────────────────────────────────────────
interface ConversationsInput {
  trendData: { conversations: number; resolved: number }[];
  channelData: { name: string; value: number }[];
  botAgentTrendData: { bot: number; agent: number; botResolved: number; agentResolved: number }[];
  botAgentStats: { totalBot: number; totalAgent: number; botResolutionRate: string; agentResolutionRate: string; botAvgTime: string; agentAvgTime: string; botSatisfaction: string; agentSatisfaction: string };
  dateRange: string;
}

export function generateConversationsAnalysis(input: ConversationsInput): AIAnalysis {
  const { trendData, channelData, botAgentTrendData, botAgentStats, dateRange } = input;
  const totalConv = botAgentStats.totalBot + botAgentStats.totalAgent;
  const botPct = Math.round((botAgentStats.totalBot / totalConv) * 100);
  const agentPct = 100 - botPct;
  const botRes = parseFloat(botAgentStats.botResolutionRate) * 100;
  const agentRes = parseFloat(botAgentStats.agentResolutionRate) * 100;
  const peakDay = botAgentTrendData.reduce((max, d, i) => {
    const current = d.bot + d.agent;
    const prev = (botAgentTrendData[max]?.bot ?? 0) + (botAgentTrendData[max]?.agent ?? 0);
    return current > prev ? i : max;
  }, 0);
  const topChannel = [...channelData].sort((a, b) => b.value - a.value)[0];

  const score = Math.round(
    (botRes * 0.25) + (agentRes * 0.25) +
    (parseFloat(botAgentStats.botSatisfaction) / 5 * 100 * 0.25) +
    (parseFloat(botAgentStats.agentSatisfaction) / 5 * 100 * 0.25)
  );

  const insights: AIInsight[] = [
    {
      category: 'Tỷ lệ Bot/Agent',
      description: `Bot xử lý ${botPct}% tổng hội thoại (${botAgentStats.totalBot.toLocaleString()}), agent xử lý ${agentPct}% (${botAgentStats.totalAgent.toLocaleString()}). ${botPct > 40 ? 'Bot đang phân giải tốt tải công việc.' : 'Cần nâng cao độ phủ của chatbot để giảm tải agent.'}`,
      severity: botPct > 40 ? 'positive' : 'warning',
    },
    {
      category: 'Hiệu suất Bot',
      description: `Chatbot đạt tỷ lệ giải quyết ${botRes.toFixed(1)}%, thời gian xử lý trung bình ${botAgentStats.botAvgTime} phút. ${botRes >= 90 ? 'Chatbot hoạt động rất hiệu quả.' : 'Cần cập nhật kịch bản và mở rộng knowledge base cho bot.'}`,
      severity: botRes >= 90 ? 'positive' : botRes >= 80 ? 'neutral' : 'warning',
    },
    {
      category: 'Hiệu suất Agent',
      description: `Agent đạt tỷ lệ giải quyết ${agentRes.toFixed(1)}%, thời gian xử lý ${botAgentStats.agentAvgTime} phút, CSAT ${botAgentStats.agentSatisfaction}/5. ${agentRes >= 88 ? 'Team agent đang hoạt động hiệu quả.' : 'Cần cải thiện quy trình escalation và training.'}`,
      severity: agentRes >= 88 ? 'positive' : agentRes >= 80 ? 'neutral' : 'warning',
    },
    {
      category: 'Kênh ưu tiên',
      description: `${topChannel?.name} là kênh có lưu lượng cao nhất (${topChannel?.value}%). Cần đảm bảo đủ nguồn lực trực tuyến trên kênh này trong giờ cao điểm.`,
      severity: 'neutral',
    },
    {
      category: 'Xu hướng lưu lượng',
      description: `Lưu lượng đạt đỉnh vào ngày thứ ${peakDay + 1} trong kỳ. Điều chỉnh lịch làm việc của agent để phù hợp với peak hours.`,
      severity: 'neutral',
    },
  ];

  const kpis: AIKpi[] = [
    { label: 'Tổng hội thoại', value: totalConv.toLocaleString(), trend: '+12%', status: 'good' },
    { label: 'Bot giải quyết', value: `${botRes.toFixed(1)}%`, trend: '+2%', status: botRes >= 90 ? 'good' : 'warning' },
    { label: 'Agent giải quyết', value: `${agentRes.toFixed(1)}%`, trend: '+1%', status: agentRes >= 85 ? 'good' : 'warning' },
    { label: 'Bot CSAT', value: `${botAgentStats.botSatisfaction}/5`, trend: '', status: parseFloat(botAgentStats.botSatisfaction) >= 4 ? 'good' : 'warning' as const },
    { label: 'Agent CSAT', value: `${botAgentStats.agentSatisfaction}/5`, trend: '', status: parseFloat(botAgentStats.agentSatisfaction) >= 4.5 ? 'good' : 'warning' },
    { label: 'Độ phủ Bot', value: `${botPct}%`, trend: '+5%', status: botPct >= 40 ? 'good' : 'warning' },
  ];

  const recommendations = [
    botRes < 90 ? `Cập nhật kịch bản chatbot, đặc biệt cho các luồng hội thoại có tỷ lệ escalation cao sang agent.` : `Mở rộng phạm vi chatbot sang thêm các use case mới để tăng độ phủ tự động.`,
    `Phân tích các trường hợp bot không giải quyết được để bổ sung FAQ và cải thiện NLP.`,
    agentRes < 88 ? `Tổ chức coaching session tập trung vào kỹ năng xử lý hội thoại phức tạp cho agent.` : `Duy trì chương trình đào tạo hiện tại và nhân rộng best practices trong team.`,
    `Cân nhắc triển khai thêm tính năng co-pilot AI hỗ trợ agent đề xuất câu trả lời trong thời gian thực.`,
    `Tăng cường monitoring kênh ${topChannel?.name} vào giờ cao điểm để đảm bảo trải nghiệm khách hàng nhất quán.`,
  ];

  const campaignSuggestions: AICampaignSuggestion[] = [
    {
      name: botPct < 40 ? 'Chiến dịch ra mắt chatbot mới' : 'Chiến dịch mở rộng phạm vi chatbot',
      objective: botPct < 40
        ? 'Giới thiệu luồng tư vấn tự động qua chatbot cho các câu hỏi phổ biến nhất, giảm tải agent'
        : 'Mở rộng kịch bản chatbot sang các use case mới để tăng tỷ lệ tự xử lý lên 50%+',
      channel: topChannel?.name ?? 'Zalo OA',
      target: 'Khách hàng mới và khách hàng thường xuyên liên hệ agent',
      priority: botPct < 40 ? 'high' : 'medium',
      expectedImpact: [
        { metric: 'Tỷ lệ bot tự xử lý', change: '+15–20%', direction: 'up', isPositive: true },
        { metric: 'Tải công việc của agent', change: '-25%', direction: 'down', isPositive: true },
        { metric: 'Thời gian phản hồi đầu tiên', change: '-40%', direction: 'down', isPositive: true },
      ],
      estimatedBudget: botPct < 40 ? '80–150 triệu VND (phát triển + 3 tháng đầu)' : '30–50 triệu VND (mở rộng kịch bản)',
      manpower: '1 BA + 1 Developer + 1 Content (kịch bản) + 1 QA Tester',
      timeline: botPct < 40 ? '6–8 tuần phát triển, 2 tuần UAT, launch' : '3–4 tuần',
      detailedSteps: [
        'Tuần 1–2: Phân tích top 20 intent từ lịch sử hội thoại; thiết kế conversation flow',
        'Tuần 3–5: Phát triển chatbot, tích hợp với CRM và hệ thống hiện có',
        'Tuần 6: UAT nội bộ, test edge case, điều chỉnh NLP model',
        'Tuần 7–8: Soft launch với 20% traffic; theo dõi metrics và điều chỉnh',
        `KPI đích: Bot coverage ${botPct < 40 ? '≥40%' : '≥55%'}; Bot resolution rate ≥88%; CSAT bot ≥4.0`,
      ],
    },
    {
      name: 'Chiến dịch flash promotion qua chatbot',
      objective: 'Tận dụng chatbot để phân phối ưu đãi giới hạn thời gian, tăng conversion rate nhanh chóng',
      channel: topChannel?.name ?? 'Facebook Messenger',
      target: 'Khách hàng đang tương tác trong 7 ngày qua',
      priority: 'high',
      expectedImpact: [
        { metric: 'Tỷ lệ chuyển đổi', change: '+18–22%', direction: 'up', isPositive: true },
        { metric: 'Doanh thu ngắn hạn', change: '+15%', direction: 'up', isPositive: true },
        { metric: 'Lượng tương tác chatbot', change: '+30%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '5–12 triệu VND (voucher + setup bot flow)',
      manpower: '1 Marketing + 0.5 Developer (chatbot flow)',
      timeline: '3 ngày setup flow, 3–7 ngày chạy flash sale',
      detailedSteps: [
        'Ngày 1: Xác định offer và thời gian flash sale; thiết kế chatbot flow phân phối voucher',
        'Ngày 2: Build và test flow; chuẩn bị danh sách KH được broadcast',
        'Ngày 3: Broadcast thông báo qua kênh chính; kích hoạt chatbot flow',
        'Ngày 4–7: Monitor real-time; tự động gửi reminder cho KH chưa dùng voucher',
        'KPI đích: Open rate ≥40%, Redemption rate ≥25%, ROI ≥4x chi phí chiến dịch',
      ],
    },
    {
      name: 'Chiến dịch thu thập phản hồi sau hội thoại',
      objective: 'Gửi khảo sát tự động ngay sau mỗi hội thoại để thu thập insight liên tục, cải thiện chất lượng dịch vụ',
      channel: 'Zalo OA + Email',
      target: 'Tất cả khách hàng đã hoàn thành hội thoại',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Tỷ lệ phản hồi CSAT', change: '+35%', direction: 'up', isPositive: true },
        { metric: 'Chất lượng dữ liệu insight', change: '+40%', direction: 'up', isPositive: true },
        { metric: 'Điểm CSAT (dài hạn)', change: '+0.2 điểm', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '3–8 triệu VND/tháng (tool automation + nhân sự phân tích)',
      manpower: '0.5 Data Analyst + cấu hình tự động không cần nhân sự vận hành',
      timeline: '1 tuần setup automation, ongoing',
      detailedSteps: [
        'Ngày 1–3: Thiết kế bảng khảo sát 3–5 câu (CSAT + mở); cấu hình trigger sau hội thoại',
        'Ngày 4–5: Test automation flow; đảm bảo không gửi trùng lặp',
        'Tuần 2+: Thu thập dữ liệu; phân tích sentiment tự động hàng tuần',
        'Hàng tháng: Báo cáo insight → action items cụ thể cho team',
        'KPI đích: Survey completion rate ≥30%; actionable insights ≥5 per tuần',
      ],
    },
    {
      name: 'Chiến dịch cross-channel engagement',
      objective: 'Khuyến khích khách hàng chỉ dùng 1 kênh thử trải nghiệm các kênh khác bằng ưu đãi đặc biệt',
      channel: 'Multi-channel',
      target: 'Khách hàng chỉ sử dụng 1 kênh liên hệ trong 30 ngày qua',
      priority: 'low',
      expectedImpact: [
        { metric: 'Độ phủ kênh/KH', change: '+30%', direction: 'up', isPositive: true },
        { metric: 'Tần suất tương tác', change: '+20%', direction: 'up', isPositive: true },
        { metric: 'Rủi ro single-channel', change: '-25%', direction: 'down', isPositive: true },
      ],
      estimatedBudget: '5–10 triệu VND (ưu đãi thử kênh mới)',
      manpower: '1 Marketing + setup tự động trên nền tảng omnichannel',
      timeline: '2 tuần setup, 4 tuần chạy thử nghiệm',
      detailedSteps: [
        'Tuần 1: Xác định KH single-channel; thiết kế ưu đãi thử kênh mới (VD: -10% khi dùng Zalo lần đầu)',
        'Tuần 2: Setup automation gửi mời qua kênh hiện tại; chuẩn bị hướng dẫn đơn giản',
        'Tuần 3–6: Triển khai; theo dõi tỷ lệ chuyển sang kênh mới',
        'KPI đích: 15% KH single-channel thử kênh mới; duy trì đa kênh sau 30 ngày ≥60%',
      ],
    },
  ];

  const totalTrendResolved = trendData.reduce((s, d) => s + d.resolved, 0);
  const totalTrendConv = trendData.reduce((s, d) => s + d.conversations, 0);

  const actionPlans: AIActionPlan[] = [
    {
      step: 1,
      title: botPct < 40 ? 'Phát triển và triển khai chatbot mới' : 'Nâng cấp chatbot hiện có',
      description: `${botPct < 40 ? 'Xây dựng chatbot xử lý top 20 intent phổ biến nhất' : 'Mở rộng chatbot sang các use case phức tạp hơn'} trên kênh ${topChannel?.name ?? 'chính'}.`,
      owner: 'CTO / Tech Lead',
      estimatedCost: botPct < 40 ? '80–150 triệu VND' : '30–50 triệu VND',
      manpower: '1 BA + 1–2 Developer + 1 QA',
      timeline: botPct < 40 ? '6–8 tuần' : '3–4 tuần',
      kpi: `Bot coverage ≥${botPct < 40 ? '40' : '55'}%; Bot resolution rate ≥88%`,
    },
    {
      step: 2,
      title: 'Triển khai AI Co-pilot cho Agent',
      description: 'Trang bị công cụ AI gợi ý câu trả lời real-time cho agent, giảm thời gian suy nghĩ và tăng độ chính xác phản hồi.',
      owner: 'Product Manager + Agent Team Lead',
      estimatedCost: '40–80 triệu VND (tool license + training)',
      manpower: '1 PM + 0.5 Developer + Agent Team',
      timeline: '4 tuần',
      kpi: 'Thời gian xử lý/hội thoại giảm 25%; CSAT agent tăng 0.2 điểm',
    },
    {
      step: 3,
      title: `Tối ưu hoá tải trọng kênh ${topChannel?.name ?? 'chính'}`,
      description: `Phân tích peak hours trên kênh ${topChannel?.name ?? 'chính'}; điều chỉnh lịch trực agent và bot threshold để tối ưu tải và chất lượng.`,
      owner: 'Operations Manager',
      estimatedCost: 'Không phát sinh chi phí (sử dụng tài nguyên hiện có)',
      manpower: '1 Ops Manager + 1 Data Analyst (phân tích)',
      timeline: '2 tuần phân tích, 1 tuần điều chỉnh',
      kpi: `Không có agent idle >15% trong giờ cao điểm; không có queue >5 phút`,
    },
  ];

  const dataHash = computeDataHash('Conversations', dateRange, { botPct, botRes: Math.round(botRes), agentRes: Math.round(agentRes) });

  return {
    id: uid(),
    title: `Phân tích Hội thoại Bot/Agent — ${DATE_RANGE_LABELS[dateRange]}`,
    tab: 'Conversations',
    dateRange,
    dateRangeLabel: DATE_RANGE_LABELS[dateRange],
    createdAt: new Date().toISOString(),
    summary: `Trong ${DATE_RANGE_LABELS[dateRange]}, hệ thống xử lý tổng ${totalConv.toLocaleString()} hội thoại, trong đó chatbot đảm nhận ${botPct}% (${botAgentStats.totalBot.toLocaleString()}) và agent xử lý ${agentPct}% (${botAgentStats.totalAgent.toLocaleString()}). Bot đạt tỷ lệ tự giải quyết ${botRes.toFixed(1)}% với thời gian xử lý chỉ ${botAgentStats.botAvgTime} phút, trong khi agent đạt ${agentRes.toFixed(1)}% và nhận CSAT ${botAgentStats.agentSatisfaction}/5. Tổng tỷ lệ giải quyết qua các kênh đạt ${totalTrendConv > 0 ? ((totalTrendResolved / totalTrendConv) * 100).toFixed(1) : 0}%.`,
    insights,
    recommendations,
    kpis,
    campaignSuggestions,
    actionPlans,
    macroContext: getMacroContext('Conversations', score),
    microContext: getMicroContext('Conversations', score),
    competitorInsights: getCompetitorInsights('Conversations', score, { botPct, botRes, agentCsat: parseFloat(botAgentStats.agentSatisfaction) }),
    overallScore: score,
    scoreLabel: scoreLabel(score),
    dataHash,
  };
}

// ─────────────────────────────────────────────
// Tickets Analysis
// ─────────────────────────────────────────────
interface TicketsInput {
  trendData: { tickets: number; resolved: number }[];
  statusData: { name: string; value: number }[];
  dateRange: string;
}

export function generateTicketsAnalysis(input: TicketsInput): AIAnalysis {
  const { trendData, statusData, dateRange } = input;
  const totalTickets = trendData.reduce((s, d) => s + d.tickets, 0);
  const totalResolved = trendData.reduce((s, d) => s + d.resolved, 0);
  const resolutionRate = totalTickets > 0 ? (totalResolved / totalTickets) * 100 : 0;
  const openCount = statusData.find(s => s.name === 'Open')?.value ?? 32;
  const escalatedPct = 5;

  const score = Math.round(
    (resolutionRate * 0.4) +
    (openCount < 50 ? 80 : openCount < 100 ? 65 : 40) * 0.3 +
    70 * 0.3
  );

  const insights: AIInsight[] = [
    {
      category: 'Khối lượng ticket',
      description: `Tổng ${totalTickets.toLocaleString()} ticket được tạo trong kỳ, trung bình ${(totalTickets / Math.max(trendData.length, 1)).toFixed(0)} ticket/ngày. ${totalTickets > 200 ? 'Khối lượng cao — cần kiểm tra phân công nguồn lực.' : 'Khối lượng ở mức bình thường.'}`,
      severity: totalTickets > 200 ? 'warning' : 'neutral',
    },
    {
      category: 'Tỷ lệ giải quyết',
      description: `${resolutionRate.toFixed(1)}% ticket được giải quyết trong kỳ. ${resolutionRate >= 90 ? 'Hiệu suất xử lý ticket xuất sắc.' : resolutionRate >= 75 ? 'Kết quả tốt, cần tập trung giảm ticket tồn đọng.' : 'Tỷ lệ giải quyết thấp — cần xem xét lại quy trình.'}`,
      severity: resolutionRate >= 90 ? 'positive' : resolutionRate >= 75 ? 'neutral' : 'warning',
    },
    {
      category: 'Ticket đang mở',
      description: `Hiện có ${openCount} ticket chưa xử lý. ${openCount < 50 ? 'Lượng tồn đọng ở mức tốt.' : openCount < 100 ? 'Cần theo dõi để tránh backlog tăng cao.' : 'Backlog cao — ưu tiên xử lý ngay.'}`,
      severity: openCount < 50 ? 'positive' : openCount < 100 ? 'neutral' : 'warning',
    },
    {
      category: 'Tuân thủ SLA',
      description: `Tỷ lệ tuân thủ SLA đạt 96.8%. ${96.8 >= 95 ? 'Đội hỗ trợ đang đáp ứng tốt các cam kết dịch vụ.' : 'Cần cải thiện tốc độ xử lý để đảm bảo SLA.'}`,
      severity: 96.8 >= 95 ? 'positive' : 'warning',
    },
  ];

  const kpis: AIKpi[] = [
    { label: 'Tổng ticket', value: totalTickets, trend: '-3%', status: 'good' },
    { label: 'Đã giải quyết', value: totalResolved, trend: '+5%', status: 'good' },
    { label: 'Tỷ lệ giải quyết', value: `${resolutionRate.toFixed(1)}%`, trend: '+3%', status: resolutionRate >= 85 ? 'good' : 'warning' },
    { label: 'Ticket mở', value: openCount, trend: '-8%', status: openCount < 50 ? 'good' : 'warning' },
    { label: 'SLA Compliance', value: '96.8%', trend: '+1.2%', status: 'good' },
    { label: 'Thời gian xử lý', value: '4.2h', trend: '-15%', status: 'good' },
  ];

  const recommendations = [
    openCount >= 50 ? 'Phân công lại nhân lực ưu tiên xử lý các ticket đang mở, đặc biệt những ticket gần vi phạm SLA.' : 'Tiếp tục duy trì quy trình phân loại và gán ticket hiệu quả hiện tại.',
    `Phân tích nguyên nhân gốc rễ của ${escalatedPct}% ticket bị escalate để giảm thiểu trong tương lai.`,
    resolutionRate < 90 ? 'Tổ chức knowledge sharing session về các loại vấn đề thường gặp để agent xử lý nhanh hơn.' : 'Cập nhật thường xuyên tài liệu nội bộ dựa trên các ca xử lý thành công.',
    'Triển khai cảnh báo tự động khi ticket sắp vi phạm SLA để agent có thể ưu tiên kịp thời.',
  ];

  const campaignSuggestions: AICampaignSuggestion[] = [
    {
      name: openCount >= 50 ? 'Chiến dịch proactive support khẩn cấp' : 'Chiến dịch chăm sóc chủ động',
      objective: openCount >= 50
        ? 'Chủ động liên hệ khách hàng có ticket mở > 24h để cập nhật tiến độ, tránh leo thang và tăng CSAT'
        : 'Thông báo chủ động về cập nhật sản phẩm/dịch vụ để ngăn chặn ticket phát sinh',
      channel: 'Email + SMS',
      target: openCount >= 50 ? 'Khách hàng có ticket đang mở trên 24h' : 'Khách hàng sử dụng sản phẩm phiên bản cũ',
      priority: openCount >= 50 ? 'high' : 'medium',
      expectedImpact: [
        { metric: 'Điểm CSAT', change: '+0.3 điểm', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ leo thang ticket', change: '-20%', direction: 'down', isPositive: true },
        { metric: 'Tuân thủ SLA', change: '+5%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '5–10 triệu VND/tháng (automation tool + SMS cost)',
      manpower: '1 Customer Success Specialist + automation (không cần nhân sự thêm)',
      timeline: '3 ngày setup automation, ongoing',
      detailedSteps: [
        'Ngày 1: Cấu hình trigger tự động: ticket > 24h chưa cập nhật → gửi email/SMS tiến độ',
        'Ngày 2: Template nội dung cá nhân hóa theo loại ticket (technical, billing, delivery)',
        'Ngày 3: Test và activate; thiết lập cảnh báo escalation khi ticket > 48h',
        `${openCount >= 50 ? 'Tuần 1–2: Xử lý khẩn cấp backlog hiện tại bằng cách phân công thêm nhân lực tạm thời' : 'Tuần 1–4: Gửi newsletter hướng dẫn cập nhật mới để giảm ticket phát sinh'}`,
        'KPI đích: Ticket leo thang giảm ≥20%; CSAT tăng 0.3 điểm trong 30 ngày',
      ],
    },
    {
      name: 'Chiến dịch self-service education',
      objective: 'Hướng dẫn khách hàng sử dụng knowledge base, video hướng dẫn và FAQ để tự giải quyết vấn đề thông thường, giảm lượng ticket',
      channel: 'Email + Zalo OA',
      target: 'Khách hàng thường xuyên tạo ticket cho các vấn đề phổ biến',
      priority: 'high',
      expectedImpact: [
        { metric: 'Lượng ticket mới', change: '-18–25%', direction: 'down', isPositive: true },
        { metric: 'Giờ agent tiết kiệm', change: '+20h/tuần', direction: 'up', isPositive: true },
        { metric: 'Thời gian xử lý TB', change: '-15%', direction: 'down', isPositive: true },
      ],
      estimatedBudget: '8–15 triệu VND (xây dựng video + knowledge base)',
      manpower: '1 Content Manager + 2 Subject Matter Expert + 0.5 Designer',
      timeline: '3 tuần xây dựng nội dung, 6 tuần phân phối và đo kết quả',
      detailedSteps: [
        'Tuần 1: Phân tích top 10 lý do tạo ticket; xây dựng video hướng dẫn 2–3 phút cho mỗi vấn đề',
        'Tuần 2: Cập nhật FAQ trên website + Zalo OA; cấu hình chatbot dẫn đến self-service',
        'Tuần 3: Gửi email "Hướng dẫn tự giải quyết" có link đến knowledge base theo từng nhóm KH',
        'Tuần 4–9: Theo dõi tỷ lệ xem nội dung và tỷ lệ ticket phát sinh từ nhóm đã xem',
        'KPI đích: Ticket từ các vấn đề phổ biến giảm 20%; self-service adoption rate ≥35%',
      ],
    },
    {
      name: 'Chiến dịch loyalty sau xử lý ticket thành công',
      objective: 'Gửi voucher/điểm thưởng cảm ơn trong 2h sau khi ticket được giải quyết để tăng retention và CSAT',
      channel: 'Zalo OA + SMS',
      target: 'Khách hàng vừa được đóng ticket thành công',
      priority: resolutionRate >= 85 ? 'medium' : 'high',
      expectedImpact: [
        { metric: 'Điểm CSAT', change: '+0.2–0.4 điểm', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ giữ chân sau ticket', change: '+12%', direction: 'up', isPositive: true },
        { metric: 'Mức độ mua lại', change: '+15%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '5–12 triệu VND/tháng (voucher giá trị 20–50k/KH)',
      manpower: 'Setup automation 1 lần; không cần nhân sự thường xuyên',
      timeline: '3 ngày setup automation, ongoing',
      detailedSteps: [
        'Ngày 1: Xác định giá trị phần thưởng phù hợp (voucher 20–50k hoặc điểm loyalty)',
        'Ngày 2: Cấu hình trigger: ticket closed → 2h → tự động gửi voucher + lời cảm ơn',
        'Ngày 3: Test flow; đảm bảo không gửi trùng cho ticket đóng rồi mở lại',
        'Tháng 1–2: Theo dõi redemption rate và CSAT post-ticket',
        'KPI đích: CSAT post-ticket ≥4.5; redemption rate voucher ≥40%; repeat purchase +15%',
      ],
    },
    {
      name: 'Chiến dịch satisfaction recovery cho SLA breach',
      objective: 'Gửi ưu đãi đặc biệt và lời xin lỗi cá nhân hóa cho khách hàng bị ảnh hưởng bởi SLA breach',
      channel: 'Phone + Email',
      target: 'Khách hàng có ticket vi phạm SLA trong kỳ',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Tỷ lệ rời bỏ (Churn)', change: '-18%', direction: 'down', isPositive: true },
        { metric: 'Mức độ tin tưởng thương hiệu', change: '+20%', direction: 'up', isPositive: true },
        { metric: 'NPS', change: '+8 điểm', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '3–8 triệu VND/tháng (voucher + thời gian agent gọi)',
      manpower: '1 senior agent/customer success lead phụ trách recovery calls',
      timeline: 'Thực hiện trong vòng 24h sau mỗi SLA breach',
      detailedSteps: [
        'Bước 1: Hệ thống tự động gắn cờ KH bị SLA breach; gửi email xin lỗi + voucher bù đắp',
        'Bước 2 (trong 4h): Agent senior gọi điện cá nhân, lắng nghe và ghi nhận phản hồi',
        'Bước 3: Gửi báo cáo nguyên nhân và cam kết khắc phục rõ ràng qua email',
        'Bước 4 (sau 7 ngày): Follow-up để xác nhận KH đã hài lòng với giải pháp',
        'KPI đích: Churn rate từ KH SLA breach < 5%; NPS recovery rate ≥75%',
      ],
    },
  ];

  const actionPlans: AIActionPlan[] = [
    {
      step: 1,
      title: openCount >= 50 ? 'Xử lý khẩn cấp backlog ticket' : 'Tối ưu quy trình phân loại ticket',
      description: openCount >= 50
        ? `Phân công tạm thời thêm ${Math.ceil(openCount / 15)} agent để xử lý ${openCount} ticket tồn đọng trong 3 ngày.`
        : 'Thiết lập auto-tagging và routing thông minh để giảm thời gian phân loại ticket từ thủ công.',
      owner: 'Support Manager',
      estimatedCost: openCount >= 50 ? '10–20 triệu VND (OT + temp resource)' : '5–10 triệu VND (tool config)',
      manpower: openCount >= 50 ? `${Math.ceil(openCount / 15)} agent tăng cường trong 3 ngày` : '1 Tech Lead + 0.5 Ops',
      timeline: openCount >= 50 ? '3–5 ngày' : '1 tuần',
      kpi: openCount >= 50 ? 'Backlog < 20 tickets trong 72h' : 'Thời gian gán ticket tự động < 30 giây',
    },
    {
      step: 2,
      title: 'Xây dựng hệ thống cảnh báo SLA proactive',
      description: 'Triển khai cảnh báo tự động cho agent khi ticket còn 2h/4h trước khi vi phạm SLA, kèm gợi ý hành động.',
      owner: 'Tech Lead + Support Manager',
      estimatedCost: '5–15 triệu VND (development)',
      manpower: '1 Developer + 0.5 BA',
      timeline: '2–3 tuần',
      kpi: 'SLA compliance tăng lên ≥98%; zero SLA breach do agent không biết',
    },
    {
      step: 3,
      title: 'Triển khai self-service portal',
      description: 'Xây dựng cổng tự phục vụ với FAQ, video hướng dẫn, và chatbot để giảm 20% ticket phát sinh từ vấn đề phổ biến.',
      owner: 'Product Manager',
      estimatedCost: '20–40 triệu VND (xây dựng portal + nội dung)',
      manpower: '1 PM + 1 Developer + 1 Content Manager',
      timeline: '4–6 tuần',
      kpi: 'Ticket từ top 10 issue giảm ≥20%; self-service adoption ≥35%',
    },
  ];

  const dataHash = computeDataHash('Tickets', dateRange, { totalTickets, resolutionRate: Math.round(resolutionRate), openCount });

  return {
    id: uid(),
    title: `Phân tích Tickets — ${DATE_RANGE_LABELS[dateRange]}`,
    tab: 'Tickets',
    dateRange,
    dateRangeLabel: DATE_RANGE_LABELS[dateRange],
    createdAt: new Date().toISOString(),
    summary: `Trong kỳ ${DATE_RANGE_LABELS[dateRange]}, hệ thống ghi nhận ${totalTickets.toLocaleString()} ticket mới với tỷ lệ giải quyết ${resolutionRate.toFixed(1)}%. Hiện còn ${openCount} ticket đang mở chờ xử lý. Tỷ lệ tuân thủ SLA đạt 96.8%, thời gian xử lý trung bình 4.2 giờ — ${resolutionRate >= 85 ? 'hiệu suất đội ngũ đang ở mức tốt' : 'cần tăng cường nguồn lực xử lý'}.`,
    insights,
    recommendations,
    kpis,
    campaignSuggestions,
    actionPlans,
    macroContext: getMacroContext('Tickets', score),
    microContext: getMicroContext('Tickets', score),
    competitorInsights: getCompetitorInsights('Tickets', score, { sla: 96.8, avgResolveTime: 4.2, resolutionRate }),
    overallScore: score,
    scoreLabel: scoreLabel(score),
    dataHash,
  };
}

// ─────────────────────────────────────────────
// Agents Analysis
// ─────────────────────────────────────────────
interface AgentsInput {
  agentData: { name: string; conversations: number; resolved: number; avgResponse: string; csat: string }[];
  dateRange: string;
}

export function generateAgentsAnalysis(input: AgentsInput): AIAnalysis {
  const { agentData, dateRange } = input;
  const avgCsat = agentData.reduce((s, a) => s + parseFloat(a.csat), 0) / agentData.length;
  const avgResponse = agentData.reduce((s, a) => s + parseFloat(a.avgResponse), 0) / agentData.length;
  const topAgent = [...agentData].sort((a, b) => parseFloat(b.csat) - parseFloat(a.csat))[0];
  const needsHelp = agentData.filter(a => parseFloat(a.csat) < 4.0);
  const totalConv = agentData.reduce((s, a) => s + a.conversations, 0);
  const totalResolved = agentData.reduce((s, a) => s + a.resolved, 0);
  const resolutionRate = totalConv > 0 ? (totalResolved / totalConv) * 100 : 0;

  const score = Math.round(
    (avgCsat / 5 * 100 * 0.4) +
    (resolutionRate * 0.35) +
    (avgResponse < 3 ? 85 : avgResponse < 5 ? 70 : 55) * 0.25
  );

  const insights: AIInsight[] = [
    {
      category: 'Hiệu suất tổng thể',
      description: `Team ${agentData.length} agent xử lý ${totalConv.toLocaleString()} hội thoại, giải quyết ${resolutionRate.toFixed(1)}%. CSAT trung bình ${avgCsat.toFixed(2)}/5.`,
      severity: resolutionRate >= 85 ? 'positive' : 'neutral',
    },
    {
      category: 'Agent nổi bật',
      description: `${topAgent?.name} là agent xuất sắc nhất với CSAT ${topAgent?.csat}/5 và ${topAgent?.conversations} hội thoại. Nên chia sẻ phương pháp làm việc của agent này với cả team.`,
      severity: 'positive',
    },
    {
      category: 'Agent cần hỗ trợ',
      description: needsHelp.length > 0
        ? `${needsHelp.length} agent (${needsHelp.map(a => a.name).join(', ')}) có CSAT dưới 4.0 — cần được coaching và hỗ trợ thêm.`
        : `Tất cả agent đều đạt CSAT trên 4.0 — team đang hoạt động đồng đều.`,
      severity: needsHelp.length > 0 ? 'warning' : 'positive',
    },
    {
      category: 'Phân bổ công việc',
      description: `Trung bình ${Math.round(totalConv / agentData.length)} hội thoại/agent. ${agentData.some(a => a.conversations > totalConv / agentData.length * 1.5) ? 'Có sự mất cân bằng tải — cần phân bổ lại.' : 'Phân bổ công việc tương đối đồng đều.'}`,
      severity: agentData.some(a => a.conversations > totalConv / agentData.length * 1.5) ? 'warning' : 'neutral',
    },
  ];

  const kpis: AIKpi[] = [
    { label: 'Tổng agent', value: agentData.length, trend: '', status: 'good' },
    { label: 'CSAT TB', value: `${avgCsat.toFixed(2)}/5`, trend: '+0.3', status: avgCsat >= 4.5 ? 'good' : avgCsat >= 4 ? 'warning' : 'bad' },
    { label: 'Thời gian PH TB', value: `${avgResponse.toFixed(1)}m`, trend: '-10%', status: avgResponse < 3 ? 'good' : 'warning' },
    { label: 'Tỷ lệ giải quyết', value: `${resolutionRate.toFixed(1)}%`, trend: '+2%', status: resolutionRate >= 85 ? 'good' : 'warning' },
    { label: 'Agent top CSAT', value: topAgent?.csat ?? 'N/A', trend: '', status: 'good' },
    { label: 'Agent cần support', value: needsHelp.length, trend: '', status: (needsHelp.length === 0 ? 'good' : 'warning') as 'good' | 'warning' | 'bad' },
  ];

  const recommendations = [
    `Tổ chức buổi chia sẻ kiến thức với ${topAgent?.name} làm host — đặc biệt về kỹ năng xử lý hội thoại khó.`,
    needsHelp.length > 0 ? `Lên kế hoạch coaching cá nhân cho ${needsHelp.map(a => a.name).join(', ')} trong tháng tới với mục tiêu nâng CSAT lên 4.2+.` : 'Duy trì chương trình đào tạo và incentive để giữ chất lượng team.',
    avgResponse >= 3 ? `Hướng dẫn agent sử dụng canned responses và AI suggestions để giảm thời gian phản hồi xuống dưới 3 phút.` : 'Tiếp tục duy trì tốc độ phản hồi nhanh bằng các công cụ hỗ trợ hiện có.',
    'Xem xét tăng cường nhân lực cho những giờ cao điểm dựa trên phân tích phân bổ hội thoại theo giờ.',
  ];

  const campaignSuggestions: AICampaignSuggestion[] = [
    {
      name: 'Chiến dịch VIP customer care cá nhân hóa',
      objective: `Phân công agent có CSAT cao nhất (${topAgent?.name ?? 'top agent'}) phụ trách nhóm khách hàng VIP để tối đa hóa trải nghiệm và giá trị khách hàng`,
      channel: 'Phone + Zalo',
      target: 'Khách hàng VIP & Loyalty hạng cao nhất',
      priority: 'high',
      expectedImpact: [
        { metric: 'Giữ chân KH VIP', change: '+15%', direction: 'up', isPositive: true },
        { metric: 'Doanh thu từ KH VIP', change: '+20%', direction: 'up', isPositive: true },
        { metric: 'CSAT nhóm VIP', change: '+0.4 điểm', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '10–20 triệu VND/tháng (time agent + ưu đãi VIP)',
      manpower: `${topAgent?.name ?? 'Agent CSAT cao nhất'} + 1–2 agent senior backup`,
      timeline: 'Thiết lập trong 1 tuần; vận hành ongoing',
      detailedSteps: [
        `Tuần 1: Lọc danh sách KH VIP; phân công ${topAgent?.name ?? 'top agent'} làm dedicated care agent`,
        'Tuần 2: Lên kế hoạch tiếp cận định kỳ 15 ngày/lần; thiết kế checklist chăm sóc VIP',
        'Tuần 3–4: Bắt đầu gọi/chat theo lịch; ghi chú nhu cầu và opportunity upsell',
        'Hàng tháng: Review kết quả, điều chỉnh danh sách VIP theo tier LTV',
        'KPI đích: VIP churn rate < 3%/tháng; NPS nhóm VIP ≥70 điểm',
      ],
    },
    {
      name: 'Chiến dịch chăm sóc định kỳ theo agent phụ trách',
      objective: 'Mỗi agent chủ động liên hệ định kỳ 15 ngày/lần với khách hàng trong portfolio của mình — tăng gắn kết và cơ hội upsell',
      channel: 'Phone + Chat',
      target: 'Toàn bộ khách hàng Active được phân công cho agent',
      priority: 'high',
      expectedImpact: [
        { metric: 'Giá trị vòng đời KH (CLV)', change: '+18%', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ upsell', change: '+12%', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ rời bỏ', change: '-10%', direction: 'down', isPositive: true },
      ],
      estimatedBudget: 'Chi phí nhân sự hiện có + ~5 triệu/tháng tool CRM tracking',
      manpower: `${agentData.length} agent, mỗi người quản lý portfolio ~${Math.round(50 / agentData.length * 10)} KH`,
      timeline: '1 tuần setup CRM workflow; ongoing hàng tháng',
      detailedSteps: [
        `Tuần 1: Phân chia portfolio KH cho ${agentData.length} agent; setup reminder trong CRM`,
        'Tuần 2: Đào tạo script tiếp cận định kỳ + các câu hỏi khám phá nhu cầu',
        'Tháng 1–2: Agent bắt đầu lịch gọi/chat; ghi chú tất cả tương tác vào CRM',
        'Tháng 3: Đánh giá tỷ lệ upsell và churn từ nhóm được chăm sóc định kỳ vs không',
        'KPI đích: Upsell rate ≥8%; churn từ portfolio quản lý < 5%/tháng',
      ],
    },
    {
      name: needsHelp.length > 0 ? 'Chương trình coaching thực chiến' : 'Chiến dịch upsell qua agent chất lượng cao',
      objective: needsHelp.length > 0
        ? `Nâng CSAT của ${needsHelp.map(a => a.name).join(', ')} lên 4.2+ thông qua coaching 1:1 và thực hành với KH thực`
        : `Giao cho agent có CSAT ≥ ${topAgent?.csat}/5 dẫn dắt cuộc gọi upsell/cross-sell cho KH tiềm năng`,
      channel: 'Internal + Phone + Chat',
      target: needsHelp.length > 0 ? `${needsHelp.map(a => a.name).join(', ')} + KH New & Potential` : `KH Active có lịch sử mua hàng trong 60 ngày`,
      priority: 'medium',
      expectedImpact: [
        { metric: needsHelp.length > 0 ? 'CSAT agent cần hỗ trợ' : 'Tỷ lệ upsell', change: needsHelp.length > 0 ? '+0.3–0.5 điểm' : '+15%', direction: 'up', isPositive: true },
        { metric: 'Doanh thu tăng thêm', change: '+12%', direction: 'up', isPositive: true },
        { metric: 'Hài lòng khách hàng', change: '+0.2 điểm CSAT', direction: 'up', isPositive: true },
      ],
      estimatedBudget: needsHelp.length > 0 ? '5–10 triệu VND (coaching + tài liệu)' : '5–8 triệu/tháng (incentive upsell cho agent)',
      manpower: needsHelp.length > 0 ? `${topAgent?.name ?? 'Senior agent'} làm coach + ${needsHelp.length} agent cần hỗ trợ` : `${Math.min(agentData.length, 3)} agent có CSAT cao nhất`,
      timeline: needsHelp.length > 0 ? '4–6 tuần coaching, đánh giá sau 8 tuần' : '4 tuần pilot, nhân rộng sau',
      detailedSteps: needsHelp.length > 0 ? [
        `Tuần 1: Phân tích điểm yếu cụ thể của từng agent (xem lại lịch sử hội thoại)`,
        `Tuần 2–3: Coaching 1:1 mỗi tuần 2 buổi; thực hành với role-play tình huống thực tế`,
        `Tuần 4–5: Shadow senior agent 1 ngày; cùng xử lý hội thoại phức tạp`,
        `Tuần 6: Đánh giá CSAT sau coaching; điều chỉnh nếu chưa đạt mục tiêu`,
        `KPI đích: CSAT các agent từ ${needsHelp.map(a => a.csat).join(', ')} → ≥4.2 sau 8 tuần`,
      ] : [
        'Tuần 1: Xác định KH active có potential upsell từ CRM data (purchase history + CLV)',
        `Tuần 2: Giao danh sách cho agent CSAT cao; training script upsell phù hợp từng segment`,
        'Tuần 3–6: Thực hiện cuộc gọi upsell; track conversion trong CRM',
        'Cuối chương trình: Tính ROI và incentive cho agent có conversion rate cao nhất',
        'KPI đích: Upsell conversion ≥12%; average deal size tăng 20%',
      ],
    },
    {
      name: 'Chiến dịch đo lường NPS theo agent',
      objective: 'Gửi khảo sát NPS tự động trong 1h sau khi kết thúc hội thoại với agent, để đo lường và cải thiện từng cá nhân',
      channel: 'SMS + Email',
      target: 'Tất cả khách hàng vừa kết thúc hội thoại với agent',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Dữ liệu chất lượng từng agent', change: '+50%', direction: 'up', isPositive: true },
        { metric: 'NPS toàn team', change: '+8–10 điểm', direction: 'up', isPositive: true },
        { metric: 'Tốc độ cải thiện agent', change: '+25%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '3–6 triệu VND/tháng (SMS cost + tool)',
      manpower: 'Setup 1 lần; 0.5 Data Analyst phân tích hàng tuần',
      timeline: '1 tuần cấu hình; dữ liệu bắt đầu tích lũy ngay',
      detailedSteps: [
        'Ngày 1–2: Cấu hình trigger gửi NPS survey tự động 1h sau hội thoại; link đến agent ID',
        'Ngày 3: Test flow; kiểm tra tag agent-level data trong dashboard',
        'Tuần 2+: Thu thập dữ liệu; tạo bảng xếp hạng NPS/agent cập nhật hàng tuần',
        'Hàng tháng: Share ranking với team; top agent nhận recognition; bottom 2 vào coaching',
        'KPI đích: Survey completion ≥30%; NPS trung bình team ≥40 điểm sau 3 tháng',
      ],
    },
  ];

  const actionPlans: AIActionPlan[] = [
    {
      step: 1,
      title: `Chia sẻ best practices từ ${topAgent?.name ?? 'top agent'}`,
      description: `Tổ chức buổi knowledge sharing với ${topAgent?.name ?? 'agent CSAT cao nhất'} làm speaker, focus vào kỹ năng xử lý hội thoại khó và xây dựng rapport với khách hàng.`,
      owner: 'Team Lead / Training Manager',
      estimatedCost: '2–5 triệu VND (thời gian + tài liệu)',
      manpower: `${topAgent?.name ?? 'Top agent'} + HR/Training`,
      timeline: '1 buổi/tháng trong 3 tháng',
      kpi: `CSAT trung bình team tăng 0.2 điểm sau 3 tháng`,
    },
    {
      step: 2,
      title: needsHelp.length > 0 ? `Coaching cá nhân cho ${needsHelp.length} agent` : 'Triển khai AI Co-pilot cho agent',
      description: needsHelp.length > 0
        ? `Lên kế hoạch coaching 1:1 cho ${needsHelp.map(a => a.name).join(', ')} với mục tiêu CSAT ≥4.2 sau 8 tuần.`
        : 'Trang bị AI Co-pilot gợi ý phản hồi real-time, giúp agent trả lời nhanh và chính xác hơn.',
      owner: needsHelp.length > 0 ? 'Team Lead' : 'Product/Tech',
      estimatedCost: needsHelp.length > 0 ? '5–10 triệu VND' : '40–80 triệu VND',
      manpower: needsHelp.length > 0 ? `1 senior coach + ${needsHelp.length} agent` : '1 PM + 1 Dev',
      timeline: needsHelp.length > 0 ? '8 tuần' : '4 tuần triển khai',
      kpi: needsHelp.length > 0 ? `CSAT agents cần hỗ trợ ≥4.2` : 'Thời gian xử lý/hội thoại giảm 25%',
    },
    {
      step: 3,
      title: 'Tối ưu phân bổ tải theo giờ cao điểm',
      description: `Phân tích dữ liệu ${agentData.length} agent để xác định peak hours và phân bổ lịch trực phù hợp.`,
      owner: 'Operations Manager',
      estimatedCost: 'Không phát sinh (dùng tài nguyên hiện có)',
      manpower: '1 Ops Manager + 1 Data Analyst',
      timeline: '2 tuần phân tích, điều chỉnh lịch ngay',
      kpi: 'Queue time peak hours < 3 phút; không có agent idle >20%',
    },
  ];

  const dataHash = computeDataHash('Agents', dateRange, { agentCount: agentData.length, avgCsat: Math.round(avgCsat * 10), resolutionRate: Math.round(resolutionRate), needsHelpCount: needsHelp.length });

  return {
    id: uid(),
    title: `Phân tích Hiệu suất Agent — ${DATE_RANGE_LABELS[dateRange]}`,
    tab: 'Agents',
    dateRange,
    dateRangeLabel: DATE_RANGE_LABELS[dateRange],
    createdAt: new Date().toISOString(),
    summary: `Trong ${DATE_RANGE_LABELS[dateRange]}, team ${agentData.length} agent xử lý tổng cộng ${totalConv.toLocaleString()} hội thoại với tỷ lệ giải quyết ${resolutionRate.toFixed(1)}%. CSAT trung bình toàn team đạt ${avgCsat.toFixed(2)}/5. Agent xuất sắc nhất là ${topAgent?.name} với CSAT ${topAgent?.csat}/5. ${needsHelp.length > 0 ? `${needsHelp.length} agent cần được hỗ trợ thêm để nâng cao chất lượng dịch vụ.` : 'Toàn bộ agent đều đạt mức CSAT tốt.'}`,
    insights,
    recommendations,
    kpis,
    campaignSuggestions,
    actionPlans,
    macroContext: getMacroContext('Agents', score),
    microContext: getMicroContext('Agents', score),
    competitorInsights: getCompetitorInsights('Agents', score, { avgCsat, avgResponse }),
    overallScore: score,
    scoreLabel: scoreLabel(score),
    dataHash,
  };
}

// ─────────────────────────────────────────────
// CSAT Analysis
// ─────────────────────────────────────────────
interface CSATInput {
  csatData: { date: string; score: string; responses: number }[];
  dateRange: string;
}

export function generateCSATAnalysis(input: CSATInput): AIAnalysis {
  const { csatData, dateRange } = input;
  const avgScore = csatData.reduce((s, d) => s + parseFloat(d.score), 0) / csatData.length;
  const totalResponses = csatData.reduce((s, d) => s + d.responses, 0);
  const lowDays = csatData.filter(d => parseFloat(d.score) < 4.0);
  const highDays = csatData.filter(d => parseFloat(d.score) >= 4.5);
  const trend = csatData.length >= 2
    ? parseFloat(csatData[csatData.length - 1].score) - parseFloat(csatData[0].score)
    : 0;

  const score = Math.round((avgScore / 5) * 100);

  const insights: AIInsight[] = [
    {
      category: 'Điểm hài lòng tổng thể',
      description: `CSAT trung bình đạt ${avgScore.toFixed(2)}/5 trên ${totalResponses} phản hồi. ${avgScore >= 4.5 ? 'Mức độ hài lòng xuất sắc.' : avgScore >= 4.0 ? 'Tốt, phản ánh chất lượng dịch vụ ổn định.' : 'Cần cải thiện trải nghiệm khách hàng.'}`,
      severity: avgScore >= 4.5 ? 'positive' : avgScore >= 4.0 ? 'neutral' : 'warning',
    },
    {
      category: 'Xu hướng CSAT',
      description: `Điểm CSAT ${trend > 0 ? `tăng ${trend.toFixed(2)} điểm` : trend < 0 ? `giảm ${Math.abs(trend).toFixed(2)} điểm` : 'ổn định'} từ đầu đến cuối kỳ. ${trend >= 0 ? 'Xu hướng tích cực.' : 'Cần theo dõi và có hành động kịp thời.'}`,
      severity: trend >= 0.1 ? 'positive' : trend >= -0.1 ? 'neutral' : 'warning',
    },
    {
      category: 'Ngày điểm thấp',
      description: lowDays.length > 0
        ? `${lowDays.length} ngày có CSAT dưới 4.0 (${lowDays.map(d => d.date).join(', ')}). Cần điều tra nguyên nhân cụ thể.`
        : 'Không có ngày nào có điểm CSAT dưới 4.0 — kết quả nhất quán.',
      severity: lowDays.length > 2 ? 'warning' : lowDays.length > 0 ? 'neutral' : 'positive',
    },
    {
      category: 'Tỷ lệ phản hồi',
      description: `Nhận được ${totalResponses} phản hồi khảo sát trong kỳ. ${totalResponses > 300 ? 'Đủ dữ liệu để đưa ra kết luận tin cậy.' : 'Cần tăng tỷ lệ phản hồi để có dữ liệu đáng tin cậy hơn.'}`,
      severity: totalResponses > 300 ? 'positive' : 'neutral',
    },
  ];

  const kpis: AIKpi[] = [
    { label: 'CSAT TB', value: `${avgScore.toFixed(2)}/5`, trend: trend >= 0 ? `+${trend.toFixed(2)}` : trend.toFixed(2), status: avgScore >= 4.5 ? 'good' : avgScore >= 4 ? 'warning' : 'bad' },
    { label: 'Tổng phản hồi', value: totalResponses, trend: '+8%', status: 'good' },
    { label: 'Ngày điểm cao', value: highDays.length, trend: '', status: (highDays.length > 0 ? 'good' : 'warning') as 'good' | 'warning' | 'bad' },
    { label: 'Ngày điểm thấp', value: lowDays.length, trend: '', status: lowDays.length === 0 ? 'good' : 'warning' },
    { label: 'Điểm cao nhất', value: Math.max(...csatData.map(d => parseFloat(d.score))).toFixed(2), trend: '', status: 'good' },
    { label: 'Điểm thấp nhất', value: Math.min(...csatData.map(d => parseFloat(d.score))).toFixed(2), trend: '', status: 'warning' },
  ];

  const recommendations = [
    avgScore < 4.5 ? 'Thực hiện follow-up call/email với khách hàng có điểm thấp để hiểu nguyên nhân không hài lòng.' : 'Gửi lời cảm ơn và ưu đãi đặc biệt cho khách hàng đã đánh giá 5 sao.',
    lowDays.length > 0 ? `Điều tra nguyên nhân CSAT thấp vào các ngày ${lowDays.map(d => d.date).join(', ')} — kiểm tra sự kiện, lượng ticket, và agent trực.` : 'Duy trì các yếu tố đang tạo nên sự hài lòng nhất quán từ khách hàng.',
    totalResponses < 300 ? 'Thêm lời nhắc đánh giá sau cuộc hội thoại và ưu đãi nhỏ để khuyến khích khách hàng phản hồi khảo sát.' : 'Phân tích nội dung phản hồi định tính để tìm ra các điểm cải thiện cụ thể.',
    trend < 0 ? 'Họp team khẩn cấp để xác định nguyên nhân xu hướng CSAT đang giảm và có kế hoạch hành động ngay.' : 'Chia sẻ kết quả CSAT tích cực với team để động viên và duy trì tinh thần.',
  ];

  const campaignSuggestions: AICampaignSuggestion[] = [
    {
      name: 'Chiến dịch loyalty reward cho khách hàng 5 sao',
      objective: 'Gửi voucher, điểm thưởng và nội dung exclusive cho khách hàng đã đánh giá 5 sao để tăng retention và khuyến khích trở thành brand ambassador',
      channel: 'Zalo OA + Email',
      target: `Khách hàng đánh giá CSAT 5 sao trong ${DATE_RANGE_LABELS[dateRange]}`,
      priority: 'high',
      expectedImpact: [
        { metric: 'Tỷ lệ giữ chân KH', change: '+18%', direction: 'up', isPositive: true },
        { metric: 'KH trở thành brand ambassador', change: '+25%', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ referral hữu cơ', change: '+15%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '8–15 triệu VND/tháng (voucher exclusive 50–100k + nội dung)',
      manpower: '1 Marketing + 0.5 Content; chạy tự động qua CRM',
      timeline: '3 ngày setup automation; gửi trong vòng 24h sau đánh giá 5 sao',
      detailedSteps: [
        'Ngày 1: Cấu hình trigger: CSAT 5 sao → 24h → gửi voucher exclusive + lời cảm ơn cá nhân hóa',
        'Ngày 2–3: Thiết kế nội dung exclusive (tips sử dụng nâng cao, early access tính năng mới)',
        'Tuần 2–4: Invite nhóm 5 sao vào VIP community hoặc beta tester program',
        'Tháng 2: Khảo sát ý kiến nhóm này về sản phẩm mới; chia sẻ testimonial (có xin phép)',
        'KPI đích: Retention rate nhóm 5 sao ≥92%; referral từ group này ≥8 KH mới/tháng',
      ],
    },
    {
      name: lowDays.length > 2 ? 'Chiến dịch win-back khẩn cấp' : 'Chiến dịch nâng cấp trải nghiệm',
      objective: lowDays.length > 2
        ? `Tiếp cận khách hàng tương tác vào ngày CSAT thấp (${lowDays.map(d => d.date).join(', ')}) với ưu đãi đặc biệt và cam kết cải thiện dịch vụ`
        : 'Gửi nội dung hướng dẫn sử dụng nâng cao và tips độc quyền để tăng giá trị cảm nhận từ khách hàng',
      channel: 'Email + Phone',
      target: lowDays.length > 0 ? 'Khách hàng tương tác trong ngày CSAT < 4.0' : 'Khách hàng CSAT 3–4 sao',
      priority: lowDays.length > 2 ? 'high' : 'medium',
      expectedImpact: [
        { metric: 'Điểm CSAT', change: '+0.3–0.5 điểm', direction: 'up', isPositive: true },
        { metric: 'KH phục hồi hài lòng', change: '+20%', direction: 'up', isPositive: true },
        { metric: 'Doanh thu phục hồi', change: '+15%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: lowDays.length > 2 ? '10–20 triệu VND (ưu đãi win-back + agent call)' : '5–10 triệu VND (content + voucher)',
      manpower: lowDays.length > 2 ? '1 senior agent phụ trách recovery calls + automation' : '1 Content + automation',
      timeline: lowDays.length > 2 ? 'Bắt đầu trong 48h; hoàn thành trong 2 tuần' : '1 tuần chuẩn bị, 4 tuần phân phối',
      detailedSteps: lowDays.length > 2 ? [
        `Trong 24h: Lọc danh sách KH tương tác ngày ${lowDays.map(d => d.date).join(', ')}; ưu tiên theo CLV`,
        'Trong 48h: Gửi email xin lỗi cá nhân hóa + voucher bù đắp 10–15% giá trị đơn hàng',
        'Ngày 3–7: Agent gọi điện cho top 20% KH high-value chưa dùng voucher',
        'Ngày 8–14: Follow-up email cuối cho nhóm chưa phản hồi; offer last-chance deal',
        'KPI đích: Win-back rate ≥30%; CSAT trung bình recovery group ≥4.0',
      ] : [
        'Tuần 1: Thiết kế series nội dung "Dùng tối đa sản phẩm của bạn": tips, tính năng ẩn',
        'Tuần 2: Gửi email 3 bước cách nhau 3 ngày; cá nhân hóa theo sản phẩm đang dùng',
        'Tuần 3: Mời nhóm này vào webinar/live hướng dẫn nâng cao (tạo FOMO)',
        'Tuần 4: Đánh giá lại CSAT nhóm sau chuỗi nội dung',
        'KPI đích: CSAT nhóm tăng ≥0.3 điểm; engagement content ≥25%',
      ],
    },
    {
      name: 'Chiến dịch tăng tỷ lệ phản hồi khảo sát',
      objective: totalResponses < 300
        ? 'Gamification khảo sát: tặng điểm thưởng khi hoàn thành CSAT survey, mục tiêu tăng tỷ lệ phản hồi lên 40%+'
        : 'Chuyển khảo sát sang dạng emoji rating tương tác nhanh trên Zalo để tăng completion rate',
      channel: 'SMS + Zalo OA',
      target: 'Khách hàng chưa phản hồi khảo sát trong 7 ngày qua',
      priority: totalResponses < 300 ? 'high' : 'medium',
      expectedImpact: [
        { metric: 'Tỷ lệ hoàn thành khảo sát', change: '+30–40%', direction: 'up', isPositive: true },
        { metric: 'Độ tin cậy dữ liệu', change: '+40%', direction: 'up', isPositive: true },
        { metric: 'Chất lượng insight', change: '+35%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: '3–8 triệu VND/tháng (điểm thưởng + tool)',
      manpower: '0.5 Dev (survey tool config); không cần vận hành thường xuyên',
      timeline: '1 tuần thiết kế lại survey; deploy ngay',
      detailedSteps: [
        'Ngày 1–2: Rút ngắn khảo sát còn 2–3 câu; thiết kế dạng emoji + star rating thân thiện',
        'Ngày 3: Cấu hình tặng 20–50 điểm loyalty khi hoàn thành (gamification)',
        'Ngày 4–5: A/B test 2 phiên bản: gửi ngay sau hội thoại vs gửi sau 2h',
        'Tuần 2+: Dùng phiên bản hiệu quả hơn; gửi reminder 1 lần nếu chưa hoàn thành',
        'KPI đích: Completion rate ≥35%; sample size đủ tin cậy (≥200 phản hồi/tháng)',
      ],
    },
    {
      name: trend < 0 ? 'Chiến dịch service recovery khẩn cấp' : 'Chiến dịch testimonial & social proof',
      objective: trend < 0
        ? 'Liên hệ toàn bộ khách hàng trong 7 ngày qua để thu thập phản hồi và xử lý ngay các vấn đề tồn đọng, đảo ngược xu hướng giảm'
        : 'Thu thập testimonial từ nhóm CSAT ≥4.5 và khuếch đại trên social media để tăng brand trust và khách hàng mới',
      channel: trend < 0 ? 'Phone + Email + Zalo' : 'Facebook + Website + Zalo',
      target: trend < 0 ? 'Toàn bộ KH tương tác trong 7 ngày qua' : 'KH CSAT ≥4.5 đồng ý chia sẻ',
      priority: trend < 0 ? 'high' : 'medium',
      expectedImpact: [
        { metric: trend < 0 ? 'Đảo chiều CSAT' : 'KH mới từ social proof', change: trend < 0 ? `+${(Math.abs(trend) + 0.2).toFixed(1)} điểm` : '+20%', direction: 'up', isPositive: true },
        { metric: trend < 0 ? 'Tỷ lệ rời bỏ' : 'Conversion rate landing', change: trend < 0 ? '-20%' : '+12%', direction: trend < 0 ? 'down' : 'up', isPositive: true },
        { metric: 'Mức tin tưởng thương hiệu', change: '+25%', direction: 'up', isPositive: true },
      ],
      estimatedBudget: trend < 0 ? '15–25 triệu VND (agent time + voucher recovery)' : '5–10 triệu VND (content production + boost)',
      manpower: trend < 0 ? '2–3 senior agent + 1 manager điều phối' : '1 Content + 1 Social Media Manager',
      timeline: trend < 0 ? 'Khởi động trong 24h; 2 tuần hoàn thành' : '2 tuần thu thập, 4 tuần phân phối',
      detailedSteps: trend < 0 ? [
        'Trong 24h: Họp emergency team; xác định top 3 nguyên nhân CSAT giảm',
        'Ngày 2–3: Gửi email/Zalo xin lỗi + voucher bù đắp cho toàn bộ KH 7 ngày qua',
        'Ngày 4–7: Agent gọi điện cho nhóm KH high-value (top 30% CLV)',
        'Tuần 2: Implement fix cho nguyên nhân gốc rễ; thông báo cải tiến đến KH',
        'KPI đích: CSAT đảo chiều dương trong 2 tuần; churn từ nhóm này < 5%',
      ] : [
        'Tuần 1: Identify 20–30 KH CSAT ≥4.5; outreach xin phép chia sẻ câu chuyện',
        'Tuần 2: Phỏng vấn ngắn (5 phút); sản xuất dạng text quote + video ngắn 30–60s',
        'Tuần 3–6: Đăng testimonial theo lịch (3 content/tuần) trên FB, website, Zalo OA',
        'KPI đích: Testimonial content đạt engagement ≥5%; landing page conversion +12%',
      ],
    },
  ];

  const actionPlans: AIActionPlan[] = [
    {
      step: 1,
      title: trend < 0 ? 'Điều tra và xử lý nguyên nhân CSAT giảm' : 'Xây dựng chương trình brand ambassador',
      description: trend < 0
        ? `CSAT đang giảm ${Math.abs(trend).toFixed(2)} điểm — cần xác định nguyên nhân gốc rễ ngay trong tuần này.`
        : `Tận dụng CSAT ${avgScore.toFixed(2)}/5 để xây dựng đội ngũ brand ambassador từ KH hài lòng nhất.`,
      owner: trend < 0 ? 'Customer Experience Manager' : 'Marketing Manager',
      estimatedCost: trend < 0 ? '5–10 triệu VND (điều tra + fix)' : '10–20 triệu VND/năm (chương trình)',
      manpower: trend < 0 ? '1 CX Manager + 1 Data Analyst + team lead' : '1 Marketing + 1 Community Manager',
      timeline: trend < 0 ? '1 tuần điều tra, 2 tuần fix' : '4 tuần xây dựng, ongoing',
      kpi: trend < 0 ? 'CSAT ngừng giảm trong 2 tuần; phục hồi về baseline trong 4 tuần' : '50+ brand ambassador active; NPS từ nhóm này ≥70',
    },
    {
      step: 2,
      title: lowDays.length > 0 ? 'Phân tích pattern ngày CSAT thấp' : 'Tăng tỷ lệ phản hồi khảo sát',
      description: lowDays.length > 0
        ? `Phân tích sâu ${lowDays.length} ngày có CSAT < 4.0 để tìm pattern: agent trực, volume, loại vấn đề.`
        : `Tỷ lệ phản hồi ${(totalResponses / parseInt(dateRange || '7')).toFixed(0)}/ngày cần được nâng lên để có đủ dữ liệu tin cậy.`,
      owner: 'Data Analyst + QA Manager',
      estimatedCost: '3–5 triệu VND (analysis + tool)',
      manpower: '1 Data Analyst + 1 QA',
      timeline: '1 tuần phân tích',
      kpi: lowDays.length > 0 ? 'Xác định ≥3 pattern cụ thể; có action plan cho mỗi pattern' : 'Survey completion rate ≥35%',
    },
    {
      step: 3,
      title: 'Triển khai vòng phản hồi closed-loop',
      description: 'Với mỗi KH cho điểm ≤3, agent có nhiệm vụ liên hệ trong 24h để giải quyết và ghi nhận root cause.',
      owner: 'Support Manager',
      estimatedCost: '5–8 triệu VND/tháng (agent time + tool tracking)',
      manpower: '1–2 senior agent + team lead review',
      timeline: '1 tuần thiết lập quy trình, ongoing',
      kpi: 'Closed-loop rate ≥80% (liên hệ lại KH ≤3 sao trong 24h); churn từ nhóm này < 10%',
    },
  ];

  const dataHash = computeDataHash('CSAT', dateRange, { avgScore: Math.round(avgScore * 10), totalResponses, lowDaysCount: lowDays.length, trendSign: trend >= 0 ? 1 : -1 });

  return {
    id: uid(),
    title: `Phân tích CSAT — ${DATE_RANGE_LABELS[dateRange]}`,
    tab: 'CSAT',
    dateRange,
    dateRangeLabel: DATE_RANGE_LABELS[dateRange],
    createdAt: new Date().toISOString(),
    summary: `Trong kỳ ${DATE_RANGE_LABELS[dateRange]}, điểm CSAT trung bình đạt ${avgScore.toFixed(2)}/5 từ ${totalResponses} phản hồi khách hàng. Xu hướng điểm ${trend >= 0 ? `tăng nhẹ +${trend.toFixed(2)} điểm` : `giảm ${Math.abs(trend).toFixed(2)} điểm`} so với đầu kỳ. ${highDays.length} ngày đạt điểm xuất sắc (≥4.5)${lowDays.length > 0 ? ` và ${lowDays.length} ngày có điểm cần chú ý (<4.0)` : ', không có ngày nào dưới 4.0'}.`,
    insights,
    recommendations,
    kpis,
    campaignSuggestions,
    actionPlans,
    macroContext: getMacroContext('CSAT', score),
    microContext: getMicroContext('CSAT', score),
    competitorInsights: getCompetitorInsights('CSAT', score, { avgScore, responseRate: Math.round(totalResponses / parseInt(dateRange || '7')), nps: Math.round((avgScore - 1) / 4 * 100 - 20) }),
    overallScore: score,
    scoreLabel: scoreLabel(score),
    dataHash,
  };
}

// ─────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────
export const DATE_RANGE_LABELS: Record<string, string> = {
  '1': 'Hôm nay',
  '7': '7 ngày qua',
  '30': '30 ngày qua',
  '90': '90 ngày qua',
};

// ─────────────────────────────────────────────
// Dispatcher
// ─────────────────────────────────────────────
export function generateAnalysis(
  tab: AIAnalysisTab,
  data: {
    stats?: Record<string, number>;
    trendData?: { conversations: number; tickets: number; resolved: number }[];
    channelData?: { name: string; value: number }[];
    botAgentTrendData?: { bot: number; agent: number; botResolved: number; agentResolved: number }[];
    botAgentStats?: { totalBot: number; totalAgent: number; botResolutionRate: string; agentResolutionRate: string; botAvgTime: string; agentAvgTime: string; botSatisfaction: string; agentSatisfaction: string };
    agentData?: { name: string; conversations: number; resolved: number; avgResponse: string; csat: string }[];
    csatData?: { date: string; score: string; responses: number }[];
    dateRange: string;
  }
): AIAnalysis {
  switch (tab) {
    case 'Conversations':
      return generateConversationsAnalysis({
        trendData: data.trendData ?? [],
        channelData: data.channelData ?? [],
        botAgentTrendData: data.botAgentTrendData ?? [],
        botAgentStats: data.botAgentStats!,
        dateRange: data.dateRange,
      });
    case 'Tickets':
      return generateTicketsAnalysis({
        trendData: data.trendData ?? [],
        statusData: [
          { name: 'Open', value: data.stats?.openTickets ?? 32 },
          { name: 'In Progress', value: 28 },
          { name: 'Resolved', value: data.stats?.resolvedToday ?? 58 },
          { name: 'Closed', value: 15 },
        ],
        dateRange: data.dateRange,
      });
    case 'Agents':
      return generateAgentsAnalysis({ agentData: data.agentData ?? [], dateRange: data.dateRange });
    case 'CSAT':
      return generateCSATAnalysis({ csatData: data.csatData ?? [], dateRange: data.dateRange });
    case 'Overview':
    default:
      return generateOverviewAnalysis({
        stats: data.stats ?? {},
        trendData: data.trendData ?? [],
        channelData: data.channelData ?? [],
        dateRange: data.dateRange,
      });
  }
}
