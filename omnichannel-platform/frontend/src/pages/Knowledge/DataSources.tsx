import { Globe } from 'lucide-react';
import DataSourcesTab from '../../components/channel/DataSourcesTab';

export default function DataSources() {
  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="border-b border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 bg-blue-100 rounded-xl flex items-center justify-center">
            <Globe className="w-6 h-6 text-blue-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Chatbot Data</h1>
        </div>
        <p className="text-sm text-gray-600">
          Quản lý thông tin doanh nghiệp để chatbot trả lời chính xác hơn. Chatbot sẽ tìm kiếm và dùng thông tin từ các nguồn này để trả lời khách hàng (RAG).
        </p>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="p-6">
          <DataSourcesTab />
        </div>
      </div>
    </div>
  );
}
