/**
 * HybridAIStatus — displays the current state of the Firebase AI Logic
 * hybrid inference pipeline: device compatibility, on-device model status,
 * App Check, and connectivity.
 */
import { useEffect, useState } from 'react';
import {
  Cpu,
  Cloud,
  WifiOff,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Info,
  DownloadCloud,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import {
  checkBrowserCompatibility,
  getOnDeviceModelInfo,
  initializeOnDeviceModel,
  type DeviceModelStatus,
} from '@/lib/hybridAIService';

interface HybridAIStatusProps {
  /** Whether App Check was successfully initialised. */
  appCheckReady: boolean;
  /** Whether the browser is currently online. */
  isOnline: boolean;
  /** Optional callback when model status changes */
  onModelStatusChange?: (status: DeviceModelStatus) => void;
}

export default function HybridAIStatus({
  appCheckReady,
  isOnline,
  onModelStatusChange,
}: HybridAIStatusProps) {
  const [compat, setCompat] = useState<ReturnType<typeof checkBrowserCompatibility> | null>(null);
  const [modelStatus, setModelStatus] = useState<DeviceModelStatus>('uninitialized');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(false);

  useEffect(() => {
    setCompat(checkBrowserCompatibility());
    const info = getOnDeviceModelInfo();
    setModelStatus(info.status);
    setDownloadProgress(info.progress);
    setErrorMessage(info.error);
  }, []);

  const handleInitializeModel = async () => {
    if (isInitializing || modelStatus === 'ready') return;

    setIsInitializing(true);
    setModelStatus('initializing');
    setErrorMessage(null);

    const result = await initializeOnDeviceModel((progress) => {
      setDownloadProgress(progress);
    });

    setIsInitializing(false);
    if (result.success) {
      setModelStatus('ready');
      setDownloadProgress(1);
      onModelStatusChange?.('ready');
    } else {
      setModelStatus('failed');
      setErrorMessage(result.error ?? 'Model initialization failed');
      onModelStatusChange?.('failed');
    }
  };

  return (
    <div className="card p-4 space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">
          Firebase AI Logic Status
        </p>
        <span className="text-[10px] font-mono text-slate-400">
          InferenceMode.PREFER_ON_DEVICE
        </span>
      </div>

      {/* On-device capability & status */}
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 space-y-2">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Cpu
              className={`w-4 h-4 mt-0.5 ${
                modelStatus === 'ready'
                  ? 'text-teal-600'
                  : isInitializing
                  ? 'text-brand-600 animate-spin'
                  : compat?.isSupportedBrowser
                  ? 'text-teal-500'
                  : 'text-slate-400'
              }`}
            />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-800">On-Device Gemini Nano</span>
                {modelStatus === 'ready' && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-teal-700 bg-teal-100 px-2 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3 h-3" /> Ready
                  </span>
                )}
                {modelStatus === 'initializing' && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-brand-700 bg-brand-100 px-2 py-0.5 rounded-full">
                    <Loader2 className="w-3 h-3 animate-spin" /> Downloading {Math.round(downloadProgress * 100)}%
                  </span>
                )}
                {modelStatus === 'failed' && (
                  <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full">
                    <AlertCircle className="w-3 h-3" /> Fallback active
                  </span>
                )}
                {modelStatus === 'uninitialized' && (
                  <span className="text-[10px] font-medium text-slate-500">
                    Not downloaded
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">
                {compat?.reason ?? 'Checking browser capabilities...'}
              </p>
            </div>
          </div>

          {/* User-gesture trigger button for model download */}
          {modelStatus !== 'ready' && compat?.isSupportedBrowser && (
            <button
              onClick={handleInitializeModel}
              disabled={isInitializing}
              className="btn-secondary text-xs py-1.5 px-3 flex-shrink-0"
              title="Initialize Chrome on-device Gemini Nano model (requires user action)"
            >
              {isInitializing ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Loading...
                </>
              ) : (
                <>
                  <DownloadCloud className="w-3.5 h-3.5 text-teal-600" />
                  Initialize Model
                </>
              )}
            </button>
          )}
        </div>

        {/* Download Progress Bar */}
        {modelStatus === 'initializing' && (
          <div className="pt-1">
            <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-teal-600 transition-all duration-300"
                style={{ width: `${Math.max(5, Math.round(downloadProgress * 100))}%` }}
              />
            </div>
          </div>
        )}

        {errorMessage && (
          <p className="text-[11px] text-amber-700 font-medium pt-1">
            Note: {errorMessage}. Requests will seamlessly use cloud inference.
          </p>
        )}
      </div>

      {/* Cloud inference status */}
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex-shrink-0">
          {isOnline ? (
            <Cloud className="w-4 h-4 text-brand-500" />
          ) : (
            <WifiOff className="w-4 h-4 text-slate-400" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Cloud Model</span>
            <span className="text-xs font-bold text-brand-700 font-mono">
              gemini-2.5-flash-lite
            </span>
            <span className={`text-[10px] font-semibold ${isOnline ? 'text-emerald-600' : 'text-slate-400'}`}>
              ({isOnline ? 'Connected' : 'Offline'})
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
            Automatic cloud fallback via Firebase AI Logic GoogleAIBackend.
          </p>
        </div>
      </div>

      {/* App Check Status */}
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex-shrink-0">
          {appCheckReady ? (
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
          ) : (
            <ShieldAlert className="w-4 h-4 text-amber-500" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-600">Firebase App Check</span>
            <span className={`text-xs font-bold ${appCheckReady ? 'text-emerald-700' : 'text-amber-700'}`}>
              {appCheckReady ? 'Active' : 'Not configured'}
            </span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
            {appCheckReady
              ? 'AI endpoints protected with App Check attestation token.'
              : 'Required for production. Set VITE_RECAPTCHA_SITE_KEY in your environment.'}
          </p>
        </div>
      </div>

      {/* Information footer */}
      <div className="flex items-start gap-2 pt-1 border-t border-slate-100">
        <Info className="w-3.5 h-3.5 text-slate-400 mt-0.5 flex-shrink-0" />
        <p className="text-[11px] text-slate-400 leading-relaxed">
          <strong>Desktop Chrome 139+ requirement:</strong> On-device hybrid execution uses
          Chrome's built-in Prompt API. If the on-device model has not been initialized or is
          unavailable, queries automatically fall back to cloud-hosted Gemini. The actual inference
          source is confirmed from the response metadata.
        </p>
      </div>
    </div>
  );
}
