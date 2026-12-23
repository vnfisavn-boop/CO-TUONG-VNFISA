import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error?.message || 'Đã xảy ra lỗi không mong muốn.',
    };
  }

  public componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary:', error);
  }

  public render() {
    if (this.state.hasError) {
      let friendlyMsg = 'Ứng dụng gặp sự cố khi hiển thị. Vui lòng thử tải lại trang.';
      if (this.state.message.includes('insufficient permissions') || this.state.message.includes('PERMISSION_DENIED')) {
        friendlyMsg = 'Bạn chưa có quyền thực hiện thao tác này hoặc cần đăng nhập tài khoản Google đã xác minh.';
      }
      return (
        <div className="min-h-screen bg-[#1a110c] text-[#f5ece0] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#261811] border border-[#d4a96a]/25 rounded-2xl p-6 text-center shadow-2xl">
            <h1 className="font-display text-3xl font-bold text-[#f5ece0] mb-2">Đã xảy ra lỗi</h1>
            <p className="text-sm text-[#c7b59f] mb-6 leading-relaxed">{friendlyMsg}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 rounded-lg bg-[#b52d24] hover:bg-[#c9372d] text-[#fff8f0] text-sm font-semibold transition-colors cursor-pointer"
            >
              Tải lại ứng dụng
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
