export default function LoadingScreen() {
  return (
    <div className="bg-surface-container-low min-h-screen flex flex-col items-center justify-center gap-6">
      {/* Ambient background */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden opacity-30">
        <div className="w-[800px] h-[800px] rounded-full bg-gradient-to-tr from-secondary-fixed-dim/20 to-transparent blur-3xl absolute top-[-20%] right-[-10%]" />
        <div className="w-[600px] h-[600px] rounded-full bg-gradient-to-bl from-primary-fixed/20 to-transparent blur-3xl absolute bottom-[-10%] left-[-10%]" />
      </div>

      <div className="relative z-10 text-center">
        {/* Brand */}
        <div className="flex items-center justify-center gap-3 mb-6">
          <div className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center">
            <span className="material-symbols-outlined text-white fill">account_balance</span>
          </div>
          <h1 className="text-headline-xl text-primary tracking-tight">Tranzact</h1>
        </div>

        {/* Spinner */}
        <div className="flex items-center justify-center gap-3">
          <span className="material-symbols-outlined text-[24px] text-secondary loading-spinner">
            progress_activity
          </span>
          <p className="text-body-md text-on-surface-variant">
            Verifying your session...
          </p>
        </div>
      </div>
    </div>
  );
}
