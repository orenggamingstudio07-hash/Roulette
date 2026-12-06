import React, { useState } from 'react';
import { ShieldCheck, X, CheckCircle2, AlertTriangle } from 'lucide-react';
import { apiUrl } from '../utils/api';

export default function ProvablyFairModal({
  open,
  onClose,
  currentServerSeedHash,
  nextNonce,
  clientSeed,
  onClientSeedChange,
  lastResult,
}) {
  const [verifying, setVerifying] = useState(false);
  const [verifyOutput, setVerifyOutput] = useState(null);
  const [verifyError, setVerifyError] = useState('');

  if (!open) return null;

  const handleVerifyLast = async () => {
    if (!lastResult) return;
    setVerifying(true);
    setVerifyError('');
    try {
      const res = await fetch(apiUrl('/api/game/verify'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serverSeed: lastResult.revealedServerSeed,
          serverSeedHash: lastResult.serverSeedHash,
          clientSeed: lastResult.clientSeed,
          nonce: lastResult.nonce,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Verification failed');
      setVerifyOutput(data);
    } catch (err) {
      setVerifyError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
      <div className="w-full max-w-xl rounded-2xl border border-amber-500/30 bg-[#0b1f16] p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
            <div>
              <h2 className="font-display text-lg font-bold text-amber-300">Provably Fair RNG</h2>
              <p className="text-xs text-slate-400">HMAC-SHA256 with Unbiased Rejection Sampling (38 Pockets)</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm">
          <div className="rounded-xl border border-white/10 bg-black/30 p-4 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Next Spin Commitment (Before Spin)
            </div>
            <div>
              <div className="text-xs text-slate-400 mb-1">Server Seed SHA-256 Hash</div>
              <div className="font-mono-num text-xs break-all rounded-lg bg-black/40 p-2 text-emerald-300 border border-white/5">
                {currentServerSeedHash || 'Loading...'}
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs text-slate-400 mb-1">Your Client Seed</label>
                <input
                  type="text"
                  value={clientSeed}
                  onChange={(e) => onClientSeedChange(e.target.value)}
                  className="w-full rounded-lg border border-white/15 bg-black/50 px-3 py-1.5 font-mono-num text-xs text-white focus:border-amber-400 focus:outline-none"
                  placeholder="Enter custom client seed"
                />
              </div>
              <div>
                <div className="text-xs text-slate-400 mb-1">Next Nonce</div>
                <div className="rounded-lg border border-white/10 bg-black/40 px-3 py-1.5 font-mono-num text-xs text-amber-300">
                  #{nextNonce}
                </div>
              </div>
            </div>
          </div>

          {lastResult ? (
            <div className="rounded-xl border border-emerald-500/20 bg-emerald-950/20 p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
                  Last Spin Audit (Round #{lastResult.roundNumber})
                </span>
                <span className="font-mono-num text-xs text-slate-300">
                  Outcome: <strong className="text-white">{lastResult.winningPocket}</strong> ({lastResult.pocketColor})
                </span>
              </div>
              <div>
                <div className="text-xs text-slate-400">Revealed Server Seed</div>
                <div className="font-mono-num text-[11px] break-all text-slate-200 bg-black/40 p-2 rounded mt-0.5">
                  {lastResult.revealedServerSeed}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-slate-400">Client Seed:</span>{' '}
                  <span className="font-mono-num text-slate-200">{lastResult.clientSeed}</span>
                </div>
                <div>
                  <span className="text-slate-400">Nonce:</span>{' '}
                  <span className="font-mono-num text-slate-200">#{lastResult.nonce}</span>
                </div>
              </div>

              <button
                onClick={handleVerifyLast}
                disabled={verifying}
                className="w-full mt-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold py-2 text-xs transition cursor-pointer disabled:opacity-50"
              >
                {verifying ? 'Verifying Cryptographic Proof...' : 'Verify Last Spin on Server'}
              </button>

              {verifyOutput && (
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-2.5 text-xs text-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>
                    SHA-256 Hash Matches: <strong>{verifyOutput.hashMatches ? 'YES' : 'NO'}</strong> • Computed Pocket:{' '}
                    <strong>{verifyOutput.winningPocket}</strong> (Index #{verifyOutput.wheelIndex})
                  </span>
                </div>
              )}

              {verifyError && (
                <div className="mt-2 flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 p-2.5 text-xs text-rose-200">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{verifyError}</span>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-xl border border-white/10 bg-black/20 p-4 text-xs text-slate-400 text-center">
              Place a spin to inspect and cryptographically verify the revealed server seed.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
