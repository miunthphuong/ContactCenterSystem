import { AIAnalysis, AIAnalysisTab, AICampaignSuggestion, AICampaignMetricImpact, AIInsight, AIKpi, AIScoreLabel } from '../types';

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
    },
    {
      name: 'Chiến dịch giới thiệu bạn bè (Referral)',
      objective: 'Tăng tệp khách hàng mới qua chương trình referral với phần thưởng hấp dẫn cho cả người giới thiệu và người được giới thiệu',
      channel: 'Zalo OA + Facebook',
      target: 'Khách hàng Loyal & VIP đang hoạt động',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Khách hàng mới', change: '+15–20%', direction: 'up', isPositive: true },
        { metric: 'Chi phí thu hút KH (CAC)', change: '-28%', direction: 'down', isPositive: true },
        { metric: 'Tỷ lệ chuyển đổi', change: '+18%', direction: 'up', isPositive: true },
      ],
    },
    {
      name: `Chiến dịch nội dung chủ lực trên ${topChannel?.name ?? 'kênh chính'}`,
      objective: `Đẩy mạnh nội dung tư vấn, video demo sản phẩm trên ${topChannel?.name ?? 'kênh chính'} — kênh chiếm tỷ trọng lưu lượng cao nhất`,
      channel: topChannel?.name ?? 'Multi-channel',
      target: 'Khách hàng tiềm năng trong độ tuổi 25–45',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Tương tác kênh', change: '+25%', direction: 'up', isPositive: true },
        { metric: 'Lượng hội thoại inbound', change: '+15%', direction: 'up', isPositive: true },
        { metric: 'Tỷ lệ lead chuyển đổi', change: '+12%', direction: 'up', isPositive: true },
      ],
    },
  ];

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
    overallScore: score,
    scoreLabel: scoreLabel(score),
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
    },
  ];

  const totalTrendResolved = trendData.reduce((s, d) => s + d.resolved, 0);
  const totalTrendConv = trendData.reduce((s, d) => s + d.conversations, 0);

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
    overallScore: score,
    scoreLabel: scoreLabel(score),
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
    },
    {
      name: 'Chiến dịch satisfaction recovery',
      objective: 'Gửi ưu đãi đặc biệt và lời xin lỗi cá nhân hóa cho khách hàng bị ảnh hưởng bởi SLA breach hoặc ticket xử lý chậm',
      channel: 'Phone + Email',
      target: 'Khách hàng có ticket vi phạm SLA trong kỳ',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Tỷ lệ rời bỏ (Churn)', change: '-18%', direction: 'down', isPositive: true },
        { metric: 'Mức độ tin tưởng thương hiệu', change: '+20%', direction: 'up', isPositive: true },
        { metric: 'NPS', change: '+8 điểm', direction: 'up', isPositive: true },
      ],
    },
  ];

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
    overallScore: score,
    scoreLabel: scoreLabel(score),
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
    },
    {
      name: needsHelp.length > 0 ? 'Chiến dịch thực hành qua tình huống thực tế' : 'Chiến dịch upsell qua agent chất lượng cao',
      objective: needsHelp.length > 0
        ? `Cho ${needsHelp.map(a => a.name).join(', ')} phụ trách thêm nhóm khách hàng mới để rèn kỹ năng thực tế dưới sự giám sát`
        : `Giao cho agent có CSAT ≥ ${topAgent?.csat}/5 dẫn dắt các cuộc gọi upsell/cross-sell cho khách hàng tiềm năng`,
      channel: 'Phone + Chat',
      target: needsHelp.length > 0 ? 'Khách hàng New & Potential stage' : 'Khách hàng Active có lịch sử mua hàng 60 ngày qua',
      priority: 'medium',
      expectedImpact: [
        { metric: needsHelp.length > 0 ? 'CSAT agent cần hỗ trợ' : 'Tỷ lệ upsell thành công', change: needsHelp.length > 0 ? '+0.3 điểm' : '+15%', direction: 'up', isPositive: true },
        { metric: 'Doanh thu tăng thêm', change: '+12%', direction: 'up', isPositive: true },
        { metric: 'Hài lòng khách hàng', change: '+0.2 điểm CSAT', direction: 'up', isPositive: true },
      ],
    },
    {
      name: 'Chiến dịch thu thập NPS sau tương tác agent',
      objective: 'Đo lường chính xác chất lượng từng agent bằng NPS tự động gửi trong 1h sau khi kết thúc hội thoại',
      channel: 'SMS + Email',
      target: 'Tất cả khách hàng vừa kết thúc hội thoại với agent',
      priority: 'medium',
      expectedImpact: [
        { metric: 'Dữ liệu chất lượng agent', change: '+50%', direction: 'up', isPositive: true },
        { metric: 'Điểm NPS toàn team', change: '+8–10 điểm', direction: 'up', isPositive: true },
        { metric: 'Tốc độ cải thiện agent', change: '+25%', direction: 'up', isPositive: true },
      ],
    },
  ];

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
    overallScore: score,
    scoreLabel: scoreLabel(score),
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
    },
    {
      name: 'Chiến dịch tăng tỷ lệ phản hồi khảo sát',
      objective: totalResponses < 300
        ? 'Gamification khảo sát: tặng điểm thưởng khi hoàn thành CSAT survey, mục tiêu tăng tỷ lệ phản hồi lên 40%+'
        : 'Chuyển khảo sát sang dạng tương tác nhanh (emoji rating) trên Zalo để tăng engagement',
      channel: 'SMS + Zalo OA',
      target: 'Khách hàng chưa phản hồi khảo sát sau hội thoại',
      priority: totalResponses < 300 ? 'high' : 'medium',
      expectedImpact: [
        { metric: 'Tỷ lệ hoàn thành khảo sát', change: '+30–40%', direction: 'up', isPositive: true },
        { metric: 'Độ tin cậy dữ liệu', change: '+40%', direction: 'up', isPositive: true },
        { metric: 'Chất lượng insight', change: '+35%', direction: 'up', isPositive: true },
      ],
    },
    {
      name: trend < 0 ? 'Chiến dịch service recovery toàn diện' : 'Chiến dịch testimonial & social proof',
      objective: trend < 0
        ? 'Liên hệ toàn bộ khách hàng trong 7 ngày qua để thu thập phản hồi trực tiếp và xử lý ngay các vấn đề tồn đọng'
        : 'Thu thập testimonial từ khách hàng hài lòng và chia sẻ trên các kênh mạng xã hội để thu hút khách hàng mới',
      channel: trend < 0 ? 'Phone + Email' : 'Facebook + Website',
      target: trend < 0 ? 'Toàn bộ khách hàng tương tác trong kỳ' : 'Khách hàng CSAT ≥ 4.5 đồng ý chia sẻ',
      priority: trend < 0 ? 'high' : 'medium',
      expectedImpact: [
        { metric: trend < 0 ? 'CSAT phục hồi' : 'KH mới từ social', change: trend < 0 ? '+0.4 điểm' : '+20%', direction: 'up', isPositive: true },
        { metric: trend < 0 ? 'Tỷ lệ rời bỏ' : 'Tỷ lệ chuyển đổi', change: trend < 0 ? '-20%' : '+12%', direction: trend < 0 ? 'down' : 'up', isPositive: true },
        { metric: 'Mức tin tưởng thương hiệu', change: '+25%', direction: 'up', isPositive: true },
      ],
    },
  ];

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
    overallScore: score,
    scoreLabel: scoreLabel(score),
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
