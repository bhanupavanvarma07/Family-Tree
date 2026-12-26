import React, { useEffect, useRef, useState } from 'react';
import { Phone, PhoneOff, Video, VideoOff, Mic, MicOff, Loader2 } from 'lucide-react';
import { chatAPI } from '../../services/api.js';
import { connectChatSocket } from '../../services/socket.js';

function formatCallTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export default function CallOverlay({
  callState, // null | { status: 'outgoing'|'incoming'|'active', peerUserId, peerName, mode: 'audio'|'video', offer?: RTCSessionDescriptionInit }
  onClose,
  onNotify,
}) {
  const [micMuted, setMicMuted] = useState(false);
  const [camOff, setCamOff] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [connecting, setConnecting] = useState(false);

  const pcRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pendingCandidatesRef = useRef([]);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);
  const timerRef = useRef(null);

  const cleanupMedia = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (pcRef.current) {
      try {
        pcRef.current.close();
      } catch {}
      pcRef.current = null;
    }
    pendingCandidatesRef.current = [];
    setMicMuted(false);
    setCamOff(false);
    setElapsed(0);
    setConnecting(false);
  };

  useEffect(() => {
    if (!callState) {
      cleanupMedia();
    }
    return () => {
      if (!callState) cleanupMedia();
    };
  }, [callState]);

  const attachStreams = (localStream, remoteStream) => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }
    if (remoteStream) {
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = remoteStream;
      if (remoteAudioRef.current) remoteAudioRef.current.srcObject = remoteStream;
    }
  };

  const createPeerConnection = async (peerUserId) => {
    const socket = connectChatSocket();
    let iceServers = [{ urls: 'stun:stun.l.google.com:19302' }];
    try {
      const res = await chatAPI.getIceServers();
      if (res?.iceServers?.length) iceServers = res.iceServers;
    } catch {}

    const pc = new RTCPeerConnection({ iceServers });
    const remoteStream = new MediaStream();
    remoteStreamRef.current = remoteStream;

    pc.ontrack = (event) => {
      (event.streams?.[0]?.getTracks() || [event.track]).forEach((track) => {
        if (!remoteStream.getTracks().some((t) => t.id === track.id)) {
          remoteStream.addTrack(track);
        }
      });
      attachStreams(localStreamRef.current, remoteStream);
    };

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket?.emit('call:ice', {
          targetUserId: peerUserId,
          candidate: event.candidate,
        });
      }
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'connected' && !timerRef.current) {
        setConnecting(false);
        timerRef.current = setInterval(() => {
          setElapsed((prev) => prev + 1);
        }, 1000);
      } else if (['failed', 'closed', 'disconnected'].includes(pc.connectionState)) {
        if (pc.connectionState === 'failed') {
          onNotify?.('Call connection lost.');
          endCall(true);
        }
      }
    };

    pcRef.current = pc;
    return pc;
  };

  // Start outgoing call when status becomes 'outgoing'
  useEffect(() => {
    if (!callState || callState.status !== 'outgoing') return;
    let cancelled = false;

    async function startOutgoing() {
      setConnecting(true);
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: callState.mode === 'video',
        });
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        localStreamRef.current = stream;
        const pc = await createPeerConnection(callState.peerUserId);
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
        attachStreams(stream, remoteStreamRef.current);

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const socket = connectChatSocket();
        socket?.emit(
          'call:offer',
          {
            targetUserId: callState.peerUserId,
            mode: callState.mode,
            sdp: pc.localDescription,
          },
          (ack) => {
            if (ack && !ack.ok) {
              onNotify?.(ack.message || 'Could not reach relative.');
              cleanupMedia();
              onClose();
            }
          }
        );
      } catch (err) {
        onNotify?.('Camera/Microphone access denied or unavailable.');
        cleanupMedia();
        onClose();
      }
    }

    startOutgoing();
    return () => {
      cancelled = true;
    };
  }, [callState?.status, callState?.peerUserId, callState?.mode]);

  // Listen for WebRTC answer, ICE, reject & end events
  useEffect(() => {
    const socket = connectChatSocket();
    if (!socket) return;

    const handleAnswer = async ({ fromUserId, sdp }) => {
      if (!pcRef.current || !callState || fromUserId !== callState.peerUserId) return;
      try {
        await pcRef.current.setRemoteDescription(new RTCSessionDescription(sdp));
        for (const c of pendingCandidatesRef.current) {
          await pcRef.current.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
        }
        pendingCandidatesRef.current = [];
        setConnecting(false);
        if (!timerRef.current) {
          timerRef.current = setInterval(() => setElapsed((p) => p + 1), 1000);
        }
      } catch {}
    };

    const handleIce = async ({ fromUserId, candidate }) => {
      if (!callState || fromUserId !== callState.peerUserId || !candidate) return;
      if (pcRef.current && pcRef.current.remoteDescription) {
        await pcRef.current.addIceCandidate(new RTCIceCandidate(candidate)).catch(() => {});
      } else {
        pendingCandidatesRef.current.push(candidate);
      }
    };

    const handleRejected = ({ fromUserId }) => {
      if (callState && fromUserId === callState.peerUserId) {
        onNotify?.(`${callState.peerName} declined the call.`);
        cleanupMedia();
        onClose();
      }
    };

    const handleEnded = ({ fromUserId }) => {
      if (callState && fromUserId === callState.peerUserId) {
        onNotify?.('Call ended.');
        cleanupMedia();
        onClose();
      }
    };

    socket.on('call:answer', handleAnswer);
    socket.on('call:ice', handleIce);
    socket.on('call:reject', handleRejected);
    socket.on('call:end', handleEnded);

    return () => {
      socket.off('call:answer', handleAnswer);
      socket.off('call:ice', handleIce);
      socket.off('call:reject', handleRejected);
      socket.off('call:end', handleEnded);
    };
  }, [callState, onClose, onNotify]);

  const acceptIncomingCall = async () => {
    if (!callState || callState.status !== 'incoming') return;
    setConnecting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callState.mode === 'video',
      });
      localStreamRef.current = stream;

      const pc = await createPeerConnection(callState.peerUserId);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      attachStreams(stream, remoteStreamRef.current);

      await pc.setRemoteDescription(new RTCSessionDescription(callState.offer));
      for (const c of pendingCandidatesRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(c)).catch(() => {});
      }
      pendingCandidatesRef.current = [];

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);

      const socket = connectChatSocket();
      socket?.emit('call:answer', {
        targetUserId: callState.peerUserId,
        sdp: pc.localDescription,
      });

      callState.onAccept?.();
      setConnecting(false);
      if (!timerRef.current) {
        timerRef.current = setInterval(() => setElapsed((p) => p + 1), 1000);
      }
    } catch {
      onNotify?.('Could not access microphone/camera to answer call.');
      rejectIncomingCall();
    }
  };

  const rejectIncomingCall = () => {
    if (callState?.peerUserId) {
      const socket = connectChatSocket();
      socket?.emit('call:reject', { targetUserId: callState.peerUserId });
    }
    cleanupMedia();
    onClose();
  };

  const endCall = (notifyPeer = true) => {
    if (notifyPeer && callState?.peerUserId) {
      const socket = connectChatSocket();
      socket?.emit('call:end', { targetUserId: callState.peerUserId });
    }
    cleanupMedia();
    onClose();
  };

  const toggleMic = () => {
    if (!localStreamRef.current) return;
    const next = !micMuted;
    localStreamRef.current.getAudioTracks().forEach((t) => {
      t.enabled = !next;
    });
    setMicMuted(next);
  };

  const toggleCam = () => {
    if (!localStreamRef.current) return;
    const next = !camOff;
    localStreamRef.current.getVideoTracks().forEach((t) => {
      t.enabled = !next;
    });
    setCamOff(next);
  };

  if (!callState) return null;

  const isVideo = callState.mode === 'video';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Family Call"
      className="fixed inset-0 z-[70] bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in"
    >
      <audio ref={remoteAudioRef} autoPlay playsInline className="hidden" />

      <div className="w-full max-w-md bg-slate-900 text-white rounded-3xl border border-slate-700/80 shadow-2xl overflow-hidden flex flex-col">
        {/* Video or Avatar Stage */}
        <div className="relative h-72 sm:h-80 bg-gradient-to-br from-slate-900 via-emerald-950/60 to-slate-950 flex flex-col items-center justify-center">
          {isVideo ? (
            <>
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                className="w-full h-full object-cover"
              />
              <video
                ref={localVideoRef}
                autoPlay
                muted
                playsInline
                className="absolute bottom-3 right-3 w-24 h-32 rounded-2xl object-cover border-2 border-white/40 shadow-lg bg-slate-800"
              />
            </>
          ) : (
            <div className="w-24 h-24 rounded-full bg-emerald-600/90 border-4 border-emerald-400/40 flex items-center justify-center text-3xl font-bold shadow-xl">
              {callState.peerName?.[0] || 'F'}
            </div>
          )}

          <div className="absolute top-4 left-4 right-4 text-center pointer-events-none">
            <p className="text-lg font-bold drop-shadow">{callState.peerName}</p>
            <p className="text-xs text-emerald-300 font-semibold flex items-center justify-center gap-1.5 mt-0.5">
              {callState.status === 'incoming'
                ? `Incoming ${isVideo ? 'Video' : 'Voice'} Call...`
                : callState.status === 'outgoing' && elapsed === 0
                  ? 'Ringing...'
                  : connecting
                    ? 'Connecting...'
                    : formatCallTime(elapsed)}
            </p>
          </div>
        </div>

        {/* Controls Bar */}
        <div className="p-5 bg-slate-950/90 flex items-center justify-center gap-4">
          {callState.status === 'incoming' ? (
            <>
              <button
                type="button"
                onClick={rejectIncomingCall}
                aria-label="Decline call"
                className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center shadow-lg cursor-pointer"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
              <button
                type="button"
                disabled={connecting}
                onClick={acceptIncomingCall}
                aria-label="Accept call"
                className="w-14 h-14 rounded-full bg-emerald-600 hover:bg-emerald-700 flex items-center justify-center shadow-lg cursor-pointer animate-pulse"
              >
                {connecting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Phone className="w-6 h-6" />}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleMic}
                aria-label={micMuted ? 'Unmute microphone' : 'Mute microphone'}
                className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                  micMuted ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                }`}
              >
                {micMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              {isVideo && (
                <button
                  type="button"
                  onClick={toggleCam}
                  aria-label={camOff ? 'Turn camera on' : 'Turn camera off'}
                  className={`w-12 h-12 rounded-full flex items-center justify-center cursor-pointer transition-colors ${
                    camOff ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700'
                  }`}
                >
                  {camOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>
              )}

              <button
                type="button"
                onClick={() => endCall(true)}
                aria-label="Hang up"
                className="w-14 h-14 rounded-full bg-rose-600 hover:bg-rose-700 flex items-center justify-center shadow-lg cursor-pointer"
              >
                <PhoneOff className="w-6 h-6" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
