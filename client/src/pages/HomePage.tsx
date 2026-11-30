import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Link2,
  Mic,
  MicOff,
  Paperclip,
  Plus,
  Send,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TwinEyeAvatar } from '@/components/TwinEyeAvatar';
import { AgentState } from '@/types';
import { api } from '@/lib/api';

interface HomePageProps {
  activeProblemsCount: number;
  onOpenConnect: () => void;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

const SILENCE_TIMEOUT_MS = 2000;

export function HomePage({ activeProblemsCount, onOpenConnect }: HomePageProps) {
  const navigate = useNavigate();
  const [agentState, setAgentState] = useState<AgentState>('idle');
  const [prompt, setPrompt] = useState('');
  const [attachedFiles, setAttachedFiles] = useState<File[]>([]);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [lastExchange, setLastExchange] = useState<{
    question: string;
    answer: string;
    source: string;
  } | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const silenceTimerRef = useRef<number | null>(null);
  const transcriptRef = useRef<string>('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const clearSilenceTimer = () => {
    if (silenceTimerRef.current !== null) {
      window.clearTimeout(silenceTimerRef.current);
      silenceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      clearSilenceTimer();
      recognitionRef.current?.stop();
    };
  }, []);

  const speakText = (text: string) => {
    if (!speechEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setAgentState('idle');
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.03;
    utterance.pitch = 1.0;
    utterance.onstart = () => setAgentState('speaking');
    utterance.onend = () => setAgentState('idle');
    utterance.onerror = () => setAgentState('idle');
    window.speechSynthesis.speak(utterance);
  };

  const submitQuestion = async (questionText: string, mode: 'voice' | 'text') => {
    const fileNote =
      attachedFiles.length > 0
        ? ` [Attached files: ${attachedFiles.map((f) => f.name).join(', ')}]`
        : '';
    const trimmed = `${questionText.trim()}${fileNote}`.trim();
    if (!trimmed) {
      setAgentState('idle');
      return;
    }

    setAttachedFiles([]);
    setAgentState('thinking');
    try {
      const res = await api.askAgent(trimmed, mode);
      setLastExchange({
        question: trimmed,
        answer: res.answer,
        source: res.source,
      });
      speakText(res.answer);
    } catch {
      const fallback = 'Unable to reach the diagnostic server right now. Check Connection Status.';
      setLastExchange({ question: trimmed, answer: fallback, source: 'offline' });
      speakText(fallback);
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    const current = prompt;
    setPrompt('');
    void submitQuestion(current, 'text');
  };

  const finalizeVoiceInput = () => {
    clearSilenceTimer();
    recognitionRef.current?.stop();
    const captured = transcriptRef.current.trim();
    transcriptRef.current = '';
    setPrompt('');
    if (captured) {
      void submitQuestion(captured, 'voice');
    } else {
      setAgentState('idle');
    }
  };

  const scheduleSilenceAutoSend = () => {
    clearSilenceTimer();
    silenceTimerRef.current = window.setTimeout(() => {
      finalizeVoiceInput();
    }, SILENCE_TIMEOUT_MS);
  };

  const toggleListening = () => {
    if (agentState === 'listening') {
      finalizeVoiceInput();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!SpeechRec) {
      setLastExchange({
        question: 'Voice input',
        answer: 'Web Speech API is unavailable in this browser. Type your question below.',
        source: 'browser',
      });
      return;
    }

    transcriptRef.current = '';
    const recognition = new SpeechRec();
    recognition.lang = 'en-US';
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      let fullTranscript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        fullTranscript += `${event.results[i][0]?.transcript || ''} `;
      }
      const cleaned = fullTranscript.trim();
      transcriptRef.current = cleaned;
      setPrompt(cleaned);
      scheduleSilenceAutoSend();
    };

    recognition.onerror = () => {
      clearSilenceTimer();
      setAgentState('idle');
    };

    recognition.onend = () => {
      clearSilenceTimer();
      setAgentState((prev) => (prev === 'listening' ? 'idle' : prev));
    };

    recognitionRef.current = recognition;
    setAgentState('listening');
    recognition.start();
    scheduleSilenceAutoSend();
  };

  const handleFileSelect = (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length > 0) {
      setAttachedFiles((prev) => [...prev, ...files]);
    }
    e.target.value = '';
  };

  const removeAttachedFile = (index: number) => {
    setAttachedFiles((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <div className="relative flex h-full flex-col justify-between glass-panel rounded-2xl p-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/connections')}
          title="View Status & Active Problems"
          className="relative flex items-center gap-2.5 rounded-full glass-panel px-3.5 py-2 text-sm font-medium text-foreground shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-white/95 hover:shadow-md active:translate-y-0"
        >
          <Bell className="h-4 w-4 text-foreground" />
          <span className="hidden sm:inline">Alerts</span>
        </button>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={onOpenConnect}>
            <Link2 className="h-4 w-4" />
            Connect
          </Button>
        </div>
      </div>

      {/* Upper-Centerpiece Avatar */}
      <div className="flex flex-1 flex-col items-center justify-start pt-4">
        <TwinEyeAvatar state={agentState} onClick={toggleListening} />

        {lastExchange && (
          <div className="mt-5 w-full max-w-3xl rounded-2xl glass-panel p-4 text-left">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-muted-foreground">
                You: &ldquo;{lastExchange.question}&rdquo;
              </span>
              <Badge variant="outline" className="text-[10px]">
                {lastExchange.source === 'gemini' ? 'Gemini Diagnostic' : 'Copilot'}
              </Badge>
            </div>
            <p className="text-sm leading-relaxed text-foreground">{lastExchange.answer}</p>
          </div>
        )}
      </div>

      {/* Bottom Voice / Text Prompt Rectangle */}
      <form
        onSubmit={handleFormSubmit}
        className="mx-auto flex w-full max-w-3xl flex-col gap-2.5 rounded-2xl glass-panel-strong p-3.5"
      >
        {attachedFiles.length > 0 && (
          <div className="flex flex-wrap gap-2 px-1">
            {attachedFiles.map((file, idx) => (
              <Badge
                key={`${file.name}-${idx}`}
                variant="secondary"
                className="flex items-center gap-1.5 py-1 pr-1.5 text-xs"
              >
                <Paperclip className="h-3 w-3" />
                <span className="max-w-[180px] truncate">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeAttachedFile(idx)}
                  className="rounded-full p-0.5 hover:bg-background/50"
                  title="Remove file"
                >
                  <X className="h-3 w-3" />
                </button>
              </Badge>
            ))}
          </div>
        )}

        <textarea
          rows={2}
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              handleFormSubmit(e);
            }
          }}
          placeholder="Ask about production incidents, logs, or dependencies..."
          className="w-full resize-none bg-transparent px-1.5 py-1 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none"
        />

        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={handleFileSelect}
            />
            <Button
              type="button"
              size="icon"
              variant="outline"
              onClick={() => fileInputRef.current?.click()}
              title="Attach files"
            >
              <Plus className="h-4 w-4" />
            </Button>

            <Button
              type="button"
              size="icon"
              variant={agentState === 'listening' ? 'destructive' : 'outline'}
              onClick={toggleListening}
              title={agentState === 'listening' ? 'Stop listening' : 'Speak with Wispr Flow'}
            >
              {agentState === 'listening' ? (
                <MicOff className="h-4 w-4" />
              ) : (
                <Mic className="h-4 w-4" />
              )}
            </Button>

            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => {
                if (speechEnabled && 'speechSynthesis' in window) {
                  window.speechSynthesis.cancel();
                }
                setSpeechEnabled((prev) => !prev);
              }}
              title={speechEnabled ? 'Mute spoken answers' : 'Enable spoken answers'}
            >
              {speechEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </Button>
          </div>

          <Button
            type="submit"
            size="sm"
            disabled={(!prompt.trim() && attachedFiles.length === 0) || agentState === 'thinking'}
          >
            <Send className="h-3.5 w-3.5" />
            Ask
          </Button>
        </div>
      </form>
    </div>
  );
}
