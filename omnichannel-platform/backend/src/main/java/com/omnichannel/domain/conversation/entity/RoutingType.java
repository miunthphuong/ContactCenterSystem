package com.omnichannel.domain.conversation.entity;

public enum RoutingType {
    ROUND_ROBIN,   // Phân công vòng tròn
    MOST_IDLE,     // Phân công theo thời gian chờ (agent ít việc nhất)
    DATA_BASED     // Phân công theo dữ liệu lịch sử (Predictive)
}
